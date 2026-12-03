// File handoff between tools (the "filerouter" feature). Loaded with defer on tool pages, the home page and /share/
// (the <script> tag comes from src/filerouter-build.js). It:
//  - keeps files in IndexedDB under a one-time id, so /<tool>/?file=<id> opens a tool with the file already loaded;
//  - on a tool page, takes that file and puts it into the tool's own file input (or its text box, for text);
//  - adds "Use this in another tool" next to a finished download, so results can go straight into the next tool;
//  - on the home page, wires "Open a file" and dropping a file anywhere;
//  - on /share/, shows what the installed app was sent by another app (the service worker stores it).
// The picker sheet itself (assets/filerouter.js + .css) is only loaded when it is needed.
(function () {
  if (window.GTNHandoff) return;
  var root = document.documentElement, me = document.currentScript;
  var REL = root.getAttribute('data-rel') || '', SLUG = root.getAttribute('data-slug') || '';
  var FRV = (me && me.getAttribute('data-fr')) || '';
  var APP = /[?&]app=1(&|$)/.test(location.search);
  var calm = function () { return root.hasAttribute('data-calm') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  var say = function (t) { if (window.toast) window.toast(t); };

  // ---------- IndexedDB: one store, one-time ids ----------
  var DAY = 864e5;
  function db() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error('no IndexedDB'));
      var o = indexedDB.open('gtn-handoff', 1);
      o.onupgradeneeded = function () { o.result.createObjectStore('h'); };
      o.onsuccess = function () { res(o.result); };
      o.onerror = function () { rej(o.error); };
    });
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('h', mode), st = t.objectStore('h'), out;
        fn(st, function (v) { out = v; });
        t.oncomplete = function () { d.close(); res(out); };
        t.onerror = t.onabort = function () { d.close(); rej(t.error); };
      });
    });
  }
  function put(item) {
    var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    item.t = Date.now();
    return tx('readwrite', function (st) {
      st.put(item, id);
      // forget anything older than a day (files nobody picked up)
      var c = st.openCursor();
      c.onsuccess = function () { var cur = c.result; if (!cur) return; if (!cur.value || !cur.value.t || Date.now() - cur.value.t > DAY) cur.delete(); cur.continue(); };
    }).then(function () { return id; });
  }
  function take(id) {
    return tx('readwrite', function (st, set) {
      var g = st.get(id);
      g.onsuccess = function () { set(g.result); st.delete(id); };
    });
  }
  // Open a tool with a file (or text) loaded. kind: 'file' or 'text'.
  function go(slug, item, kind) {
    return put(item).then(function (id) {
      location.href = REL + slug + '/?' + (APP ? 'app=1&' : '') + (kind === 'text' ? 'text=' : 'file=') + id;
    }, function () { say('Your browser blocked local storage, so the file could not be passed on. Please open the tool and pick the file there.'); });
  }

  // ---------- the picker sheet, loaded on demand ----------
  var loading = null;
  function addScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function loadRouter() {
    if (window.FR) return Promise.resolve(window.FR);
    if (!loading) {
      var v = FRV ? '?v=' + FRV : '';
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = REL + 'assets/filerouter.css' + v; document.head.appendChild(l);
      loading = Promise.all([addScript(REL + 'assets/filerouter-data.js' + v), new Promise(function (res) { if (l.sheet) res(); l.onload = l.onerror = res; })])
        .then(function () { return addScript(REL + 'assets/filerouter.js' + v); })
        .then(function () { return window.FR; }, function (e) { loading = null; say('This needs a connection the first time. Please try again.'); throw e; });
    }
    return loading;
  }
  // payload: { files: [File], text, url, title }, opts: { from: slug, into: element }
  function openRouter(payload, opts) { return loadRouter().then(function (FR) { return FR.open(payload, opts || {}); }); }

  var picker = null;
  function pickFiles() {
    if (!picker) {
      picker = document.createElement('input'); picker.type = 'file'; picker.multiple = true; picker.hidden = true; picker.setAttribute('data-nomemo', '');
      picker.addEventListener('change', function () { var f = Array.prototype.slice.call(picker.files); picker.value = ''; if (f.length) openRouter({ files: f }); });
      document.body.appendChild(picker);
    }
    picker.click();
    loadRouter().catch(function () {}); // warm up while the file chooser is open
  }

  window.GTNHandoff = { put: put, take: take, go: go, open: openRouter, pick: pickFiles, rel: REL, slug: SLUG };

  // small styles needed before the sheet is loaded: the "next step" button, the floating offer and the drop overlay
  var css = document.createElement('style');
  css.textContent = '.fr-next{font:inherit;font-weight:600;font-size:14px;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:8px 14px;border-radius:10px;border:1px dashed var(--accent);background:var(--surface);color:var(--accent);cursor:pointer}'
    + '.fr-next:hover{border-style:solid}.fr-next[hidden]{display:none}'
    + '.fr-pill{position:fixed;z-index:59;left:50%;bottom:76px;transform:translateX(-50%);max-width:calc(100vw - 32px);display:flex;align-items:center;gap:8px;padding:6px 6px 6px 14px;border-radius:999px;background:var(--surface);color:var(--ink);border:1px solid var(--line);box-shadow:0 12px 30px -10px rgba(0,0,0,.35);font-size:14px}'
    + '.fr-pill span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.fr-pill .fr-next{min-height:38px;padding:6px 12px;white-space:nowrap}.fr-pill .x{border:0;background:none;color:var(--muted);font-size:20px;width:34px;height:34px;cursor:pointer;border-radius:50%}'
    + '.fr-drop{position:fixed;inset:10px;z-index:70;display:grid;place-items:center;border:3px dashed var(--accent);border-radius:20px;background:color-mix(in srgb,var(--bg) 88%,transparent);pointer-events:none;text-align:center;padding:16px}'
    + '.fr-drop b{display:block;font-size:clamp(20px,4vw,30px);color:var(--ink)}.fr-drop span{color:var(--muted)}';
  document.head.appendChild(css);

  // ---------- receiving a file on a tool page ----------
  // Tools whose main input is not the first one that fits, or whose text goes into a particular box.
  var HINT = {
    'document-scanner': '#file', 'passport-photo-maker': '#file', 'sign-pdf': '#file', 'watermark-image': '#file', 'screenshot-beautifier': '#file',
    'youtube-thumbnail-maker': '#file', 'background-remover': '#file', 'svg-to-png': '#file', 'audio-waveform-video': '#file', 'add-music-to-video': '#file',
    'image-steganography': '#file', 'file-locker': '#file', 'before-after-slider': '#fileA', 'image-compare': '#fileA', 'compare-pdf': '#cpFileA',
    'thumbnail-preview': '#tpFile'
  };
  // a control to press first, so the right file box is showing
  var PREP = { 'label-sheet-maker': '#lbMode [data-m="csv"]' };
  var TEXT_HINT = { 'utm-builder': '#ubUrl', 'text-to-pdf': '#tpText' };
  var EXT_TYPE = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml', heic: 'image/heic', heif: 'image/heif', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg', csv: 'text/csv', txt: 'text/plain', json: 'application/json' };
  function extOf(n) { var m = /\.([a-z0-9]+)$/i.exec(n || ''); return m ? m[1].toLowerCase() : ''; }
  function accepts(input, f) {
    var a = (input.getAttribute('accept') || '').toLowerCase().split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!a.length) return true;
    var ext = extOf(f.name), type = (f.type || EXT_TYPE[ext] || '').toLowerCase();
    return a.some(function (t) {
      if (t.charAt(0) === '.') return t.slice(1) === ext;
      if (/\/\*$/.test(t)) return type.indexOf(t.slice(0, -1)) === 0 && !/hei[cf]/.test(type);
      return t === type;
    });
  }
  function visible(el) { return !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'); }
  function card() { return document.querySelector('.content > .card') || document.querySelector('.card'); }
  function textField(c) {
    var sel = TEXT_HINT[SLUG], el = sel && c.querySelector(sel);
    if (el) return el;
    el = c.querySelector('textarea#txt');
    if (el) return el;
    var all = c.querySelectorAll('textarea, input[type=text], input[type=url], input:not([type])');
    for (var i = 0; i < all.length; i++) if (visible(all[i]) && !all[i].readOnly && !all[i].disabled) return all[i];
    return all[0] || null;
  }
  function setText(el, text) {
    var proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    var d = Object.getOwnPropertyDescriptor(proto, 'value');
    if (d && d.set) d.set.call(el, text); else el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function isTextish(f) { return /^text\/|json|xml|csv|javascript|sql|markdown/.test(f.type || '') || /^(txt|text|md|markdown|csv|tsv|json|xml|html?|css|js|log|srt|vtt|sql|ya?ml|ini)$/.test(extOf(f.name)); }
  function show(c) { try { c.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); } catch (e) {} }

  function deliverFiles(files) {
    var c = card(); if (!c) return;
    var ins = Array.prototype.filter.call(c.querySelectorAll('input[type=file]'), function (i) { return !i.hasAttribute('capture') && !i.disabled; });
    var prep = PREP[SLUG] && c.querySelector(PREP[SLUG]);
    if (prep && isTextish(files[0])) prep.click();
    var hint = HINT[SLUG] && c.querySelector(HINT[SLUG]);
    var f0 = files[0], input = null;
    var marked = c.querySelector('input[type=file][data-handoff]');
    if (marked && accepts(marked, f0)) input = marked;
    else if (hint && accepts(hint, f0)) input = hint;
    else for (var i = 0; i < ins.length && !input; i++) if (accepts(ins[i], f0)) input = ins[i];
    if (!input) {
      var tf = isTextish(f0) && f0.size < 8e6 && textField(c);
      if (tf) {
        return f0.text().then(function (t) { setText(tf, t); root.setAttribute('data-fr-got', 'text'); show(c); say('Opened “' + f0.name + '”'); });
      }
      input = hint || ins[0];
      if (!input) { say('This tool does not open files. Copy what you need into it instead.'); return; }
    }
    var list = files.filter(function (f) { return accepts(input, f); });
    if (!list.length) list = [f0];
    if (!input.multiple && list.length > 1) { list = list.slice(0, 1); say('This tool takes one file at a time, so it opened “' + list[0].name + '”.'); }
    else say(list.length > 1 ? 'Opened ' + list.length + ' files' : 'Opened “' + list[0].name + '”');
    var dt;
    try { dt = new DataTransfer(); list.forEach(function (f) { dt.items.add(f); }); input.files = dt.files; } catch (e) { dt = null; }
    if (!dt) return;
    // did the tool react? If nothing in its card changes, hand the files to its drop zone instead
    var changed = false, mo = new MutationObserver(function () { changed = true; });
    mo.observe(c, { subtree: true, childList: true, attributes: true, characterData: true });
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    show(c);
    setTimeout(function () {
      mo.disconnect();
      root.setAttribute('data-fr-got', changed ? 'change' : 'drop'); // which way the tool took it (for tests)
      if (changed) return;
      var zone = (input.id && c.querySelector('label[for="' + input.id + '"]')) || c.querySelector('#drop, .drop, .dropzone, [data-drop]');
      if (!zone) return;
      var d2 = new DataTransfer(); list.forEach(function (f) { d2.items.add(f); });
      ['dragenter', 'dragover', 'drop'].forEach(function (t) { try { zone.dispatchEvent(new DragEvent(t, { dataTransfer: d2, bubbles: true, cancelable: true })); } catch (e) {} });
    }, 600);
  }
  function deliverText(item) {
    var c = card(); if (!c) return;
    var text = item.url && item.text && item.text.indexOf(item.url) < 0 ? item.text + '\n' + item.url : (item.text || item.url || item.title || '');
    var el = textField(c);
    if (!el) { say('This tool has no text box to fill.'); return; }
    if (el.tagName === 'INPUT' && item.url && /url|link|href/i.test((el.id || '') + (el.getAttribute('inputmode') || '') + (el.placeholder || ''))) text = item.url;
    setText(el, text); show(c); root.setAttribute('data-fr-got', 'text');
    say('Your text is in.');
  }
  function receive() {
    var q = location.search, m = /[?&](file|text)=([a-z0-9]+)/i.exec(q);
    if (!m || !SLUG) return;
    // one-time id: drop it from the address so a reload does not ask for it again
    try { history.replaceState(history.state, '', location.pathname + q.replace(/([?&])(file|text)=[a-z0-9]+&?/i, '$1').replace(/[?&]$/, '') + location.hash); } catch (e) {}
    take(m[2]).then(function (item) {
      if (!item) { say('That file is no longer here. Please choose it again.'); return; }
      if (item.files && item.files.length) deliverFiles(item.files);
      else deliverText(item);
    }, function () {});
  }

  // ---------- "Use this in another tool": finished downloads inside the tool ----------
  var blobs = []; // the last few object URLs and their Blobs, so a result can be passed on even after the tool revokes its URL
  var mk = URL.createObjectURL;
  if (SLUG && mk) {
    URL.createObjectURL = function (o) {
      var u = mk.apply(URL, arguments);
      try { if (o instanceof Blob) { blobs.push([u, o]); if (blobs.length > 6) blobs.shift(); } } catch (e) {}
      return u;
    };
  }
  function blobOf(href) {
    for (var i = blobs.length - 1; i >= 0; i--) if (blobs[i][0] === href) return Promise.resolve(blobs[i][1]);
    return fetch(href).then(function (r) { return r.blob(); });
  }
  function fileOf(href, name) {
    return blobOf(href).then(function (b) { return new File([b], name || 'file', { type: b.type || '' }); });
  }
  var LABEL = 'Use this in another tool →';
  function nextFrom(href, name) {
    fileOf(href, name).then(function (f) { openRouter({ files: [f] }, { from: SLUG, chained: true }); }, function () { say('That file is gone. Please make it again.'); });
  }
  function chain() {
    var c = card(); if (!c) return;
    var pending = false;
    var scan = function () {
      pending = false;
      var as = Array.prototype.filter.call(c.querySelectorAll('a[download]'), function (a) { return /^(blob|data):/.test(a.getAttribute('href') || ''); });
      if (as.length > 3) as = as.filter(function (a) { return a.classList.contains('btn') || a.id === 'dl'; }); // long lists of per-page links: only the main buttons
      as.forEach(function (a) {
        var b = a._frNext;
        if (!b || !b.isConnected) {
          b = a._frNext = document.createElement('button');
          b.type = 'button'; b.className = 'fr-next'; b.textContent = LABEL;
          b.title = 'Open the result in another tool without downloading it';
          b.addEventListener('click', function () { nextFrom(a.href, a.getAttribute('download')); });
          a.insertAdjacentElement('afterend', b);
        }
        var on = visible(a) && !a.hidden;
        if (b.hidden === on) b.hidden = !on;
      });
      // buttons whose download went away
      Array.prototype.forEach.call(c.querySelectorAll('.fr-next'), function (b) {
        var a = b.previousElementSibling;
        if (!a || a._frNext !== b || !/^(blob|data):/.test(a.getAttribute('href') || '')) { if (!b.hidden) b.hidden = true; }
      });
    };
    new MutationObserver(function (list) {
      if (pending) return;
      for (var i = 0; i < list.length; i++) { var t = list[i].target; if (!(t.classList && t.classList.contains('fr-next'))) { pending = true; break; } }
      if (pending) setTimeout(scan, 120);
    }).observe(c, { subtree: true, childList: true, attributes: true, attributeFilter: ['href', 'download', 'hidden', 'class', 'style'] });
    scan();
    // downloads made with a temporary link (created, clicked, removed): offer the result in a small floating bar
    var click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      var r = click.apply(this, arguments);
      try {
        var href = this.getAttribute('href') || '', name = this.getAttribute('download');
        var ae = document.activeElement, inCard = ae && ae !== document.body && c.contains(ae); // pressed in the tool, not e.g. Settings
        if (inCard && name !== null && /^(blob|data):/.test(href) && !(this._frNext && this.isConnected && visible(this))) offer(href, name || 'file');
      } catch (e) {}
      return r;
    };
  }
  var pill = null, pillTimer;
  function offer(href, name) {
    var held = fileOf(href, name); // read it now: the tool may revoke the link right after the click
    held.catch(function () {});
    if (!pill) {
      pill = document.createElement('div'); pill.className = 'fr-pill'; pill.setAttribute('role', 'status');
      pill.innerHTML = '<span></span><button type="button" class="fr-next"></button><button type="button" class="x" aria-label="Close">×</button>';
      pill.lastChild.addEventListener('click', function () { pill.hidden = true; });
      document.body.appendChild(pill);
    }
    pill.firstChild.textContent = name;
    var b = pill.children[1]; b.textContent = LABEL;
    b.onclick = function () { pill.hidden = true; held.then(function (f) { openRouter({ files: [f] }, { from: SLUG, chained: true }); }, function () { say('That file is gone. Please make it again.'); }); };
    pill.hidden = false;
    clearTimeout(pillTimer); pillTimer = setTimeout(function () { if (pill) pill.hidden = true; }, 20000);
  }

  // ---------- home page and /share/: "Open a file" and dropping a file anywhere ----------
  function dropAnywhere() {
    var depth = 0, ov = null;
    var hasFiles = function (e) { var t = e.dataTransfer && e.dataTransfer.types; return !!t && Array.prototype.indexOf.call(t, 'Files') >= 0; };
    var hide = function () { depth = 0; if (ov) ov.hidden = true; };
    document.addEventListener('dragenter', function (e) {
      if (!hasFiles(e)) return;
      depth++;
      if (!ov) { ov = document.createElement('div'); ov.className = 'fr-drop'; ov.innerHTML = '<div><b>Drop your file here</b><span>We will show you what you can do with it. Nothing is uploaded.</span></div>'; document.body.appendChild(ov); }
      ov.hidden = false;
      loadRouter().catch(function () {});
    });
    document.addEventListener('dragover', function (e) { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
    document.addEventListener('dragleave', function (e) { if (hasFiles(e) && --depth <= 0) hide(); });
    document.addEventListener('drop', function (e) {
      if (!hasFiles(e)) return;
      e.preventDefault(); hide();
      var f = Array.prototype.slice.call(e.dataTransfer.files);
      if (f.length) openRouter({ files: f });
    });
  }
  function sharePage() {
    var box = document.getElementById('frShare'); if (!box) return;
    var m = /[?&]share=([a-z0-9]+)/i.exec(location.search);
    var fail = function (t) { box.innerHTML = ''; var p = document.createElement('p'); p.className = 'fr-wait'; p.textContent = t; box.appendChild(p); };
    if (!m) return fail('Nothing was shared yet. Press “Open another file” below to choose one, or share a file to this app from your gallery or files app.');
    if (m[1] === 'failed') return fail('The shared file could not be kept. Please share it again, or press “Open another file” below.');
    take(m[1]).then(function (item) {
      if (!item) return fail('This share has already been opened. Share it again, or press “Open another file” below.');
      return openRouter({ files: item.files || [], text: item.text, url: item.url, title: item.title }, { into: box });
    }).catch(function () { fail('Could not open what you shared. Please try again.'); });
  }

  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-fr-open]'); if (b) { e.preventDefault(); pickFiles(); } });
  var start = function () {
    var home = !SLUG && !!document.querySelector('[data-fr-open]');
    if (home) dropAnywhere();
    if (document.getElementById('frShare')) sharePage();
    if (SLUG) { chain(); if (document.readyState === 'complete') receive(); else window.addEventListener('load', function () { setTimeout(receive, 30); }); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
