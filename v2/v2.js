/* 칭찬밭 ver2: 메뉴 · 미션 · 통계 · 학생이 보는 통계 · 쿠폰
 * index.html 의 students, config 와 저장 함수(markAsUnsaved 등)를 함께 씁니다. */
'use strict';
const $id = id => document.getElementById(id), esc = v => escapeHtml(v);

/* ================= 1. 메뉴: 오늘 / 체크 / 칭찬·지도 / 통계 / 도구 / 설정 ================= */
const NAV = {
  today: [['guide', '☀️ 오늘의 안내'], ['summit', '⛰️ 우리 반 정상회담']],
  check: [['onepass', '✅ 셀프체크'], ['missions', '🎯 미션'], ['homework', '📝 숙제'], ['role', '🧹 1인 1역'], ['rolepick', '🎲 1인 1역 선택'], ['checklist', '📋 체크리스트']],
  praise: [['speech', '📢 발표 칭찬'], ['angel', '😇 천사 칭찬'], ['redcard', '🚨 레드카드']],
  stats: [['stats', '📊 통계', 1]],
  tools: [['timer', '⏱️ 타이머'], ['seat', '🪑 자리 바꾸기'], ['coupon', '🎟️ 쿠폰·보상', 1]],
  setup: [['control', '🎛️ 제어판', 1], ['settings', '⚙️ 설정', 1]]
};
const navLast = {};
function navGo(group) { const l = NAV[group], t = l.find(x => x[0] === navLast[group]) || l[0]; navOpen(t[0]); }
// '1인 1역 선택'은 1인 1역 화면 안의 배정 칸을 바로 여는 메뉴
const pickingRole = () => $id('role-sub-assign').style.display === 'block';
function navOpen(tab) {
  if (tab === 'rolepick') { switchRoleSubTab('assign'); switchTab('role'); return; }
  if (tab === 'role' && pickingRole()) switchRoleSubTab('check');
  const t = [].concat(...Object.values(NAV)).find(x => x[0] === tab); if (t && t[2]) requestAdminTab(tab); else switchTab(tab);
}
function navPaint(tab) {
  if (tab === 'role' && pickingRole()) tab = 'rolepick';
  const g = Object.keys(NAV).find(k => NAV[k].some(t => t[0] === tab)) || 'today';
  if (navLast.now !== tab) window.scrollTo(0, 0);
  navLast[g] = navLast.now = tab;
  document.querySelectorAll('.nav-main').forEach(b => b.classList.toggle('active', b.dataset.g === g));
  const box = $id('subtabs'); box.style.display = NAV[g].length > 1 ? 'flex' : 'none';
  box.innerHTML = NAV[g].map(t => '<button type="button" class="' + (t[0] === tab ? 'active' : '') + '" onclick="navOpen(\'' + t[0] + '\')">' + icon(t[0]) + '<span>' + noEmoji(t[1]) + '</span></button>').join('');
  craftNav(g);
}

/* ================= 2. 미션 (몇 개든 만들 수 있음) =================
 * config.missions = [{id, name, icon}] · 켜고 끄기 = config.activeMenus[id]
 * 처음부터 있던 네 가지는 예전 저장 칸을 그대로 쓰고, 새로 만든 미션은 st.missionCheck[id] = {mon: true} 에 저장 */
const OLD_MISSION = {
  morning: ['morningDailyCheck', '아침활동'], zerowaste: ['zeroWasteDailyCheck', '잔반 ZERO'],
  auto1: ['auto1DailyCheck', '자율 미션 1'], auto2: ['auto2DailyCheck', '자율 미션 2']
};
const WEEK = [['mon', '월'], ['tue', '화'], ['wed', '수'], ['thu', '목'], ['fri', '금']];
let missionPick = '';
function missionDefaults() { return [{ id: 'morning', name: '아침 활동', icon: '☀️' }, { id: 'zerowaste', name: '잔반 ZERO', icon: '🍽️' }, { id: 'auto1', name: config.autoMission1Name, icon: '⭐' }, { id: 'auto2', name: config.autoMission2Name, icon: '❤️' }]; }
function missionList() { return Array.isArray(config.missions) ? config.missions : missionDefaults(); }
function missionMap(st, m) { return (OLD_MISSION[m.id] ? st[OLD_MISSION[m.id][0]] : (st.missionCheck || {})[m.id]) || {}; }
function missionCat(m) { return OLD_MISSION[m.id] ? OLD_MISSION[m.id][1] : 'mid:' + m.id; }
function missionTitle(m, day) { return m.id === 'morning' ? (morningOf(day) || '아침활동') : m.id === 'zerowaste' ? '잔반 없는 날 달성' : m.name; }
function toggleMission(stId, mId) {
  const st = students.find(s => s.id === stId), m = missionList().find(x => x.id === mId), day = getTodayKey(); if (!st || !m) return;
  if (!config.activeMenus[m.id]) { alert('이 미션은 지금 꺼져 있어요. [설정 → 제어판]에서 켤 수 있습니다.'); return; }
  const map = Object.assign({}, missionMap(st, m)); map[day] = !map[day];
  if (OLD_MISSION[m.id]) st[OLD_MISSION[m.id][0]] = map; else st.missionCheck = Object.assign({}, st.missionCheck, { [m.id]: map });
  syncTodayMissionHistory(st); markAsUnsaved(st.id);
}
function renderMissionTab() {
  const list = missionList(), box = $id('mission-chips'), grid = $id('mission-grid');
  if (!list.some(m => m.id === missionPick)) missionPick = (list.find(m => config.activeMenus[m.id]) || list[0] || {}).id || '';
  box.innerHTML = list.map(m => '<button type="button" class="v2-chip ' + (m.id === missionPick ? 'on' : '') + '" data-m="' + esc(m.id) + '">' + esc(m.icon || '🎯') + ' ' + esc(m.name) + (config.activeMenus[m.id] ? '' : ' (꺼짐)') + '</button>').join('') + '<button type="button" class="v2-link" onclick="navOpen(\'control\')">미션 만들기·켜고 끄기</button>';
  box.onclick = e => { const b = e.target.closest('[data-m]'); if (b) { missionPick = b.dataset.m; renderMissionTab(); } };
  const m = list.find(x => x.id === missionPick);
  if (!m) { grid.innerHTML = '<div class="v2-none">미션이 없습니다.</div>'; return; }
  fillSeatGrid(grid, st => {
    const card = document.createElement('div'), map = missionMap(st, m); card.className = 'student-card clickable-card';
    card.onclick = () => { toggleMission(st.id, m.id); renderMissionTab(); };
    card.innerHTML = '<div class="sc sc-days"><div class="student-name">' + nameBlock(st) + '</div><div class="day-check-group" style="margin-top:6px;">' + WEEK.map(d => '<span class="day-btn ' + (map[d[0]] ? 'checked' : '') + '">' + d[1] + '</span>').join('') + '</div></div>';
    return card;
  }, false);
}
function sw(key, on) { return '<button type="button" class="switch-btn ' + (on ? 'on' : 'off') + '" data-sw="' + esc(key) + '">' + (on ? 'ON' : 'OFF') + '</button>'; }
function renderMissionManager() {
  const box = $id('mission-manager'); if (!box) return;
  box.innerHTML = missionList().map(m => '<div class="v2-mrow">' + sw(m.id, config.activeMenus[m.id]) +
    '<input class="v2-in" data-icon="' + esc(m.id) + '" value="' + esc(m.icon || '🎯') + '" maxlength="4" style="width:58px; text-align:center;" aria-label="그림">' +
    '<input class="v2-in" data-name="' + esc(m.id) + '" value="' + esc(m.name) + '" maxlength="20" style="flex:1 1 160px;" aria-label="미션 이름">' +
    '<button type="button" class="v2-del" data-del="' + esc(m.id) + '">목록에서 빼기</button></div>').join('') +
    '<div class="v2-mrow" style="border:0;"><button type="button" class="btn-action" data-add="1">+ 미션 추가</button><span class="v2-sub" style="margin:0;">요일별 아침 활동 내용은 [설정]에서 고칩니다. 목록에서 빼도 지난 기록과 점수는 남습니다.</span></div>';
  $id('self-switches').innerHTML = [['selfStats', '학생이 [나의 기록] 보기'], ['selfRed', '나의 기록에 레드카드 항목도 보이기']].map(x => '<div class="v2-mrow">' + sw(x[0], selfOn(x[0])) + '<b>' + x[1] + '</b></div>').join('');
}
function selfOn(k) { return config.activeMenus[k] !== false; } // 기본값: 켜짐
function missionManagerClick(e) {
  const s = e.target.closest('[data-sw]'), d = e.target.closest('[data-del]'), a = e.target.closest('[data-add]');
  if (!(s || d || a) || !canSaveData()) return;
  if (s) { const k = s.dataset.sw; config.activeMenus[k] = /^self/.test(k) ? !selfOn(k) : !config.activeMenus[k]; }
  if (d) {
    const m = missionList().find(x => x.id === d.dataset.del);
    if (!m || !confirm('「' + m.name + '」 미션을 목록에서 뺄까요?\n지난 기록과 점수는 그대로 남습니다.')) return;
    config.missions = missionList().filter(x => x !== m); config.activeMenus[m.id] = false;
  }
  if (a) { const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); config.missions = missionList().concat({ id: id, name: '새 미션', icon: '🎯' }); config.activeMenus[id] = true; }
  markAsUnsaved(-999); renderMissionManager(); renderMissionTab();
  if (a) { const l = $id('mission-manager').querySelectorAll('[data-name]'), el = l[l.length - 1]; el.focus(); el.select(); }
}
function missionManagerChange(e) {
  const id = e.target.dataset.name || e.target.dataset.icon; if (!id || !canSaveData()) return;
  const v = e.target.value.trim(), f = e.target.dataset.name ? 'name' : 'icon';
  if (!v) { renderMissionManager(); return; }
  config.missions = missionList().map(m => m.id === id ? Object.assign({}, m, { [f]: v }) : m);
  if (f === 'name' && id === 'auto1') config.autoMission1Name = v;
  if (f === 'name' && id === 'auto2') config.autoMission2Name = v;
  markAsUnsaved(-999); syncAllTodayMissionHistory(); renderMissionTab();
}

/* ================= 3. 셈: 실천율 =================
 * 실천율 = 체크한 것 ÷ 반에서 그날 확인한 것. 반 학생의 20% 이상이 체크한 날(숙제와 자율 미션은 하나하나)만 '확인한 날'로 봄.
 * 결석한 날(원다이어리 출결)과 전입 앞의 날은 빼고, 오늘 것은 체크했을 때만 셈. */
