// Personal features, loaded (deferred) on every page:
//  - achievements and streaks: counted only on this device (localStorage "gtnBadges"), never sent anywhere;
//    off with Settings > Privacy > Achievements and streaks (pref "badges")
//  - the voice search button in the home page search box and the Ctrl K search dialog (code in personal-voice.js, loaded on press)
//  - My space on the home page for returning visitors (code in personal-dash.js, loaded only when needed)
(function () {
  var root = document.documentElement, REL = root.getAttribute('data-rel') || '', SLUG = root.getAttribute('data-slug') || '';
  var me = document.currentScript, V = ((me && me.getAttribute('data-v')) || '').split(','); // versions of personal.css, personal-dash.js, personal-voice.js
  var APP = root.hasAttribute('data-appmode');
  var KEY = 'gtnBadges';
  function prefs() { try { return window.Prefs ? Prefs.get() : {}; } catch (e) { return {}; } }
  function on() { return prefs().badges !== false; }
  function calm() { return root.hasAttribute('data-calm') || root.hasAttribute('data-lite') || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function tool(s) { var T = window.TOOLS || []; for (var i = 0; i < T.length; i++) if (T[i][0] === s) return T[i]; return null; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- lazy files ----------
  var cssP = null, jsP = {};
  function css() {
    if (!cssP) cssP = new Promise(function (ok) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = REL + 'assets/personal.css?v=' + (V[0] || '1');
      l.onload = l.onerror = function () { ok(); }; document.head.appendChild(l);
    });
    return cssP;
  }
  function js(name, v) {
    if (!jsP[name]) jsP[name] = new Promise(function (ok, fail) {
      var s = document.createElement('script'); s.src = REL + 'assets/' + name + '?v=' + (v || '1');
      s.onload = function () { ok(); }; s.onerror = function () { jsP[name] = null; fail(new Error('load')); }; document.head.appendChild(s);
    });
    return jsP[name];
  }

  // ---------- achievements: local counters ----------
  function dayNum(d) { d = d || new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function load() {
    var s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    s = s && typeof s === 'object' ? s : {};
    ['c', 'tools', 'cats', 'langs', 'flags', 'got'].forEach(function (k) { if (!s[k] || typeof s[k] !== 'object') s[k] = {}; });
    if (!Array.isArray(s.days)) s.days = [];
    s.streak = +s.streak || 0; s.best = +s.best || 0;
    return s;
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function n(s, k) { return +s.c[k] || 0; }
  function cnt(o) { return Object.keys(o).length; }
  var NCATS = (function () { var c = {}; (window.TOOLS || []).forEach(function (t) { c[t[2]] = 1; }); return cnt(c) || 11; })();
  // [id, emoji, name, how to get it, progress(s) -> [have, need]]
  var DEFS = [
    ['hello', '👋', 'Hello there', 'Open your first tool.', function (s) { return [n(s, 'open'), 1]; }],
    ['curious', '🧭', 'Curious mind', 'Use 5 different tools.', function (s) { return [cnt(s.tools), 5]; }],
    ['explorer', '🗺️', 'Explorer', 'Use 25 different tools.', function (s) { return [cnt(s.tools), 25]; }],
    ['trail', '🏔️', 'Trailblazer', 'Use 100 different tools.', function (s) { return [cnt(s.tools), 100]; }],
    ['regular', '☕', 'Regular', 'Open tools 100 times.', function (s) { return [n(s, 'open'), 100]; }],
    ['jack', '🧰', 'Jack of all trades', 'Use tools from 5 different categories.', function (s) { return [cnt(s.cats), 5]; }],
    ['allround', '🌈', 'All-rounder', 'Use a tool from every category.', function (s) { return [cnt(s.cats), NCATS]; }],
    ['firstdl', '📥', 'First download', 'Save a file made by a tool.', function (s) { return [n(s, 'dl'), 1]; }],
    ['dlhero', '📦', 'Download hero', 'Save 25 files.', function (s) { return [n(s, 'dl'), 25]; }],
    ['copy', '📋', 'Copy that', 'Copy a result.', function (s) { return [n(s, 'copy'), 1]; }],
    ['copycat', '🐱', 'Copycat', 'Copy 25 results.', function (s) { return [n(s, 'copy'), 25]; }],
    ['pdfpro', '📄', 'PDF Pro', 'Do 10 PDF actions (save or copy in a PDF tool).', function (s) { return [n(s, 'pdf'), 10]; }],
    ['imgwiz', '🖼️', 'Image wizard', 'Do 10 image actions (save or copy in an image tool).', function (s) { return [n(s, 'img'), 10]; }],
    ['roll', '🔥', 'On a roll', 'Visit 3 days in a row.', function (s) { return [s.best, 3]; }],
    ['week', '📅', '7-day streak', 'Visit 7 days in a row.', function (s) { return [s.best, 7]; }],
    ['month', '🏆', 'Unstoppable', 'Visit 30 days in a row.', function (s) { return [s.best, 30]; }],
    ['friend', '🤝', 'Old friend', 'Visit on 30 different days.', function (s) { return [s.days.length, 30]; }],
    ['owl', '🦉', 'Night owl', 'Use the site between midnight and 5 am.', function (s) { return [s.flags.night ? 1 : 0, 1]; }],
    ['bird', '🐦', 'Early bird', 'Use the site between 5 and 7 in the morning.', function (s) { return [s.flags.early ? 1 : 0, 1]; }],
    ['weekend', '🏖️', 'Weekend warrior', 'Use the site on a Saturday and a Sunday.', function (s) { return [(s.flags.sat ? 1 : 0) + (s.flags.sun ? 1 : 0), 2]; }],
    ['polyglot', '🌍', 'Polyglot', 'Use the site in 3 languages.', function (s) { return [cnt(s.langs), 3]; }],
    ['voice', '🎙️', 'Say the word', 'Search by voice.', function (s) { return [n(s, 'voice'), 1]; }],
    ['collector', '⭐', 'Collector', 'Pin 5 tools.', function (s) { return [Math.min(5, +s.pins || 0), 5]; }],
    ['dark', '🌙', 'Dark side', 'Use the dark theme.', function (s) { return [s.flags.dark ? 1 : 0, 1]; }],
    ['home', '🏡', 'Make yourself at home', 'Add a widget to My space.', function (s) { return [n(s, 'widget'), 1]; }]
  ];
  var queue = [], showing = false;
  function check(s) {
    var fresh = [];
    DEFS.forEach(function (d) { if (s.got[d[0]]) return; var p = d[4](s); if (p[0] >= p[1]) { s.got[d[0]] = Date.now(); fresh.push(d); } });
    return fresh;
  }
  function record(fn) {
    if (!on()) return;
    var s = load(); fn(s);
    var fresh = check(s); save(s);
    if (fresh.length) { queue = queue.concat(fresh); next(); }
    document.dispatchEvent(new CustomEvent('gtn:badges'));
  }
  // one event: open, dl, copy, voice, widget (+ the category of the tool on this page)
  function event(kind) {
    record(function (s) {
      s.c[kind] = n(s, kind) + 1;
      var t = tool(SLUG);
      if (t && (kind === 'dl' || kind === 'copy')) {
        if (t[2] === 'PDF tools') s.c.pdf = n(s, 'pdf') + 1;
        if (t[2] === 'Image tools') s.c.img = n(s, 'img') + 1;
      }
    });
  }
  // the visit itself: day streak, time of day, language, theme, the tool on this page
  function visit() {
    record(function (s) {
      var now = new Date(), d = dayNum(now), h = now.getHours(), wd = now.getDay();
      if (s.days.indexOf(d) === -1) {
        var last = s.days.length ? s.days[s.days.length - 1] : null;
        s.streak = last === d - 1 ? s.streak + 1 : 1;
        s.days.push(d); if (s.days.length > 400) s.days = s.days.slice(-400);
      }
      s.best = Math.max(s.best, s.streak);
      if (h < 5) s.flags.night = 1; else if (h < 7) s.flags.early = 1;
      if (wd === 6) s.flags.sat = 1; if (wd === 0) s.flags.sun = 1;
      if (root.getAttribute('data-theme') === 'dark') s.flags.dark = 1;
      var lang = 'en'; try { lang = localStorage.getItem('lang') || 'en'; } catch (e) {}
      s.langs[lang] = 1;
      try { s.pins = Store.read().favs.length; } catch (e) {}
      if (!s.seeded) { // tools used before badges existed count too
        s.seeded = 1; try { Store.read().recent.forEach(function (x) { var t = tool(x); if (t) { s.tools[x] = 1; s.cats[t[2]] = 1; } }); } catch (e) {}
      }
      var t = tool(SLUG);
      if (t) { s.c.open = n(s, 'open') + 1; s.tools[SLUG] = 1; s.cats[t[2]] = 1; }
    });
  }
  // current streak, shown on My space: 0 when the last visit was before yesterday
  function streakNow(s) { s = s || load(); var last = s.days[s.days.length - 1]; return last != null && last >= dayNum() - 1 ? s.streak : 0; }

  // ---------- counting downloads and copies, wherever the tools do them ----------
  var lastDl = 0;
  function dl() { var t = Date.now(); if (t - lastDl < 300) return; lastDl = t; event('dl'); } // a zip of many files is one download
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[download]');
    if (a && a.getAttribute('href')) dl();
  }, true);
  try { // tools often make a link that is never added to the page and click it
    var click0 = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { try { if (this.hasAttribute('download') && !this.isConnected) dl(); } catch (e) {} return click0.apply(this, arguments); };
  } catch (e) {}
  var lastCopy = 0;
  function copied() { var t = Date.now(); if (t - lastCopy < 300) return; lastCopy = t; event('copy'); }
  document.addEventListener('copy', copied, true);
  try {
    var cb = navigator.clipboard;
    if (cb && cb.writeText) { var w0 = cb.writeText.bind(cb); cb.writeText = function () { copied(); return w0.apply(null, arguments); }; }
    if (cb && cb.write) { var w1 = cb.write.bind(cb); cb.write = function () { copied(); return w1.apply(null, arguments); }; }
  } catch (e) {}
  document.addEventListener('gtn:change', function () {
    var p = 0; try { p = Store.read().favs.length; } catch (e) {}
    var s = load(); if ((+s.pins || 0) !== p) record(function (x) { x.pins = p; });
  });

  // ---------- celebrations: a small card, with confetti when Celebrations are on and motion is allowed ----------
  function next() {
    if (showing || !queue.length) return;
    var p = prefs();
    if (p.toasts === false) { queue = []; return; } // pop-up messages are off: badges are kept quietly
    showing = true;
    var d = queue.shift(), more = queue.length;
    css().then(function () {
      var box = document.createElement('div');
      box.className = 'pz-cele'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
      box.innerHTML = '<span class="pz-medal" aria-hidden="true">' + d[1] + '</span><span class="pz-ctext"><small>Badge unlocked' + (more ? ' · ' + more + ' more' : '') + '</small><b></b><span></span></span><button type="button" class="pz-csee" data-badges>See</button><button type="button" class="pz-cx" aria-label="Close">×</button>';
      box.querySelector('b').textContent = d[2]; box.querySelector('.pz-ctext > span').textContent = d[3];
      if (p.confetti !== false && !calm()) {
        var COL = ['#ef476f', '#ffd23f', '#06d6a0', '#4cc9f0', '#ff8c42', '#9b5de5'], f = document.createElement('span'); f.className = 'pz-conf'; f.setAttribute('aria-hidden', 'true');
        for (var i = 0; i < 22; i++) { var b = document.createElement('i'); b.style.cssText = '--x:' + (Math.random() * 100).toFixed(1) + '%;--d:' + (Math.random() * .5).toFixed(2) + 's;--r:' + Math.round(Math.random() * 720 - 360) + 'deg;--h:' + Math.round(40 + Math.random() * 70) + 'px;background:' + COL[i % COL.length]; f.appendChild(b); }
        box.appendChild(f); box.classList.add('party');
      }
      var host = document.querySelector('dialog[open]') || document.body; // a modal dialog would hide anything outside it
      host.appendChild(box);
      var done = function () { if (!box.isConnected) return; box.remove(); showing = false; setTimeout(next, 250); };
      box.querySelector('.pz-cx').addEventListener('click', done);
      box.querySelector('.pz-csee').addEventListener('click', done);
      setTimeout(done, 5200);
    });
  }

  // ---------- "My badges" dialog, from the account menu, My space or /#my-badges ----------
  var dlg = null;
  function fmtDate(t) { try { return new Date(t).toLocaleDateString(navigator.language || 'en', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } }
  function paintBadges() {
    if (!dlg) return;
    var s = load(), got = DEFS.filter(function (d) { return s.got[d[0]]; }).length, isOn = on();
    dlg.querySelector('.pz-bsum').innerHTML = isOn
      ? '<span><b class="notranslate" translate="no">' + got + '/' + DEFS.length + '</b> badges</span><span><b class="notranslate" translate="no">' + streakNow(s) + '</b> day streak</span><span><b class="notranslate" translate="no">' + s.best + '</b> best streak</span><span><b class="notranslate" translate="no">' + cnt(s.tools) + '</b> tools used</span><span><b class="notranslate" translate="no">' + s.days.length + '</b> days visited</span>'
      : '<span>Achievements are off. Nothing is being counted.</span>';
    dlg.querySelector('.pz-bon').hidden = isOn;
    dlg.querySelector('.pz-boff').hidden = !isOn;
    var grid = dlg.querySelector('.pz-bgrid'); grid.innerHTML = '';
    DEFS.forEach(function (d) {
      var p = d[4](s), have = Math.min(p[0], p[1]), at = s.got[d[0]], li = document.createElement('li');
      li.className = 'pz-badge' + (at ? ' got' : '');
      li.innerHTML = '<span class="pz-bi" aria-hidden="true">' + d[1] + '</span><b></b><small></small>' + (at ? '<em class="notranslate" translate="no">' + esc(fmtDate(at)) + '</em>' : '<span class="pz-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + p[1] + '" aria-valuenow="' + have + '"><i style="width:' + Math.round(have / p[1] * 100) + '%"></i></span><em class="notranslate" translate="no">' + have + ' / ' + p[1] + '</em>');
      li.querySelector('b').textContent = d[2]; li.querySelector('small').textContent = d[3];
      if (!at) li.setAttribute('aria-label', d[2] + ', locked: ' + d[3]);
      grid.appendChild(li);
    });
  }
  function openBadges() {
    css().then(function () {
      if (!dlg) {
        dlg = document.createElement('dialog'); dlg.className = 'palette pz-bdlg'; dlg.id = 'myBadges'; dlg.setAttribute('aria-labelledby', 'pzBT');
        dlg.innerHTML = '<button class="x" type="button" aria-label="Close">×</button><h2 id="pzBT"><span aria-hidden="true">🏅</span> My badges</h2>' +
          '<p class="pz-bsum"></p><ul class="pz-bgrid"></ul>' +
          '<p class="setnote pz-bpriv">Your badges and streaks are counted only on this device. Nothing is sent anywhere, not even to your account.</p>' +
          '<div class="setbtns"><button type="button" class="btn pz-bon">Turn achievements on</button><button type="button" class="btn ghost pz-boff">Turn off</button><button type="button" class="btn ghost danger pz-breset">Reset badges</button></div>';
        document.body.appendChild(dlg);
        dlg.querySelector('.x').addEventListener('click', function () { dlg.close(); });
        dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
        dlg.querySelector('.pz-bon').addEventListener('click', function () { Prefs.set('badges', true); if (window.refreshSettings) refreshSettings(); visit(); paintBadges(); });
        dlg.querySelector('.pz-boff').addEventListener('click', function () { Prefs.set('badges', false); if (window.refreshSettings) refreshSettings(); paintBadges(); if (window.toast) toast('Achievements are off. Turn them on again here or in Settings.'); });
        dlg.querySelector('.pz-breset').addEventListener('click', function () {
          if (!confirm('Remove all your badges and streaks from this device?')) return;
          try { localStorage.removeItem(KEY); } catch (e) {}
          if (on()) visit(); paintBadges(); document.dispatchEvent(new CustomEvent('gtn:badges'));
        });
      }
      paintBadges();
      if (!dlg.open && dlg.showModal) dlg.showModal();
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-badges]'); if (!b) return;
    e.preventDefault();
    var m = document.getElementById('acctMenu'); if (m && m.contains(b)) { m.hidden = true; var ab = document.getElementById('authBtn'); if (ab) ab.setAttribute('aria-expanded', 'false'); }
    openBadges();
  });

  // ---------- voice search button ----------
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var VOICE = !!SR && !/GetToolNestApp/.test(navigator.userAgent); // the Android app's WebView has no speech service
  function addMic(input) {
    var f = input && input.closest('.finder'); if (!f || f.querySelector('.pz-mic')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pz-mic'; b.hidden = true; b.setAttribute('aria-label', 'Search by voice'); b.title = 'Search by voice';
    b.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/></svg>';
    input.insertAdjacentElement('afterend', b);
    css().then(function () { b.hidden = false; f.classList.add('pz-hasmic'); });
    b.addEventListener('click', function () {
      if (window.GTNVoice) return GTNVoice.toggle(input, b);
      b.disabled = true;
      Promise.all([css(), js('personal-voice.js', V[2])]).then(function () { b.disabled = false; GTNVoice.toggle(input, b); }, function () { b.disabled = false; if (window.toast) toast('Voice search could not load. Check your connection.'); });
    });
  }

  // ---------- start ----------
  window.GTNPersonal = { event: event, open: openBadges, css: css, defs: DEFS, state: load, streak: streakNow, on: on };
  function start() {
    visit();
    if (VOICE) { addMic(document.getElementById('toolSearch')); addMic(document.getElementById('palInput')); }
    if (location.hash === '#my-badges') openBadges();
    // My space: the home page, for someone who has pinned or used tools before, or set it up
    var hero = document.querySelector('.hero2');
    if (hero && !SLUG && !APP) {
      var want = function () {
        var o = {}; try { o = Store.read(); } catch (e) {}
        return o.favs && o.favs.length || o.recent && o.recent.length || o.my && Array.isArray(o.my.w) && o.my.w.length || load().days.length > 1;
      };
      var go = function () { if (window.GTNMySpace) return; Promise.all([css(), js('personal-dash.js', V[1])]).then(function () { if (window.GTNMySpace) GTNMySpace.mount(hero); }, function () {}); };
      if (want()) go(); else document.addEventListener('gtn:change', function h() { if (want()) { document.removeEventListener('gtn:change', h); go(); } });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
