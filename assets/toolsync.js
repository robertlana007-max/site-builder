// toolsync: the data people keep inside tools (cash book entries, habits, notes, lists, drafts ...) is saved to their account
// and appears on every device where they sign in. Loaded by cloud.js only for a signed-in visitor, on tool pages and when
// Settings opens. Signed-out visitors never load it, and for them the tools work exactly as before.
//
// How it works: every tool keeps its data in localStorage (a few in IndexedDB). Each such store is one "unit", saved to
// Firestore as users/{uid}/tools/{unit id}: gzip-compressed bytes, split over {id}, {id}~1, {id}~2 ... so no document passes
// the 1 MB limit, all written in one transaction. "gtnSync~{uid}" in localStorage remembers the fingerprint (hash) of each unit
// as it was when this device and the account were last in step. From that, on each visit:
//   cloud same as here -> nothing to do;  only this device changed -> upload;  only the account changed -> take it and reload once;
//   both changed -> keep both (backup on this device) and let the visitor choose.
(function () {
  'use strict';
  if (window.GTNToolSync) return;
  var ls; try { ls = window.localStorage; ls.getItem('x'); } catch (e) { return; }
  var root = document.documentElement, SLUG = root.getAttribute('data-slug') || '';
  var ME = document.currentScript, SRC = ME ? ME.src : '', VER = (SRC.split('?v=')[1] || '');
  var CHUNK = 900000, MAX = 8000000; // bytes per document, and the most one unit may take in the account

  // ---------- which data each tool keeps (slug, or slug:key,key; a bare slug means the key gtn-<slug>) ----------
  // Only data people make themselves. Not here: calculations, device calibrations (compass, spirit level, light meter),
  // places and view choices, cached exchange rates, game boards in progress of a few seconds.
  var LIST = 'ai-website-generator alarm-clock:gtn-alarms appliance-energy-cost-calculator:gtn-appliance-list big-text-display bill-splitter:gtnBillSplit budget-planner:gtnBudget ' +
    'business-card-maker:gtnBizCard business-name-generator:gtnBizNameFavs card-maker:gtnGreetingCard cash-book certificate-maker:gtnCertificate cgpa-calculator ' +
    'chart-maker chord-progression-generator citation-generator:gtn-citations code-playground:gtn-playground color-identifier color-palette-generator:gtnPalettes ' +
    'coloring-pages countdown-timer:gtn-countdown cover-letter-maker currency-converter:gtn-cc2-manual debt-payoff-calculator:gtn-debtpayoff-v1 debt-tracker:gtnDebtLedger ' +
    'decision-matrix drum-machine electricity-bill-calculator:gtn-ebill-slabs email-signature-generator:gtnEmailSig email-template-builder emergency-medical-card ' +
    'event-budget-planner fake-data-generator:gtn-fake-cols family-tree-maker final-grade-calculator:gtn-final-grade first-aid-guide flowchart-maker ' +
    'formula-sheet:gtn-formula-favs freelancer-time-tracker gantt-chart-maker grocery-list habit-tracker:gtnHabits handwriting-worksheets health-log homework-tracker ' +
    'income-tax-calculator:gtnTaxCustom interview-practice inventory-tracker invoice-generator:gtnInvoiceDraft,gtnInvoiceLastNo job-application-tracker letter-templates ' +
    'link-in-bio-maker lost-and-found-poster map-quiz marks-percentage-calculator:gtn-marks-percentage math-practice:gtn-math meal-planner:gtn-meal-planner,gtn-grocery-list ' +
    'medication-schedule meeting-minutes meeting-planner memory-game menu-maker mileage-calculator:gtn-mileage-log mind-map-maker:gtn-mindmaps net-worth-calculator:gtn-networth-v1 ' +
    'online-piano org-chart-maker packing-list period-ovulation-calculator:gtn-poc-date phonics-for-kids pixel-art-maker:gtn-pixel-art-v1 pomodoro-timer:gtn-pomodoro ' +
    'pros-and-cons qr-code-scanner:gtn-qr-history quiz-maker:gtn-quizzes,gtn-quiz-draft quotation-generator:gtnQuoteDraft,gtnQuoteLastNo random-team-generator:gtnTeamList ' +
    'read-along reading-speed-test:gtn-readspeed receipt-generator:gtnReceiptDraft,gtnReceiptLastNo report-card-maker resume-maker:gtnResumeDraft robots-txt-generator:gtn-robots ' +
    'salary-slip-generator:gtnPayslipDraft savings-circle-calculator:gtnCircle scientific-calculator:gtn-scicalc scoreboard-keeper seating-chart secret-santa-generator:gtnGiftDraw ' +
    'spell-checker:gtn-spell-words spelling-test:gtn-spelling-own spin-the-wheel:gtn-wheel star-chart study-planner sudoku-generator:gtnSudoku teleprompter:gtn-teleprompter-script ' +
    'text-to-handwriting:gtn-handwriting-text thumbnail-preview tiktok-caption-counter:gtnTikTokCaption time-zone-converter:gtn-tz-zones timetable-maker:gtn-timetable ' +
    'tournament-bracket-maker typing-for-kids typing-speed-test:gtn-typing username-generator:gtnUsernameFavs utm-builder:gtn-utm-recent vehicle-service-tracker ' +
    'vocabulary-builder:gtn-vocab warranty-tracker water-intake-calculator:gtnWaterToday website-builder word-scramble:gtnWordScrambleBest world-clock ' +
    'youtube-tag-generator:gtnYtTags youtube-title-checker:gtnYtTitleCheck flashcards online-notepad online-whiteboard';
  var MAP = {};
  LIST.split(' ').forEach(function (e) { var p = e.split(':'); MAP[p[0]] = p[1] ? p[1].split(',') : ['gtn-' + p[0]]; });
  var NOTE = { 'warranty-tracker': 'Receipt photos stay on this device.' };

  // ---------- storage helpers (our own writes never count as the visitor's changes) ----------
  var SP = Storage.prototype, origSet = SP.setItem, origRemove = SP.removeItem;
  function lget(k) { try { return ls.getItem(k); } catch (e) { return null; } }
  function lput(k, v) { if (v == null) origRemove.call(ls, k); else origSet.call(ls, k, v); }
  var quiet = 0; // > 0 while this file writes to IndexedDB
  function idb(name, store, opts, mode, fn) {
    return new Promise(function (ok, no) {
      if (!window.indexedDB) return no(new Error('idb'));
      var r = indexedDB.open(name, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(store, opts || undefined); };
      r.onerror = r.onblocked = function () { no(r.error || new Error('idb')); };
      r.onsuccess = function () {
        var d = r.result, t, out;
        try { t = d.transaction(store, mode); quiet++; try { out = fn(t.objectStore(store)); } finally { quiet--; } } catch (e) { d.close(); return no(e); }
        t.oncomplete = function () { d.close(); ok(out && out.result); };
        t.onerror = t.onabort = function () { d.close(); no(t.error || new Error('idb')); };
      };
    });
  }
  function jsonBlank(v, test) { try { return test(JSON.parse(v)); } catch (e) { return false; } }

  // ---------- units: one store of tool data, read and written as one string ----------
  function lsUnit(key) {
    return { id: key, keys: [key], dbs: [], pre: true,
      read: function () { return Promise.resolve(lget(key)); },
      write: function (v) { lput(key, v); return Promise.resolve(); },
      blank: function (v) { return v === '' || v === '[]' || v === '{}'; } };
  }
  var SPECIAL = {
    // Website Studio: the open project, the list of saved sites and every saved site (gtn-ai-website-generator-p-<id>),
    // plus the studio theme, as one JSON object. The visitor's own AI key (…-key) is never synced.
    'ai-website-generator': function () {
      var P = 'gtn-ai-website-generator', EXTRA = ['gtn-studio-theme'];
      function mine() {
        var out = [], i, k;
        try { for (i = 0; i < localStorage.length; i++) { k = localStorage.key(i); if (k && (k === P || k.indexOf(P + '-') === 0 || EXTRA.indexOf(k) >= 0) && k !== P + '-key') out.push(k); } } catch (e) {}
        return out.sort();
      }
      var known = mine(); if (known.indexOf(P) < 0) known.push(P);
      return { id: 'ls.' + P + '*', keys: known, dbs: [], pre: true,
        read: function () {
          var o = {}, n = 0; mine().forEach(function (k) { var v = lget(k); if (v != null) { o[k] = v; n++; } });
          return Promise.resolve(n ? JSON.stringify(o) : null);
        },
        write: function (v) {
          var o = v ? JSON.parse(v) : {};
          mine().forEach(function (k) { if (!(k in o)) lput(k, null); });
          Object.keys(o).forEach(function (k) { if ((k === P || k.indexOf(P + '-') === 0 || EXTRA.indexOf(k) >= 0) && k !== P + '-key') lput(k, o[k]); });
          return Promise.resolve();
        },
        blank: function (v) { return !v || v === '{}'; } };
    },
    // Flashcards: localStorage, or IndexedDB ("db" in gtn-flashcards) with a small pointer in localStorage once decks are big
    'flashcards': function () {
      var u = lsUnit('gtn-flashcards'), K = 'gtn-flashcards', BIG = 1500000;
      u.dbs = [K];
      u.read = function () {
        var v = lget(K), p = null;
        if (v && v.length < 100) try { p = JSON.parse(v); } catch (e) {}
        if (p && p.idb) return idb(K, 's', null, 'readonly', function (s) { return s.get('db'); }).then(function (x) { return typeof x === 'string' ? x : null; }, function () { return null; });
        return Promise.resolve(v);
      };
      u.write = function (v) {
        if (v == null || v.length < BIG) { lput(K, v); return Promise.resolve(); }
        return idb(K, 's', null, 'readwrite', function (s) { return s.put(v, 'db'); }).then(function () { lput(K, JSON.stringify({ idb: true, t: Date.now() })); });
      };
      return u;
    },
    // Online notepad: tabs in IndexedDB ("session" in gtn-notepad); a localStorage copy is newer when present
    'online-notepad': function () {
      var K = 'gtn-notepad';
      return { id: K, keys: [K], dbs: [K], pre: false,
        read: function () {
          var v = lget(K); if (v) return Promise.resolve(v);
          return idb(K, 's', null, 'readonly', function (s) { return s.get('session'); }).then(function (o) { return o ? JSON.stringify(o) : null; }, function () { return null; });
        },
        write: function (v) {
          return idb(K, 's', null, 'readwrite', function (s) { return v == null ? s.delete('session') : s.put(JSON.parse(v), 'session'); })
            .then(function () { lput(K, null); }, function () { lput(K, v); });
        },
        blank: function (v) { return jsonBlank(v, function (o) { return !o || !o.tabs || o.tabs.every(function (t) { return !t.text; }); }); } };
    },
    // Whiteboard: every board is a record in IndexedDB (gtn-online-whiteboard / boards). Only shapes, lines and text: no pictures.
    'online-whiteboard': function () {
      var K = 'gtn-online-whiteboard', O = { keyPath: 'id' };
      return { id: 'idb.' + K, keys: [], dbs: [K], pre: false,
        read: function () {
          return idb(K, 'boards', O, 'readonly', function (s) { return s.getAll(); }).then(function (l) {
            return l && l.length ? JSON.stringify(l.sort(function (a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; })) : null;
          }, function () { return null; });
        },
        write: function (v) { return idb(K, 'boards', O, 'readwrite', function (s) { s.clear(); (v ? JSON.parse(v) : []).forEach(function (b) { s.put(b); }); }); },
        blank: function (v) { return jsonBlank(v, function (l) { return Array.isArray(l) && l.every(function (b) { return !(b.items || []).length; }); }); } };
    }
  };
  function unitsFor(slug) {
    if (!MAP[slug]) return [];
    if (SPECIAL[slug]) return [SPECIAL[slug]()];
    return MAP[slug].map(lsUnit);
  }

  // ---------- small helpers ----------
  function hash(s) { // cyrb53 and the length: a fingerprint, not security
    if (s == null) return '0';
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57, i, c;
    for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36) + '.' + s.length.toString(36);
  }
  function err(code) { var e = new Error(code); e.code = code; return e; }
  function timed(p, ms) {
    return new Promise(function (ok, no) {
      var t = setTimeout(function () { no(err('deadline-exceeded')); }, ms || 25000);
      p.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); no(e); });
    });
  }
  var enc = window.TextEncoder ? new TextEncoder() : null, dec = window.TextDecoder ? new TextDecoder() : null;
  function pipe(u8, T) { return new Response(new Blob([u8]).stream().pipeThrough(new T('gzip'))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function pack(str) {
    var raw = enc.encode(str);
    if (!window.CompressionStream || raw.length < 256) return Promise.resolve({ z: '', b: raw });
    return pipe(raw, CompressionStream).then(function (g) { return g.length < raw.length ? { z: 'gzip', b: g } : { z: '', b: raw }; }, function () { return { z: '', b: raw }; });
  }
  function unpack(z, u8) {
    if (!z) return Promise.resolve(dec.decode(u8));
    if (!window.DecompressionStream) return Promise.reject(err('unsupported'));
    return pipe(u8, DecompressionStream).then(function (b) { return dec.decode(b); });
  }
  function kb(n) { return n < 1024 ? n + ' bytes' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
  function ago(t) {
    var s = (t - Date.now()) / 1000, f = window.Intl && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }) : null;
    if (!f || !isFinite(s)) return '';
    var a = Math.abs(s);
    return a < 60 ? f.format(Math.round(s), 'second') : a < 3600 ? f.format(Math.round(s / 60), 'minute') : a < 86400 ? f.format(Math.round(s / 3600), 'hour') : f.format(Math.round(s / 86400), 'day');
  }
  function toast(t) { if (window.toast) window.toast(t); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  var cssOn = false;
  function css() {
    if (cssOn || !SRC) return; cssOn = true;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = SRC.replace(/toolsync\.js(\?.*)?$/, 'toolsync.css') + (VER ? '?v=' + VER : '');
    document.head.appendChild(l);
  }

  // ---------- account ----------
  var uid = null, units = [], byId = {}, watchKeys = {}, watchDbs = {};
  function db() { return window.GTNAuth && GTNAuth.db ? GTNAuth.db() : null; }
  function col() { return db().collection('users').doc(uid).collection('tools'); }
  function FBlob() { return window.firebase.firestore.Blob; }
  function metaKey() { return 'gtnSync~' + uid; }
  function meta() { try { return JSON.parse(lget(metaKey())) || {}; } catch (e) { return {}; } }
  function setMeta(id, h) { var m = meta(); if (h == null) delete m[id]; else m[id] = h; try { lput(metaKey(), JSON.stringify(m)); } catch (e) {} }
  function offKey() { return 'gtnSyncOff~' + uid; }
  function cachedOff() { return lget(offKey()) === '1'; }
  function readSettings() {
    return timed(col().doc('_settings').get()).then(function (s) {
      var off = !!(s.exists && s.data().off);
      try { lput(offKey(), off ? '1' : null); } catch (e) {}
      return off;
    });
  }
  function writeSettings(off) {
    try { lput(offKey(), off ? '1' : null); } catch (e) {}
    return timed(col().doc('_settings').set({ off: off, at: Date.now() }));
  }
  function fetchHead(u) { return timed(col().doc(u.id).get()).then(function (s) { return s.exists ? s.data() : null; }); }
  function fetchBody(u, head, retry) {
    if (!head || head.del) return Promise.resolve(null);
    var n = +head.n || 1, jobs = [Promise.resolve(head.d)];
    for (var i = 1; i < n; i++) jobs.push(timed(col().doc(u.id + '~' + i).get()).then(function (s) { return s.exists ? s.data().d : null; }));
    return Promise.all(jobs).then(function (parts) {
      if (parts.some(function (p) { return !p; })) throw err('torn');
      var arrs = parts.map(function (p) { return p.toUint8Array(); }), len = 0, off = 0;
      arrs.forEach(function (a) { len += a.length; });
      var all = new Uint8Array(len); arrs.forEach(function (a) { all.set(a, off); off += a.length; });
      return unpack(head.z, all);
    }).then(function (str) {
      if (hash(str) !== head.h) throw err('torn');
      return str;
    }).catch(function (e) { // another device was saving at the same moment: read once more
      if (e.code !== 'torn' || retry) throw e;
      return fetchHead(u).then(function (h2) { return fetchBody(u, h2, true); });
    });
  }
  // Save one unit. expect: the account's fingerprint this device last knew; anything else there means another device saved meanwhile.
  function upload(u, expect) {
    if (expect === undefined) expect = meta()[u.id];
    return u.read().then(function (v) {
      var h = hash(v);
      return (v == null ? Promise.resolve(null) : pack(v)).then(function (pk) {
        if (pk && pk.b.length > MAX) throw err('too-big');
        var ref = col().doc(u.id);
        return timed(db().runTransaction(function (t) {
          return t.get(ref).then(function (snap) {
            var c = snap.exists ? snap.data() : null, i;
            if (c && c.h === h) return;
            if (c && c.h !== expect) throw err('gtn-conflict');
            var n = pk ? Math.max(1, Math.ceil(pk.b.length / CHUNK)) : 0, old = c ? (+c.n || 0) : 0;
            for (i = 1; i < n; i++) t.set(col().doc(u.id + '~' + i), { d: FBlob().fromUint8Array(pk.b.slice(i * CHUNK, (i + 1) * CHUNK)) });
            for (i = Math.max(n, 1); i < old; i++) t.delete(col().doc(u.id + '~' + i));
            t.set(ref, { h: h, n: n, z: pk ? pk.z : '', bytes: pk ? pk.b.length : 0, chars: v ? v.length : 0, at: Date.now(), tool: SLUG, del: v == null,
              d: pk ? FBlob().fromUint8Array(pk.b.slice(0, CHUNK)) : null });
          });
        }), 60000).then(function () { setMeta(u.id, h); });
      });
    });
  }

  // ---------- watching the tool's own saves ----------
  var frozen = false; // true from taking the account's copy until the page reloads: the tool's late saves must not undo it
  var watching = false;
  function watch() {
    if (watching) return; watching = true;
    SP.setItem = function (k) {
      var u = this === ls && active && watchKeys[k];
      if (u && frozen) return;
      var r = origSet.apply(this, arguments);
      if (u) touched(u);
      return r;
    };
    SP.removeItem = function (k) {
      var u = this === ls && active && watchKeys[k];
      if (u && frozen) return;
      var r = origRemove.apply(this, arguments);
      if (u) touched(u);
      return r;
    };
    if (window.IDBObjectStore) ['put', 'add', 'delete', 'clear'].forEach(function (m) {
      var o = IDBObjectStore.prototype[m];
      IDBObjectStore.prototype[m] = function () {
        var u = null, t = this.transaction;
        try { u = !quiet && active && watchDbs[t.db.name]; } catch (e) {}
        var r = o.apply(this, arguments);
        if (u && frozen) { try { t.abort(); } catch (e) {} }
        else if (u) t.addEventListener('complete', function () { touched(u); });
        return r;
      };
    });
  }

  // ---------- state ----------
  var checkedOnce = false, active = false, checking = false, dirty = {}, timer = 0, busy = null, again = false, conflicts = [], lastErr = '', needReload = false, retryIn = 10000, hiddenAt = 0, offlineWait = false;
  function touched(u) {
    if (!active) return;
    dirty[u.id] = 1; status();
    if (!checking) schedule(3000);
  }
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(flush, ms); }
  function inConflict(id) { return conflicts.some(function (c) { return c.u.id === id; }); }
  function flush() {
    clearTimeout(timer);
    if (!active || checking || frozen) return Promise.resolve();
    if (busy) { again = true; return busy; }
    var ids = Object.keys(dirty).filter(function (id) { return byId[id] && !inConflict(id); });
    if (!ids.length) return Promise.resolve();
    if (!navigator.onLine) { offlineWait = true; status(); return Promise.resolve(); }
    ids.forEach(function (id) { delete dirty[id]; });
    busy = Promise.all(ids.map(function (id) {
      return upload(byId[id]).then(function () { lastErr = ''; retryIn = 10000; }, function (e) { return failed(byId[id], e); });
    })).then(function () {
      busy = null; status();
      if (again || Object.keys(dirty).length) { again = false; schedule(1500); }
    });
    status();
    return busy;
  }
  function failed(u, e) {
    var c = (e && e.code) || '';
    if (!active) return;
    if (c === 'gtn-conflict') return check([u]); // another device saved meanwhile: compare again
    if (c === 'too-big') { lastErr = 'big'; return; }
    dirty[u.id] = 1;
    if (c === 'permission-denied' || c === 'unauthenticated') { lastErr = 'denied'; return; }
    if (c === 'unsupported') { lastErr = 'error'; return; }
    lastErr = navigator.onLine ? 'error' : ''; offlineWait = !navigator.onLine;
    var wait = retryIn; retryIn = Math.min(retryIn * 2, 300000);
    setTimeout(function () { if (active) flush(); }, wait);
  }

  // Compare this device with the account for the given units, then act.
  function check(list) {
    list = list || units;
    if (!active || !list.length) return Promise.resolve();
    if (!navigator.onLine) { offlineWait = true; status(); return Promise.resolve(); }
    checking = true; status();
    // A tool may save at start-up (defaults, tidied data). Until the visitor does something, changes made since the page
    // started count as start-up saves, but only in the first comparison of the page and within 20 seconds of opening it.
    var P = window.gtnSyncPre, noAct = !!P && !P.act && !checkedOnce && performance.now() < 20000, M = meta();
    checkedOnce = true;
    return Promise.all(list.map(function (u) {
      return Promise.all([u.read(), fetchHead(u)]).then(function (r) {
        var v = r[0], c = r[1], hl = hash(v), m = M[u.id], ch = c ? c.h : null;
        var pre = P && u.pre ? (u.keys[0] in P.v ? P.v[u.keys[0]] : null) : undefined;
        var blank = v == null || u.blank(v) || (noAct && pre === null); // nothing made here yet (a tool's own start-up save does not count)
        var clean = m != null && (hl === m || (noAct && pre != null && hash(pre) === m)); // unchanged here since the last sync
        if (ch === hl) { setMeta(u.id, hl); return null; }
        if (!c) return blank ? null : { u: u, a: 'up' };
        if (m != null && ch === m) return { u: u, a: 'up' };
        if (blank || clean) return { u: u, a: 'take', c: c };
        return { u: u, a: 'both', c: c, v: v };
      });
    })).then(function (res) {
      checking = false; offlineWait = false; retryIn = 10000;
      if (lastErr === 'error') lastErr = '';
      res = res.filter(Boolean);
      res.forEach(function (x) { if (x.a === 'up') dirty[x.u.id] = 1; });
      var take = res.filter(function (x) { return x.a === 'take'; }), both = res.filter(function (x) { return x.a === 'both'; });
      if (both.length) return conflict(both, take);
      if (take.length) return takeAccount(take);
      status(); return flush();
    }, function (e) {
      checking = false;
      var c = (e && e.code) || '';
      if (c === 'permission-denied' || c === 'unauthenticated') lastErr = 'denied';
      else if (!navigator.onLine || c === 'unavailable' || c === 'deadline-exceeded') { offlineWait = true; if (navigator.onLine) setTimeout(function () { if (active && offlineWait) check(); }, 30000); }
      else lastErr = 'error';
      status();
    });
  }
  // Use the account's copy: write it here, then reload the page once so the tool starts from it.
  function takeAccount(list) {
    return Promise.all(list.map(function (x) { return x.body !== undefined ? x : fetchBody(x.u, x.c).then(function (b) { x.body = b; return x; }); })).then(function () {
      frozen = true; clearTimeout(timer);
      return Promise.all(list.map(function (x) { return x.u.write(x.body).then(function () { setMeta(x.u.id, x.c.h); delete dirty[x.u.id]; }); }));
    }).then(function () { reloadOnce(list.map(function (x) { return x.c.h; }).join()); }, function (e) { frozen = false; lastErr = (e && e.code) === 'unsupported' ? 'error' : lastErr; status(); });
  }
  // Guarded against loops: no second reload for the same account copy, and at most 3 reloads of a page within 30 seconds.
  function reloadOnce(h) {
    var k = 'gtnSyncReload', here = location.pathname + location.search, g = null, now = Date.now();
    try { g = JSON.parse(sessionStorage.getItem(k)); } catch (e) {}
    var recent = g && g.p === here && now - g.t < 30000;
    if (!(recent && (g.h === h || g.n >= 3))) {
      try { sessionStorage.setItem(k, JSON.stringify({ p: here, t: recent ? g.t : now, n: recent ? g.n + 1 : 1, h: h })); location.reload(); return; } catch (e) {}
    }
    needReload = true; status(); // reloaded a moment ago already: never loop, ask instead
    toast('Newer data came from your account. Reload the page to see it.');
  }

  // ---------- both changed: keep both and ask ----------
  function backup(rec) {
    return idb('gtn-toolsync', 'backups', { autoIncrement: true }, 'readwrite', function (s) { return s.add(rec); }).then(trimBackups).catch(function () {
      try { lput('gtnSyncBackup:' + rec.id, JSON.stringify(rec)); } catch (e) {} // no IndexedDB: localStorage, if it fits
    });
  }
  function allBackups() {
    return idb('gtn-toolsync', 'backups', { autoIncrement: true }, 'readonly', function (s) { return s.getAll(); }).then(function (l) { return l || []; }, function () { return []; });
  }
  function trimBackups() { // keep the newest 12
    return idb('gtn-toolsync', 'backups', { autoIncrement: true }, 'readwrite', function (s) {
      var q = s.getAllKeys(); q.onsuccess = function () { var keys = q.result || []; keys.slice(0, Math.max(0, keys.length - 12)).forEach(function (k) { s.delete(k); }); };
    });
  }
  function download(name, text) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
  }
  var dlg = null, pendingTake = [];
  function conflict(both, take) {
    pendingTake = take || [];
    return Promise.all(both.map(function (x) { return fetchBody(x.u, x.c).then(function (b) { x.body = b; return x; }); })).then(function () {
      conflicts = both;
      return Promise.all(both.map(function (x) { return backup({ id: x.u.id, tool: SLUG, at: Date.now(), device: x.v, account: x.body, accountAt: x.c.at || 0 }); }));
    }).then(function () { status(); ask(); }, function () { lastErr = 'error'; status(); });
  }
  function toolName() { var h = document.querySelector('.page-title'); return h ? h.textContent.trim() : document.title.split(/ [-|–] /)[0]; }
  function ask() {
    if (!conflicts.length) return;
    css();
    if (!dlg) {
      dlg = el('dialog', 'ts-dlg'); dlg.setAttribute('aria-labelledby', 'tsDlgT');
      dlg.innerHTML = '<h2 id="tsDlgT">Which copy do you want to keep?</h2><p class="ts-lead"></p><div class="ts-cmp"><div><b>This device</b><small id="tsDev"></small></div><div><b>Your account</b><small id="tsAcc"></small></div></div>' +
        '<p class="ts-small">Nothing is lost: both copies are kept as a backup on this device. You can download them in Settings, Account and data.</p>' +
        '<div class="ts-btns"><button type="button" class="btn" data-c="device">Use this device’s data</button><button type="button" class="btn ghost" data-c="account">Use the account’s data</button></div>' +
        '<div class="ts-more"><button type="button" class="linkbtn" data-c="dl">Download both copies</button><button type="button" class="linkbtn" data-c="later">Decide later</button></div>';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) {
        var b = e.target.closest('[data-c]'); if (!b) return;
        var c = b.getAttribute('data-c');
        if (c === 'dl') return download('gettoolnest-' + SLUG + '-both-copies.json', JSON.stringify(conflicts.map(function (x) { return { data: x.u.id, thisDevice: x.v, account: x.body }; }), null, 1));
        close(); if (c === 'later') { status(); return; }
        choose(c);
      });
      dlg.addEventListener('cancel', function () { setTimeout(status, 0); });
    }
    var dev = 0, acc = 0, at = 0;
    conflicts.forEach(function (x) { dev += (x.v || '').length; acc += (x.body || '').length; at = Math.max(at, x.c.at || 0); });
    dlg.querySelector('.ts-lead').textContent = 'Your data in ' + toolName() + ' was changed on this device and also in your account (on another device) since they were last in step. Choose the copy to keep. The other copy is replaced.';
    dlg.querySelector('#tsDev').textContent = kb(dev) + ' · changed here';
    dlg.querySelector('#tsAcc').textContent = kb(acc) + (at ? ' · saved ' + ago(at) : '');
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
    var f = dlg.querySelector('[data-c="device"]'); if (f) f.focus();
  }
  function close() { if (dlg && dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } }
  function choose(c) {
    var list = conflicts; conflicts = [];
    if (c === 'account') {
      takeAccount(list.concat(pendingTake)); pendingTake = [];
      return;
    }
    // this device: save it over the account's copy (which is kept in the backup)
    status();
    Promise.all(list.map(function (x) {
      return upload(x.u, x.c.h).then(function () { toast('Saved this device’s data to your account.'); }, function (e) { return failed(x.u, e); });
    })).then(function () {
      if (pendingTake.length) { var t = pendingTake; pendingTake = []; return takeAccount(t); }
      status(); return flush();
    });
  }

  // ---------- the status chip ----------
  var chip = null, safeTxt = null, safeOld = '';
  var TEXT = { ok: 'Saved to your account ✓', saving: 'Saving…', offline: 'Offline, will sync later', conflict: 'Choose which data to keep', error: 'Not saved to your account right now. It is safe on this device.',
    denied: 'Your account could not save this. It is safe on this device.', big: 'Too big for your account. It stays on this device.', reload: 'New data from your account. Reload' };
  var TITLE = { ok: 'What you keep in this tool is saved to your account and appears on every device where you sign in.', saving: 'Saving your changes to your account.',
    offline: 'No internet. Your changes are saved on this device and go to your account when you are back online.', conflict: 'This device and your account both changed. Choose which copy to keep.',
    error: 'Saving to your account did not work. It will try again.', denied: 'Your account does not allow saving tool data yet.', big: 'This tool’s data is larger than 8 MB after compression.', reload: 'Reload the page to see the data from your account.' };
  function state() {
    if (needReload) return 'reload';
    if (conflicts.length) return 'conflict';
    if (!navigator.onLine || offlineWait) return 'offline';
    if (lastErr === 'denied' || lastErr === 'big') return lastErr;
    if (checking || busy || Object.keys(dirty).length) return 'saving';
    if (lastErr) return 'error';
    return 'ok';
  }
  function status() {
    if (!active || !units.length) { if (chip) chip.hidden = true; return; }
    css();
    if (!chip) {
      chip = el('div', 'ts-row');
      var b = el('button', 'ts-chip'); b.type = 'button'; b.innerHTML = '<span class="ts-ic" aria-hidden="true"></span><span class="ts-tx"></span>';
      chip.appendChild(b);
      if (NOTE[SLUG]) chip.appendChild(el('span', 'ts-note', NOTE[SLUG]));
      b.addEventListener('click', function () {
        var s = state();
        if (s === 'conflict') return ask();
        if (s === 'reload') return location.reload();
        if (s === 'error' || s === 'offline') { flush(); if (s === 'offline') return toast(TITLE.offline); }
        if (window.openSettings && !root.hasAttribute('data-appmode')) { openSettings(); var t = document.getElementById('tsSet'); if (t) setTimeout(function () { t.scrollIntoView({ block: 'center' }); }, 60); }
        else toast(TITLE[s]);
      });
      var head = document.querySelector('.tool-head'), acts = head && head.querySelector('.head-actions');
      if (acts) acts.insertAdjacentElement('afterend', chip); else if (head) head.appendChild(chip);
      else { var c = document.querySelector('.content') || document.querySelector('main') || document.body; c.insertBefore(chip, c.firstChild); }
      var safe = document.querySelector('p.safe');
      if (safe) for (var n = safe.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && /Nothing is uploaded/.test(n.nodeValue)) { safeTxt = n; safeOld = n.nodeValue; }
    }
    var s = state();
    chip.hidden = false;
    chip.firstChild.setAttribute('data-s', s);
    chip.querySelector('.ts-tx').textContent = TEXT[s];
    chip.firstChild.title = TITLE[s];
    if (safeTxt) safeTxt.nodeValue = 'Runs on your device. Files are never uploaded; what you keep in this tool is also saved to your account.';
  }

  // ---------- start and stop ----------
  function begin() {
    units = unitsFor(SLUG); byId = {}; watchKeys = {}; watchDbs = {};
    units.forEach(function (u) { byId[u.id] = u; u.keys.forEach(function (k) { watchKeys[k] = u; }); u.dbs.forEach(function (d) { watchDbs[d] = u; }); });
    if (!units.length || !enc || !db()) return;
    active = true; watch(); status();
    if (!navigator.onLine) { offlineWait = true; status(); return; }
    checking = true; status();
    readSettings().then(function (off) {
      checking = false;
      if (off) { stop(); return; }
      return check();
    }, function (e) {
      checking = false;
      if (cachedOff()) { stop(); return; }
      var c = (e && e.code) || '';
      if (c === 'permission-denied' || c === 'unauthenticated') lastErr = 'denied'; else offlineWait = true;
      status();
    });
  }
  function stop() {
    active = false; checking = false; clearTimeout(timer); dirty = {}; conflicts = []; close(); lastErr = ''; offlineWait = false;
    if (chip) chip.hidden = true;
    if (safeTxt) safeTxt.nodeValue = safeOld;
  }
  function setUser(u) {
    var id = u ? u.uid : null;
    if (id === uid) return;
    stop(); uid = id;
    if (uid && !cachedOff()) begin(); else if (uid) { units = unitsFor(SLUG); readSettings().then(function (off) { if (!off && uid === id) begin(); }, function () {}); }
    settings();
  }
  window.addEventListener('online', function () { if (!active) return; offlineWait = false; status(); if (lastErr === 'denied') return; check(); });
  window.addEventListener('offline', function () { if (active) status(); });
  window.addEventListener('pagehide', function () { if (active && Object.keys(dirty).length) flush(); });
  document.addEventListener('visibilitychange', function () {
    if (!active) return;
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); if (Object.keys(dirty).length) flush(); return; }
    // back on this tab after a while: another device may have saved something new
    if (hiddenAt && Date.now() - hiddenAt > 60000 && !busy && !checking && !conflicts.length && !Object.keys(dirty).length) { hiddenAt = 0; check(); }
  });

  // ---------- Settings, Account and data: "Save tool data to my account" ----------
  function settings() {
    var sec = document.getElementById('set-account');
    if (!sec) return;
    var box = document.getElementById('tsSet');
    if (!box) {
      box = el('div'); box.id = 'tsSet';
      box.innerHTML = '<h4>Tool data</h4><label class="tog"><input type="checkbox" id="tsOn"><i></i><span><b>Save tool data to my account</b><small>Lists, logs, notes and drafts you keep in tools such as Cash book, Habit tracker, Grocery list and Notepad appear on every device where you sign in. Files and receipt photos stay on this device.</small></span></label>' +
        '<p class="setnote" id="tsInfo"></p><div class="setbtns"><button type="button" class="btn ghost" id="tsBk" hidden>Download backups</button><button type="button" class="btn ghost" id="tsBkDel" hidden>Delete backups</button><button type="button" class="btn ghost danger" id="tsDel">Delete my tool data from my account</button></div>';
      var h4s = sec.querySelectorAll('h4'), at = h4s.length ? h4s[0] : null;
      if (at) sec.insertBefore(box, at); else sec.appendChild(box);
      box.querySelector('#tsOn').addEventListener('change', function () {
        var on = this.checked, cb = this;
        if (!uid) return;
        writeSettings(!on).then(function () {
          if (on) { toast('Tool data will be saved to your account.'); if (!active) begin(); }
          else { stop(); toast('Tool data is no longer saved to your account. What is there already stays until you delete it.'); }
        }, function () { cb.checked = !on; try { lput(offKey(), on ? '1' : null); } catch (e) {} toast('Could not change this now. Check your internet and try again.'); });
      });
      box.querySelector('#tsDel').addEventListener('click', function () {
        if (!uid || !window.GTNAuth || !GTNAuth.deleteToolData) return;
        if (!confirm('Delete the tool data saved in your account? It is removed from your account straight away, and saving tool data is switched off. What is saved on this device stays.')) return;
        var me = uid; stop();
        GTNAuth.deleteToolData().then(function () {
          try { lput('gtnSync~' + me, null); lput('gtnSyncOff~' + me, '1'); } catch (e) {}
          settings(); toast('Your tool data was deleted from your account.');
        }, function (e) { alert(e.message || 'Could not delete it now. Check your internet and try again.'); if (!cachedOff()) begin(); });
      });
      box.querySelector('#tsBk').addEventListener('click', function () {
        allBackups().then(function (l) { download('gettoolnest-tool-data-backups.json', JSON.stringify(l, null, 1)); });
      });
      box.querySelector('#tsBkDel').addEventListener('click', function () {
        if (!confirm('Delete the backups kept on this device?')) return;
        idb('gtn-toolsync', 'backups', { autoIncrement: true }, 'readwrite', function (s) { s.clear(); }).then(settings, settings);
      });
    }
    box.hidden = !uid;
    if (!uid) return;
    box.querySelector('#tsOn').checked = !cachedOff();
    box.querySelector('#tsInfo').textContent = active ? 'This tool’s data is being saved to your account.' : '';
    allBackups().then(function (l) {
      box.querySelector('#tsBk').hidden = box.querySelector('#tsBkDel').hidden = !l.length;
      if (l.length) box.querySelector('#tsInfo').textContent = (active ? 'This tool’s data is being saved to your account. ' : '') + l.length + (l.length === 1 ? ' backup' : ' backups') + ' from a choice between two copies kept on this device.';
    });
    var sb = document.getElementById('setBox'); // Settings is open (it shows just after this): ask the account for the switch
    setTimeout(function () { if (db() && uid && sb && sb.open) readSettings().then(function (off) { var cb = document.getElementById('tsOn'); if (cb && document.activeElement !== cb) cb.checked = !off; }, function () {}); }, 0);
  }

  window.GTNToolSync = {
    user: setUser,
    settings: settings,
    stop: stop,
    flush: function () { return active ? flush() : Promise.resolve(); },
    // for tests and support: what this page does
    info: function () { return { active: active, state: active ? state() : 'off', units: units.map(function (u) { return u.id; }), dirty: Object.keys(dirty), conflicts: conflicts.length, uid: uid }; }
  };
  setUser(window.GTNAuth && GTNAuth.user ? GTNAuth.user() : null);
})();
