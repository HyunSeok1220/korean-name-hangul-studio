/* 통합 허브 — 직군 탭 전환 · 마지막 탭 기억 · 하단 한 손 조작 바 연결 */
(function () {
  'use strict';
  var TABS = ['accounting', 'sales', 'planning', 'executive', 'devqa', 'hr', 'cs', 'marketing'];
  var rail = document.getElementById('roleRail');
  var rootEl = document.getElementById('moduleRoot');
  var bar = document.querySelector('.handbar-in');
  var current = null;

  function buildRail() {
    rail.innerHTML = TABS.map(function (id) {
      var d = OT.modules[id];
      if (!d) return '';
      return '<button type="button" class="role-tab" role="tab" data-id="' + id + '" style="--tab-c:' + d.accent.main + '" aria-selected="false">' +
        '<span class="rt-ico" aria-hidden="true">' + d.icon + '</span><span>' + d.tab + '</span><span class="rt-dot" aria-hidden="true"></span></button>';
    }).join('');
  }
  function setActive(id) {
    Array.prototype.forEach.call(rail.querySelectorAll('.role-tab'), function (b) {
      var on = b.getAttribute('data-id') === id;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && b.scrollIntoView) {
        try { b.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); } catch (e) {}
      }
    });
  }
  function open(id) {
    if (TABS.indexOf(id) < 0) id = 'accounting';
    OT.store.set('toolkit.tab', id);
    setActive(id);
    current = OT.mountModule(id, rootEl);
  }

  rail.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.role-tab') : null;
    if (!b) return;
    var id = b.getAttribute('data-id');
    open(id);
    var y = rail.getBoundingClientRect().top + window.pageYOffset - 6;
    try { window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); } catch (err) { window.scrollTo(0, 0); }
  });

  bar.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-hand]') : null;
    if (!b) return;
    var h = b.getAttribute('data-hand');
    if (h === 'copy') { if (current && current.quickCopy) current.quickCopy(); }
    else if (h === 'share') { if (current && current.quickShare) current.quickShare(); }
    else if (h === 'top') { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) { window.scrollTo(0, 0); } }
  });

  buildRail();
  var last = OT.store.get('toolkit.tab', 'accounting');
  open(last);
})();
