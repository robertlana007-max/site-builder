// My space: the personal dashboard at the top of the home page, for returning visitors (loaded by personal.js).
// Pinned tools (drag to reorder, also by touch; remove), recently used tools and small widgets the visitor adds,
// removes and reorders. The layout is kept in the saved state (gtn1 "my"), so it syncs with an account like pins.
// Quick notes stay on this device only (localStorage "gtnMyNotes").
(function () {
  var root = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var NOTES = 'gtnMyNotes';
  function T() { return window.TOOLS || []; }
  function tool(s) { var a = T(); for (var i = 0; i < a.length; i++) if (a[i][0] === s) return a[i]; return null; }
  function lite() { return root.hasAttribute('data-lite'); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function loc() { return navigator.language || 'en'; }
  function st() { return Store.read(); }
  function my() { var m = st().my || {}; return m; }
  var DEFAULT_W = ['date', 'totd'];
  function widgets() { var m = my(); return Array.isArray(m.w) ? m.w.filter(function (id) { return W[id]; }) : DEFAULT_W.slice(); }
  function setMy(fn) { var o = st(); o.my = o.my && typeof o.my === 'object' ? o.my : {}; fn(o.my, o); Store.save(o); render(); }

  // ---------- drag to reorder (mouse, pen and touch), by the handle; arrow buttons do the same from the keyboard ----------
  function sortable(box, itemSel, done) {
    box.addEventListener('pointerdown', function (e) {
      var h = e.target.closest('.ms-handle'); if (!h || !box.contains(h)) return;
      var item = h.closest(itemSel); if (!item) return;
      e.preventDefault();
      item.classList.add('ms-drag'); box.classList.add('ms-dragging');
      var move = function (ev) {
        if (ev.pointerId !== e.pointerId) return;
        var under = document.elementFromPoint(ev.clientX, ev.clientY), t = under && under.closest(itemSel);
        if (!t || t === item || t.parentNode !== item.parentNode) return;
        var kids = Array.prototype.slice.call(item.parentNode.children);
        if (kids.indexOf(t) > kids.indexOf(item)) t.after(item); else t.before(item);
      };
      var up = function () {
        document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
        item.classList.remove('ms-drag'); box.classList.remove('ms-dragging');
        done(Array.prototype.map.call(item.parentNode.querySelectorAll(itemSel), function (x) { return x.dataset.id; }));
      };
      // on the document: moving the item in the page would drop a pointer capture
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
  }
  var GRIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
  function tools4edit(name, onMove, onRemove) {
    var bar = el('span', 'ms-tools');
    var g = el('button', 'ms-handle'); g.type = 'button'; g.innerHTML = GRIP; g.setAttribute('aria-label', 'Drag to move ' + name); g.title = 'Drag to move';
    var l = el('button', 'ms-mv', '‹'); l.type = 'button'; l.setAttribute('aria-label', 'Move ' + name + ' earlier');
    var r = el('button', 'ms-mv', '›'); r.type = 'button'; r.setAttribute('aria-label', 'Move ' + name + ' later');
    var x = el('button', 'ms-rm', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + name); x.title = 'Remove';
    l.onclick = function (e) { e.preventDefault(); onMove(-1); }; r.onclick = function (e) { e.preventDefault(); onMove(1); }; x.onclick = function (e) { e.preventDefault(); onRemove(); };
    bar.appendChild(g); bar.appendChild(l); bar.appendChild(r); bar.appendChild(x);
    return bar;
  }
  function moved(list, id, d) { var i = list.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= list.length) return list; list.splice(i, 1); list.splice(j, 0, id); return list; }

  // ---------- widgets ----------
  var timers = [];
  function every(ms, fn) { fn(); var t = setInterval(function () { if (!document.hidden) fn(); }, ms); timers.push(t); }
  function fmtTime(d, tz, sec) { try { return d.toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit', second: sec ? '2-digit' : undefined, timeZone: tz || undefined }); } catch (e) { return d.toTimeString().slice(0, sec ? 8 : 5); } }
  var CITIES = [['UTC', 'UTC'], ['America/Los_Angeles', 'Los Angeles'], ['America/New_York', 'New York'], ['America/Mexico_City', 'Mexico City'], ['America/Sao_Paulo', 'São Paulo'],
    ['Europe/London', 'London'], ['Europe/Paris', 'Paris'], ['Europe/Berlin', 'Berlin'], ['Europe/Istanbul', 'Istanbul'], ['Europe/Moscow', 'Moscow'], ['Africa/Lagos', 'Lagos'],
    ['Africa/Cairo', 'Cairo'], ['Africa/Nairobi', 'Nairobi'], ['Asia/Dubai', 'Dubai'], ['Asia/Riyadh', 'Riyadh'], ['Asia/Tehran', 'Tehran'], ['Asia/Karachi', 'Karachi'], ['Asia/Kolkata', 'Delhi'],
    ['Asia/Dhaka', 'Dhaka'], ['Asia/Jakarta', 'Jakarta'], ['Asia/Bangkok', 'Bangkok'], ['Asia/Shanghai', 'Beijing'], ['Asia/Manila', 'Manila'], ['Asia/Tokyo', 'Tokyo'], ['Asia/Seoul', 'Seoul'],
    ['Australia/Sydney', 'Sydney'], ['Pacific/Auckland', 'Auckland']];
  function cityName(z) { for (var i = 0; i < CITIES.length; i++) if (CITIES[i][0] === z) return CITIES[i][1]; return z.split('/').pop().replace(/_/g, ' '); }
  function isoWeek(d) { var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); var y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return [Math.ceil(((t - y0) / 864e5 + 1) / 7), t.getUTCFullYear()]; }
  function dayOfYear(d) { return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5) + 1; }

  // tiny calculator: + - * / ^ % and brackets, no eval
  function calc(src) {
    var s = String(src).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.').replace(/\s+/g, ''), i = 0;
    function num() { var m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]); }
    function atom() {
      if (s[i] === '-') { i++; return -atom(); } if (s[i] === '+') { i++; return atom(); }
      var v; if (s[i] === '(') { i++; v = add(); if (s[i] !== ')') throw 0; i++; } else v = num();
      if (s[i] === '%') { i++; v = v / 100; }
      return v;
    }
    function pow() { var b = atom(); if (s[i] === '^') { i++; return Math.pow(b, pow()); } return b; }
    function mul() { var v = pow(); while (s[i] === '*' || s[i] === '/') { var o = s[i++], r = pow(); v = o === '*' ? v * r : v / r; } return v; }
    function add() { var v = mul(); while (s[i] === '+' || s[i] === '-') { var o = s[i++], r = mul(); v = o === '+' ? v + r : v - r; } return v; }
    if (!s) return null; var v = add(); if (i !== s.length) throw 0; return v;
  }
  function nice(v) { if (!isFinite(v)) return '∞'; var r = Math.round(v * 1e10) / 1e10; return Math.abs(r) >= 1e15 || (r !== 0 && Math.abs(r) < 1e-6) ? r.toExponential(6) : r.toLocaleString(loc(), { maximumFractionDigits: 10 }); }

  var UNITS = {
    Length: [['mm', .001], ['cm', .01], ['m', 1], ['km', 1000], ['in', .0254], ['ft', .3048], ['yd', .9144], ['mi', 1609.344]],
    Weight: [['g', .001], ['kg', 1], ['t', 1000], ['oz', .028349523125], ['lb', .45359237], ['st', 6.35029318]],
    Temperature: [['°C', 'c'], ['°F', 'f'], ['K', 'k']],
    Volume: [['ml', .001], ['l', 1], ['tsp', .00492892159375], ['tbsp', .01478676478125], ['cup', .2365882365], ['fl oz', .0295735295625], ['gal', 3.785411784]],
    Speed: [['km/h', 1 / 3.6], ['mph', .44704], ['m/s', 1], ['knot', .514444]],
    Area: [['m²', 1], ['km²', 1e6], ['ft²', .09290304], ['acre', 4046.8564224], ['ha', 1e4]]
  };
  function conv(v, kind, a, b) {
    var U = UNITS[kind], fa = U[a][1], fb = U[b][1];
    if (kind !== 'Temperature') return v * fa / fb;
    var c = fa === 'c' ? v : fa === 'f' ? (v - 32) * 5 / 9 : v - 273.15;
    return fb === 'c' ? c : fb === 'f' ? c * 9 / 5 + 32 : c + 273.15;
  }

  var W = {
    date: { name: 'Today', icon: '📅', make: function (b) {
      var big = el('p', 'ms-big'), sub = el('p', 'ms-sub notranslate'); sub.setAttribute('translate', 'no');
      b.appendChild(big); b.appendChild(sub);
      every(30000, function () {
        var d = new Date(), w = isoWeek(d), y = d.getFullYear(), left = Math.round((Date.UTC(y, 11, 31) - Date.UTC(y, d.getMonth(), d.getDate())) / 864e5);
        try { big.textContent = d.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { big.textContent = d.toDateString(); }
        sub.textContent = 'Week ' + w[0] + ' · day ' + dayOfYear(d) + ' of ' + y + ' · ' + left + ' days left';
      });
      var a = el('a', 'ms-more', 'Week numbers →'); a.href = 'week-number/'; b.appendChild(a);
    } },
    clock: { name: 'World clock', icon: '🕒', make: function (b, editing) {
      var zones = Array.isArray(my().zones) ? my().zones : ['Europe/London', 'America/New_York', 'Asia/Tokyo'];
      var big = el('p', 'ms-big ms-time notranslate'); big.setAttribute('translate', 'no'); b.appendChild(big);
      var here = ''; try { here = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
      var hl = el('p', 'ms-sub', 'Your time' + (here ? ' · ' + cityName(here) : '')); b.appendChild(hl);
      var ul = el('ul', 'ms-zones'), rows = [];
      zones.forEach(function (z) {
        var li = el('li'), n = el('span', '', cityName(z)), t = el('b', 'notranslate'); t.setAttribute('translate', 'no');
        li.appendChild(n); li.appendChild(t); rows.push([z, t]);
        if (editing) { var x = el('button', 'ms-rm sm', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Remove ' + cityName(z)); x.onclick = function () { setMy(function (m) { m.zones = zones.filter(function (q) { return q !== z; }); }); }; li.appendChild(x); }
        ul.appendChild(li);
      });
      b.appendChild(ul);
      if (editing && zones.length < 6) {
        var sel = el('select', 'ms-addcity'); sel.setAttribute('aria-label', 'Add a city');
        sel.innerHTML = '<option value="">+ Add a city</option>' + CITIES.filter(function (c) { return zones.indexOf(c[0]) === -1; }).map(function (c) { return '<option value="' + c[0] + '">' + c[1] + '</option>'; }).join('');
        sel.onchange = function () { if (sel.value) setMy(function (m) { m.zones = zones.concat([sel.value]); }); };
        b.appendChild(sel);
      }
      every(1000, function () {
        var d = new Date(); big.textContent = fmtTime(d, '', true);
        rows.forEach(function (r) { var s = fmtTime(d, r[0]); try { var dz = d.toLocaleDateString('en-CA', { timeZone: r[0] }), dl = d.toLocaleDateString('en-CA'); if (dz > dl) s += ' +1'; else if (dz < dl) s += ' −1'; } catch (e) {} r[1].textContent = s; });
      });
    } },
    market: { name: 'Live market', icon: '📈', make: function (b) {
      // the same public prices as the home page live chart tile (assets/live-chart-tile.js); nothing is fetched in Lite mode
      var M = [['BTCUSDT', 'Bitcoin', 2], ['ETHUSDT', 'Ethereum', 2], ['PAXGUSDT', 'Gold', 2], ['SOLUSDT', 'Solana', 2]];
      var ul = el('ul', 'ms-tick notranslate'); ul.setAttribute('translate', 'no'); var rows = {};
      M.forEach(function (m) { var li = el('li'), n = el('span', '', m[1]), p = el('b', '', '…'), c = el('em', '', ''); li.appendChild(n); li.appendChild(p); li.appendChild(c); ul.appendChild(li); rows[m[0]] = [p, c, m[2]]; });
      b.appendChild(ul);
      var note = el('p', 'ms-sub'); b.appendChild(note);
      var a = el('a', 'ms-more', 'Open Live Charts →'); a.href = 'charts/'; b.appendChild(a);
      if (lite()) { ul.hidden = true; note.textContent = 'Live prices are paused in Lite mode to save data.'; return; }
      var url = 'https://data-api.binance.vision/api/v3/ticker/24hr?symbols=' + encodeURIComponent(JSON.stringify(M.map(function (m) { return m[0]; })));
      var fails = 0;
      var load = function () {
        if (lite() || !b.isConnected) return;
        fetch(url).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (list) {
          fails = 0; note.textContent = 'Prices in USD, change over 24 hours.';
          list.forEach(function (x) { var r = rows[x.symbol]; if (!r) return; var ch = +x.priceChangePercent;
            r[0].textContent = '$' + (+x.lastPrice).toLocaleString('en-US', { minimumFractionDigits: r[2], maximumFractionDigits: r[2] });
            r[1].textContent = (ch >= 0 ? '▲ ' : '▼ ') + Math.abs(ch).toFixed(2) + '%'; r[1].className = ch >= 0 ? 'up' : 'dn'; });
        }).catch(function () { if (++fails >= 1) note.textContent = 'Prices could not load. Check your internet connection.'; });
      };
      every(15000, load);
    } },
    notes: { name: 'Quick notes', icon: '📝', make: function (b) {
      var ta = el('textarea', 'ms-notes'); ta.rows = 5; ta.maxLength = 5000; ta.placeholder = 'Jot something down…'; ta.setAttribute('aria-label', 'Quick notes'); ta.setAttribute('data-nomemo', '');
      try { ta.value = localStorage.getItem(NOTES) || ''; } catch (e) {}
      var t; ta.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { try { localStorage.setItem(NOTES, ta.value); } catch (e) {} }, 300); });
      b.appendChild(ta); b.appendChild(el('p', 'ms-sub', 'Kept only on this device. Not synced, never uploaded.'));
    } },
    calc: { name: 'Calculator', icon: '🧮', make: function (b) {
      var f = el('form', 'ms-calc'), i = el('input'), out = el('output', 'ms-big notranslate');
      i.type = 'text'; i.inputMode = 'decimal'; i.placeholder = 'e.g. 12.5 * 4 + 10%'; i.setAttribute('aria-label', 'Calculation'); i.autocomplete = 'off'; i.setAttribute('data-nomemo', '');
      out.setAttribute('translate', 'no'); out.setAttribute('aria-live', 'polite');
      var run = function () { try { var v = calc(i.value); out.textContent = v == null ? '0' : '= ' + nice(v); out.classList.remove('bad'); } catch (e) { out.textContent = '…'; out.classList.add('bad'); } };
      i.addEventListener('input', run);
      f.addEventListener('submit', function (e) { e.preventDefault(); try { var v = calc(i.value); if (v != null && isFinite(v)) { i.value = String(Math.round(v * 1e10) / 1e10); run(); } } catch (x) {} });
      f.appendChild(i); b.appendChild(f); b.appendChild(out); run();
      var a = el('a', 'ms-more', 'Scientific calculator →'); a.href = 'scientific-calculator/'; b.appendChild(a);
    } },
    unit: { name: 'Convert units', icon: '📏', make: function (b) {
      var m = my(), kind = UNITS[m.uk] ? m.uk : 'Length';
      var k = el('select', 'ms-uk'); k.setAttribute('aria-label', 'Kind of unit'); Object.keys(UNITS).forEach(function (n) { var o = el('option', '', n); o.value = n; k.appendChild(o); }); k.value = kind;
      var v = el('input'); v.type = 'number'; v.step = 'any'; v.value = '1'; v.setAttribute('aria-label', 'Value'); v.setAttribute('data-nomemo', '');
      var a = el('select'), c = el('select'), sw = el('button', 'ms-swap', '⇄'), out = el('output', 'ms-big notranslate');
      a.setAttribute('aria-label', 'From'); c.setAttribute('aria-label', 'To'); sw.type = 'button'; sw.setAttribute('aria-label', 'Swap units'); out.setAttribute('translate', 'no'); out.setAttribute('aria-live', 'polite');
      var fill = function () { [a, c].forEach(function (s) { s.innerHTML = ''; UNITS[k.value].forEach(function (u, ix) { var o = el('option', '', u[0]); o.value = ix; s.appendChild(o); }); }); a.value = 0; c.value = Math.min(1, UNITS[k.value].length - 1); if (k.value === 'Length') { a.value = 3; c.value = 7; } };
      var run = function () { var x = parseFloat(v.value); out.textContent = isNaN(x) ? '…' : nice(x) + ' ' + UNITS[k.value][a.value][0] + ' = ' + nice(conv(x, k.value, +a.value, +c.value)) + ' ' + UNITS[k.value][c.value][0]; };
      k.onchange = function () { fill(); run(); var o = st(); o.my = o.my || {}; o.my.uk = k.value; Store.save(o); };
      sw.onclick = function () { var t = a.value; a.value = c.value; c.value = t; run(); };
      [v, a, c].forEach(function (x) { x.addEventListener('input', run); x.addEventListener('change', run); });
      var row = el('div', 'ms-urow'); row.appendChild(v); row.appendChild(a); row.appendChild(sw); row.appendChild(c);
      b.appendChild(k); b.appendChild(row); b.appendChild(out); fill(); run();
      var more = el('a', 'ms-more', 'All units →'); more.href = 'unit-converter/'; b.appendChild(more);
    } },
    totd: { name: 'Tool of the day', icon: '✨', make: function (b) {
      // walks through every tool, one a day: step by a number that shares no factor with the number of tools
      var a = T(), N = a.length; if (!N) return;
      var day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), P = 7919;
      var g = function (x, y) { return y ? g(y, x % y) : x; }; while (g(P, N) !== 1) P += 2;
      var t = a[(day * P) % N];
      var link = el('a', 'ms-totd'); link.href = t[0] + '/'; link.style.setProperty('--c', t[3]);
      var av = el('span', 'ms-av', t[1].charAt(0)); av.setAttribute('aria-hidden', 'true');
      var tx = el('span'); tx.appendChild(el('b', '', t[1])); tx.appendChild(el('small', '', t[2]));
      link.appendChild(av); link.appendChild(tx); b.appendChild(link);
      b.appendChild(el('p', 'ms-sub', t[4]));
      var pin = el('button', 'ms-pinbtn'); pin.type = 'button';
      var mark = function () { var on = Store.isFav(t[0]); pin.textContent = on ? '★ Pinned' : '☆ Pin it'; pin.setAttribute('aria-pressed', on); };
      pin.onclick = function () { var on = Store.toggleFav(t[0]); if (window.toast) toast(on ? 'Pinned to My space.' : 'Unpinned'); };
      mark(); b.appendChild(pin);
    } }
  };
  var ORDER = ['clock', 'date', 'market', 'notes', 'calc', 'unit', 'totd'];

  // ---------- the section ----------
  var sec, editing = false;
  function render() {
    // keep the keyboard focus on the same control after drawing again
    var fa = document.activeElement, fl = fa && sec.contains(fa) ? fa.getAttribute('aria-label') || fa.textContent : null;
    draw();
    if (fl) { var same = Array.prototype.filter.call(sec.querySelectorAll('button, select, a'), function (x) { return (x.getAttribute('aria-label') || x.textContent) === fl; })[0]; if (same) same.focus(); }
  }
  function draw() {
    timers.forEach(clearInterval); timers = [];
    var o = st(), m = o.my || {}, favs = o.favs.filter(tool), recent = o.recent.filter(tool).slice(0, 8), ws = widgets();
    var P = window.GTNPersonal, bOn = P && P.on();
    sec.classList.toggle('ms-edit', editing);
    sec.classList.toggle('ms-min', !!m.min && !editing);
    root.setAttribute('data-myspace', '');
    var u = window.GTNAuth && window.GTNAuth.user ? window.GTNAuth.user() : null;
    sec.innerHTML = '';
    // head
    var head = el('div', 'ms-head');
    var h = el('h2', '', 'My space'); h.id = 'msT'; head.appendChild(h);
    var note = el('p', 'ms-note', u ? 'Synced to your account.' : 'Saved on this device.'); head.appendChild(note);
    var acts = el('div', 'ms-acts');
    if (bOn) {
      var s = P.state(), got = P.defs.filter(function (d) { return s.got[d[0]]; }).length, sk = P.streak(s);
      if (sk > 1) { var f = el('span', 'ms-streak notranslate', '🔥 ' + sk); f.title = sk + '-day streak'; f.setAttribute('aria-label', sk + '-day streak'); f.setAttribute('translate', 'no'); acts.appendChild(f); }
      var bb = el('button', 'ms-btn'); bb.type = 'button'; bb.setAttribute('data-badges', ''); bb.innerHTML = '<span aria-hidden="true">🏅</span> <span class="notranslate" translate="no">' + got + '/' + P.defs.length + '</span> <span>badges</span>'; acts.appendChild(bb);
    } else if (P) { var bb2 = el('button', 'ms-btn', '🏅 My badges'); bb2.type = 'button'; bb2.setAttribute('data-badges', ''); acts.appendChild(bb2); }
    var ed = el('button', 'ms-btn' + (editing ? ' on' : ''), editing ? 'Done' : 'Customize'); ed.type = 'button'; ed.setAttribute('aria-pressed', editing);
    ed.onclick = function () { editing = !editing; render(); var b = sec.querySelector('.ms-acts .ms-btn[aria-pressed]'); if (b) b.focus(); };
    var mn = el('button', 'ms-btn ms-hide', m.min ? 'Show' : 'Hide'); mn.type = 'button'; mn.setAttribute('aria-expanded', !m.min); mn.setAttribute('aria-controls', 'msBody');
    mn.onclick = function () { setMy(function (x) { x.min = !x.min; }); };
    acts.appendChild(ed); if (!editing) acts.appendChild(mn);
    head.appendChild(acts); sec.appendChild(head);
    if (m.min && !editing) return;

    var body = el('div', 'ms-body'); body.id = 'msBody';
    // pinned tools
    var pinBox = el('div', 'ms-part ms-pinsbox');
    pinBox.appendChild(el('h3', '', 'Pinned tools'));
    if (favs.length) {
      var grid = el('ul', 'ms-pins');
      favs.forEach(function (sl) {
        var t = tool(sl), li = el('li', 'ms-pin'); li.dataset.id = sl; li.style.setProperty('--c', t[3]);
        var a = el('a'); a.href = sl + '/';
        var av = el('span', 'ms-av', t[1].charAt(0)); av.setAttribute('aria-hidden', 'true');
        var tx = el('span'); tx.appendChild(el('b', '', t[1])); tx.appendChild(el('small', '', t[2]));
        a.appendChild(av); a.appendChild(tx); li.appendChild(a);
        if (editing) {
          a.tabIndex = -1; a.addEventListener('click', function (e) { e.preventDefault(); });
          li.appendChild(tools4edit(t[1], function (d) { var x = st(); x.favs = moved(x.favs.slice(), sl, d); Store.save(x); }, function () { Store.toggleFav(sl); if (window.toast) toast('Unpinned ' + t[1]); }));
        }
        grid.appendChild(li);
      });
      pinBox.appendChild(grid);
      if (editing) sortable(grid, '.ms-pin', function (ids) { var x = st(); var rest = x.favs.filter(function (q) { return ids.indexOf(q) === -1; }); x.favs = ids.concat(rest); Store.save(x); });
      else if (favs.length > 1) pinBox.appendChild(el('p', 'ms-hint', 'Press Customize to reorder or remove.'));
    } else pinBox.appendChild(el('p', 'ms-hint', 'Pin tools with the ☆ star on any tool card and they appear here.'));
    body.appendChild(pinBox);
    // recently used
    if (recent.length) {
      var rb = el('div', 'ms-part'); rb.appendChild(el('h3', '', 'Recently used'));
      var row = el('div', 'chiprow ms-recent');
      recent.forEach(function (sl) { var t = tool(sl), a = el('a', 'chip'), i = el('i'); a.href = sl + '/'; a.style.setProperty('--c', t[3]); a.appendChild(i); a.appendChild(document.createTextNode(t[1])); row.appendChild(a); });
      rb.appendChild(row); body.appendChild(rb);
    }
    // widgets
    var wb = el('ul', 'ms-widgets'); wb.setAttribute('aria-label', 'Widgets');
    ws.forEach(function (id) {
      var w = W[id], li = el('li', 'ms-w ms-w-' + id); li.dataset.id = id;
      var hd = el('div', 'ms-wh'); var ht = el('h3'); ht.innerHTML = '<span aria-hidden="true">' + w.icon + '</span> '; ht.appendChild(document.createTextNode(w.name)); hd.appendChild(ht);
      if (editing) hd.appendChild(tools4edit(w.name, function (d) { setMy(function (x) { x.w = moved(widgets(), id, d); }); }, function () { setMy(function (x) { x.w = widgets().filter(function (q) { return q !== id; }); }); }));
      li.appendChild(hd);
      var bx = el('div', 'ms-wb'); li.appendChild(bx);
      try { w.make(bx, editing); } catch (e) {}
      wb.appendChild(li);
    });
    if (ws.length) body.appendChild(wb);
    if (editing) sortable(wb, '.ms-w', function (ids) { setMy(function (x) { x.w = ids; }); });
    // add widgets
    var free = ORDER.filter(function (id) { return ws.indexOf(id) === -1; });
    if (editing && free.length) {
      var ab = el('div', 'ms-part ms-addbox'); ab.appendChild(el('h3', '', 'Add a widget'));
      var r2 = el('div', 'ms-addrow');
      free.forEach(function (id) {
        var b = el('button', 'ms-add'); b.type = 'button'; b.innerHTML = '<span aria-hidden="true">' + W[id].icon + '</span> '; b.appendChild(document.createTextNode(W[id].name));
        b.onclick = function () { setMy(function (x) { x.w = widgets().concat([id]); }); if (P) P.event('widget'); };
        r2.appendChild(b);
      });
      ab.appendChild(r2); body.appendChild(ab);
    } else if (!editing && !ws.length) {
      var add = el('button', 'ms-btn ms-addw', '+ Add widgets: clock, notes, calculator…'); add.type = 'button'; add.onclick = function () { editing = true; render(); }; body.appendChild(add);
    }
    sec.appendChild(body);
  }

  function mount(hero) {
    if (sec) return;
    sec = document.createElement('section'); sec.className = 'myspace'; sec.id = 'myspace'; sec.setAttribute('aria-labelledby', 'msT');
    hero.insertAdjacentElement('afterend', sec);
    render();
    // pins changed anywhere on the page (stars), or the account synced
    // draw again when pins change anywhere on the page (stars) or a badge is won, but never under someone typing in a widget
    var t, soon = function () { clearTimeout(t); t = setTimeout(function () { var a = document.activeElement; if (a && sec.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; render(); }, 30); };
    document.addEventListener('gtn:change', soon);
    document.addEventListener('gtn:badges', soon);
    var r0 = Store.replace; Store.replace = function (o) { r0(o); render(); };
    var hash = function () { if (location.hash === '#mine' || location.hash === '#myspace') sec.scrollIntoView({ block: 'start' }); };
    window.addEventListener('hashchange', hash); hash();
  }
  window.GTNMySpace = { mount: mount, calc: calc, conv: conv, isoWeek: isoWeek };
})();