let absences = []; // [{name, from, to}] 원다이어리에서 읽은 결석. 저장하지 않음
const bareName = n => String(n || '').replace(/^\s*\d+\s*(?:번)?[.)\s]*\s*/, '').trim();
function dayAdd(d, n) { const p = d.split('-').map(Number), x = new Date(p[0], p[1] - 1, p[2] + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
function dayOfWeek(d) { const p = d.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).getDay(); }
function areaOf(h) {
  if (h.mid || /^자율 미션/.test(h.category || '')) return 'free'; // 그때그때 바뀌는 미션은 이름이 달라도 '자율 미션' 하나로 모아 셈
  if (h.category === '숙제') return 'hw'; if (h.category === '1인 1역') return 'role';
  if (h.category === '아침활동') return 'morning'; if (h.category === '잔반 ZERO') return 'zerowaste';
  return null;
}
function areaLabel(a) {
  if (a === 'hw') return '숙제'; if (a === 'role') return '1인 1역'; if (a === 'morning') return '아침 활동'; if (a === 'zerowaste') return '잔반 ZERO';
  return '자율 미션';
}
function buildStats() {
  const B = { today: getLocalTodayStr(), units: {}, mine: new Map(), first: new Map(), days: [], areas: [] }, dayWho = {};
  const see = (st, d) => { (dayWho[d] = dayWho[d] || new Set()).add(st.id); const f = B.first.get(st.id); if (!f || d < f) B.first.set(st.id, d); };
  students.forEach(st => {
    const my = {}; B.mine.set(st.id, my);
    (st.missionHistory || []).forEach(h => {
      if (!h.date) return; see(st, h.date);
      const a = areaOf(h); if (!a) return;
      const u = a === 'hw' || a === 'free' ? h.date + '|' + h.title : h.date;
      (my[a] = my[a] || new Set()).add(u);
      const U = B.units[a] = B.units[a] || {}; (U[u] = U[u] || new Set()).add(st.id);
    });
    (st.angelReasons || []).concat(st.redCardReasons || []).forEach(r => { if (r.date) see(st, r.date); });
  });
  const need = Math.max(2, Math.ceil(students.length * 0.2));
  Object.keys(B.units).forEach(a => { B.units[a] = Object.keys(B.units[a]).filter(u => B.units[a][u].size >= need).sort(); });
  B.areas = Object.keys(B.units).filter(a => B.units[a].length);
  B.days = Object.keys(dayWho).filter(d => dayWho[d].size >= need).sort();
  const start = B.days[0] || B.today;
  students.forEach(st => { const f = B.first.get(st.id); B.first.set(st.id, f && f > dayAdd(start, 14) ? f : ''); }); // 개학 2주 뒤에 첫 기록이 생긴 학생만 전입으로 봄
  B.away = new Map(students.map(st => [st.id, absences.filter(x => x.name === bareName(st.name))]));
  return B;
}
function hereOn(B, st, d) { return d >= (B.first.get(st.id) || '') && !B.away.get(st.id).some(x => d >= x.from && d <= x.to); }
/** areas(배열)를 from~to 동안 얼마나 했나 → {n, t} */
function doneOf(B, st, areas, from, to) {
  let n = 0, t = 0; const my = B.mine.get(st.id) || {};
  areas.forEach(a => (B.units[a] || []).forEach(u => {
    const d = u.slice(0, 10); if (d < from || d > to) return;
    const ok = !!(my[a] && my[a].has(u)); if (!ok && (d === B.today || !hereOn(B, st, d))) return;
    t++; if (ok) n++;
  }));
  return { n: n, t: t };
}
const pctOf = x => x.t ? Math.round(100 * x.n / x.t) : null;
function avgOf(list) { const l = list.filter(v => v !== null && v !== undefined); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : null; }
function classRate(B, areas, from, to) { const v = avgOf(students.map(st => pctOf(doneOf(B, st, areas, from, to)))); return v === null ? null : Math.round(v); }
const missionAreas = B => B.areas.filter(a => a !== 'hw' && a !== 'role');
function inRange(l, from, to) { return (l || []).filter(r => r.date >= from && r.date <= to); }
function speechSum(st, from, to) { const d = speechByDay(st); return Object.keys(d).filter(k => k >= from && k <= to).reduce((n, k) => n + d[k], 0); }
function countBy(list) { const o = {}; list.forEach(k => { o[k] = (o[k] || 0) + 1; }); return Object.keys(o).map(k => [k, o[k]]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko')); }
/** 기간: 최근 20수업일 / 1학기 / 2학기 / 올해 */
function periodOf(B, key) {
  const y = Number(B.today.slice(0, 4)) - (B.today.slice(5) < '03-01' ? 1 : 0);
  if (key === 'recent') return [B.days[Math.max(0, B.days.length - 20)] || B.today, B.today];
  if (key === 's1') return [y + '-03-01', y + '-08-15'];
  if (key === 's2') return [y + '-08-16', B.today];
  return [y + '-03-01', B.today];
}
const PERIODS = [['recent', '최근 4주'], ['s1', '1학기'], ['s2', '2학기'], ['year', '올해']];
/** 최근 20수업일과 그 앞 20수업일. 앞 기간이 5일보다 짧으면 견주지 않음 */
function twoSpans(B, len) {
  const n = B.days.length, b0 = Math.max(0, n - len), a0 = Math.max(0, b0 - len);
  if (n - b0 < Math.min(len, 5) || b0 - a0 < Math.min(len, 5)) return null;
  return { a: [B.days[a0], B.days[b0 - 1]], b: [B.days[b0], B.today] };
}
/** 줄거나 늘어난 항목. 하루 이틀 차이나 우연한 흔들림은 빼려고, 차이가 크고(20%p) 날수에 견주어도 뚜렷할 때만 */
function changesOf(B, st) {
  const S = twoSpans(B, 20), up = [], down = [], redUp = [], redDown = []; if (!S) return { up, down, redUp, redDown, none: true };
  B.areas.forEach(a => {
    const x = doneOf(B, st, [a], S.a[0], S.a[1]), y = doneOf(B, st, [a], S.b[0], S.b[1]); if (x.t < 5 || y.t < 5) return;
    const p = pctOf(x), q = pctOf(y), o = { label: areaLabel(a), from: p, to: q, area: a };
    const m = (x.n + y.n) / (x.t + y.t), z = Math.abs(q - p) / 100 / Math.sqrt(Math.max(1e-9, m * (1 - m) * (1 / x.t + 1 / y.t)));
    const zMin = a === 'hw' ? 1.8 : 2.4; // 항목이 많을수록 우연히 걸리기 쉬워 숙제 말고는 더 엄하게
    if (z >= zMin && q - p >= 20) up.push(o); if (z >= zMin && p - q >= 20) down.push(o);
  });
  const ra = Object.fromEntries(countBy(inRange(st.redCardReasons, S.a[0], S.a[1]).map(r => r.reason))), rb = Object.fromEntries(countBy(inRange(st.redCardReasons, S.b[0], S.b[1]).map(r => r.reason)));
  Object.keys(Object.assign({}, ra, rb)).forEach(k => { const p = ra[k] || 0, q = rb[k] || 0; const big = Math.abs(q - p) / Math.sqrt(p + q) >= 1.6; if (big && q > p) redUp.push({ label: k, from: p, to: q }); if (big && p > q) redDown.push({ label: k, from: p, to: q }); });
  const by = (a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from); [up, down, redUp, redDown].forEach(l => l.sort(by));
  return { up, down, redUp, redDown };
}

/* ================= 4. 그래프 (SVG) ================= */
const HUES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2'];
const tip = t => ' data-tip="' + esc(t) + '"';
function niceMax(v) { if (v <= 5) return 5; const p = Math.pow(10, Math.floor(Math.log10(v))); return [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= v); }
/** 나(실선)와 반 평균(점선) */
function lineChart(o) {
  const W = 460, H = 210, L = 36, R = 88, T = 14, Bt = 28, n = o.labels.length;
  if (n < 2) return '<div class="v2-none">기록이 조금 더 쌓이면 그래프가 나와요.</div>';
  const all = o.a.concat(o.b || []).filter(v => v !== null), max = o.max || niceMax(Math.max(1, ...all));
  const x = i => L + (W - L - R) * i / (n - 1), y = v => T + (H - T - Bt) * (1 - v / max), f = v => Math.round(v * 10) / 10 + (o.unit || '');
  const path = l => { let s = '', pen = false; l.forEach((v, i) => { if (v === null) { pen = false; return; } s += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); pen = true; }); return s; };
  const lastI = l => { for (let i = n - 1; i >= 0; i--) if (l[i] !== null) return i; return -1; };
  let g = ''; [0, 0.5, 1].forEach(k => { g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(max * k) + '" y2="' + y(max * k) + '" stroke="' + (k ? '#e7e7e7' : '#c2c2c2') + '"/><text x="' + (L - 7) + '" y="' + (y(max * k) + 4) + '" text-anchor="end">' + Math.round(max * k * 10) / 10 + '</text>'; });
  const step = Math.ceil(n / 7); o.labels.forEach((t, i) => { if (i % step === 0) g += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(t) + '</text>'; });
  if (o.b) g += '<path d="' + path(o.b) + '" fill="none" stroke="#555" stroke-width="2" stroke-dasharray="6 5" class="a-fade"/>';
  g += '<path class="a-draw" pathLength="1" d="' + path(o.a) + '" fill="none" stroke="#257de0" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
  if (n <= 14) o.a.forEach((v, i) => { if (v !== null) g += '<circle class="a-pop" style="animation-delay:' + (0.2 + 1.1 * i / n).toFixed(2) + 's" cx="' + x(i) + '" cy="' + y(v) + '" r="4" fill="#257de0" stroke="#fff" stroke-width="2"/>'; });
  const ia = lastI(o.a), ib = o.b ? lastI(o.b) : -1; let ya = ia >= 0 ? y(o.a[ia]) : 0, yb = ib >= 0 ? y(o.b[ib]) : 0;
  if (ia >= 0 && ib >= 0 && Math.abs(ya - yb) < 17) { const mid = (ya + yb) / 2, s = ya <= yb ? -1 : 1; ya = mid + s * 9; yb = mid - s * 9; }
  if (ia >= 0) g += '<text class="val a-late" x="' + (W - R + 9) + '" y="' + (ya + 4) + '">' + esc(o.name || '나') + ' ' + f(o.a[ia]) + '</text>';
  if (ib >= 0) g += '<text class="a-late" x="' + (W - R + 9) + '" y="' + (yb + 4) + '">평균 ' + f(o.b[ib]) + '</text>';
  const w = (W - L - R) / (n - 1); o.labels.forEach((t, i) => { if (o.a[i] === null && !(o.b && o.b[i] !== null)) return; g += '<rect class="hit" x="' + (x(i) - w / 2) + '" y="' + T + '" width="' + w + '" height="' + (H - T - Bt) + '"' + tip((o.long ? o.long[i] : t) + ' · ' + (o.name || '나') + ' ' + (o.a[i] === null ? '-' : f(o.a[i])) + (o.b && o.b[i] !== null ? ' · 평균 ' + f(o.b[i]) : '')) + '/>'; });
  return (o.b ? '<div class="v2-legend"><span><i></i>' + esc(o.name || '나') + '</span><span><i class="avg"></i>우리 반 평균</span></div>' : '') + '<svg class="v2-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.title || '') + '">' + g + '</svg>' + dataTable(['', o.name || '나'].concat(o.b ? ['반 평균'] : []), o.labels.map((t, i) => [o.long ? o.long[i] : t, o.a[i] === null ? '-' : f(o.a[i])].concat(o.b ? [o.b[i] === null ? '-' : f(o.b[i])] : [])));
}
function columnChart(o) {
  const W = 420, H = 200, T = 22, Bt = 26, n = o.labels.length, vals = o.vals.map(v => v === null ? 0 : v), max = o.max || Math.max(0.0001, ...vals), w = (W - 10) / n, bw = Math.min(44, w - 8);
  if (!o.vals.some(v => v)) return '<div class="v2-none">아직 기록이 없습니다.</div>';
  const f = v => (Math.round(v * 10) / 10) + (o.unit || '');
  return '<svg class="v2-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.title || '') + '"><line x1="0" x2="' + W + '" y1="' + (H - Bt) + '" y2="' + (H - Bt) + '" stroke="#c2c2c2"/>' + o.labels.map((t, i) => {
    const h = (H - T - Bt) * vals[i] / max, X = 5 + w * i + (w - bw) / 2, Y = H - Bt - h, r = Math.min(4, h);
    return (h > 0 ? '<path class="a-grow" style="animation-delay:' + (0.06 * i).toFixed(2) + 's" fill="' + (o.color || '#257de0') + '" d="M' + X + ' ' + (H - Bt) + 'V' + (Y + r) + 'q0 -' + r + ' ' + r + ' -' + r + 'h' + (bw - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + (H - Bt) + 'Z"' + tip(t + ' · ' + f(vals[i])) + '/>' : '') +
      '<text class="val a-late" x="' + (X + bw / 2) + '" y="' + (Y - 6) + '" text-anchor="middle">' + (o.vals[i] === null ? '-' : f(vals[i])) + '</text><text x="' + (X + bw / 2) + '" y="' + (H - 7) + '" text-anchor="middle">' + esc(t) + '</text>';
  }).join('') + '</svg>';
}
let donutNo = 0;
/** 원그래프: 많은 순서로 6개까지, 나머지는 '그 밖에' */
function donut(items, unit, empty) {
  items = items.filter(x => x[1] > 0); const sum = items.reduce((n, x) => n + x[1], 0);
  if (!sum) return '<div class="v2-none">' + empty + '</div>';
  let l = items.slice(0, 7); if (items.length > 7) l = items.slice(0, 6).concat([['그 밖에', items.slice(6).reduce((n, x) => n + x[1], 0)]]);
  const col = i => items.length > 7 && i === 6 ? '#b5b5b5' : HUES[i], pt = (a, r) => (70 + r * Math.sin(a)).toFixed(2) + ' ' + (70 - r * Math.cos(a)).toFixed(2); let at = 0;
  const mid = 'dm' + (++donutNo), arcs = l.map((x, i) => {
    const t = ' data-slice="' + i + '" data-big="' + x[1] + '" data-small="' + Math.round(100 * x[1] / sum) + '%"' + tip(x[0] + ' · ' + x[1] + unit + ' (' + Math.round(100 * x[1] / sum) + '%)');
    if (l.length === 1) return '<circle cx="70" cy="70" r="52" fill="none" stroke="' + col(i) + '" stroke-width="26"' + t + '/>';
    const a = at, b = at += 2 * Math.PI * x[1] / sum, big = b - a > Math.PI ? 1 : 0;
    return '<path fill="' + col(i) + '" stroke="#fff" stroke-width="2" d="M' + pt(a, 65) + 'A65 65 0 ' + big + ' 1 ' + pt(b, 65) + 'L' + pt(b, 39) + 'A39 39 0 ' + big + ' 0 ' + pt(a, 39) + 'Z"' + t + '/>';
  }).join('');
  return '<div class="v2-donut"><svg class="v2-svg" viewBox="0 0 140 140" role="img" aria-label="원그래프"><mask id="' + mid + '" maskUnits="userSpaceOnUse" x="-10" y="-10" width="160" height="160"><circle class="a-sweep" pathLength="1" cx="70" cy="70" r="52" fill="none" stroke="#fff" stroke-width="42" transform="rotate(-90 70 70)"/></mask><g mask="url(#' + mid + ')">' + arcs + '</g><text class="big" x="70" y="74" text-anchor="middle" data-up="' + sum + '">' + sum + '</text><text class="small" x="70" y="91" text-anchor="middle">모두</text></svg><ul>' + l.map((x, i) => '<li data-li="' + i + '"><i style="background:' + col(i) + '"></i><span>' + esc(x[0]) + '</span><b>' + x[1] + unit + '</b></li>').join('') + '</ul></div>';
}
function dataTable(head, rows) { return '<details class="v2-more"><summary>숫자로 보기</summary><div style="overflow:auto; max-height:240px;"><table class="v2-table"><thead><tr>' + head.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div></details>'; }
const tipBox = document.createElement('div'); tipBox.className = 'v2-tip'; document.body.appendChild(tipBox);
function showTip(e) {
  const t = e.target.closest && e.target.closest('[data-tip]'); if (!t) { tipBox.style.display = 'none'; return; }
  tipBox.textContent = t.dataset.tip; tipBox.style.display = 'block';
  tipBox.style.left = Math.max(6, Math.min(innerWidth - tipBox.offsetWidth - 6, e.clientX + 12)) + 'px'; tipBox.style.top = Math.max(6, e.clientY - 46) + 'px';
}
document.addEventListener('pointermove', showTip); document.addEventListener('pointerdown', showTip); // 태블릿에서는 누르면 나옴

/* 움직임: 그래프가 화면에 보일 때 시작. '동작 줄이기'를 켠 기기에서는 움직이지 않음 */
const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function countUp(el) {
  const n = Number(el.dataset.up), unit = el.dataset.unit || ''; if (!n) return;
  let t0 = 0, over = false; const end = () => { if (!over && el.dataset.up) { over = true; el.textContent = n + unit; } };
  const step = t => { if (over || !el.dataset.up) return; if (!t0) t0 = t; const k = Math.min(1, (t - t0) / 900); if (k >= 1) { end(); return; } el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))) + unit; requestAnimationFrame(step); };
  requestAnimationFrame(step); setTimeout(end, 1300);
}
function playCharts(box, play) {
  const cards = box.querySelectorAll('.v2-card');
  if (!play || calm() || !window.IntersectionObserver) { cards.forEach(c => c.classList.add('still')); return; }
  const io = new IntersectionObserver(l => l.forEach(x => { if (!x.isIntersecting) return; io.unobserve(x.target); x.target.classList.add('go'); x.target.querySelectorAll('[data-up]').forEach(countUp); }), { threshold: 0.25 });
  cards.forEach(c => { c.classList.add('wait'); io.observe(c); });
}
/* 원그래프 조각을 누르거나 가리키면 가운데에 그 몫이 나오고 이름표가 커짐 */
function pickSlice(e) {
  const li = e.target.closest && e.target.closest('.v2-donut li'), s = e.target.closest && (e.target.closest('[data-slice]') || (li && li.closest('.v2-donut').querySelector('[data-slice="' + li.dataset.li + '"]'))); if (!s) return;
  const box = s.closest('.v2-donut'), big = box.querySelector('.big'), small = box.querySelector('.small'); if (s.classList.contains('on')) return;
  box.querySelectorAll('.on').forEach(x => x.classList.remove('on')); s.classList.add('on'); const row = box.querySelector('[data-li="' + s.dataset.slice + '"]'); if (row) row.classList.add('on');
  big.removeAttribute('data-up'); big.textContent = s.dataset.small; small.textContent = s.dataset.big + '번';
}
document.addEventListener('pointerover', pickSlice); document.addEventListener('click', pickSlice);
/** 누른 자리에서 그림이 팡 */
function burst(x, y, icons, n) {
  if (calm()) return;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span'), a = Math.random() * 2 * Math.PI, d = 50 + Math.random() * (n > 20 ? 260 : 80); s.className = 'v2-burst'; s.textContent = icons[i % icons.length];
    s.style.cssText = 'left:' + x + 'px; top:' + y + 'px; --x:' + Math.round(Math.cos(a) * d) + 'px; --y:' + Math.round(Math.sin(a) * d) + 'px; --r:' + Math.round(Math.random() * 360) + 'deg;';
    document.body.appendChild(s); setTimeout(() => s.remove(), 1300);
  }
}
/** 다음 쿠폰까지 모은 만큼 자라는 식물 */
function plantOf(s) {
  const k = s.target ? s.gauge / s.target : 0, left = Math.max(0, s.target - s.gauge);
  if (k >= 1) return ['🍎', '열매가 열렸어요! 쿠폰을 받을 수 있어요']; const t = ' (쿠폰까지 ' + left + '점)';
  return k >= 0.75 ? ['🌻', '활짝 피었어요!' + t] : k >= 0.5 ? ['🌷', '꽃봉오리가 나왔어요!' + t] : k >= 0.25 ? ['🌿', '쑥쑥 자라는 중!' + t] : ['🌱', '새싹이 돋았어요!' + t];
}
const CHEER = ['오늘도 한 걸음 자랐어요!', '꾸준함이 가장 큰 힘이에요!', '작은 실천이 쌓이고 있어요!', '물을 줘서 고마워요! 💧', '내일도 만나요!'];
function cheerPlant(b) {
  const r = b.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, ['💧', '✨', '🌸'], 12);
  b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); showToast(CHEER[Math.floor(Math.random() * CHEER.length)]);
}

