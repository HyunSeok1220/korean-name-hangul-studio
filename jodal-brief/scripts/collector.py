#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""조달 브리프 — 나라장터 입찰공고 수집기

- 실제 수집(--live)에는 공공데이터포털(data.go.kr)에서 발급받은 무료 서비스키가 필요합니다.
  환경변수: DATA_GO_KR_API_KEY  (마이페이지 > 활용신청 현황 > 개발계정 상세 > 일반 인증키(Decoding))
- 키가 없으면 안내를 출력하고 종료합니다. 오프라인 파이프라인 확인은 --sample.
- 금액·마감일·기관명은 원문 필드를 그대로 사용합니다(가공·추정 금지).
- 외부 라이브러리 없이 파이썬 표준 라이브러리만 사용합니다.

API (2026-11-10 개정, 참고문서 1.3 / 브라우저 확인 2026-12-22)
  Base URL : https://apis.data.go.kr/1230000/ad/BidPublicInfoService02
  오퍼레이션: 용역 getBidPblancListInfoServc02 / 물품 ...Thng02 / 공사 ...Cnstwk02 /
              외자 ...Frgcpt02 / 기타 ...Etc02
  조회 파라미터: serviceKey, pageNo, numOfRows, type=json, inqryDiv(1 등록일시·2 입찰공고번호·3 변경일시),
              inqryBgnDt / inqryEndDt (YYYYMMDDHHMM, 조회구간 최대 7일)
  개발계정 일일 트래픽 1,000회.

사용 예)
  python3 collector.py --sample --output data/notices.json
  DATA_GO_KR_API_KEY=... python3 collector.py --live --days 1 --output data/notices.json
