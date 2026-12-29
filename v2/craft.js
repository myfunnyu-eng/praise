/* 칭찬오름밭 ver2 의 그림과 움직임: 직접 그린 아이콘, 오름 능선 메뉴, 유채꽃이 피는 오늘 화면, 누를 때의 반응 */
const ICONS = {
  brand: '<path class="f" d="M1.5 20.5C6 20 6.6 11.5 9.6 10.4c1.2-.4 1.8.5 2.8.5s1.7-.9 2.8-.5C18 11.500 18 20 22.500 20.500Z"/><path d="M12.300 10.600V5.800M12.300 7.400C12.200 5 10.500 3.700 8.300 3.700c0 2.300 1.600 3.700 4 3.700ZM12.400 6c.1-2.100 1.600-3.300 3.700-3.300 0 2.100-1.500 3.300-3.700 3.300Z"/>',
  today: '<g class="a-rise"><circle class="f" cx="12" cy="10.500" r="4"/><path d="M12 2.800v1.500M6.300 4.900l1 1.100M17.700 4.900l-1 1.100M3.600 10.600h1.600M18.800 10.600h1.600"/></g><path class="p" d="M2 20.600c3.700-.2 4.700-4.900 8-4.900.9 0 1.300.5 2 .5s1.100-.5 2-.5c3.300 0 4.300 4.700 8 4.900Z"/>',
  check: '<rect class="f" x="3.800" y="3.800" width="16.400" height="16.400" rx="5"/><path class="a-draw" pathLength="1" d="m7.900 12.300 2.900 2.900 5.500-6"/>',
  praise: '<g class="a-swing"><path class="p" d="M8.300 13.800 7 21l5-2.500L17 21l-1.300-7.200"/><circle class="f" cx="12" cy="8.900" r="6"/><path d="m12 5.900 1 1.900 2.100.3-1.500 1.500.3 2.100-1.900-1-1.900 1 .3-2.100-1.500-1.500 2.100-.3Z"/></g>',
  stats: '<path d="M3 20.500h18"/><rect class="f a-bar" x="4.800" y="13" width="3.600" height="7.500" rx="1.200"/><rect class="f a-bar" x="10.200" y="8.500" width="3.600" height="12" rx="1.200"/><rect class="f a-bar" x="15.600" y="4" width="3.600" height="16.500" rx="1.200"/>',
  tools: '<path d="M10 2.700h4M12 2.700v2.500M18.200 6.500l1.300 1.300"/><circle class="f" cx="12" cy="13" r="7.800"/><path class="a-hand" d="M12 13V8.600"/>',
  setup: '<path d="M3.500 7h17M3.500 12h17M3.500 17h17"/><circle class="s a-kr" cx="8" cy="7" r="2.200"/><circle class="s a-kl" cx="15.500" cy="12" r="2.200"/><circle class="s a-kr" cx="9.500" cy="17" r="2.200"/>',
  onepass: '<path d="M10.500 6h10M10.500 12h10M10.500 18h10"/><path class="a-draw" pathLength="1" d="m3 6 1.500 1.500L7.300 4.600M3 12l1.500 1.500 2.800-2.900M3 18l1.500 1.500 2.800-2.900"/>',
  summit: '<path class="f" d="M2 20.500 9.500 9l3.500 4.500 2.200-2.800L22 20.500Z"/><path d="M9.500 9V3"/><path class="p a-flag" d="M9.500 3.200c2-.8 3 .9 5.500.1v3.500c-2.500.8-3.500-.9-5.500-.1Z"/>',
  missions: '<path class="p" d="M1.800 20.700c4.700-.2 4.900-7.400 8-7.400 1 0 1.400.6 2.200.6s1.200-.6 2.200-.6c3.100 0 3.300 7.200 8 7.400Z"/><path d="M12 13.700V3"/><path class="f a-flag" d="M12 3.200c2.600-1 3.700 1.200 6.500.2v4.700c-2.800 1-3.900-1.200-6.500-.2Z"/>',
  homework: '<path class="f" d="M6.500 3.500h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-11Z"/><path d="M6.500 3.500v17M4.300 7.500h3.400M4.300 12h3.400M4.300 16.500h3.400M10.500 8.500h5.500M10.500 12h4"/>',
  role: '<g class="a-swing"><path d="M15.700 2.800 12.600 11"/><path class="f" d="M9 10.200c2.300-.4 5.200.7 6.700 2.500l-2 8.100c-3.900.1-7.700-1.400-10.200-4Z"/><path d="m9.200 14.200-1.600 4.300M12.400 15.500l-1.200 4.700"/></g>',
  rolepick: '<g class="a-swing"><rect class="f" x="4" y="4" width="16" height="16" rx="4.500"/><path d="M8.600 8.600v.1M15.400 8.600v.1M12 12v.1M8.600 15.400v.1M15.400 15.400v.1" stroke-width="2.600"/></g>',
  checklist: '<rect class="f" x="4.500" y="4.500" width="15" height="16.500" rx="3"/><path class="s" d="M9 3h6v3.200H9z"/><path d="M12.500 11h4M12.500 16h4"/><path class="a-draw" pathLength="1" d="m7.400 11 1.100 1.100 2-2.200M7.400 16l1.100 1.100 2-2.200"/>',
  speech: '<path class="f" d="M12 3.500c5 0 8.800 3 8.800 7s-3.800 7-8.800 7c-.9 0-1.800-.1-2.600-.3L5 20.300l.6-4.600c-1.500-1.300-2.400-3.100-2.400-5.200 0-4 3.800-7 8.800-7Z"/><path class="a-draw" pathLength="1" d="M8 9h8M8 12.500h5"/>',
  angel: '<g class="a-swing"><path d="M12.200 12c.2 3.200 1 6 3.300 9"/><path class="f" d="M12 11.800C9 11.600 7.300 9.900 7.700 7.900c.4-1.700 2.400-1.900 3.300-.6.200-1.600 1.300-2.700 2.700-2.300 1.900.5 1.900 3.300-1.700 6.800Z" transform="rotate(-12 12 12)"/><path class="f" d="M12 11.800c.200-3 1.900-4.700 3.900-4.300 1.700.4 1.900 2.400.6 3.300 1.600.2 2.700 1.300 2.300 2.700-.5 1.900-3.300 1.900-6.800-1.700Z"/><path class="f" d="M12 11.800c-.2 3-1.900 4.700-3.900 4.300-1.700-.4-1.900-2.400-.6-3.300-1.600-.2-2.700-1.300-2.300-2.700.5-1.900 3.300-1.900 6.800 1.700Z"/></g>',
  redcard: '<path d="M4.200 8.200 13 4"/><g class="a-swing"><rect class="f" x="8" y="4.300" width="10.500" height="15.500" rx="2.200" transform="rotate(10 13 12)"/><path d="M13.700 8.700 13 13M12.600 15.800v.1"/></g>',
  timer: '<path d="M10 2.700h4M12 2.700v2.500M18.200 6.500l1.300 1.300"/><circle class="f" cx="12" cy="13" r="7.800"/><path class="a-hand" d="M12 13V8.600"/>',
  seat: '<path d="M7 3.500h10"/><rect class="f" x="3.500" y="7.500" width="7" height="5" rx="1.500"/><rect class="f" x="13.500" y="7.500" width="7" height="5" rx="1.500"/><rect class="f" x="3.500" y="15.500" width="7" height="5" rx="1.500"/><rect class="s" x="13.500" y="15.500" width="7" height="5" rx="1.500"/>',
  coupon: '<path class="f" d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4Z"/><path d="M14.500 6v2M14.500 11v2M14.500 16v2M7 10.500h4M7 13.500h3"/>',
  settings: '<circle class="f" cx="12" cy="12" r="6.300"/><circle class="s" cx="12" cy="12" r="2.400"/><path class="a-spin" d="M12 2.800v2.900M12 18.300v2.900M2.800 12h2.900M18.300 12h2.900M5.500 5.500l2 2M16.500 16.500l2 2M18.500 5.500l-2 2M7.500 16.500l-2 2"/>',
  event: '<rect class="f" x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M3.500 10h17M8 3v4M16 3v4"/><path class="s" d="m12 12.200.9 1.700 1.900.3-1.400 1.300.3 1.900-1.700-.9-1.700.9.300-1.900-1.400-1.300 1.900-.3Z"/>',
  morning: '<path class="f" d="M12 6.500C10 4.900 7 4.500 3.500 4.800v13.400c3.500-.3 6.500.1 8.500 1.800 2-1.700 5-2.100 8.500-1.800V4.800C17 4.500 14 4.900 12 6.500Z"/><path d="M12 6.500V20M6.300 8.500c1.200 0 2.200.2 3.200.6M6.300 12c1.200 0 2.200.2 3.200.6M17.700 8.500c-1.200 0-2.200.2-3.200.6"/>'
};
ICONS.control = ICONS.setup; ICONS.guide = ICONS.today;
function icon(name) { return '<span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg></span>'; }
function noEmoji(t) { return String(t).replace(/^(?:[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{2699}]|\s)+/u, ''); }
const stillMode = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 메뉴: 오름 능선이 고른 메뉴로 미끄러져 감 ---------- */
let ridgeAt = null, subAt = null;
function craftNav(g) {
  const again = document.body.dataset.g === g; document.body.dataset.g = g;
  const group = document.getElementById('nav-main-group'), ridge = document.getElementById('nav-ridge'), b = group.querySelector('[data-g=' + g + ']');
  const put = () => { ridge.style.width = b.offsetWidth + 34 + 'px'; ridge.style.transform = 'translateX(' + (b.offsetLeft - 17) + 'px)'; };
  put(); ridge.classList.add('on');
  if (!again) { play(b.querySelector('svg')); if (ridgeAt !== null && ridgeAt !== g && !stillMode()) ridge.firstElementChild.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.55)', offset: .35 }, { transform: 'scaleY(1.1)', offset: .75 }, { transform: 'scaleY(1)' }], { duration: 520, easing: 'ease-in-out' }); }
  ridgeAt = g;
  const on = document.querySelector('#subtabs button.active');
  if (on && on.offsetParent) {
    const now = { g: g, x: on.offsetLeft, w: on.offsetWidth }; play(on.querySelector('svg'));
    if (subAt && subAt.g === g && subAt.x !== now.x && !stillMode()) on.animate([{ '--sx': subAt.x - now.x + 'px', '--sw': subAt.w / now.w }, { '--sx': '0px', '--sw': 1 }], { duration: 340, easing: 'cubic-bezier(.3,1.25,.5,1)' });
    subAt = now;
  }
}
function play(svg) { if (!svg) return; svg.classList.remove('play'); void svg.getBoundingClientRect(); svg.classList.add('play'); }
window.addEventListener('resize', () => { if (ridgeAt) craftNav(ridgeAt); });
if (document.fonts) document.fonts.ready.then(() => { if (ridgeAt) craftNav(ridgeAt); });

