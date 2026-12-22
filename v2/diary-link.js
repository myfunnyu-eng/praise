/* 칭찬오름밭 · 원다이어리 읽기 담당 파일
 * 원다이어리(one-diary) 저장소에서 '알림장_DB'(숙제1~3)와 '학교행사'(오늘 행사)를 읽기만 합니다.
 * 원다이어리 데이터는 절대 바꾸지 않습니다.
 */
(function () {
  'use strict';

  var SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
  var TOKEN_KEY = 'praise_gtoken';
  var SHEETS = ['알림장_DB', '학교행사', '출결_DB'];
  var fb = null, booting = null, cache = null; // cache = { at, sheets }
  var CACHE_MS = 5 * 60000;

  function str(v) { return v === null || v === undefined ? '' : String(v); }
  function cell(v) { return v && typeof v === 'object' && v.$d ? String(v.$d) : v; }
  function ymd(v) {
    var m = str(cell(v)).trim().match(/(\d{4})[-./년\s]+(\d{1,2})[-./월\s]+(\d{1,2})/);
    return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
  }

  function boot() {
    if (booting) return booting;
    var cfg = window.DIARY_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey) return Promise.reject(new Error('원다이어리 설정이 없습니다.'));
    booting = Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]).then(function (m) {
      var app = m[0].initializeApp(cfg, 'diary');
      fb = { authApi: m[1], store: m[2], auth: m[1].getAuth(app), db: m[2].getFirestore(app) };
      fb.auth.languageCode = 'ko';
      return fb.auth.authStateReady();
    });
    booting.catch(function () { booting = null; });
    return booting;
  }

  function savedToken() {
    try { var o = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || 'null'); return o && o.exp > Date.now() ? o.t : null; } catch (e) { return null; }
  }

  /** 로그인 상태 확인. 칭찬밭 로그인 때 받은 토큰이 있으면 팝업 없이 연결. popup=true 는 버튼을 눌렀을 때만 */
  function ensure(popup) {
    return boot().then(function () {
      var want = (window.PraiseDB && PraiseDB.userEmail) || '';
      var u = fb.auth.currentUser;
      if (u && (!want || u.email === want)) return true;
      var t = savedToken();
      var viaToken = t ? fb.authApi.signInWithCredential(fb.auth, fb.authApi.GoogleAuthProvider.credential(null, t)).then(function () { return true; }, function () { return false; }) : Promise.resolve(false);
      return viaToken.then(function (ok) {
        if (ok || !popup) return ok;
        var p = new fb.authApi.GoogleAuthProvider();
        p.setCustomParameters(want ? { login_hint: want } : { prompt: 'select_account' });
        return fb.authApi.signInWithPopup(fb.auth, p).then(function () { cache = null; return true; });
      });
    });
  }

  function readSheets() {
    if (cache && Date.now() - cache.at < CACHE_MS) return Promise.resolve(cache.sheets);
    var uid = fb.auth.currentUser.uid, S = fb.store;
    return S.getDoc(S.doc(fb.db, 'users', uid, 'book', 'meta')).then(function (ms) {
      if (!ms.exists()) throw new Error('원다이어리에 저장된 자료가 없습니다.');
      var out = {};
      return Promise.all((ms.data().sheets || []).filter(function (s) { return SHEETS.indexOf(s.name) >= 0; }).map(function (s) {
        return Promise.all((s.chunks || []).map(function (id) { return S.getDoc(S.doc(fb.db, 'users', uid, 'chunks', id)); })).then(function (parts) {
          var rows = [];
          parts.forEach(function (p) { if (p.exists()) JSON.parse(p.data().d).forEach(function (r) { rows.push((Array.isArray(r) ? r : (r.v || [])).map(cell)); }); });
          out[s.name] = rows;
        });
      })).then(function () { cache = { at: Date.now(), sheets: out }; return out; });
    });
  }

  /** 숙제를 가져올 알림장 날짜 = 오늘 '앞'에서 가장 가까운 알림장 날짜 (어제 알림장에 적은 숙제를 오늘 확인하므로) */
  function prevNoticeDate(sheets, date) {
    var best = '';
    (sheets['알림장_DB'] || []).slice(1).forEach(function (r) {
      var d = ymd(r[0]);
      if (d && d < date && d > best) best = d;
    });
    return best;
  }

  /** 오늘 확인할 숙제(바로 전 알림장의 숙제1~3, 칸 안에 여러 줄이면 줄마다 하나)와 오늘 행사 */
  function pick(sheets, date) {
    var homework = [], events = [], hwDate = prevNoticeDate(sheets, date);
    (sheets['알림장_DB'] || []).slice(1).forEach(function (r) {
      if (!hwDate || ymd(r[0]) !== hwDate) return;
      [r[1], r[2], r[3]].forEach(function (c) {
        str(c).split(/\r?\n/).forEach(function (l) { l = l.replace(/^[\s\-•·*]+/, '').trim(); if (l && homework.indexOf(l) < 0) homework.push(l); });
      });
    });
    (sheets['학교행사'] || []).slice(1).forEach(function (r) {
      if (ymd(r[0]) !== date) return;
      var cat = str(r[4]).trim();
      if (cat === '업무' || cat === '개인') return; // 학생이 보는 화면이므로 선생님 업무·개인 일정은 뺌
      var title = str(r[1]).trim(); if (!title) return;
      var per = str(r[2]).trim();
      var line = (per ? per + (/교시|시/.test(per) ? ' ' : '교시 ') : '') + title;
      if (events.indexOf(line) < 0) events.push(line);
    });
    return { homework: homework, events: events, homeworkDate: hwDate };
  }

  window.DiaryLink = {
    /** 연결되어 있으면 true (팝업 없음) */
    connected: function () { return ensure(false).catch(function () { return false; }); },
    /** 버튼을 눌렀을 때: 필요하면 로그인 창을 띄움 */
    connect: function () { return ensure(true); },
    /** { homework: [...], events: [...] } — 연결 안 되어 있으면 null */
    forDate: function (date, fresh) {
      if (window.DiaryLink._fake) return Promise.resolve(pick(window.DiaryLink._fake, date)); // 화면 시험용
      if (fresh) cache = null;
      return ensure(false).then(function (ok) { return ok ? readSheets().then(function (s) { return pick(s, date); }) : null; });
    },
    /** 결석한 날 [{name, from, to}] — 사유는 가져오지 않음. 연결 안 되어 있으면 null */
    absences: function () {
      var read = window.DiaryLink._fake ? Promise.resolve(window.DiaryLink._fake) : ensure(false).then(function (ok) { return ok ? readSheets() : null; });
      return read.then(function (s) {
        return s && (s['출결_DB'] || []).slice(1).filter(function (r) { return ymd(r[0]) && /결석/.test(str(r[2])); }).map(function (r) { return { name: str(r[1]).trim(), from: ymd(r[0]), to: ymd(r[6]) || ymd(r[0]) }; });
      });
    },
    _pick: pick
  };
})();
