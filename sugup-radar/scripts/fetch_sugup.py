#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
수급레이더 — 일별 수급 데이터 수집 스크립트 (v1)

공개 시장 데이터만 수집합니다. 종목 추천·투자자문 문구는 생성하지 않으며
사실(수치)만 정리해 sugup-radar/data/latest.json 으로 저장합니다.

데이터 출처
  - Finance Daum (KRX 투자자별 매매동향 집계): 종목별 외국인/기관 순매수 상위·순매도 상위,
    종목별 최근 40거래일 투자자별 매매동향(순매수 수량·보유율·거래량), 시세(종가·52주 최고가 등)
  - 네이버금융 모바일 API: 코스피·코스닥 지수 시세, 시장 전체 투자자별 순매수(억원)

사용법
  python3 scripts/fetch_sugup.py                # ../data/latest.json 갱신
  python3 scripts/fetch_sugup.py --out result.json
  python3 scripts/fetch_sugup.py --per-page 60  # 주체·시장별 상위 N개(ETF 제외 전) 수집

표준 라이브러리만 사용합니다(pip 설치 불필요).
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

UA = (
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) "
    "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
)
DAUM = "https://finance.daum.net/api"
# finance.daum.net 와 동일한 응답을 주는 모바일 API 호스트. 한쪽이 막히거나 실패하면 예비 경로로 쓴다.
DAUM_HOSTS = [DAUM, "https://m.finance.daum.net/api"]
NAVER = "https://m.stock.naver.com/api"

MARKETS = {"KOSPI": "코스피", "KOSDAQ": "코스닥"}
INVESTORS = {"FOREIGN": "외국인", "INSTITUTION": "기관"}
WEEKDAYS_KO = ["월", "화", "수", "목", "금", "토", "일"]

DISCLAIMER = (
    "본 서비스는 공개 시장 수급 데이터의 사실 정리 도구이며, "
    "특정 종목의 매수·매도 추천이나 투자자문이 아닙니다. "
    "모든 투자에는 원금 손실 위험이 있으며, 투자 판단과 책임은 투자자 본인에게 있습니다."
)

METHODOLOGY = [
    "기준일은 정규장(15:30) 마감 기준이며, 종가는 정규장 종가입니다.",
    "ETF·ETN·리츠 등 주권 외 상품은 제외했습니다.",
    "종목 목록은 각 시장·주체별 순매수(매도) 금액 상위권(주권 기준)에서 수집했습니다.",
    "연속 순매수 일수는 최근 40거래일 일별 순매수 수량 기준으로 계산했습니다.",
    "5일 누적 순매수 금액은 일별 순매수 수량 × 해당일 종가로 추정한 값(단위: 억원)입니다.",
    "거래량 배수는 기준일 거래량 ÷ 직전 5거래일 평균 거래량입니다.",
    "52주 신고가 대비 거리는 기준일 종가와 52주 최고가로 계산했습니다.",
    "집계 기관·조회 시점에 따라 다른 서비스의 수치와 소폭 차이가 있을 수 있습니다.",
]

SOURCES = [
    {
        "name": "Finance Daum 투자자별 매매동향 (KRX 집계)",
        "url": "https://finance.daum.net/",
        "usedFor": "종목별 외국인·기관 순매수 금액·수량, 최근 40거래일 투자자별 매매동향, 시세·거래량",
    },
    {
        "name": "네이버금융 지수·투자자별 매매동향",
        "url": "https://m.stock.naver.com/",
        "usedFor": "코스피·코스닥 지수 시세, 시장 전체 투자자별 순매수",
    },
]


def _get_json(url: str, referer: str, tries: int = 3, timeout: int = 20):
    last_err = None
    for attempt in range(tries):
        try:
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": UA,
                    "Referer": referer,
                    "Accept": "application/json, text/plain, */*",
                    "Accept-Language": "ko-KR,ko;q=0.9",
                },
            )
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw = resp.read().decode("utf-8")
            return json.loads(raw)
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError) as exc:
            last_err = exc
            time.sleep(0.6 * (attempt + 1))
    raise RuntimeError(f"request failed: {url} ({last_err})")


def _daum_json(path_query: str, referer: str, tries: int = 3, timeout: int = 20):
    """Daum API 호출. 기본 호스트가 실패하면 모바일 API 호스트로 한 번 더 시도한다."""
    last_err = None
    for base in DAUM_HOSTS:
        try:
            return _get_json(base + path_query, referer, tries=tries, timeout=timeout)
        except RuntimeError as exc:
            last_err = exc
    raise RuntimeError(f"request failed: {path_query} ({last_err})")


