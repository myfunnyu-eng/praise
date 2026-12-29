/* ⛰️ 우리 반 정상회담: 반 전체가 모은 칭찬만큼 다 같이 오름을 오르는 화면
 * config.summit = { id, name, goal, reward, start, base, rests:[{id,at,text}], bonus:[{id,date,n,reason}], history:[...], faces:{학생id:{x,y,r,sig}} }
 * 걸음 = 시작일부터의 발표 + 천사 칭찬 + 셀프체크 기록 + 선생님이 보탠 걸음. 레드카드는 세지 않음.
 * 얼굴은 사진을 새로 저장하지 않고 '사진의 어디가 얼굴인지'만 저장함 (x, y, r 은 0~1 비율) */
'use strict';
window.Summit = (function () {
  const W = 1600, H = 900, SKIN = '#f6d2b4';
  const NAMES = ['용눈이오름', '다랑쉬오름', '새별오름', '어승생악', '한라산 백록담'];
  const REASONS = ['줄을 잘 섰어요', '서로 도왔어요', '급식을 깨끗이 먹었어요', '교실을 함께 치웠어요', '전담 선생님께 칭찬받았어요'];
  const CHEER = ['영차!', '으쌰!', '같이 가자!', '힘내!', '거의 다 왔어!', '바람 시원하다', '귤 먹을래?', '우리 반 최고!', '한 걸음 더!', '경치 좋다!'];
  const AGENDA = ['안건은 간식입니다', '찬성합니다!', '저도 찬성!', '정상 도착!', '만세!', '의장님, 귤 주세요', '우리가 해냈어!', '다음 산도 갑시다'];
  const HOOD = [['#f08c2e', '#d8741b', '#4f9a55'], ['#f6a83c', '#df8c1f', '#5a9f4d'], ['#e5672f', '#c9511f', '#3f8a52'], ['#8cb34f', '#719838', '#3c7a3a'], ['#f3bd35', '#d99f18', '#5a9f4d']];
  const BAG = ['#2a7596', '#c5435a', '#75689f', '#3c7a57', '#a9653a'];
  const el = id => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), newId = () => Date.now() + Math.random();
  const local = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
  const nameOf = st => bareName(st.name) || String(st.name || '');

  /* ---------- 1. 걸음 세기 ---------- */
  function data() { return config.summit && typeof config.summit === 'object' ? config.summit : null; }
  function kidSteps(st, from, to) { return speechSum(st, from, to) + inRange(st.missionHistory, from, to).filter(h => h.category !== '발표 칭찬').length + inRange(st.angelReasons, from, to).length; }
  function autoSteps(from) { const t = getLocalTodayStr(); return students.reduce((n, st) => n + kidSteps(st, from, t), 0); }
  function bonusSum(s) { return (s.bonus || []).reduce((n, b) => n + (Number(b.n) || 0), 0); }
  function steps(s) { return Math.max(0, autoSteps(s.start) - (Number(s.base) || 0)) + bonusSum(s); }
  function fresh(name, goal) { return { id: newId(), name: name, goal: goal, reward: '', start: getLocalTodayStr(), base: 0, rests: [], bonus: [], history: [], faces: {} }; }
  function save() { markAsUnsaved(-999); }
  /** 최근 수업일(최대 10일)에 하루 평균 몇 걸음이었는지 */
  function dailyPace() {
    const by = {}, today = getLocalTodayStr(), add = (d, n) => { if (d && d < today) by[d] = (by[d] || 0) + n; };
    students.forEach(st => { const sp = speechByDay(st); Object.keys(sp).forEach(d => add(d, sp[d])); (st.missionHistory || []).forEach(h => { if (h.category !== '발표 칭찬') add(h.date, 1); }); (st.angelReasons || []).forEach(a => add(a.date, 1)); });
    const days = Object.keys(by).filter(d => by[d] > 0).sort().slice(-10); return days.length ? Math.round(days.reduce((n, d) => n + by[d], 0) / days.length) : 0;
  }

  /* ---------- 2. 풍경 ---------- */
  const TRAIL = 'M90 842C420 850 1000 846 1290 806C1400 788 1396 692 1280 684C1000 672 700 716 440 690C324 676 334 570 460 560C700 542 900 578 1110 552C1210 538 1200 446 1100 438C960 428 800 452 690 430C612 412 640 336 740 326L800 322';
  const HILL = 'M40 900C250 800 320 640 430 500C500 400 536 312 620 298C700 286 740 324 800 324C860 324 900 286 980 298C1090 314 1190 420 1270 520C1360 640 1450 800 1600 880V900Z';
  let pts = [], total = 0;
  function measure() {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', TRAIL); total = p.getTotalLength();
    pts = []; for (let i = 0; i <= 500; i++) { const a = p.getPointAtLength(total * i / 500); pts.push([a.x, a.y]); }
  }
  function at(d) { const k = clamp(d / total, 0, 1) * 500, i = Math.min(499, Math.floor(k)), f = k - i, a = pts[i], b = pts[i + 1]; return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, dx: b[0] - a[0] }; }
  function seeded(n) { return () => (n = (n * 16807) % 2147483647) / 2147483647; }
  function season() { const m = Number(getLocalTodayStr().slice(5, 7)); return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter'; }
  function hourSky() { const h = new Date().getHours(); return h < 6 || h >= 19 ? 'night' : h < 9 ? 'dawn' : h < 15 ? 'day' : 'late'; }
  const SKY = { dawn: ['#f7d9bf', '#fbeedd', '#dcebea'], day: ['#9fd3ea', '#cfe8f1', '#eef6f3'], late: ['#9ccbe2', '#fbe6c4', '#ffd9a0'], night: ['#1f3350', '#36536f', '#5f7f92'] };
  const LAND = { spring: ['#86bb6d', '#74a95f', '#9ccb7c', '#a9cbbb', '#8fc06b'], summer: ['#5fa568', '#4f945a', '#79b97a', '#9cc4b6', '#69ad5f'], autumn: ['#c0ad62', '#ac9650', '#d3c27c', '#b7c3a6', '#b9ab58'], winter: ['#a9c0a4', '#95af94', '#e9f1ee', '#b9cfd0', '#dfe9e2'] };

  const pine = (x, y, s, snow) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-3 0h6v-16h-6Z" fill="#7a5a3a"/><path d="M0-78-19-46h9L-25-14h50L10-46h9Z" fill="#3f7d58"/><path d="M0-78V-14h25L10-46h9Z" fill="#356c4b"/>' + (snow ? '<path d="M0-78-12-58c5 4 8-1 12 1 5-2 8 2 12-1ZM-14-38c6 5 9-1 14 2 5-3 9 2 14-2l-4-8h-20Z" fill="#f7fbfa"/>' : '') + '</g>';
  const rape = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M0 0V-20M0-8l-6-7M0-6l6-8" stroke="#5c9650" stroke-width="2" fill="none"/><g fill="#f3c21f"><circle cx="0" cy="-23" r="4.500"/><circle cx="-7" cy="-17" r="3.800"/><circle cx="7" cy="-16" r="3.800"/></g><circle cx="0" cy="-23" r="1.500" fill="#d9871b"/></g>';
  const hydrangea = (x, y, s, c) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M0 0c-14 0-19-9-13-16 5 2 9 6 13 12 4-6 8-10 13-12 6 7 1 16-13 16Z" fill="#3f8551"/><circle cy="-19" r="12" fill="' + c + '"/><g fill="#fff" opacity=".55"><circle cx="-5" cy="-23" r="2"/><circle cx="3" cy="-25" r="2"/><circle cx="6" cy="-17" r="2"/><circle cx="-2" cy="-15" r="2"/></g></g>';
  const silver = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="none" stroke-linecap="round"><path d="M0 0C0-14 3-24 8-32M-4 0C-5-12-4-20 0-28M4 0C6-10 11-16 17-20" stroke="#a48b4c" stroke-width="1.800"/><path d="M8-32c3-6 7-9 12-10M0-28c1-6 4-10 9-12M17-20c4-3 8-4 12-3" stroke="#fbf3e2" stroke-width="5.500"/></g>';
  const camellia = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-3 0h6v-10h-6Z" fill="#7a5a3a"/><circle cy="-26" r="20" fill="#3b7350"/><circle cx="-13" cy="-15" r="11" fill="#33664a"/><circle cx="13" cy="-15" r="11" fill="#33664a"/><g fill="#c5435a"><circle cx="-7" cy="-31" r="5"/><circle cx="8" cy="-24" r="5"/><circle cx="-13" cy="-15" r="4.500"/><circle cx="14" cy="-12" r="4"/><circle cx="2" cy="-40" r="4"/></g><g fill="#f3c21f"><circle cx="-7" cy="-31" r="1.700"/><circle cx="8" cy="-24" r="1.700"/><circle cx="-13" cy="-15" r="1.500"/><circle cx="14" cy="-12" r="1.400"/><circle cx="2" cy="-40" r="1.400"/></g></g>';
  const cloud = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-70 18a17 17 0 0 1 4-33 30 30 0 0 1 55-13 23 23 0 0 1 38 10 18 18 0 0 1 33 6 15 15 0 0 1 2 30Z" fill="#fff"/><path d="M-70 18a17 17 0 0 1-12-9c20 5 130 6 156-1a15 15 0 0 1-12 10Z" fill="#dfeaf0"/></g>';
  const hut = on => '<path d="M-30 0v-26h60V0Z" fill="#e8d3ab"/><path d="M-8 0v-19H8V0Z" fill="#7a5a3a"/><path d="M-42-22C-36-46-16-54 0-54s36 8 42 32c-22 7-62 7-84 0Z" fill="' + (on ? '#e2b54d' : '#c9b48a') + '"/><path d="M-33-31C-12-25 12-25 33-31M-23-42c14 4 32 4 46 0M-14-52-19-20M14-52l5 32" stroke="#a88a4e" stroke-width="2" fill="none"/>';
  const deer = '<g class="sm-deer"><g><path d="M-17-24-19 0M-10-22v22M12-22v22M18-24l2 24" stroke="#8d5f36" stroke-width="4.500" stroke-linecap="round"/><ellipse cy="-28" rx="24" ry="12" fill="#b57d49"/><path d="M-24-31c-6-2-8-7-5-10 5 1 8 4 8 8Z" fill="#fff7ea"/><path d="M14-34 24-58l12 4-10 26Z" fill="#b57d49"/><path d="M22-60c4-7 15-7 21 1 2 4-2 7-6 7-7 2-15-1-15-8Z" fill="#b57d49"/><path d="M25-62c-6-3-9-8-7-11 5 1 9 5 10 9M31-64c0-6 3-10 6-10 1 4 0 8-3 11" fill="#a06b3b"/><circle cx="33" cy="-59" r="1.900" fill="#2b211c"/><circle cx="43" cy="-57" r="2" fill="#2b211c"/><g fill="#f3dcbd"><circle cx="-9" cy="-32" r="1.900"/><circle cx="0" cy="-34" r="1.900"/><circle cx="8" cy="-31" r="1.900"/></g></g></g>';

  function backdrop(s, lead) {
    const sky = hourSky(), k = SKY[sky], sea = season(), L = LAND[sea], R = seeded(77), snow = sea === 'winter'; let o = '';
    o += '<defs><linearGradient id="smSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + k[0] + '"/><stop offset=".6" stop-color="' + k[1] + '"/><stop offset="1" stop-color="' + k[2] + '"/></linearGradient><clipPath id="smFace"><circle r="20"/></clipPath><clipPath id="smBal"><circle r="38"/></clipPath><clipPath id="smHill"><path d="' + HILL + '"/></clipPath></defs>';
    o += '<rect x="-1200" y="-1800" width="4000" height="1810" fill="' + k[0] + '"/><rect x="-1200" y="0" width="4000" height="900" fill="url(#smSky)"/>';
    if (sky === 'night') { for (let i = 0; i < 70; i++) o += '<circle class="sm-star" cx="' + (R() * W).toFixed(0) + '" cy="' + (R() * 400).toFixed(0) + '" r="' + (1 + R() * 1.8).toFixed(1) + '" fill="#fff8df"/>'; o += '<path d="M1395 84a48 48 0 1 0 34 84 40 40 0 1 1-34-84Z" fill="#ffeeb0"/>'; }
    else o += '<g id="sm-sun" transform="translate(' + (sky === 'dawn' ? '210 300' : sky === 'late' ? '1400 260' : '1390 120') + ')"><circle r="78" fill="#fff" opacity=".28"/><circle r="50" fill="' + (sky === 'late' ? '#ffb45c' : '#ffd45e') + '"/></g>';
    o += '<path d="M-800 560h3200v340h-3200Z" fill="' + (sky === 'night' ? '#3d6478' : sky === 'late' ? '#8fb3b9' : '#8ec5d3') + '"/>';
    for (let i = 0; i < 34; i++) { const x = R() * W, y = 572 + R() * 90; o += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + 'h' + (14 + R() * 40).toFixed(0) + '" stroke="#fff" stroke-width="2.500" stroke-linecap="round" opacity=".4"/>'; }
    o += '<path d="M1330 566c26-24 60-30 84-26 30-14 78 4 96 26Z" fill="#7fa9a8"/><path d="M-900 660C-600 600-300 650-100 640C60 610 120 500 230 484c40-5 60 16 100 14 90-6 160 90 330 140V900H-900Z" fill="' + L[3] + '"/><path d="M1000 660c90-14 130-96 220-116 40-8 60 12 96 6 110-10 160 80 400 100C1800 650 2100 600 2400 650V900H1000Z" fill="' + L[3] + '"/>';
    o += '<g id="sm-clouds"></g>';
    o += '<path d="' + HILL + '" fill="' + L[0] + '"/><g clip-path="url(#smHill)"><path d="M1010 290c-30 60 40 150 10 250s90 220 60 370h560V480L1180 330Z" fill="' + L[1] + '" opacity=".75"/><path d="M620 298C700 286 740 324 800 324s100-38 180-26c-40 30-90 52-180 52s-150-20-180-52Z" fill="' + L[1] + '"/>';
    if (snow) o += '<path d="M480 440C560 300 600 270 800 330c200-60 260-30 330 90-50 20-70-20-110 6s-70-26-120 2-90-22-140 4-80-24-130 4-90-20-150 4Z" fill="#f6fafa" opacity=".92"/>';
    for (let i = 0; i < 230; i++) { const x = 60 + R() * 1480, y = 340 + R() * 550, q = 5 + R() * 6; o += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + 'q-1-' + q.toFixed(0) + '-4-' + (q * 1.3).toFixed(0) + 'm4 ' + (q * 1.3).toFixed(0) + 'q1-' + q.toFixed(0) + ' 4-' + (q * 1.2).toFixed(0) + '" fill="none" stroke="' + (i % 3 ? L[1] : L[2]) + '" stroke-width="2.200" stroke-linecap="round"/>'; }
    o += '</g><path d="M-800 812C200 770 500 806 900 800s500-20 1500 6V1000H-800Z" fill="' + L[4] + '"/>';
    o += '<path d="' + TRAIL + '" fill="none" stroke="#b99a63" stroke-width="58" stroke-linecap="round" opacity=".45"/><path d="' + TRAIL + '" fill="none" stroke="#efdfb8" stroke-width="50" stroke-linecap="round"/><path id="sm-done" d="' + TRAIL + '" fill="none" stroke="#ffd97a" stroke-width="50" stroke-linecap="round"/><path d="' + TRAIL + '" fill="none" stroke="#cdb482" stroke-width="3" stroke-dasharray="3 26" stroke-linecap="round" opacity=".8"/>';
    const free = (x, y, m) => pts.every(p => Math.abs(p[0] - x) > m || Math.abs(p[1] - y + 10) > m), spots = [];
    for (let i = 0; i < 900 && spots.length < 84; i++) { const x = 30 + R() * 1540, y = 470 + R() * 420, half = 370 + (y - 470) * 1.05; if (y < 800 && Math.abs(x - 850) > half) continue; if (free(x, y, 50)) spots.push([x, y, R()]); }
    o += spots.sort((a, b) => a[1] - b[1]).map((p, i) => { const s2 = (.7 + (p[1] - 470) / 700), x = p[0].toFixed(0), y = p[1].toFixed(0), z = s2.toFixed(2); if (i % 7 === 0 && p[1] < 780) return pine(x, y, z, snow); return sea === 'spring' ? rape(x, y, z) : sea === 'summer' ? hydrangea(x, y, z, pick(['#7f9be0', '#a58fdc', '#e79fc3'])) : sea === 'autumn' ? silver(x, y, z) : i % 2 ? camellia(x, y, z) : '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (22 * s2).toFixed(0) + '" ry="' + (7 * s2).toFixed(0) + '" fill="#fff" opacity=".85"/>'; }).join('');
    // 쉼터와 정상 깃발
    (s.rests || []).forEach(r => { const p = at(lead(r.at)), on = steps(s) >= r.at, z = .72 + (p.y - 320) / 1500; o += '<g transform="translate(' + p.x.toFixed(0) + ' ' + (p.y - 26).toFixed(0) + ') scale(' + z.toFixed(2) + ')">' + hut(on) + '<path d="M0-54v-34" stroke="#7a5a3a" stroke-width="3.500"/><path d="M0-88h34l-8 9 8 9H0Z" fill="' + (on ? '#3c7a57' : '#b7c3bd') + '"/><text class="sm-tag" y="-98" text-anchor="middle">' + esc((on ? '✓ ' : '') + (r.text || r.at + '걸음')) + '</text></g>'; });
    o += '<path d="M800 326V196" stroke="#6e4f31" stroke-width="7" stroke-linecap="round"/><path id="sm-flag" fill="#d9672b"/><circle cx="800" cy="194" r="7" fill="#f3c21f"/><text id="sm-flagname" class="sm-tag big" x="800" y="176" text-anchor="middle">' + esc(s.name) + '</text>';
    o += '<g id="sm-table" style="display:none"><ellipse cx="800" cy="398" rx="150" ry="34" fill="#6d6a66"/><ellipse cx="800" cy="386" rx="150" ry="34" fill="#a8a59f"/><ellipse cx="800" cy="384" rx="128" ry="26" fill="#bdbab4"/><g fill="#f08c2e"><circle cx="770" cy="380" r="9"/><circle cx="788" cy="384" r="9"/><circle cx="779" cy="370" r="9"/></g><path d="M812 372h42v14h-42Z" fill="#fffdf6" stroke="#cdbf9b" stroke-width="1.500"/><path d="M818 377h28M818 381h20" stroke="#8aa09a" stroke-width="1.500"/></g>';
    return o + '<g id="sm-deerbox">' + deer + '</g><g id="sm-actors"></g><g id="sm-fly"></g><g id="sm-air"></g><g id="sm-talk"></g>';
  }

  /* ---------- 3. 캐릭터 ---------- */
  const sigOf = st => { const p = String(st.photo || ''); return p ? p.length + ':' + p.slice(-10) : ''; };
  function faceOf(st) { const f = ((data() || {}).faces || {})[st.id]; return st.photo && f && f.r && f.sig === sigOf(st) ? f : null; }
  function kidNo(st) { return Math.abs(Number(String(st.id).replace(/\D/g, '').slice(-6)) || 0); }
  function faceImg(st, f, R) { const q = R / f.r; return '<image href="' + esc(st.photo) + '" x="' + (-f.x * q).toFixed(1) + '" y="' + (-f.y * q).toFixed(1) + '" width="' + q.toFixed(1) + '" height="' + q.toFixed(1) + '" preserveAspectRatio="none"/>'; }
  function hoodSvg(st, f) {
    const n = kidNo(st), c = HOOD[n % HOOD.length], b = BAG[n % BAG.length], knob = n % 3 === 1;
    return '<ellipse class="sh" cy="1" rx="23" ry="6" fill="#23403a" opacity=".2"/><g class="b"><g class="turn"><rect x="-24" y="-39" width="17" height="25" rx="7" fill="' + b + '"/><path d="M-24-28h12" stroke="#fff" stroke-width="2" opacity=".5"/><rect class="l1" x="-11" y="-15" width="9" height="16" rx="4.500" fill="#3f4f4a"/><rect class="l2" x="3" y="-15" width="9" height="16" rx="4.500" fill="#4b5d57"/><path d="M-16-14C-17-34-10-42 0-42s17 8 16 28c-10 4-22 4-32 0Z" fill="' + c[0] + '"/><path d="M5-41c8 3 12 11 11 27-4 2-8 3-12 3 5-8 5-20 1-30Z" fill="' + c[1] + '"/><path d="M12-24v-22" stroke="none"/><g class="arm"><path d="M11-32 21-22" stroke="' + c[1] + '" stroke-width="8" stroke-linecap="round"/><circle cx="22" cy="-21" r="4.500" fill="' + SKIN + '"/></g></g>' +
      '<g class="hd" transform="translate(0 -60)">' + (knob ? '<ellipse cy="-25" rx="10" ry="9" fill="' + c[0] + '"/>' : '') + '<circle r="28" fill="' + c[0] + '"/><path d="M8-27a28 28 0 0 1-2 54.500C18 16 20-12 8-27Z" fill="' + c[1] + '"/><g fill="' + c[1] + '" opacity=".6"><circle cx="-19" cy="-13" r="1.300"/><circle cx="-23" cy="-2" r="1.300"/><circle cx="-13" cy="-21" r="1.300"/><circle cx="-20" cy="11" r="1.300"/></g><path d="M0-' + (knob ? 32 : 26) + 'c1-9 9-14 18-11-1 9-9 13-18 11ZM0-' + (knob ? 32 : 26) + 'c-2-6-8-9-14-7 1 6 7 9 14 7Z" fill="' + c[2] + '"/><circle r="22" fill="#fff4e2"/><g clip-path="url(#smFace)"><circle r="20" fill="' + SKIN + '"/>' + faceImg(st, f, 20) + '</g></g></g>';
  }
  function animalSvg(st) {
    const n = kidNo(st), c = HOOD[n % HOOD.length], b = BAG[n % BAG.length], num = Math.abs(Number(String(st.id || 0).replace(/\D/g, '').slice(-6)) || 0);
    return '<ellipse class="sh" cy="1" rx="23" ry="6" fill="#23403a" opacity=".2"/><g class="b"><g class="turn"><rect x="-24" y="-39" width="17" height="25" rx="7" fill="' + b + '"/><rect class="l1" x="-11" y="-15" width="9" height="16" rx="4.500" fill="#3f4f4a"/><rect class="l2" x="3" y="-15" width="9" height="16" rx="4.500" fill="#4b5d57"/><path d="M-16-14C-17-34-10-42 0-42s17 8 16 28c-10 4-22 4-32 0Z" fill="' + c[0] + '"/><path d="M5-41c8 3 12 11 11 27-4 2-8 3-12 3 5-8 5-20 1-30Z" fill="' + c[1] + '"/><g class="arm"><path d="M11-32 21-22" stroke="' + c[1] + '" stroke-width="8" stroke-linecap="round"/><circle cx="22" cy="-21" r="4.500" fill="' + SKIN + '"/></g></g><g class="hd" transform="translate(0 -60)"><text font-size="46" text-anchor="middle" y="16">' + AV_EMOJI[num % AV_EMOJI.length] + '</text></g></g>';
  }
  function balloonSvg(st) {
    const c = BAG[kidNo(st) % BAG.length];
    return '<g class="b"><path d="M-24-56-11-22M24-56 11-22M-8-50-5-22M8-50 5-22" stroke="#7a5a3a" stroke-width="2"/><rect x="-14" y="-23" width="28" height="20" rx="5" fill="#b98552"/><path d="M-14-16h28M-14-10h28" stroke="#946538" stroke-width="2"/><circle cy="-94" r="48" fill="' + c + '"/><path d="M-22-53C-14-46 14-46 22-53L14-42h-28Z" fill="#f3c21f"/><g fill="#fff" opacity=".28"><path d="M-12-141a48 48 0 0 1 24 0C4-120 4-70 12-49a48 48 0 0 1-24 0C-4-70-4-120-12-141Z"/></g><circle cy="-94" r="41" fill="#fffaf0"/><g transform="translate(0 -94)"><g clip-path="url(#smBal)"><image href="' + esc(st.photo) + '" x="-38" y="-38" width="76" height="76" preserveAspectRatio="xMidYMid slice"/></g></g></g>';
  }

  /* ---------- 4. 움직임 ---------- */
  let actors = [], leadNow = 0, leadGoal = 0, tail = 1230, lastT = 0, raf = 0, air = [], flies = [], clouds = [], camera = null, focus = 0, near = null, sceneKey = '', party = false, moveOn = true, seenKids = null, deerX = -200, deerT = 0, clock = 0, after = null, playing = [];
  const active = () => { const t = el('tab-summit'); return !!t && t.classList.contains('active'); };
  function shuffleToday(list) { // 순서는 날마다 새로 섞음 (잘한 순서가 아님)
    const k = Number(getLocalTodayStr().replace(/\D/g, '')), h = st => { let v = (kidNo(st) + 7) * 2654435761 ^ k * 40503; v = Math.imul(v ^ v >>> 15, 2246822519); v = Math.imul(v ^ v >>> 13, 3266489917); return (v ^ v >>> 16) >>> 0; };
    return list.slice().sort((a, b) => h(a) - h(b));
  }
  const leadAt = (s, n) => tail + clamp(n / Math.max(1, s.goal), 0, 1) * (total - tail);

  function build(s) {
    if (!total) measure();
    const list = shuffleToday(students), walkers = list.filter(st => !st.photo || faceOf(st)), balloons = list.filter(st => st.photo && !faceOf(st));
    const gap = Math.min(52, 1200 / Math.max(1, walkers.length)); tail = Math.max(260, gap * walkers.length + 30);
    const svg = el('sm-svg'), was = {}; actors.forEach(a => { was[a.id] = a; });
    svg.innerHTML = backdrop(s, n => leadAt(s, n));
    actors = walkers.map((st, i) => ({ id: st.id, st: st, kind: st.photo ? 'hood' : 'animal', back: i * gap, lane: i % 2 ? -13 : 15, o: 0, to: 0, i: i }))
      .concat(balloons.map((st, i) => { const left = i % 2 === 0, k = i >> 1, row = k % 5, col = Math.floor(k / 5); return { id: st.id, st: st, kind: 'balloon', col: col, left: left, bx: left ? 70 + col * 112 + (row % 2) * 48 : 1530 - col * 112 - (row % 2) * 48, by: row * 122 - 285, i: walkers.length + i }; }));
    const N = Math.max(1, walkers.length), ring = []; let arc = 0;
    for (let i = 0; i <= 720; i++) { const g = i / 720 * 6.2832 - 1.5708, x = 800 + Math.cos(g) * 266, y = 410 + Math.sin(g) * 82; if (i) arc += Math.hypot(x - ring[i - 1][0], y - ring[i - 1][1]); ring.push([x, y, arc]); } // 정상에서는 같은 간격으로 빙 둘러섬
    actors.forEach((a, i) => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      g.setAttribute('class', 'sm-kid'); g.dataset.sid = a.id; g.innerHTML = a.kind === 'hood' ? hoodSvg(a.st, faceOf(a.st)) : a.kind === 'animal' ? animalSvg(a.st) : balloonSvg(a.st);
      t.setAttribute('class', 'sm-name'); t.setAttribute('text-anchor', 'middle'); t.textContent = nameOf(a.st);
      a.el = g; a.tx = t; a.b = g.querySelector('.b'); a.turn = g.querySelector('.turn'); a.l1 = g.querySelector('.l1'); a.l2 = g.querySelector('.l2'); a.arm = g.querySelector('.arm'); a.hd = g.querySelector('.hd');
      a.ph = Math.random() * 6; a.next = clock + rnd(.5, 5); a.hop = 0; a.wave = 0; const spot = ring.find(q => q[2] >= arc * ((i + .5) % N) / N) || ring[0]; a.rx = spot[0]; a.ry = spot[1];
      const p = was[a.id]; if (p && p.x !== undefined && (p.kind === 'balloon') === (a.kind === 'balloon')) { a.x = p.x; a.y = p.y; a.o = p.o || 0; }
      t.setAttribute('y', a.kind === 'balloon' ? 22 : 18); if (a.kind === 'balloon') t.style.fontSize = '23px'; g.appendChild(t); el('sm-actors').appendChild(g);
    });
    el('sm-clouds').innerHTML = [[120, 120, 1], [560, 80, .7], [1010, 150, .9], [1460, 230, .75], [330, 270, .6]].map(c => cloud(0, 0, c[2])).join('');
    clouds = [...el('sm-clouds').children].map((e, i) => ({ el: e, x: [120, 560, 1010, 1460, 330][i], y: [120, 80, 150, 230, 270][i], s: [1, .7, .9, .75, .6][i], v: 5 + i * 2.300 }));
    const kind = { spring: ['#f6b7c8', '#fbd9e2'], summer: ['#ffe58a', '#fff6c9'], autumn: ['#d9672b', '#e8a53a'], winter: ['#ffffff', '#f2f8fb'] }[season()], winter = season() === 'winter';
    el('sm-air').innerHTML = Array.from({ length: winter ? 70 : 26 }, (_, i) => winter ? '<circle r="' + rnd(2, 5).toFixed(1) + '" fill="' + kind[i % 2] + '" opacity=".9"/>' : '<path d="M0-6c5 1 6 8 0 12-6-4-5-11 0-12Z" fill="' + kind[i % 2] + '"/>').join('');
    air = [...el('sm-air').children].map(e => ({ el: e, x: rnd(0, W), y: rnd(0, H), v: winter ? rnd(26, 60) : rnd(16, 38), w: rnd(0, 6), r: rnd(0, 360) }));
    el('sm-fly').innerHTML = winter ? '' : ['#f3c21f', '#c5435a', '#2a7596', '#fff'].map(c => '<g><g class="wg"><ellipse cx="-6" cy="-3" rx="6" ry="8" fill="' + c + '"/><ellipse cx="6" cy="-3" rx="6" ry="8" fill="' + c + '"/><ellipse cx="-4" cy="6" rx="4" ry="5" fill="' + c + '" opacity=".8"/><ellipse cx="4" cy="6" rx="4" ry="5" fill="' + c + '" opacity=".8"/></g><path d="M0-8V9" stroke="#3a2a22" stroke-width="2.500" stroke-linecap="round"/></g>').join('');
    flies = [...el('sm-fly').children].map((e, i) => ({ el: e, wg: e.querySelector('.wg'), a: rnd(0, 6), cx: 260 + i * 350, cy: 640 - (i % 2) * 170 }));
    deerX = -120; deerT = clock + 6;
  }

  function say(a, text) {
    const box = el('sm-talk'); if (!box || !a || a.x === undefined) return; [...box.children].forEach(c => { if (c.dataset.sid === String(a.id)) c.remove(); });
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), w = Math.max(54, [...text].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 18 : 9), 26)); g.dataset.sid = a.id;
    g.innerHTML = '<path d="M-7-2 0 9 7-2Z" fill="#fffdf6"/><rect x="' + -w / 2 + '" y="-34" width="' + w + '" height="34" rx="12" fill="#fffdf6" stroke="#23403a" stroke-opacity=".18"/><text class="sm-say" y="-11" text-anchor="middle">' + esc(text) + '</text>';
    box.appendChild(g); playing.push({ g: g, a: a, end: clock + 2.600 });
  }

  function pose(a, dt, s) {
    const T = clock + a.ph;
    if (a.kind === 'balloon') {
      const k = clamp((leadNow - tail) / Math.max(1, total - tail), 0, 1); let tx = a.bx, ty = 640 - k * 230 + a.by; if (party) { tx = 800 + (a.left ? -1 : 1) * (400 + a.col * 96 + (Math.round((a.by + 285) / 122) & 1) * 40); ty = 330 + a.by * .85; }
      if (a.x === undefined) { a.x = tx; a.y = ty; } a.x += (tx - a.x) * Math.min(1, dt * .8); a.y += (ty - a.y) * Math.min(1, dt * .8);
      a.hop = Math.max(0, a.hop - dt); const up = a.hop > 0 ? Math.sin((1 - a.hop / .9) * Math.PI) * 34 : 0, z = .72;
      a.top = 146 * z; a.sx = a.x + Math.sin(T * .5) * 12; a.sy = a.y + Math.sin(T * .8) * 9 - up;
      a.el.setAttribute('transform', 'translate(' + a.sx.toFixed(1) + ' ' + a.sy.toFixed(1) + ') rotate(' + (Math.sin(T * .7) * 2.500).toFixed(1) + ') scale(' + z + ')'); return;
    }
    let walking = false, face = 1, x, y, z;
    if (party) {
      if (a.x === undefined) { a.x = a.rx; a.y = a.ry; } const dx = a.rx - a.x, dy = a.ry - a.y, d = Math.hypot(dx, dy); if (d > 2) { const v = Math.min(d, dt * 150); a.x += dx / d * v; a.y += dy / d * v; walking = true; face = dx < 0 ? -1 : 1; } else face = a.rx > 800 ? -1 : 1;
      x = a.x; y = a.y; z = .72;
    } else {
      const v = a.to - a.o; if (Math.abs(v) > 1) { a.o += Math.sign(v) * Math.min(Math.abs(v), dt * 26); walking = true; } if (Math.abs(leadGoal - leadNow) > 1) walking = true;
      const p = at(leadNow - a.back + a.o); x = p.x; y = p.y + a.lane * (.6 + (p.y - 320) / 1100); z = .78 + (p.y - 320) / 520 * .3; face = (p.dx < 0 ? -1 : 1) * (v < -1 && Math.abs(leadGoal - leadNow) <= 1 ? -1 : 1); a.x = x; a.y = y;
    }
    if (clock > a.next) { a.next = clock + rnd(1.5, 5.5); const q = Math.random(); if (q < .42 && !party) a.to = rnd(-17, 17); else if (q < .68) a.hop = .6; else a.wave = 1.8; }
    a.hop = Math.max(0, a.hop - dt); a.wave = Math.max(0, a.wave - dt);
    const up = a.hop > 0 ? Math.sin((1 - a.hop / .6) * Math.PI) * 24 : 0, sw = walking ? Math.sin(T * 11) : 0, bob = walking ? -Math.abs(Math.sin(T * 11)) * 3.500 : Math.sin(T * 2.200) * 1.200;
    a.b.setAttribute('transform', 'translate(0 ' + (bob - up).toFixed(1) + ') rotate(' + (walking ? sw * 2 : Math.sin(T * 1.300) * 1.500).toFixed(1) + ')'); a.turn.setAttribute('transform', 'scale(' + face + ' 1)');
    a.l1.setAttribute('transform', 'translate(' + (sw * 4).toFixed(1) + ' ' + (walking ? -Math.max(0, sw) * 3 : 0).toFixed(1) + ')'); a.l2.setAttribute('transform', 'translate(' + (-sw * 4).toFixed(1) + ' ' + (walking ? -Math.max(0, -sw) * 3 : 0).toFixed(1) + ')');
    a.arm.setAttribute('transform', 'rotate(' + (a.wave > 0 ? -105 + Math.sin(T * 13) * 20 : party && a.hop > 0 ? -110 : sw * 18).toFixed(0) + ' 11 -32)'); a.hd.setAttribute('transform', 'translate(0 -60) rotate(' + (Math.sin(T * 1.700) * 4).toFixed(1) + ')');
    a.sx = x; a.sy = y; a.top = 96 * z + up; a.el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + z.toFixed(3) + ')');
  }

  function view(dt) {
    const svg = el('sm-svg'), r = svg.clientWidth / Math.max(1, svg.clientHeight); let w, h, x, y;
    if (!near && !party) { w = Math.max(W, 800 * r); h = w / r; x = W / 2; y = H - h / 2; } // 산 전체가 늘 다 보이게
    else if (party && !near) { const far = actors.reduce((m, a) => a.kind === 'balloon' ? Math.max(m, a.col) : m, -1); h = Math.max(far < 0 ? 470 : 600, (far < 0 ? 720 : 1000 + far * 190) / r); w = h * r; x = 800; y = 320 + (h > 700 ? 60 : 0); }
    else { h = party ? 380 : 430; w = h * r; if (w > 900) { w = 900; h = w / r; } const row = actors, n = row.length; if (n) { focus += dt / 2.600; const k = focus % (2 * n), i = Math.min(n - 1, Math.floor(k < n ? k : 2 * n - k - .001)), a = row[i]; x = a.sx || 800; y = (a.sy || 400) - 50; } else { x = 800; y = 500; } }
    x = w >= W ? W / 2 : clamp(x, w / 2, W - w / 2); y = h >= H ? H - h / 2 : clamp(y, h / 2 - 20, H - h / 2);
    if (!camera || !dt) camera = [x, y, w, h]; else { const q = Math.min(1, dt * 1.400); camera = [camera[0] + (x - camera[0]) * q, camera[1] + (y - camera[1]) * q, camera[2] + (w - camera[2]) * q * 1.600, camera[3] + (h - camera[3]) * q * 1.600]; }
    svg.setAttribute('viewBox', [camera[0] - camera[2] / 2, camera[1] - camera[3] / 2, camera[2], camera[3]].map(v => v.toFixed(1)).join(' '));
  }

  function frame(dt) {
    const s = data(); if (!s || !el('sm-actors')) return; clock += dt;
    const d = leadGoal - leadNow; if (Math.abs(d) > .5) leadNow += Math.sign(d) * Math.min(Math.abs(d), dt * Math.max(46, Math.abs(d) * .5)); else leadNow = leadGoal;
    const top = steps.last >= s.goal; if (top && !party && Math.abs(leadGoal - leadNow) < 2) { party = true; camera && (focus = 0); celebrate(s); } if (!top) party = false;
    el('sm-table').style.display = party ? '' : 'none'; const done = el('sm-done'); done.setAttribute('stroke-dasharray', leadNow.toFixed(0) + ' ' + (total * 2).toFixed(0));
    actors.forEach(a => pose(a, dt, s));
    if (clock - (frame.sorted || 0) > .5 || !dt) { frame.sorted = clock; const box = el('sm-actors'), want = actors.slice().sort((a, b) => (a.kind === 'balloon') - (b.kind === 'balloon') || a.sy - b.sy); want.forEach((a, i) => { if (box.children[i] !== a.el) box.insertBefore(a.el, box.children[i] || null); }); }
    const f = Math.sin(clock * 3) * 7, f2 = Math.cos(clock * 3) * 7; el('sm-flag').setAttribute('d', 'M802 204C' + (826) + ' ' + (196 + f).toFixed(0) + ' 846 ' + (214 + f2).toFixed(0) + ' 884 ' + (204 + f).toFixed(0) + 'V' + (250 + f).toFixed(0) + 'C846 ' + (260 + f2).toFixed(0) + ' 826 ' + (242 + f).toFixed(0) + ' 802 250Z');
    clouds.forEach(c => { c.x += c.v * dt; if (c.x > W + 120) c.x = -120; c.el.setAttribute('transform', 'translate(' + c.x.toFixed(1) + ' ' + c.y + ') scale(' + c.s + ')'); });
    air.forEach(p => { p.y += p.v * dt * (party ? 1.5 : 1); if (p.y > H + 10) { p.y = -10; p.x = rnd(0, W); } const x = p.x + Math.sin(clock * .8 + p.w) * 26; p.el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + p.y.toFixed(1) + ') rotate(' + ((p.r + clock * 60) % 360).toFixed(0) + ')'); });
    flies.forEach((b, i) => { const t = clock * .35 + b.a; b.el.setAttribute('transform', 'translate(' + (b.cx + Math.sin(t) * 160 + Math.sin(t * 3.100) * 30).toFixed(1) + ' ' + (b.cy + Math.cos(t * 1.700) * 60).toFixed(1) + ') rotate(' + (Math.sin(t * 2) * 25).toFixed(0) + ')'); b.wg.setAttribute('transform', 'scale(' + (.35 + Math.abs(Math.sin(clock * 9 + i)) * .65).toFixed(2) + ' 1)'); });
    if (clock > deerT) { deerX += dt * 120; if (deerX > W + 120) { deerX = -120; deerT = clock + rnd(14, 26); } } document.querySelector('.sm-deer').setAttribute('transform', 'translate(' + deerX.toFixed(1) + ' ' + (772 - Math.abs(Math.sin(deerX / 45)) * 26).toFixed(1) + ')');
    if (clock > (frame.talk || 0) && actors.length && dt) { frame.talk = clock + rnd(2.5, 5); say(pick(actors), pick(party ? AGENDA : CHEER)); }
    if (!camera) view(0); playing = playing.filter(p => { if (clock > p.end || !p.g.isConnected) { p.g.remove(); return false; } p.g.setAttribute('transform', 'translate(' + clamp(p.a.sx, camera[0] - camera[2] / 2 + 85, camera[0] + camera[2] / 2 - 85).toFixed(1) + ' ' + (p.a.sy - p.a.top - 8).toFixed(1) + ')'); return true; });
    view(dt);
  }
  function loop(t) {
    raf = 0; if (!active() || document.hidden || !moveOn) return; const dt = lastT ? Math.min(.1, (t - lastT) / 1000) : .016;
    if (t - lastT >= 30 || !lastT) { lastT = t; try { frame(dt); } catch (e) { console.error('정상회담 화면 오류:', e); return; } } raf = requestAnimationFrame(loop);
  }
  function run() { if (!raf && active() && moveOn && !document.hidden) { lastT = 0; raf = requestAnimationFrame(loop); } }

  function celebrate(s) {
    actors.forEach((a, i) => { a.hop = 0; a.next = clock + 1 + (i % 6) * .25; });
    if (local('sm-party') === String(s.id)) return; local('sm-party', String(s.id));
    const r = el('sm-svg').getBoundingClientRect(); for (let i = 0; i < 4; i++) setTimeout(() => { if (active() && moveOn) burst(r.left + r.width * rnd(.2, .8), r.top + r.height * rnd(.2, .5), ['🌸', '🍊', '🎉', '⭐', '🌼'], 26); }, i * 700);
  }

  /* ---------- 5. 화면 ---------- */
  function shell() {
    const box = el('tab-summit'); if (el('sm-stage')) return;
    box.innerHTML = '<div class="sm-top"><div class="sm-title" id="sm-title"></div><div class="sm-tools">' +
      '<button type="button" class="btn-action sm-add" data-sm="bonus">걸음 보태기</button><button type="button" class="btn-action" data-sm="setup">산·보상 정하기</button><button type="button" class="btn-action" data-sm="faces">얼굴 맞추기</button><button type="button" class="btn-action" data-sm="log">등반 기록</button></div></div>' +
      '<div class="sm-stage" id="sm-stage"><svg id="sm-svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="우리 반 친구들이 함께 오름을 오르는 그림"></svg><div class="sm-hud" id="sm-hud" aria-live="polite"></div><div class="sm-banner" id="sm-banner"></div>' +
      '<div class="sm-view"><button type="button" data-sm="near" id="sm-near"></button><button type="button" data-sm="full" id="sm-full">크게 보기</button><button type="button" data-sm="move" id="sm-move" style="display:none">▶ 움직이기</button></div></div><div class="sm-under" id="sm-under"></div>';
    if (!document.fullscreenEnabled) el('sm-full').style.display = 'none';
    box.addEventListener('click', e => {
      const k = e.target.closest('.sm-kid'), b = e.target.closest('[data-sm]');
      if (k) { const a = actors.find(x => String(x.id) === k.dataset.sid); if (a) { a.hop = a.kind === 'balloon' ? .9 : .6; a.wave = 2; say(a, nameOf(a.st) + ' 여기!'); if (!moveOn) frame(0); } return; }
      if (!b) return; const f = { bonus: () => teacher(bonusBox), setup: () => teacher(() => setupBox(false)), next: () => teacher(() => setupBox(true)), faces: () => teacher(() => facesBox()), log: logBox, near: () => { near = !near; focus = 0; paintBtns(); if (!moveOn) { camera = null; frame(0); } }, move: () => { moveOn = true; paintBtns(); run(); },
        full: () => { const st = el('sm-stage'); if (document.fullscreenElement) document.exitFullscreen(); else st.requestFullscreen().catch(() => {}); } }[b.dataset.sm]; if (f) f();
    });
    document.addEventListener('fullscreenchange', () => { const b = el('sm-full'); b.textContent = document.fullscreenElement ? '작게 보기' : '크게 보기'; camera = null; });
    document.addEventListener('visibilitychange', run); window.addEventListener('resize', () => { camera = null; if (active() && !moveOn) frame(0); });
    moveOn = !stillMode(); near = innerWidth < 700;
  }
  function paintBtns() { el('sm-near').textContent = near ? '산 전체 보기' : '가까이 보기'; el('sm-move').style.display = moveOn ? 'none' : ''; }
  function nextGoal(s, n) { const r = (s.rests || []).filter(x => x.at > n).sort((a, b) => a.at - b.at)[0]; return r ? { left: r.at - n, name: '쉼터', text: r.text } : { left: Math.max(0, s.goal - n), name: '정상', text: s.reward }; }
  function render() {
    if (!active() || !students) return; shell();
    let s = data(); if (!s) { if (!serverDataReady) return; s = config.summit = fresh(NAMES[0], 500); save(); }
    const n = steps(s), top = n >= s.goal, g = nextGoal(s, n); steps.last = n;
    el('sm-title').innerHTML = '<b>' + esc(s.name) + '</b><span>' + (top ? '정상에 도착했습니다' : '정상까지 ' + s.goal.toLocaleString() + '걸음') + '</span>';
    el('sm-hud').innerHTML = '<b>' + n.toLocaleString() + '</b><span>걸음</span><p>' + (top ? '우리 반 정상회담 개최!' : g.name + '까지 <strong>' + g.left.toLocaleString() + '걸음</strong>' + (g.text ? '<br>' + esc(g.text) : '')) + '</p>';
    const noFace = students.filter(st => st.photo && !faceOf(st)).length;
    el('sm-under').innerHTML = top ? '<div class="sm-win"><div><b>' + esc(s.name) + ' 정상에 올랐습니다!</b><span>' + (s.reward ? '우리 반 보상: ' + esc(s.reward) : '보상을 정하지 않았습니다. [산·보상 정하기]에서 적을 수 있습니다.') + '</span></div><button type="button" class="btn-action sm-add" data-sm="next">다음 산으로 출발</button></div>' :
      '<p>발표, 천사 칭찬, 셀프체크가 하나 늘 때마다 다 같이 한 걸음 오릅니다. 줄 서는 순서는 날마다 새로 섞입니다.' + (noFace ? ' 열기구를 탄 친구 ' + noFace + '명은 [얼굴 맞추기]를 하면 산길로 내려옵니다.' : '') + '</p>';
    // 풍경은 바뀔 때만 다시 그림
    const key = JSON.stringify([s.id, s.name, s.goal, (s.rests || []).map(r => [r.at, r.text, n >= r.at]), getLocalTodayStr(), hourSky(), students.map(st => [st.id, st.name, sigOf(st), faceOf(st)])]);
    const first = !sceneKey, fresh1 = key !== sceneKey; if (fresh1) { sceneKey = key; build(s); }
    const memo = 'sm-seen', old = (() => { try { return JSON.parse(local(memo) || 'null'); } catch (e) { return null; } })(), from = first && old && old.id === s.id ? Math.min(old.n, n) : null;
    leadGoal = leadAt(s, n); if (first || render.id !== s.id) { leadNow = from !== null ? leadAt(s, from) : leadGoal; camera = null; party = false; if (render.id !== undefined && render.id !== s.id) actors.forEach(a => { a.x = undefined; }); if (!moveOn) leadNow = leadGoal; }
    if (!moveOn) leadNow = leadGoal;
    const gain = first ? (from !== null ? n - from : 0) : render.id === s.id ? n - render.n : 0; render.id = s.id; render.n = n;
    local(memo, JSON.stringify({ id: s.id, n: n }));
    // 새로 칭찬받은 친구가 폴짝
    const now = {}; const today = getLocalTodayStr(); students.forEach(st => { now[st.id] = kidSteps(st, s.start, today); });
    if (seenKids && gain > 0) actors.filter(a => now[a.id] > (seenKids[a.id] || 0)).slice(0, 12).forEach((a, i) => setTimeout(() => { if (active()) { a.hop = a.kind === 'balloon' ? .9 : .6; say(a, '한 걸음 더!'); } }, 300 + i * 350));
    seenKids = now; if (gain > 0) banner('+' + gain.toLocaleString() + '걸음' + (render.why ? ' · ' + render.why : '')); render.why = '';
    paintBtns(); if (fresh1 || !moveOn) { frame(0); } run();
  }
  function banner(t) { const b = el('sm-banner'); b.textContent = t; b.classList.add('on'); clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove('on'), 3600); }

  /* ---------- 6. 선생님 창 ---------- */
  function teacher(fn) { if (document.fullscreenElement) document.exitFullscreen(); if (isAdminUnlocked) { fn(); return; } after = { fn: fn, t: Date.now() }; requestAdminTab('summit'); }
  function opened() { render(); if (after) { const a = after; after = null; if (isAdminUnlocked && Date.now() - a.t < 120000) a.fn(); } }
  function dialog(html, wide) { const ov = document.createElement('div'); ov.className = 'pm-overlay sm-ov'; ov.innerHTML = '<div class="pm-card"' + (wide ? ' style="width:min(760px,100%)"' : '') + '>' + html + '</div>'; document.body.appendChild(ov); ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-x]')) ov.remove(); }); return ov; }
  function bonusBox() {
    if (!canSaveData()) return; const s = data(); if (!s) return;
    const ov = dialog('<h3>👣 걸음 보태기</h3><p class="sm-help">반 전체가 잘한 일이 있을 때 다 같이 오를 걸음을 더합니다.</p><div class="sm-row">' + [1, 5, 10, 20, 30, 50].map(n => '<button type="button" class="sm-chip' + (n === 10 ? ' on' : '') + '" data-n="' + n + '">+' + n + '</button>').join('') + '<label class="sm-num">직접 <input type="number" min="1" max="1000" value="10" id="smb-n"></label></div><input type="text" id="smb-r" maxlength="30" placeholder="무엇을 잘했나요? (안 적어도 됩니다)"><div class="sm-row">' + REASONS.map(r => '<button type="button" class="sm-chip" data-r="' + esc(r) + '">' + esc(r) + '</button>').join('') + '</div><div class="sm-end"><button type="button" class="btn-action" data-x>닫기</button><button type="button" class="btn-action sm-add" id="smb-ok">걸음 보태기</button></div><div id="smb-list"></div>');
    const list = () => { ov.querySelector('#smb-list').innerHTML = (s.bonus || []).length ? '<h4>보탠 걸음</h4>' + s.bonus.slice().reverse().slice(0, 30).map(b => '<div class="sm-line"><span>' + esc(b.date) + '</span><b>+' + (Number(b.n) || 0) + '</b><span class="g">' + esc(b.reason || '') + '</span><button type="button" data-del="' + b.id + '">지우기</button></div>').join('') : ''; }; list();
    ov.addEventListener('click', e => {
      const n = e.target.closest('[data-n]'), r = e.target.closest('[data-r]'), d = e.target.closest('[data-del]');
      if (n) { ov.querySelector('#smb-n').value = n.dataset.n; ov.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === n)); }
      if (r) ov.querySelector('#smb-r').value = r.dataset.r;
      if (d && confirm('이 걸음을 지울까요? 그만큼 산을 내려옵니다.')) { data().bonus = data().bonus.filter(b => String(b.id) !== d.dataset.del); s.bonus = data().bonus; save(); list(); render(); }
      if (e.target.id === 'smb-ok') { const v = Math.floor(Number(ov.querySelector('#smb-n').value)); if (!(v >= 1 && v <= 1000)) { alert('걸음 수는 1부터 1000까지 적어 주세요.'); return; } const why = ov.querySelector('#smb-r').value.trim(), c = data(); c.bonus = (c.bonus || []).concat({ id: newId(), date: getLocalTodayStr(), n: v, reason: why }); save(); ov.remove(); render.why = why; render(); }
    });
    ov.querySelector('#smb-n').addEventListener('input', () => ov.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x.dataset.n === ov.querySelector('#smb-n').value)));
  }
  function setupBox(next) {
    if (!canSaveData()) return; const s = data(); if (!s) return; const i = NAMES.indexOf(s.name), name = next ? NAMES[Math.min(NAMES.length - 1, i + 1)] : s.name, pace = dailyPace();
    let rests = next ? [] : (s.rests || []).map(r => Object.assign({}, r));
    const ov = dialog('<h3>' + (next ? '⛰️ 다음 산으로 출발' : '⛰️ 산·보상 정하기') + '</h3>' + (next ? '<p class="sm-help">' + esc(s.name) + ' 등반은 기록에 남기고, 새 산은 0걸음부터 시작합니다.</p>' : '') +
      '<label class="sm-lab">산 이름</label><input type="text" id="sms-n" maxlength="14" value="' + esc(name) + '"><div class="sm-row">' + NAMES.map(n => '<button type="button" class="sm-chip" data-name="' + n + '">' + n + '</button>').join('') + '</div>' +
      '<label class="sm-lab">정상까지 몇 걸음?</label><div class="sm-row"><input type="number" id="sms-g" min="10" max="100000" value="' + s.goal + '"><span id="sms-e" class="sm-help" style="margin:0"></span></div>' + (pace ? '<div class="sm-row">' + [[5, '일주일'], [10, '2주'], [20, '한 달'], [40, '두 달']].map(p => '<button type="button" class="sm-chip" data-goal="' + Math.max(50, Math.round(pace * p[0] / 50) * 50) + '">' + p[1] + '쯤 걸리게</button>').join('') + '</div>' : '') +
      '<label class="sm-lab">정상 보상</label><input type="text" id="sms-r" maxlength="30" placeholder="예: 영화 보는 날" value="' + esc(next ? '' : s.reward || '') + '"><label class="sm-lab">가는 길의 쉼터 (중간 보상)</label><div id="sms-rest"></div><button type="button" class="sm-chip" id="sms-add">＋ 쉼터 만들기</button>' +
      '<div class="sm-end">' + (next ? '' : '<button type="button" class="btn-action sm-red" id="sms-zero">0걸음부터 다시</button>') + '<button type="button" class="btn-action" data-x>닫기</button><button type="button" class="btn-action sm-add" id="sms-ok">' + (next ? '출발하기' : '저장') + '</button></div>');
    const q = x => ov.querySelector(x), goal = () => Math.floor(Number(q('#sms-g').value)) || 0;
    const est = () => { q('#sms-e').textContent = pace ? '요즘 하루 평균 ' + pace + '걸음이라 수업일로 약 ' + Math.max(1, Math.round(goal() / pace)) + '일 걸립니다.' : '기록이 하루 이상 쌓이면 며칠쯤 걸릴지 알려 드립니다.'; };
    const read = () => { rests = [...ov.querySelectorAll('.sm-rest')].map(r => ({ id: Number(r.dataset.id), at: Math.floor(Number(r.querySelector('input[type=number]').value)) || 0, text: r.querySelector('input[type=text]').value.trim() })); };
    const draw = () => { q('#sms-rest').innerHTML = rests.map(r => '<div class="sm-rest" data-id="' + r.id + '"><input type="number" min="1" value="' + r.at + '"><span>걸음</span><input type="text" maxlength="20" placeholder="예: 자유시간 10분" value="' + esc(r.text || '') + '"><button type="button" data-rx="' + r.id + '" aria-label="쉼터 지우기">✕</button></div>').join(''); }; draw(); est();
    q('#sms-g').addEventListener('input', est);
    ov.addEventListener('click', e => {
      const t = e.target; if (t.dataset.name) q('#sms-n').value = t.dataset.name; if (t.dataset.goal) { q('#sms-g').value = t.dataset.goal; est(); }
      if (t.id === 'sms-add') { read(); if (rests.length >= 6) { alert('쉼터는 6개까지 만들 수 있습니다.'); return; } const last = rests.reduce((m, r) => Math.max(m, r.at), 0); rests.push({ id: newId(), at: Math.round((last + goal()) / 2), text: '' }); draw(); }
      if (t.dataset.rx) { read(); rests = rests.filter(r => String(r.id) !== t.dataset.rx); draw(); }
      if (t.id === 'sms-zero' && confirm('지금 산을 0걸음부터 다시 오를까요?\n학생들의 칭찬 기록과 점수는 그대로 있고, 산의 걸음만 0이 됩니다.')) { const c = data(); c.id = newId(); c.start = getLocalTodayStr(); c.base = 0; c.base = autoSteps(c.start); c.bonus = []; save(); ov.remove(); render(); }
      if (t.id === 'sms-ok') {
        read(); const g = goal(), nm = q('#sms-n').value.trim(); if (!nm) { alert('산 이름을 적어 주세요.'); return; } if (!(g >= 10 && g <= 100000)) { alert('걸음 수는 10부터 100000까지 적어 주세요.'); return; }
        if (rests.some(r => r.at < 1 || r.at >= g)) { alert('쉼터는 1걸음부터 정상(' + g + '걸음) 전까지만 놓을 수 있습니다.'); return; } rests.sort((a, b) => a.at - b.at);
        const c = data(); if (next) { c.history = (c.history || []).concat({ id: c.id, name: c.name, reward: c.reward || '', goal: c.goal, steps: steps(c), start: c.start, date: getLocalTodayStr() }); c.id = newId(); c.start = getLocalTodayStr(); c.base = autoSteps(c.start); c.bonus = []; }
        c.name = nm; c.goal = g; c.reward = q('#sms-r').value.trim(); c.rests = rests; save(); ov.remove(); render(); showToast(next ? '⛰️ ' + nm + '으로 출발!' : '⛰️ 저장했습니다.');
      }
    });
  }
  function logBox() {
    const s = data() || {}, h = (s.history || []).slice().reverse();
    dialog('<h3>📖 등반 기록</h3>' + (h.length ? h.map(x => '<div class="sm-line"><b>' + esc(x.name) + '</b><span class="g">' + esc(x.start) + ' ~ ' + esc(x.date) + '<br>' + Number(x.steps || 0).toLocaleString() + '걸음' + (x.reward ? ' · ' + esc(x.reward) : '') + '</span></div>').join('') : '<p class="sm-help">아직 다 오른 산이 없습니다. 정상에 도착하고 다음 산으로 출발하면 여기에 남습니다.</p>') + '<div class="sm-end"><button type="button" class="btn-action" data-x>닫기</button></div>');
  }
  /** 얼굴 맞추기: 사진을 밀고 키워서 얼굴을 동그라미에 넣음 */
  function facesBox(startId) {
    if (!canSaveData()) return; const list = students.filter(st => st.photo);
    if (!list.length) { alert('아직 넣은 사진이 없습니다.\n[설정]의 학생 사진에서 사진을 먼저 넣어 주세요. 사진이 없는 친구는 동물 그림으로 오릅니다.'); return; }
    let i = Math.max(0, list.findIndex(st => startId ? st.id === startId : !faceOf(st))), f = null; const D = 300, C = 105;
    const ov = dialog('<h3>🍊 얼굴 맞추기</h3><p class="sm-help">사진을 손가락이나 마우스로 밀어서 얼굴을 동그라미에 맞추세요. 원래 사진은 바뀌지 않습니다.</p><div class="sm-fit"><div><div class="sm-pic" id="smf-pic"><img alt="" draggable="false"><i></i></div><label class="sm-zoom">작게 <input type="range" min="0" max="100" id="smf-z" aria-label="사진 크기"> 크게</label></div><div class="sm-prev"><svg viewBox="-50 -105 100 125" id="smf-prev"></svg><b id="smf-name"></b><span id="smf-state"></span></div></div><div class="sm-end"><button type="button" class="btn-action" data-f="off">열기구로 두기</button><button type="button" class="btn-action" data-f="skip">건너뛰기</button><button type="button" class="btn-action sm-add" data-f="ok">맞췄어요, 다음</button></div><div class="sm-kids" id="smf-list"></div><div class="sm-end"><button type="button" class="btn-action" data-x>마치기</button></div>', true);
    const q = x => ov.querySelector(x), img = q('#smf-pic img'), z = q('#smf-z'), rOf = v => .5 * Math.pow(.12 / .5, v / 100), vOf = r => 100 * Math.log(r / .5) / Math.log(.12 / .5);
    const place = () => { const S = C / f.r; img.style.width = img.style.height = S + 'px'; img.style.left = D / 2 - f.x * S + 'px'; img.style.top = D / 2 - f.y * S + 'px'; q('#smf-prev').innerHTML = '<defs><clipPath id="smFace2"><circle r="20"/></clipPath></defs>' + hoodSvg(list[i], f).replace('#smFace)', '#smFace2)'); };
    const names = () => { q('#smf-list').innerHTML = list.map((st, k) => '<button type="button" class="sm-chip' + (k === i ? ' on' : '') + '" data-k="' + k + '">' + (faceOf(st) ? '🍊 ' : '🎈 ') + esc(nameOf(st)) + '</button>').join(''); };
    const show = () => { const st = list[i], old = faceOf(st); f = old ? { x: old.x, y: old.y, r: old.r } : { x: .5, y: .4, r: .26 }; img.src = st.photo; z.value = vOf(f.r); q('#smf-name').textContent = nameOf(st); q('#smf-state').textContent = (i + 1) + ' / ' + list.length; place(); names(); };
    const go = () => { let k = list.findIndex((st, j) => j > i && !faceOf(st)); if (k < 0) k = list.findIndex(st => !faceOf(st)); if (k < 0) { ov.remove(); showToast('🍊 모든 친구의 얼굴을 맞췄습니다.'); return; } i = k; show(); };
    z.addEventListener('input', () => { f.r = rOf(Number(z.value)); place(); });
    const pic = q('#smf-pic'); let drag = null; pic.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, f.x, f.y]; pic.setPointerCapture(e.pointerId); e.preventDefault(); });
    pic.addEventListener('pointermove', e => { if (!drag) return; const k = pic.offsetWidth ? pic.getBoundingClientRect().width / pic.offsetWidth : 1, S = C / f.r * k; f.x = clamp(drag[2] - (e.clientX - drag[0]) / S, 0, 1); f.y = clamp(drag[3] - (e.clientY - drag[1]) / S, 0, 1); place(); });
    ['pointerup', 'pointercancel'].forEach(n => pic.addEventListener(n, () => { drag = null; }));
    pic.addEventListener('wheel', e => { e.preventDefault(); z.value = clamp(Number(z.value) - Math.sign(e.deltaY) * 4, 0, 100); f.r = rOf(Number(z.value)); place(); }, { passive: false });
    ov.addEventListener('click', e => {
      const k = e.target.closest('[data-k]'), b = e.target.closest('[data-f]'); if (k) { i = Number(k.dataset.k); show(); } if (!b) return; const st = list[i], c = data(); if (!c.faces) c.faces = {};
      if (b.dataset.f === 'ok') { const r3 = v => Math.round(v * 1000) / 1000; c.faces[st.id] = { x: r3(f.x), y: r3(f.y), r: r3(f.r), sig: sigOf(st) }; save(); render(); go(); }
      if (b.dataset.f === 'off') { delete c.faces[st.id]; save(); render(); i = (i + 1) % list.length; show(); }
      if (b.dataset.f === 'skip') { i = (i + 1) % list.length; show(); }
    });
    show();
  }
  return { render: render, opened: opened };
})();