/* ---------- 그림 넣기: 제목 앞 이모지를 같은 그림체의 아이콘으로 ---------- */
document.querySelectorAll('.ic[data-ic]').forEach(e => { e.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[e.dataset.ic] + '</svg>'; });
function dropEmoji(el) { const t = [...el.childNodes].find(n => n.nodeType === 3 && n.data.trim()); if (t) { const v = noEmoji(t.data); if (v && v !== t.data) t.data = v; } const fa = el.querySelector(':scope > i[class*=fa-]'); if (fa) fa.remove(); }
document.querySelectorAll('.tab-content').forEach(tab => {
  const name = tab.id.slice(4);
  tab.querySelectorAll('.section-title').forEach(t => { dropEmoji(t); if (ICONS[name]) t.insertAdjacentHTML('afterbegin', icon(name)); });
  tab.querySelectorAll('.sub-nav button, .v2-card h3, .intro-card-title').forEach(dropEmoji);
});
{ const t = document.querySelector('.tm-widget-title'); dropEmoji(t); t.insertAdjacentHTML('afterbegin', icon('timer')); }
[['morning', 'morning'], ['homework', 'homework'], ['event', 'event']].forEach((p, i) => { const h = document.querySelectorAll('#tab-guide .guide-box h3')[i]; if (h) { dropEmoji(h); h.insertAdjacentHTML('afterbegin', icon(p[1])); } });
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.querySelectorAll) n.querySelectorAll('.v2-card h3').forEach(dropEmoji); if (n.matches && n.matches('.sub-nav button')) dropEmoji(n); }))).observe(document.getElementById('tab-stats'), { childList: true, subtree: true });