def norm_date(value):
    """'2026-12-21 00:00:00' / '2026-12-21' / '20261221' → '2026-12-21' (형식이 아니면 None)"""
    s = str(value or "").strip()
    if len(s) >= 10 and s[4] == "-" and s[7] == "-":
        s = s[:10]
        try:
            return dt.date.fromisoformat(s).isoformat()
        except ValueError:
            return None
    if len(s) == 8 and s.isdigit():
        try:
            return dt.datetime.strptime(s, "%Y%m%d").date().isoformat()
        except ValueError:
            return None
    return None


def to_num(value):
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    try:
        return float(str(value).replace(",", "").replace("+", "").strip())
    except ValueError:
        return None


def r1(value):
    if value is None:
        return None
    return round(float(value) + 0.0, 1)


def daum_rank(market: str, investor: str, flow: str, per_page: int):
    """flow: BUY | SELL"""
    field = "buyFieldName" if flow == "BUY" else "sellFieldName"
    order = "buyOrder" if flow == "BUY" else "sellOrder"
    params = {
        "market": market,
        "investorType": investor,
        "netFlowType": flow,
        field: "straightPurchasePrice",
        order: "desc",
        "page": 1,
        "perPage": per_page,
        "pagination": "true",
    }
    query = "/trend/investor_purchase?" + urllib.parse.urlencode(params)
    data = _daum_json(query, "https://m.finance.daum.net/domestic/flow")
    rows = data.get("data") or []
    out = []
    for row in rows:
        sym = str(row.get("symbolCode") or "")
        if not sym:
            continue
        out.append(
            {
                "rankRaw": row.get("rank"),
                "symbolCode": sym,
                "code": sym[1:] if sym.startswith("A") else sym,
                "name": (row.get("name") or "").strip(),
                "price": to_num(row.get("tradePrice")),
                "changeRate": to_num(row.get("changeRate")),
                "volume": int(to_num(row.get("straightPurchaseVolume")) or 0),
                "amountWon": to_num(row.get("straightPurchasePrice")) or 0.0,
                # API 버전에 따라 baseDate 가 없을 수 있다(없으면 일별 매매동향에서 기준일을 확인).
                "baseDate": norm_date(row.get("baseDate")),
            }
        )
    return out


def daum_quote(symbol_code: str):
    q = _daum_json(f"/quotes/{urllib.parse.quote(symbol_code)}", "https://m.finance.daum.net/")
    return {
        "securityGroup": q.get("securityGroup"),
        "market": q.get("market"),
        "name": q.get("name"),
        "marketCap": to_num(q.get("marketCap")),
        "marketCapRank": q.get("marketCapRank"),
        "tradePrice": to_num(q.get("tradePrice")),
        "regularTradePrice": to_num(q.get("regularTradePrice")),
        "prevClosingPrice": to_num(q.get("prevClosingPrice")),
        "changeRate": to_num(q.get("changeRate")),
        "accTradePrice": to_num(q.get("accTradePrice")),
        "accTradeVolume": to_num(q.get("accTradeVolume")),
        "high52wPrice": to_num(q.get("high52wPrice")),
        "foreignRatio": to_num(q.get("foreignRatio")),
        "tradeDate": q.get("tradeDate"),
    }


def daum_investor_days(symbol_code: str, per_page: int = 40):
    query = "/investor/days?" + urllib.parse.urlencode(
        {"symbolCode": symbol_code, "perPage": per_page, "page": 1, "pagination": "true"}
    )
    data = _daum_json(query, "https://m.finance.daum.net/domestic/flow")
    rows = data.get("data") or []
    days = []
    for row in rows:
        date = norm_date(row.get("date"))
        if not date:
            continue
        days.append(
            {
                "date": date,
                "close": to_num(row.get("tradePrice")),
                "changePrice": to_num(row.get("changePrice")),
                "volume": int(to_num(row.get("accTradeVolume")) or 0),
                "tradingValue": to_num(row.get("accTradePrice")),
                "foreignVol": int(to_num(row.get("foreignStraightPurchaseVolume")) or 0),
                "instVol": int(to_num(row.get("institutionStraightPurchaseVolume")) or 0),
                "foreignOwnPct": (to_num(row.get("foreignOwnSharesRate")) or 0.0) * 100.0,
            }
        )
    # 최신순 정렬 보장
    days.sort(key=lambda d: d["date"], reverse=True)
    return days