/* ================= 5. 학생 한 장 (선생님용 · 학생용) ================= */
let sheet = null; // {id, mine, period}
function monthsIn(from, to) { const l = []; let y = +from.slice(0, 4), m = +from.slice(5, 7); while (y * 12 + m <= +to.slice(0, 4) * 12 + +to.slice(5, 7)) { l.push(y + '-' + String(m).padStart(2, '0')); m++; if (m > 12) { m = 1; y++; } } return l; }
/** 숙제 체크 누적: 주마다 나와 반 평균 */
function homeworkCum(B, st, from, to) {
  const us = (B.units.hw || []).filter(u => u.slice(0, 10) >= from && u.slice(0, 10) <= to), weeks = Array.from(new Set(us.map(u => getMondayStr(u.slice(0, 10))))).sort();
  const has = s => B.mine.get(s.id).hw || new Set(), wk = {}; us.forEach(u => { const k = getMondayStr(u.slice(0, 10)); (wk[k] = wk[k] || []).push(u); });
  const cum = s => { let n = 0; const h = has(s); return weeks.map(w => n += wk[w].filter(u => h.has(u)).length); }, rows = students.map(cum);
  return { labels: weeks.map(w => Number(w.slice(5, 7)) + '/' + Number(w.slice(8))), long: weeks.map(w => Number(w.slice(5, 7)) + '월 ' + Number(w.slice(8)) + '일 주'), a: cum(st), b: weeks.map((w, i) => rows.reduce((n, r) => n + r[i], 0) / rows.length) };
}
function praiseItems(B, st, from, to) {
  const o = countBy(inRange(st.missionHistory, from, to).map(h => areaOf(h)).filter(Boolean)).map(x => [areaLabel(x[0]), x[1]]);
  const sp = speechSum(st, from, to), an = inRange(st.angelReasons, from, to).length;
  return o.concat([['발표', sp], ['천사 칭찬', an]]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
}
function josa(w, a, b) { const c = String(w).slice(-1).charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3 ? ((c - 0xAC00) % 28 ? a : b) : a + '(' + b + ')'; }
function sheetMessage(B, st) {
  const S = twoSpans(B, 20), rates = S ? B.areas.map(a => ({ l: areaLabel(a), x: doneOf(B, st, [a], S.b[0], S.b[1]) })).filter(r => r.x.t >= 5).map(r => Object.assign(r, { p: pctOf(r.x) })).sort((a, b) => b.p - a.p) : [];
  if (!rates.length) return '아직 기록이 적어요. 매일 조금씩 쌓아 봐요! 🌱';
  const c = changesOf(B, st), out = [], best = rates[0], low = rates[rates.length - 1];
  if (best.p >= 50) out.push('💪 최근 4주 동안 가장 잘 지킨 것은 <b>' + esc(best.l) + '</b>! (' + best.p + '%)');
  if (c.up.length) out.push('🌱 <b>' + esc(c.up[0].label) + '</b>' + josa(c.up[0].label, '이', '가') + ' ' + c.up[0].from + '%에서 ' + c.up[0].to + '%로 자랐어요.');
  if (selfOn('selfRed') && c.redDown.length) out.push('✨ <b>' + esc(c.redDown[0].label) + '</b> 레드카드가 ' + c.redDown[0].from + '번에서 ' + c.redDown[0].to + '번으로 줄었어요. 노력이 보여요!');
  if (low.p < 90) { const goal = Math.min(low.x.t, low.x.n + 3); out.push('🎯 다음 목표: <b>' + esc(low.l) + '</b> 3번 더! 그러면 ' + low.p + '%가 ' + Math.round(100 * goal / low.x.t) + '%가 돼요.'); }
  return out.join('<br>');
}
function openSheet(id, mine) { sheet = { id: id, mine: !!mine, period: 'year' }; renderSheet(); $id('sheet-modal').style.display = 'flex'; $id('sheet-card').scrollTop = 0; }
function openPortfolio(id) { openSheet(id, false); }
function closeSheet() { $id('sheet-modal').style.display = 'none'; sheet = null; }
function renderSheet() {
  const st = sheet && students.find(s => s.id === sheet.id); if (!st) return;
  const B = buildStats(), mine = sheet.mine, P = periodOf(B, sheet.period), from = P[0], to = P[1], who = mine ? '나' : bareName(st.name), red = !mine || selfOn('selfRed');
  const areas = B.areas.map(a => ({ a: a, x: doneOf(B, st, [a], from, to) })).filter(r => r.x.t >= 3).sort((p, q) => q.x.t - p.x.t).slice(0, 8);
  const bars = areas.length ? '<div class="v2-legend"><span><i></i>' + esc(who) + '</span><span><i class="avg"></i>우리 반 평균</span></div><div class="v2-bars">' + areas.map(r => {
    const p = pctOf(r.x), c = classRate(B, [r.a], from, to), l = areaLabel(r.a);
    return '<span>' + esc(l) + '</span><span class="v2-bar"' + tip(l + ' · ' + r.x.n + '/' + r.x.t + '번 · 반 평균 ' + c + '%') + '><i class="a-wide" style="width:' + p + '%"></i><b class="a-late" style="left:' + c + '%"></b></span><span data-up="' + p + '" data-unit="%">' + p + '%</span>';
  }).join('') + '</div>' : '<div class="v2-none">이 기간에는 셀프체크 기록이 적어요.</div>';
  const hw = homeworkCum(B, st, from, to), ms = monthsIn(from, to).filter(m => B.days.some(d => d.slice(0, 7) === m)), ml = ms.map(m => Number(m.slice(5)) + '월');
  const angel = countBy(inRange(st.angelReasons, from, to).map(r => r.reason)), reds = countBy(inRange(st.redCardReasons, from, to).map(r => r.reason));
  let h = '<div class="v2-head"><h2>' + avatarHtml(st) + esc(mine ? bareName(st.name) + '의 기록' : st.name) + '</h2><div class="v2-row">' + PERIODS.map(p => '<button type="button" class="v2-chip ' + (p[0] === sheet.period ? 'on' : '') + '" data-p="' + p[0] + '">' + p[1] + '</button>').join('') + (mine ? '' : '<button type="button" class="v2-chip" onclick="printParentSheet()">🖨️ 학부모 상담용 인쇄</button>') + '<button type="button" class="v2-chip" data-x="1">닫기 ✕</button></div></div>';
  if (mine) { const pl = plantOf(getStudentStats(st)); h += '<div class="v2-hero"><button type="button" class="v2-plant" data-plant="1" aria-label="내 식물 누르기">' + pl[0] + '</button><div><b class="v2-hero-name">' + pl[1] + '</b><div>' + sheetMessage(B, st) + '</div></div></div>'; } else h += teacherSummary(B, st, from, to);
  h += '<div class="v2-two"><div class="v2-card"><h3>얼마나 꾸준히 했을까?</h3><div class="v2-sub">' + (mine ? '해야 할 때 한 비율이에요. 점선은 우리 반 평균이에요.' : '반에서 확인한 날 가운데 체크한 비율 (결석한 날 제외)') + '</div>' + bars + '</div>' +
    '<div class="v2-card"><h3>숙제 체크가 쌓인 모습</h3>' + lineChart(Object.assign(hw, { unit: '개', name: who, title: '숙제 체크 누적' })) + '</div></div>';
  h += '<div class="v2-three"><div class="v2-card"><h3>칭찬을 모은 곳</h3>' + donut(praiseItems(B, st, from, to), '번', '이 기간에는 기록이 없어요.') + '</div><div class="v2-card"><h3>받은 천사 칭찬</h3>' + donut(angel, '번', mine ? '아직 없어요. 친구를 도우며 첫 천사 칭찬을 받아 볼까요?' : '이 기간에 받은 천사 칭찬이 없습니다.') + '</div>' +
    (red ? '<div class="v2-card"><h3>' + (mine ? '조심하면 더 멋질 점' : '레드카드 항목') + '</h3>' + donut(reds, '번', mine ? '레드카드가 하나도 없어요. 정말 멋져요! 👏' : '이 기간에 받은 레드카드가 없습니다.') + '</div>' : '') + '</div>';
  h += '<div class="v2-two"><div class="v2-card"><h3>달마다 실천한 비율</h3>' + lineChart({ labels: ml, a: ms.map(m => pctOf(doneOf(B, st, B.areas, m + '-01', m + '-31'))), b: ms.map(m => classRate(B, B.areas, m + '-01', m + '-31')), max: 100, unit: '%', name: who, title: '달별 실천율' }) + '</div>' +
    '<div class="v2-card"><h3>달마다 발표한 횟수</h3>' + lineChart({ labels: ml, a: ms.map(m => speechSum(st, m + '-01', m + '-31')), b: ms.map(m => students.reduce((n, s) => n + speechSum(s, m + '-01', m + '-31'), 0) / students.length), unit: '번', name: who, title: '달별 발표' }) + '</div></div>';
  if (!mine) h += '<div class="v2-two"><div class="v2-card"><h3>달마다 받은 레드카드</h3>' + columnChart({ labels: ml, vals: ms.map(m => inRange(st.redCardReasons, m + '-01', m + '-31').length), unit: '번', color: '#ec4647' }) + '</div><div class="v2-card"><h3>기록 목록</h3><div style="max-height:260px; overflow:auto;">' + recordRows(allRecords([st]).filter(r => r.date >= from && r.date <= to), 150, true) + '</div></div></div>';
  const card = $id('sheet-card'), top = card.scrollTop; card.innerHTML = h; card.scrollTop = top; card.classList.toggle('mine', mine); playCharts(card, true);
}
const arrow = (l, unit) => l.slice(0, 3).map(x => '<b>' + esc(x.label) + '</b> ' + x.from + unit + ' → ' + x.to + unit).join(', ');
function teacherSummary(B, st, from, to) {
  const c = changesOf(B, st), best = B.areas.map(a => ({ l: areaLabel(a), x: doneOf(B, st, [a], from, to), c: classRate(B, [a], from, to) })).filter(r => r.x.t >= 5).map(r => Object.assign(r, { p: pctOf(r.x) })).filter(r => r.p >= 60 && r.p >= r.c).sort((a, b) => (b.p - b.c) - (a.p - a.c)).slice(0, 3).map(r => esc(r.l) + ' ' + r.p + '% (반 평균 ' + r.c + '%)');
  countBy(inRange(st.angelReasons, from, to).map(r => r.reason)).filter(x => x[1] >= 2).slice(0, 3 - best.length).forEach(x => best.push('천사 칭찬 「' + esc(x[0]) + '」 ' + x[1] + '번'));
  const s = getStudentStats(st), L = ['💪 <b>강점</b> · ' + (best.join(', ') || '아직 두드러진 항목이 없습니다.')];
  if (c.none) L.push('📈 최근 4주와 그 앞 4주를 견줄 만큼 기록이 쌓이지 않았습니다.');
  else {
    if (c.up.length) L.push('🌱 <b>늘어난 실천</b> · ' + arrow(c.up, '%')); if (c.redDown.length) L.push('✨ <b>줄어든 레드카드</b> · ' + arrow(c.redDown, '번'));
    if (c.down.length) L.push('🔎 <b>줄어든 실천</b> · ' + arrow(c.down, '%')); if (c.redUp.length) L.push('🔎 <b>늘어난 레드카드</b> · ' + arrow(c.redUp, '번'));
    if (L.length === 1) L.push('📈 최근 4주와 그 앞 4주를 견주어 크게 달라진 항목이 없습니다.');
  }
  L.push('🏆 점수 합계 ' + s.net + '점 · 보상 게이지 ' + s.gauge + '/' + s.target);
  return '<div class="v2-msg">' + L.join('<br>') + '</div>';
}

/* ================= 5-2. 학부모 상담용 한 장 인쇄 ================= */
/** 한 학생 = A4 한 장. 다른 학생 이름이나 기록 메모는 넣지 않음. o: {period, avg, care, note} */
function parentPage(B, st, o) {
  const P = periodOf(B, o.period), from = P[0], to = P[1], nm = bareName(st.name), c = changesOf(B, st), pc = v => v === null ? '-' : v + '%';
  const areas = B.areas.map(a => ({ l: areaLabel(a), x: doneOf(B, st, [a], from, to), c: o.avg ? classRate(B, [a], from, to) : null })).filter(r => r.x.t >= 3).map(r => Object.assign(r, { p: pctOf(r.x) })).sort((a, b) => b.p - a.p).slice(0, 6);
  const praise = praiseItems(B, st, from, to).slice(0, 6), total = praiseItems(B, st, from, to).reduce((n, x) => n + x[1], 0), angel = countBy(inRange(st.angelReasons, from, to).map(r => r.reason)).slice(0, 5), reds = countBy(inRange(st.redCardReasons, from, to).map(r => r.reason)).slice(0, 4);
  const good = [], care = [], grew = c.up || [];
  areas.filter(r => r.p >= 80).slice(0, 2).forEach(r => good.push('<b>' + esc(r.l) + '</b>' + josa(r.l, '을', '를') + ' 꾸준히 실천합니다. (해야 할 ' + r.x.t + '번 가운데 ' + r.x.n + '번)'));
  if (angel.length) good.push('<b>' + esc(angel[0][0]) + '</b>' + josa(angel[0][0], '으로', '로') + ' 천사 칭찬을 ' + angel[0][1] + '번 받았습니다.');
  const sp = speechSum(st, from, to); if (sp >= 5) good.push('수업 시간에 <b>' + sp + '번</b> 발표하며 자기 생각을 나누었습니다.');
  grew.slice(0, 2).forEach(x => good.push('최근 4주 동안 <b>' + esc(x.label) + '</b> 실천이 ' + x.from + '%에서 ' + x.to + '%로 늘었습니다.'));
  (c.redDown || []).slice(0, 1).forEach(x => { if (o.care) good.push('<b>' + esc(x.label) + '</b> 레드카드가 ' + x.from + '번에서 ' + x.to + '번으로 줄었습니다.'); });
  if (!good.length && total) good.push('이 기간에 칭찬을 모두 <b>' + total + '번</b> 모았습니다.');
  if (o.care) {
    (c.down || []).slice(0, 3).forEach(x => care.push('최근 4주 동안 <b>' + esc(x.label) + '</b> 실천이 ' + x.from + '%에서 ' + x.to + '%로 줄었습니다.'));
    reds.forEach(x => care.push('레드카드 · ' + esc(x[0]) + ' ' + x[1] + '번'));
    if (!care.length) care.push('따로 살펴볼 점이 없습니다.');
  }
  const ms = monthsIn(from, to).filter(m => B.days.some(d => d.slice(0, 7) === m)).map(m => [Number(m.slice(5)) + '월', pctOf(doneOf(B, st, B.areas, m + '-01', m + '-31'))]);
  const list = l => '<ul>' + l.map(x => '<li>' + x + '</li>').join('') + '</ul>', none = '<p class="none">이 기간에는 기록이 적습니다.</p>', D = s => Number(s.slice(5, 7)) + '월 ' + Number(s.slice(8)) + '일';
  const first = B.days.find(d => d >= from && d >= (B.first.get(st.id) || '')) || from, last = B.days.filter(d => d <= to).pop() || to;
  return '<section class="page"><header><div><h1>' + esc(nm) + ' 학생 학교생활</h1><p>' + first.slice(0, 4) + '년 ' + D(first) + ' ~ ' + (last.slice(0, 4) !== first.slice(0, 4) ? last.slice(0, 4) + '년 ' : '') + D(last) + ' 학급 기록</p></div><div class="sum">모은 칭찬<b>' + total + '번</b></div></header>' +
    '<h2>잘하고 있는 점</h2>' + (good.length ? list(good) : none) +
    '<div class="two"><div><h2>꾸준히 실천한 정도</h2>' + (areas.length ? '<table class="bars">' + areas.map(r => '<tr><th>' + esc(r.l) + '</th><td><div class="bar"><i style="width:' + r.p + '%"></i>' + (r.c !== null ? '<s style="left:' + r.c + '%"></s>' : '') + '</div></td><td class="n">' + pc(r.p) + '</td></tr>').join('') + '</table><p class="cap">해야 할 때 실천한 비율 (결석한 날 제외)' + (o.avg ? ' · 세로선은 우리 반 평균' : '') + '</p>' : none) + '</div>' +
    '<div><h2>칭찬을 모은 곳</h2>' + (praise.length ? '<table class="cnt">' + praise.map(x => '<tr><th>' + esc(x[0]) + '</th><td>' + x[1] + '번</td></tr>').join('') + '</table>' : none) + (angel.length ? '<p class="cap">천사 칭찬 · ' + angel.map(x => esc(x[0]) + ' ' + x[1] + '번').join(', ') + '</p>' : '') + '</div></div>' +
    '<h2>달마다 실천한 비율</h2>' + (ms.length ? '<div class="months">' + ms.map(m => '<div><span>' + pc(m[1]) + '</span><i style="height:' + Math.round((m[1] || 0) * 0.2) + 'mm"></i><em>' + m[0] + '</em></div>').join('') + '</div>' : none) +
    (o.care ? '<h2>함께 살펴볼 점</h2>' + list(care) : '') +
    '<h2>선생님 이야기</h2><div class="note">' + (o.note ? esc(o.note).replace(/\n/g, '<br>') : '') + '</div><h2 class="mh">상담 메모</h2><div class="memo"></div></section>';
}
const PARENT_CSS = '@page{size:A4 portrait;margin:14mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:"Malgun Gothic",sans-serif;color:#23324a;background:#e8edf3;font-size:11pt;line-height:1.55;word-break:keep-all}' +
  '#bar{position:sticky;top:0;z-index:2;background:#fff;border-bottom:1px solid #c8d2de;padding:12px 18px;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;font-size:14px}#bar label{display:flex;gap:6px;align-items:center}#bar textarea{flex:1 1 100%;height:58px;font:inherit;padding:8px;border:1px solid #c8d2de;border-radius:8px}#bar select,#bar button{font:inherit;padding:7px 12px;border-radius:8px;border:1px solid #c8d2de;background:#fff}#bar button{background:#257de0;color:#fff;border-color:#257de0;font-weight:700;margin-left:auto;cursor:pointer}' +
  '.page{background:#fff;width:210mm;height:297mm;margin:16px auto;padding:14mm;display:flex;flex-direction:column;overflow:hidden}.page>*{flex:none}header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2.5pt solid #257de0;padding-bottom:3mm}h1{margin:0;font-size:20pt;line-height:1.3}header p{margin:1mm 0 0;color:#5b6b82;font-size:10pt}.sum{text-align:right;font-size:10pt;color:#5b6b82;white-space:nowrap}.sum b{display:block;font-size:18pt;color:#257de0;line-height:1.2}' +
  'h2{font-size:12.5pt;margin:5mm 0 1.5mm}ul{margin:0;padding-left:5mm}.two{display:grid;grid-template-columns:1.25fr 1fr;gap:9mm}table{width:100%;border-collapse:collapse}th{font-weight:400;text-align:left;padding:1mm 2mm 1mm 0;white-space:nowrap}.bars td{width:100%}.bars .n,.cnt td{width:auto;text-align:right;font-weight:700;padding-left:3mm;white-space:nowrap}.cnt tr{border-bottom:.5pt solid #dbe2ea}.bar{position:relative;height:4mm;background:#e6ecf3;border-radius:2mm}.bar i{display:block;height:100%;background:#257de0;border-radius:2mm}.bar s{position:absolute;top:-1mm;bottom:-1mm;width:1.2pt;background:#23324a}.cap{margin:1.5mm 0 0;font-size:9pt;color:#5b6b82}.none{margin:0;color:#5b6b82}' +
  '.months{display:flex;gap:4mm;align-items:flex-end}.months div{flex:1;max-width:18mm;text-align:center;font-size:9pt}.months span,.months em{display:block;font-style:normal}.months i{display:block;background:#7fb4ee;border-radius:1mm 1mm 0 0;min-height:.5mm}.note{min-height:16mm;border:.75pt solid #c8d2de;border-radius:2mm;padding:2.5mm 3.5mm}.page>.memo{flex:1 1 14mm;min-height:14mm;border:.75pt solid #c8d2de;border-radius:2mm;background:repeating-linear-gradient(#fff 0 7.6mm,#dbe2ea 7.6mm 7.8mm)}' +
  '@media print{body{background:#fff}#bar{display:none}.page{width:auto;height:268mm;margin:0;padding:0;break-after:page}.page:last-child{break-after:auto}}';
function printParentSheet() {
  const st = sheet && students.find(s => s.id === sheet.id); if (!st) return;
  const w = window.open('', '_blank'); if (!w) { alert('팝업이 막혀 있습니다. 주소창 오른쪽에서 팝업을 허용한 뒤 다시 눌러 주세요.'); return; }
  const B = buildStats(), key = sheet.period;
  w.document.write('<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>' + esc(bareName(st.name)) + ' 상담 자료</title><style>' + PARENT_CSS + '</style></head><body><div id="bar"><select id="period">' + PERIODS.map(p => '<option value="' + p[0] + '"' + (p[0] === key ? ' selected' : '') + '>' + p[1] + '</option>').join('') + '</select><label><input type="checkbox" id="care"> 살펴볼 점 넣기 (줄어든 실천·레드카드)</label><label><input type="checkbox" id="avg"> 반 평균 보이기</label><label><input type="checkbox" id="all"> 반 전체 (학생마다 한 장)</label><button id="go">인쇄</button><textarea id="note" maxlength="300" placeholder="선생님 이야기를 적으면 종이에 함께 나와요 (비워 두면 손으로 쓸 칸이 남아요)"></textarea></div><main id="out"></main></body></html>');
  w.document.close();
  const g = id => w.document.getElementById(id), draw = () => {
    const all = g('all').checked; g('note').style.display = all ? 'none' : ''; // 반 전체일 때 한 학생 글이 모두에게 찍히지 않게
    const o = { period: g('period').value, care: g('care').checked, avg: g('avg').checked, note: all ? '' : g('note').value.trim() };
    g('out').innerHTML = (all ? students : [st]).map(s => parentPage(B, s, o)).join('');
    // 넘치면 상담 메모 칸을 빼고, 그래도 넘치면 글자를 조금 줄여 꼭 한 장에
    w.document.querySelectorAll('.page').forEach(p => { const over = () => p.scrollHeight > p.clientHeight + 1; if (over()) p.querySelectorAll('.mh,.memo').forEach(x => x.remove()); if (over()) p.style.fontSize = '10pt'; if (over()) p.style.fontSize = '9pt'; });
  };
  ['period', 'care', 'avg', 'all'].forEach(id => { g(id).onchange = draw; }); g('note').oninput = draw; g('go').onclick = () => w.print(); draw(); w.focus();
}

/* ================= 6. 기록 찾기 · 지우기 ================= */
function allRecords(list) {
  const out = [];
  list.forEach(st => {
    (st.missionHistory || []).forEach(h => out.push({ st: st, kind: h.category === '발표 칭찬' ? 'speech' : 'mission', id: h.id, date: h.date || '', cat: h.mid ? '미션' : h.category, title: h.title || '' }));
    (st.angelReasons || []).forEach(r => out.push({ st: st, kind: 'angel', id: r.id, date: r.date || '', cat: '😇 천사', title: r.reason || '', note: r.note }));
    (st.redCardReasons || []).forEach(r => out.push({ st: st, kind: 'red', id: r.id, date: r.date || '', cat: '🚨 레드', title: r.reason || '', note: r.note }));
  });
  return out.sort((a, b) => b.date.localeCompare(a.date) || (Number(b.id) || 0) - (Number(a.id) || 0));
}
function recordRows(l, max, noName) {
  const today = getLocalTodayStr(); if (!l.length) return '<div class="v2-none">기록이 없습니다.</div>';
  return l.slice(0, max).map(r => '<div class="v2-look" style="padding:7px 2px;"><div>' + (noName ? '' : '<b>' + esc(r.st.name) + '</b> · ') + '<span style="color:#666;">' + r.date + '</span> · ' + esc(r.cat) + ' · ' + esc(r.title) + (r.note ? ' <span style="color:#666;">(' + esc(r.note) + ')</span>' : '') + '</div>' +
    (r.kind === 'mission' && r.date === today ? '' : '<button type="button" class="v2-del" data-rk="' + r.kind + '" data-rs="' + esc(r.st.id) + '" data-ri="' + esc(r.id) + '">지우기</button>') + '</div>').join('') + (l.length > max ? '<div class="v2-none">모두 ' + l.length + '건 가운데 최근 ' + max + '건입니다. 기간이나 낱말로 좁혀 보세요.</div>' : '');
}
function deleteRecord(kind, stId, id) {
  const st = students.find(s => String(s.id) === stId); if (!st || !canSaveData()) return;
  const f = kind === 'angel' ? 'angelReasons' : kind === 'red' ? 'redCardReasons' : 'missionHistory', r = (st[f] || []).find(x => String(x.id) === id); if (!r) return;
  const what = kind === 'speech' ? r.date + ' 발표 기록 전체' : r.date + ' 「' + (r.reason || r.title) + '」';
  if (!confirm('[' + st.name + '] ' + what + '을(를) 지울까요?\n점수도 함께 바뀌며, 되돌릴 수 없습니다.')) return;
  const today = r.date === getLocalTodayStr();
  if (kind === 'speech') { st[f] = st[f].filter(x => !(x.category === '발표 칭찬' && x.date === r.date)); const log = Object.assign({}, st.speechLog); delete log[r.date]; st.speechLog = log; if (today) st.speechCount = 0; }
  else { st[f] = st[f].filter(x => x !== r); const c = kind === 'angel' ? 'angelCount' : 'redCardCount'; if (today && kind !== 'mission') st[c] = Math.max(0, (st[c] || 0) - 1); }
  markAsUnsaved(st.id); renderAll(); if (sheet) renderSheet(); showToast('기록을 지웠습니다.');
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rk]'); if (b) deleteRecord(b.dataset.rk, b.dataset.rs, b.dataset.ri); });

/* ================= 7. 선생님 통계 ================= */
const SV = { view: 'look', day: '', period: 'recent', sort: 'no', desc: false, q: '', kind: '', sid: '', from: '', to: '' };
function lookList(B) {
  const S = twoSpans(B, 20), out = { care: [], good: [], note: '' }, ten = B.days.slice(-10), t0 = ten[0] || B.today;
  const got = students.filter(st => inRange(st.angelReasons, t0, B.today).length);
  const quiet = students.filter(st => got.indexOf(st) < 0 && !speechSum(st, t0, B.today) && ten.some(d => hereOn(B, st, d)));
  if (ten.length >= 10) { if (got.length >= students.length / 2) quiet.forEach(st => out.care.push([st, '2주 동안 천사 칭찬과 발표 기록이 없습니다.', 1])); else out.note = '최근 2주 동안 천사 칭찬을 받은 학생이 ' + got.length + '명입니다. 칭찬을 고루 나눌 때예요.'; }
  if (!S) { out.note = (out.note ? out.note + ' ' : '') + '달라진 점은 기록이 5일 넘게 두 번 쌓인 뒤부터 나옵니다.'; return out; }
  students.forEach(st => {
    const c = changesOf(B, st), hwDown = c.down.find(x => x.area === 'hw'), bad = [], good = [];
    if (c.redUp.length) bad.push('레드카드가 늘었습니다: ' + arrow(c.redUp, '번')); if (hwDown) bad.push('숙제 체크가 줄었습니다: ' + arrow([hwDown], '%'));
    const rest = c.down.filter(x => x !== hwDown); if (rest.length) bad.push('셀프체크가 줄었습니다: ' + arrow(rest, '%'));
    if (bad.length) out.care.push([st, bad.join('<br>'), 1 + c.redUp.length * 2 + c.down.length]);
    if (c.redDown.length) good.push('레드카드가 줄었습니다: ' + arrow(c.redDown, '번')); if (c.up.length) good.push('실천이 늘었습니다: ' + arrow(c.up, '%'));
    if (good.length) out.good.push([st, good.join('<br>'), c.redDown.length * 2 + c.up.length]);
  });
  const m = new Map(); out.care.forEach(x => { const o = m.get(x[0].id); if (o) { o[1] += '<br>' + x[1]; o[2] += x[2]; } else m.set(x[0].id, x.slice()); });
  out.care = Array.from(m.values()).sort((a, b) => b[2] - a[2]); out.good.sort((a, b) => b[2] - a[2]); return out;
}
/** 지난 5수업일이 그 앞 5수업일보다 눈에 띄게 늘어난 친구 (등교한 날 하루 평균으로 견줌) */
function grownFriends(B) {
  const S = twoSpans(B, 5); if (!S) return [];
  const per = (st, s) => { const d = B.days.filter(x => x >= s[0] && x <= s[1] && hereOn(B, st, x)).length; return d < 3 ? null : (inRange(st.missionHistory, s[0], s[1]).filter(areaOf).length + speechSum(st, s[0], s[1]) + inRange(st.angelReasons, s[0], s[1]).length) / d; };
  return students.map(st => { const a = per(st, S.a), b = per(st, S.b); return [st, a === null || b === null ? 0 : b - a]; }).filter(x => x[1] >= 0.6).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => bareName(x[0].name)).sort((a, b) => a.localeCompare(b, 'ko'));
}
function classPraise(from, to) { return students.reduce((n, st) => n + inRange(st.missionHistory, from, to).length + inRange(st.angelReasons, from, to).length, 0); }
function togetherText() { const t = getLocalTodayStr(), mon = getMondayStr(t); return '우리 반이 함께 모은 칭찬 · 오늘 <b>' + classPraise(t, t) + '개</b> · 이번 주 <b>' + classPraise(mon, t) + '개</b> · 올해 <b>' + classPraise('0', t).toLocaleString() + '개</b>'; }
function whoRow(x) { return '<div class="v2-look"><button type="button" class="v2-link" data-who="' + esc(x[0].id) + '">' + esc(x[0].name) + '</button><div>' + x[1] + '</div></div>'; }
let statsKey = '';
function renderStatsTab() {
  if (!$id('tab-stats').classList.contains('active')) { statsKey = ''; return; }
  drawStats();
  const key = SV.view + SV.period; playCharts($id('st-body'), key !== statsKey); statsKey = key; // 다른 기기의 저장으로 다시 그릴 때는 움직임 없이
}
function drawStats() {
  const views = [['look', '👀 오늘 살펴볼 학생'], ['day', '📅 날짜별 조회'], ['table', '📋 학생별 표'], ['flow', '📈 우리 반 흐름'], ['find', '🔍 기록 찾기']];
  $id('st-nav').innerHTML = views.map(v => '<button type="button" class="' + (v[0] === SV.view ? 'active' : '') + '" data-v="' + v[0] + '">' + v[1] + '</button>').join('');
  const B = buildStats(), box = $id('st-body'), P = periodOf(B, SV.period);
  const periods = '<div class="v2-row" style="margin-bottom:12px;">' + PERIODS.map(p => '<button type="button" class="v2-chip ' + (p[0] === SV.period ? 'on' : '') + '" data-p="' + p[0] + '">' + p[1] + '</button>').join('') + '</div>';
  if (SV.view === 'look') {
    const L = lookList(B), g = grownFriends(B);
    box.innerHTML = '<div class="v2-msg">' + togetherText() + '<br>🌱 지난주보다 자란 친구 · ' + (g.length ? '<b>' + g.map(esc).join(', ') + '</b>' : '이번에는 크게 달라진 친구가 없습니다.') + '</div>' +
      '<div class="v2-two"><div class="v2-card"><h3>👀 살펴볼 학생</h3><div class="v2-sub">최근 4주(20수업일)를 그 앞 4주와 견주었습니다. 이름을 누르면 자세히 봅니다.</div>' + (L.note ? '<div class="v2-none">' + L.note + '</div>' : '') + (L.care.map(whoRow).join('') || '<div class="v2-none">눈에 띄게 달라진 학생이 없습니다.</div>') + '</div>' +
      '<div class="v2-card"><h3>👏 칭찬해 줄 학생</h3><div class="v2-sub">스스로 좋아진 점을 짚어 말해 주기 좋은 학생입니다.</div>' + (L.good.map(whoRow).join('') || '<div class="v2-none">아직 두드러진 변화가 없습니다.</div>') + '</div></div>';
  } else if (SV.view === 'day') {
    box.innerHTML = dayView(B);
  } else if (SV.view === 'table') {
    const rows = students.map((st, i) => { const r = a => pctOf(doneOf(B, st, a, P[0], P[1])); return { st: st, no: i, hw: r(['hw']), ms: r(missionAreas(B)), role: r(['role']), speech: speechSum(st, P[0], P[1]), angel: inRange(st.angelReasons, P[0], P[1]).length, red: inRange(st.redCardReasons, P[0], P[1]).length }; });
    const val = r => r[SV.sort] === null ? -1 : r[SV.sort]; rows.sort((a, b) => (SV.desc ? val(b) - val(a) : val(a) - val(b)) || a.no - b.no);
    const cell = v => v === null ? '<td>-</td>' : '<td><span class="v2-meter"><i style="width:' + v + '%"></i></span>' + v + '%</td>', cols = [['no', '이름'], ['hw', '숙제'], ['ms', '미션'], ['role', '1인 1역'], ['speech', '발표'], ['angel', '천사 칭찬'], ['red', '레드카드']];
    const av = k => { const v = avgOf(rows.map(r => r[k])); return v === null ? '-' : Math.round(v * 10) / 10; };
    const head = c => '<th><button type="button" data-s="' + c[0] + '">' + c[1] + (SV.sort === c[0] ? (SV.desc ? ' ▼' : ' ▲') : '') + '</button></th>';
    box.innerHTML = periods + '<div class="v2-card" style="overflow:auto; max-height:72vh; padding-top:0;"><table class="v2-table"><thead><tr><th></th><th colspan="3">학생이 스스로 체크 (실천율)</th><th colspan="3">선생님 기록 (횟수)</th></tr><tr>' + cols.map(head).join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr><td><button type="button" class="v2-link" data-who="' + esc(r.st.id) + '">' + esc(r.st.name) + '</button></td>' + cell(r.hw) + cell(r.ms) + cell(r.role) + '<td>' + r.speech + '</td><td>' + r.angel + '</td><td>' + r.red + '</td></tr>').join('') +
      '<tr style="font-weight:900; background:#f7fbff;"><td>반 평균</td><td>' + av('hw') + '%</td><td>' + av('ms') + '%</td><td>' + av('role') + '%</td><td>' + av('speech') + '</td><td>' + av('angel') + '</td><td>' + av('red') + '</td></tr></tbody></table></div>' +
      '<div class="v2-sub">실천율 = 체크한 것 ÷ 반에서 그날 확인한 것. 제목을 누르면 순서가 바뀝니다. ' + (absences.length ? '원다이어리에 적힌 결석한 날은 뺐습니다.' : '결석한 날은 아직 빼지 못했습니다(원다이어리에 연결되면 자동으로 뺍니다).') + '<br>발표 횟수를 있는 그대로 남기기 전(2026년 12월 23일 앞)의 날은 점수 기록으로 짐작한 가장 적은 횟수입니다.</div>';
  } else if (SV.view === 'flow') {
    const days = B.days.filter(d => d >= P[0] && d <= P[1]), wd = WEEK.map((w, i) => days.filter(d => dayOfWeek(d) === i + 1));
    const dayRate = l => { const v = avgOf(l.map(d => classRate(B, B.areas, d, d))); return v === null ? null : Math.round(v); }, perDay = (l, f) => l.length ? students.reduce((n, st) => n + (st[f] || []).filter(r => l.indexOf(r.date) >= 0).length, 0) / l.length : null;
    const ms = monthsIn(P[0], P[1]).filter(m => days.some(d => d.slice(0, 7) === m)), ml = ms.map(m => Number(m.slice(5)) + '월'), md = ms.map(m => days.filter(d => d.slice(0, 7) === m)), w = WEEK.map(x => x[1]);
    const c = (t, s, g) => '<div class="v2-card"><h3>' + t + '</h3><div class="v2-sub">' + s + '</div>' + g + '</div>';
    box.innerHTML = periods + '<div class="v2-three">' + c('요일별 셀프체크', '실천율', columnChart({ labels: w, vals: wd.map(dayRate), max: 100, unit: '%' })) + c('요일별 천사 칭찬', '하루 평균 횟수', columnChart({ labels: w, vals: wd.map(l => perDay(l, 'angelReasons')), color: '#008a17' })) + c('요일별 레드카드', '하루 평균 횟수', columnChart({ labels: w, vals: wd.map(l => perDay(l, 'redCardReasons')), color: '#ec4647' })) + '</div>' +
      '<div class="v2-three">' + c('달별 셀프체크', '실천율', columnChart({ labels: ml, vals: md.map(dayRate), max: 100, unit: '%' })) + c('달별 천사 칭찬', '하루 평균 횟수', columnChart({ labels: ml, vals: md.map(l => perDay(l, 'angelReasons')), color: '#008a17' })) + c('달별 레드카드', '하루 평균 횟수', columnChart({ labels: ml, vals: md.map(l => perDay(l, 'redCardReasons')), color: '#ec4647' })) + '</div>' +
      '<div class="v2-two">' + c('천사 칭찬 항목', '', donut(countBy([].concat(...students.map(st => inRange(st.angelReasons, P[0], P[1]).map(r => r.reason)))), '번', '기록이 없습니다.')) + c('레드카드 항목', '', donut(countBy([].concat(...students.map(st => inRange(st.redCardReasons, P[0], P[1]).map(r => r.reason)))), '번', '기록이 없습니다.')) + '</div>';
  } else {
    box.innerHTML = '<div class="v2-card"><div class="v2-row"><input class="v2-in" data-f="q" placeholder="낱말로 찾기 (예: 복도, 독서)" value="' + esc(SV.q) + '" style="flex:1 1 180px;"><select class="v2-in" data-f="sid"><option value="">모든 학생</option>' + students.map(s => '<option value="' + esc(s.id) + '"' + (String(s.id) === SV.sid ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select>' +
      '<select class="v2-in" data-f="kind">' + [['', '모든 기록'], ['red', '레드카드'], ['angel', '천사 칭찬'], ['speech', '발표'], ['mission', '셀프체크']].map(k => '<option value="' + k[0] + '"' + (k[0] === SV.kind ? ' selected' : '') + '>' + k[1] + '</option>').join('') + '</select>' +
      '<input class="v2-in" type="date" data-f="from" value="' + SV.from + '" aria-label="시작 날짜"> ~ <input class="v2-in" type="date" data-f="to" value="' + SV.to + '" aria-label="끝 날짜"></div></div><div class="v2-card" id="find-list"></div>';
    renderFind();
  }
}
/** 날짜 하나를 골라 학생마다 '그날 / 그날까지 누적'을 봄 */
function recordedDays() { const d = new Set(); students.forEach(st => [st.missionHistory, st.angelReasons, st.redCardReasons].forEach(l => (l || []).forEach(r => { if (r.date) d.add(r.date); }))); return Array.from(d).sort(); }
function dayView(B) {
  const all = recordedDays(), d = SV.day || (all.indexOf(B.today) >= 0 ? B.today : all.filter(x => x < B.today).pop() || B.today), prev = all.filter(x => x < d).pop(), next = all.find(x => x > d);
  const go = (day, t) => '<button type="button" class="v2-chip" ' + (day ? 'data-day="' + day + '"' : 'disabled style="opacity:.4;"') + '>' + t + '</button>', name = Number(d.slice(5, 7)) + '월 ' + Number(d.slice(8)) + '일 ' + '일월화수목금토'[dayOfWeek(d)] + '요일';
  const areas = ['role', 'morning', 'hw', 'zerowaste', 'free'], upto = l => (l || []).filter(r => r.date && r.date <= d), on = l => l.filter(r => r.date === d).length;
  const rows = students.map(st => {
    const m = upto(st.missionHistory), a = upto(st.angelReasons), r = upto(st.redCardReasons), o = { st: st, speech: [speechSum(st, d, d), speechSum(st, '0', d)], angel: [on(a), a.length], red: [on(r), r.length], praise: [on(m) + on(a), m.length + a.length] };
    areas.forEach(k => { const l = m.filter(h => areaOf(h) === k); o[k] = [on(l), l.length]; }); return o;
  });
  const cols = [['speech', '발표'], ['role', '1인 1역'], ['morning', '아침 활동'], ['hw', '숙제'], ['zerowaste', '잔반 ZERO'], ['free', '자율 미션'], ['angel', '천사 칭찬'], ['red', '레드카드'], ['praise', '총 칭찬']], sum = k => rows.reduce((n, r) => n + r[k][0], 0);
  const free = Array.from(new Set([].concat(...students.map(st => (st.missionHistory || []).filter(h => h.date === d && areaOf(h) === 'free').map(h => h.title))))).filter(Boolean);
  const by = {}; rows.forEach(r => { if (r.praise[0]) (by[r.praise[0]] = by[r.praise[0]] || []).push(r.st.name); }); let rank = 1, top = ''; // 동점은 같은 순위
  Object.keys(by).map(Number).sort((a, b) => b - a).forEach(n => { if (rank <= 3) top += '<div>' + ['🥇', '🥈', '🥉'][rank - 1] + ' <b>' + esc(by[n].slice(0, 5).join(', ')) + '</b>' + (by[n].length > 5 ? ' 외 ' + (by[n].length - 5) + '명' : '') + ' (' + n + '점)</div>'; rank += by[n].length; });
  const cell = (k, v) => '<td><b class="day-n' + (v[0] ? (k === 'red' ? ' red' : ' on') : '') + '">' + v[0] + '</b><span class="day-t"> / ' + v[1] + '</span></td>', rec = allRecords(students).filter(r => r.date === d && (r.kind === 'angel' || r.kind === 'red'));
  return '<div class="v2-card"><div class="v2-row">' + go(prev, '◀ 앞 기록일') + '<input class="v2-in" type="date" id="day-pick" value="' + d + '" max="' + B.today + '" aria-label="조회할 날짜">' + go(next, '다음 기록일 ▶') + go(d === B.today ? '' : B.today, '오늘') + '<b style="font-size:1.25rem; margin-left:6px;">' + name + '</b></div>' +
    (sum('praise') + sum('red') ? '<div class="day-top">' + top + '</div>' : '<div class="v2-none">이날은 기록이 없습니다.</div>') + (free.length ? '<div class="v2-sub" style="margin:6px 0 0;">이날의 자율 미션: ' + free.map(esc).join(', ') + '</div>' : '') + '</div>' +
    '<div class="v2-card" style="overflow:auto; max-height:72vh; padding-top:0;"><table class="v2-table"><thead><tr><th>이름</th>' + cols.map(x => '<th>' + x[1] + '</th>').join('') + '<th>그날 점수<br><small>칭찬 − 레드</small></th></tr></thead><tbody>' +
    rows.map(r => '<tr><td><button type="button" class="v2-link" data-who="' + esc(r.st.id) + '">' + esc(r.st.name) + '</button></td>' + cols.map(x => cell(x[0], r[x[0]])).join('') + '<td><b>' + (r.praise[0] - r.red[0]) + '</b></td></tr>').join('') +
    '<tr style="font-weight:900; background:#f7fbff;"><td>반 합계</td>' + cols.map(x => '<td>' + sum(x[0]) + '</td>').join('') + '<td>' + (sum('praise') - sum('red')) + '</td></tr></tbody></table></div>' +
    '<div class="v2-sub">칸의 숫자는 <b>그날 / 그날까지 누적</b>입니다. 발표는 실제 횟수라 총 칭찬(하루 2점까지)과 다를 수 있습니다.</div>' +
    (rec.length ? '<div class="v2-card"><h3>이날의 천사 칭찬 · 레드카드</h3>' + recordRows(rec, 200) + '</div>' : '');
}
function renderFind() {
  const q = SV.q.trim().toLowerCase(), l = allRecords(students).filter(r => (!SV.sid || String(r.st.id) === SV.sid) && (!SV.kind || r.kind === SV.kind) && (!SV.from || r.date >= SV.from) && (!SV.to || r.date <= SV.to) && (!q || (r.title + ' ' + (r.note || '') + ' ' + r.cat + ' ' + r.st.name).toLowerCase().indexOf(q) >= 0));
  const who = countBy(l.map(r => r.st.name)).slice(0, 5);
  $id('find-list').innerHTML = '<h3>' + l.length.toLocaleString() + '건</h3>' + (l.length && !SV.sid ? '<div class="v2-sub">많은 순서: ' + who.map(x => esc(x[0]) + ' ' + x[1]).join(', ') + '</div>' : '') + recordRows(l, 200);
}

/* ================= 8. 셀프체크 창 · 쿠폰 ================= */
let couponBusy = 0;
function couponsLeft(st) { const s = getStudentStats(st); return s.target > 0 ? Math.floor(s.gauge / s.target) : 0; }
function renderOnePassModalContent() {
  const st = students.find(s => s.id === currentOnePassStudentId); if (!st) return;
  $id('onepass-modal-title').textContent = '🙋 [' + st.name + '] 님의 미션 보드';
  const btn = (on, act) => '<button class="day-btn btn-large ' + (on ? 'checked' : '') + '" style="flex:0; padding:10px 16px;" ' + act + '>' + (on ? '완료 ✔' : '체크하기') + '</button>';
  const row = (icon, t, b) => '<div class="onepass-item"><span class="onepass-title">' + icon + ' ' + esc(t) + '</span>' + b + '</div>', day = getTodayKey();
  let h = (selfOn('selfStats') ? '<button type="button" class="v2-me" data-me="1">📊 나의 기록 보기</button>' : '') + row('📢', '오늘 나의 발표 횟수', '<b style="font-size:1.3rem;">' + (st.speechCount || 0) + ' 번</b>');
  if (config.activeMenus.homework) (config.homeworkList || []).forEach((hw, i) => { h += row('📝', hw, btn((st.homeworkCheck || {})[i], 'data-hw="' + i + '"')); });
  missionList().forEach(m => { if (config.activeMenus[m.id]) h += row(esc(m.icon || '🎯'), m.id === 'morning' ? m.name + ' (' + missionTitle(m, day) + ')' : m.name, btn(missionMap(st, m)[day], 'data-ms="' + esc(m.id) + '"')); });
  if (config.activeMenus.role) h += row('🧹', '1인 1역 (' + roleDisplay(st) + ')', btn((st.roleDailyCheck || {})[day], 'data-role="1"'));
  const list = $id('onepass-modal-list'); list.innerHTML = h;
  list.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.me) { openSheet(st.id, true); return; }
    if (!b.classList.contains('checked')) burst(e.clientX, e.clientY, ['⭐', '✨', '💛'], 9);
    if (b.dataset.ms) toggleMission(st.id, b.dataset.ms);
    else {
      if (b.dataset.hw !== undefined) st.homeworkCheck = Object.assign({}, st.homeworkCheck, { [b.dataset.hw]: !(st.homeworkCheck || {})[b.dataset.hw] });
      else if (b.dataset.role) st.roleDailyCheck = Object.assign({}, st.roleDailyCheck, { [day]: !(st.roleDailyCheck || {})[day] });
      syncTodayMissionHistory(st); markAsUnsaved(st.id);
    }
    renderOnePassModalContent();
  };
  migrateCoupons(st);
  const cp = st.coupons, s = getStudentStats(st), left = couponsLeft(st);
  $id('onepass-coupon-summary').textContent = '(받은 쿠폰 ' + cp.summary.issued + '개 · 쓴 쿠폰 ' + cp.summary.used + '개)';
  let c = '';
  if (left > 0) c = '<div class="v2-pick"><b>🎉 목표 달성!</b><div class="v2-sub" style="margin:4px 0 0;">선생님께 말씀드리면 쿠폰을 받을 수 있어요.</div></div>';
  else c = '<div class="v2-gauge-plant">' + plantOf(s)[0] + '</div><div class="v2-sub">다음 쿠폰까지 <b>' + Math.max(0, s.target - s.gauge) + '점</b> 남았어요. (' + s.gauge + '/' + s.target + ')</div><span class="v2-meter" style="width:100%; display:block; height:12px; margin-bottom:10px;"><i style="width:' + Math.min(100, 100 * s.gauge / s.target) + '%"></i></span>';
  c += cp.list.length ? cp.list.map(k => '<div class="onepass-item" style="padding:10px 14px;"><div><b>' + esc(k.name) + '</b><div class="v2-sub" style="margin:0;">' + esc(k.date) + '에 받음</div></div><button class="btn-action" style="background-color:var(--accent-red); padding:8px 16px;" data-use="' + esc(k.id) + '">사용</button></div>').join('') : '<div class="v2-none">가지고 있는 쿠폰이 없어요.</div>';
  const box = $id('onepass-coupon-list'); box.innerHTML = c;
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.use) { const k = cp.list.find(x => String(x.id) === b.dataset.use); if (k) useCoupon(st, k); }
    renderOnePassModalContent();
  };
}
/** 게이지로 쿠폰 1장. 번호를 '몇 번째 보상인지'로 정해, 두 기기에서 같이 눌러도 한 장만 남음 */
function takeCoupon(st, name) {
  if (couponBusy === st.id || !name || !canSaveData() || couponsLeft(st) < 1) return;
  couponBusy = st.id; setTimeout(() => { couponBusy = 0; }, 800); // 연달아 두 번 눌리는 것 막기
  migrateCoupons(st);
  const no = (st.drawCountUsed || 0) + 1, used = st.coupons.list.concat(st.coupons.history || []).some(x => x.id === 700000000000 + no), id = used ? Date.now() : 700000000000 + no, today = getLocalTodayStr();
  st.drawCountUsed = no; st.coupons.summary.issued += 1;
  st.coupons.list.push({ id: id, name: name, date: today, self: true });
  (st.coupons.history = st.coupons.history || []).push({ id: id, at: Date.now(), name: name, date: today, action: '게이지 발급' });
  markAsUnsaved(st.id); flushSaves(); renderAll();
  if (currentOnePassStudentId === st.id) renderOnePassModalContent();
  burst(innerWidth / 2, innerHeight / 3, ['🎉', '🎊', '🎟️', '⭐', '🌸'], 34);
  showToast('🎟️ 「' + name + '」 쿠폰을 발급했습니다.');
}
function useCoupon(st, k) {
  if (!confirm('[' + st.name + '] 「' + k.name + '」 쿠폰을 지금 사용할까요?')) return;
  st.coupons.list = st.coupons.list.filter(x => x !== k); st.coupons.summary.used += 1;
  (st.coupons.history = st.coupons.history || []).push({ id: Date.now(), name: k.name, date: getLocalTodayStr(), action: '사용' });
  markAsUnsaved(st.id); renderAll();
}
function cancelCoupon(st, k) {
  if (!confirm('[' + st.name + '] 「' + k.name + '」 발급을 취소할까요?' + (k.self ? '\n게이지를 돌려주어 다시 발급할 수 있습니다.' : ''))) return;
  st.coupons.list = st.coupons.list.filter(x => x !== k); st.coupons.summary.issued = Math.max(0, st.coupons.summary.issued - 1);
  if (k.self) st.drawCountUsed = Math.max(0, (st.drawCountUsed || 0) - 1);
  (st.coupons.history = st.coupons.history || []).push({ id: Date.now(), name: k.name, date: getLocalTodayStr(), action: '발급 취소' });
  markAsUnsaved(st.id); renderAll();
}

