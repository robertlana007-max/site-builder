// Older app installs (Windows 1.0, Android 1.0) open the plain website. Send them to the app interface, which
// also tells them a newer version is ready. Tools shown inside the app interface run in frames and are not moved.
(function () {
  try {
    if (window.top !== window || /\/appshell\//.test(location.pathname)) return;
    var o = null; try { o = JSON.parse(sessionStorage.getItem('gtnApp')); } catch (e) {}
    var m = /GetToolNestApp\/([0-9.]+)/.exec(navigator.userAgent), k = '', v = '';
    if (m) { k = 'android'; v = m[1]; }
    else if (window.__TAURI_INTERNALS__ || window.isTauri) { k = 'win'; v = o && o.k === 'win' && o.v ? o.v : '1.0.0'; }
    if (!k) return;
    var base = (document.currentScript && document.currentScript.src) ? new URL('..', document.currentScript.src).pathname : '/';
    location.replace(base + 'appshell/?app=' + k + '&v=' + encodeURIComponent(v) + (o && o.k === k && o.nu ? '&nu=1' : '')); // nu: the Windows app updates itself
  } catch (e) {}
})();
// Shared behaviour for every page. Loaded in <head> (not deferred) because the
// tool scripts further down the page call these helpers as they run.
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  // App mode: the page is shown inside the app shell (/appshell/, used by the Windows and Android apps) or opened
  // with ?app=1. Only the tool itself shows; the shell gives the header, search and navigation (see style.css).
  var APPMODE = /[?&]app=1(&|$)/.test(location.search);
  if (!APPMODE && window.top !== window) { try { APPMODE = /^\/appshell\//.test(window.parent.location.pathname); } catch (e) {} }
  if (APPMODE) {
    root.setAttribute('data-appmode', '');
    // the shell's shortcuts (Ctrl K search, Ctrl W close tab, Ctrl Tab ...) work while a tool has the focus
    document.addEventListener('keydown', function (e) {
      try { var sh = window.parent !== window && window.parent.GTNShell; if (sh && sh.key && sh.key(e)) { e.preventDefault(); e.stopImmediatePropagation(); } } catch (x) {}
    }, true);
  }
  var REL = root.getAttribute('data-rel') || '';
  var SLUG = root.getAttribute('data-slug') || '';
  // toolsync: on a tool page of a visitor signed in on this device, note the tools' saved data as it was before the tool's own
  // start-up code ran, and when the visitor first does something, so assets/toolsync.js can tell start-up saves from real changes.
  if (SLUG) try {
    if (localStorage.getItem('gtnSignedIn')) {
      var tsPre = window.gtnSyncPre = { v: {}, act: 0 }, tsK;
      for (var tsI = 0; tsI < localStorage.length; tsI++) { tsK = localStorage.key(tsI); if (/^gtn[-A-Z]/.test(tsK) && !/^gtnS(ync|ignedIn)/.test(tsK)) tsPre.v[tsK] = localStorage.getItem(tsK); }
      ['pointerdown', 'keydown', 'input', 'drop', 'paste'].forEach(function (e) { addEventListener(e, function () { if (!tsPre.act) tsPre.act = Date.now(); }, true); });
    }
  } catch (e) {}
  var calmOS = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, calm = calmOS;
  var darkOS = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;

  // ---------- visitor preferences (Settings). Stored with the rest of the saved state, so they sync with an account. ----------
  var ACCENTS = { blue: '#2563eb', violet: '#7c3aed', green: '#059669', teal: '#0d9488', orange: '#ea580c', pink: '#db2777', red: '#dc2626', gray: '#475569' };
  var PREF = { theme: 'light', accent: 'blue', size: 'm', density: 'comfy', corners: 'round', tiles: true, desc: true, newtab: false, motion: true, rememberInputs: true, rememberRecent: true, confetti: true,
    toasts: true, sounds: true, font: 'system', lineh: 'normal', width: 'standard', cards: 'border', icons: 'color', bgstyle: 'plain', sticky: true,
    contrast: false, gray: false, underline: false, bigtargets: false, focus: false, letters: false,
    popular: true, welcome: true, sections: true, homecat: '', order: 'cat',
    toolbar: true, guides: true, related: true, units: 'metric', imgfmt: 'auto', quality: 'auto', pdfres: 'auto',
    numfmt: 'en-US', decimals: 'auto', shortcuts: true, lite: false,
    badges: true, // personal: badges = achievements and streaks (assets/personal.js)
    festive: true, // festivals: festival and season looks (assets/festivals.js)
    lang: '', gtpages: true }; // i18n: site language (synced) and "Also translate the tool pages with Google Translate
  var P = PREF;
  // attribute on <html> for every on/off or choice setting that only changes the look
  var LOOK = { font: 'font', lineh: 'lineh', width: 'width', cards: 'cards', icons: 'icons', bgstyle: 'bg' };
  var FLAGS = { contrast: 'contrast', gray: 'gray', underline: 'underline', bigtargets: 'bigtargets', focus: 'focus', letters: 'letters' };
  var OFFS = { sticky: 'nosticky', popular: 'nopopular', welcome: 'nowelcome', sections: 'nosections', toolbar: 'notoolbar', guides: 'noguides', related: 'norelated', festive: 'nofest' }; // nofest: festivals.js
  function rawState() { try { return JSON.parse(localStorage.getItem('gtn1')) || {}; } catch (e) { return {}; } }
  function prefsOf(o) {
    var p = {}, src = (o && o.prefs && typeof o.prefs === 'object') ? o.prefs : {}, k;
    for (k in PREF) p[k] = (k in src && typeof src[k] === typeof PREF[k]) ? src[k] : PREF[k];
    if (!(o && o.prefs && o.prefs.theme)) { try { var old = localStorage.getItem('theme'); if (old === 'dark' || old === 'light') p.theme = old; } catch (e) {} }
    return p;
  }
  window.applyPrefs = function (p) {
    p = p || prefsOf(rawState());
    var dark = p.theme === 'dark' || (p.theme === 'auto' && darkOS && darkOS.matches);
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    var c = ACCENTS[p.accent] || ACCENTS.blue, a = dark ? 'color-mix(in srgb, ' + c + ' 62%, #ffffff)' : c;
    root.style.setProperty('--accent', a);
    root.style.setProperty('--accent-soft', 'color-mix(in srgb, ' + a + ' 15%, var(--surface))');
    root.style.setProperty('--on-accent', dark ? '#0b1220' : '#ffffff');
    root.setAttribute('data-size', p.size); root.setAttribute('data-density', p.density); root.setAttribute('data-corners', p.corners);
    // Lite mode (for slow or costly data and low-end phones): no motion, no live tiles, no theme art and no web fonts.
    // It sets the same attributes as turning those off one by one, plus data-lite for the rest (style.css, themes.css).
    var lite = !!p.lite;
    root.toggleAttribute('data-lite', lite);
    root.toggleAttribute('data-notiles', !p.tiles || lite); root.toggleAttribute('data-nodesc', !p.desc);
    calm = calmOS || !p.motion || lite; root.toggleAttribute('data-calm', !p.motion || lite);
    var k;
    for (k in LOOK) root.setAttribute('data-' + LOOK[k], p[k]);
    for (k in FLAGS) root.toggleAttribute('data-' + FLAGS[k], !!p[k]);
    for (k in OFFS) root.toggleAttribute('data-' + OFFS[k], !p[k]);
    P = p;
    loadFonts();
    return p;
  };
  // Tool pages name their Google heading font in <meta name="gtn-font"> and call this right after it. The font is only
  // requested when Lite mode is off, so in Lite mode nothing is downloaded from Google Fonts. Called again by applyPrefs,
  // so turning Lite off brings the font back without a reload.
  function loadFonts() {
    if (root.hasAttribute('data-lite') || document.getElementById('gtnFont')) return;
    var m = document.querySelector('meta[name="gtn-font"]'); if (!m) return;
    var pc = document.createElement('link'); pc.rel = 'preconnect'; pc.href = 'https://fonts.gstatic.com'; pc.crossOrigin = '';
    var l = document.createElement('link'); l.id = 'gtnFont'; l.rel = 'stylesheet'; l.href = m.content;
    document.head.appendChild(pc); document.head.appendChild(l);
  }
  window.gtnFonts = loadFonts;
  applyPrefs();
  if (darkOS && darkOS.addEventListener) darkOS.addEventListener('change', function () { if (prefsOf(rawState()).theme === 'auto') applyPrefs(); });
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---------- language: the page is translated in place by Google Translate, loaded only when asked for ----------
  var LANG = 'en';
  try { LANG = prefsOf(rawState()).lang || localStorage.getItem('lang') || 'en'; } catch (e) {} // i18n: the synced choice first
  window.GTNLang = LANG; // i18n: read by assets/i18n.js
  function langCookie(code) {
    var host = location.hostname.replace(/^www\./, ''), tail = code ? '' : ';expires=Thu, 01 Jan 1970 00:00:00 GMT';
    var v = 'googtrans=' + (code ? '/en/' + code : '') + tail + ';path=/';
    document.cookie = v;
    if (host.indexOf('.') !== -1) document.cookie = v + ';domain=.' + host;
  }
  window.setLang = function (code) {
    try { localStorage.setItem('lang', code); } catch (e) {}
    try { if (window.Prefs) Prefs.set('lang', code); } catch (e) {} // i18n: remembered and synced like other settings
    langCookie(code === 'en' ? '' : code);
    location.reload();
  };
  if (LANG !== 'en') {
    langCookie(LANG);
    if (/^(ar|ur|fa|he|iw|ps|sd)$/.test(LANG)) root.setAttribute('dir', 'rtl');
    window.gtInit = function () { new google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false }, 'gt'); };
  }

  // ---------- helpers used by the tools ----------
  window.$ = function (id) { return document.getElementById(id); };
  window.fmtBytes = function (n) {
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  };
  // A decimal comma typed into a number box ("70,5") is read by Chrome as a thousands separator (705) when the
  // browser language writes decimals with a dot, so the visitor silently gets a 10x answer. Type a dot instead.
  document.addEventListener('beforeinput', function (e) {
    var t = e.target;
    if (e.data !== ',' || !t || t.type !== 'number' || t.readOnly) return;
    try { if ((1.5).toLocaleString(navigator.language) !== '1.5') return; } catch (x) { return; }
    e.preventDefault(); document.execCommand('insertText', false, '.');
  }, true);
  window.fmtNum = function (n, d) {
    var max = d == null ? (P.decimals === 'auto' ? 2 : +P.decimals) : d;
    return Number(n).toLocaleString(P.numfmt || 'en-US', { minimumFractionDigits: Math.min(d || 0, max), maximumFractionDigits: max });
  };
  window.copyText = function (text, btn) {
    var done = function () {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = 'Copied!'; burst(btn);
      setTimeout(function () { btn.textContent = old; }, 1200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {});
    } else {
      var t = document.createElement('textarea');
      t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      t.remove();
    }
  };
  // Wire a drop zone to a hidden <input type=file>; calls onFile(file).
  window.setupDrop = function (dropId, inputId, onFile) {
    var drop = $(dropId), input = $(inputId);
    drop.addEventListener('click', function () { input.click(); });
    drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', function () { if (input.files[0]) onFile(input.files[0]); });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { var f = e.dataTransfer.files[0]; if (f) onFile(f); });
  };
  window.loadImage = function (file, cb) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () { cb(img); URL.revokeObjectURL(url); };
    img.onerror = function () { cb(null); URL.revokeObjectURL(url); };
    img.src = url;
  };

  // ---------- small delights ----------
  var COLORS = ['#ef476f', '#ffd23f', '#06d6a0', '#4cc9f0', '#ff8c42'];
  window.burst = function (el) {
    if (calm || !el || !el.animate || !read().prefs.confetti) return;
    var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    for (var i = 0; i < 14; i++) {
      var b = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
      b.className = 'bit'; b.style.left = x + 'px'; b.style.top = y + 'px';
      b.style.background = COLORS[i % COLORS.length];
      document.body.appendChild(b);
      b.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: 'translate(' + (Math.cos(a) * d - 4) + 'px,' + (Math.sin(a) * d + 30) + 'px) rotate(' + (Math.random() * 540 - 270) + 'deg) scale(.4)', opacity: 0 }],
        { duration: 650 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = (function (n) { return function () { n.remove(); }; })(b);
    }
  };
  var toastTimer;
  window.toast = function (text) {
    var t = $('toast'); if (!t || !P.toasts) return;
    t.hidden = true; void t.offsetWidth; // restart the entrance animation
    t.textContent = text; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2400);
  };

  // ---------- saved state: pinned tools, recent tools, calculator settings ----------
  var KEY = 'gtn1';
  function read() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    return { favs: Array.isArray(o.favs) ? o.favs : [], recent: Array.isArray(o.recent) ? o.recent : [], inputs: o.inputs && typeof o.inputs === 'object' ? o.inputs : {}, prefs: prefsOf(o), t: +o.t || 0,
      my: o.my && typeof o.my === 'object' ? o.my : {} }; // personal: My space layout (assets/personal-dash.js), synced like pins
  }
  function write(o, quiet) {
    if (!quiet) o.t = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
    if (!quiet) document.dispatchEvent(new CustomEvent('gtn:change'));
  }
  var Store = window.Store = {
    read: read,
    replace: function (o) { write(o, true); applyPrefs(prefsOf(o)); paint(); if (window.refreshSettings) refreshSettings(); }, // used by cloud sync; does not echo a change event
    isFav: function (s) { return read().favs.indexOf(s) !== -1; },
    toggleFav: function (s) {
      var o = read(), i = o.favs.indexOf(s);
      if (i === -1) o.favs.unshift(s); else o.favs.splice(i, 1);
      write(o); paint();
      return i === -1;
    },
    save: function (o) { write(o); paint(); } // personal: My space saves pin order and its layout (synced)
  };
  window.Prefs = {
    get: function () { return read().prefs; },
    set: function (k, v) { var o = read(); o.prefs[k] = v; write(o); applyPrefs(o.prefs); if (k === 'theme') { try { localStorage.setItem('theme', v); } catch (e) {} } return o.prefs; },
    reset: function () { var o = read(); o.prefs = prefsOf({ prefs: { theme: 'light' } }); write(o); applyPrefs(o.prefs); try { localStorage.removeItem('theme'); } catch (e) {} }
  };
  function tool(slug) { var T = window.TOOLS || []; for (var i = 0; i < T.length; i++) if (T[i][0] === slug) return T[i]; return null; }
  function chip(t, saved) {
    var a = document.createElement('a'), dot = document.createElement('i');
    a.className = 'chip'; a.href = REL + t[0] + '/'; a.style.setProperty('--c', t[3]);
    a.appendChild(dot); a.appendChild(document.createTextNode(t[1]));
    if (saved) { var em = document.createElement('em'); em.textContent = 'saved'; a.title = 'Your last numbers are saved here'; a.appendChild(em); }
    return a;
  }
  function fill(box, slugs) {
    if (!box) return 0;
    box.innerHTML = '';
    var n = 0;
    var mem = read().inputs;
    slugs.forEach(function (s) { var t = tool(s); if (t) { box.appendChild(chip(t, !!mem[s])); n++; } });
    return n;
  }
  // Reflect saved state in whatever this page has: stars, pin button, "my tools" lists.
  function paint() {
    var o = read();
    document.querySelectorAll('.star').forEach(function (b) { b.setAttribute('aria-pressed', o.favs.indexOf(b.dataset.slug) !== -1); });
    var pin = $('pinBtn');
    if (pin) { var on = o.favs.indexOf(SLUG) !== -1; pin.setAttribute('aria-pressed', on); pin.lastChild.textContent = on ? 'Pinned' : 'Pin this tool'; }
    var mine = $('mine');
    if (mine) {
      var a = fill($('minePins'), o.favs), b = fill($('mineRecent'), o.recent.slice(0, 8));
      $('minePinsBox').hidden = !a; $('mineRecentBox').hidden = !b; mine.hidden = !(a + b);
    }
    var side = $('sidePins');
    if (side) { var k = fill($('sidePinsList'), o.favs.filter(function (s) { return s !== SLUG; })); side.hidden = !k; }
  }

  // ---------- finder: instant tool search, used by the hero box and the Ctrl K palette ----------
  function finder(input, box, onPick) {
    var sel = 0, links = [];
    // Forgiving search: typos, other names (aliases from src/aliases.js) and other languages.
    function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[_\-–—/.,:;!?()"'’]+/g, ' ').replace(/\s+/g, ' ').trim(); }
    function dist(a, b, max) { // Damerau-Levenshtein with early exit
      var la = a.length, lb = b.length; if (Math.abs(la - lb) > max) return max + 1;
      var prev2 = null, prev = [], cur, i, j;
      for (j = 0; j <= lb; j++) prev[j] = j;
      for (i = 1; i <= la; i++) {
        cur = [i]; var best = i;
        for (j = 1; j <= lb; j++) {
          var c = a[i - 1] === b[j - 1] ? 0 : 1;
          cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + c);
          if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
          if (cur[j] < best) best = cur[j];
        }
        if (best > max) return max + 1;
        prev2 = prev; prev = cur;
      }
      return prev[lb];
    }
    var STOP = {}; ('i im me my mine we our you your a an the to of for in on at by with from into onto and or but is are was be can could would should will do does did how what which where why want wants need needs like please help some any this that these those it its online free tool tools app website site way easy quick quickly best simple just get let') .split(' ').forEach(function (w) { STOP[w] = 1; });
    // Everyday task words → words used in tool names (more come from src/aliases when they load).
    var SYN = {
      smaller: ['compress', 'reduce'], small: ['compress'], shrink: ['compress', 'reduce'], reduce: ['compress'], lighter: ['compress'], kb: ['compress'], mb: ['compress'], size: ['resize', 'compress'],
      bigger: ['resize', 'upscale'], larger: ['resize', 'upscale'], enlarge: ['upscale', 'resize'], sharper: ['upscale'], clear: ['upscale'], blurry: ['upscale'],
      join: ['merge'], combine: ['merge'], together: ['merge'], attach: ['merge'], add: ['merge'], one: ['merge'],
      cut: ['trim', 'split', 'crop', 'cutter'], separate: ['split'], divide: ['split'], break: ['split'], extract: ['split', 'extract'],
      picture: ['image', 'photo'], pictures: ['image'], photo: ['image'], photos: ['image'], pic: ['image'], pics: ['image'], img: ['image'], selfie: ['image', 'photo'], jpeg: ['jpg'],
      words: ['text', 'word'], writing: ['text'], letters: ['text'], typed: ['text'],
      sound: ['audio', 'mp3'], song: ['audio', 'mp3'], music: ['audio', 'mp3'], voice: ['audio', 'voice'],
      film: ['video'], clip: ['video'], movie: ['video'], reel: ['video', 'vertical'],
      change: ['convert', 'converter'], turn: ['convert', 'converter'], transform: ['convert'], save: ['convert', 'download'],
      money: ['calculator', 'currency'], cost: ['calculator'], price: ['calculator'], interest: ['loan', 'interest'], tax: ['tax'],
      delete: ['remove'], erase: ['remove'], rid: ['remove'], background: ['background'], bg: ['background'],
      sign: ['signature', 'sign'], lock: ['protect'], password: ['protect', 'unlock', 'password'], open: ['unlock'], scan: ['scanner', 'ocr'], read: ['ocr', 'reader'],
      make: ['maker', 'generator', 'creator'], create: ['maker', 'generator'], build: ['maker', 'builder'], cv: ['resume'],
      count: ['counter'], timer: ['timer', 'countdown'], weight: ['bmi', 'weight'], fat: ['body fat', 'bmi']
    };
    function isStop(w) { return STOP[w] || (window.TOOL_STOP && window.TOOL_STOP[w]); }
    function synOf(w) { var x = (window.TOOL_SYNONYMS && window.TOOL_SYNONYMS[w]) || []; return (SYN[w] || []).concat(x); }
    var index = null, aliasState = 0;
    document.addEventListener('gtn:i18n', function () { index = null; }); // i18n: tool names were translated
    // Alias files (other names, typos, task phrases, other languages) load only when someone searches:
    // English core first, then the visitor's browser languages, the language of the script they type in,
    // and, if nothing matches, the remaining Latin-alphabet languages.
    var loaded = {}, pending = 0;
    function loadFile(name) {
      if (loaded[name]) return; loaded[name] = 1; pending++;
      var s = document.createElement('script'); s.src = REL + 'assets/aliases/' + name + '.js'; s.async = true;
      s.onload = s.onerror = function () { pending--; index = null; if (!pending && (document.activeElement === input || input.value)) render(); };
      document.head.appendChild(s);
    }
    var SCRIPTS = [[/[؀-ۿݐ-ݿ]/, ['ar', 'fa', 'ur', 'ps']], [/[ऀ-ॿ]/, ['hi', 'mr', 'ne']], [/[ঀ-৿]/, ['bn']], [/[਀-੿]/, ['pa']], [/[઀-૿]/, ['gu']], [/[஀-௿]/, ['ta']], [/[ఀ-౿]/, ['te']], [/[ಀ-೿]/, ['kn']], [/[ഀ-ൿ]/, ['ml']], [/[඀-෿]/, ['si']], [/[က-႟]/, ['my']], [/[฀-๿]/, ['th']], [/[ក-៿]/, ['km']], [/[຀-໿]/, ['lo']], [/[぀-ヿ]/, ['ja']], [/[一-鿿]/, ['zh', 'ja']], [/[가-힯ᄀ-ᇿ]/, ['ko']], [/[Ѐ-ӿ]/, ['ru', 'uk', 'bg', 'sr', 'kk', 'uz']], [/[Ͱ-Ͽ]/, ['el']], [/[ሀ-፿]/, ['am']]];
    var LATIN = 'es pt fr de it nl pl ro cs sk hu sv da no fi tr az uz id ms tl vi sw ha yo so zu hr hi ur'.split(' ');
    function loadAliases(q, needMore) {
      loadFile('core'); loadFile('list');
      (navigator.languages || [navigator.language || '']).forEach(function (l) { l = String(l).toLowerCase().split('-')[0]; if (l && l !== 'en') loadFile(l === 'nb' || l === 'nn' ? 'no' : l === 'fil' ? 'tl' : l); });
      for (var i = 0; i < SCRIPTS.length; i++) if (SCRIPTS[i][0].test(q)) SCRIPTS[i][1].forEach(loadFile);
      if (needMore && /[a-z]/.test(q)) LATIN.forEach(loadFile);
    }
    function build() {
      var AL = window.TOOL_ALIASES || {};
      index = (window.STUDIO_ENTRY ? [window.STUDIO_ENTRY] : []).concat(window.TOOLS || []).map(function (t) {
        if (AL[t[0]] && !t[5]) t = t.concat([AL[t[0]]]);
        var name = norm(t[1]), extra = norm(t[2] + ' ' + t[4] + ' ' + t[0]), alias = norm(t[5] || '');
        var toks = {}; (name + ' ' + extra + ' ' + alias).split(/[ |]+/).forEach(function (w) { if (w) toks[w] = 1; });
        return { t: t, name: name, nameToks: name.split(' '), all: name + ' ' + extra + ' ' + alias, flat: (name + '|' + alias.split('|').join('|')).replace(/ /g, ''), aliasList: (t[5] || '').split('|').map(norm), aliasCore: (t[5] || '').split('|').map(function (a) { return norm(a).split(' ').filter(function (x) { return x && !isStop(x); }).join(' '); }), toks: Object.keys(toks) };
      });
    }
    var dcache = {};
    function dfast(a, b, max) { var k = a + '\u0001' + b + '\u0001' + max; if (!(k in dcache)) dcache[k] = dist(a, b, max); return dcache[k]; }
    function wordScore(e, w) {
      var wide = /[^\x00-\x7f]/.test(w), best = 0, i, tk;
      for (i = 0; i < e.nameToks.length; i++) { tk = e.nameToks[i]; if (tk === w) return 6; if (tk.indexOf(w) === 0 && (w.length > 1 || wide)) best = Math.max(best, 5); }
      if (e.all.indexOf(w) !== -1 && (w.length > 2 || wide)) best = Math.max(best, e.name.indexOf(w) !== -1 ? 4 : 3);
      if (!best && w.length >= 5 && e.flat.indexOf(w) !== -1) best = 3; // words typed together, e.g. "mergepdf"
      if (!best && wide && w.length >= 2) { // e.g. Japanese "動画をmp3に": find known words inside it
        var hits = 0; for (var h = 0; h < e.toks.length; h++) { var tt = e.toks[h]; if (tt.length >= 2 && /[^\x00-\x7f]/.test(tt) && w.indexOf(tt) !== -1) hits += tt.length; }
        if (hits) best = Math.min(4, 1.5 + hits * 0.4);
      }
      if (best || w.length < 4) return best;
      var max = w.length >= 6 ? 2 : 1;
      for (i = 0; i < e.toks.length; i++) {
        tk = e.toks[i]; if (tk.length < 3) continue;
        if (dfast(w, tk, max) <= max) { best = Math.max(best, e.nameToks.indexOf(tk) !== -1 ? 2.5 : 2); }
        else if (tk.length > w.length && dfast(w, tk.slice(0, w.length), max) <= max) best = Math.max(best, 1.5); // typo while still typing
        if (best >= 2.5) break;
      }
      return best;
    }
    function rank(e, words, q, loose) {
      var core = words.join(' ');
      var score = 0, miss = 0;
      for (var i = 0; i < words.length; i++) {
        var s = wordScore(e, words[i]), alts = synOf(words[i]);
        for (var j = 0; j < alts.length && s < 4; j++) s = Math.max(s, wordScore(e, alts[j]) * 0.85);
        if (!s) miss++; score += s;
      }
      if (!score) return 0;
      if (!loose && miss > (words.length >= 3 ? Math.floor(words.length / 2) : 0)) return 0;
      if (e.name === q) score += 20; else if (e.name.indexOf(q) === 0) score += 8; else if (e.name.indexOf(q) !== -1) score += 5;
      for (var k = 0; k < e.aliasList.length; k++) {
        if (e.aliasList[k] && (e.aliasList[k] === q || e.aliasList[k].indexOf(q) === 0)) { score += e.aliasList[k] === q ? 12 : 4; break; }
        if (core && e.aliasCore[k] === core) { score += 10; break; }
      }
      return score - miss * 2;
    }
    function mark() { links.forEach(function (a, i) { a.classList.toggle('sel', i === sel); if (i === sel) a.scrollIntoView({ block: 'nearest' }); }); }
    function render() {
      var q = norm(input.value), all = q.split(' ').filter(Boolean), list, close = false;
      // Languages written without spaces (Chinese, Japanese, Thai, Lao, Khmer, Burmese): let the browser split the words.
      if (/[\u3040-\u30ff\u4e00-\u9fff\u0e00-\u0eff\u1780-\u17ff\u1000-\u109f]/.test(q) && window.Intl && Intl.Segmenter) {
        try {
          var seg = new Intl.Segmenter(/[\u3040-\u30ff]/.test(q) ? 'ja' : /[\u0e00-\u0e7f]/.test(q) ? 'th' : 'zh', { granularity: 'word' }), parts = [];
          all.forEach(function (w) { var it = seg.segment(w)[Symbol.iterator](), r; while (!(r = it.next()).done) { var x = r.value; if (x.isWordLike && !/^[\u3040-\u309f]$/.test(x.segment)) parts.push(x.segment); } });
          if (parts.length) all = parts;
        } catch (err) {}
      }
      if (Object.keys(dcache).length > 200000) dcache = {};
      // People often describe the job ("how do i make my photo smaller"): drop filler words, keep the meaning.
      var words = all.filter(function (w) { return !isStop(w); }); if (!words.length) words = all;
      if (words.length >= 3) { var core = words.filter(function (w) { return !/^(make|makes|making|made|create|change|turn)$/.test(w); }); if (core.length >= 2) words = core; }
      loadAliases(q, false);
      if (!index) build();
      function find(loose) { var r = index.map(function (e) { return [rank(e, words, q, loose), e.t]; }).filter(function (x) { return x[0] > 0; })
        .sort(function (a, b) { return b[0] - a[0]; }); input.gtnScores = r.slice(0, 3).map(function (x) { return x[0]; }); return r.slice(0, 8).map(function (x) { return x[1]; }); } // personal: voice search reads the scores
      if (!q) list = input.dataset.empty === 'all' ? (window.TOOLS || []).slice(0, 8) : [];
      else { list = find(false); if (!list.length) { loadAliases(q, true); list = find(true).slice(0, 5); close = list.length > 0; } }
      box.innerHTML = ''; links = []; sel = 0;
      if (close) { var h = document.createElement('p'); h.className = 'f-none'; h.textContent = 'No exact match for "' + input.value.trim() + '". Closest tools:'; box.appendChild(h); }
      list.forEach(function (t) {
        var a = document.createElement('a'), dot = document.createElement('i'), cat = document.createElement('small');
        a.className = 'f-item'; a.href = REL + t[0] + '/'; a.style.setProperty('--c', t[3]);
        cat.textContent = t[2]; a.appendChild(dot); a.appendChild(document.createTextNode(t[1])); a.appendChild(cat);
        box.appendChild(a); links.push(a);
      });
      if (q && !list.length) { var p = document.createElement('p'); p.className = 'f-none'; p.textContent = 'No tool matches "' + input.value.trim() + '".'; box.appendChild(p); }
      box.hidden = !q && !list.length;
      mark();
    }
    input.addEventListener('input', render);
    input.addEventListener('focus', render);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (links.length) { sel = (sel + (e.key === 'ArrowDown' ? 1 : links.length - 1)) % links.length; mark(); } }
      else if (e.key === 'Enter' && links[sel]) { e.preventDefault(); if (onPick && onPick(links[sel]) === false) return; location.href = links[sel].href; }
      else if (e.key === 'Escape' && !input.closest('dialog')) { input.value = ''; render(); input.blur(); }
    });
    return render;
  }
  window.GTNFinder = finder; // the app shell (src/appshell.html) uses the same search

  document.addEventListener('DOMContentLoaded', function () {
    // theme
    var themeBtn = $('themeBtn');
    if (themeBtn) themeBtn.addEventListener('click', function () {
      Prefs.set('theme', root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
      if (window.refreshSettings) refreshSettings();
    });

    // ---------- account menu and sign-in dialog ----------
    // The forms always work as forms; the actual sign-in is done by cloud.js (window.GTNAuth),
    // which is only present once the site owner has added a Firebase config.
    var authBtn = $('authBtn'), menu = $('acctMenu'), box = $('authBox'), tab = 'in';
    var A = function () { return window.GTNAuth && window.GTNAuth.on ? window.GTNAuth : null; };
    var NOT_ON = 'Accounts are being switched on for this site and are not ready yet. Your pinned tools and saved work are already kept on this device.';
    var say = function (t, ok) { var m = $('authMsg'); m.textContent = t || ''; m.className = 'authmsg' + (ok ? ' ok' : ''); };
    var setTab = function (t) {
      tab = t; var up = t === 'up';
      box.querySelectorAll('[role=tab]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === t); });
      $('authT').textContent = up ? 'Create your free account' : 'Welcome back';
      $('authSub').textContent = up ? 'It takes a few seconds. Your pinned tools and saved work will follow you to every device.' : 'Sign in to keep your pinned tools and saved work on every device.';
      $('gLabel').textContent = up ? 'Sign up with Google' : 'Continue with Google';
      $('nameRow').hidden = !up; $('authGo').textContent = up ? 'Create account' : 'Sign in';
      $('aPass').autocomplete = up ? 'new-password' : 'current-password'; $('aPass').placeholder = up ? 'At least 6 characters' : '';
      $('authForgot').hidden = up;
      $('authSwitch').innerHTML = up ? 'Already have an account? <button class="linkbtn" type="button" data-tab="in">Sign in</button>' : 'New here? <button class="linkbtn" type="button" data-tab="up">Create a free account</button>';
      say('');
    };
    var openBox = function (t) { menu.hidden = true; authBtn.setAttribute('aria-expanded', 'false'); setTab(t); if (box.showModal) box.showModal(); (t === 'up' ? $('aName') : $('aEmail')).focus(); };
    var done = function (text) { box.close(); toast(text); burst(authBtn); };
    var busy = function (on) { box.querySelectorAll('button, input').forEach(function (el) { el.disabled = on; }); };
    var attempt = function (job, okText) {
      var a = A(); if (!a) return say(NOT_ON);
      busy(true); say('Please wait…', true);
      job(a).then(function () { busy(false); done(okText); }, function (e) { busy(false); say(e.message); });
    };
    if (authBtn && box) {
      authBtn.addEventListener('click', function (e) { e.stopPropagation(); menu.hidden = !menu.hidden; authBtn.setAttribute('aria-expanded', !menu.hidden); });
      document.addEventListener('click', function (e) { if (!menu.hidden && !e.target.closest('#acctMenu')) { menu.hidden = true; authBtn.setAttribute('aria-expanded', 'false'); } });
      menu.addEventListener('click', function (e) {
        var b = e.target.closest('[data-auth]'); if (!b) return;
        if (b.dataset.auth === 'app') { e.stopPropagation(); menu.hidden = true; openApp(); return; }
        if (b.dataset.auth === 'set') { e.stopPropagation(); menu.hidden = true; openSettings(); return; }
        if (b.dataset.auth === 'lang') { e.stopPropagation(); menu.hidden = true; $('langMenu').hidden = false; return; }
        if (b.dataset.auth === 'out') { menu.hidden = true; var a = A(); if (a) a.signOut().then(function () { toast('Signed out. Your tools stay saved on this device.'); }); }
        else openBox(b.dataset.auth);
      });
      box.addEventListener('click', function (e) { var t = e.target.closest('[data-tab]'); if (t) setTab(t.dataset.tab); if (e.target === box) box.close(); });
      $('authClose').addEventListener('click', function () { box.close(); });
      $('authGoogle').addEventListener('click', function () { attempt(function (a) { return a.google(); }, 'Signed in. Your tools now follow you.'); });
      $('authForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var email = $('aEmail').value.trim(), pass = $('aPass').value, name = $('aName').value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say('Type your email address, for example name@gmail.com.');
        if (pass.length < 6) return say(tab === 'up' ? 'Choose a password with at least 6 characters.' : 'Type your password.');
        if (tab === 'up') attempt(function (a) { return a.signUp(name, email, pass); }, 'Account created. Welcome' + (name ? ', ' + name.split(' ')[0] : '') + '!');
        else attempt(function (a) { return a.signIn(email, pass); }, 'Signed in. Welcome back!');
      });
      $('authForgot').addEventListener('click', function () {
        var email = $('aEmail').value.trim(), a = A();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say('Type your email above first, then press this again.');
        if (!a) return say(NOT_ON);
        a.reset(email).then(function () { say('We sent a link to ' + email + '. Open it to choose a new password.', true); }, function (e) { say(e.message); });
      });
      // reflect who is signed in
      var show = function (u) {
        var nm = u ? (u.displayName || u.email || 'Account').split(' ')[0] : 'Sign in';
        $('authName').textContent = nm;
        authBtn.classList.toggle('in', !!u);
        $('acctOut').hidden = !!u; $('acctIn').hidden = !u;
        if (u) $('acctWho').textContent = 'Signed in as ' + (u.email || u.displayName);
        var note = $('mineNote'); if (note) note.textContent = u ? 'Synced to your account.' : 'Saved on this device. Sign in to keep it on every device.';
      };
      window.GTNAuth = window.GTNAuth || {};
      window.GTNAuth.onChange = show;
      if (A() && A().user()) show(A().user());
    }

    // ---------- the app: offline support and installing to the home screen ----------
    var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var deferred = null, appBox = $('appBox');
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      window.addEventListener('load', function () { navigator.serviceWorker.register(REL + 'sw.js').catch(function () {}); });
    }
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; appUi(); });
    window.addEventListener('appinstalled', function () { deferred = null; toast('Installed. Find GetToolNest on your home screen.'); appUi(); });
    var appUi = function () {
      if (!appBox) return;
      $('appDone').hidden = !standalone;
      $('appAndroid').hidden = standalone || !deferred;
      $('appIos').hidden = standalone || !ios;
      $('appOther').hidden = standalone || ios || !!deferred;
      var st = $('appState');
      var st2 = $('appState2');
      if (st2) st2.textContent = standalone ? 'You are using the app right now. 🎉' : deferred ? 'Your device can install the app in one tap.' : ios ? 'On iPhone and iPad: tap Share, then Add to Home Screen.' : '';
      if (st) st.textContent = standalone ? 'You are using the app right now.' : deferred ? 'This device can install the app in one tap.' : ios ? 'On iPhone and iPad, add it from Safari’s Share menu.' : 'Install it from your browser menu.';
    };
    window.openApp = function () { appUi(); if (appBox && appBox.showModal) appBox.showModal(); };
    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-install]')) return;
      if (deferred) { deferred.prompt(); deferred.userChoice.then(function () { deferred = null; appUi(); }); }
      else openApp();
    });
    if (appBox) { $('appClose').addEventListener('click', function () { appBox.close(); }); appBox.addEventListener('click', function (e) { if (e.target === appBox) appBox.close(); }); }
    if (standalone) root.setAttribute('data-app', '');
    // inside the Android app (a WebView): Google blocks its sign-in there, the share sheet comes from Android, and there is nothing to install
    var inApp = /GetToolNestApp/.test(navigator.userAgent);
    if (inApp) { standalone = true; root.setAttribute('data-app', ''); root.setAttribute('data-android-app', ''); }
    // put the download that fits this device first
    var osName = inApp ? '' : /Android/.test(navigator.userAgent) ? 'android' : ios ? 'ios' : /Windows/.test(navigator.userAgent) ? 'windows' : 'mac';
    var mine = document.querySelector('.dl-card[data-os="' + osName + '"]');
    if (mine) { mine.classList.add('yours'); mine.parentNode.insertBefore(mine, mine.parentNode.firstChild); }
    appUi();
    // a small banner on phones, once, until the visitor installs or closes it
    var bar = $('appBar'), hush = 0;
    try { hush = +localStorage.getItem('appBarHush') || 0; } catch (e) {}
    var phone = window.matchMedia && matchMedia('(max-width: 760px)').matches;
    if (bar && phone && !standalone && Date.now() > hush && !/\/app\/$/.test(location.pathname)) {
      setTimeout(function () { bar.hidden = false; }, 2500);
      $('appBarX').addEventListener('click', function () { bar.hidden = true; try { localStorage.setItem('appBarHush', Date.now() + 14 * 864e5); } catch (e) {} });
    }

    // ---------- Lite mode: suggested once, when the browser says the connection is slow or Data Saver is on ----------
    (function () {
      var c = navigator.connection;
      if (!c || APPMODE || /\/appshell\//.test(location.pathname) || P.lite) return;
      if (!(c.saveData || /^(slow-)?2g$/.test(c.effectiveType || ''))) return;
      try { if (localStorage.getItem('gtnLiteAsked')) return; localStorage.setItem('gtnLiteAsked', String(Date.now())); } catch (e) { return; }
      var lb = document.createElement('div');
      lb.className = 'appbar litebar'; lb.id = 'liteBar'; lb.setAttribute('role', 'region'); lb.setAttribute('aria-label', 'Lite mode');
      lb.innerHTML = '<span><b>Slow or costly connection?</b><small>Lite mode loads pages faster and uses less data. Every tool still works.</small></span><button type="button" class="btn" id="liteOn">Turn on</button><button type="button" class="x" id="liteX" aria-label="No thanks">×</button>';
      document.body.appendChild(lb);
      if (bar) bar.remove(); // one bar at a time
      $('liteOn').addEventListener('click', function () { Prefs.set('lite', true); lb.remove(); if (window.refreshSettings) refreshSettings(); toast('Lite mode is on. Turn it off any time in Settings.'); });
      $('liteX').addEventListener('click', function () { lb.remove(); });
    })();

    // ---------- settings dialog ----------
    var setBox = $('setBox');
    window.openSettings = function () { if (!setBox) return; refreshSettings(); if (setBox.showModal) setBox.showModal(); var f = setBox.querySelector('.setnav button'); if (f) f.focus(); }; // do not pop up the phone keyboard
    window.refreshSettings = function () {
      if (!setBox) return;
      var p = read().prefs;
      setBox.querySelectorAll('[data-pref]').forEach(function (g) {
        var k = g.dataset.pref;
        if (g.type === 'checkbox') g.checked = !!p[k];
        else if (g.tagName === 'SELECT') g.value = String(p[k]);
        else g.querySelectorAll('[data-v]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === String(p[k])); });
      });
      var u = window.GTNAuth && window.GTNAuth.user ? window.GTNAuth.user() : null;
      $('setAcct').textContent = u ? 'Signed in as ' + (u.email || u.displayName) + '. Your settings, pinned tools and saved work are kept in your account and follow you to every device.' : 'Not signed in. Your settings are saved on this device only. Sign in to keep them on every device.';
      $('setSignIn').hidden = !!u; $('setSignOut').hidden = !u; $('setNameRow').hidden = !u; $('setDelAcct').hidden = !u;
      if (u && document.activeElement !== $('setName')) $('setName').value = u.displayName || '';
      var o = read(); $('setCounts').textContent = o.favs.length + ' pinned · ' + o.recent.length + ' recent · ' + Object.keys(o.inputs).length + ' tools with saved entries';
      if ($('setLang')) $('setLang').value = LANG;
      if (window.GTNToolSync) GTNToolSync.settings(); else if (u && window.GTNAuth.toolsync) GTNAuth.toolsync(); // toolsync: "Save tool data to my account"
    };
    var newTab = function () {
      var on = read().prefs.newtab;
      document.querySelectorAll('a.t-link, a.live, .popular a, a.side-link, .chip').forEach(function (a) { if (on) { a.target = '_blank'; a.rel = 'noopener'; } else { a.removeAttribute('target'); } });
    };
    if (setBox) {
      setBox.addEventListener('click', function (e) {
        if (e.target === setBox) return setBox.close();
        var b = e.target.closest('[data-v]'), g = b && b.closest('[data-pref]');
        if (g) { Prefs.set(g.dataset.pref, b.dataset.v); refreshSettings(); toast('Saved'); }
      });
      setBox.querySelectorAll('select[data-pref]').forEach(function (c) {
        c.addEventListener('change', function () { Prefs.set(c.dataset.pref, c.value); toast('Saved'); });
      });
      // section links on the left, and the search box
      setBox.querySelectorAll('[data-go]').forEach(function (b) {
        b.addEventListener('click', function () {
          $('setFind').value = ''; findSetting();
          var sec = $('set-' + b.dataset.go); $('setBody').scrollTo({ top: sec.offsetTop - $('setBody').offsetTop - 4, behavior: calm ? 'auto' : 'smooth' });
          setBox.querySelectorAll('[data-go]').forEach(function (o) { o.setAttribute('aria-current', o === b); });
        });
      });
      $('setBody').addEventListener('scroll', function () {
        var top = $('setBody').scrollTop + 40, cur = null;
        setBox.querySelectorAll('[data-sec]').forEach(function (sec) { if (sec.offsetTop - $('setBody').offsetTop <= top) cur = sec.dataset.sec; });
        setBox.querySelectorAll('[data-go]').forEach(function (o) { o.setAttribute('aria-current', o.dataset.go === cur); });
      }, { passive: true });
      var findSetting = function () {
        var q = $('setFind').value.trim().toLowerCase(), any = false;
        setBox.querySelectorAll('[data-sec]').forEach(function (sec) {
          var items = sec.querySelectorAll('.row, .tog, .setbtns, .keys, .setnote, h4'), hit = !q || sec.querySelector('h3').textContent.toLowerCase().indexOf(q) !== -1;
          items.forEach(function (it) { var m = !q || hit || it.textContent.toLowerCase().indexOf(q) !== -1; it.classList.toggle('miss', !m); if (m) any = true; });
          sec.hidden = !!q && !hit && !sec.querySelector('.row:not(.miss), .tog:not(.miss), .setbtns:not(.miss)');
        });
        $('setNone').hidden = any || !q;
      };
      $('setFind').addEventListener('input', findSetting);
      $('setNameSave').addEventListener('click', function () {
        var a = window.GTNAuth, n = $('setName').value.trim();
        if (!n) return toast('Type your name first.');
        if (a && a.updateName) a.updateName(n).then(function () { toast('Name saved.'); refreshSettings(); }, function (e) { toast(e.message); });
      });
      $('setDelAcct').addEventListener('click', function () {
        var a = window.GTNAuth; if (!a || !a.deleteAccount) return;
        if (!confirm('Delete your account for good? Your pinned tools and saved work in the account are removed. What is saved on this device stays.')) return;
        a.deleteAccount().then(function () { refreshSettings(); toast('Your account was deleted.'); }, function (e) { alert(e.message); });
      });
      $('setClearPins').addEventListener('click', function () { var o = read(); o.favs = []; write(o); paint(); refreshSettings(); toast('All tools unpinned.'); });
      setBox.querySelectorAll('input[type=checkbox][data-pref]').forEach(function (c) {
        c.addEventListener('change', function () { Prefs.set(c.dataset.pref, c.checked); if (c.dataset.pref === 'newtab') newTab(); toast('Saved'); });
      });
      $('setClose').addEventListener('click', function () { setBox.close(); });
      if ($('setLang')) $('setLang').addEventListener('change', function () { setLang($('setLang').value); });
      $('setSignIn').addEventListener('click', function () { setBox.close(); var m = document.querySelector('#acctOut [data-auth="in"]'); if (m) m.click(); });
      $('setSignOut').addEventListener('click', function () { var a = window.GTNAuth; if (a && a.signOut) a.signOut().then(function () { refreshSettings(); toast('Signed out. Your tools stay saved on this device.'); }); });
      $('setExport').addEventListener('click', function () {
        var blob = new Blob([JSON.stringify(read(), null, 2)], { type: 'application/json' }), a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'gettoolnest-my-data.json'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      });
      $('setImportBtn').addEventListener('click', function () { $('setImport').click(); });
      $('setImport').addEventListener('change', function () {
        var f = this.files[0]; this.value = ''; if (!f) return;
        f.text().then(function (t) {
          var o = JSON.parse(t);
          if (!o || !Array.isArray(o.favs) || !Array.isArray(o.recent)) throw new Error();
          write({ favs: o.favs.filter(tool), recent: o.recent.filter(tool), inputs: o.inputs && typeof o.inputs === 'object' ? o.inputs : {}, prefs: prefsOf(o), my: o.my && typeof o.my === 'object' ? o.my : {} });
          applyPrefs(); paint(); refreshSettings(); newTab(); toast('Your data was imported.');
        }).catch(function () { toast('That file is not a GetToolNest data file.'); });
      });
      $('setClearInputs').addEventListener('click', function () { if (!confirm('Delete the numbers and text saved in every tool?')) return; var o = read(); o.inputs = {}; write(o); paint(); refreshSettings(); toast('Saved entries deleted.'); });
      $('setClearRecent').addEventListener('click', function () { var o = read(); o.recent = []; write(o); paint(); refreshSettings(); toast('History cleared.'); });
      $('setReset').addEventListener('click', function () { Prefs.reset(); refreshSettings(); newTab(); toast('Settings are back to normal.'); });
      $('setWipe').addEventListener('click', function () {
        if (!confirm('Delete everything this site saved on this device: settings, pinned tools, history and saved entries?')) return;
        write({ favs: [], recent: [], inputs: {}, prefs: prefsOf({ prefs: { theme: 'light' } }) });
        try { localStorage.removeItem('theme'); } catch (e) {}
        applyPrefs(); paint(); refreshSettings(); newTab(); toast('Everything was deleted from this device.');
      });
    }
    newTab();

    // palette
    var pal = $('palette'), palInput = $('palInput');
    if (pal && pal.showModal) {
      var renderPal = finder(palInput, $('palResults'));
      var open = function () { if (pal.open) return; palInput.value = ''; pal.showModal(); renderPal(); palInput.focus(); };
      $('palBtn').addEventListener('click', open);
      document.addEventListener('keydown', function (e) {
        var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || '')) || e.target.isContentEditable;
        if (!P.shortcuts) return;
        if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); open(); }
        else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(); }
      });
      pal.addEventListener('click', function (e) { if (e.target === pal) pal.close(); }); // click on the backdrop
    }
    var hero = $('toolSearch');
    if (hero) {
      finder(hero, $('heroResults'));
      var q = new URLSearchParams(location.search).get('q'); // site search from Google results: /?q=pdf
      if (q) { hero.value = q.slice(0, 80); hero.dispatchEvent(new Event('input')); hero.focus(); }
      document.addEventListener('click', function (e) { if (!e.target.closest('.finder')) $('heroResults').hidden = true; });
    }

    // category pills
    document.querySelectorAll('.pill').forEach(function (p) {
      p.addEventListener('click', function () {
        var cat = p.dataset.cat;
        document.querySelectorAll('.pill').forEach(function (o) { o.classList.toggle('on', o === p); o.setAttribute('aria-pressed', o === p); });
        document.querySelectorAll('.cat').forEach(function (s) { s.hidden = !!cat && s.dataset.cat !== cat; });
        document.querySelectorAll('.cat:not([hidden])').forEach(function (el) { el.classList.add('in'); });
      });
    });

    // home page order and starting category
    if (P.order === 'az' && document.querySelector('.cat .grid')) {
      var first = document.querySelector('.cat'), all = Array.prototype.slice.call(document.querySelectorAll('.cat .tool-card'));
      all.sort(function (a, b) { return a.textContent.localeCompare(b.textContent); }).forEach(function (c) { first.querySelector('.grid').appendChild(c); });
      document.querySelectorAll('.cat').forEach(function (s) { if (s !== first) s.hidden = true; });
      first.querySelector('.cat-title').firstChild.textContent = 'All tools, A to Z';
      var pills = document.querySelector('.pills'); if (pills) pills.hidden = true;
    } else if (P.homecat) {
      var startPill = document.querySelector('.pill[data-cat="' + P.homecat.replace(/"/g, '') + '"]'); if (startPill) startPill.click();
    }

    // stars and pin button
    document.querySelectorAll('.star').forEach(function (b) {
      b.addEventListener('click', function () { var on = Store.toggleFav(b.dataset.slug); if (on) burst(b); toast(on ? 'Pinned. Find it on the home page.' : 'Unpinned'); });
    });
    var pin = $('pinBtn');
    if (pin) pin.addEventListener('click', function () { var on = Store.toggleFav(SLUG); if (on) burst(pin); toast(on ? 'Pinned. Find it on the home page.' : 'Unpinned'); });
    var share = $('shareBtn');
    if (share) share.addEventListener('click', function () {
      var url = (document.querySelector('link[rel=canonical]') || {}).href || location.href;
      if (window.GTNAndroid && GTNAndroid.share) GTNAndroid.share(document.title, url);
      else if (navigator.share) navigator.share({ title: document.title, url: url }).catch(function () {});
      else { copyText(url); toast('Link copied'); burst(share); }
    });

    if (SLUG) {
      // remember this visit
      var o = read(), at = o.recent.indexOf(SLUG);
      if (o.prefs.rememberRecent && at !== 0) { if (at > 0) o.recent.splice(at, 1); o.recent.unshift(SLUG); o.recent = o.recent.slice(0, 12); write(o); }

      // Remember what was entered so a returning visitor finds their work as they left it.
      // Short fields only: never textareas, which may hold private documents, and never files.
      var card = document.querySelector('.card');
      if (card) {
        var setStart = function (id, val) { var el = $(id); if (!el || val == null) return; if (el.type === 'checkbox') { if (el.checked === val) return; el.checked = val; } else { if (el.tagName === 'SELECT' && !el.querySelector('option[value="' + val + '"]')) return; if (el.value === String(val)) return; el.value = val; } el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
        if ($('unit') && $('unit').querySelector('option[value="i"]')) setStart('unit', P.units === 'imperial' ? 'i' : 'm');
        if (P.imgfmt !== 'auto') setStart('fmt', { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[P.imgfmt]);
        if (P.quality !== 'auto' && $('q') && $('q').type === 'range') setStart('q', P.quality);
        if (P.pdfres !== 'auto') setStart('scale', P.pdfres);
        setStart('snd', P.sounds);
        var pick = function () { return card.querySelectorAll('input[type=number][id],input[type=range][id],input[type=checkbox][id],input[type=date][id],input[type=time][id],input[type=month][id],input[type=text][id],input[type=color][id],select[id]'.split(',').map(function (q) { return q + ':not([data-nomemo])'; }).join(',')); };
        var mem = read().inputs[SLUG], restored = 0, clear = $('clearBtn');
        if (mem) pick().forEach(function (el) {
          if (el.disabled || !(el.id in mem)) return;
          if (el.type === 'checkbox') { if (el.checked === !!mem[el.id]) return; el.checked = !!mem[el.id]; }
          else { if (el.value === String(mem[el.id])) return; if (el.tagName === 'SELECT' && ![].some.call(el.options, function (o) { return o.value === String(mem[el.id]); })) return; var was = el.value; el.value = mem[el.id]; if (el.value !== String(mem[el.id])) { el.value = was; return; } }
          restored++;
          el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
        });
        if (clear) {
          clear.hidden = !mem;
          clear.addEventListener('click', function () { var s = read(); delete s.inputs[SLUG]; write(s); location.reload(); });
        }
        if (restored) setTimeout(function () { toast('Welcome back. Your last entries are restored.'); }, 500);
        var saveTimer = null, ready = false;
        setTimeout(function () { ready = true; }, 0); // ignore the events fired by the restore above
        var saveNow = function () {
          saveTimer = null;
          var s = read(), v = {};
          pick().forEach(function (el) { if (!el.disabled) v[el.id] = el.type === 'checkbox' ? el.checked : el.value; });
          if (!Object.keys(v).length) return; // this tool has nothing worth remembering
          s.inputs[SLUG] = v; write(s);
          if (clear) clear.hidden = false;
        };
        var remember = function (e) {
          if (!read().prefs.rememberInputs) return;
          if (!ready) return;
          clearTimeout(saveTimer);
          saveTimer = setTimeout(saveNow, 500);
        };
        card.addEventListener('input', remember); card.addEventListener('change', remember);
        // save straight away if the visitor leaves or switches tab before the short delay ends
        var flush = function () { if (saveTimer) { clearTimeout(saveTimer); saveNow(); } };
        window.addEventListener('pagehide', flush);
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });

        // flash results when they change, and celebrate a finished download
        if (window.MutationObserver && !calm) {
          var live = false; setTimeout(function () { live = true; }, 600);
          new MutationObserver(function (list) {
            if (!live) return;
            list.forEach(function (m) {
              var el = m.target.nodeType === 1 ? m.target : m.target.parentNode;
              if (m.type === 'attributes') { if (el.id === 'dl' && !el.hidden) burst(el); return; }
              if (el && el.matches && el.matches('.stat b, .out')) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
            });
          }).observe(card, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
        }
      }
    }
    paint();

    // scroll reveal, with a per-row stagger
    var rev = document.querySelectorAll('.reveal');
    if (!window.IntersectionObserver || calm) rev.forEach(function (el) { el.classList.add('in'); });
    else {
      var io = new IntersectionObserver(function (entries) {
        var n = 0;
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.style.setProperty('--i', n++); en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -40px 0px' });
      rev.forEach(function (el) { io.observe(el); });
    }

    // ---------- language menu ----------
    var langBtn = $('langBtn'), langMenu = $('langMenu');
    if (langBtn && langMenu) {
      langMenu.querySelectorAll('button').forEach(function (b) {
        if (b.dataset.lang === LANG) { b.setAttribute('aria-current', 'true'); langBtn.lastChild.textContent = b.dataset.lang.slice(0, 2).toUpperCase(); }
        b.addEventListener('click', function () { if (b.dataset.lang !== LANG) setLang(b.dataset.lang); else langMenu.hidden = true; });
      });
      langBtn.addEventListener('click', function (e) { e.stopPropagation(); langMenu.hidden = !langMenu.hidden; langBtn.setAttribute('aria-expanded', !langMenu.hidden); });
      document.addEventListener('click', function (e) { if (!langMenu.hidden && !e.target.closest('#langMenu')) langMenu.hidden = true; });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') langMenu.hidden = true; });
    }
    if (LANG !== 'en' && !(window.GTNi18n && GTNi18n.noGoogle())) { // i18n: not needed where our own translation covers the page
      // Values the tools compute, and text that keeps changing, must not be rewritten by the translator.
      document.querySelectorAll('.out,.stat b,.stat-big b,.kv code,.big,.diff,.files,.thumbs,.sched tbody,.scene,.typed-line a,.marquee,textarea,input,code,kbd,.logo,#langMenu').forEach(function (el) { el.setAttribute('translate', 'no'); el.classList.add('notranslate'); });
      var gs = document.createElement('script');
      gs.src = 'https://translate.google.com/translate_a/element.js?cb=gtInit'; gs.async = true;
      gs.onerror = function () { toast('Translation could not load. Showing English.'); };
      document.head.appendChild(gs);
    }

    // ---------- numbers that count up when they scroll into view ----------
    var counts = document.querySelectorAll('[data-count]');
    if (counts.length) {
      var run = function (el) {
        var to = +el.dataset.count, pre = el.dataset.pre || '', suf = el.dataset.suf || '', t0 = performance.now();
        if (calm || !to) { el.textContent = pre + to + suf; return; }
        (function step(now) { var k = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - k, 3); el.textContent = pre + Math.round(to * e) + suf; if (k < 1) requestAnimationFrame(step); })(t0);
      };
      if (!window.IntersectionObserver) counts.forEach(run);
      else { var co = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { run(x.target); co.unobserve(x.target); } }); }); counts.forEach(function (el) { co.observe(el); }); }
    }

    // ---------- home page: the typed line and the three script-driven live tiles ----------
    var typed = $('typed');
    if (typed && !calm) {
      var list = JSON.parse(typed.dataset.list), li = 0, ci = list[0][0].length, dir = -1, wait = 40;
      setInterval(function () {
        if (document.hidden) return;
        if (wait > 0) { wait--; return; }
        ci += dir;
        typed.textContent = list[li][0].slice(0, ci);
        if (dir < 0 && ci === 0) { li = (li + 1) % list.length; typed.href = list[li][1] + '/'; dir = 1; }
        else if (dir > 0 && ci === list[li][0].length) { dir = -1; wait = 45; }
      }, 45);
    }
    var pw = $('livePw'), qr = $('liveQr'), sw = $('liveSw');
    if (pw && !calm) {
      var CH = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*?', frame = 0;
      setInterval(function () {
        if (document.hidden) return;
        frame = (frame + 1) % 40;
        if (frame > 12) return; // scramble briefly, then hold the result
        var s = ''; for (var i = 0; i < 10; i++) s += CH[Math.floor(Math.random() * CH.length)];
        pw.textContent = s;
      }, 70);
    }
    if (qr) {
      var cells = qr.children, fixed = function (i) { var r = Math.floor(i / 7), c = i % 7; return (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2); };
      var shuffle = function () { for (var i = 0; i < cells.length; i++) cells[i].classList.toggle('on', fixed(i) || Math.random() > .5); };
      shuffle();
      if (!calm) setInterval(function () { if (!document.hidden) shuffle(); }, 1500);
    }
    if (sw && !calm) {
      var t0 = performance.now(), p2 = function (x) { return String(x).padStart(2, '0'); };
      setInterval(function () {
        if (document.hidden) return;
        var cs = Math.floor((performance.now() - t0) / 10) % 360000;
        sw.textContent = p2(Math.floor(cs / 6000)) + ':' + p2(Math.floor(cs / 100) % 60) + '.' + p2(cs % 100);
      }, 50);
    }

    // ---------- the extra live tiles ----------
    var every = function (ms, fn) { fn(); if (!calm) setInterval(function () { if (!document.hidden) fn(); }, ms); };
    var p2 = function (x) { return String(x).padStart(2, '0'); };
    var tm = $('liveTimer'), arc = $('liveArc');
    if (tm) { var left = 300; every(1000, function () { left = left > 0 ? left - 1 : 300; tm.textContent = p2(Math.floor(left / 60)) + ':' + p2(left % 60); if (arc) arc.style.strokeDashoffset = (94.25 * (1 - left / 300)).toFixed(2); }); }
    var ed = $('liveEdit');
    if (ed) { var forms = ['Total: $500', 'Total: $350', 'Total: $420']; var fi = 0; every(2200, function () { ed.classList.remove('flip'); void ed.offsetWidth; ed.textContent = forms[fi++ % forms.length]; ed.classList.add('flip'); }); }
    var dice = $('liveDice');
    if (dice) { var rolls = 0; every(140, function () { rolls = (rolls + 1) % 24; if (rolls < 9) dice.textContent = 1 + Math.floor(Math.random() * 99); }); }
    var sw2 = $('liveSwatch'), hx = $('liveHex');
    if (sw2) { var hue = 190; every(120, function () { hue = (hue + 3) % 360; var c = 'hsl(' + hue + ',90%,60%)'; sw2.style.background = c; sw2.style.boxShadow = '0 0 18px ' + c; var t = document.createElement('div'); t.style.color = c; document.body.appendChild(t); var m = getComputedStyle(t).color.match(/\d+/g); t.remove(); if (m) hx.textContent = '#' + m.slice(0, 3).map(function (v) { return (+v).toString(16).padStart(2, '0'); }).join('').toUpperCase(); }); }
    var ua = $('liveUnitA'), ub = $('liveUnitB');
    if (ua) { var temps = [0, 25, 37, 100, -10, 18], ti = 0; every(1800, function () { var c = temps[ti++ % temps.length]; ua.textContent = c + '°C'; ub.textContent = Math.round(c * 9 / 5 + 32) + '°F'; }); }
    var wd = $('liveWords');
    if (wd) { var w = 0; every(90, function () { w = w >= 250 ? 0 : w + 1 + Math.floor(Math.random() * 3); wd.textContent = Math.min(w, 250); }); }
  });
})();
/* [region] The visitor's country, currency, language and time zone, worked out on the device (no network).
   Tools use it only to pick defaults and examples; every option stays available. Override: Prefs 'region' (e.g. 'PK'). */