def naver_index(market: str, base_date: str | None = None):
    """코스피·코스닥 지수 시세와 시장 전체 투자자별 순매수.

    base_date 가 주어지면 그 날짜의 시세·수급을 맞춘다.
    (장 마감 직후에는 네이버 지수 시세가 당일로 먼저 넘어가고 다움 종목별 수급은
     전일까지만 갱신된 경우가 있어, 기준일과 다른 날짜의 값이 섞이지 않게 한다.)
    """
    basic = _get_json(f"{NAVER}/index/{market}/basic", "https://m.stock.naver.com/")
    trend_url = f"{NAVER}/index/{market}/trend"
    trend = None
    if base_date:
        # 네이버 투자자별 매매동향은 bizdate 파라미터로 해당 거래일 값을 조회할 수 있다.
        compact = base_date.replace("-", "")
        try:
            cand = _get_json(f"{trend_url}?bizdate={compact}", "https://m.stock.naver.com/")
            if norm_date(cand.get("bizdate")) == base_date:
                trend = cand
        except RuntimeError:
            trend = None
    if trend is None:
        trend = _get_json(trend_url, "https://m.stock.naver.com/")

    close = to_num(basic.get("closePrice"))
    change = to_num(basic.get("compareToPreviousClosePrice"))
    ratio = to_num(basic.get("fluctuationsRatio"))
    direction = (basic.get("compareToPreviousPrice") or {}).get("text")
    traded_at = basic.get("localTradedAt")
    market_status = basic.get("marketStatus")

    basic_date = norm_date(str(traded_at or "")[:10])
    if base_date and basic_date and basic_date != base_date:
        # 기준일과 시세 날짜가 다르면 네이버 지수 일별 시세에서 기준일 행을 찾아 사용한다.
        try:
            prices = _get_json(
                f"{NAVER}/index/{market}/price?page=1&pageSize=30", "https://m.stock.naver.com/"
            )
        except RuntimeError:
            prices = []
        row = next(
            (p for p in prices if norm_date(p.get("localTradedAt")) == base_date), None
        )
        if row:
            close = to_num(row.get("closePrice"))
            change = to_num(row.get("compareToPreviousClosePrice"))
            ratio = to_num(row.get("fluctuationsRatio"))
            direction = (row.get("compareToPreviousPrice") or {}).get("text")
            traded_at = base_date
            market_status = "CLOSE"

    if direction == "하락":
        change = -abs(change) if change is not None else None
        ratio = -abs(ratio) if ratio is not None else None

    foreign_net = to_num(trend.get("foreignValue"))
    inst_net = to_num(trend.get("institutionalValue"))
    personal_net = to_num(trend.get("personalValue"))
    bizdate = trend.get("bizdate")
    trend_date = norm_date(bizdate)
    if base_date and trend_date and trend_date != base_date:
        # 기준일과 다른 날짜의 수급 값은 섞지 않는다.
        foreign_net = inst_net = personal_net = None
        bizdate = None

    return {
        "name": basic.get("stockName") or MARKET_NAME(market),
        "close": close,
        "change": change,
        "changePct": ratio,
        "direction": "up" if (change or 0) > 0 else ("down" if (change or 0) < 0 else "flat"),
        "foreignNet": foreign_net,
        "institutionNet": inst_net,
        "personalNet": personal_net,
        "bizdate": bizdate,
        "tradedAt": traded_at,
        "marketStatus": market_status,
    }


def MARKET_NAME(market: str) -> str:
    return MARKETS.get(market, market)


def consecutive_streak(values):
    """최신일부터 연속으로 0보다 큰 일수"""
    n = 0
    for v in values:
        if v > 0:
            n += 1
        else:
            break
    return n