"""
from __future__ import annotations

import argparse
import json
import os
import pathlib
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

KST = timezone(timedelta(hours=9))
HERE = pathlib.Path(__file__).resolve().parent

BASE = "https://apis.data.go.kr/1230000/ad/BidPublicInfoService02"
OPERATIONS = {
    "용역": "getBidPblancListInfoServc02",
    "물품": "getBidPblancListInfoThng02",
    "공사": "getBidPblancListInfoCnstwk02",
    "외자": "getBidPblancListInfoFrgcpt02",
    "기타": "getBidPblancListInfoEtc02",
}
MAX_DAYS = 7  # 2026-11-10 공지: 요청 파라미터 조회기간 1개월 → 7일

# 업종 키워드 세트 (match_score 계산용)
KEYWORD_SETS = {
    "시설관리": ["시설관리", "유지관리", "청사관리", "소방", "냉난방", "승강기"],
    "조경·녹지": ["조경", "녹지", "수목", "잔디", "공원", "환경정비"],
    "소프트웨어·IT": ["정보시스템", "소프트웨어", "클라우드", "데이터", "인공지능", "AI"],
    "교육·체험": ["교육", "연수", "강좌", "체험", "학습", "교재"],
    "인쇄·홍보물": ["인쇄", "간행물", "홍보물", "현수막", "배너", "제작"],
}


def log(msg: str) -> None:
    print(msg, file=sys.stderr)


def to_int(value) -> int | None:
    """'88,000,000' / 88000000 같은 금액 표기를 정수(원)로."""
    if value is None:
        return None
    s = str(value).strip().replace(",", "").replace("원", "").replace(" ", "")
    if not s:
        return None
    try:
        return int(float(s))
    except ValueError:
        return None


def parse_kst(value) -> str | None:
    """'2026-12-21 19:20:09' / '202612211920' → ISO 8601 (+09:00)."""
    if value is None:
        return None
    s = str(value).strip()
    if not s:
        return None
    digits = "".join(ch for ch in s if ch.isdigit())
    for fmt, need in (("%Y%m%d%H%M%S", 14), ("%Y%m%d%H%M", 12), ("%Y%m%d", 8)):
        if len(digits) >= need:
            try:
                dt = datetime.strptime(digits[:need], fmt).replace(tzinfo=KST)
                return dt.isoformat()
            except ValueError:
                continue
    return s


def match_keywords(title: str) -> list[str]:
    """공고명에서 업종 키워드 매칭."""
    hits: list[str] = []
    upper = (title or "").upper()
    for words in KEYWORD_SETS.values():
        for w in words:
            if w.upper() in upper:
                hits.append(w)
    return sorted(set(hits))


def fetch_operation(service_key: str, op: str, begin: str, end: str, page_size: int, max_pages: int) -> tuple[list[dict], int]:
    """한 오퍼레이션을 등록일시(inqryDiv=1) 기간 조건으로 조회. (items, totalCount) 반환."""
    items: list[dict] = []
    total = 0
    for page in range(1, max_pages + 1):
        params = {
            "serviceKey": service_key,  # Decoding 키(원본) → urlencode가 1회 인코딩
            "pageNo": str(page),
            "numOfRows": str(page_size),
            "inqryDiv": "1",            # 1: 등록일시 기준 (2: 입찰공고번호, 3: 변경일시)
            "inqryBgnDt": begin,        # YYYYMMDDHHMM
            "inqryEndDt": end,          # YYYYMMDDHHMM
            "type": "json",
        }
        # safe="%" → serviceKey에 이미 인코딩된 문자가 있어도 그대로 두지 않도록 quote_via 기본 사용
        url = BASE + "/" + op + "?" + urllib.parse.urlencode(params, doseq=True)
        req = urllib.request.Request(url, headers={"User-Agent": "jodal-brief/1.0"})
        with urllib.request.urlopen(req, timeout=30) as r:
            body = r.read().decode("utf-8", errors="replace")
        try:
            data = json.loads(body)
        except json.JSONDecodeError:
            log("[warn] JSON 응답이 아닙니다. 앞부분: " + body[:160].replace("\n", " "))
            break
        resp = data.get("response", data)
        header = resp.get("header", {})
        code = str(header.get("resultCode", "00"))
        if code == "03":  # NODATA
            break
        if code not in ("00", "0"):
            log("[warn] API 오류: %s %s" % (code, header.get("resultMsg")))
            break
        rbody = resp.get("body", {})
        raw_items = rbody.get("items", [])
        if isinstance(raw_items, dict):
            raw_items = raw_items.get("item", [])
        if isinstance(raw_items, dict):
            raw_items = [raw_items]
        if not isinstance(raw_items, list) or not raw_items:
            break
        items.extend(raw_items)
        total = int(rbody.get("totalCount", 0) or 0)
        if len(items) >= total or len(raw_items) < page_size:
            break
        time.sleep(0.3)  # 예의상 간격 (일일 한도 보호)
    return items, total


def normalize(raw: dict, category: str) -> dict | None:
    """원문 필드 → 표준 레코드 (참고문서 1.3_261110 응답 항목 기준)."""
    title = str(raw.get("bidNtceNm") or "").strip()
    notice_no = str(raw.get("bidNtceNo") or "").strip()
    if not title or not notice_no:
        return None
    kind = str(raw.get("ntceKindNm") or "").strip()
    if kind == "취소공고":
        return None  # 취소된 공고는 브리프에 싣지 않음
    order = str(raw.get("bidNtceOrd") or "").strip()
    presmpt = to_int(raw.get("presmptPrce"))   # 추정가격
    asign = to_int(raw.get("asignBdgtAmt"))    # 배정예산금액
    if presmpt and presmpt > 0:
        budget, budget_src = presmpt, "추정가격"
    elif asign and asign > 0:
        budget, budget_src = asign, "배정예산"
    else:
        budget, budget_src = None, ""
    url = str(raw.get("bidNtceDtlUrl") or "").strip() or str(raw.get("bidNtceUrl") or "").strip()
    if not url:
        return None  # 원문 링크 없는 공고는 발행하지 않음
    rec = {
        "id": notice_no + ("-" + order if order else ""),
        "source": "나라장터 입찰공고",
        "noticeNo": notice_no,
        "order": order,
        "kind": kind,
        "category": category,
        "title": title,
        "agency": str(raw.get("ntceInsttNm") or "").strip(),
        "demandAgency": str(raw.get("dminsttNm") or "").strip(),
        "postedAt": parse_kst(raw.get("bidNtceDt") or raw.get("rgstDt")),
        "beginAt": parse_kst(raw.get("bidBeginDt")),
        "closeAt": parse_kst(raw.get("bidClseDt")),
        "budget": budget,
        "budgetSource": budget_src,
        "budgetText": ("{:,}원".format(budget) if budget is not None else ""),
        "method": str(raw.get("bidMethdNm") or "").strip(),
        "contractMethod": str(raw.get("cntrctCnclsMthdNm") or "").strip(),
        "url": url,
        "matchedKeywords": match_keywords(title),
    }
    return rec


def filter_and_dedupe(records: list[dict], now: datetime, cancelled_notice_nos: set[str] | None = None) -> list[dict]:
    """취소된 공고번호 제외 → 같은 공고번호는 가장 최근 차수만 → 마감 지난 공고 제외 → 마감순 정렬."""
    cancelled_notice_nos = cancelled_notice_nos or set()
    latest: dict[str, dict] = {}
    for rec in records:
        if rec["noticeNo"] in cancelled_notice_nos:
            continue  # 같은 공고번호의 취소공고가 있으면 원 공고도 싣지 않음
        key = rec["noticeNo"]
        cur = latest.get(key)
        rank = (rec.get("postedAt") or "", rec.get("order") or "")
        if cur is None or rank > (cur.get("postedAt") or "", cur.get("order") or ""):
            latest[key] = rec  # 변경·재공고 등 같은 공고번호의 최신 차수만 남김
    out = []
    for rec in latest.values():
        if rec["closeAt"]:
            try:
                close = datetime.fromisoformat(rec["closeAt"])
                if close < now:
                    continue  # 이미 마감
            except ValueError:
                pass
        out.append(rec)
    out.sort(key=lambda r: (r["closeAt"] or "9999", -(r["budget"] or 0)))
    return out


def run_sample(output: str) -> int:
    src = HERE / "sample_notices.json"
    data = json.loads(src.read_text(encoding="utf-8"))
    dst = pathlib.Path(output)
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    log("[sample] 샘플 데이터 %d건을 %s 에 복사했습니다. (가상 공고 — 실제 수집 아님)" % (len(data.get("notices", [])), dst))
    return 0


def run_live(args) -> int:
    key = os.environ.get("DATA_GO_KR_API_KEY", "").strip()
    if not key:
        log("DATA_GO_KR_API_KEY 환경변수가 없습니다.")
        log("공공데이터포털(data.go.kr) 회원가입 → '조달청_나라장터 입찰공고정보서비스' 활용신청(자동승인) → 인증키(Decoding) 발급 후 다시 실행하세요.")
        log("키 없이 UI/파이프라인만 확인하려면: python3 collector.py --sample --output data/notices.json")
        return 2
    if "%" in key:
        log("[warn] 키에 '%'가 있습니다. Encoding 키가 아니라 Decoding(원본) 키를 넣어야 합니다.")
    days = max(1, args.days)
    if days > MAX_DAYS:
        log("[warn] 조회기간은 최대 %d일입니다(2026-11-10 개정). %d일 → %d일로 조정합니다." % (MAX_DAYS, days, MAX_DAYS))
        days = MAX_DAYS
    now = datetime.now(KST)
    begin_dt = now - timedelta(days=days)
    begin = begin_dt.strftime("%Y%m%d%H%M")
    end = now.strftime("%Y%m%d%H%M")
    raw_all: list[tuple[str, dict]] = []
    for category, op in OPERATIONS.items():
        log("[fetch] %s (%s) %s ~ %s" % (category, op, begin, end))
        try:
            rows, total = fetch_operation(key, op, begin, end, args.page_size, args.max_pages)
        except Exception as e:  # 네트워크/키 오류는 해당 오퍼레이션만 건너뜀
            log("[warn] %s 수집 실패: %s" % (category, e))
            continue
        log("        %d건 (totalCount %d)" % (len(rows), total))
        raw_all.extend((category, r) for r in rows)
    records = []
    for category, raw in raw_all:
        rec = normalize(raw, category)
        if rec:
            records.append(rec)
    cancelled = set()
    for category, raw in raw_all:
        if str(raw.get("ntceKindNm") or "").strip() == "취소공고":
            no = str(raw.get("bidNtceNo") or "").strip()
            if no:
                cancelled.add(no)
    live = filter_and_dedupe(records, now, cancelled)
    matched = [r for r in live if r["matchedKeywords"]]
    if args.include_all:
        selected = live
    else:
        selected = matched
    if args.limit and len(selected) > args.limit:
        selected = selected[: args.limit]
    payload = {
        "generatedAt": now.isoformat(),
        "source": "조달청_나라장터 입찰공고정보서비스 (공공데이터포털)",
        "isSample": False,
        "period": {"begin": begin_dt.isoformat(), "end": now.isoformat(), "days": days},
        "stats": {
            "fetched": len(raw_all),
            "normalized": len(records),
            "live": len(live),
            "matched": len(matched),
            "shown": len(selected),
        },
        "notices": selected,
    }
    dst = pathlib.Path(args.output)
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    log("[done] 수집 %d건 → 정규화 %d건 → 마감 전 %d건 → 키워드 매칭 %d건 → 저장 %d건 → %s"
        % (len(raw_all), len(records), len(live), len(matched), len(selected), dst))
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="조달 브리프 — 나라장터 입찰공고 수집기")
    ap.add_argument("--sample", action="store_true", help="오프라인 샘플 데이터를 출력 경로로 복사")
    ap.add_argument("--live", action="store_true", help="실제 API 수집 (DATA_GO_KR_API_KEY 필요)")
    ap.add_argument("--days", type=int, default=1, help="최근 N일 공고 조회 (기본 1, 최대 7)")
    ap.add_argument("--page-size", type=int, default=100)
    ap.add_argument("--max-pages", type=int, default=12)
    ap.add_argument("--limit", type=int, default=300, help="저장할 최대 공고 수 (0=제한 없음)")
    ap.add_argument("--include-all", action="store_true", help="키워드 미매칭 공고까지 모두 저장")
    ap.add_argument("--output", default="data/notices.json")
    args = ap.parse_args()
    if args.sample:
        return run_sample(args.output)
    if args.live:
        return run_live(args)
    ap.print_help()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