/* ================= 9. 쿠폰·보상 화면 (선생님) ================= */
function renderCouponTab() {
  const opts = '<option value="">쿠폰 고르기…</option>' + (config.coupons || []).map((n, i) => '<option value="' + i + '">' + esc(n) + '</option>').join(''), grid = $id('coupon-student-grid'); grid.innerHTML = '';
  students.forEach(st => {
    migrateCoupons(st); const cp = st.coupons, s = getStudentStats(st), left = couponsLeft(st), el = document.createElement('div'); el.className = 'student-card' + (left ? ' card-ready' : ''); el.style.alignItems = 'stretch';
    const num = (f, v, t) => '<label class="v2-sub" style="margin:0; flex:1;">' + t + '<input class="v2-in" type="number" data-n="' + f + '" value="' + v + '" style="width:100%; padding:6px;"></label>';
    el.innerHTML = '<div class="student-name" style="font-size:1.3rem;">' + nameBlock(st) + '</div><div class="v2-sub" style="margin:0; text-align:center;">🎯 게이지 <b>' + s.gauge + '/' + s.target + '</b>' + (left ? ' · 줄 수 있는 쿠폰 <b>' + left + '장</b>' : '') + '<br>점수 합계 ' + s.net + ' · 받음 ' + cp.summary.issued + ' · 씀 ' + cp.summary.used + '</div>' +
      '<div class="v2-row"><select class="v2-in" style="flex:1; width:0;">' + opts + '</select></div><div class="v2-row"><button type="button" class="v2-chip" style="flex:1; padding:8px;" data-a="gauge"' + (left ? '' : ' disabled') + '>게이지로 발급</button><button type="button" class="v2-chip" style="flex:1; padding:8px;" data-a="gift">그냥 주기</button></div>' +
      cp.list.map(k => '<div style="background:#f7fbff; border-radius:10px; padding:8px;"><b>' + esc(k.name) + '</b> <span class="v2-sub">' + esc(k.date) + '</span><div class="v2-row" style="margin-top:4px;"><button type="button" class="v2-del" data-use="' + esc(k.id) + '">사용</button><button type="button" class="v2-del" data-cancel="' + esc(k.id) + '">발급 취소</button></div></div>').join('') +
      '<details class="v2-more"><summary>점수 고치기</summary><div class="v2-row">' + num('pt', st.accumulatedPoints || 0, '더하거나 뺄 점수') + num('dr', st.drawCountUsed || 0, '보상 받은 횟수') + '</div></details>';
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b || !canSaveData()) return;
      if (b.dataset.use || b.dataset.cancel) { const k = cp.list.find(x => String(x.id) === (b.dataset.use || b.dataset.cancel)); if (k) (b.dataset.use ? useCoupon : cancelCoupon)(st, k); return; }
      const name = (config.coupons || [])[el.querySelector('select').value]; if (!name) { alert('줄 쿠폰을 먼저 골라 주세요.'); return; }
      if (b.dataset.a === 'gauge') { takeCoupon(st, name); return; }
      const id = Date.now() + Math.random(); cp.summary.issued += 1; cp.list.push({ id: id, name: name, date: getLocalTodayStr() });
      (cp.history = cp.history || []).push({ id: Date.now(), name: name, date: getLocalTodayStr(), action: '발급' }); markAsUnsaved(st.id); renderAll();
    };
    el.onchange = e => { const f = e.target.dataset.n; if (f === 'pt') updateManualPoints(st.id, e.target.value); if (f === 'dr') updateDrawCount(st.id, e.target.value); };
    grid.appendChild(el);
  });
  renderGlobalCouponHistory();
}