def build_dataset(per_page: int = 50, sell_per_page: int = 15, history_days: int = 40, series_days: int = 10):
    # 1) 순매수/순매도 상위 수집
    raw = {}
    for market in MARKETS:
        for investor in INVESTORS:
            raw[(market, investor, "BUY")] = daum_rank(market, investor, "BUY", per_page)
            raw[(market, investor, "SELL")] = daum_rank(market, investor, "SELL", sell_per_page)

    # 순매수 목록 행에 baseDate 가 포함된 경우(과거/일부 API 버전)를 우선 후보로 모아 둔다.
    # 2026-12-22 확인 시 finance.daum.net/api/trend/investor_purchase 응답에는 baseDate 필드가 없다.
    ranking_base_date = None
    for key, rows in raw.items():
        for row in rows:
            bd = row.get("baseDate")
            if bd and (ranking_base_date is None or bd > ranking_base_date):
                ranking_base_date = bd

    # 2) 종목별 수집 대상 정리 (ETP 제외 판별용 quote 조회)
    symbols = {}
    for key, rows in raw.items():
        market, investor, flow = key
        for i, row in enumerate(rows):
            sym = row["symbolCode"]
            entry = symbols.setdefault(
                sym,
                {
                    "symbolCode": sym,
                    "code": row["code"],
                    "name": row["name"],
                    "market": market,
                    "flow": {},
                },
            )
            # 표시용 순위(원본 순위)
            entry["flow"][(investor, flow)] = {
                "rank": row["rankRaw"],
                "volume": row["volume"],
                "amount": row["amountWon"],
                "price": row["price"],
                "changeRate": row["changeRate"],
            }
            if len(entry["name"]) < len(row["name"]):
                entry["name"] = row["name"]

    sym_list = list(symbols.keys())

    def fetch_quote(sym):
        try:
            return sym, daum_quote(sym)
        except Exception as exc:  # noqa: BLE001
            return sym, {"error": str(exc)}

    quotes = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for sym, q in pool.map(fetch_quote, sym_list):
            quotes[sym] = q

    # 주권(STOCK)만 유지
    keep = []
    for sym in sym_list:
        q = quotes.get(sym) or {}
        if q.get("securityGroup") != "STOCK":
            continue
        if q.get("market") not in MARKETS:
            continue
        keep.append(sym)

    # 3) 일별 투자자 매매동향 수집
    def fetch_days(sym):
        try:
            return sym, daum_investor_days(sym, per_page=history_days)
        except Exception as exc:  # noqa: BLE001
            return sym, {"error": str(exc)}

    days_map = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for sym, d in pool.map(fetch_days, keep):
            days_map[sym] = d

    # 기준일 확인
    # 종목별 일별 투자자 매매동향(/api/investor/days)은 각 행에 거래일(date)을 포함한다.
    # 수집한 종목들의 최신 거래일 중 가장 많은 종목이 공유하는 날짜를 기준일로 삼는다.
    # (기준일과 days[0].date 가 항상 일치하므로 아래 종목 필터가 성립한다.)
    date_counts = Counter()
    for sym, days in days_map.items():
        if isinstance(days, list) and days and days[0].get("date"):
            date_counts[days[0]["date"]] += 1

    days_base_date = None
    if date_counts:
        # 최다 공유 날짜, 동률이면 더 최신 날짜
        days_base_date = sorted(date_counts.items(), key=lambda kv: (kv[1], kv[0]), reverse=True)[0][0]

    if days_base_date:
        base_date = days_base_date
        if ranking_base_date and ranking_base_date != days_base_date:
            print(
                f"[warn] 순매수 목록 기준일({ranking_base_date})과 일별 매매동향 기준일({days_base_date})이 달라 "
                f"일별 매매동향 기준일로 진행합니다.",
                file=sys.stderr,
            )
    elif ranking_base_date:
        base_date = ranking_base_date
    else:
        # 실패 시 GitHub Actions 로그에서 원인을 알 수 있도록 수집 현황을 남긴다.
        row_counts = {f"{m}/{i}/{f}": len(rows) for (m, i, f), rows in raw.items()}
        sample_row = next((r for rows in raw.values() if rows for r in rows), None)
        print(f"[diag] ranking rows per endpoint: {row_counts}", file=sys.stderr)
        print(f"[diag] ranking sample row: {sample_row}", file=sys.stderr)
        print(
            f"[diag] quotes={len(quotes)} kept={len(keep)} days={len(days_map)} "
            f"day_dates={dict(date_counts)}",
            file=sys.stderr,
        )
        raise RuntimeError("기준일(baseDate)을 확인하지 못했습니다. (investor_purchase 응답에 baseDate 없음, investor/days 응답에도 거래일 없음)")

    biz = dt.date.fromisoformat(base_date)
    base_label = f"{base_date} ({WEEKDAYS_KO[biz.weekday()]})"

    # 4) 지표 계산
    stocks = []
    # 시장·주체별 주권 기준 순위(순매수·순매도)
    rank_tables = {}
    for market in MARKETS:
        for investor in INVESTORS:
            for flow in ("BUY", "SELL"):
                rows = [
                    s
                    for s in symbols.values()
                    if s["market"] == market
                    and s["symbolCode"] in keep
                    and (investor, flow) in s["flow"]
                ]
                rows.sort(key=lambda s: s["flow"][(investor, flow)]["amount"], reverse=True)
                rank_tables[(market, investor, flow)] = [s["symbolCode"] for s in rows]

    def stock_rank(sym, market, investor, flow):
        lst = rank_tables.get((market, investor, flow), [])
        try:
            return lst.index(sym) + 1
        except ValueError:
            return None

    for sym in keep:
        s = symbols[sym]
        q = quotes.get(sym) or {}
        days = days_map.get(sym)
        if not isinstance(days, list) or not days:
            continue
        if days[0]["date"] != base_date:
            # 기준일 데이터가 없는 종목은 제외
            continue
        market = s["market"]
        code = s["code"]
        name = (q.get("name") or s["name"]).strip()
        latest = days[0]

        f_buy = s["flow"].get(("FOREIGN", "BUY"))
        i_buy = s["flow"].get(("INSTITUTION", "BUY"))
        f_sell = s["flow"].get(("FOREIGN", "SELL"))
        i_sell = s["flow"].get(("INSTITUTION", "SELL"))

        foreign_vol = latest["foreignVol"]
        inst_vol = latest["instVol"]
        # 기준일 종가: 시세 응답의 거래일이 기준일과 같으면 정규장(15:30) 종가를 쓰고,
        # 장 마감 직후처럼 시세만 먼저 다음 거래일로 넘어간 경우에는 기준일 일별 데이터의
        # 종가·등락폭을 사용한다.
        quote_date = norm_date(q.get("tradeDate"))
        if quote_date and quote_date != base_date and latest.get("close"):
            close = latest["close"]
            change_px = latest.get("changePrice")
            if change_px is not None and (close - change_px):
                change_pct = (close / (close - change_px) - 1.0) * 100.0
            else:
                change_pct = 0.0
        else:
            close = q.get("regularTradePrice") or q.get("tradePrice") or latest["close"] or 0.0
            prev_close = q.get("prevClosingPrice") or 0.0
            if close and prev_close:
                change_pct = (close / prev_close - 1.0) * 100.0
            else:
                change_pct = (q.get("changeRate") or 0.0) * 100.0

        def day_close(idx, d):
            return close if idx == 0 else (d["close"] or 0.0)

        foreign_amt_est = foreign_vol * close / 1e8  # 억원
        inst_amt_est = inst_vol * close / 1e8
        foreign_net = f_buy["amount"] / 1e8 if f_buy else None
        inst_net = i_buy["amount"] / 1e8 if i_buy else None
        foreign_sell = f_sell["amount"] / 1e8 if f_sell else None
        inst_sell = i_sell["amount"] / 1e8 if i_sell else None

        f_vol_series = [d["foreignVol"] for d in days]
        i_vol_series = [d["instVol"] for d in days]
        both_series = [1 if (d["foreignVol"] > 0 and d["instVol"] > 0) else 0 for d in days]

        f_streak = consecutive_streak(f_vol_series)
        i_streak = consecutive_streak(i_vol_series)
        both_streak = consecutive_streak(both_series)

        # 5일 누적 순매수 금액(추정): 일별 수량 × 해당일 종가
        f5 = sum(d["foreignVol"] * day_close(i, d) for i, d in enumerate(days[:5])) / 1e8
        i5 = sum(d["instVol"] * day_close(i, d) for i, d in enumerate(days[:5])) / 1e8

        # 거래량 배수: 기준일 거래량 ÷ 직전 5거래일 평균
        prev_vols = [d["volume"] for d in days[1:6] if d["volume"] > 0]
        if prev_vols and latest["volume"] > 0:
            avg_prev = sum(prev_vols) / len(prev_vols)
            volume_ratio = latest["volume"] / avg_prev if avg_prev > 0 else None
        else:
            volume_ratio = None

        high52 = q.get("high52wPrice")
        dist52 = None
        if high52 and close:
            dist52 = (close / high52 - 1.0) * 100.0

        # 외국인 보유율 5거래일 전 대비 (%, %p)
        own_now = latest["foreignOwnPct"]
        own_prev = days[5]["foreignOwnPct"] if len(days) > 5 else None
        own_chg = (own_now - own_prev) if own_prev is not None else None

        both_buy = foreign_vol > 0 and inst_vol > 0

        series = []
        for i, d in enumerate(days[:series_days]):
            series.append(
                {
                    "date": d["date"],
                    "close": day_close(i, d),
                    "volume": d["volume"],
                    "foreignVol": d["foreignVol"],
                    "instVol": d["instVol"],
                }
            )

        item = {
            "code": code,
            "symbolCode": sym,
            "name": name,
            "market": market,
            "close": close,
            "changePct": round(change_pct, 2),
            "tradingValue": r1((latest.get("tradingValue") or 0) / 1e8),
            "marketCap": r1((q.get("marketCap") or 0) / 1e8),
            "marketCapRank": q.get("marketCapRank"),
            "foreignNet": r1(foreign_net) if foreign_net is not None else None,
            "institutionNet": r1(inst_net) if inst_net is not None else None,
            "foreignSell": r1(foreign_sell) if foreign_sell is not None else None,
            "institutionSell": r1(inst_sell) if inst_sell is not None else None,
            "foreignVol": foreign_vol,
            "institutionVol": inst_vol,
            "foreignAmtEst": r1(foreign_amt_est),
            "institutionAmtEst": r1(inst_amt_est),
            "foreignRank": stock_rank(sym, market, "FOREIGN", "BUY"),
            "institutionRank": stock_rank(sym, market, "INSTITUTION", "BUY"),
            "foreignSellRank": stock_rank(sym, market, "FOREIGN", "SELL"),
            "institutionSellRank": stock_rank(sym, market, "INSTITUTION", "SELL"),
            "foreignStreak": f_streak,
            "institutionStreak": i_streak,
            "bothStreak": both_streak,
            "bothBuy": both_buy,
            "foreignNet5d": r1(f5),
            "institutionNet5d": r1(i5),
            "combinedNet5d": r1(f5 + i5),
            "foreignOwnPct": round(own_now, 2),
            "foreignOwnChg5d": round(own_chg, 2) if own_chg is not None else None,
            "volumeRatio": round(volume_ratio, 2) if volume_ratio is not None else None,
            "volumeSurge": bool(volume_ratio is not None and volume_ratio >= 2.0),
            "high52wPrice": high52,
            "distTo52wHighPct": round(dist52, 2) if dist52 is not None else None,
            "days": series,
            "historyDays": len(days),
        }
        stocks.append(item)

    # 5) 시장 지수·전체 수급
    market_block = {}
    for market in MARKETS:
        try:
            market_block[market] = naver_index(market, base_date)
        except Exception as exc:  # noqa: BLE001
            print(f"[warn] index fetch failed {market}: {exc}", file=sys.stderr)
            market_block[market] = {"name": MARKET_NAME(market), "error": str(exc)}
        time.sleep(0.2)

    # 6) 화면 필터(기법별 필터 뷰)용 집계 — 조건은 데이터 필터일 뿐 추천이 아님
    def by_market(items, market=None):
        return [x for x in items if market in (None, "ALL", x["market"])]

    universe = len(stocks)
    screens = []

    def add_screen(sid, label, desc, items, sort_key, limit=30):
        rows = sorted(items, key=sort_key, reverse=True)[:limit]
        screens.append(
            {
                "id": sid,
                "label": label,
                "desc": desc,
                "count": len(items),
                "codes": [x["code"] for x in rows],
            }
        )

    add_screen(
        "both-streak",
        "연속 기관·외인 양매수",
        "외국인과 기관이 2거래일 이상 연속 같은 종목을 순매수한 조건입니다.",
        [x for x in stocks if x["bothStreak"] >= 2],
        lambda x: (x["bothStreak"], x["combinedNet5d"] or 0),
    )
    add_screen(
        "volume-surge-flow",
        "거래량 급증 수급 유입",
        "기준일 거래량이 직전 5거래일 평균의 2배 이상이고, 외국인 또는 기관이 순매수한 조건입니다.",
        [x for x in stocks if x["volumeRatio"] and x["volumeRatio"] >= 2.0 and (x["foreignVol"] > 0 or x["institutionVol"] > 0)],
        lambda x: (x["volumeRatio"] or 0),
    )
    add_screen(
        "foreign-streak",
        "외국인 연속 순매수",
        "외국인이 3거래일 이상 연속 순매수한 조건입니다.",
        [x for x in stocks if x["foreignStreak"] >= 3],
        lambda x: (x["foreignStreak"], x["foreignNet5d"] or 0),
    )
    add_screen(
        "inst-streak",
        "기관 연속 순매수",
        "기관이 3거래일 이상 연속 순매수한 조건입니다.",
        [x for x in stocks if x["institutionStreak"] >= 3],
        lambda x: (x["institutionStreak"], x["institutionNet5d"] or 0),
    )
    add_screen(
        "both-volume",
        "양매수 + 거래량 동반",
        "기준일 외국인·기관 동반 순매수이면서 거래량이 직전 5거래일 평균의 1.5배 이상인 조건입니다.",
        [x for x in stocks if x["bothBuy"] and (x["volumeRatio"] or 0) >= 1.5],
        lambda x: (x["volumeRatio"] or 0, x["combinedNet5d"] or 0),
    )
    add_screen(
        "near-52w-high",
        "52주 신고가 10% 이내 근접 + 수급 유입",
        "기준일 종가가 52주 최고가의 90% 이상이면서 외국인 또는 기관이 순매수한 조건입니다.",
        [
            x
            for x in stocks
            if x["distTo52wHighPct"] is not None
            and x["distTo52wHighPct"] >= -10.0
            and (x["foreignVol"] > 0 or x["institutionVol"] > 0)
        ],
        lambda x: (x["distTo52wHighPct"] if x["distTo52wHighPct"] is not None else -100.0),
    )

    # 7) 오늘의 수급 브리프 (사실만)
    brief = build_brief(stocks, market_block, base_date, base_label)
    surge_flow = [
        x for x in stocks if x["volumeSurge"] and (x["foreignVol"] > 0 or x["institutionVol"] > 0)
    ]
    screens_stats = {
        "universe": universe,
        "bothBuyCount": len([x for x in stocks if x["bothBuy"]]),
        "volumeSurgeCount": len(surge_flow),
        "foreignBuyCount": len([x for x in stocks if x["foreignVol"] > 0]),
        "instBuyCount": len([x for x in stocks if x["institutionVol"] > 0]),
    }

    dataset = {
        "meta": {
            "service": "수급레이더",
            "version": "1.0.0",
            "baseDate": base_date,
            "baseDateLabel": base_label,
            "generatedAt": dt.datetime.now(dt.timezone(dt.timedelta(hours=9))).isoformat(timespec="seconds"),
            "timezone": "Asia/Seoul",
            "marketStatus": "장 마감",
            "sources": SOURCES,
            "methodology": METHODOLOGY,
            "disclaimer": DISCLAIMER,
            "notice": "무료 · 회원가입 없음 · 광고 및 제휴 없음",
        },
        "market": market_block,
        "stats": screens_stats,
        "brief": brief,
        "screens": screens,
        "stocks": stocks,
    }
    return dataset


