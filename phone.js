/* 작은 화면(폰·세로 태블릿): 화면 전체를 비율대로 줄이고, 그래도 넓은 표·자리표는 폭에 맞게 더 줄여 모두 보이게 함 (ver1·ver2 함께 씀) */
(function () {
  var PAGE = 520, SMALLEST = 0.4, meta = document.querySelector('meta[name=viewport]');
  function view() { // 폰을 세로로 들면 520 폭으로 그린 뒤 화면에 맞게 줄임. 두 손가락 확대도 됨
    var a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height), side = Math.abs(window.orientation || 0) === 90;
    var phone = window.orientation !== undefined && a < PAGE;
    var want = !phone ? 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no' : side ? 'width=' + Math.max(b, 760) + ', user-scalable=yes' : 'width=' + PAGE + ', user-scalable=yes';
    if (meta.getAttribute('content') !== want) meta.setAttribute('content', want);
  }
  view(); window.addEventListener('orientationchange', function () { view(); setTimeout(view, 300); });

  var WIDE = '.seat-grid, .v2-table, .stats-table, .stu-table, #clTable', asked = false;
  function fitWide() {
    asked = false; if (innerWidth > 1100) { document.querySelectorAll('[data-zoomed]').forEach(function (e) { e.style.zoom = ''; e.removeAttribute('data-zoomed'); }); return; }
    document.querySelectorAll(WIDE).forEach(function (e) {
      if (!e.offsetParent) return; if (e.dataset.zoomed) { e.style.zoom = ''; delete e.dataset.zoomed; }
      var ps = getComputedStyle(e.parentElement), room = e.parentElement.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight), need = e.offsetWidth;
      if (e.classList.contains('seat-grid')) { var s = getComputedStyle(e), t = s.gridTemplateColumns.split(' '); need = t.reduce(function (n, x) { return n + (parseFloat(x) || 0); }, 0) + (t.length - 1) * (parseFloat(s.columnGap) || 0) + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + 6; }
      if (need > room + 1) {
        if (e.classList.contains('stats-table')) e.parentElement.classList.add('stats-scroll'); // 칸이 아주 많은 표는 읽을 수 있을 만큼만 줄이고 옆으로 밀어 봄
        e.style.zoom = Math.max(e.classList.contains('stats-table') ? 0.62 : SMALLEST, Math.floor(room / need * 1000) / 1000); e.dataset.zoomed = '1';
      }
    });
  }
  function ask() { if (!asked) { asked = true; requestAnimationFrame(fitWide); } }
  document.addEventListener('DOMContentLoaded', function () {
    ask(); window.addEventListener('resize', ask); document.addEventListener('click', function () { setTimeout(ask, 0); });
    new MutationObserver(ask).observe(document.querySelector('.container') || document.body, { childList: true, subtree: true });
  });
})();
