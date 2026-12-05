// [i18n] The site's own interface in 15 languages (assets/i18n/<lang>.json, made by src/i18n-build.js).
// Loaded right after site.js on every page and in the app shell. When the chosen site language has a file, the menus,
// Settings, home page, footer, tool names and cards are swapped to it in the browser; the static HTML stays English.
// Google Translate still handles the other languages, and (if the visitor keeps "Also translate the tool pages" on)
// the contents of tool pages, with our translated parts marked notranslate.
(function () {
  var root = document.documentElement, me = document.currentScript || {};
  var VER = {}; try { VER = JSON.parse((me.dataset && me.dataset.v) || '{}'); } catch (e) {}
  var CSSV = (me.dataset && me.dataset.css) || '';
  var NAMES = []; try { NAMES = JSON.parse((me.dataset && me.dataset.names) || '[]'); } catch (e) {}
  var BASE = me.src ? new URL('.', me.src).href : 'assets/'; // .../assets/
  var RTL = { ar: 1, ur: 1 };
  // the first-visit suggestion, in each language: [question, yes, no thanks]
  var ASK = {
    es: ['¿Ver el sitio en español?', 'Sí', 'No, gracias'], fr: ['Voir le site en français ?', 'Oui', 'Non merci'], de: ['Seite auf Deutsch anzeigen?', 'Ja', 'Nein, danke'],
    pt: ['Ver o site em português?', 'Sim', 'Não, obrigado'], ar: ['هل تريد عرض الموقع بالعربية؟', 'نعم', 'لا، شكرًا'], hi: ['क्या साइट हिन्दी में देखें?', 'हाँ', 'नहीं, धन्यवाद'],
    ur: ['کیا سائٹ اردو میں دیکھیں؟', 'جی ہاں', 'نہیں، شکریہ'], bn: ['সাইটটি বাংলায় দেখবেন?', 'হ্যাঁ', 'না, ধন্যবাদ'], id: ['Lihat situs dalam bahasa Indonesia?', 'Ya', 'Tidak, terima kasih'],
    ru: ['Открыть сайт на русском?', 'Да', 'Нет, спасибо'], tr: ['Siteyi Türkçe görmek ister misiniz?', 'Evet', 'Hayır, teşekkürler'], 'zh-CN': ['以简体中文查看本站？', '好的', '不用了'],
    ja: ['日本語で表示しますか？', 'はい', 'いいえ'], ko: ['한국어로 보시겠어요?', '예', '아니요'], vi: ['Xem trang bằng tiếng Việt?', 'Có', 'Không, cảm ơn']
  };
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function prefs() { try { return (window.Prefs && Prefs.get()) || (JSON.parse(ls('gtn1')) || {}).prefs || {}; } catch (e) { return {}; } }
  var LANG = window.GTNLang || prefs().lang || ls('lang') || 'en';
  var own = !!VER[LANG];
  var top = new URL('..', BASE).pathname, home = !root.getAttribute('data-slug') && (location.pathname === top || location.pathname === top + 'index.html');
  var shell = root.hasAttribute('data-shell');
  var API = window.GTNi18n = {
    lang: LANG, langs: Object.keys(VER), ready: false,
    has: function (c) { return !!VER[c]; },
    // true when Google Translate is not needed on this page: our own translation covers it
    noGoogle: function () { return own && (home || shell || prefs().gtpages === false); },
    t: function (key, en) { return (D && D.s[key]) || en; },
    // a language menu for the app shell's Settings (the site has its own in the header and Settings)
    picker: function () {
      var o = NAMES.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === LANG ? ' selected' : '') + '>' + x[1] + (VER[x[0]] ? ' ✓' : '') + '</option>'; }).join('');
      return '<div class="sr"><div><b>Language</b><small>Menus and tool names in your language.</small></div><select class="i18n-pick notranslate" translate="no" aria-label="Language" style="height:34px;max-width:170px;padding:0 8px;border:1px solid var(--line);border-radius:8px;background:var(--panel,#fff);color:var(--ink);font:inherit">' + o + '</select></div>';
    }
  };
  document.addEventListener('change', function (e) { if (e.target.classList && e.target.classList.contains('i18n-pick') && window.setLang) setLang(e.target.value); });
  if (LANG === 'en') { document.addEventListener('DOMContentLoaded', suggest); return; }
  if (!own) return; // other languages: Google Translate, as before (site.js)

  // ---------- dictionary: the language file, kept in localStorage so later pages apply it at once ----------
  root.setAttribute('lang', LANG);
  root.setAttribute('data-i18n', LANG);
  if (RTL[LANG]) root.setAttribute('dir', 'rtl');
  var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = BASE + 'i18n.css?v=' + CSSV; document.head.appendChild(css);
  var D = null, EXACT = {}, PATS = [], TN = {}, TC = {};
  var CK = 'gtnI18n';
  try { var c = JSON.parse(ls(CK)); if (c && c.lang === LANG && c.v === VER[LANG]) D = c.d; } catch (e) {}
  if (D) setup();
  else {
    // first time in this language: hide the page for a moment instead of flashing English
    var hold = document.createElement('style'); hold.id = 'i18nHold'; hold.textContent = 'body{visibility:hidden}'; document.head.appendChild(hold);
    var unhold = function () { var h = document.getElementById('i18nHold'); if (h) h.remove(); };
    setTimeout(unhold, 1500);
    var url = BASE + 'i18n/' + LANG + '.json?v=' + VER[LANG];
    fetch(url).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      D = d; try { ls(CK, JSON.stringify({ lang: LANG, v: VER[LANG], d: d })); } catch (e) {}
      setup();
      if (document.readyState !== 'loading') start();
      unhold();
      try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ i18n: new URL(url).pathname + new URL(url).search }); } catch (e) {}
    }).catch(function () { unhold(); });
  }
  document.addEventListener('DOMContentLoaded', function () { if (D) start(); });

  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function setup() {
    var en = D.en, k;
    for (k in en) {
      var v = en[k];
      if (/<[a-z]/i.test(v)) continue;
      if (/\{[a-z]+\}/.test(v)) {
        var parts = v.split(/(\{[a-z]+\})/), re = '^' + parts.map(function (p) { return p === '{n}' ? '(\\d[\\d,.]*)' : /^\{[a-z]+\}$/.test(p) ? '(.+?)' : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('') + '$';
        PATS.push({ re: new RegExp(re), k: k, pre: parts[0], post: parts[parts.length - 1], names: v.match(/\{[a-z]+\}/g) });
      } else if (!EXACT[v]) EXACT[v] = k;
    }
    // tool names and cards: swap them in the shared tool list, keep the English name searchable
    var T = window.TOOLS || [], A = window.TOOL_ALIASES = window.TOOL_ALIASES || {};
    for (var i = 0; i < T.length; i++) {
      var t = T[i], x = D.t[t[0]]; if (!x) continue;
      if (t.en == null) { t.en = t[1]; t.enCard = t[4]; }
      TN[t.en] = x[0]; if (t.enCard) TC[t.enCard] = x[1];
      A[t[0]] = (A[t[0]] ? A[t[0]] + '|' : '') + t.en;
      t[1] = x[0]; if (x[1]) t[4] = x[1];
    }
    API.ready = true;
    document.dispatchEvent(new CustomEvent('gtn:i18n'));
  }
  // translate one piece of text, or return null
  function capt(c) { return TN[c] || (EXACT[c] && D.s[EXACT[c]]) || c; }
  function tr(t) {
    if (!t || t.length > 600) return null;
    var k = EXACT[t]; if (k) return D.s[k] || null;
    if (TN[t]) return TN[t];
    if (TC[t]) return TC[t];
    for (var i = 0; i < PATS.length; i++) {
      var p = PATS[i];
      if (t.lastIndexOf(p.pre, 0) !== 0 || t.slice(t.length - p.post.length) !== p.post) continue;
      var m = p.re.exec(t), s = D.s[p.k]; if (!m || !s) continue;
      for (var j = 0; j < p.names.length; j++) s = s.split(p.names[j]).join(capt(m[j + 1]));
      return s;
    }
    if (t.indexOf(' · ') > 0) { // "Compress PDF · Make it smaller for email"
      var bits = t.split(' · '), any = false;
      bits = bits.map(function (b) { var r = tr(b); if (r) { any = true; return r; } return b; });
      if (any) return bits.join(' · ');
    }
    return null;
  }
  var SKIP = 'script,style,textarea,code,kbd,pre,svg,canvas,iframe,.logo,[data-i18n-skip],#langMenu button[data-lang],.pz-vlang,main .content > section.card';
  function skip(el) { return !el || (el.closest && !!el.closest(SKIP)); }
  function textNode(n) {
    var s = n.nodeValue; if (!s || !/[A-Za-z]/.test(s)) return;
    if (n.__i18n === s) return;
    var t = norm(s), r = (t === 'Pinned' && n.parentNode && n.parentNode.closest && n.parentNode.closest('#pinBtn') && D.s['tp.pinned']) || tr(t); // the pin button's state, not the "Pinned" list
    if (r == null || r === t) return;
    var v = s.match(/^\s*/)[0] + r + s.match(/\s*$/)[0];
    n.__i18n = v; n.nodeValue = v;
    var p = n.parentNode; if (p && p.classList && !p.classList.contains('notranslate')) p.classList.add('notranslate');
  }
  var ATTRS = ['placeholder', 'aria-label', 'title'];
  function attrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = el.getAttribute(ATTRS[i]); if (!a || !/[A-Za-z]/.test(a)) continue;
      var r = tr(norm(a)); if (r != null && r !== a) el.setAttribute(ATTRS[i], r);
    }
  }
  function walk(top) {
    if (top.nodeType === 3) { if (!skip(top.parentNode)) textNode(top); return; }
    if (top.nodeType !== 1 || skip(top)) return;
    // keyed elements from the templates (data-i18n, data-i18n-html, data-i18n-attr)
    var keyed = top.querySelectorAll('[data-i18n-html]');
    for (var i = 0; i < keyed.length; i++) { var el = keyed[i], h = D.s[el.getAttribute('data-i18n-html')]; if (h && !skip(el)) { el.innerHTML = h; el.classList.add('notranslate'); el.removeAttribute('data-i18n-html'); } }
    keyed = top.querySelectorAll('[data-i18n]');
    for (i = 0; i < keyed.length; i++) {
      el = keyed[i]; if (skip(el)) continue;
      for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) textNode(c);
    }
    // everything else: text made by scripts, tool names, cards and attributes
    var w = document.createTreeWalker(top, 5, { acceptNode: function (n) { return n.nodeType === 1 ? (n.matches(SKIP) ? 2 : 1) : 1; } }), n;
    if (top.nodeType === 1) attrs(top);
    while ((n = w.nextNode())) { if (n.nodeType === 3) textNode(n); else if (n.hasAttribute('placeholder') || n.hasAttribute('aria-label') || n.hasAttribute('title')) attrs(n); }
  }
  var started = false;
  function start() {
    if (started || !D) return; started = true;
    walk(document.body);
    if (document.title) { var tt = tr(norm(document.title)); if (tt) document.title = tt; }
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i], t = m.target;
        if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) { var a = m.addedNodes[j]; if (a.nodeType === 3 || a.nodeType === 1) { if (!skip(a.nodeType === 1 ? a : a.parentNode)) walk(a); } } }
        else if (m.type === 'characterData') { if (!skip(t.parentNode)) textNode(t); }
        else if (m.type === 'attributes') { if (!skip(t)) attrs(t); }
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    langUi();
  }

  // ---------- the language menu and Settings: "Also translate the tool pages with Google Translate" ----------
  function langUi() {
    document.querySelectorAll('[data-gt]').forEach(function (c) {
      var row = c.closest('label, .tog'); if (row) row.hidden = false;
      c.checked = prefs().gtpages !== false;
      c.addEventListener('change', function () {
        if (window.Prefs) Prefs.set('gtpages', c.checked);
        if (!home && !shell) location.reload();
      });
    });
  }

  // ---------- first visit: suggest the browser's language with a small bar, never switch by itself ----------
  function pick() {
    var L = navigator.languages || [navigator.language || ''];
    for (var i = 0; i < L.length; i++) {
      var l = String(L[i]).toLowerCase(), b = l.split('-')[0];
      if (b === 'en') return 'en';
      if (b === 'zh') { if (/^zh(-cn|-sg|-hans)?/.test(l) && !/-(tw|hk|mo|hant)/.test(l)) return 'zh-CN'; continue; }
      if (VER[b]) return b;
    }
    return 'en';
  }
  function suggest() {
    if (window.top !== window || root.hasAttribute('data-appmode') || shell || !window.setLang) return;
    if (ls('lang') || prefs().lang) return;
    var n = +(ls('gtnLangAsk') || 0); if (n < 0 || n >= 5) return;
    var code = pick(); if (code === 'en' || !ASK[code]) return;
    ls('gtnLangAsk', String(n + 1));
    var c = document.createElement('link'); c.rel = 'stylesheet'; c.href = BASE + 'i18n.css?v=' + CSSV; document.head.appendChild(c);
    var bar = document.createElement('div'), a = ASK[code];
    bar.className = 'appbar langbar'; bar.id = 'langBar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Language');
    bar.setAttribute('lang', code); if (RTL[code]) bar.setAttribute('dir', 'rtl');
    bar.innerHTML = '<span class="lb-ic" aria-hidden="true">🌐</span><span class="lb-q"></span><button type="button" class="btn" id="langYes"></button><button type="button" class="x" id="langX">×</button>';
    bar.querySelector('.lb-q').textContent = a[0]; bar.querySelector('#langYes').textContent = a[1]; bar.querySelector('#langX').setAttribute('aria-label', a[2]);
    var app = document.getElementById('appBar'); if (app) app.remove(); // one bar at a time
    if (document.getElementById('liteBar')) return;
    document.body.appendChild(bar);
    bar.querySelector('#langYes').onclick = function () { ls('gtnLangAsk', '-1'); setLang(code); };
    bar.querySelector('#langX').onclick = function () { ls('gtnLangAsk', '-1'); bar.remove(); };
  }
})();