def fmt_won_eok(v):
    """억원 단위 값을 '1조 3,015억' / '4,757억' 처럼 표기"""
    if v is None:
        return "—"
    sign = "+" if v > 0 else ("-" if v < 0 else "")
    a = abs(v)
    if a >= 10000:
        jo = int(a // 10000)
        eok = int(round(a - jo * 10000))
        return f"{sign}{jo:,}조 {eok:,}억"
    return f"{sign}{int(round(a)):,}억"


def build_brief(stocks, market, base_date, base_label):
    def top(items, key):
        items = [x for x in items if x.get(key) is not None]
        if not items:
            return None
        return sorted(items, key=lambda x: x[key], reverse=True)[0]

    kospi = market.get("KOSPI", {})
    kosdaq = market.get("KOSDAQ", {})

    lines = []

    def market_line(name, m):
        if m.get("close") is None:
            return None
        pct = m.get("changePct") or 0
        sign = "+" if pct > 0 else ""
        line = f"{name} {m['close']:,.2f}({sign}{pct:.2f}%) 마감"
        flows = []
        if m.get("institutionNet") is not None:
            flows.append(f"기관 순매수 {fmt_won_eok(m.get('institutionNet'))}")
        if m.get("foreignNet") is not None:
            flows.append(f"외국인 순매수 {fmt_won_eok(m.get('foreignNet'))}")
        if flows:
            line += " · " + " · ".join(flows)
        return line

    k = market_line("코스피", kospi)
    if k:
        lines.append(k)
    q = market_line("코스닥", kosdaq)
    if q:
        lines.append(q)
    market_lines_count = len(lines)

    # 종목 사실 2줄
    kospi_stocks = [x for x in stocks if x["market"] == "KOSPI"]
    kosdaq_stocks = [x for x in stocks if x["market"] == "KOSDAQ"]
    f_top = top([x for x in kospi_stocks if (x.get("foreignNet") or 0) > 0], "foreignNet")
    i_top = top([x for x in kospi_stocks if (x.get("institutionNet") or 0) > 0], "institutionNet")
    f_top_q = top([x for x in kosdaq_stocks if (x.get("foreignNet") or 0) > 0], "foreignNet")
    i_top_q = top([x for x in kosdaq_stocks if (x.get("institutionNet") or 0) > 0], "institutionNet")

    def streak_txt(n):
        return f", {n}거래일 연속" if n and n >= 2 else ""

    kospi_top_line = None
    if f_top and i_top:
        kospi_top_line = (
            f"코스피 외국인 순매수 1위 {f_top['name']}({fmt_won_eok(f_top['foreignNet'])}{streak_txt(f_top['foreignStreak'])}) · "
            f"기관 순매수 1위 {i_top['name']}({fmt_won_eok(i_top['institutionNet'])}{streak_txt(i_top['institutionStreak'])})"
        )
        lines.append(kospi_top_line)
    kosdaq_top_line = None
    if f_top_q and i_top_q:
        kosdaq_top_line = (
            f"코스닥 외국인 순매수 1위 {f_top_q['name']}({fmt_won_eok(f_top_q['foreignNet'])}{streak_txt(f_top_q['foreignStreak'])}) · "
            f"기관 순매수 1위 {i_top_q['name']}({fmt_won_eok(i_top_q['institutionNet'])}{streak_txt(i_top_q['institutionStreak'])})"
        )
        lines.append(kosdaq_top_line)

    both = [x for x in stocks if x["bothBuy"]]
    both_top = sorted(both, key=lambda x: (x["combinedNet5d"] or 0), reverse=True)[0] if both else None
    surge = [x for x in stocks if x["volumeSurge"] and (x["foreignVol"] > 0 or x["institutionVol"] > 0)]
    surge_top = sorted(surge, key=lambda x: x["volumeRatio"] or 0, reverse=True)[0] if surge else None
    if both_top:
        line = (
            f"외국인·기관 동반 순매수 {len(both)}종목(수집 상위권 기준) 중 5일 누적 상위 {both_top['name']}"
            f"({MARKETS.get(both_top['market'], both_top['market'])}, 외국인 {fmt_won_eok(both_top['foreignNet'])}·기관 {fmt_won_eok(both_top['institutionNet'])})"
        )
        if surge_top:
            line += f" · 거래량 급증(직전 5일 평균 2배 이상) {len(surge)}종목, 최대 {surge_top['name']}({surge_top['volumeRatio']:.1f}배)"
        lines.append(line)
    elif surge_top:
        lines.append(f"거래량 급증(직전 5일 평균 2배 이상) {len(surge)}종목, 최대 {surge_top['name']}({surge_top['volumeRatio']:.1f}배)")

    # 핵심 포인트 3줄(사실 기반): 시장 2줄 + 종목 1줄
    key_points = []
    if k:
        key_points.append(k)
    if q:
        key_points.append(q)
    if kospi_top_line and kosdaq_top_line:
        key_points.append(kospi_top_line + " / " + kosdaq_top_line)
    elif kospi_top_line:
        key_points.append(kospi_top_line)
    elif both:
        key_points.append(lines[-1])
    if len(key_points) < 3 and len(lines) >= 3:
        for ln in lines:
            if ln not in key_points:
                key_points.append(ln)
            if len(key_points) >= 3:
                break

    return {
        "dateLabel": base_label,
        "headline": f"{base_label} 수급 브리프",
        "lines": lines,
        "keyPoints": key_points,
        "stats": {
            "bothBuy": len(both),
            "volumeSurge": len(surge),
        },
    }


def main():
    ap = argparse.ArgumentParser(description="수급레이더 일별 수급 데이터 수집")
    ap.add_argument("--out", default=None, help="출력 JSON 경로 (기본: ../data/latest.json)")
    ap.add_argument("--per-page", type=int, default=50, help="시장·주체별 순매수 상위 수집 수 (기본 50)")
    ap.add_argument("--sell-per-page", type=int, default=15, help="순매도 상위 수집 수 (기본 15)")
    ap.add_argument("--history-days", type=int, default=40, help="연속 일수 계산용 일별 데이터 수 (기본 40)")
    args = ap.parse_args()

    here = Path(__file__).resolve().parent
    out_path = Path(args.out) if args.out else (here.parent / "data" / "latest.json")
    out_path.parent.mkdir(parents=True, exist_ok=True)

    t0 = time.time()
    dataset = build_dataset(
        per_page=args.per_page,
        sell_per_page=args.sell_per_page,
        history_days=args.history_days,
    )
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(dataset, f, ensure_ascii=False, separators=(",", ":"))
    size_kb = os.path.getsize(out_path) / 1024.0
    meta = dataset["meta"]
    print(f"[sugup-radar] baseDate={meta['baseDate']} stocks={len(dataset['stocks'])} -> {out_path} ({size_kb:.1f} KB) in {time.time()-t0:.1f}s")
    for m, v in dataset["market"].items():
        print(f"  {m}: close={v.get('close')} chg={v.get('changePct')}% foreign={v.get('foreignNet')} inst={v.get('institutionNet')}")
    for line in dataset["brief"]["lines"]:
        print("  •", line)


if __name__ == "__main__":
    main()