/* ================= 10. 결석 읽기 ================= */
async function loadAbsences() {
  if (!window.DiaryLink || !DiaryLink.absences) return;
  try { const l = await DiaryLink.absences(); if (l) { absences = l.map(x => ({ name: bareName(x.name), from: x.from, to: x.to })); renderStatsTab(); } } catch (e) { console.warn('원다이어리 출결:', e); }
}

/* ================= 11. 학년도 마감 =================
   2026-12-26 v1을 닫음: 이제 이 앱이 유일한 칭찬밭. /praise/ 는 여기로 넘겨 주기만 함 (옛 코드는 git 기록 b6e0bcc) */
/* ---------- 학년도 마감 · 통합앱에서 새 명부 받기 ---------- */
async function closeSchoolYear() {
  if (typeof PraiseDB === 'undefined' || !PraiseDB.saveLink) { alert('이 화면에서는 마감할 수 없습니다.'); return; }
  if (!canSaveData()) return;
  const label = (prompt('마감할 학년도 이름을 확인해 주세요.\n\n마감하면\n① 지금 학년도 전체를 보관함에 저장하고 PC에도 파일로 받습니다.\n② 통합앱에서 새 명부를 보낼 때까지 기다립니다. (학생 기록은 새 명부가 올 때 비워집니다)\n③ 마감한 뒤 쌓인 기록은 보관에 들어가지 않습니다.', schoolYearLabel()) || '').trim();
  if (!label) return;
  if (hasUnsaved()) { const ok = await flushSaves(); if (!ok || hasUnsaved()) { alert('아직 저장되지 않은 변경이 있습니다. 저장이 끝난 뒤 다시 눌러 주세요.'); return; } }
  try {
    let exists = false; try { exists = (await PraiseDB.archiveList()).some(a => a.label === label); } catch (e) {}
    if (exists && !confirm('「' + label + '」 이름으로 이미 보관된 내용이 있습니다. 지금 내용으로 덮어쓸까요?')) return;
    showToast('⏳ 보관하는 중… 창을 닫지 마세요.');
    const r = await PraiseDB.archiveSave(label);
    downloadJsonFile(await PraiseDB.exportAll(), r.label + '_마감백업');
    await PraiseDB.saveLink({ state: 'waiting', closedLabel: r.label, closedAt: Date.now() });
    alert('✅ 「' + r.label + '」을 마감했습니다. (학생 ' + r.students + '명 보관 · PC에 백업 파일 저장)\n\n이제 통합앱에서 새 학년도 명부를 [보내기] 하면, 칭찬밭을 열 때 학생 기록이 비워지고 새 명부가 들어옵니다.');
    showRosterBanner({ state: 'waiting', closedLabel: r.label });
  } catch (e) { alert('⚠️ 마감하지 못했습니다: ' + e.message); }
}
function showRosterBanner(link) {
  let b = document.getElementById('roster-link-banner');
  if (!link || link.state !== 'waiting') { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'roster-link-banner'; b.style.cssText = 'position:sticky; top:0; z-index:900; background:#5b4bb7; color:#fff; padding:8px 14px; font-weight:800; text-align:center; font-size:14px;'; document.body.insertBefore(b, document.body.firstChild); }
  b.textContent = '🔒 「' + (link.closedLabel || '') + '」 마감됨 · 통합앱에서 새 명부를 기다리는 중입니다. (마감 뒤 기록은 보관되지 않으며, 새 명부가 오면 비워집니다)';
}
async function checkRosterLink() {
  if (typeof PraiseDB === 'undefined' || !PraiseDB.readLink) return;
  let link = null; try { link = await PraiseDB.readLink(); } catch (e) { return; }
  if (link && link.state === 'incoming' && Array.isArray(link.students) && link.students.length) return applyIncomingRoster(link);
  showRosterBanner(link);
}
async function applyIncomingRoster(link) {
  if (!canSaveData()) return;
  if (hasUnsaved()) { const ok = await flushSaves(); if (!ok || hasUnsaved()) { alert('저장되지 않은 변경이 있어 새 명부를 넣지 못했습니다. 잠시 뒤 새로고침해 주세요.'); return; } }
  try {
    const file = await PraiseDB.exportAll(), t = Date.now();
    file.students = link.students.filter(s => s && String(s.name || '').trim()).sort((a, b) => (Number(a.no) || 0) - (Number(b.no) || 0)).map((s, i) => ({ id: t + i, name: String(s.name).trim(), gender: s.gender || '', grade: String(s.grade || ''), cls: String(s.cls || ''), num: String(s.no || ''), speechCount: 0, roleDailyCheck: {}, morningDailyCheck: {}, angelCount: 0, coupons: {}, assignedRole1: '', assignedRole2: '', initialBoardLevel: 0, zeroWasteDailyCheck: {}, angelReasons: [], drawCountUsed: 0, homeworkCheck: {}, auto1DailyCheck: {}, auto2DailyCheck: {}, redCardCount: 0, redCardReasons: [], accumulatedPoints: 0, missionHistory: [], totalPraise: 0, totalRed: 0, rewardGauge: 0 }));
    file.log = [];
    const c = file.config || {}; c.seatLayout = { cols: (c.seatLayout && c.seatLayout.cols) || 6, rows: (c.seatLayout && c.seatLayout.rows) || 5, map: {} }; c.seatHistory = []; c.checklists = []; delete c.summit; if (c.activeMenus) c.activeMenus.guideEvents = '';
    await PraiseDB.importAll(file);
    await PraiseDB.saveLink({ state: 'open', closedLabel: link.closedLabel || '', closedAt: link.closedAt || 0, sentAt: link.sentAt || 0, appliedAt: Date.now(), year: link.year || '' });
    alert('✅ 통합앱에서 보낸 새 명부(' + file.students.length + '명)로 새 학년도를 시작했습니다.\n이제부터 통합앱에서 명부를 고치면 칭찬밭에도 바로 반영됩니다.');
    reloadApp();
  } catch (e) { alert('⚠️ 새 명부를 넣지 못했습니다: ' + e.message + '\n새로고침하면 다시 시도합니다.'); }
}