(function () {
  var Z = 'America/New_York,Chicago,Denver,Phoenix,Los_Angeles,Anchorage,Detroit,Boise,America/Indiana/Indianapolis:US|Pacific/Honolulu:US|America/Toronto,Vancouver,Edmonton,Winnipeg,Halifax,St_Johns,Regina:CA|America/Mexico_City,Monterrey,Tijuana,Cancun,Merida,Chihuahua:MX|America/Sao_Paulo,Fortaleza,Recife,Bahia,Manaus,Belem:BR|America/Argentina/Buenos_Aires,Cordoba,America/Buenos_Aires:AR|America/Bogota:CO|America/Lima:PE|America/Santiago:CL|America/Caracas:VE|America/Guayaquil:EC|America/La_Paz:BO|America/Montevideo:UY|America/Asuncion:PY|America/Guatemala:GT|America/Costa_Rica:CR|America/Panama:PA|America/Santo_Domingo:DO|America/Havana:CU|America/Puerto_Rico:PR|America/Jamaica:JM|America/El_Salvador:SV|America/Tegucigalpa:HN|America/Managua:NI|' +
    'Europe/London,Belfast:GB|Europe/Dublin:IE|Europe/Paris:FR|Europe/Berlin:DE|Europe/Madrid,Atlantic/Canary,Africa/Ceuta:ES|Europe/Rome:IT|Europe/Lisbon,Atlantic/Azores:PT|Europe/Amsterdam:NL|Europe/Brussels:BE|Europe/Luxembourg:LU|Europe/Zurich:CH|Europe/Vienna:AT|Europe/Stockholm:SE|Europe/Oslo:NO|Europe/Copenhagen:DK|Europe/Helsinki:FI|Europe/Warsaw:PL|Europe/Prague:CZ|Europe/Bratislava:SK|Europe/Budapest:HU|Europe/Bucharest:RO|Europe/Sofia:BG|Europe/Athens:GR|Europe/Istanbul,Asia/Istanbul:TR|Europe/Kyiv,Kiev:UA|Europe/Moscow,Samara,Volgograd,Asia/Yekaterinburg,Asia/Novosibirsk,Asia/Krasnoyarsk,Asia/Irkutsk,Asia/Vladivostok:RU|Europe/Minsk:BY|Europe/Belgrade:RS|Europe/Zagreb:HR|Europe/Ljubljana:SI|Europe/Sarajevo:BA|Europe/Skopje:MK|Europe/Tirane:AL|Europe/Vilnius:LT|Europe/Riga:LV|Europe/Tallinn:EE|Europe/Malta:MT|Asia/Nicosia,Europe/Nicosia:CY|Europe/Chisinau:MD|Atlantic/Reykjavik:IS|' +
    'Asia/Karachi:PK|Asia/Kolkata,Calcutta:IN|Asia/Dhaka:BD|Asia/Colombo:LK|Asia/Kathmandu,Katmandu:NP|Asia/Thimphu:BT|Indian/Maldives:MV|Asia/Kabul:AF|Asia/Tehran:IR|Asia/Baghdad:IQ|Asia/Dubai:AE|Asia/Riyadh:SA|Asia/Qatar:QA|Asia/Kuwait:KW|Asia/Bahrain:BH|Asia/Muscat:OM|Asia/Aden:YE|Asia/Amman:JO|Asia/Beirut:LB|Asia/Damascus:SY|Asia/Jerusalem,Tel_Aviv:IL|Asia/Gaza,Hebron:PS|Asia/Tashkent,Samarkand:UZ|Asia/Almaty,Qyzylorda,Aqtobe:KZ|Asia/Baku:AZ|Asia/Tbilisi:GE|Asia/Yerevan:AM|Asia/Bishkek:KG|Asia/Dushanbe:TJ|Asia/Ashgabat:TM|' +
    'Asia/Shanghai,Urumqi,Chongqing,Harbin:CN|Asia/Hong_Kong:HK|Asia/Macau:MO|Asia/Taipei:TW|Asia/Tokyo:JP|Asia/Seoul:KR|Asia/Pyongyang:KP|Asia/Ulaanbaatar:MN|Asia/Singapore:SG|Asia/Kuala_Lumpur,Kuching:MY|Asia/Jakarta,Makassar,Jayapura,Pontianak:ID|Asia/Manila:PH|Asia/Bangkok:TH|Asia/Ho_Chi_Minh,Saigon:VN|Asia/Phnom_Penh:KH|Asia/Vientiane:LA|Asia/Yangon,Rangoon:MM|Asia/Brunei:BN|' +
    'Australia/Sydney,Melbourne,Brisbane,Perth,Adelaide,Hobart,Darwin,Canberra:AU|Pacific/Auckland:NZ|Pacific/Fiji:FJ|Pacific/Port_Moresby:PG|' +
    'Africa/Lagos:NG|Africa/Accra:GH|Africa/Abidjan:CI|Africa/Dakar:SN|Africa/Cairo:EG|Africa/Casablanca:MA|Africa/Algiers:DZ|Africa/Tunis:TN|Africa/Tripoli:LY|Africa/Khartoum:SD|Africa/Addis_Ababa:ET|Africa/Nairobi:KE|Africa/Kampala:UG|Africa/Dar_es_Salaam:TZ|Africa/Kigali:RW|Africa/Johannesburg:ZA|Africa/Harare:ZW|Africa/Lusaka:ZM|Africa/Maputo:MZ|Africa/Luanda:AO|Africa/Kinshasa,Lubumbashi:CD|Africa/Douala:CM|Africa/Windhoek:NA|Africa/Gaborone:BW|Indian/Mauritius:MU|Africa/Mogadishu:SO|Africa/Bamako:ML';
  var EUR = 'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' ');
  var CUR = 'US:USD,CA:CAD,MX:MXN,BR:BRL,AR:ARS,CO:COP,PE:PEN,CL:CLP,GB:GBP,CH:CHF,SE:SEK,NO:NOK,DK:DKK,PL:PLN,CZ:CZK,HU:HUF,RO:RON,BG:BGN,TR:TRY,UA:UAH,RU:RUB,IS:ISK,RS:RSD,PK:PKR,IN:INR,BD:BDT,LK:LKR,NP:NPR,AF:AFN,IR:IRR,IQ:IQD,AE:AED,SA:SAR,QA:QAR,KW:KWD,BH:BHD,OM:OMR,JO:JOD,LB:LBP,IL:ILS,KZ:KZT,UZ:UZS,AZ:AZN,GE:GEL,CN:CNY,HK:HKD,TW:TWD,JP:JPY,KR:KRW,SG:SGD,MY:MYR,ID:IDR,PH:PHP,TH:THB,VN:VND,AU:AUD,NZ:NZD,NG:NGN,GH:GHS,EG:EGP,MA:MAD,DZ:DZD,TN:TND,ET:ETB,KE:KES,UG:UGX,TZ:TZS,ZA:ZAR,ZW:USD,EC:USD,SV:USD,PA:USD,PR:USD,MV:MVR,YE:YER';
  var tzc = {}, cur = {};
  Z.split('|').forEach(function (g) {
    var p = g.split(':'), c = p[1], area = '';
    p[0].split(',').forEach(function (z) { if (z.indexOf('/') > 0) area = z.slice(0, z.lastIndexOf('/') + 1); else z = area + z; tzc[z] = c; });
  });
  CUR.split(',').forEach(function (x) { cur[x.slice(0, 2)] = x.slice(3); });
  EUR.forEach(function (c) { cur[c] = 'EUR'; });
  var tz = '', langs = [], country = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  try { langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']).slice(); } catch (e) { langs = ['en']; }
  try { var o = window.Prefs && Prefs.get().region; if (/^[A-Z]{2}$/.test(o || '')) country = o; } catch (e) {}
  if (!country) country = tzc[tz] || '';
  if (!country) langs.some(function (l) { var m = /^[a-z]{2,3}(?:-[A-Za-z]{4})?-([A-Z]{2})\b/i.exec(l || ''); if (m) country = m[1].toUpperCase(); return !!country; });
  if (!country) { try { country = (new Intl.Locale(langs[0]).maximize().region || '').toUpperCase(); } catch (e) {} } // 'de' → DE, 'ur' → PK
  window.GTNRegion = {
    country: country, currency: cur[country] || '', lang: String(langs[0] || 'en'), tz: tz,
    euro: EUR.indexOf(country) >= 0,
    is: function () { for (var i = 0; i < arguments.length; i++) if (arguments[i] === country) return true; return false; }
  };
})();
