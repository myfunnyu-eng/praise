/* 칭찬오름밭 · 파이어베이스 저장 담당 파일
 * 화면(index.html)이 부르던 google.script.run 함수 5개를 Firestore 저장으로 바꿔 줍니다.
 * 데이터 모양은 예전 구글 시트 버전(Code.gs)이 돌려주던 것과 같습니다.
 */
(function () {
  'use strict';
  // ver2 는 저장 공간이 따로. 지금 쓰는 칭찬밭(classroom/main)은 readMain 에서 읽기만 함
  var ROOT = 'v2';

  var SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
  var CHUNK = 200000;          // 문서 1개 한도(약 1MB)보다 작게 나눠 저장
  var READ_TIMEOUT = 20000;
  var TIMER_KEYS = ['praise_timer_presets', 'praise_timer_groups', 'praise_timer_alarms', 'praise_timer_sound', 'praise_timer_cycle', 'praise_timer_timeline'];
  var MSG_NOT_LOADED = '데이터를 불러온 뒤에 저장할 수 있습니다. 화면을 새로고침해 주세요.';
  var MSG_REPLACED = '데이터 관리 화면에서 데이터를 새로 가져왔습니다. 화면을 새로고침해 주세요.';

  /* ---------- 1. 데이터 모양 맞추기 (Code.gs의 저장·읽기 규칙 그대로) ---------- */
  function studentToRow(st) {
    var roleStr = JSON.stringify({ role1: st.assignedRole1 || '', role2: st.assignedRole2 || '', gender: st.gender || '', final: Number(st.finalRole) || 0, v2: Number(st.roleModel) === 2 ? 2 : 0, photo: st.photo || '', grade: st.grade || '', cls: st.cls || '', num: st.num || '', log: Array.isArray(st.roleLog) ? st.roleLog : [], mc: st.missionCheck && Object.keys(st.missionCheck).length ? st.missionCheck : undefined, sl: st.speechLog && Object.keys(st.speechLog).length ? st.speechLog : undefined });
    return [
      st.id, st.name, st.speechCount, JSON.stringify(st.roleDailyCheck || {}), JSON.stringify(st.morningDailyCheck || {}),
      st.angelCount, JSON.stringify(st.coupons || {}), roleStr, st.initialBoardLevel || 0,
      JSON.stringify(st.zeroWasteDailyCheck || {}), JSON.stringify(st.angelReasons || []), st.drawCountUsed || 0,
      JSON.stringify(st.homeworkCheck || {}), JSON.stringify(st.auto1DailyCheck || {}), JSON.stringify(st.auto2DailyCheck || {}),
      st.redCardCount || 0, JSON.stringify(st.redCardReasons || []), st.accumulatedPoints || 0,
      JSON.stringify(st.missionHistory || [])
    ].map(function (v) { return v === undefined || v === null ? '' : v; });
  }

  function rowToStudent(row) {
    var missionCheck = null, speechLog = null, role1 = '', role2 = '', gender = '', finalRole = 0, roleModel = 0, photo = '', roleLog = [], grade = '', cls = '', num = '';
    if (row[7]) { try { var r = JSON.parse(row[7]); role1 = r.role1 || ''; role2 = r.role2 || ''; gender = r.gender || ''; finalRole = Number(r.final) || 0; roleModel = Number(r.v2) === 2 ? 2 : 0; photo = typeof r.photo === 'string' ? r.photo : ''; roleLog = Array.isArray(r.log) ? r.log : []; grade = String(r.grade || ''); cls = String(r.cls || ''); num = String(r.num || ''); speechLog = isObj(r.sl) ? r.sl : null; missionCheck = isObj(r.mc) ? r.mc : null; } catch (e) { role1 = row[7]; } }
    var out = {
      id: row[0], name: row[1], speechCount: Number(row[2]) || 0,
      roleDailyCheck: row[3] ? JSON.parse(row[3]) : {}, morningDailyCheck: row[4] ? JSON.parse(row[4]) : {},
      angelCount: Number(row[5]) || 0, coupons: row[6] ? JSON.parse(row[6]) : {},
      assignedRole1: role1, assignedRole2: role2, finalRole: finalRole, roleModel: roleModel, photo: photo, roleLog: roleLog, grade: grade, cls: cls, num: num, gender: gender, initialBoardLevel: Number(row[8]) || 0,
      zeroWasteDailyCheck: row[9] ? JSON.parse(row[9]) : {}, angelReasons: row[10] ? JSON.parse(row[10]) : [],
      drawCountUsed: Number(row[11]) || 0, homeworkCheck: row[12] ? JSON.parse(row[12]) : {},
      auto1DailyCheck: row[13] ? JSON.parse(row[13]) : {}, auto2DailyCheck: row[14] ? JSON.parse(row[14]) : {},
      redCardCount: Number(row[15]) || 0, redCardReasons: row[16] ? JSON.parse(row[16]) : [], accumulatedPoints: Number(row[17]) || 0,
      missionHistory: row[18] ? JSON.parse(row[18]) : []
    };
    if (missionCheck) out.missionCheck = missionCheck; // 새로 만든 미션의 이번 주 체크
    if (speechLog) out.speechLog = speechLog; // 날짜별 실제 발표 횟수 (없으면 칸 자체를 만들지 않아 예전 자료와 모양이 같음)
    return out;
  }

  function normalizeStudent(st) { return rowToStudent(studentToRow(st)); }

  function normalizeConfig(c) {
    return {
      coupons: c.coupons || [],
      rewardTarget: Number(c.rewardTarget || 30),
      adminPassword: String(c.adminPassword || '1234'),
      morningMissions: c.morningMissions || {},
      rolesList: c.rolesList || [],
      homeworkList: c.homeworkList || [],
      autoMission1Name: String(c.autoMission1Name || '자율 미션 1'),
      autoMission2Name: String(c.autoMission2Name || '자율 미션 2'),
      angelReasonList: c.angelReasonList || [],
      redCardReasonList: c.redCardReasonList || [],
      missions: Array.isArray(c.missions) ? c.missions : undefined,
      activeMenus: c.activeMenus || {},
      seatLayout: c.seatLayout || { cols: 6, rows: 5, map: {} },
      seatHistory: Array.isArray(c.seatHistory) ? c.seatHistory : [],
      checklists: Array.isArray(c.checklists) ? c.checklists : [],
      themeBgColor: String(c.themeBgColor || '#f1f5f9'),
      themeBgImage: String(c.themeBgImage || ''),
      onePassSeatSync: c.onePassSeatSync === undefined ? true : String(c.onePassSeatSync) === 'true'
    };
  }

  /* ---------- 1-1. 여러 기기의 변경 합치기 (3-way merge) ----------
   * base   : 이 기기가 마지막으로 서버에서 본 내용
   * local  : 이 기기에서 고친 내용
   * remote : 지금 서버에 있는 내용 (다른 기기가 고쳤을 수 있음)
   * - 한쪽만 바뀐 칸은 바뀐 쪽을 따름
   * - 기록 목록(id가 있는 항목들: 칭찬·레드카드·미션 기록·쿠폰)은 항목 단위로 합침
   *   → 이 기기에서 추가/삭제한 항목과 다른 기기에서 추가/삭제한 항목이 모두 반영됨
   * - 같은 칸을 양쪽이 동시에 다르게 바꾸면 이 기기(local) 값을 따름
   */
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).filter(function (k) { return v[k] !== undefined; }).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    return v === undefined ? 'u' : JSON.stringify(v);
  }
  function same(a, b) { return a === b || canon(a) === canon(b); }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function isRecordList(v) { return v === undefined || (Array.isArray(v) && v.every(function (x) { return isObj(x) && x.id !== undefined && x.id !== null; })); }
  var ATOMIC = { seatLayout: true }; // 자리 배치는 통째로 (섞이면 같은 학생이 두 자리에 앉을 수 있음)

  function keyed(list) {
    var map = new Map(), order = [], count = {};
    (list || []).forEach(function (x) {
      var id = String(x.id), n = count[id] = (count[id] || 0) + 1, k = id + '#' + n;
      map.set(k, x); order.push(k);
    });
    return { map: map, order: order };
  }

  function merge3(base, local, remote, path) {
    if (same(local, remote)) return local;
    if (same(local, base)) return remote;
    if (same(remote, base)) return local;
    if (path && ATOMIC[path]) return local;
    if (local === undefined || remote === undefined) return local;
    if (isObj(local) && isObj(remote) && (base === undefined || isObj(base))) {
      var out = {}, keys = {};
      [base || {}, local, remote].forEach(function (o) { Object.keys(o).forEach(function (k) { keys[k] = true; }); });
      Object.keys(keys).forEach(function (k) {
        var v = merge3(base ? base[k] : undefined, local[k], remote[k], path ? path + '.' + k : k);
        if (v !== undefined) out[k] = v;
      });
      return out;
    }
    if (Array.isArray(local) && Array.isArray(remote) && isRecordList(base) && isRecordList(local) && isRecordList(remote)) {
      var B = keyed(base), L = keyed(local), R = keyed(remote), result = [];
      R.order.forEach(function (k) {
        if (L.map.has(k)) result.push(B.map.has(k) ? merge3(B.map.get(k), L.map.get(k), R.map.get(k), '#item') : L.map.get(k));
        else if (!B.map.has(k)) result.push(R.map.get(k));   // 다른 기기에서 추가
        // else: 이 기기에서 삭제 → 빼기
      });
      L.order.forEach(function (k) { if (!R.map.has(k) && !B.map.has(k)) result.push(L.map.get(k)); }); // 이 기기에서 추가
      return result;
    }
    return local;
  }

  /* ---------- 2. 긴 내용 나눠 담기 ---------- */
  function splitText(text) {
    var parts = [], start = 0;
    do {
      var end = Math.min(start + CHUNK, text.length);
      var last = text.charCodeAt(end - 1);
      if (end < text.length && last >= 0xD800 && last <= 0xDBFF) end--; // 이모지가 반으로 잘리지 않게
      parts.push(text.slice(start, end));
      start = end;
    } while (start < text.length);
    return parts;
  }

  // 학생 목록과 설정을 '저장 항목' 목록으로 바꿈
  function buildItems(students, config) {
    var items = new Map();
    students.forEach(function (st, order) {
      var data = normalizeStudent(st);
      var base = 'student.' + encodeURIComponent(String(data.id)), key = base, n = 2;
      while (items.has(key)) key = base + '+' + (n++);
      items.set(key, { order: order, text: JSON.stringify(data) });
    });
    items.set('config', { order: 0, text: JSON.stringify(normalizeConfig(config)) });
    items.forEach(function (item) { item.n = splitText(item.text).length; });
    return items;
  }

  /* ---------- 3. 파이어베이스 연결과 로그인 ---------- */
  var fb = null;              // 연결된 도구 모음
  var cache = null;           // 마지막으로 서버에서 읽었거나 저장에 성공한 상태
  var signedIn = false;
  var resolveReady, rejectReady;
  var ready = new Promise(function (ok, bad) { resolveReady = ok; rejectReady = bad; });
  ready.catch(function () {});

  function metaRef() { return fb.store.doc(fb.db, 'classroom', ROOT); }
  function recordRef(key, k) { return fb.store.doc(fb.db, 'classroom', ROOT, 'records', key + '.' + k); }
  function recordsRef() { return fb.store.collection(fb.db, 'classroom', ROOT, 'records'); }
  function timerRef() { return fb.store.doc(fb.db, 'classroom', ROOT, 'settings', 'timer'); }
  function logRef(k) { return fb.store.doc(fb.db, 'classroom', ROOT, 'logs', 'part' + k); }
  function logsRef() { return fb.store.collection(fb.db, 'classroom', ROOT, 'logs'); }

  function withTimeout(promise) {
    return new Promise(function (ok, bad) {
      var timer = setTimeout(function () { bad(new Error('서버 응답이 없습니다. 인터넷 연결을 확인해 주세요.')); }, READ_TIMEOUT);
      promise.then(function (v) { clearTimeout(timer); ok(v); }, function (e) { clearTimeout(timer); bad(e); });
    });
  }

  function connect() {
    var config = window.FIREBASE_CONFIG;
    if (!config || !config.apiKey) {
      gate('설정 파일이 없습니다', '설치 스크립트(setup.sh)를 실행해 배포해 주세요.');
      rejectReady(new Error('파이어베이스 설정이 없습니다.'));
      return;
    }
    Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]).then(function (mods) {
      var app = mods[0].initializeApp(config);
      fb = { authApi: mods[1], store: mods[2], auth: mods[1].getAuth(app), db: mods[2].getFirestore(app) };
      fb.authApi.onAuthStateChanged(fb.auth, onUser);
    }).catch(function (err) {
      console.error(err);
      gate('연결할 수 없습니다', '인터넷 연결을 확인한 뒤 새로고침해 주세요. 학교 인터넷이 막는 경우도 있습니다.', [['새로고침', function () { location.reload(); }]]);
      rejectReady(new Error('파이어베이스에 연결하지 못했습니다.'));
    });
  }

  function onUser(user) {
    if (!user) {
      if (signedIn) { location.reload(); return; } // 로그아웃되면 화면의 데이터를 지움
      gate('🌱 칭찬오름밭', '선생님 Google 계정으로 로그인해 주세요.', [['Google 계정으로 로그인', login]]);
      return;
    }
    gate('🌱 칭찬오름밭', '계정을 확인하고 있습니다…');
    withTimeout(fb.store.getDocFromServer(metaRef())).then(function () { enter(user); }, function (err) {
      if (err && err.code === 'permission-denied') {
        gate('사용할 수 없는 계정입니다', (user.email || '') + ' 계정은 등록된 선생님 계정이 아닙니다.', [['다른 계정으로 로그인', function () { fb.authApi.signOut(fb.auth); }]]);
        return;
      }
      enter(user); // 인터넷 문제 등은 화면에서 '불러오기 실패'로 알려 줌
    });
  }

  function enter(user) {
    signedIn = true;
    api.userEmail = user.email || '';
    closeGate();
    resolveReady();
  }

  function login() {
    var provider = new fb.authApi.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    fb.authApi.signInWithPopup(fb.auth, provider).then(function (r) {
      // 원다이어리 연결(diary-link.js)에 한 번 더 로그인하지 않도록 잠깐(50분) 이 창에만 보관
      try { var c = fb.authApi.GoogleAuthProvider.credentialFromResult(r); if (c && c.accessToken) sessionStorage.setItem('praise_gtoken', JSON.stringify({ t: c.accessToken, exp: Date.now() + 50 * 60000 })); } catch (e) {}
    }).catch(function (err) {
      var code = (err && err.code) || '';
      var text = code === 'auth/popup-blocked' ? '팝업이 차단되었습니다. 주소창에서 팝업을 허용한 뒤 다시 눌러 주세요.'
        : code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' ? '로그인 창이 닫혔습니다. 다시 눌러 주세요.'
        : code === 'auth/operation-not-allowed' ? 'Firebase 콘솔의 Authentication에서 Google 로그인을 사용 설정해 주세요.'
        : code === 'auth/unauthorized-domain' ? '이 주소가 로그인 허용 목록에 없습니다. Authentication 설정의 승인된 도메인을 확인해 주세요.'
        : '로그인하지 못했습니다. (' + (code || err.message) + ')';
      gate('🌱 칭찬오름밭', text, [['Google 계정으로 로그인', login]]);
    });
  }

  /* ---------- 로그인 화면 ---------- */
  var gateState = null;
  function gate(title, text, buttons) {
    gateState = [title, text, buttons];
    if (!document.body) return;
    var box = document.getElementById('fb-gate');
    if (!box) {
      box = document.createElement('div');
      box.id = 'fb-gate';
      box.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#fdfbf7;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center;font-family:inherit;color:#5c4b41;';
      document.body.appendChild(box);
    }
    box.textContent = '';
    var card = document.createElement('div');
    card.style.cssText = 'max-width:420px;width:100%;background:#fff;border:2px solid #fbe5db;border-radius:24px;padding:36px 24px;box-shadow:0 10px 30px rgba(0,0,0,.08);';
    var h = document.createElement('div'); h.textContent = title; h.style.cssText = 'font-size:1.5rem;font-weight:800;margin-bottom:12px;';
    var p = document.createElement('div'); p.textContent = text; p.style.cssText = 'line-height:1.6;margin-bottom:20px;word-break:keep-all;overflow-wrap:anywhere;';
    card.appendChild(h); card.appendChild(p);
    (buttons || []).forEach(function (b) {
      var btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = b[0]; btn.onclick = b[1];
      btn.style.cssText = 'border:0;border-radius:14px;background:#ff9a76;color:#fff;font-weight:700;font-size:1.05rem;padding:14px 24px;cursor:pointer;';
      card.appendChild(btn);
    });
    box.appendChild(card);
  }
  function closeGate() { gateState = null; var box = document.getElementById('fb-gate'); if (box) box.remove(); }

  function notice(text) {
    if (!document.body) return;
    var el = document.createElement('div');
    el.className = 'fb-notice';
    el.textContent = '⚠️ ' + text;
    el.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:2147482000;max-width:90vw;background:#c0392b;color:#fff;padding:12px 18px;border-radius:14px;font-weight:700;';
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 15000);
  }

  /* ---------- 4. 읽기와 쓰기 ---------- */
  // 저장과 읽기를 부른 순서대로 처리 (Code.gs의 잠금 역할)
  var dataQueue = Promise.resolve();
  function inOrder(task) {
    var run = dataQueue.then(function () { return ready; }).then(task);
    dataQueue = run.catch(function () {});
    return run;
  }

  // 문서 조각들을 항목(학생 1명, 설정)별로 모음. 조각이 빠진 항목이 있으면 null
  function groupDocs(docs) {
    var groups = new Map(), docIds = [];
    docs.forEach(function (d) {
      var v = d.data(); docIds.push(d.id);
      if (!groups.has(v.key)) groups.set(v.key, []);
      groups.get(v.key).push(v);
    });
    var items = new Map(), broken = false;
    groups.forEach(function (parts, key) {
      parts.sort(function (a, b) { return a.k - b.k; });
      var n = parts[0].n;
      if (parts.length !== n || parts.some(function (p, i) { return p.k !== i || p.n !== n; })) { broken = true; return; }
      items.set(key, { order: parts[0].order, n: n, rev: Number(parts[0].rev) || 0, text: parts.map(function (p) { return p.data; }).join('') });
    });
    return { items: broken ? null : items, docIds: docIds };
  }

  function studentsFrom(items) {
    var students = [];
    Array.from(items).filter(function (e) { return e[0].indexOf('student.') === 0; })
      .sort(function (a, b) { return a[1].order - b[1].order; })
      .forEach(function (e) { var st = JSON.parse(e[1].text); if (st.id) students.push(st); });
    return students;
  }

  async function readState() {
    var results = await withTimeout(Promise.all([fb.store.getDocFromServer(metaRef()), fb.store.getDocsFromServer(recordsRef())]));
    var meta = results[0].exists() ? results[0].data() : null;
    var g = groupDocs(results[1].docs);
    if (!g.items) throw new Error('저장된 데이터의 일부가 빠져 있습니다. 데이터 관리 화면에서 백업을 복원해 주세요.');
    var items = g.items;
    var students = studentsFrom(items);
    var config = normalizeConfig(items.has('config') ? JSON.parse(items.get('config').text) : {});
    if (meta && meta.initialized && students.length && !items.has('config')) throw new Error('저장된 설정이 없습니다. 데이터 관리 화면에서 백업을 복원해 주세요.');
    return { meta: meta, items: items, docIds: g.docIds, students: students, config: config };
  }

  function failure(err) { console.error(err); return { success: false, error: (err && err.message) || String(err) }; }

  /* ---------- 4-1. 실시간 동기화 ----------
   * 다른 기기에서 저장한 내용이 몇 초 안에 이 화면에도 들어옵니다.
   * 화면(index.html)은 PraiseDB.onRemote 로 바뀐 학생/설정을 받아 자기 내용과 합칩니다.
   */
  var idIndex = new Map();      // 학생 id → 저장 항목 이름
  var recentCreates = new Map(); // 방금 새로 만든 항목 (서버 반영 전 스냅샷에 없다고 지우지 않도록)
  var unsubscribe = [];

  function rebuildIndex() {
    idIndex = new Map();
    if (!cache) return;
    cache.items.forEach(function (item, key) {
      if (key.indexOf('student.') !== 0) return;
      try { var id = JSON.parse(item.text).id; if (!idIndex.has(String(id))) idIndex.set(String(id), key); } catch (e) {}
    });
  }

  function emit(event) {
    if (typeof api.onRemote !== 'function') return;
    try { api.onRemote(event); } catch (e) { console.error('실시간 반영 오류', e); }
  }

  function stopListening() { unsubscribe.forEach(function (u) { try { u(); } catch (e) {} }); unsubscribe = []; }

  function startListening() {
    stopListening();
    unsubscribe.push(fb.store.onSnapshot(metaRef(), function (snap) {
      if (!cache) return;
      var g = snap.exists() ? snap.data().generation : null;
      if (g !== cache.generation) { stopListening(); cache = null; emit({ replaced: true }); }
    }, function (err) { console.error(err); }));
    unsubscribe.push(fb.store.onSnapshot(recordsRef(), onRecords, function (err) {
      console.error('실시간 연결 끊김', err);
      setTimeout(function () { if (cache) startListening(); }, 5000);
    }));
  }

  function onRecords(snap) {
    if (!cache || snap.metadata.hasPendingWrites) return;
    var g = groupDocs(snap.docs);
    if (!g.items) return; // 저장 도중의 어중간한 모습은 건너뜀
    var changes = [], now = Date.now();
    g.items.forEach(function (item, key) {
      recentCreates.delete(key);
      var old = cache.items.get(key);
      if (old && item.rev < old.rev) return;            // 이 기기가 더 최신 내용을 이미 가지고 있음
      if (old && old.text === item.text) { cache.items.set(key, item); if (old.order !== item.order) changes.push({ key: key, base: JSON.parse(old.text), server: JSON.parse(item.text), order: item.order }); return; }
      changes.push({ key: key, base: old ? JSON.parse(old.text) : undefined, server: JSON.parse(item.text), order: item.order });
      cache.items.set(key, item);
    });
    Array.from(cache.items.keys()).forEach(function (key) {
      if (g.items.has(key)) return;
      var made = recentCreates.get(key);
      if (made && now - made < 60000) return;
      changes.push({ key: key, base: JSON.parse(cache.items.get(key).text), server: null });
      cache.items.delete(key);
    });
    if (!changes.length) return;
    rebuildIndex();
    var orderById = {};
    cache.items.forEach(function (item, key) {
      if (key.indexOf('student.') === 0) { try { orderById[JSON.parse(item.text).id] = item.order; } catch (e) {} }
    });
    var ev = { students: [], config: null, orderById: orderById };
    changes.forEach(function (c) {
      if (c.key === 'config') { if (c.server) ev.config = { base: c.base, server: c.server }; return; }
      var src = c.server || c.base;
      ev.students.push({ id: src.id, base: c.base, server: c.server });
    });
    emit(ev);
  }

  function getInitialData() {
    return ready.then(function () { // 응답 제한 시간은 로그인한 뒤부터 계산
      var cancelled = false;
      var run = inOrder(async function () {
        var state = await readState();
        if (cancelled) return null;
        if (!state.meta || !state.meta.initialized || !state.students.length) { cache = null; stopListening(); return { students: [], config: state.config }; }
        cache = { generation: state.meta.generation, items: state.items };
        rebuildIndex();
        startListening();
        return { students: state.students, config: state.config };
      });
      return withTimeout(run).catch(function (e) { cancelled = true; throw e; });
    });
  }

  /* ---------- 4-2. 저장 (바뀐 학생만, 서버 내용과 합쳐서, 한 번에) ----------
   * payload = { students: [고친 학생...], removedIds: [지운 학생 id...], order: [id 순서] 또는 null, config: 설정 또는 null }
   * 서버를 읽고 → base/local/서버를 합치고 → 쓰기를 하나의 트랜잭션으로 처리합니다.
   * 그 사이 다른 기기가 같은 학생을 저장하면 Firestore가 자동으로 다시 읽고 다시 합칩니다.
   */
  function saveChanges(payload) {
    payload = payload || {};
    // 화면의 내용은 '지금 이 순간의 cache + 화면에서 고친 것' 이므로, base는 부른 순간에 잡아 둠
    var base = new Map();
    var keyOf = function (id) { return idIndex.get(String(id)) || ('student.' + encodeURIComponent(String(id))); };
    if (cache) {
      (payload.students || []).forEach(function (st) { var k = keyOf(st.id); if (cache.items.has(k)) base.set(k, cache.items.get(k)); });
      if (payload.config && cache.items.has('config')) base.set('config', cache.items.get('config'));
    }
    return inOrder(async function () {
      if (!cache) throw new Error(MSG_NOT_LOADED);
      var orderIndex = null;
      if (Array.isArray(payload.order)) { orderIndex = {}; payload.order.forEach(function (id, i) { orderIndex[String(id)] = i; }); }
      var maxOrder = -1;
      cache.items.forEach(function (item, key) { if (key !== 'config' && item.order > maxOrder) maxOrder = item.order; });

      var changes = [], reply = { success: true, students: [], config: null };
      var removed = new Set((payload.removedIds || []).map(String));
      (payload.students || []).forEach(function (st) {
        if (removed.has(String(st.id))) return;
        var key = keyOf(st.id), local = normalizeStudent(st), text = JSON.stringify(local);
        var known = cache.items.get(key), b = base.get(key);
        var order = orderIndex && orderIndex[String(st.id)] !== undefined ? orderIndex[String(st.id)] : (known ? known.order : ++maxOrder);
        if (known && b && known.text === b.text && known.text === text && known.order === order) { reply.students.push({ id: st.id, data: JSON.parse(known.text) }); return; }
        changes.push({ key: key, kind: 'student', id: st.id, local: local, base: b ? JSON.parse(b.text) : undefined, order: order });
      });
      if (orderIndex) cache.items.forEach(function (item, key) {
        if (key === 'config' || changes.some(function (c) { return c.key === key; })) return;
        var id; try { id = JSON.parse(item.text).id; } catch (e) { return; }
        if (removed.has(String(id)) || orderIndex[String(id)] === undefined || orderIndex[String(id)] === item.order) return;
        changes.push({ key: key, kind: 'reorder', id: id, order: orderIndex[String(id)] });
      });
      removed.forEach(function (id) { var key = idIndex.get(id); if (key) changes.push({ key: key, kind: 'remove', id: id }); });
      if (payload.config) {
        var cl = normalizeConfig(payload.config), ct = JSON.stringify(cl), ck = cache.items.get('config'), cb = base.get('config');
        if (ck && cb && ck.text === cb.text && ck.text === ct) reply.config = JSON.parse(ck.text);
        else changes.push({ key: 'config', kind: 'config', local: cl, base: cb ? JSON.parse(cb.text) : undefined, order: 0 });
      }
      if (!changes.length) return reply;

      var generation = cache.generation;
      var written = await withTimeout(fb.store.runTransaction(fb.db, async function (tx) {
        var meta = await tx.get(metaRef());
        if (!meta.exists() || meta.data().generation !== generation) throw new Error(MSG_REPLACED);
        // 1) 읽기 (트랜잭션은 모든 읽기를 쓰기보다 먼저 해야 함)
        var firsts = await Promise.all(changes.map(function (c) { return tx.get(recordRef(c.key, 0)); }));
        var servers = await Promise.all(changes.map(async function (c, i) {
          var f = firsts[i];
          if (!f.exists()) return null;
          var head = f.data(), parts = [head];
          for (var k = 1; k < head.n; k++) {
            var s = await tx.get(recordRef(c.key, k));
            if (!s.exists()) throw new Error('저장된 데이터의 일부가 빠져 있습니다. 화면을 새로고침해 주세요.');
            parts.push(s.data());
          }
          return { n: head.n, rev: Number(head.rev) || 0, order: head.order, text: parts.map(function (p) { return p.data; }).join('') };
        }));
        // 2) 합치고 쓰기
        var out = [];
        changes.forEach(function (c, i) {
          var srv = servers[i];
          var drop = function () { if (srv) for (var k = 0; k < srv.n; k++) tx.delete(recordRef(c.key, k)); };
          if (c.kind === 'remove') { drop(); out.push({ c: c, item: null }); return; }
          var text;
          if (c.kind === 'reorder') { if (!srv) return; text = srv.text; }
          else {
            var server = srv ? JSON.parse(srv.text) : undefined, merged;
            if (!srv && c.base !== undefined && c.kind === 'student') { out.push({ c: c, item: null }); return; } // 다른 기기에서 삭제한 학생
            merged = server === undefined ? c.local : merge3(c.base, c.local, server);
            merged = c.kind === 'config' ? normalizeConfig(merged) : normalizeStudent(merged);
            text = JSON.stringify(merged);
          }
          var parts = splitText(text), rev = (srv ? srv.rev : 0) + 1;
          parts.forEach(function (data, k) { tx.set(recordRef(c.key, k), { key: c.key, k: k, n: parts.length, order: c.order, rev: rev, data: data }); });
          if (srv) for (var k = parts.length; k < srv.n; k++) tx.delete(recordRef(c.key, k));
          out.push({ c: c, item: { order: c.order, n: parts.length, rev: rev, text: text }, created: !srv });
        });
        return out;
      }));

      // 3) 이 기기의 기억(cache) 갱신
      written.forEach(function (w) {
        var c = w.c, now = cache.items.get(c.key);
        if (w.item === null) { cache.items.delete(c.key); recentCreates.delete(c.key); }
        else if (!now || now.rev <= w.item.rev) { cache.items.set(c.key, w.item); if (w.created) recentCreates.set(c.key, Date.now()); }
        if (c.kind === 'config') reply.config = JSON.parse((cache.items.get('config') || w.item).text);
        else if (c.kind === 'student') reply.students.push({ id: c.id, data: w.item ? JSON.parse(w.item.text) : null });
      });
      rebuildIndex();
      return reply;
    }).catch(failure);
  }

  function pickTimer(source) {
    var out = {};
    TIMER_KEYS.forEach(function (key) { if (source && typeof source[key] === 'string') out[key] = source[key]; });
    return out;
  }

  async function readTimer() {
    var snap = await withTimeout(fb.store.getDocFromServer(timerRef()));
    return pickTimer(snap.exists() ? snap.data() : {});
  }

  var timerQueue = Promise.resolve();
  function getTimerSettings() {
    return ready.then(function () { return withTimeout(timerQueue.then(readTimer)); });
  }
  function saveTimerSettings(changes) {
    var run = timerQueue.then(function () { return ready; }).then(async function () {
      var values = {};
      Object.keys(changes || {}).forEach(function (key) {
        if (TIMER_KEYS.indexOf(key) === -1) return;
        var value = String(changes[key]);
        if (value.length > 40000) throw new Error('설정값이 너무 깁니다.');
        values[key] = value;
      });
      if (Object.keys(values).length) await fb.store.setDoc(timerRef(), values, { merge: true });
      return { success: true };
    });
    timerQueue = run.catch(function () {});
    return run.catch(failure);
  }

  /* ---------- 5. 데이터 관리 화면(data.html)에서 쓰는 기능 ---------- */
  async function readLog() {
    var snap = await withTimeout(fb.store.getDocsFromServer(logsRef()));
    var parts = snap.docs.map(function (d) { return d.data(); }).sort(function (a, b) { return a.k - b.k; });
    return parts.length ? JSON.parse(parts.map(function (p) { return p.data; }).join('')) : [];
  }

  function exportAll() {
    return inOrder(async function () {
      var state = await readState();
      return {
        app: 'praise-oreum', format: 1, exportedAt: new Date().toISOString(),
        students: state.students, config: state.config, timer: await readTimer(), log: await readLog()
      };
    });
  }

  function checkFile(file) {
    var bad = '칭찬오름밭에서 내보낸 파일이 아니거나 내용이 손상되었습니다.';
    if (!file || file.app !== 'praise-oreum' || file.format !== 1) throw new Error(bad);
    if (!Array.isArray(file.students) || !file.students.length) throw new Error('파일에 학생이 없습니다.');
    if (!file.config || typeof file.config !== 'object') throw new Error(bad);
    file.students.forEach(function (st) { if (!st || !st.id || st.name === undefined) throw new Error(bad); normalizeStudent(st); });
    return {
      students: file.students.length,
      names: file.students.map(function (s) { return s.name; }),
      records: file.students.reduce(function (n, s) { return n + ((s.missionHistory || []).length); }, 0),
      exportedAt: file.exportedAt || ''
    };
  }

  // 파일 내용으로 전체를 바꿈. 한 번에 저장되므로 중간에 끊겨도 반만 바뀌지 않음
  function importAll(file) {
    return inOrder(async function () {
      checkFile(file);
      var state = await readState().catch(function () { return null; }); // 손상된 상태에서도 복원 가능
      var oldIds = state ? state.docIds : (await withTimeout(fb.store.getDocsFromServer(recordsRef()))).docs.map(function (d) { return d.id; });
      var oldLogs = (await withTimeout(fb.store.getDocsFromServer(logsRef()))).docs.map(function (d) { return d.id; });
      var items = buildItems(file.students, file.config);
      var batch = fb.store.writeBatch(fb.db), written = new Set();
      items.forEach(function (item, key) {
        splitText(item.text).forEach(function (data, k, parts) {
          batch.set(recordRef(key, k), { key: key, k: k, n: parts.length, order: item.order, data: data });
          written.add(key + '.' + k);
        });
      });
      oldIds.forEach(function (id) { if (!written.has(id)) batch.delete(fb.store.doc(fb.db, 'classroom', ROOT, 'records', id)); });
      var logParts = Array.isArray(file.log) && file.log.length ? splitText(JSON.stringify(file.log)) : [];
      logParts.forEach(function (data, k) { batch.set(logRef(k), { k: k, data: data }); });
      oldLogs.forEach(function (id) { if (Number(id.slice(4)) >= logParts.length) batch.delete(fb.store.doc(fb.db, 'classroom', ROOT, 'logs', id)); });
      var timer = pickTimer(file.timer);
      batch.set(timerRef(), timer);
      var generation = Date.now() + '-' + Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-');
      batch.set(metaRef(), { initialized: true, generation: generation, updatedAt: new Date().toISOString() });
      await batch.commit();
      cache = null; stopListening();

      // 저장된 내용을 다시 읽어 파일과 같은지 확인
      var after = await readState();
      var expected = Array.from(items).filter(function (e) { return e[0] !== 'config'; }).map(function (e) { return e[1].text; });
      var same = after.students.length === expected.length
        && after.students.every(function (s, i) { return JSON.stringify(s) === expected[i]; })
        && JSON.stringify(after.config) === items.get('config').text;
      if (!same) throw new Error('저장한 뒤 다시 확인했더니 파일과 다릅니다. 다시 가져와 주세요.');
      return checkFile(file);
    });
  }

  // 지금 쓰는 칭찬밭의 기록을 읽기만 함 (쓰기 없음)
  function readMain() {
    return ready.then(async function () {
      var S = fb.store, r = await withTimeout(Promise.all([S.getDocsFromServer(S.collection(fb.db, 'classroom', 'main', 'records')), S.getDocFromServer(S.doc(fb.db, 'classroom', 'main', 'settings', 'timer'))]));
      var g = groupDocs(r[0].docs);
      if (!g.items || !g.items.has('config')) throw new Error('지금 쓰는 칭찬밭의 기록을 읽지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
      return { app: 'praise-oreum', format: 1, exportedAt: new Date().toISOString(), students: studentsFrom(g.items), config: JSON.parse(g.items.get('config').text), timer: pickTimer(r[1].exists() ? r[1].data() : {}), log: [] };
    });
  }

  // v1 → ver2 완전 교체. 기록·모둠·명부 연결을 모두 옮긴 뒤 맨 마지막에 표시(classroom/active)를 바꾸므로, 중간에 끊기면 v1 이 그대로 정식임
  async function switchTo2(copy) {
    await ready; var S = fb.store, ref = function (n) { return S.doc(fb.db, 'classroom', n); }, get = function (n) { return withTimeout(S.getDocFromServer(ref(n))); };
    if (copy) await importAll(await readMain());
    // 모둠·명부 연결: 복사할 때는 v1 것으로, ver2 내용을 그대로 쓸 때는 ver2에 아직 없는 것만 v1에서 가져옴
    if (copy || !(await get('groups-v2')).exists()) { var g = await get('groups'); await withTimeout(S.setDoc(ref('groups-v2'), { groups: g.exists() ? g.data().groups || [] : [], updatedAt: Date.now() })); }
    if (copy || !(await get('rosterLink-v2')).exists()) { var l = await get('rosterLink'); await withTimeout(S.setDoc(ref('rosterLink-v2'), l.exists() ? l.data() : { state: 'open' })); }
    var n = (await exportAll()).students.length; if (!n) throw new Error('ver2에 학생이 없습니다.');
    var a = (await get('active')), old = a.exists() ? a.data() : {};
    await withTimeout(S.setDoc(ref('active'), { use: 'v2', at: Date.now(), copiedAt: copy ? Date.now() : old.copiedAt || Date.now() }));
    return n;
  }
  async function switchTo1() {
    await ready; var r = fb.store.doc(fb.db, 'classroom', 'active'), s = await withTimeout(fb.store.getDocFromServer(r));
    await withTimeout(fb.store.setDoc(r, { use: 'v1', at: Date.now(), copiedAt: (s.exists() && s.data().copiedAt) || 0 }));
  }

  /* ---------- 학년도 보관함: 한 학년도 전체(exportAll 내용)를 classroom/archive/years/<이름>/parts 에 나눠 저장 ---------- */
  function archiveName(label) {
    var name = String(label || '').trim().replace(/[\/\\.#$\[\]]/g, '-').slice(0, 40);
    if (!name || name === '.' || name === '..') throw new Error('보관할 이름을 적어 주세요. 예: 2026학년도');
    return name;
  }
  function archiveRef(name) { return fb.store.doc(fb.db, 'classroom', 'archive-v2', 'years', name); }
  function archivePartsRef(name) { return fb.store.collection(fb.db, 'classroom', 'archive-v2', 'years', name, 'parts'); }
  function archiveSave(label) {
    var name = archiveName(label);
    return inOrder(async function () {
      var state = await readState();
      var file = { app: 'praise-oreum', format: 1, exportedAt: new Date().toISOString(), students: state.students, config: state.config, timer: await readTimer(), log: await readLog() };
      var text = JSON.stringify(file), parts = splitText(text);
      if (parts.length > 400) throw new Error('보관할 데이터가 너무 큽니다.');
      var old = await withTimeout(fb.store.getDocsFromServer(archivePartsRef(name)));
      var batch = fb.store.writeBatch(fb.db);
      parts.forEach(function (data, k) { batch.set(fb.store.doc(fb.db, 'classroom', 'archive-v2', 'years', name, 'parts', 'p' + k), { k: k, data: data }); });
      old.docs.forEach(function (d) { if (Number(d.id.slice(1)) >= parts.length) batch.delete(d.ref); });
      batch.set(archiveRef(name), { label: name, savedAt: new Date().toISOString(), n: parts.length, students: file.students.length,
        records: file.students.reduce(function (n, s) { return n + ((s.missionHistory || []).length); }, 0), size: text.length });
      await batch.commit();
      var back = await archiveReadRaw(name);
      if (back !== text) throw new Error('보관한 뒤 다시 확인했더니 내용이 다릅니다. 다시 시도해 주세요. (현재 데이터는 그대로입니다)');
      return { label: name, students: file.students.length };
    });
  }
  async function archiveReadRaw(name, root) {
    var snap = await withTimeout(fb.store.getDocsFromServer(root ? fb.store.collection(fb.db, 'classroom', root, 'years', name, 'parts') : archivePartsRef(name)));
    return snap.docs.map(function (d) { return d.data(); }).sort(function (a, b) { return a.k - b.k; }).map(function (p) { return p.data; }).join('');
  }
  // v1 에서 보관한 지난 학년도(classroom/archive)도 함께 보여 줌 (읽기만)
  function archiveList() {
    return inOrder(async function () {
      var two = await withTimeout(Promise.all(['archive-v2', 'archive'].map(function (a) { return fb.store.getDocsFromServer(fb.store.collection(fb.db, 'classroom', a, 'years')); })));
      var mine = two[0].docs.map(function (d) { return d.data(); }), names = mine.map(function (a) { return a.label; });
      return mine.concat(two[1].docs.map(function (d) { return d.data(); }).filter(function (a) { return names.indexOf(a.label) < 0; })).sort(function (a, b) { return String(b.savedAt).localeCompare(String(a.savedAt)); });
    });
  }
  function archiveRead(label) {
    var name = archiveName(label);
    return inOrder(async function () {
      var text = await archiveReadRaw(name) || await archiveReadRaw(name, 'archive');
      if (!text) throw new Error('보관된 내용을 찾지 못했습니다.');
      var file = JSON.parse(text); checkFile(file); return file;
    });
  }

  // 처음 시작할 때 (예전 Code.gs가 만들던 예시 명단과 기본 설정)
  function newClassFile() {
    var names = ['강민준', '김서연', '박도윤', '이지우', '최하은', '정현우', '조수아', '윤건우', '임서윤', '한지호', '오유진', '서준혁', '신예은', '권민재', '황수빈', '송태양', '전하린', '홍성민', '유채원', '고동현'];
    return {
      app: 'praise-oreum', format: 1, exportedAt: new Date().toISOString(),
      students: names.map(function (name, i) { return { id: i + 1, name: name }; }),
      config: {
        coupons: ['지각 면제권', '자리 지정권', '급식 우선권', '자유시간 10분'], rewardTarget: 30, adminPassword: '1234',
        morningMissions: { mon: '독서 및 독서록 쓰기', tue: '수학 익힘책 풀기', wed: '자유 글쓰기', thu: '영어 단어 암기', fri: '주간 복습하기' },
        rolesList: ['우유 도우미', '칠판 도우미', '창문 도우미', '게시판 도우미', '불끄기 도우미', '줄반장', '청소 도우미'],
        homeworkList: ['오늘의 숙제 1'], autoMission1Name: '자율 미션 1', autoMission2Name: '자율 미션 2',
        angelReasonList: ['친구를 배려함', '수업 태도 우수', '자발적 봉사'], redCardReasonList: ['복도 뜀', '친구와 다툼', '수업 방해', '과제 미흡'],
        activeMenus: {}, seatLayout: { cols: 6, rows: 5, map: {} }, themeBgColor: '#f1f5f9', themeBgImage: '', onePassSeatSync: true
      },
      timer: {}, log: []
    };
  }

  var api = window.PraiseDB = {
    userEmail: '', ready: ready, merge3: merge3, same: same, onRemote: null, exportAll: exportAll, checkFile: checkFile, importAll: importAll, readMain: readMain, newClassFile: newClassFile, archiveSave: archiveSave, archiveList: archiveList, archiveRead: archiveRead,
    signOut: function () { return fb.authApi.signOut(fb.auth); },
    // 모둠: classroom/groups 한 문서에 따로 저장 (다른 앱 — 스마트 수업 포트폴리오 — 이 가져다 씀)
    readGroups: function () { return withTimeout(fb.store.getDoc(fb.store.doc(fb.db, 'classroom', 'groups-v2'))).then(function (s) { return s.exists() ? s : withTimeout(fb.store.getDoc(fb.store.doc(fb.db, 'classroom', 'groups'))); }).then(function (s) { return s.exists() ? (s.data().groups || []) : []; }); },
    saveGroups: function (groups) { return withTimeout(fb.store.setDoc(fb.store.doc(fb.db, 'classroom', 'groups-v2'), { groups: groups, updatedAt: Date.now() })); },
    // 어느 칭찬밭이 정식인지: classroom/active { use: 'v2' }. 없으면 v1. ver2 설정의 [완전 교체] 버튼만 바꿈
    readActive: function () { return ready.then(function () { return withTimeout(fb.store.getDocFromServer(fb.store.doc(fb.db, 'classroom', 'active'))); }).then(function (s) { return s.exists() ? s.data() : {}; }); },
    watchActive: function (cb) { ready.then(function () { fb.store.onSnapshot(fb.store.doc(fb.db, 'classroom', 'active'), { includeMetadataChanges: true }, function (s) { if (!s.metadata.fromCache && !s.metadata.hasPendingWrites) cb(s.exists() ? s.data() : {}); }, function (e) { console.warn('전환 상태 확인:', e); }); }); },
    switchTo2: switchTo2, switchTo1: switchTo1,
    // 명부 연결(통합앱): classroom/rosterLink 한 문서. state = open(평소) | waiting(학년도 마감, 새 명부 기다림) | incoming(통합앱이 새 명부를 보냄)
    readLink: function () { return ready.then(function () { return withTimeout(fb.store.getDocFromServer(fb.store.doc(fb.db, 'classroom', 'rosterLink-v2'))); }).then(function (s) { return s.exists() ? s.data() : null; }); },
    saveLink: function (obj) { return ready.then(function () { return withTimeout(fb.store.setDoc(fb.store.doc(fb.db, 'classroom', 'rosterLink-v2'), obj)); }); }
  };

  /* ---------- 6. google.script.run 흉내 ---------- */
  var SERVER = { getInitialData: getInitialData, saveChanges: saveChanges, getTimerSettings: getTimerSettings, saveTimerSettings: saveTimerSettings };
  function runner(ok, bad) {
    var run = {
      withSuccessHandler: function (f) { return runner(f, bad); },
      withFailureHandler: function (f) { return runner(ok, f); }
    };
    Object.keys(SERVER).forEach(function (name) {
      run[name] = function () {
        var args = JSON.parse(JSON.stringify(Array.prototype.slice.call(arguments))); // 부른 순간의 내용을 저장
        SERVER[name].apply(null, args).then(function (result) {
          // 화면은 실패 이유를 보여 주지 않으므로 여기서 알려 줌 (타이머 설정은 화면이 직접 알림)
          if (result && result.success === false && name !== 'saveTimerSettings' && name !== 'saveChanges') notice('저장하지 못했습니다. ' + result.error);
          if (ok) ok(result);
        }, function (err) { console.error(err); if (bad) bad(err); });
      };
    });
    return run;
  }
  window.google = window.google || {};
  window.google.script = { run: runner() };

  function start() { if (gateState) gate.apply(null, gateState); else if (!signedIn) gate('🌱 칭찬오름밭', '연결하고 있습니다…'); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  connect();
})();