/* ---------- 오늘 화면: 오늘 모은 칭찬만큼 유채꽃이 피는 밭 ---------- */
const FLOWER_MAX = 70;
function seeded(n) { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
function flowerSpot(i) { const d = seeded(i * 3 + 1); return { x: 28 + ((i * 0.61803 + seeded(i) * .06) % 1) * 1144, y: 176 + d * 34, s: .72 + d * .5 }; }
function flowerSvg(i, fresh) {
  const f = flowerSpot(i), h = 20 + seeded(i * 7) * 12;
  return '<g transform="translate(' + f.x.toFixed(1) + ' ' + f.y.toFixed(1) + ') scale(' + f.s.toFixed(2) + ')"><g class="fl' + (fresh ? ' fresh' : '') + '" style="--d:' + (seeded(i * 5) * -6).toFixed(1) + 's"><path d="M0 0Q1 ' + (-h / 2) + ' 0 ' + -h + '" stroke="#5c9650" stroke-width="2.200" fill="none"/><path d="M0 ' + -h * .35 + 'q7 -1 9 -7q-7 0 -9 7" fill="#6ba65c"/><g transform="translate(0 ' + -h + ')" fill="#f3c21f"><circle cx="-3.700" cy="-2" r="3.900"/><circle cx="3.700" cy="-2" r="3.900"/><circle cx="-2.200" cy="3" r="3.900"/><circle cx="2.200" cy="3" r="3.900"/><circle r="2.100" fill="#d9871b"/></g></g></g>';
}
function stoneWall() { // 돌담: 크기가 조금씩 다른 돌을 두 줄로
  let h = '', n = 1; for (let row = 0; row < 2; row++) { let x = -14 - row * 9; while (x < 1210) { const w = 20 + seeded(n) * 17, t = 11 + seeded(n + 50) * 3; h += '<rect x="' + x.toFixed(1) + '" y="' + (163 - row * 11.500 + seeded(n + 9) * 1.500).toFixed(1) + '" width="' + (w - 1.500).toFixed(1) + '" height="' + t.toFixed(1) + '" rx="5" fill="' + ['#6f7d7a', '#7d8b87', '#64726f', '#8a9692'][Math.floor(seeded(n + 3) * 4)] + '"/>'; x += w; n++; } } return h;
}
function sunSpot(d) { const t = Math.min(1, Math.max(0, (d.getHours() + d.getMinutes() / 60 - 7) / 11)); return { x: 120 + t * 960, y: 118 - Math.sin(t * Math.PI) * 78 }; }
let flowersNow = -1;
function drawField() {
  const box = document.getElementById('field-scene'), d = new Date(), h = d.getHours(), s = sunSpot(d);
  document.body.dataset.sky = h < 9 ? 'dawn' : h < 15 ? 'day' : 'late';
  document.getElementById('field-date').innerHTML = (d.getMonth() + 1) + '월 ' + d.getDate() + '일 <span>' + ['일', '월', '화', '수', '목', '금', '토'][d.getDay()] + '요일</span>';
  if (!box.firstChild) box.innerHTML = '<svg viewBox="0 0 1200 214" preserveAspectRatio="xMidYMax slice"><circle id="field-sun" r="25" fill="#ffd45e"/>' +
    '<g class="mist" transform="translate(0 16)"><path d="M560 50h150a13 13 0 0 0 0-26 9 9 0 0 0-8 3 26 26 0 0 0-49-6 19 19 0 0 0-31 5 12 12 0 0 0-12-2h-50a13 13 0 0 0 0 26Z" fill="#fff" opacity=".85"/><path d="M820 88h120a11 11 0 0 0 0-22 8 8 0 0 0-7 2 21 21 0 0 0-40-4 15 15 0 0 0-24 4h-49a10 10 0 0 0 0 20Z" fill="#fff" opacity=".7"/></g>' +
    '<path d="M0 150C90 146 150 92 226 80c22-3 36 9 58 9s34-12 56-9c80 12 120 62 210 66 70 2 110-30 168-36 18-2 30 6 48 6s32-8 50-6c92 12 150 44 384 32v72H0Z" fill="#a9cbbb"/>' +
    '<path d="M330 160c120-4 170-82 262-92 26-2 40 13 64 13s38-15 64-13c96 10 140 84 270 90l210 2v54H330Z" fill="#86b695"/>' +
    '<path d="M0 158c160-14 330 8 560 0s420-10 640 2v54H0Z" fill="#6fa77a"/>' + stoneWall() + '<path d="M0 176h1200v38H0Z" fill="#8fbf74"/><path d="M0 190c220-7 420 6 640 0s400-6 560 1M0 205c260-7 480 5 700 0s360-5 500 0" stroke="#7bae62" stroke-width="3" fill="none"/><g id="field-flowers"></g></svg>';
  const sun = document.getElementById('field-sun'); sun.setAttribute('cx', s.x); sun.setAttribute('cy', s.y);
  const b = document.querySelector('#guide-together b'), n = Math.min(FLOWER_MAX, Math.max(0, parseInt(b ? b.textContent.replace(/\D/g, '') : '0', 10) || 0));
  if (n !== flowersNow) { const g = document.getElementById('field-flowers'); g.innerHTML = Array.from({ length: n }, (_, i) => i).sort((a, c) => flowerSpot(a).y - flowerSpot(c).y).map(i => flowerSvg(i, i >= flowersNow)).join(''); flowersNow = n; }
}
drawField(); setInterval(drawField, 60000);
new MutationObserver(drawField).observe(document.getElementById('guide-together'), { childList: true, subtree: true });

/* ---------- 누를 때의 반응: 점수가 늘면 사진에서 꽃잎이 터지고, 줄면 살짝 움츠림 ---------- */
function cardScore(c) { return c.querySelectorAll('.box.filled-red, .box.filled-blue, .day-btn.checked').length + (parseInt((c.querySelector('.rb-count') || {}).textContent ? c.querySelector('.rb-count').textContent.replace(/\D/g, '') : '0', 10) || 0) + (c.querySelector('.progress-boxes > b') ? parseInt(c.querySelector('.progress-boxes > b').textContent.slice(1), 10) : 0); }
document.addEventListener('click', e => {
  const c = e.target.closest('.student-card, .rb-card, .rb-apply'); if (!c) return;
  const grids = c.classList.contains('rb-apply') ? [...document.querySelectorAll('.tab-content.active .reason-grid')] : [c.parentElement];
  const before = grids.map(g => g ? [...g.children].map(cardScore) : []);
  setTimeout(() => grids.forEach((g, k) => { if (g) [...g.children].forEach((x, i) => { const was = before[k][i], now = cardScore(x); if (now > was) bloom(x); else if (now < was) x.classList.add('shrank'); }); }), 0);
}, true);
function bloom(card) {
  card.classList.add('grew'); const av = card.querySelector('.av'); if (!av || stillMode()) return;
  const r = av.getBoundingClientRect(), box = document.createElement('div'); box.className = 'petals'; box.style.left = r.left + r.width / 2 + 'px'; box.style.top = r.top + r.height / 2 + 'px';
  box.innerHTML = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.283 + Math.random() * .4, d = r.width * (.62 + Math.random() * .35); return '<i style="--x:' + (Math.cos(a) * d).toFixed(0) + 'px;--y:' + (Math.sin(a) * d).toFixed(0) + 'px;--r:' + Math.round(Math.random() * 300 - 150) + 'deg;' + (i % 3 ? '' : 'background:#e98a4b') + '"></i>'; }).join('');
  document.body.appendChild(box); setTimeout(() => box.remove(), 900);
}
