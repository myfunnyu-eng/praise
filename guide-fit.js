/* 오늘의 안내: 상자 크기는 고정하고, 글자가 상자를 가득 채우도록 크기를 자동으로 맞춤 (ver1·ver2 함께 씀) */
(function () {
  var MIN = 15, MAX = 150, pen = document.createElement('canvas').getContext('2d');
  /** 가장 긴 낱말의 너비 (글자 크기 100px 기준): 낱말 가운데가 잘려 줄이 바뀌지 않게 함 */
  function widestWord(text, st) { pen.font = st.fontWeight + ' 100px ' + st.fontFamily; return text.split(/\s+/).reduce(function (w, x) { return Math.max(w, pen.measureText(x).width); }, 0); }
  function fit(el) {
    if (!el || !el.clientHeight || !el.clientWidth) return; // 화면에 안 보일 때
    var st = getComputedStyle(el), text = el.tagName === 'TEXTAREA' ? (el.value || el.placeholder) : el.textContent;
    var w = el.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight), word = widestWord(text, st);
    var set = function (n) { el.style.setProperty('font-size', n + 'px', 'important'); };
    var top = Math.floor(Math.min(MAX, el.clientHeight * 0.42, el.tagName === 'TEXTAREA' && !el.value ? 40 : MAX));
    if (word > 0) top = Math.min(top, Math.floor(w * 0.97 / word * 100));
    el.style.overflowY = 'hidden';
    var lo = MIN, hi = Math.max(MIN, top);
    while (lo < hi) { var mid = Math.ceil((lo + hi) / 2); set(mid); if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) lo = mid; else hi = mid - 1; }
    set(lo); if (el.scrollHeight > el.clientHeight + 1) el.style.overflowY = 'auto'; // 가장 작게 해도 넘치면 그때만 스크롤
  }
  var els = ['guide-morning', 'guide-homework-list', 'guide-events'].map(function (id) { return document.getElementById(id); });
  window.fitGuide = function () { els.forEach(fit); };
  els.forEach(function (el) { el.addEventListener('input', function () { fit(el); }); });
  if (window.ResizeObserver) { var ro = new ResizeObserver(function (list) { requestAnimationFrame(function () { list.forEach(function (x) { fit(x.target); }); }); }); els.forEach(function (el) { ro.observe(el); }); }
  if (document.fonts) { document.fonts.ready.then(window.fitGuide); document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', window.fitGuide); }
})();