$id('mission-manager').addEventListener('click', missionManagerClick); $id('self-switches').addEventListener('click', missionManagerClick); $id('mission-manager').addEventListener('change', missionManagerChange);
$id('st-nav').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { SV.view = b.dataset.v; renderStatsTab(); } });
$id('st-body').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.who) openSheet(students.find(s => String(s.id) === b.dataset.who).id, false);
  else if (b.dataset.p) { SV.period = b.dataset.p; renderStatsTab(); }
  else if (b.dataset.s) { if (SV.sort === b.dataset.s) SV.desc = !SV.desc; else { SV.sort = b.dataset.s; SV.desc = b.dataset.s !== 'no'; } renderStatsTab(); }
});
$id('st-body').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (b) { SV.day = b.dataset.day; renderStatsTab(); } });
$id('st-body').addEventListener('change', e => { if (e.target.id !== 'day-pick') return; const v = e.target.value; if (!v) SV.day = ''; else if (v >= '2020') SV.day = v > getLocalTodayStr() ? getLocalTodayStr() : v; else return; renderStatsTab(); });
$id('st-body').addEventListener('input', e => { const f = e.target.dataset.f; if (f) { SV[f] = e.target.value; renderFind(); } });
$id('sheet-card').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) closeSheet(); else if (b.dataset.plant) cheerPlant(b); else if (b.dataset.p) { sheet.period = b.dataset.p; renderSheet(); } });
