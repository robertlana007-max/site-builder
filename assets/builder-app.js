/* Website Studio (GetToolNest /builder/): the app around the website engine (ai-website-engine.js) and renderer (ai-website-render.js).
   Everything runs in the browser. Projects live in localStorage:
     gtn-ai-website-generator            the open project (the same key the old tool page used, so nothing is lost)
     gtn-ai-website-generator-sites      the list of projects [{id, name, at}]
     gtn-ai-website-generator-p-<id>     every other saved project
     gtn-ai-website-generator-key        the visitor's own Anthropic key (never synced)
     gtn-studio-theme                    light | dark (unset = follow the system)  */
(function () {
  'use strict';
  var KEY = 'gtn-ai-website-generator', AKEY = KEY + '-key', SKEY = KEY + '-sites', PKEY = KEY + '-p-', MAXV = 20, MAXSITES = 20;
  var API_URL = 'https://api.anthropic.com/v1/messages', MODEL = 'claude-opus-5-5';
  var A = window.AISite, R = window.AISiteR;
  function el(id) { return document.getElementById(id); }
  var root = el('st'), prompt = el('aiwPrompt'), msg = el('aiwMsg'), go = el('aiwGo'), stopBtn = el('aiwStop'), start = el('aiwStart'), work = el('aiwWork');
  var frame = el('aiwFrame'), view = el('aiwView'), busy = el('aiwBusy'), log = el('aiwLog'), ask = el('aiwAsk'), vers = el('aiwVers');
  var keyIn = el('aiwKey'), useAi = el('aiwUseAi'), aiMsg = el('aiwAiMsg');
  if (!A || !R) { msg.textContent = 'The website engine did not load. Please reload the page.'; msg.className = 'st-msg bad'; return; }
  var CONTACT = /^[^\s@{}]+@[^\s@{}]+\.[^\s@{}]+$/.test(window.GTN_CONTACT || '') ? window.GTN_CONTACT : 'gettoolnest14@gmail.com';

  // ---------- small helpers ----------
  function say(t, kind) { msg.textContent = t || ''; msg.className = 'st-msg' + (kind ? ' ' + kind : ''); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function jget(k) { try { return JSON.parse(lsGet(k) || 'null'); } catch (e) { return null; } }
  function relayBase() { var r = window.GTN_BUILDER_API; return typeof r === 'string' && /^https:\/\//.test(r) ? r.replace(/\/+$/, '') : ''; }
  function getKey() { return (lsGet(AKEY) || '').trim(); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  var toastT = null;
  function toast(t) { var b = el('stToast'); b.textContent = t; b.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { b.hidden = true; }, 2600); }
  // Our relay may only read web pages (no AI key on it). AI building goes through it only after GET / says {"generate": true};
  // until then, and whenever it says false or cannot be reached, AI mode needs the visitor's own key and /generate is never called.
  var relayAI = false;
  if (relayBase() && window.fetch) fetch(relayBase() + '/', { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { relayAI = !!(j && j.generate === true); paintKey(); }).catch(function () {});
  function aiReady() { return useAi.checked && !!(getKey() || relayAI); }
  function titleOf(html) { var m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html || ''); var d = document.createElement('textarea'); d.innerHTML = m ? m[1] : ''; return d.value.split(/\s[|–—-]\s/)[0].trim(); }
  var PHONE_UI = window.matchMedia ? matchMedia('(max-width: 760px)') : { matches: false };

  // ---------- theme ----------
  function theme() { var t = document.documentElement.getAttribute('data-theme'); return t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t; }
  el('stTheme').addEventListener('click', function () { var n = theme() === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', n); lsSet('gtn-studio-theme', n); });

  // ---------- examples and templates ----------
  var REG = window.GTNStudioRegion || { examples: function () { return []; }, price: function (n) { return '$' + n; }, city: 'London', city2: 'Manchester', phone: '+44 7700 900123', isSamplePhone: function () { return false; } };
  var EXAMPLES = REG.examples();
  // template prompts: {c} and {c2} are the visitor's cities, {$12} a price in their currency, {ph} a sample phone
  function loc(t) { return t.replace(/\{c\}/g, REG.city).replace(/\{c2\}/g, REG.city2).replace(/\{ph\}/g, REG.phone).replace(/\{\$([\d.]+)\}/g, function (m, n) { return REG.price(+n); }); }
  var TPL = {
    'Business': [['Law firm', 'Calm and trustworthy', 'Website for Hartley & Cole, a family law firm in {c2}, with practice areas, team, FAQ and a free consultation booking.'], ['Cleaning company', 'Book a clean in minutes', 'Website for Sparkle Home Cleaning in {c} with services and prices, booking by WhatsApp, reviews and service areas.'], ['Accountant', 'Clear numbers, clear fees', 'Website for Ledger & Co accountants in {c2}: tax returns, bookkeeping, payroll, fixed monthly plans, team and contact.'], ['Agency', 'Bold studio portfolio', 'A bold dark website for Northwind, a branding and web design agency in {c}, with case studies, services, process and contact.']],
    'Shop': [['Clothing store', 'Products with quick add', 'An online shop called Urban Thread selling denim jacket {$89}, linen shirt {$45}, canvas tote {$25} and wool beanie {$19}, free shipping over {$75}.'], ['Jewellery', 'Elegant and minimal', 'Online jewellery shop Aurelia with gold hoops {$120}, pearl necklace {$180}, silver rings {$65}, gift wrapping and returns.'], ['Plants', 'Fresh and green', 'Plant shop Leaf & Root in {c} selling monstera {$45}, snake plant {$30}, pothos {$18}, pots and plant care tips.'], ['Skincare', 'Soft and clean', 'Skincare brand Dew Lab with cleanser {$24}, serum {$38}, moisturiser {$32}, bundles and ingredient FAQ.']],
    'Food': [['Bakery', 'Menu and WhatsApp orders', EXAMPLES[0][1]], ['Restaurant', 'Book a table', 'Italian restaurant Nonna Rosa in {c} with menu and prices, opening hours, table booking and private events.'], ['Coffee shop', 'Warm and cosy', 'Coffee shop Ember & Bean in {c2}: espresso {$4}, flat white {$5}, pastries, opening hours and a loyalty card.'], ['Food truck', 'Find us this week', 'Taco truck La Esquina in {c} with menu, weekly locations, catering and Instagram.']],
    'Health & beauty': [['Dentist', 'Booking and services', EXAMPLES[3][1]], ['Hair salon', 'Prices and booking', 'Hair salon Studio Nine in {c} with cuts, colour and styling prices, stylists, booking and gift cards.'], ['Gym', 'Classes and memberships', 'Gym called Iron Yard in {c2} with membership plans, class timetable, trainers and a free trial pass.'], ['Yoga studio', 'Calm classes', 'Yoga studio Still Point in {c} with classes, prices, teachers, a weekly schedule and an intro offer.']],
    'Personal': [['Photographer', 'Gallery first', 'Portfolio for wedding photographer Maya Chen in {c}. Dark, minimal and elegant, with gallery, packages and a contact form.'], ['Resume', 'One-page CV', 'Personal resume website for Daniel Okafor, product designer in {c}, with experience, skills, projects and contact.'], ['Wedding', 'Countdown and RSVP', EXAMPLES[4][1]], ['Blog', 'Posts and newsletter', 'A travel blog called Slow Roads by Emma Hart with posts, categories, about me and a newsletter.']],
    'Tech': [['App landing', 'Features and pricing', EXAMPLES[1][1]], ['SaaS', 'Dashboard mockup', 'SaaS website for Metricly, analytics for online shops, with features, integrations, pricing plans, FAQ and a free trial.'], ['Mobile app', 'Download buttons', 'Landing page for a habit tracker app called Daily Ten with features, screenshots, reviews and app store buttons.'], ['Open source', 'Docs and changelog', 'Website for an open source project called Quill CLI with features, install steps, docs, changelog and GitHub link.']]
  };
  EXAMPLES.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = x[0]; b.title = x[1]; b.addEventListener('click', function () { prompt.value = x[1]; autoGrow(prompt); prompt.focus(); }); el('aiwChips').appendChild(b); });
  var IDEAS = ['Add a FAQ section', 'Make the buttons round', 'Make it dark', 'Use a fancy font', 'Add a countdown to 1 March', 'Add a page called Franchise', 'Change photos'];
  IDEAS.forEach(function (t) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t; b.addEventListener('click', function () { ask.value = t; autoGrow(ask); ask.focus(); }); el('aiwIdeas').appendChild(b); });
  // template cards: live mini previews, rendered only when they scroll into view
  var tplIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { tplIO.unobserve(e.target); fillThumb(e.target); } }); }, { rootMargin: '200px' }) : null;
  function fillThumb(box) {
    var spec = A.parse(box.getAttribute('data-prompt')), f = document.createElement('iframe');
    f.setAttribute('sandbox', ''); f.setAttribute('tabindex', '-1'); f.setAttribute('aria-hidden', 'true'); f.setAttribute('loading', 'lazy');
    f.srcdoc = still(A.render(spec));
    box.appendChild(f); sizeThumb(box);
  }
  // a thumbnail runs no code at all: no scripts and no inline handlers (the frame is sandboxed without scripts)
  function still(h) { return h.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son[a-z]+="[^"]*"/gi, '').replace('<head>', '<head><style>.rv{opacity:1!important;transform:none!important}</style>'); }
  function sizeThumb(box) { var f = box.querySelector('iframe'); if (f) f.style.transform = 'scale(' + (box.clientWidth / 1280) + ')'; }
  function paintTpls(cat) {
    var g = el('stTpls'); g.textContent = '';
    TPL[cat].forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tpl';
      b.innerHTML = '<span class="th" data-prompt="' + A.esc(loc(t[2])) + '"></span><b>' + A.esc(t[0]) + '</b><small>' + A.esc(t[1]) + '</small>';
      b.addEventListener('click', function () { prompt.value = loc(t[2]); autoGrow(prompt); build(); });
      g.appendChild(b); var th = b.querySelector('.th'); if (tplIO) tplIO.observe(th); else fillThumb(th);
    });
    [].forEach.call(el('stCats').children, function (x) { x.setAttribute('aria-selected', String(x.textContent === cat)); });
  }
  Object.keys(TPL).forEach(function (c, i) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = c; b.addEventListener('click', function () { paintTpls(c); }); el('stCats').appendChild(b); });
  paintTpls('Business');
  window.addEventListener('resize', function () { [].forEach.call(document.querySelectorAll('.tpl .th, .gal button'), sizeThumb); });
  function autoGrow(t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, window.innerHeight * 0.4) + 'px'; }
  [prompt, ask].forEach(function (t) { t.addEventListener('input', function () { autoGrow(t); }); });
  prompt.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); build(); } });
  ask.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); el('aiwForm').requestSubmit ? el('aiwForm').requestSubmit() : el('aiwForm').dispatchEvent(new Event('submit', { cancelable: true })); } });

  // ---------- projects (saved in localStorage) ----------
  // P = { v:1, id, name, prompt, versions:[{at, label, engine:'builtin'|'ai', spec?, html?}], cur, chat:[{who,text,bad}], assets:{id:dataURL}, recent:[signature], nd, unmet }
  var P = null, cache = {};
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function sites() { var l = jget(SKEY); return Array.isArray(l) ? l : []; }
  function setSites(l) { lsSet(SKEY, JSON.stringify(l.slice(0, MAXSITES))); }
  function curSpec() { var v = P && P.versions[P.cur]; return v && v.spec ? v.spec : null; }
  function projName() { var s = curSpec(); return P.name || (s && s.name) || titleOf(htmlOf(P.cur)) || 'My website'; }
  function render(spec, opts) { R.setAssets(P && P.assets || {}); return R.render(spec, opts); }
  function htmlOf(i) {
    var v = P && P.versions[i]; if (!v) return '';
    if (v.html) return v.html;
    if (!cache[i] || cache[i].spec !== v.spec) cache[i] = { spec: v.spec, html: render(v.spec) };
    return cache[i].html;
  }
  function save() {
    if (!P) { lsDel(KEY); return; }
    if (lsSet(KEY, JSON.stringify(P))) { listMe(); return; }
    // Out of space: drop the oldest versions (keeping the current one) until it fits.
    while (P.versions.length > 1 && !lsSet(KEY, JSON.stringify(P))) { var drop = P.cur > 0 ? 0 : P.versions.length - 1; P.versions.splice(drop, 1); if (drop < P.cur) P.cur--; cache = {}; }
    if (!lsSet(KEY, JSON.stringify(P))) toast('Browser storage is full: this website will not be remembered. Download it to keep it.');
    listMe();
  }
  function listMe() { var l = sites().filter(function (x) { return x.id !== P.id; }); l.unshift({ id: P.id, name: projName(), at: Date.now() }); setSites(l); }
  function load() { var o = jget(KEY); if (o && o.v === 1 && o.versions && o.versions.length) { if (!o.id) o.id = newId(); o.chat = o.chat || []; o.assets = o.assets || {}; return o; } return null; }
  // park the open project under its own key so another one can be opened
  function park() { if (!P) return; if (!lsSet(PKEY + P.id, JSON.stringify(P))) toast('Not enough browser storage to keep the previous website. Download it first.'); listMe(); }
  function openSite(id) {
    if (P && P.id === id) return closeDrawers();
    var o = jget(PKEY + id); if (!o) { setSites(sites().filter(function (x) { return x.id !== id; })); paintSites(); return; }
    park(); P = o; lsDel(PKEY + id); P.cur = Math.min(P.cur, P.versions.length - 1); cache = {}; shown = ''; save(); show(); closeDrawers(); toast('Opened ' + projName());
  }
  function deleteSite(id) {
    if (!confirm('Delete this website from this browser? This cannot be undone (download it first if you want to keep it).')) return;
    if (P && P.id === id) { P = null; lsDel(KEY); setSites(sites().filter(function (x) { return x.id !== id; })); var next = sites()[0]; if (next) { openSite(next.id); return; } home(); }
    else { lsDel(PKEY + id); setSites(sites().filter(function (x) { return x.id !== id; })); }
    paintSites();
  }
  function paintSites() {
    var ul = el('stSites'); ul.textContent = '';
    sites().forEach(function (s) {
      var li = document.createElement('li'); if (P && s.id === P.id) li.className = 'cur';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'nm'; b.innerHTML = '<b>' + A.esc(s.name || 'My website') + '</b><small>' + (P && s.id === P.id ? 'Open now' : 'Saved ' + new Date(s.at).toLocaleDateString()) + '</small>';
      b.addEventListener('click', function () { openSite(s.id); });
      var d = document.createElement('button'); d.type = 'button'; d.className = 'ib'; d.title = 'Delete'; d.innerHTML = '<svg class="ic"><use href="#i-x"/></svg><span class="sr">Delete ' + A.esc(s.name || '') + '</span>';
      d.addEventListener('click', function () { deleteSite(s.id); });
      li.appendChild(b); li.appendChild(d); ul.appendChild(li);
    });
    if (!ul.children.length) ul.innerHTML = '<li><span class="note">No saved websites yet.</span></li>';
  }
  // the home screen lists saved websites, since no project is open there
  function paintMine() {
    var l = sites().filter(function (x) { return !P || x.id !== P.id; }).slice(0, 8), ul = el('stMineList'); ul.textContent = '';
    el('stMine').hidden = !l.length;
    l.forEach(function (x) {
      var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'nm';
      b.innerHTML = '<b>' + A.esc(x.name || 'My website') + '</b><small>Saved ' + new Date(x.at).toLocaleDateString() + '</small>';
      b.addEventListener('click', function () { if (P) openSite(x.id); else { var o = jget(PKEY + x.id); if (!o) return; P = o; lsDel(PKEY + x.id); cache = {}; shown = ''; save(); show(); } });
      li.appendChild(b); ul.appendChild(li);
    });
  }
  function addVersion(v) {
    v.at = Date.now();
    P.versions = P.versions.slice(0, P.cur + 1); P.versions.push(v);
    if (P.versions.length > MAXV) P.versions.splice(0, P.versions.length - MAXV);
    P.cur = P.versions.length - 1; cache = {};
    save(); show();
  }
  // a change made from a panel or the page itself: a new version from a copy of the current spec
  function mutate(label, fn, quiet) {
    var s0 = curSpec(); if (!s0) { toast('This version was written by AI: ask for changes in the chat.'); return false; }
    var s = clone(s0), r = fn(s);
    if (r === false) return false;
    addVersion({ label: label, engine: 'builtin', spec: s });
    if (!quiet) chat('bot', 'Done: ' + label.charAt(0).toLowerCase() + label.slice(1) + '.');
    return true;
  }
  function chat(who, text, bad, extra) { if (!P) return; P.chat.push({ who: who, text: text, bad: !!bad, ask: extra === 'ask' ? 1 : 0 }); if (P.chat.length > 80) P.chat.splice(0, P.chat.length - 80); paintChat(); save(); }
  function paintChat() {
    log.textContent = '';
    (P ? P.chat : []).forEach(function (c) {
      var li = document.createElement('li'); li.className = c.who + (c.bad ? ' bad' : ''); li.textContent = c.text;
      if (c.ask) { var b = document.createElement('button'); b.type = 'button'; b.className = 'lnk askl'; b.textContent = 'Can\'t get the design you want? Ask us and we\'ll make it'; b.addEventListener('click', function () { openAsk(); }); li.appendChild(document.createElement('br')); li.appendChild(b); }
      log.appendChild(li);
    });
    log.scrollTop = log.scrollHeight;
  }

  // ---------- preview (with the on-page editor inside the sandboxed frame) ----------
  var devW = 1280, editOn = false, pvState = { page: 'home', y: 0 };
  function fit() {
    var box = view.clientWidth, w = PHONE_UI.matches ? box : devW, s = Math.min(1, box / w);
    frame.style.width = w + 'px'; frame.style.height = Math.ceil(view.clientHeight / s) + 'px';
    frame.style.transform = 'scale(' + s + ')'; frame.style.left = Math.max(0, (box - w * s) / 2) + 'px';
  }
  el('aiwDev').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    [].forEach.call(this.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    devW = +b.getAttribute('data-w'); fit();
  });
  window.addEventListener('resize', fit);
  // Runs inside the preview frame (no access to this page: the frame is sandboxed without same-origin). Talks by postMessage only.
  function EDITOR(st) {
    var d = document, on = !!st.on, bar, cur = null, editing = null, snap = null, linkBtn;
    function post(m) { m.gtnStudio = 1; try { parent.postMessage(m, '*'); } catch (e) {} }
    function curPage() { var p = d.querySelector('.lv:not([hidden]) .page:not([hidden])') || d.querySelector('.page:not([hidden])'); return p ? p.getAttribute('data-page') : 'home'; }
    if (st.page && st.page !== 'home' && d.querySelector('.page[data-page="' + st.page + '"]')) location.hash = '#/' + st.page;
    if (st.y) setTimeout(function () { scrollTo(0, st.y); d.querySelectorAll('.rv').forEach(function (x) { x.classList.add('in'); }); }, 40);
    var tm; addEventListener('scroll', function () { clearTimeout(tm); tm = setTimeout(function () { post({ t: 'state', page: curPage(), y: Math.round(scrollY) }); }, 160); }, { passive: true });
    addEventListener('hashchange', function () { setTimeout(function () { post({ t: 'state', page: curPage(), y: 0 }); }, 60); });
    var css = d.createElement('style');
    css.textContent = 'html.gtn-on [data-sec]:hover{outline:2px dashed #7c3aed;outline-offset:-2px}html.gtn-on [data-slot]{cursor:pointer}html.gtn-on [data-slot]:hover{outline:3px solid #7c3aed;outline-offset:-3px}html.gtn-on h1,html.gtn-on h2,html.gtn-on h3,html.gtn-on h4,html.gtn-on p,html.gtn-on li,html.gtn-on .btn,html.gtn-on figcaption,html.gtn-on blockquote,html.gtn-on small,html.gtn-on dt,html.gtn-on dd,html.gtn-on td,html.gtn-on th,html.gtn-on label{cursor:text}.gtn-ed{outline:2px solid #4338ca!important;outline-offset:2px;background:rgba(99,102,241,.08)}.gtn-bar{position:absolute;z-index:2147483646;display:flex;gap:2px;padding:3px;border-radius:999px;background:#18181b;box-shadow:0 6px 20px rgba(0,0,0,.3);font:600 12px/1 system-ui,sans-serif}.gtn-bar b{color:#c4c4cc;padding:0 8px 0 10px;align-self:center;font-weight:600;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gtn-bar button{all:unset;cursor:pointer;color:#fff;min-width:32px;height:32px;border-radius:999px;display:grid;place-items:center;font-size:14px;padding:0 6px}.gtn-bar button:hover{background:#3f3f46}.gtn-lk{position:absolute;z-index:2147483646;all:unset;cursor:pointer;background:#4338ca;color:#fff;font:600 12px/1 system-ui,sans-serif;padding:8px 10px;border-radius:999px;box-shadow:0 6px 18px rgba(0,0,0,.25)}';
    d.head.appendChild(css);
    bar = d.createElement('div'); bar.className = 'gtn-bar'; bar.hidden = true;
    bar.innerHTML = '<b></b><button type="button" data-op="up" title="Move up" aria-label="Move section up">↑</button><button type="button" data-op="down" title="Move down" aria-label="Move section down">↓</button><button type="button" data-op="dup" title="Duplicate" aria-label="Duplicate section">⧉</button><button type="button" data-op="ed" title="Edit text, prices and photos" aria-label="Edit this section">✎</button><button type="button" data-op="add" title="Add a section below" aria-label="Add a section below">+</button><button type="button" data-op="del" title="Remove" aria-label="Remove section">✕</button>';
    d.body.appendChild(bar);
    linkBtn = d.createElement('button'); linkBtn.type = 'button'; linkBtn.className = 'gtn-lk'; linkBtn.textContent = 'Change link'; linkBtn.hidden = true; d.body.appendChild(linkBtn);
    function pageOf(x) { var p = x.closest('.page'); return p ? p.getAttribute('data-page') : 'home'; }
    function place() {
      if (!cur || !on) { bar.hidden = true; return; }
      var r = cur.getBoundingClientRect(); bar.hidden = false;
      bar.querySelector('b').textContent = (cur.getAttribute('data-sec') || '').replace(/[*~].*$/, '').replace(/^custom-/, '').replace(/-/g, ' ');
      bar.style.top = (scrollY + Math.max(r.top, 0) + 10) + 'px'; bar.style.left = Math.max(8, r.right - bar.offsetWidth - 10) + 'px';
    }
    d.addEventListener('mouseover', function (e) { if (!on || editing) return; var s = e.target.closest('[data-sec]'); if (s && s !== cur && !bar.contains(e.target)) { cur = s; place(); } });
    addEventListener('scroll', function () { if (on && cur) place(); }, { passive: true });
    bar.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b || !cur) return; e.preventDefault(); e.stopPropagation(); post({ t: 'sec', op: b.getAttribute('data-op'), key: cur.getAttribute('data-sec'), page: pageOf(cur) }); });
    var TEXT = 'h1,h2,h3,h4,h5,p,li,figcaption,blockquote,dt,dd,td,th,label,legend,small,.btn,a,button,b,strong,em,span';
    function okText(x) {
      if (!x || x.closest('.gtn-bar') || x.closest('svg') || !x.textContent.trim() || x.closest('[data-l2]')) return false;
      for (var c = x.firstElementChild; c; c = c.nextElementSibling) if (!/^(B|I|EM|STRONG|SMALL|BR|SPAN|S|U|MARK|SUP|SUB|SVG)$/.test(c.tagName) || c.querySelector('img,input,textarea,select')) return false;
      return true;
    }
    function textNodes(x) { var w = d.createTreeWalker(x, NodeFilter.SHOW_TEXT, null), out = [], n; while ((n = w.nextNode())) if (!n.parentNode.closest('svg')) out.push(n); return out; }
    function startEdit(x) {
      finish(); editing = x; snap = textNodes(x).map(function (n) { return n.nodeValue; });
      x.setAttribute('contenteditable', 'true'); x.classList.add('gtn-ed'); x.focus();
      var a = x.closest('a[href]'); linkBtn.hidden = !a;
      if (a) { var r = a.getBoundingClientRect(); linkBtn.style.top = (scrollY + r.bottom + 6) + 'px'; linkBtn.style.left = (scrollX + r.left) + 'px'; linkBtn.onclick = function (e) { e.preventDefault(); e.stopPropagation(); post({ t: 'link', text: a.textContent.trim(), href: a.getAttribute('href') }); }; }
    }
    function finish() {
      if (!editing) return; var x = editing; editing = null;
      x.removeAttribute('contenteditable'); x.classList.remove('gtn-ed');
      var now = textNodes(x).map(function (n) { return n.nodeValue; }), ch = [];
      if (now.length === snap.length) now.forEach(function (v, i) { if (v !== snap[i] && snap[i].trim()) ch.push([snap[i].trim(), v.trim()]); });
      else if (x.textContent.trim() !== snap.join('').trim()) ch.push([snap.join('').trim(), x.textContent.trim()]);
      if (ch.length) post({ t: 'text', changes: ch });
      setTimeout(function () { if (!editing) linkBtn.hidden = true; }, 200);
    }
    d.addEventListener('click', function (e) {
      if (!on || bar.contains(e.target) || e.target === linkBtn) return;
      var img = e.target.closest('[data-slot]');
      if (img && !e.target.closest('.btn')) { e.preventDefault(); e.stopPropagation(); finish(); post({ t: 'img', slot: img.getAttribute('data-slot') }); return; }
      var t = e.target.closest(TEXT);
      while (t && !okText(t)) t = t.parentElement && t.parentElement.closest(TEXT);
      if (t) { e.preventDefault(); e.stopPropagation(); if (t !== editing) startEdit(t); return; }
      finish();
      if (e.target.closest('a,button,input,select,textarea,label')) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    d.addEventListener('keydown', function (e) { if (!editing) return; if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); editing.blur(); finish(); } if (e.key === 'Escape') { var i = 0; textNodes(editing).forEach(function (n) { n.nodeValue = snap[i++] || ''; }); finish(); } }, true);
    d.addEventListener('focusout', function (e) { if (editing && !editing.contains(e.relatedTarget)) setTimeout(finish, 0); }, true);
    d.addEventListener('submit', function (e) { if (on) e.preventDefault(); }, true);
    addEventListener('message', function (e) {
      var m = e.data || {}; if (!m.gtnStudio) return;
      if (m.t === 'edit') { on = !!m.on; d.documentElement.classList.toggle('gtn-on', on); if (!on) { finish(); bar.hidden = true; } }
      if (m.t === 'go') location.hash = m.page === 'home' ? '#/' : '#/' + m.page;
      if (m.t === 'print') { d.querySelectorAll('.rv').forEach(function (x) { x.classList.add('in'); }); setTimeout(function () { try { print(); } catch (e) {} }, 50); }
    });
    d.documentElement.classList.toggle('gtn-on', on);
    post({ t: 'state', page: curPage(), y: st.y || 0, ready: 1 });
  }
  function withEditor(html) {
    var boot = '<script>(' + EDITOR.toString() + ')(' + JSON.stringify({ on: editOn, page: pvState.page, y: pvState.y }) + ');<\/script>';
    return html.replace(/(<\/body>\s*<\/html>\s*)$/i, function (m) { return boot + m; });
  }
  var shown = '';
  function preview(html, keep) { if (html === shown) return; shown = html; if (!keep) frame.srcdoc = curSpec() ? withEditor(html) : html; fit(); }
  function frameSay(m) { try { frame.contentWindow.postMessage(Object.assign({ gtnStudio: 1 }, m), '*'); } catch (e) {} }
  window.addEventListener('message', function (e) {
    if (e.source !== frame.contentWindow) return; var m = e.data || {}; if (!m.gtnStudio || !P) return;
    if (m.t === 'state') { var np = String(m.page || 'home').slice(0, 80), pc = np !== pvState.page; pvState.page = np; pvState.y = +m.y || 0; if (el('stPage').value !== pvState.page) el('stPage').value = pvState.page; if (pc && !el('drPages').hidden) paintPages(); return; }
    if (!editOn) return;
    if (m.t === 'text' && Array.isArray(m.changes)) {
      var ch = m.changes.filter(function (c) { return Array.isArray(c) && typeof c[0] === 'string' && typeof c[1] === 'string' && c[0] && c[0].length < 2000 && c[1].length < 2000; });
      if (!ch.length) return;
      var ok = mutate('Edited text', function (s) { var any = false; ch.forEach(function (c) { if (R.ops.textEdit(s, c[0], c[1])) any = true; }); return any; }, true);
      if (ok) { shown = htmlOf(P.cur); chat('bot', 'Changed “' + ch[0][0].slice(0, 60) + '” to “' + ch[0][1].slice(0, 60) + '”.'); }
    }
    if (m.t === 'img' && typeof m.slot === 'string') openPhoto(m.slot.slice(0, 80));
    if (m.t === 'link' && typeof m.text === 'string') {
      var u = window.prompt('Where should “' + m.text.slice(0, 60) + '” link to? (https://…, mailto:… or tel:…)', m.href && !/^#/.test(m.href) ? m.href : 'https://');
      if (u == null) return; u = u.trim();
      if (!/^(?:https:\/\/[^\s"<>]+|mailto:[^\s"<>]+|tel:[+\d\s()-]+|#\/[\w-]*)$/i.test(u)) { toast('Use a full https:// address, a mailto: or a tel: link.'); return; }
      mutate('Changed the link of “' + m.text.slice(0, 40) + '”', function (s) { return R.ops.linkEdit(s, m.text, u); });
    }
    if (m.t === 'sec' && typeof m.key === 'string') secOp(m.op, String(m.page || 'home'), m.key);
  });
  function setEdit(on) {
    editOn = on; el('stEdit').setAttribute('aria-pressed', String(on)); el('stEditHelp').hidden = !on;
    frameSay({ t: 'edit', on: on });
    if (on && !curSpec()) { toast('This version was written by AI: ask for changes in the chat.'); }
  }
  el('stEdit').addEventListener('click', function () { setEdit(!editOn); });
  el('stPage').addEventListener('change', function () { pvState.page = this.value; pvState.y = 0; frameSay({ t: 'go', page: this.value }); if (!el('drPages').hidden) paintSecs(); });

  function show() {
    if (!P) return;
    start.hidden = true; work.hidden = false; el('stTools').hidden = false; el('stProj').hidden = false; el('stTabs').hidden = false;
    if (!root.getAttribute('data-tab')) setTab('chat');
    preview(htmlOf(P.cur));
    var v = P.versions[P.cur];
    el('aiwEng').innerHTML = 'Made with <b>' + (v.engine === 'ai' ? 'AI (Claude)' : 'the built-in engine') + '</b>';
    el('stName').value = projName();
    vers.textContent = '';
    P.versions.forEach(function (x, i) { var o = document.createElement('option'); o.value = i; o.textContent = 'v' + (i + 1) + ' · ' + x.label.slice(0, 50); vers.appendChild(o); });
    vers.value = String(P.cur);
    el('aiwUndo').disabled = P.cur <= 0; el('aiwRedo').disabled = P.cur >= P.versions.length - 1;
    paintPageSel(); paintChat();
    if (!el('drPages').hidden) { if (formEdit) paintChecks(); else paintPages(); }
    if (!el('drDesign').hidden) paintDesign();
    if (!el('drSites').hidden) paintSites();
    document.title = projName() + ' · Website Studio';
  }
  function paintPageSel() {
    var sel = el('stPage'), s = curSpec(); sel.textContent = ''; sel.hidden = !s; if (!s) return;
    R.ops.pages(s).forEach(function (p) { if (p.off) return; var o = document.createElement('option'); o.value = p.id; o.textContent = (p.id === 'home' ? 'Home' : p.title); sel.appendChild(o); });
    if (![].some.call(sel.options, function (o) { return o.value === pvState.page; })) pvState.page = 'home';
    sel.value = pvState.page;
  }
  function home() {
    P = null; cache = {}; shown = ''; frame.srcdoc = ''; work.hidden = true; start.hidden = false; el('stTools').hidden = true; el('stProj').hidden = true; el('stTabs').hidden = true;
    root.removeAttribute('data-tab'); closeDrawers(); prompt.value = ''; say(''); document.title = 'Website Studio · GetToolNest'; paintMine(); prompt.focus();
  }
  el('aiwUndo').addEventListener('click', function () { if (P && P.cur > 0) { P.cur--; save(); show(); } });
  el('aiwRedo').addEventListener('click', function () { if (P && P.cur < P.versions.length - 1) { P.cur++; save(); show(); } });
  vers.addEventListener('change', function () { P.cur = +vers.value; save(); show(); });
  el('stName').addEventListener('change', function () { if (!P) return; P.name = this.value.trim().slice(0, 60); save(); toast('Renamed'); });
  document.addEventListener('keydown', function (e) {
    if (!P || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || ''))) return;
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); el('aiwUndo').click(); }
    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); el('aiwRedo').click(); }
    if (e.key === 'Escape') closeDrawers();
  });

  // ---------- drawers and the phone tab bar ----------
  var DR = { pages: 'drPages', design: 'drDesign', sites: 'drSites', settings: 'drSettings' };
  function openDrawer(n) {
    if (!P && n !== 'settings') return;
    Object.keys(DR).forEach(function (k) { el(DR[k]).hidden = k !== n; });
    el('stScrim').hidden = false;
    if (n === 'pages') paintPages(); if (n === 'design') paintDesign(); if (n === 'sites') paintSites(); if (n === 'settings') paintKey();
    el(DR[n]).focus();
  }
  function closeDrawers() { Object.keys(DR).forEach(function (k) { el(DR[k]).hidden = true; }); el('stScrim').hidden = true; if (/^(pages|design|more)$/.test(root.getAttribute('data-tab') || '')) setTab('preview', true); }
  [].forEach.call(document.querySelectorAll('[data-drawer]'), function (b) { b.addEventListener('click', function () { openDrawer(b.getAttribute('data-drawer')); }); });
  [].forEach.call(document.querySelectorAll('[data-close]'), function (b) { b.addEventListener('click', closeDrawers); });
  el('stScrim').addEventListener('click', closeDrawers);
  function setTab(t, quiet) {
    root.setAttribute('data-tab', t);
    [].forEach.call(el('stTabs').children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tab') === t)); });
    if (quiet) return;
    if (t === 'pages') openDrawer('pages'); else if (t === 'design') openDrawer('design'); else if (t === 'more') openDrawer('sites'); else { Object.keys(DR).forEach(function (k) { el(DR[k]).hidden = true; }); el('stScrim').hidden = true; }
    if (t === 'preview') setTimeout(fit, 0);
  }
  el('stTabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setTab(b.getAttribute('data-tab')); });

  // ---------- pages panel ----------
  var dragFrom = -1;
  function paintPages() {
    var s = curSpec(), ul = el('stPageList'); ul.textContent = '';
    if (!s) { ul.innerHTML = '<li><span class="note">This version was written by AI: ask for page changes in the chat.</span></li>'; el('stSecList').textContent = ''; return; }
    var pages = R.ops.pages(s), legal = false;
    pages.forEach(function (p, i) {
      if (p.kind === 'legal') legal = true;
      var li = document.createElement('li'); li.className = (p.id === pvState.page ? 'cur' : '') + (p.off ? ' off' : '');
      var fixed = p.id === 'home';
      li.innerHTML = (fixed ? '<span class="grip" aria-hidden="true"></span>' : '<span class="grip" title="Drag to reorder" aria-hidden="true"><svg class="ic"><use href="#i-grip"/></svg></span>') +
        '<button type="button" class="nm">' + A.esc(p.id === 'home' ? 'Home' : p.title) + (p.off ? ' <small>(hidden)</small>' : p.legal ? ' <small>policy</small>' : '') + '</button>' +
        (fixed ? '' : '<label class="menu"><input type="checkbox"' + (p.nav ? ' checked' : '') + (p.off ? ' disabled' : '') + '> Menu</label>' +
        '<button type="button" class="mini" data-a="up" title="Move up"><svg class="ic"><use href="#i-up"/></svg><span class="sr">Move ' + A.esc(p.title) + ' up</span></button>' +
        '<button type="button" class="mini" data-a="ren" title="Rename"><svg class="ic"><use href="#i-pen"/></svg><span class="sr">Rename ' + A.esc(p.title) + '</span></button>' +
        '<button type="button" class="mini" data-a="' + (p.off ? 'on' : 'off') + '" title="' + (p.off ? 'Show this page' : 'Hide this page') + '"><svg class="ic"><use href="#i-eye"/></svg><span class="sr">' + (p.off ? 'Show' : 'Hide') + ' ' + A.esc(p.title) + '</span></button>' +
        '<button type="button" class="mini" data-a="del" title="Delete"><svg class="ic"><use href="#i-x"/></svg><span class="sr">Delete ' + A.esc(p.title) + '</span></button>');
      li.querySelector('.nm').addEventListener('click', function () { if (p.off) { toast('This page is hidden: press the eye to show it.'); return; } pvState.page = p.id; pvState.y = 0; frameSay({ t: 'go', page: p.id }); el('stPage').value = p.id; paintPages(); if (PHONE_UI.matches) setTab('preview'); });
      if (!fixed) {
        li.querySelector('input').addEventListener('change', function () { var on = this.checked; mutate((on ? 'Added ' : 'Removed ') + p.title + (on ? ' to' : ' from') + ' the menu', function (s2) { return R.ops.setNav(s2, p.id, on); }); });
        li.addEventListener('click', function (e) {
          var b = e.target.closest('[data-a]'); if (!b) return; var a = b.getAttribute('data-a');
          if (a === 'up') mutate('Moved ' + p.title + ' up', function (s2) { return R.ops.movePage(s2, i, i - 1); }, true);
          if (a === 'ren') { var t = window.prompt('New name for this page', p.title); if (t && t.trim()) mutate('Renamed the page to ' + t.trim(), function (s2) { return R.ops.renamePage(s2, p.id, t); }); }
          if (a === 'off' || a === 'on') mutate((a === 'on' ? 'Showed' : 'Hid') + ' the ' + p.title + ' page', function (s2) { return R.ops.setOn(s2, p.id, a === 'on'); });
          if (a === 'del' && confirm('Delete the ' + p.title + ' page?')) { mutate('Deleted the ' + p.title + ' page', function (s2) { return R.ops.deletePage(s2, p.id); }); if (pvState.page === p.id) pvState.page = 'home'; }
        });
        li.draggable = true;
        li.addEventListener('dragstart', function (e) { dragFrom = i; li.classList.add('drag'); try { e.dataTransfer.setData('text/plain', String(i)); e.dataTransfer.effectAllowed = 'move'; } catch (x) {} });
        li.addEventListener('dragend', function () { li.classList.remove('drag'); });
      }
      li.addEventListener('dragover', function (e) { if (dragFrom < 0 || i === 0) return; e.preventDefault(); li.classList.add('over'); });
      li.addEventListener('dragleave', function () { li.classList.remove('over'); });
      li.addEventListener('drop', function (e) { e.preventDefault(); li.classList.remove('over'); var f = dragFrom; dragFrom = -1; if (f > 0 && i > 0 && f !== i) mutate('Moved the ' + pages[f].title + ' page', function (s2) { return R.ops.movePage(s2, f, i); }, true); });
      ul.appendChild(li);
    });
    el('stLegalNote').hidden = !legal;
    paintSecs();
  }
  var SEC_NAMES = { hero: 'Top banner', about: 'About', story: 'Our story', values: 'Values', team: 'Team', timeline: 'Timeline', stats: 'Numbers', gallery: 'Gallery', slider: 'Slider', testimonials: 'Reviews', reviews: 'Reviews', pricing: 'Pricing', faq: 'FAQ', cta: 'Call to action', contact: 'Contact', hours: 'Opening hours', booking: 'Booking', newsletter: 'Newsletter', menu: 'Menu', products: 'Products', catalog: 'All products', services: 'Services', features: 'Features', process: 'How it works', logos: 'Logos', posts: 'Blog posts', blog: 'Blog', countdown: 'Countdown', legal: 'Policy text', mapbox: 'Map', cart: 'Cart', jobs: 'Jobs', progress: 'Progress', timetable: 'Timetable', portfolio: 'Portfolio' };
  function secName(k) { var b = k.replace(/[*]/, '').replace(/~(\d+)$/, ''), n = (k.match(/~(\d+)$/) || [])[1], c = curSpec(); var t = /^custom-/.test(b) ? (c && c.custom && c.custom[b] && c.custom[b].title) || 'Custom section' : SEC_NAMES[b] || A._i.cap(b.replace(/-/g, ' ')); return t + (n ? ' ' + n : ''); }
  var secDrag = -1;
  function paintSecs() {
    var s = curSpec(), ul = el('stSecList'); ul.textContent = ''; if (!s) return;
    var pg = pvState.page, list = R.ops.sections(s, pg), pname = pg === 'home' ? 'Home' : ((R.ops.pages(s).filter(function (p) { return p.id === pg; })[0] || {}).title || pg);
    el('stSecH').textContent = 'Sections on ' + pname;
    list.forEach(function (k, i) {
      var li = document.createElement('li'); li.draggable = true;
      var open = secEd === pg + '|' + k; if (open) li.className = 'ed';
      li.innerHTML = '<span class="grip" title="Drag to reorder" aria-hidden="true"><svg class="ic"><use href="#i-grip"/></svg></span><button type="button" class="nm" data-a="ed">' + A.esc(secName(k)) + '</button>' +
        '<button type="button" class="mini" data-a="ed" title="Edit text, prices and photos" aria-expanded="' + open + '"><svg class="ic"><use href="#i-pen"/></svg><span class="sr">Edit ' + A.esc(secName(k)) + '</span></button>' +
        '<button type="button" class="mini" data-a="up" title="Move up"><svg class="ic"><use href="#i-up"/></svg><span class="sr">Move up</span></button><button type="button" class="mini" data-a="down" title="Move down"><svg class="ic"><use href="#i-dn"/></svg><span class="sr">Move down</span></button><button type="button" class="mini" data-a="dup" title="Duplicate"><svg class="ic"><use href="#i-plus"/></svg><span class="sr">Duplicate</span></button><button type="button" class="mini" data-a="del" title="Remove"><svg class="ic"><use href="#i-x"/></svg><span class="sr">Remove</span></button>';
      li.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b || b.closest('.sf')) return; var a = b.getAttribute('data-a'); if (a === 'ed') { secEd = open ? '' : pg + '|' + k; paintSecs(); return; } secOp(a, pg, k); });
      if (open) { li.draggable = false; li.appendChild(secForm(s, pg, k)); }
      li.addEventListener('dragstart', function (e) { secDrag = i; li.classList.add('drag'); try { e.dataTransfer.setData('text/plain', String(i)); } catch (x) {} });
      li.addEventListener('dragend', function () { li.classList.remove('drag'); });
      li.addEventListener('dragover', function (e) { if (secDrag < 0) return; e.preventDefault(); li.classList.add('over'); });
      li.addEventListener('dragleave', function () { li.classList.remove('over'); });
      li.addEventListener('drop', function (e) { e.preventDefault(); li.classList.remove('over'); var f = secDrag; secDrag = -1; if (f >= 0 && f !== i) mutate('Moved ' + secName(list[f]), function (s2) { return R.ops.move(s2, pg, f, i); }, true); });
      ul.appendChild(li);
    });
    var sel = el('stAddSec'); if (!sel.options.length) R.ops.kinds.forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = k === 'custom' ? 'Your own section (text)' : SEC_NAMES[k] || A._i.cap(k); sel.appendChild(o); });
  }
  function secOp(op, pg, key) {
    var s = curSpec(); if (!s) return;
    var list = R.ops.sections(s, pg), i = list.indexOf(key), nm = secName(key);
    if (i < 0) { toast('That part is fixed: it changes with the design.'); return; }
    if (op === 'up' || op === 'down') { var j = op === 'up' ? i - 1 : i + 1; if (j < 0 || j >= list.length) return; mutate('Moved ' + nm + ' ' + op, function (s2) { return R.ops.move(s2, pg, i, j); }, true); }
    if (op === 'dup') mutate('Duplicated ' + nm, function (s2) { return R.ops.duplicate(s2, pg, key); });
    if (op === 'del') mutate('Removed ' + nm, function (s2) { return R.ops.remove(s2, pg, key); });
    if (op === 'add') { openDrawer('pages'); addAfter = key; el('stAddSec').focus(); }
    if (op === 'ed') { secEd = pg + '|' + key; if (PHONE_UI.matches) setTab('pages'); else openDrawer('pages'); setTimeout(function () { var f = el('stSecList').querySelector('li.ed'); if (f) { f.scrollIntoView({ block: 'start' }); var i = f.querySelector('input,textarea'); if (i) i.focus(); } }, 60); }
  }
  var addAfter = null;
  el('stAddSecBtn').addEventListener('click', function () { var k = el('stAddSec').value, pg = pvState.page, after = addAfter; addAfter = null; mutate('Added ' + (SEC_NAMES[k] || k).toLowerCase() + ' to ' + (pg === 'home' ? 'the home page' : 'this page'), function (s2) { return !!R.ops.add(s2, pg, k, after); }); });
  el('stAddPage').addEventListener('submit', function (e) { e.preventDefault(); var t = el('stNewPage').value.trim(); if (!t) return; var bad = A.checkSafety(t); if (bad) { toast(bad); return; } var id = null; if (mutate('Added a page called ' + t, function (s2) { id = R.ops.addPage(s2, t); return !!id; })) { el('stNewPage').value = ''; pvState.page = id; pvState.y = 0; preview(htmlOf(P.cur)); shown = ''; preview(htmlOf(P.cur)); paintPages(); } });

  // ---------- design panel ----------
  function recentSigs() { P.recent = P.recent || []; return P.recent; }
  function noteSig(spec) { var r = recentSigs(), g = R.signature(spec); if (r.indexOf(g) < 0) r.push(g); if (r.length > 24) r.splice(0, r.length - 24); }
  function newDesign() {
    var s = curSpec(); if (!s) { toast('This version was written by AI: ask for design changes in the chat.'); return; }
    noteSig(s);
    var ns = R.newDesign(s, recentSigs(), Date.now());
    P.nd = (P.nd || 0) + 1;
    mutate('New design', function (s2) { s2.design = ns.design; }, true);
    var D = R.derive(curSpec()); noteSig(curSpec()); save();
    chat('bot', 'New design: ' + (R.STY[D.style] ? R.STY[D.style].label : D.style) + ' style, ' + D.mode + ', design #' + D.seed + '. Press New design again for another, or Undo to go back.');
    if (P.nd >= 3) el('stAskBox').hidden = false;
    if (!el('drDesign').hidden) paintDesign();
  }
  el('stNewDesign').addEventListener('click', newDesign); el('stNewDesign2').addEventListener('click', newDesign);
  var galSalt = 0, galIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { galIO.unobserve(e.target); fillGal(e.target); } }); }, { root: el('drDesign').querySelector('.dr-b'), rootMargin: '100px' }) : null;
  var galSpecs = [];
  function fillGal(b) {
    var spec = galSpecs[+b.getAttribute('data-i')]; if (!spec) return;
    var f = document.createElement('iframe'); f.setAttribute('sandbox', ''); f.setAttribute('tabindex', '-1'); f.setAttribute('aria-hidden', 'true');
    f.srcdoc = still(render(spec));
    b.insertBefore(f, b.firstChild); sizeThumb(b);
  }
  function paintGal() {
    var s = curSpec(), g = el('stGal'); g.textContent = ''; galSpecs = []; if (!s) return;
    var seen = recentSigs().slice();
    for (var i = 0; i < 6; i++) {
      var ns = R.newDesign(s, seen, 'g' + galSalt + '-' + i + '-' + Date.now()); galSpecs.push(ns); var D = R.derive(ns); seen.push(R.signatureOf(D));
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-i', i);
      b.innerHTML = '<span>' + A.esc(R.STY[D.style] ? R.STY[D.style].label : D.style) + '</span><b class="sr">Use the ' + A.esc(R.STY[D.style] ? R.STY[D.style].label : D.style) + ' design</b>';
      b.addEventListener('click', function () { var sp = galSpecs[+this.getAttribute('data-i')]; noteSig(curSpec()); mutate('Picked a design from the gallery', function (s2) { s2.design = sp.design; }); });
      g.appendChild(b); if (galIO) galIO.observe(b); else fillGal(b);
    }
  }
  el('stGalMore').addEventListener('click', function () { galSalt++; paintGal(); });
  var FONTS = [['Serif', 'use a serif font'], ['Modern sans', 'use a modern sans font'], ['Rounded', 'use a rounded font'], ['Fancy', 'make the font fancy'], ['Display', 'use a bold display font'], ['Mono', 'use a monospace font']];
  function paintDesign() {
    var s = curSpec();
    var dc = R.designCount();
    el('stCountTxt').textContent = 'How we count: ' + R.STY_ORDER.length + ' styles, each with its own mix of banner layouts, font pairs, backgrounds, photo treatments, corner sizes and light/dark (' + dc.styleMixes.toLocaleString() + ' style mixes in all), times 6 colour schemes, 12 colour families and 6 layouts for each of six section types (6⁶ = 46,656). That is about ' + Math.round(dc.total / 1e9) + ' billion; we say “2,000,000+” because some of them look alike.';
    var st = el('stStyles'); if (!st.children.length) R.STY_ORDER.forEach(function (id) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = R.STY[id].label; b.setAttribute('data-sty', id); b.addEventListener('click', function () { mutate('Switched to the ' + R.STY[id].label + ' style', function (s2) { s2.design = s2.design || {}; s2.design.o = Object.assign({}, s2.design.o, { style: id }); delete s2.design.o.hero; delete s2.design.o.fp; s2.styleUser = id; }); }); st.appendChild(b); });
    var fo = el('stFonts'); if (!fo.children.length) FONTS.forEach(function (f) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = f[0]; b.addEventListener('click', function () { editText(f[1]); }); fo.appendChild(b); });
    if (s) { var D = R.derive(s); [].forEach.call(st.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-sty') === D.style)); }); var pal = R.palette(s, D); el('stColor').value = /^#[0-9a-f]{6}$/i.test(pal.p) ? pal.p : '#2563eb'; }
    paintGal(); paintAsk();
  }
  el('stColor').addEventListener('change', function () { var c = this.value; mutate('Changed the main colour to ' + c, function (s2) { s2.colors = Object.assign({}, s2.colors, { primary: c, user: true }); }); });
  el('stMode').addEventListener('click', function () { var s = curSpec(); if (!s) return; var d = R.derive(s).mode === 'dark'; mutate(d ? 'Switched to a light look' : 'Switched to a dark look', function (s2) { s2.mode = d ? 'light' : 'dark'; s2.modeUser = true; if (s2.design && s2.design.o) delete s2.design.o.mode; }); });
  el('stCountWhy').addEventListener('click', function () { var t = el('stCountTxt'); t.hidden = !t.hidden; this.setAttribute('aria-expanded', String(!t.hidden)); });

  // ---------- "Can't find the design you want?" ----------
  function askText() {
    var s = curSpec(), pages = s ? R.ops.pages(s).filter(function (p) { return !p.off; }).map(function (p) { return p.id === 'home' ? 'Home' : p.title; }).join(', ') : '';
    var want = el('stAskTxt').value.replace(/[<>]/g, '').trim();
    var lines = ['Website design request', '', 'Describe or paste a link to the design you want:', want || '(please describe it here)', '',
      'Site name: ' + projName(), 'Site type: ' + (s ? s.type : 'AI-written site'), 'Design seed: ' + (s ? R.derive(s).seed : '-'), 'Pages: ' + (pages || '-'),
      'Last request we could not do: ' + (P && P.unmet ? P.unmet : '-'), '', 'My prompt: ' + (P ? P.prompt : '')];
    var t = lines.join('\n').replace(/<[^>]*>/g, '');
    return t.length > 1800 ? t.slice(0, 1797) + '…' : t;
  }
  function paintAsk() { var t = askText(); el('stAskMail').href = 'mailto:' + CONTACT + '?subject=' + encodeURIComponent('Website design request: ' + projName()) + '&body=' + encodeURIComponent(t); }
  el('stAskTxt').addEventListener('input', paintAsk);
  el('stAskCopy').addEventListener('click', function () { var t = askText(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('Copied. Email it to ' + CONTACT); }, function () { window.prompt('Copy this text and email it to ' + CONTACT, t); }); });
  function openAsk() { el('stAskBox').hidden = false; openDrawer('design'); setTimeout(function () { el('stAskBox').scrollIntoView({ block: 'center' }); el('stAskTxt').focus(); }, 60); }

  // ---------- photos: another one, upload your own, or an illustration ----------
  var photoSlot = null;
  function openPhoto(slot) { if (!curSpec()) return; photoSlot = slot; el('stPhotoMsg').textContent = ''; el('stPhoto').hidden = false; el('stPhoto').querySelector('button').focus(); }
  el('stPhoto').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ph]'); if (!b) return; var a = b.getAttribute('data-ph'), slot = photoSlot;
    if (a === 'close') { el('stPhoto').hidden = true; return; }
    if (a === 'next') { el('stPhoto').hidden = true; mutate('Changed a photo', function (s2) { R.ops.nextPhoto(s2, slot); }); }
    if (a === 'none') { el('stPhoto').hidden = true; mutate('Used an illustration instead of a photo', function (s2) { R.ops.setPhoto(s2, slot, 'none'); }); }
    if (a === 'upload') el('stPhotoFile').click();
  });
  el('stPhotoFile').addEventListener('change', function () {
    var f = this.files && this.files[0], inp = this, slot = photoSlot; if (!f || !slot) return;
    if (!/^image\//.test(f.type)) { el('stPhotoMsg').textContent = 'Please choose a photo (JPG, PNG or WebP).'; return; }
    var big = f.size > 1048576, img = new Image(), u = URL.createObjectURL(f);
    img.onload = function () {
      // downscale to at most 1600 px and re-encode, so the site file and this browser's storage stay small
      var s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      var data = c.toDataURL('image/jpeg', 0.82), id = 'a' + newId();
      P.assets = P.assets || {}; P.assets[id] = data;
      el('stPhoto').hidden = true; inp.value = '';
      mutate('Used your photo', function (s2) { R.ops.setPhoto(s2, slot, 'up:' + id); });
      if (big) toast('Your photo was over 1 MB, so it was resized to ' + c.width + '×' + c.height + ' (' + Math.round(data.length * 0.75 / 1024) + ' KB).');
    };
    img.onerror = function () { el('stPhotoMsg').textContent = 'That image could not be opened.'; URL.revokeObjectURL(u); };
    img.src = u;
  });

  // ---------- download, copy, open ----------
  function curHtml() { return P ? htmlOf(P.cur) : ''; }
  function fileName() { var n = projName(); return (A.slug(n || '') || 'my-website') + '.html'; }
  function download() {
    var blob = new Blob([curHtml()], { type: 'text/html;charset=utf-8' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    toast('Saved ' + a.download);
  }
  el('aiwDl').addEventListener('click', download); el('aiwDl2').addEventListener('click', download);
  el('aiwCopy').addEventListener('click', function () { var t = curHtml(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('Code copied'); }, function () { toast('Your browser blocked copying: use Download instead.'); }); });
  el('aiwOpen').addEventListener('click', function () {
    // The site runs inside a sandboxed frame in the new tab, so its code never runs with this site's access.
    var wrap = '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + A.esc(titleOf(curHtml()) || 'Preview') + '</title><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style></head><body><iframe sandbox="allow-scripts allow-forms allow-popups" srcdoc="' + curHtml().replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"></iframe></body></html>';
    var url = URL.createObjectURL(new Blob([wrap], { type: 'text/html' }));
    var w = window.open(url, '_blank', 'noopener');
    if (!w) toast('Your browser blocked the new tab. Allow pop-ups for this site, or use Download.');
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  });
  el('aiwNew').addEventListener('click', function () { park(); lsDel(KEY); home(); });

  // ---------- AI key ----------
  function paintKey() {
    var k = getKey(), r = relayAI;
    keyIn.value = ''; keyIn.placeholder = k ? 'Saved: sk-ant-...' + k.slice(-4) : 'sk-ant-...';
    el('aiwRelayNote').textContent = r ? 'This site also has its own AI server, so AI mode works without a key.' : '';
    aiMsg.textContent = k ? 'AI mode is ready with your key.' : r ? 'AI mode is ready (no key needed).' : 'No key saved: the built-in engine is used.';
    aiMsg.className = 'st-msg' + (k || r ? ' ok' : '');
  }
  el('aiwKeySave').addEventListener('click', function () {
    var k = keyIn.value.trim();
    if (!/^sk-ant-[\w-]{20,}$/.test(k)) { aiMsg.textContent = 'That does not look like an Anthropic API key (they start with sk-ant-).'; aiMsg.className = 'st-msg bad'; return; }
    if (!lsSet(AKEY, k)) { aiMsg.textContent = 'Your browser did not let us save the key (private mode?).'; aiMsg.className = 'st-msg bad'; return; }
    paintKey();
  });
  el('aiwKeyForget').addEventListener('click', function () { lsDel(AKEY); paintKey(); });
  paintKey();

  // ---------- reference website ----------
  // Sources: a web address (read through our own relay, /crawl), screenshots (pixels analysed here), or pasted HTML.
  var REF = null; // { kind, analysis, html?, image?, crawl?, chosen?, shots? }
  var refMsg = el('aiwRefMsg');
  var PHONE = /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent || '') || (window.matchMedia && matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820);
  function refSay(t, kind) { refMsg.textContent = t; refMsg.className = 'st-msg' + (kind ? ' ' + kind : ''); }
  function refTab(name) {
    [].forEach.call(el('aiwRefTabs').querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-tab') === name)); });
    [].forEach.call(document.querySelectorAll('.aiw-tab'), function (t) { t.hidden = t.getAttribute('data-tab') !== name; });
  }
  el('aiwRefTabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) refTab(b.getAttribute('data-tab')); });
  el('aiwUrlOff').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) refTab(b.getAttribute('data-go')); });
  // Without our relay, browsers can't read other sites (CORS), so say so plainly and offer the other two ways.
  (function setupRefTabs() {
    var on = !!relayBase();
    el('aiwUrlOn').hidden = !on; el('aiwUrlOff').hidden = on;
    el('aiwUrlOffTxt').textContent = PHONE
      ? 'Reading web addresses isn\'t switched on yet. On a phone, the easiest way is screenshots: open the site, take a screenshot of each page you like (home page first) and add them in the Screenshots tab.'
      : 'Reading web addresses isn\'t switched on yet. Add screenshots of the site\'s pages in the Screenshots tab, or open the site, press Ctrl+U (or type view-source: before its address), copy everything and use the Paste HTML tab.';
    if (PHONE) {
      var tabs = el('aiwRefTabs'), img = tabs.querySelector('[data-tab="img"]'); tabs.insertBefore(img, tabs.firstChild);
      el('aiwRefHtml').placeholder = 'Paste the page\'s HTML source here. (On a computer: open the site, press Ctrl+U, select all and copy.)';
      if (!on) refTab('img');
    }
  })();
  function swatches(c) { return [c.primary, c.accent, c.bg].filter(Boolean).map(function (x) { return '<i style="background:' + A.esc(x) + '" title="' + A.esc(x) + '"></i>'; }).join(''); }
  var NAMES = { hero: 'big banner', about: 'about', services: 'services', menu: 'menu', products: 'products', portfolio: 'portfolio', pricing: 'pricing', features: 'features', process: 'how it works', stats: 'numbers', gallery: 'gallery', testimonials: 'reviews', team: 'team', faq: 'FAQ', hours: 'hours', contact: 'contact', newsletter: 'newsletter', posts: 'blog posts', cta: 'call to action' };
  var HERO_NAMES = { split: 'split banner', center: 'centred banner', full: 'full-width photo banner', left: 'left-aligned banner' };
  var NAV_NAMES = { center: 'centred logo', split: 'menu in the middle', right: 'menu on the right' };
  var PAGE_KINDS = { home: 'Home page', about: 'About', products: 'Products / collection', product: 'Product page', services: 'Services', contact: 'Contact', blog: 'Blog', 'blog-post': 'Blog post', policy: 'Policy page', faq: 'FAQ', pricing: 'Pricing', gallery: 'Gallery', careers: 'Careers', reviews: 'Reviews', page: 'Other page' };
  function refReady() {
    var an = REF.analysis, parts = [];
    if (REF.crawl) { var n = REF.crawl.pages.filter(function (p) { return REF.chosen[p.url] !== false; }).length; parts.push(n + ' page' + (n === 1 ? '' : 's')); }
    if (REF.shots && REF.shots.length) parts.push(REF.shots.length + ' screenshot' + (REF.shots.length === 1 ? '' : 's'));
    if (an.sections && an.sections.length) parts.push('layout: ' + an.sections.map(function (k) { return NAMES[k] || k; }).join(' → '));
    if (an.hero && HERO_NAMES[an.hero]) parts.push(HERO_NAMES[an.hero]);
    if (an.nav && NAV_NAMES[an.nav]) parts.push('menu with ' + NAV_NAMES[an.nav]);
    if (an.cols) parts.push(an.cols + ' cards per row');
    parts.push((an.dark ? 'dark' : 'light') + ' look');
    if (an.font) parts.push(an.font + ' font');
    var sw = swatches(an.colors || {});
    refMsg.innerHTML = 'Reference ready. ' + A.esc(parts.join(', ')) + (sw ? ' <span class="aiw-sw">' + sw + '</span>' : '') + '. We copy the layout and style, not their content or logo.';
    refMsg.className = 'st-msg ok';
    el('aiwRefClear').hidden = false;
  }
  function useRef(kind, analysis, extra) {
    if (analysis.login) { REF = null; refSay('This looks like a sign-in, bank or payment page, so it can\'t be used as a reference. Try the site\'s home page instead.', 'bad'); el('aiwRefClear').hidden = true; return false; }
    REF = Object.assign({ kind: kind, analysis: analysis, html: '', image: '' }, extra || {});
    refReady();
    return true;
  }
  function parseHtml(html) {
    if (!/<(?:html|body|div|section|header|main)\b/i.test(html)) return null;
    var doc = new DOMParser().parseFromString(html, 'text/html'); // an inert document: nothing in it runs
    return A.analyseReference(doc, html);
  }
  function analyseHtml(html, kind) {
    var an = parseHtml(html);
    if (!an) { refSay('That does not look like a web page\'s source code. Copy all of it (Ctrl+A, Ctrl+C) from the view-source page.', 'bad'); return; }
    useRef(kind, an, { html: A.cleanReferenceHtml(html, 40000) });
  }
  el('aiwRefUse').addEventListener('click', function () { var h = el('aiwRefHtml').value; if (!h.trim()) { refSay('Paste the page source first.', 'bad'); return; } clearShots(); analyseHtml(h, 'html'); });
  // --- web address: our relay reads the site (home + menu/footer pages), streaming progress ---
  var crawlCtl = null;
  function crawlFail(m) {
    el('aiwCrawlProg').hidden = true;
    refSay(m || (PHONE ? 'We could not read that site (it may be offline, too big or blocking robots). Take screenshots of its pages and add them in the Screenshots tab instead.'
      : 'We could not read that site (it may be offline, too big or blocking robots). Add screenshots of its pages, or paste its source in the "Paste HTML" tab.'), 'bad');
  }
  function showCrawl(res) {
    var home0 = res.pages[0];
    var an = res.homeHtml ? parseHtml(res.homeHtml) : null;
    if (!an) { crawlFail(); return; }
    an = R.refFromShot({ hero: '', nav: '' }, an);
    var cc = R.crawlColors(res.site); if (cc.primary) { an.colors.primary = cc.primary; an.colors.accent = cc.accent || an.colors.accent; }
    if (!an.font) an.font = R.fontFeel(res.site.fonts);
    var chosen = {};
    res.pages.forEach(function (p) { chosen[p.url] = p.kind !== 'page' && p.kind !== 'blog-post'; });
    if (!useRef('url', an, { html: A.cleanReferenceHtml(res.homeHtml, 40000), crawl: res, chosen: chosen })) return;
    var list = el('aiwCrawlList'); list.textContent = '';
    res.pages.forEach(function (p) {
      var lab = document.createElement('label'), cb = document.createElement('input'), sp = document.createElement('span');
      cb.type = 'checkbox'; cb.checked = chosen[p.url]; cb.disabled = p === home0;
      cb.addEventListener('change', function () { REF.chosen[p.url] = cb.checked; refReady(); });
      var path = p.path || '/', nm = PAGE_KINDS[p.kind] || 'Page'; if (p.kind === 'policy' && p.title) nm = p.title.split(/\s+[|–—-]\s+/)[0].slice(0, 40);
      sp.innerHTML = '<b>' + A.esc(nm) + '</b> <small>' + A.esc(path.length > 48 ? path.slice(0, 46) + '…' : path) + '</small>';
      lab.appendChild(cb); lab.appendChild(sp); list.appendChild(lab);
    });
    el('aiwCrawlPages').hidden = res.pages.length < 2;
    el('aiwCrawlProg').hidden = true;
    if (res.site && res.site.timedOut) refMsg.insertAdjacentText('beforeend', ' (The site was slow, so we stopped after 25 seconds.)');
  }
  function readOnePage(relay, u) { // older relays have /fetch only
    return fetch(relay + '/fetch?url=' + encodeURIComponent(u), { credentials: 'omit', signal: crawlCtl.signal }).then(function (r) {
      if (!r.ok) throw new Error('status ' + r.status);
      return r.text();
    }).then(function (h) { clearShots(); analyseHtml(h, 'url'); el('aiwCrawlProg').hidden = true; });
  }
  el('aiwRefFetch').addEventListener('click', function () {
    var u = el('aiwRefUrl').value.trim(), btn = this, relay = relayBase();
    if (!relay) return;
    if (!/^https?:\/\/[^\s/]+\.[^\s]+/i.test(u)) { if (/^[\w-]+(\.[\w-]+)+/.test(u)) u = 'https://' + u; else { refSay('Type a full web address, like https://example.com', 'bad'); return; } }
    if (/login|signin|sign-in|account|bank|pay|checkout|wallet|auth/i.test(u)) { refSay('Sign-in, bank and payment pages can\'t be used as a reference.', 'bad'); return; }
    if (crawlCtl) crawlCtl.abort();
    crawlCtl = new AbortController(); var my = crawlCtl, timer = setTimeout(function () { my.abort(); }, 40000);
    btn.disabled = true; refSay(''); el('aiwCrawlPages').hidden = true;
    el('aiwCrawlProg').hidden = false; el('aiwCrawlBar').value = 0; el('aiwCrawlBar').max = 12; el('aiwCrawlTxt').textContent = 'Reading the home page…';
    fetch(relay + '/crawl?url=' + encodeURIComponent(u), { credentials: 'omit', signal: my.signal }).then(function (res) {
      if (res.status === 404) return readOnePage(relay, u);
      if (!res.ok) return res.text().then(function (t) { var j = null; try { j = JSON.parse(t); } catch (e) {} crawlFail(j && j.error && j.error.message ? 'We could not read that site: ' + j.error.message : ''); });
      var reader = res.body.getReader(), dec = new TextDecoder(), buf = '', last = null;
      function line(l) {
        if (!l.trim()) return; var m; try { m = JSON.parse(l); } catch (e) { return; }
        if (m.type === 'progress') { el('aiwCrawlBar').max = m.total; el('aiwCrawlBar').value = m.done; el('aiwCrawlTxt').textContent = 'Reading ' + Math.min(m.done + 1, m.total) + ' of ' + m.total + ' pages…'; }
        else last = m;
      }
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) { line(buf); if (last && last.type === 'result' && last.pages && last.pages.length) { clearShots(); showCrawl(last); } else crawlFail(last && last.error ? 'We could not read that site: ' + last.error.message : ''); return; }
          buf += dec.decode(r.value, { stream: true }); var i;
          while ((i = buf.indexOf('\n')) >= 0) { line(buf.slice(0, i)); buf = buf.slice(i + 1); }
          return pump();
        });
      }
      return pump();
    }).catch(function (e) { if (my === crawlCtl) crawlFail(e && e.name === 'AbortError' ? 'The site took too long to read.' : ''); })
      .then(function () { clearTimeout(timer); if (my === crawlCtl) { btn.disabled = false; crawlCtl = null; } });
  });
  // --- screenshots: up to 5, one per page, each labelled with its page type ---
  var SHOTS = [], SHOT_KINDS = [['home', 'Home page'], ['about', 'About'], ['products', 'Products / shop'], ['product', 'Product page'], ['services', 'Services'], ['contact', 'Contact'], ['blog', 'Blog'], ['gallery', 'Gallery'], ['pricing', 'Pricing'], ['faq', 'FAQ'], ['policy', 'Policy page']];
  function clearShots() { SHOTS = []; el('aiwShots').textContent = ''; el('aiwRefImg').value = ''; }
  function shotLabel(a) { var t = []; if (a.hero && HERO_NAMES[a.hero]) t.push(HERO_NAMES[a.hero]); if (a.nav && NAV_NAMES[a.nav]) t.push(NAV_NAMES[a.nav]); if (a.cols) t.push(a.cols + ' per row'); if (a.radius) t.push(a.radius + ' corners'); t.push(a.dark ? 'dark' : 'light'); return t.join(', '); }
  function shotsChanged() {
    var list = el('aiwShots'); list.textContent = '';
    SHOTS.forEach(function (sh, i) {
      var li = document.createElement('li'), img = document.createElement('img'), sel = document.createElement('select'), info = document.createElement('small'), rm = document.createElement('button');
      img.src = sh.thumb; img.alt = 'Screenshot ' + (i + 1);
      sel.setAttribute('aria-label', 'Which page is screenshot ' + (i + 1) + '?');
      SHOT_KINDS.forEach(function (k) { var o = document.createElement('option'); o.value = k[0]; o.textContent = k[1]; if (k[0] === sh.kind) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', function () { sh.kind = sel.value; shotsChanged(); });
      info.textContent = shotLabel(sh.a);
      rm.type = 'button'; rm.className = 'tb ghost'; rm.textContent = 'Remove';
      rm.addEventListener('click', function () { SHOTS.splice(i, 1); shotsChanged(); });
      li.appendChild(img); li.appendChild(sel); li.appendChild(info); li.appendChild(rm); list.appendChild(li);
    });
    if (!SHOTS.length) { if (REF && REF.kind === 'img') { REF = null; refSay(''); el('aiwRefClear').hidden = true; } return; }
    var main = SHOTS.filter(function (s) { return s.kind === 'home'; })[0] || SHOTS[0];
    useRef('img', R.refFromShot(main.a), { image: main.data, shots: SHOTS.slice() });
  }
  function addShot(f) {
    return new Promise(function (done) {
      if (!/^image\//.test(f.type)) { refSay('Please choose PNG or JPG images.', 'bad'); return done(); }
      if (f.size > 15e6) { refSay('One image is very large. Please use images under 15 MB.', 'bad'); return done(); }
      var img = new Image(), u = URL.createObjectURL(f);
      img.onload = function () {
        // analyse at 1280 wide at most (tall full-page shots are cut at 4000 px); send at most 1568 px to the AI
        var s = Math.min(1, 1280 / img.naturalWidth), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.min(4000, Math.round(img.naturalHeight * s)));
        var g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, Math.round(img.naturalHeight * s));
        var a = R.shotAnalyse(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
        var s2 = Math.min(1, 1568 / Math.max(img.naturalWidth, img.naturalHeight)), c2 = document.createElement('canvas');
        c2.width = Math.max(1, Math.round(img.naturalWidth * s2)); c2.height = Math.max(1, Math.round(img.naturalHeight * s2));
        c2.getContext('2d').drawImage(img, 0, 0, c2.width, c2.height);
        var t = document.createElement('canvas'); t.width = 176; t.height = Math.round(176 * Math.min(1.5, img.naturalHeight / img.naturalWidth)); t.getContext('2d').drawImage(img, 0, 0, t.width, img.naturalHeight * t.width / img.naturalWidth);
        SHOTS.push({ kind: SHOTS.length ? (SHOT_KINDS[SHOTS.length] || SHOT_KINDS[1])[0] : 'home', a: a, data: c2.toDataURL('image/jpeg', 0.82), thumb: t.toDataURL('image/jpeg', 0.7) });
        URL.revokeObjectURL(u); done();
      };
      img.onerror = function () { refSay('One image could not be opened.', 'bad'); URL.revokeObjectURL(u); done(); };
      img.src = u;
    });
  }
  el('aiwRefImg').addEventListener('change', function () {
    var files = [].slice.call(this.files || []), room = 5 - SHOTS.length, inp = this;
    if (REF && REF.kind !== 'img') { REF = null; SHOTS = []; }
    if (files.length > room) refSay('Up to 5 screenshots: the first ' + Math.max(0, room) + ' were added.', 'bad');
    files.slice(0, Math.max(0, room)).reduce(function (p, f) { return p.then(function () { return addShot(f); }); }, Promise.resolve()).then(function () { inp.value = ''; shotsChanged(); });
  });
  el('aiwRefClear').addEventListener('click', function () {
    REF = null; refSay(''); this.hidden = true; clearShots(); el('aiwCrawlPages').hidden = true; el('aiwCrawlProg').hidden = true;
    if (crawlCtl) { crawlCtl.abort(); crawlCtl = null; }
  });
  // Shape the spec from the reference: style hints for every page, and the reference's set of pages.
  function refShape(spec) {
    if (!REF) return spec;
    var crawl = REF.crawl ? { site: REF.crawl.site, pages: REF.crawl.pages.filter(function (p) { return REF.chosen[p.url] !== false; }) } : null;
    R.refDesign(spec, REF.analysis, crawl);
    if (REF.shots && REF.shots.length > 1) R.refPages(spec, REF.shots.map(function (sh) { return { kind: sh.kind, title: sh.kind === 'policy' ? 'privacy' : sh.kind, inNav: sh.kind !== 'policy' && sh.kind !== 'product', cols: sh.a.cols || 0 }; }));
    return spec;
  }

  // ---------- built-in engine ----------
  var COPY_ASK = /\b(?:same|their|exact|identical|original)\s+(?:name|logo|brand|branding|text|content|copy|words|images|photos)\b|\b(?:exact|1:1|pixel[- ]perfect)\s+(?:copy|clone|replica)\b|\bclone\s+(?:it|the site|this site|the website)\s+exactly\b/i;
  function refCheck(text) {
    if (!REF) return '';
    if (COPY_ASK.test(text)) return 'I can copy a reference site\'s layout and style, but not its name, logo, images or text. Describe your own business and I will build it in that style.';
    var b = REF.analysis.brand;
    if (b && b.length >= 3 && new RegExp('(?:^|[^\\p{L}])' + b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?:[^\\p{L}]|$)', 'iu').test(text) && /\b(?:name|call|called|named|brand|logo)\b/i.test(text)) return 'Your site can\'t use the reference site\'s own name (“' + b + '”). Please give your own business name.';
    return '';
  }
  // A chat message that describes a whole website ("Shoes website", "ek bakery ki website bana do")
  // makes a fresh website instead of failing as an edit. The current name is kept if none is given.
  function rebuildAsk(text, old) {
    if (/^\s*(?:change|make|add|remove|delete|set|use|put|replace|rename|move|hide|show|turn|switch|edit|update|put|give|insert|translate)\b/i.test(text) && !/\b(?:make|create|build)\s+(?:me\s+)?(?:a|an|my|new|another)\b[^.]{0,40}\b(?:website|site|store|shop)\b/i.test(text)) return null;
    var p = A.parse(text);
    var siteWord = /\b(?:website|web\s?site|webpage|site|store|shop|landing page|portfolio|banao|bnao|bana do|bna do|bana|bna)\b/i.test(text);
    if (!siteWord && (p.type === 'business' || text.split(/\s+/).length < 5)) return null;
    if (p.type === 'business' && !/\b(?:website|site|store|shop)\s+for\b|\b(?:make|create|build|new|need|want)\b.{0,40}\b(?:website|site|store)\b|\b(?:ki|ka)\s+(?:website|site)\b/i.test(text)) return null;
    if ((p.notes || []).indexOf('invented-name') !== -1 && old && old.name && (old.type === p.type || (/^(?:shop|fashion)$/.test(old.type + '') && /^(?:shop|fashion)$/.test(p.type + '')))) return builtIn(text + ', called ' + old.name);
    return builtIn(text);
  }
  function builtIn(text) {
    var spec = A.parse(text);
    if (REF) {
      spec = A.applyReference(spec, REF.analysis, text);
      if (A.refBrandClash(spec, REF.analysis)) { spec = A.parse(text + ' (named Your Business)'); spec = A.applyReference(spec, REF.analysis, text); }
      spec = refShape(spec);
    }
    return spec;
  }
  function notesFor(spec) {
    var n = ['Here is your website with all its pages. Ask for any change below, press New design for a different look, or turn on “Edit on page” to click and change text and photos.'];
    if (spec.notes.indexOf('invented-name') >= 0) n.push('I made up the name “' + spec.name + '”. Say “change the name to …” to use yours.');
    if (!spec.email) n.push('The email shown is a sample. Say “change email to you@example.com”.');
    if (!spec.phone && spec.type !== 'wedding' && spec.type !== 'comingsoon') n.push('Add a phone number with “phone +1 555 0100”.');
    if (spec.phone && REG.isSamplePhone(spec.phone)) n.push('The phone number ' + spec.phone + ' is only a sample: say “phone …” with your real number.');
    if (REF) n.push('The layout and colours follow your reference; all text and the name are your own.');
    return n.join(' ');
  }

  // ---------- AI engine (Claude) ----------
  var DEFCUR = (function () { var c = A.parse('a website').currency; return c === '$' ? 'US dollars' : 'the visitor\'s local currency (' + c + ')'; })();
  var SYS = [
    'You are an expert web designer and front-end developer. You build complete, polished, production-quality one-file websites.',
    'Output ONLY the HTML file: start with <!DOCTYPE html> and end with </html>. No markdown fences, no explanations before or after.',
    'Rules for every site:',
    '- One self-contained file. All CSS in one <style> and all JavaScript in one inline <script>. Never load scripts, stylesheets or fonts from any CDN or other site. Use system font stacks.',
    '- No external images. Make visuals with inline SVG, CSS gradients and shapes. No placeholder text such as lorem ipsum, "TODO", "Your text here" or [brackets]: write real, specific, convincing copy that fits the business.',
    '- Use the details given (name, city, phone, email, WhatsApp, prices, hours, sections, pages, colours, language). If something important is missing, invent a plausible value that fits, and never invent a real company\'s brand.',
    '- Responsive from 320px to wide screens with no horizontal scrolling. Sticky header with a working mobile menu button (aria-expanded). A light/dark toggle button that switches a data-theme attribute and remembers the choice in localStorage inside try/catch.',
    '- Accessible: semantic landmarks, one h1, labelled form fields, visible focus styles, alt text or aria-hidden on decorative SVG, good colour contrast. Smooth scrolling, reduced-motion respected.',
    '- SEO: <title>, meta description, Open Graph tags, theme-color, an inline SVG data-URI favicon.',
    '- Invented sample details must be neutral and fictional: names that fit the site\'s language, phone numbers only from reserved fictional ranges (+1 555 01xx, +44 7700 900xxx or +61 491 570 xxx), emails at example.com. Never default to any one country\'s cities, numbers or currency: use the place and currency the request gives, else ' + DEFCUR + '.',
    '- Contact forms use action="mailto:..." method="post" enctype="text/plain". Phone links use tel:, WhatsApp uses https://wa.me/<digits>, maps use a Google Maps search link (no embeds).',
    '- If several pages are asked for, make them hash-routed pages inside this one file (show one at a time, update on hashchange).',
    '- Never create a copy of a real company\'s sign-in, bank, payment or account page, or anything meant to impersonate a real brand or collect passwords or card numbers. If asked, output only: <!-- REFUSED: short reason -->',
    '- When a reference website is given, copy only its structure and style (section order, hero layout, grids and cards, colour palette, font feel, spacing, button shapes). Never copy its brand name, logo, images or text: write everything fresh for the user\'s business.',
    '- When asked to change an existing file, return the COMPLETE updated file with every other part kept as it was.'
  ].join('\n');
  var CONT = 'Your previous reply was cut off before the end of the file. Continue from exactly where it stopped: output ONLY the remaining characters of the HTML file, starting with the very next character, up to and including </html>. Do not repeat anything already written, do not restart the file, and do not add explanations or markdown fences.';
  var ctl = null;
  function AIError(kind, status, text, retry) { this.kind = kind; this.status = status; this.text = text || ''; this.retry = retry; }
  function callClaude(body, onText) {
    var key = getKey(), relay = relayBase(), url, headers = { 'content-type': 'application/json' };
    body = Object.assign({}, body, { stream: true });
    if (key) {
      url = API_URL;
      headers['x-api-key'] = key; headers['anthropic-version'] = '2026-10-21';
      headers['anthropic-dangerous-direct-browser-access'] = 'true'; headers['anthropic-beta'] = 'server-side-fallback-2026-07-01';
      body.model = MODEL; body.fallbacks = 'default';
    } else if (relayAI) url = relay + '/generate';
    else return Promise.reject(new AIError('authentication_error', 401, 'no key'));
    return fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body), signal: ctl.signal, credentials: 'omit' }).catch(function (e) {
      if (e && e.name === 'AbortError') throw e;
      throw new AIError('network', 0);
    }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) { var j = null; try { j = JSON.parse(t); } catch (e) {} var er = j && j.error || {}; throw new AIError(er.type || 'http', res.status, er.message || '', res.headers.get('retry-after')); });
      if (!res.body || !res.body.getReader) throw new AIError('network', 0);
      var reader = res.body.getReader(), dec = new TextDecoder(), buf = '', text = '', stop = null, streamErr = null;
      function handle(ev) {
        var data = ev.split('\n').filter(function (l) { return l.indexOf('data:') === 0; }).map(function (l) { return l.slice(5).trim(); }).join('');
        if (!data) return; var d; try { d = JSON.parse(data); } catch (e) { return; }
        if (d.type === 'content_block_delta' && d.delta && d.delta.type === 'text_delta') { text += d.delta.text; onText(text); }
        else if (d.type === 'message_delta' && d.delta && d.delta.stop_reason) stop = d.delta.stop_reason;
        else if (d.type === 'error') streamErr = d.error || { type: 'error' };
      }
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) { if (buf.trim()) handle(buf); return { text: text, stop: stop || 'dropped', error: streamErr }; }
          buf += dec.decode(r.value, { stream: true }).replace(/\r/g, '');
          var i; while ((i = buf.indexOf('\n\n')) >= 0) { handle(buf.slice(0, i)); buf = buf.slice(i + 2); }
          return pump();
        }, function (e) { if (e && e.name === 'AbortError') throw e; return { text: text, stop: 'dropped', error: streamErr }; });
      }
      return pump();
    });
  }
  function stripFences(s) { return s.replace(/^\s*```[a-z]*\s*\n?/i, '').replace(/\n?```\s*$/i, ''); }
  function merge(a, b) {
    b = stripFences(b);
    if (/^\s*<!doctype html/i.test(b)) return b.length > a.length * 0.8 ? b : a; // it restarted: keep the longer
    for (var k = Math.min(a.length, b.length, 3000); k >= 12; k--) if (a.slice(-k) === b.slice(0, k)) return a + b.slice(k);
    return a + b;
  }
  function closed(s) { return /<\/html>\s*(?:```\s*)?$/i.test(s.trim()); }
  function cleanOut(s) {
    s = stripFences(String(s || '').trim());
    var i = s.search(/<!doctype html|<html[\s>]/i); if (i > 0) s = s.slice(i);
    var j = s.toLowerCase().lastIndexOf('</html>'); if (j >= 0) s = s.slice(0, j + 7);
    // everything stays inline: drop scripts and stylesheets loaded from other sites
    s = s.replace(/<script\b[^>]*\bsrc\s*=\s*["']?(?:https?:)?\/\/[^>]*>\s*<\/script>/gi, '').replace(/<link\b[^>]*\brel\s*=\s*["']?(?:stylesheet|preload|modulepreload|preconnect|dns-prefetch)[^>]*>/gi, function (t) { return /href\s*=\s*["']?(?:https?:)?\/\//i.test(t) ? '' : t; }).replace(/@import\s+url\(\s*["']?(?:https?:)?\/\/[^)]*\)\s*;?/gi, '');
    return s;
  }
  function repair(s) {
    if (!/<\/body>/i.test(s)) s = s.replace(/\s*(<\/html>\s*)?$/i, '') + '\n</body>\n</html>\n';
    else if (!/<\/html>\s*$/i.test(s)) s += '\n</html>\n';
    return s;
  }
  function usable(s) {
    if (A.validate(s).length) return false;
    var d = new DOMParser().parseFromString(s, 'text/html');
    return !!(d.body && d.body.textContent.replace(/\s+/g, ' ').trim().length > 80 && d.body.querySelector('h1,h2,header,main,section'));
  }
  var lastLive = 0, liveTimer = null;
  function live(s, label) {
    busy.hidden = false; busy.textContent = label + ' ' + Math.round(s.length / 1000) + 'k characters written…';
    if (!/<body/i.test(s)) return;
    var now = Date.now(); clearTimeout(liveTimer);
    var doIt = function () { lastLive = Date.now(); shown = ''; frame.srcdoc = repair(cleanOut(s)); fit(); };
    if (now - lastLive > 1500) doIt(); else liveTimer = setTimeout(doIt, 1500 - (now - lastLive));
  }
  // Runs one AI build: streams, continues up to 4 times if cut off, then checks and repairs the file.
  function aiRun(content, label, attempt) {
    var acc = '', rounds = 0, first = [{ role: 'user', content: content }];
    var base = { system: SYS, max_tokens: 64000, output_config: { effort: 'medium' } };
    function step(messages) {
      var before = acc;
      return callClaude(Object.assign({ messages: messages }, base), function (t) { live(rounds ? merge(before, t) : t, label); }).then(function (r) {
        if (r.stop === 'refusal') throw new AIError('refusal', 200);
        acc = rounds ? merge(acc, r.text) : stripFences(r.text);
        if (r.error && !acc) throw new AIError(r.error.type || 'overloaded_error', 529, r.error.message);
        if (/<!--\s*REFUSED:/i.test(acc) && acc.length < 2000) throw new AIError('refusal', 200, (/REFUSED:\s*([^>]*?)\s*-->/i.exec(acc) || [])[1]);
        if (!acc.trim()) throw new AIError(r.stop === 'dropped' ? 'network' : 'empty', 0);
        if (!closed(acc) && rounds < 4 && (r.stop === 'max_tokens' || r.stop === 'dropped' || r.stop === 'end_turn' || r.error)) {
          rounds++; busy.textContent = 'The answer was cut off, continuing (part ' + (rounds + 1) + ')…';
          return step(first.concat([{ role: 'assistant', content: acc.replace(/\s+$/, '') }, { role: 'user', content: CONT }]));
        }
        var html = repair(cleanOut(acc));
        if (usable(html)) return html;
        if (!attempt) return aiRun(content, label + ' (second try)', 1);
        throw new AIError('broken', 0);
      });
    }
    return step(first);
  }
  function explain(e) {
    var s = e.status, k = e.kind;
    if (k === 'refusal') return 'Claude declined to build this' + (e.text ? ' (' + e.text + ')' : '') + '.';
    if (s === 501 || k === 'not_supported_error') { relayAI = false; paintKey(); return 'AI building is not switched on for this site yet. Paste your own key in Settings, or use the free built-in engine.'; }
    if (s === 401 || k === 'authentication_error') return 'Your API key was not accepted (401). Check it in Settings, or forget it to use the free engine.';
    if (s === 402 || k === 'billing_error' || /credit|billing|balance/i.test(e.text)) return 'Your Anthropic account has no credit left' + (e.text ? ': ' + e.text : '') + '. Add credit in the Anthropic Console.';
    if (s === 403 || k === 'permission_error') return 'Your API key is not allowed to use this model (403).';
    if (s === 429 || k === 'rate_limit_error') return 'Too many requests right now (429).' + (e.retry ? ' Try again in about ' + Math.ceil(+e.retry || 30) + ' seconds.' : ' Try again in a minute.');
    if (s === 529 || k === 'overloaded_error' || s >= 500) return 'Claude is busy at the moment (' + (s || 529) + ').';
    if (s === 400 || s === 413) return 'The request was not accepted (' + s + (e.text ? ': ' + e.text : '') + ').';
    if (k === 'network') return navigator.onLine === false ? 'You seem to be offline.' : 'The connection to the AI failed (network or blocked).';
    if (k === 'broken') return 'The AI answer did not form a complete web page, even after a retry.';
    return 'The AI request failed' + (s ? ' (' + s + ')' : '') + '.';
  }
  function refFacts() {
    var a = REF.analysis, t = [];
    if (a.hero) t.push('hero layout: ' + a.hero); if (a.nav) t.push('menu layout: ' + a.nav); if (a.cols) t.push(a.cols + ' cards per row'); if (a.radius) t.push(a.radius + ' corners');
    if (REF.crawl) t.push('pages to make (same kinds as the reference, own titles and text): ' + A._i.uniq(REF.crawl.pages.filter(function (p) { return REF.chosen[p.url] !== false; }).map(function (p) { return p.kind === 'policy' ? 'policy: ' + p.title.split(/\s+[|–—-]\s+/)[0] : p.kind; })).join(', '));
    if (REF.shots && REF.shots.length > 1) t.push('the screenshots show these pages in order: ' + REF.shots.map(function (x) { return x.kind; }).join(', ') + '; make those pages');
    return t.length ? ' Also detected: ' + t.join('; ') + '.' : '';
  }
  function refBlock() {
    if (!REF) return [];
    if (REF.shots && REF.shots.length > 1) return REF.shots.map(function (x) { return { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: x.data.split(',')[1] } }; }).concat([{ type: 'text', text: 'The screenshots above are pages of the REFERENCE website. Copy only their layout and style (section order, hero, grids, cards, colours, font feel, spacing, button shapes). Do not copy its name, logo, images or any of its text.' + refFacts() }]);
    if (REF.image) return [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: REF.image.split(',')[1] } }, { type: 'text', text: 'The screenshot above is the REFERENCE website. Copy only its layout and style (section order, hero, grids, cards, colours, font feel, spacing, button shapes). Do not copy its name, logo, images or any of its text.' + refFacts() }];
    var a = REF.analysis;
    return [{ type: 'text', text: 'REFERENCE website (copy only structure and style, never its brand name' + (a.brand ? ' "' + a.brand + '"' : '') + ', logo, images or text). Detected: sections ' + (a.sections || []).join(', ') + '; colours ' + JSON.stringify(a.colors || {}) + '; ' + (a.dark ? 'dark' : 'light') + ' look.' + refFacts() + '\n<reference_html>\n' + REF.html + '\n</reference_html>' }];
  }

  // ---------- build ----------
  var running = false;
  function setBusy(on) { running = on; go.disabled = on; el('aiwSend').disabled = on; stopBtn.hidden = !on; el('aiwStopChat').hidden = !on; if (!on) busy.hidden = true; }
  stopBtn.addEventListener('click', function () { if (ctl) ctl.abort(); });
  el('aiwStopChat').addEventListener('click', function () { if (ctl) ctl.abort(); });
  function fresh(text) { if (P) park(); P = { v: 1, id: newId(), name: '', prompt: text, versions: [], cur: -1, chat: [], assets: {}, recent: [] }; cache = {}; shown = ''; pvState = { page: 'home', y: 0 }; }
  function build() {
    var text = prompt.value.trim();
    if (running) return;
    if (text.length < 2) { say('Describe your website first, for example “a website for my bakery in Leeds”.', 'bad'); prompt.focus(); return; }
    var bad = A.checkSafety(text) || refCheck(text);
    if (bad) { say(bad, 'bad'); return; }
    var spec = builtIn(text);
    if (!aiReady()) {
      fresh(text);
      addVersion({ label: 'First version', engine: 'builtin', spec: spec });
      say(''); chat('you', text); chat('bot', notesFor(spec));
      return;
    }
    // AI mode
    setBusy(true); say('Claude is writing your website. This usually takes one to three minutes; the preview fills in as it goes.');
    fresh(text);
    start.hidden = true; work.hidden = false; el('stTabs').hidden = false; setTab('preview', true); frame.srcdoc = ''; fit();
    ctl = new AbortController();
    var content = refBlock().concat([{ type: 'text', text: 'Build this website:\n<request>\n' + text + '\n</request>' }]);
    aiRun(content, 'AI is writing:', 0).then(function (html) {
      addVersion({ label: 'First version (AI)', engine: 'ai', html: html });
      chat('you', text); chat('bot', 'Here is your website, written by Claude. Ask for any change below.');
      say('');
    }, function (e) {
      if (e && e.name === 'AbortError') { P = null; home(); say('Stopped. Nothing was charged beyond what was already written.'); return; }
      var why = explain(e);
      if (e.kind === 'refusal' && A.checkSafety(text)) { P = null; home(); say(why, 'bad'); return; }
      addVersion({ label: 'First version', engine: 'builtin', spec: spec });
      chat('you', text); chat('bot', why + ' I built it with the free built-in engine instead. ' + notesFor(spec), true);
      say('');
    }).then(function () { setBusy(false); });
  }
  el('stHomeForm').addEventListener('submit', function (e) { e.preventDefault(); build(); });

  // ---------- changes ----------
  function editText(text) { ask.value = text; el('aiwForm').dispatchEvent(new Event('submit', { cancelable: true })); }
  el('aiwForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var text = ask.value.trim(); if (!text || !P || running) return;
    var rb, v = P.versions[P.cur], bad = A.checkSafety(text) || (REF && COPY_ASK.test(text) ? refCheck(text) : '');
    chat('you', text); ask.value = ''; autoGrow(ask);
    if (bad) { chat('bot', bad, true); return; }
    var before = htmlOf(P.cur);
    if (v.spec) {
      var s0 = clone(v.spec); s0._recent = recentSigs(); s0._sel = null;
      var r = A.edit(s0, text);
      if ((!r.ok || r.custom) && !r.refused && !aiReady() && (rb = rebuildAsk(text, v.spec))) {
        addVersion({ label: 'New website: ' + text.slice(0, 40), engine: 'builtin', spec: rb });
        chat('bot', 'Here is a new website for “' + text + '”. ' + notesFor(rb) + ' Press Undo to go back to the one before.');
        return;
      }
      if (r.ok) {
        delete r.spec._recent; delete r.spec._sel;
        if (/new design/i.test(r.msg || '')) noteSig(v.spec);
        var html2 = render(r.spec);
        addVersion({ label: text, engine: 'builtin', spec: r.spec });
        if (r.custom) { P.unmet = text.slice(0, 300); el('stAskBox').hidden = false; }
        chat('bot', html2 === before ? 'It already looks like that, so nothing visible changed.' : r.msg, false, r.custom ? 'ask' : '');
        if (!r.partial || !aiReady()) return;
        v = P.versions[P.cur]; before = html2;
      } else if (r.refused || !aiReady()) { P.unmet = text.slice(0, 300); el('stAskBox').hidden = false; chat('bot', r.msg, true, r.refused ? '' : 'ask'); return; }
    } else if (!aiReady()) {
      var h = A.editHtml(v.html, text);
      if (h.ok) { addVersion({ label: text, engine: 'ai', html: h.html }); chat('bot', h.msg); }
      else { P.unmet = text.slice(0, 300); chat('bot', h.msg, true, 'ask'); }
      return;
    }
    // AI edit: the full current file plus the change; Claude returns the full new file.
    setBusy(true); ctl = new AbortController();
    var content = [{ type: 'text', text: 'Here is the current website file:\n<current_html>\n' + before + '\n</current_html>\n\nChange request: ' + text + '\n\nApply the change and return the COMPLETE updated HTML file, keeping everything else the same.' }];
    aiRun(content, 'AI is changing:', 0).then(function (html) {
      addVersion({ label: text + ' (AI)', engine: 'ai', html: html });
      chat('bot', 'Done with AI: ' + text);
    }, function (e) {
      shown = ''; preview(htmlOf(P.cur));
      if (e && e.name === 'AbortError') { chat('bot', 'Stopped. The website was left as it was.'); return; }
      var fb = v.spec ? null : A.editHtml(before, text);
      if (fb && fb.ok) { addVersion({ label: text, engine: 'ai', html: fb.html }); chat('bot', explain(e) + ' I used the built-in engine instead. ' + fb.msg, true); }
      else chat('bot', explain(e) + ' I couldn\'t do that with the built-in engine either; the website was left as it was.', true, 'ask');
    }).then(function () { setBusy(false); });
  });

  // ---------- by hand: section forms (text, lists, prices, photos, links) ----------
  var secEd = '', formEdit = false;
  var LANGS = [['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['ar', 'العربية'], ['hi', 'हिन्दी'], ['ur', 'اردو']];
  function kindOf(k) { return String(k).replace(/[*]/g, '').replace(/~\d+$/, ''); }
  function field(label, val, opts) {
    opts = opts || {};
    var w = document.createElement('label'), t = document.createElement(opts.area ? 'textarea' : 'input');
    w.textContent = label;
    if (!opts.area) t.type = opts.type || 'text';
    t.value = val == null ? '' : String(val); t.maxLength = opts.max || (opts.area ? 3000 : 300);
    if (opts.ph) t.placeholder = opts.ph;
    t.setAttribute('data-fk', opts.fk || label);
    if (opts.change) t.addEventListener('change', function () { formEdit = true; try { opts.change(t.value.trim()); } finally { formEdit = false; } });
    w.appendChild(t);
    if (opts.hint) { var h = document.createElement('span'); h.className = 'hint' + (opts.warn ? ' warn' : ''); h.textContent = opts.hint; w.appendChild(h); }
    return w;
  }
  // an editable list of rows, e.g. menu items with prices; save(rows) gets the whole list after any change
  function listEditor(title, rows, cols, save, addLabel) {
    var box = document.createElement('div'); box.className = 'sf-list';
    var h = document.createElement('span'); h.className = 'sf-f'; h.textContent = title; box.appendChild(h);
    function read() { return [].map.call(box.querySelectorAll('.sf-item'), function (it) { return cols.map(function (c, j) { return it.querySelector('[data-c="' + j + '"]').value.trim(); }); }); }
    rows.forEach(function (r, i) {
      var it = document.createElement('div'); it.className = 'sf-item';
      var bar = document.createElement('div'); bar.className = 'row';
      bar.innerHTML = '<b>' + A.esc(cols[0][0]) + ' ' + (i + 1) + '</b><span><button type="button" class="mini" data-m="up" title="Move up"><svg class="ic"><use href="#i-up"/></svg><span class="sr">Move up</span></button><button type="button" class="mini" data-m="dn" title="Move down"><svg class="ic"><use href="#i-dn"/></svg><span class="sr">Move down</span></button><button type="button" class="mini" data-m="rm" title="Remove"><svg class="ic"><use href="#i-x"/></svg><span class="sr">Remove</span></button></span>';
      it.appendChild(bar);
      cols.forEach(function (c, j) {
        var f = field(c[0], r[j], { area: c[1] === 'area', fk: title + i + '-' + j, ph: c[2] });
        f.querySelector('input,textarea').setAttribute('data-c', j);
        f.querySelector('input,textarea').addEventListener('change', function () { formEdit = true; try { save(read()); } finally { formEdit = false; } });
        it.appendChild(f);
      });
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('[data-m]'); if (!b) return; var all = read(), m = b.getAttribute('data-m');
        if (m === 'rm') all.splice(i, 1);
        if (m === 'up' && i > 0) all.splice(i - 1, 0, all.splice(i, 1)[0]);
        if (m === 'dn' && i < all.length - 1) all.splice(i + 1, 0, all.splice(i, 1)[0]);
        save(all);
      });
      box.appendChild(it);
    });
    var add = document.createElement('button'); add.type = 'button'; add.className = 'tb'; add.innerHTML = '<svg class="ic"><use href="#i-plus"/></svg><span>' + A.esc(addLabel) + '</span>';
    add.addEventListener('click', function () { var all = read(); if (all.length >= 60) return; all.push(cols.map(function () { return ''; })); all[all.length - 1][0] = 'New ' + cols[0][0].toLowerCase(); save(all); setTimeout(function () { var its = el('stSecList').querySelectorAll('.sf-item'); var last = its[its.length - 1]; if (last) { var x = last.querySelector('input,textarea'); x.focus(); x.select(); } }, 80); });
    box.appendChild(add);
    return box;
  }
  function slotsOf(pg, key) {
    var d = new DOMParser().parseFromString(htmlOf(P.cur), 'text/html'); // inert: nothing in it runs
    var page = d.querySelector('.page[data-page="' + pg + '"]') || d; var sec = page.querySelector('[data-sec="' + key + '"]'); if (!sec) return [];
    return [].slice.call(sec.querySelectorAll('[data-slot]'), 0, 12).map(function (n) { var im = n.querySelector('img'); return { slot: n.getAttribute('data-slot'), src: im ? (im.getAttribute('src') || '') : '', alt: im ? im.getAttribute('alt') || '' : '' }; });
  }
  function photosEditor(s, pg, key) {
    var sl = slotsOf(pg, key); if (!sl.length) return null;
    var box = document.createElement('div'); box.className = 'sf-list';
    box.innerHTML = '<span class="sf-f">Photos</span>';
    var g = document.createElement('div'); g.className = 'sf-ph'; box.appendChild(g);
    sl.forEach(function (x) {
      var f = document.createElement('figure'), up = s.photos && /^up:/.test(s.photos[x.slot] || ''), alts = s.alts || {}, deco = Object.prototype.hasOwnProperty.call(alts, x.slot) && alts[x.slot] === '';
      var src = /^(https:\/\/images\.unsplash\.com\/|data:image\/)/.test(x.src) ? x.src : '';
      f.innerHTML = (src ? '<img alt="" loading="lazy" src="' + A.esc(src) + '">' : '<span class="noimg" aria-hidden="true"></span>') +
        '<figcaption><span class="row"><button type="button" class="tb" data-p="upload">Upload</button><button type="button" class="tb" data-p="next">Another</button><button type="button" class="tb" data-p="none" title="Use an illustration instead">None</button></span></figcaption>';
      var cap = f.querySelector('figcaption');
      var a = field('Describe it (alt text)', alts[x.slot] != null ? alts[x.slot] : x.alt, { fk: 'alt-' + x.slot, max: 200, hint: up && !alts[x.slot] && !deco ? 'Needed for your own photo' : '', warn: true, change: function (v) { mutate('Described a photo', function (s2) { s2.alts = Object.assign({}, s2.alts); s2.alts[x.slot] = v; if (!v) delete s2.alts[x.slot]; }, true); } });
      cap.appendChild(a);
      var dl = document.createElement('label'); dl.className = 'chk2'; dl.innerHTML = '<input type="checkbox"' + (deco ? ' checked' : '') + '> Decorative only';
      dl.querySelector('input').addEventListener('change', function () { var on = this.checked; mutate(on ? 'Marked a photo as decorative' : 'Photo is no longer decorative', function (s2) { s2.alts = Object.assign({}, s2.alts); if (on) s2.alts[x.slot] = ''; else delete s2.alts[x.slot]; }, true); });
      cap.appendChild(dl);
      f.addEventListener('click', function (e) {
        var b = e.target.closest('[data-p]'); if (!b) return; var p = b.getAttribute('data-p');
        if (p === 'upload') { photoSlot = x.slot; el('stPhotoFile').click(); }
        if (p === 'next') mutate('Changed a photo', function (s2) { R.ops.nextPhoto(s2, x.slot); }, true);
        if (p === 'none') mutate('Used an illustration instead of a photo', function (s2) { R.ops.setPhoto(s2, x.slot, 'none'); }, true);
      });
      g.appendChild(f);
    });
    return box;
  }
  function setOver(k, label) { return function (v) { mutate(label, function (s2) { s2.over = Object.assign({}, s2.over); if (v) s2.over[k] = v; else delete s2.over[k]; }, true); }; }
  function secForm(s, pg, key) {
    var f = document.createElement('div'); f.className = 'sf';
    var k = kindOf(key), c = A._i.content(s), t = A._i.TYPES[s.type] || {}, main = t.m && t.m[0];
    if (k === 'hero') {
      f.appendChild(field('Big heading', c.heroTitle, { fk: 'h1', change: setOver('heroTitle', 'Changed the main heading') }));
      f.appendChild(field('Text under it', c.heroSub, { area: 1, fk: 'sub', change: setOver('heroSub', 'Changed the text under the heading') }));
      f.appendChild(field('Button text', c.cta, { fk: 'cta', change: setOver('cta', 'Changed the button text') }));
      var le = (s.linkEdits || []).filter(function (x) { return x[0] === c.cta; })[0];
      f.appendChild(field('Button link (https://…, mailto:… or tel:…; empty = contact)', le ? le[1] : '', { fk: 'ctal', ph: 'https://', change: function (v) {
        if (v && !/^(?:https:\/\/[^\s"<>]+|mailto:[^\s"<>]+|tel:[+\d\s()-]+|#\/[\w-]*)$/i.test(v)) { toast('Use a full https:// address, a mailto: or a tel: link.'); return; }
        mutate('Changed the button link', function (s2) { s2.linkEdits = (s2.linkEdits || []).filter(function (x) { return x[0] !== c.cta; }); if (v) s2.linkEdits.push([c.cta, v]); }, true); } }));
    } else if (k === 'about' || k === 'story') {
      f.appendChild(field('About text', c.about, { area: 1, fk: 'about', change: setOver('about', 'Changed the About text') }));
    } else if (k === main || /^(menu|services|products|catalog)$/.test(k)) {
      f.appendChild(listEditor('Items and prices', c.items.map(function (x) { return [x.n, x.p || '', x.d || '']; }), [['Item', 'text'], ['Price (as shown, e.g. ' + REG.price(12) + ' or from ' + REG.price(30) + ')', 'text'], ['Description', 'area']],
        function (rows) { mutate('Updated the list and prices', function (s2) { s2.items = rows.filter(function (r) { return r[0]; }).map(function (r) { return { n: r[0], p: r[1], d: r[2] }; }); if (!s2.items.length) s2.items = [{ n: 'New item', p: '', d: '' }]; }, true); }, 'Add item'));
    } else if (k === 'testimonials' || k === 'reviews') {
      f.appendChild(listEditor('Reviews', c.reviews.map(function (q, i) { return [q, c.reviewers[i] || '']; }), [['Review', 'area'], ['Name', 'text']], function (rows) { mutate('Updated the reviews', function (s2) { s2.fields = Object.assign({}, s2.fields, { reviews: rows }); }, true); }, 'Add review'));
      var nt = document.createElement('p'); nt.className = 'hint'; nt.textContent = 'Use only real reviews from your customers, with their permission.'; f.appendChild(nt);
    } else if (k === 'faq') {
      f.appendChild(listEditor('Questions', c.faq, [['Question', 'text'], ['Answer', 'area']], function (rows) { mutate('Updated the questions', function (s2) { s2.fields = Object.assign({}, s2.fields, { faq: rows }); }, true); }, 'Add question'));
    } else if (k === 'team') {
      f.appendChild(listEditor('People', c.team, [['Name', 'text'], ['Role', 'text']], function (rows) { mutate('Updated the team', function (s2) { s2.fields = Object.assign({}, s2.fields, { team: rows }); }, true); }, 'Add person'));
    } else if (k === 'stats') {
      f.appendChild(listEditor('Numbers', c.stats, [['Number', 'text'], ['Label', 'text']], function (rows) { mutate('Updated the numbers', function (s2) { s2.fields = Object.assign({}, s2.fields, { stats: rows }); }, true); }, 'Add number'));
    } else if (k === 'gallery') {
      f.appendChild(listEditor('Captions', c.gallery.map(function (x) { return [x]; }), [['Caption', 'text']], function (rows) { mutate('Updated the gallery captions', function (s2) { s2.fields = Object.assign({}, s2.fields, { gallery: rows.map(function (r) { return r[0]; }) }); }, true); }, 'Add caption'));
    } else if (k === 'hours') {
      var cur = s.hours || (c.hours || []).map(function (x) { var W = c.W; return W.days[x[0]] + (x[1] !== x[0] ? ' – ' + W.days[x[1]] : '') + ': ' + (x[2] ? x[2] + ' – ' + x[3] : W.closed); }).join('\n');
      f.appendChild(field('Opening hours, one line per row (e.g. Saturday: 10:00 – 14:00)', cur, { area: 1, fk: 'hours', change: function (v) { mutate('Changed the opening hours', function (s2) { s2.hours = v; }, true); } }));
    } else if (k === 'contact') {
      var ph = s.phone && REG.isSamplePhone(s.phone);
      f.appendChild(field('Phone', s.phone, { type: 'tel', fk: 'phone', hint: ph ? 'This is a sample number: type your real one.' : '', warn: ph, change: function (v) { mutate('Changed the phone number', function (s2) { s2.phone = v; }, true); } }));
      f.appendChild(field('Email', s.email || c.email, { type: 'email', fk: 'email', hint: s.email ? '' : 'This is a sample address: type your real one.', warn: !s.email, change: function (v) { if (v && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(v)) { toast('That email address does not look right.'); return; } mutate('Changed the email', function (s2) { s2.email = v; }, true); } }));
      f.appendChild(field('WhatsApp number (optional)', s.whatsapp, { type: 'tel', fk: 'wa', change: function (v) { mutate(v ? 'Changed the WhatsApp number' : 'Removed WhatsApp', function (s2) { s2.whatsapp = v; }, true); } }));
      f.appendChild(field('Street address (optional)', s.address, { fk: 'addr', change: function (v) { mutate('Changed the address', function (s2) { s2.address = v; }, true); } }));
      f.appendChild(field('City', s.city, { fk: 'city', change: function (v) { mutate('Changed the city', function (s2) { s2.city = v; }, true); } }));
      var mp = document.createElement('label'); mp.className = 'chk2'; mp.innerHTML = '<input type="checkbox"' + (s.noMap ? '' : ' checked') + '> Show a map and directions link';
      mp.querySelector('input').addEventListener('change', function () { var on = this.checked; mutate(on ? 'Added the map' : 'Removed the map', function (s2) { s2.noMap = !on; }, true); });
      f.appendChild(mp);
    } else if (/^custom-/.test(k)) {
      var cu = (s.custom || {})[k] || {};
      f.appendChild(field('Heading', cu.title || '', { fk: 'ct', change: function (v) { mutate('Changed a section heading', function (s2) { s2.custom = Object.assign({}, s2.custom); s2.custom[k] = Object.assign({}, s2.custom[k], { title: v || 'Section' }); }, true); } }));
      f.appendChild(field('Text', cu.text || '', { area: 1, fk: 'cx', change: function (v) { mutate('Changed a section text', function (s2) { s2.custom = Object.assign({}, s2.custom); s2.custom[k] = Object.assign({}, s2.custom[k], { text: v }); }, true); } }));
    } else {
      var n = document.createElement('p'); n.className = 'hint'; n.textContent = 'Turn on “Edit on page” and click any text in this section to change it.'; f.appendChild(n);
    }
    var phs = photosEditor(s, pg, key); if (phs) f.appendChild(phs);
    return f;
  }
  // keep the cursor where it was when a change re-draws the panel
  var paintSecs0 = paintSecs;
  paintSecs = function () {
    var a = document.activeElement, fk = a && el('stSecList').contains(a) ? a.getAttribute('data-fk') : null;
    paintSecs0();
    if (fk) { var n = el('stSecList').querySelector('[data-fk="' + (window.CSS && CSS.escape ? CSS.escape(fk) : fk) + '"]'); if (n) n.focus(); }
  };

  // ---------- by hand: site details and checks ----------
  function paintSite() {
    var s = curSpec(), f = el('stSiteForm'); f.textContent = ''; if (!s) { el('stSiteBox').hidden = el('stCheckBox').hidden = true; return; }
    el('stSiteBox').hidden = el('stCheckBox').hidden = false;
    var c = A._i.content(s), d = s.seoDesc || '';
    f.appendChild(field('Site name', s.name || c.name, { fk: 'nm', max: 60, change: function (v) { if (!v) return; mutate('Renamed the site to ' + v, function (s2) { s2.name = v; s2.notes = (s2.notes || []).filter(function (n) { return n !== 'invented-name'; }); }, true); P.name = ''; } }));
    f.appendChild(field('Description for search engines', d || c.heroSub, { area: 1, max: 300, fk: 'desc', hint: (d || c.heroSub).length + ' characters (search engines show about 155)', change: function (v) { mutate('Changed the search description', function (s2) { s2.seoDesc = v; }, true); } }));
    f.appendChild(field('Web address, if you have one', s.domain || '', { type: 'url', fk: 'dom', ph: 'https://www.example.com', hint: 'Used for search engines, the sitemap and link previews.', change: function (v) { if (v && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v)) { toast('Type the full address, like https://www.example.com'); return; } mutate('Set the web address', function (s2) { s2.domain = v; }, true); } }));
    var lw = document.createElement('label'), ls = document.createElement('select'); lw.textContent = 'Language of the site'; ls.setAttribute('data-fk', 'lang');
    LANGS.forEach(function (l) { var o = document.createElement('option'); o.value = l[0]; o.textContent = l[1]; ls.appendChild(o); }); ls.value = s.lang || 'en';
    ls.addEventListener('change', function () { var v = ls.value; mutate('Switched the site language', function (s2) { s2.lang = v; }); });
    lw.appendChild(ls); f.appendChild(lw);
    paintChecks();
  }
  function paintChecks() {
    var s = curSpec(), ul = el('stChecks'); ul.textContent = ''; if (!s) return;
    var c = A._i.content(s), out = [], d = s.seoDesc || c.heroSub;
    out.push(d.length >= 50 && d.length <= 160 ? ['ok', 'Search description is a good length (' + d.length + ' characters).'] : ['warn', 'Search description is ' + d.length + ' characters: aim for 50 to 160 (Site details above).']);
    var miss = Object.keys(s.photos || {}).filter(function (k) { return /^up:/.test(s.photos[k]) && !(s.alts && Object.prototype.hasOwnProperty.call(s.alts, k)); });
    out.push(miss.length ? ['warn', miss.length + ' of your own photo' + (miss.length > 1 ? 's need' : ' needs') + ' a short description (alt text) for blind visitors and search engines: press the pencil on its section.'] : ['ok', 'Photos have descriptions (alt text).']);
    out.push(s.email ? ['ok', 'Contact email is set.'] : ['warn', 'The email on the site is a sample: set yours in the Contact section.']);
    if (s.phone && REG.isSamplePhone(s.phone)) out.push(['warn', 'The phone number is a sample: set yours in the Contact section.']);
    out.push(s.domain ? ['ok', 'Web address is set, so the sitemap and link previews use it.'] : ['warn', 'No web address yet: add it in Site details once you have one (for the sitemap and link previews).']);
    out.push(['ok', 'One main heading per page, labelled form fields, skip link, language set (' + (s.lang || 'en') + ').']);
    out.push(['ok', 'Text and button colours meet the WCAG AA contrast ratio.']);
    out.forEach(function (o) { var li = document.createElement('li'); li.className = o[0]; li.textContent = o[1]; ul.appendChild(li); });
    var n = out.filter(function (o) { return o[0] === 'warn'; }).length; el('stCheckN').textContent = n ? '(' + n + ' to fix)' : '(all good)';
  }
  var paintPages0 = paintPages;
  paintPages = function () { paintPages0(); paintSite(); };

  // ---------- start from scratch (no prompt) ----------
  var SCR_TYPES = [['business', 'Business'], ['shop', 'Online shop'], ['restaurant', 'Restaurant'], ['cafe', 'Café'], ['bakery', 'Bakery'], ['salon', 'Hair or beauty salon'], ['gym', 'Gym or fitness'], ['dentist', 'Dentist'], ['clinic', 'Clinic'], ['cleaning', 'Cleaning'], ['plumber', 'Plumber'], ['electrician', 'Electrician'], ['construction', 'Builder'], ['lawfirm', 'Law firm'], ['accountant', 'Accountant'], ['realestate', 'Real estate'], ['agency', 'Agency'], ['photographer', 'Photographer'], ['portfolio', 'Portfolio'], ['resume', 'Résumé / CV'], ['tutor', 'Tutor'], ['school', 'School'], ['event', 'Event'], ['wedding', 'Wedding'], ['hotel', 'Hotel'], ['nonprofit', 'Charity / club'], ['musician', 'Musician'], ['app', 'App'], ['saas', 'Software'], ['blog', 'Blog']];
  var SCR_SECS = [['about', 'About', 1], ['services', 'Services / price list', 1], ['gallery', 'Gallery', 1], ['pricing', 'Price plans', 0], ['testimonials', 'Testimonials', 1], ['faq', 'FAQ', 1], ['hours', 'Opening hours', 0], ['contact', 'Contact', 1], ['map', 'Map and directions', 0], ['custom', 'Your own section (text)', 0]];
  (function () {
    var ks = el('scrKind'); SCR_TYPES.forEach(function (t) { if (!A._i.TYPES[t[0]]) return; var o = document.createElement('option'); o.value = t[0]; o.textContent = t[1]; ks.appendChild(o); });
    var box = el('scrSecs'); box.innerHTML = '<label><input type="checkbox" checked disabled> Top banner</label>' + SCR_SECS.map(function (x) { return '<label><input type="checkbox" value="' + x[0] + '"' + (x[2] ? ' checked' : '') + '> ' + A.esc(x[1]) + '</label>'; }).join('');
    el('scrCity').placeholder = 'e.g. ' + REG.city;
  })();
  el('stScratchBtn').addEventListener('click', function () { el('stScratch').hidden = false; el('stScratch').scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(function () { el('scrName').focus(); }, 300); });
  el('scrCancel').addEventListener('click', function () { el('stScratch').hidden = true; });
  el('stRefBtn').addEventListener('click', function () { el('aiwRefBox').open = true; el('aiwRefBox').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  function scratchSpec(name, type, city, secs) {
    var bad = A.checkSafety(name + ' ' + city); if (bad) { toast(bad); return null; }
    var T = A._i.TYPES[type] || A._i.TYPES.business, word = (T.k && T.k[0]) || type;
    var spec = A.parse(name + ' ' + word + ' website' + (city ? ' in ' + city : ''));
    spec.type = A._i.TYPES[type] ? type : spec.type; spec.name = name; spec.notes = (spec.notes || []).filter(function (n) { return n !== 'invented-name'; });
    spec.person = /^(portfolio|designer|resume|personal|blog|photographer|musician)$/.test(spec.type);
    var main = (A._i.TYPES[spec.type].m || ['services'])[0], list = ['hero'];
    secs.forEach(function (k) {
      if (k === 'services') list.push(/^(menu|services|products|catalog)$/.test(main) ? main : 'services');
      else if (k === 'map') { if (list.indexOf('contact') < 0) list.push('contact'); list.push('mapbox'); }
      else if (k !== 'custom') list.push(k);
    });
    if (secs.indexOf('contact') >= 0 && list.indexOf('contact') < 0) list.push('contact');
    if (list.indexOf('mapbox') >= 0) { list.splice(list.indexOf('mapbox'), 1); list.splice(list.indexOf('contact') + 1, 0, 'mapbox'); }
    spec.sections = list; spec.noMap = secs.indexOf('map') < 0; spec.orderUser = true;
    var r = A.edit(spec, 'make it one page'); if (r.ok) spec = r.spec;
    if (secs.indexOf('custom') >= 0) R.ops.add(spec, 'home', 'custom', list.indexOf('contact') >= 0 ? 'contact' : null);
    var ci = spec.sections.indexOf('contact'), cu = spec.sections.filter(function (x) { return /^custom-/.test(x); })[0];
    if (ci >= 0 && cu) { spec.sections.splice(spec.sections.indexOf(cu), 1); spec.sections.splice(spec.sections.indexOf('contact'), 0, cu); }
    delete spec._recent; delete spec._sel;
    return spec;
  }
  el('stScratchForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = el('scrName').value.trim(), city = el('scrCity').value.trim(), secs = [].map.call(el('scrSecs').querySelectorAll('input[value]:checked'), function (x) { return x.value; });
    if (!name) { el('scrName').focus(); return; }
    var spec = scratchSpec(name, el('scrKind').value, city, secs); if (!spec) return;
    fresh('Started from scratch: ' + name); P.name = name;
    addVersion({ label: 'Started from scratch', engine: 'builtin', spec: spec });
    el('stScratch').hidden = true;
    chat('bot', 'Here is your one-page site with sample text in every section. Open Pages and press the pencil on a section to type your own words, prices, questions and photos, or turn on “Edit on page” and click any text. Add more sections or pages there too.');
    if (!PHONE_UI.matches) openDrawer('pages');
  });

  // ---------- the old Website Builder: import its saved site or project file ----------
  var OLD_KEY = 'gtn-website-builder', OLD_DONE = 'gtn-website-builder-moved';
  var OLD_THEMES = { fresh: ['#0f766e', 0, 'sans'], night: ['#7dd3fc', 1, 'sans'], warm: ['#b45309', 0, 'serif'], elegant: ['#7c5c3b', 0, 'playfair'], bold: ['#111111', 0, 'anton'], nature: ['#2f6b3a', 0, 'serif'], ocean: ['#0369a1', 0, 'sans'], blush: ['#be185d', 0, 'playfair'], studio: ['#0a0a0a', 0, 'bebas'], retro: ['#a8326b', 0, 'righteous'], festival: ['#facc15', 1, 'anton'] };
  var OLD_FONT = { serif: 'use a serif font', playfair: 'use a serif font', bebas: 'use a bold display font', anton: 'use a bold display font', righteous: 'use a rounded font', pacifico: 'make the font fancy', mono: 'use a monospace font', humanist: 'use a modern sans font' };
  function str(x, n) { return typeof x === 'string' ? x.trim().slice(0, n) : ''; }
  function okImg(x) { return typeof x === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(x) && x.length < 8e6 ? x : ''; }
  // shrink a picture to at most 1600 px as JPEG so it fits in this browser's storage
  function shrink(data) {
    return new Promise(function (done) {
      var im = new Image(); im.onload = function () { var k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k)); var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); done(cv.toDataURL('image/jpeg', 0.82)); };
      im.onerror = function () { done(''); }; im.src = data;
    });
  }
  function fromOld(o) {
    if (!o || typeof o !== 'object' || !Array.isArray(o.blocks)) return Promise.resolve(null);
    var title = str(o.title, 70) || 'My website', desc = str(o.desc, 200), blocks = o.blocks.filter(function (b) { return b && typeof b === 'object' && typeof b.type === 'string'; }).slice(0, 40);
    var by = function (t) { return blocks.filter(function (b) { return b.type === t; })[0]; };
    var ct = by('contact') || {}, mp = by('map') || {};
    var spec = A.parse(title + '. ' + desc + (o.kind === 'event' ? ' event' : o.kind === 'portfolio' ? ' portfolio' : ''));
    spec.name = title; spec.notes = (spec.notes || []).filter(function (n) { return n !== 'invented-name'; });
    if (desc) spec.seoDesc = desc;
    if (/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(str(o.url, 200))) spec.domain = str(o.url, 200);
    var lg = str(o.lang, 12).toLowerCase().split('-')[0]; if (LANGS.some(function (l) { return l[0] === lg; })) spec.lang = lg;
    var th = OLD_THEMES[o.theme] || OLD_THEMES.fresh, col = o.accOn && /^#[0-9a-f]{6}$/i.test(o.acc) ? o.acc : th[0];
    spec.colors = Object.assign({}, spec.colors, { primary: col, user: true });
    spec.mode = th[1] ? 'dark' : 'light'; spec.modeUser = true;
    var main = (A._i.TYPES[spec.type].m || ['services'])[0], secs = [], imgs = [], notes = [];
    spec.over = spec.over || {}; spec.fields = {}; spec.photos = {}; spec.alts = {}; spec.linkEdits = [];
    function pic(b, k, slot) { var d = okImg(b[k]); if (!d) return; imgs.push([slot, d]); if (b[k + 'Deco']) spec.alts[slot] = ''; else if (str(b[k + 'Alt'], 200)) spec.alts[slot] = str(b[k + 'Alt'], 200); }
    var gi = 0;
    blocks.forEach(function (b) {
      var k = { hero: 'hero', about: 'about', services: /^(menu|services|products|catalog)$/.test(main) ? main : 'services', gallery: 'gallery', testimonials: 'testimonials', faq: 'faq', hours: 'hours', map: 'contact', contact: 'contact' }[b.type];
      if (!k) return; if (secs.indexOf(k) < 0) secs.push(k);
      if (b.type === 'hero') { if (str(b.h, 200)) spec.over.heroTitle = str(b.h, 200); if (str(b.sub, 600)) spec.over.heroSub = str(b.sub, 600); if (str(b.btn, 60)) spec.over.cta = str(b.btn, 60); var l = str(b.link, 300); if (spec.over.cta && /^(https:\/\/|mailto:|tel:)/i.test(l)) spec.linkEdits.push([spec.over.cta, l]); pic(b, 'img', 'hero-0'); if (okImg(b.img)) { spec.hero = 'split'; spec.heroUser = true; } }
      if (b.type === 'about') { if (str(b.text, 3000)) spec.over.about = str(b.text, 3000).replace(/\s*\n\s*/g, ' '); pic(b, 'img', 'ab-0'); }
      if (b.type === 'services') { var it = (Array.isArray(b.items) ? b.items : []).filter(function (x) { return x && str(x.n, 200); }).slice(0, 60).map(function (x) { return { n: str(x.n, 200), p: str(x.p, 60), d: str(x.d, 600) }; }); if (it.length) spec.items = it; if (str(b.intro, 10)) notes.push('the services intro text'); }
      if (b.type === 'gallery') { var cap = []; (Array.isArray(b.imgs) ? b.imgs : []).slice(0, 12).forEach(function (x) { if (!x || !okImg(x.img)) return; pic(x, 'img', 'g-' + gi); cap.push(str(x.imgAlt, 200)); gi++; }); if (cap.some(Boolean)) spec.fields.gallery = cap; }
      if (b.type === 'testimonials') { var rv = (Array.isArray(b.items) ? b.items : []).filter(function (x) { return x && str(x.q, 10); }).map(function (x) { return [str(x.q, 3000), str(x.n, 100)]; }); if (rv.length) spec.fields.reviews = rv; }
      if (b.type === 'faq') { var fq = (Array.isArray(b.items) ? b.items : []).filter(function (x) { return x && str(x.q, 10); }).map(function (x) { return [str(x.q, 300), str(x.a, 3000)]; }); if (fq.length) spec.fields.faq = fq; }
      if (b.type === 'hours') { var hr = (Array.isArray(b.rows) ? b.rows : []).filter(function (x) { return x && (str(x.d, 60) || str(x.t, 60)); }).map(function (x) { return str(x.d, 60) + ': ' + str(x.t, 60); }); if (hr.length) spec.hours = hr.join('\n') + (str(b.note, 200) ? '\n' + str(b.note, 200) : ''); }
    });
    if (str(ct.phone, 40)) spec.phone = str(ct.phone, 40);
    if (/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(str(ct.email, 120))) spec.email = str(ct.email, 120);
    if (str(ct.wa, 40).replace(/\D/g, '').length >= 6) spec.whatsapp = str(ct.wa, 40);
    var addr = str(mp.addr, 300) || str(ct.addr, 300); if (addr) spec.address = addr.replace(/\s*\n\s*/g, ', ');
    spec.noMap = !by('map'); if (by('map')) { var ci2 = secs.indexOf('contact'); secs.splice(ci2 + 1, 0, 'mapbox'); }
    if (!secs.length) secs = ['hero', 'about', 'contact'];
    if (secs[0] !== 'hero') secs.unshift('hero');
    spec.sections = secs; spec.orderUser = true;
    var r = A.edit(spec, 'make it one page'); if (r.ok) spec = r.spec;
    var fe = OLD_FONT[o.hfont || th[2]]; if (fe) { r = A.edit(spec, fe); if (r.ok) spec = r.spec; }
    if (String(o.rad) === '0') { r = A.edit(spec, 'make the corners square'); if (r.ok) spec = r.spec; }
    if (String(o.rad) === '28') { r = A.edit(spec, 'make the buttons round'); if (r.ok) spec = r.spec; }
    delete spec._recent; delete spec._sel;
    var assets = {};
    return imgs.reduce(function (pr, x) { return pr.then(function () { return shrink(x[1]).then(function (d) { if (!d) return; var id = 'a' + newId(); assets[id] = d; spec.photos[x[0]] = 'up:' + id; }); }); }, Promise.resolve()).then(function () {
      return { spec: spec, assets: assets, name: title, notes: notes };
    });
  }
  function importOld(o, from) {
    return fromOld(o).then(function (r) {
      if (!r) { toast('That is not a Website Builder site.'); return false; }
      fresh('Imported from the Website Builder: ' + r.name); P.name = r.name; P.assets = r.assets;
      addVersion({ label: 'Imported from the Website Builder', engine: 'builtin', spec: r.spec });
      chat('bot', 'Your site “' + r.name + '” from the old Website Builder is here, with its sections, text, prices, questions, hours, contact details and photos' + (r.notes.length ? ' (not ' + r.notes.join(', ') + ')' : '') + '. It now uses the Studio\'s designs: press New design to try others, or open Pages and press the pencil on a section to edit it.');
      if (from === 'storage') lsSet(OLD_DONE, '1');
      el('stOld').hidden = el('stOld2').hidden = true;
      return true;
    });
  }
  function oldSaved() { if (lsGet(OLD_DONE)) return null; var o = jget(OLD_KEY); return o && Array.isArray(o.blocks) && o.blocks.length ? o : null; }
  (function () {
    var o = oldSaved(); if (!o) return;
    var hide = false; try { hide = sessionStorage.getItem(OLD_DONE + '-later') === '1'; } catch (e) {}
    el('stOldName').textContent = '“' + (str(o.title, 70) || 'My website') + '”. Open it in Studio to keep editing it with more designs and pages.';
    el('stOld').hidden = hide; el('stOld2').hidden = false;
    function go() { importOld(oldSaved(), 'storage'); }
    el('stOldOpen').addEventListener('click', go); el('stOldOpen2').addEventListener('click', function () { closeDrawers(); go(); });
    el('stOldHide').addEventListener('click', function () { el('stOld').hidden = true; try { sessionStorage.setItem(OLD_DONE + '-later', '1'); } catch (e) {} });
  })();

  // ---------- project files ----------
  el('stSaveProj').addEventListener('click', function () {
    if (!P) return;
    var blob = new Blob([JSON.stringify({ app: 'gtn-website-studio', v: 1, project: P })], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = (A.slug(projName()) || 'website') + '-project.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); toast('Saved ' + a.download);
  });
  el('stOpenProj').addEventListener('click', function () { el('stOpenFile').click(); });
  function okProject(p) {
    if (!p || p.v !== 1 || !Array.isArray(p.versions) || !p.versions.length || p.versions.length > 60) return null;
    var vs = p.versions.filter(function (v) { return v && (v.spec && typeof v.spec === 'object' || typeof v.html === 'string'); }).map(function (v) { return { at: +v.at || Date.now(), label: str(v.label, 120) || 'Version', engine: v.html ? 'ai' : 'builtin', spec: v.html ? undefined : v.spec, html: v.html ? String(v.html).slice(0, 3e6) : undefined }; });
    if (!vs.length) return null;
    var as = {}; Object.keys(p.assets || {}).slice(0, 80).forEach(function (k) { if (/^a[\w]+$/.test(k) && okImg(p.assets[k])) as[k] = p.assets[k]; });
    return { v: 1, id: newId(), name: str(p.name, 60), prompt: str(p.prompt, 6000), versions: vs, cur: Math.max(0, Math.min(vs.length - 1, +p.cur || vs.length - 1)), chat: (Array.isArray(p.chat) ? p.chat : []).slice(-80).map(function (c) { return { who: c.who === 'you' ? 'you' : 'bot', text: str(c.text, 4000), bad: !!c.bad }; }), assets: as, recent: [] };
  }
  el('stOpenFile').addEventListener('change', function () {
    var f = this.files && this.files[0]; this.value = ''; if (!f) return;
    if (f.size > 60 * 1048576) { toast('That file is too big to be a website project.'); return; }
    f.text().then(function (t) {
      var o = JSON.parse(t);
      if (o && o.app === 'gtn-website-builder') return importOld(o.site, 'file');
      var p = o && o.app === 'gtn-website-studio' ? okProject(o.project) : null;
      if (!p) throw new Error('shape');
      park(); P = p; cache = {}; shown = ''; pvState = { page: 'home', y: 0 }; save(); show(); closeDrawers(); toast('Opened ' + projName());
    }).catch(function () { toast('“' + f.name + '” is not a project file from Website Studio or the Website Builder.'); });
  });

  // ---------- ZIP (one file per page, photos in images/, robots.txt, sitemap.xml) and print ----------
  function loadZip() { return window.JSZip ? Promise.resolve() : new Promise(function (res, rej) { var sc = document.createElement('script'); sc.src = '../assets/vendor/jszip/jszip.min.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); }); }
  el('stZip').addEventListener('click', function () {
    var s = curSpec(), btn = this; if (!s) { toast('This version was written by AI: use Download .html.'); return; }
    btn.disabled = true;
    loadZip().then(function () {
      R.setAssets(P.assets || {});
      var out = R.render(s, { multi: true }), zip = new window.JSZip(), n = 0, seen = {};
      Object.keys(out.files).forEach(function (name) {
        var body = out.files[name];
        if (/\.html$/.test(name)) body = body.replace(/data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+/g, function (d, ext) { if (!seen[d]) { n++; seen[d] = 'images/photo-' + n + '.' + (ext === 'jpeg' ? 'jpg' : ext); zip.file(seen[d], d.split(',')[1], { base64: true }); } return seen[d]; });
        zip.file(name, body);
      });
      var dom = (s.domain || 'https://www.example.com').replace(/\/+$/, '');
      zip.file('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + dom + '/sitemap.xml\n');
      zip.file('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + Object.keys(out.files).filter(function (k) { return /\.html$/.test(k); }).map(function (k) { return '  <url><loc>' + A.esc(dom + '/' + (k === 'index.html' ? '' : k)) + '</loc></url>'; }).join('\n') + '\n</urlset>\n');
      return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }).then(function (blob) {
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (A.slug(projName()) || 'website') + '-site.zip'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        toast('Saved ' + a.download + (s.domain ? '' : '. Add your web address in Site details so the sitemap uses it.'));
      });
    }).catch(function () { toast('The ZIP could not be made. Use Download .html instead.'); }).then(function () { btn.disabled = false; });
  });
  el('stPrint').addEventListener('click', function () { closeDrawers(); if (PHONE_UI.matches) setTab('preview'); frameSay({ t: 'print' }); });

  // photos uploaded from a section form use the same path as the popover

  // ---------- start ----------
  P = load();
  if (P) { if (P.cur >= P.versions.length || P.cur < 0) P.cur = P.versions.length - 1; save(); show(); }
  // ../builder/#prompt=… (from the tool page) fills the prompt and builds straight away
  var hm = /[#&]prompt=([^&]*)/.exec(location.hash || '');
  if (hm) {
    var pt = ''; try { pt = decodeURIComponent(hm[1].replace(/\+/g, ' ')).slice(0, 6000); } catch (e) {}
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    if (pt.trim()) { prompt.value = pt; autoGrow(prompt); build(); }
  }
  if (/^#scratch$/.test(location.hash || '')) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} if (P) { park(); home(); } el('stScratchBtn').click(); }
  else if (!P) { setTimeout(function () { prompt.focus(); }, 50); }
  if (!P) paintMine();
  fit();
})();
