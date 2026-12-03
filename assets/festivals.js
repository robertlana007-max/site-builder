// Festival and season looks. On a festival day (the visitor's own local date) the site and the app shell get festive
// colours, a greeting band, light decorations and, on the first visit that day, a short celebration. On other days a very
// quiet seasonal touch (northern or southern hemisphere, guessed from the time zone), and a warmer tint after sunset when
// the theme is "Auto". Styles are in festivals.css, which is only loaded when something applies.
// Settings: "Festival and season looks" (pref festive). Lite mode and reduced motion keep the colours and the greeting but
// drop the decorations and the animation. Preview for testing: ?festival=diwali (also winter, spring, autumn, night, off;
// several with commas, e.g. ?festival=christmas,night).
(function () {
  'use strict';
  var root = document.documentElement, W = window;
  if (root.hasAttribute('data-appmode') || W.GTNFest) return; // tools inside the app shell: the shell shows the festival
  var me = document.currentScript;
  var BASE = me && me.src ? me.src.replace(/festivals\.js[^\/]*$/, '') : (root.getAttribute('data-rel') || '') + 'assets/';
  var CSSV = (me && me.getAttribute('data-css')) || '';
  var SHELL = !!document.getElementById('app') && !!document.querySelector('.app .main');
  var mqCalm = W.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  var LANG = (navigator.language || 'en').toLowerCase();
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var md = function (d) { return pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var addDays = function (d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; };

  // ---------- dates ----------
  // Lunar and lunisolar dates for 2025-2035, month-day per year (index = year - 2025). Checked against published calendars:
  // Lunar New Year (China Standard Time new moon), Holi (Rangwali Holi, the day after Phalguna Purnima), Diwali (Lakshmi
  // Puja, Ashvina Amavasya), Vesak (the May full moon days in South and East Asia), Eid al-Fitr and Eid al-Adha
  // (Umm al-Qura calendar, as in ICU), Nowruz (1 Farvardin; the March equinox day is shown too).
  var T = {
    lny: '01-29 02-17 02-06 01-26 02-13 02-03 01-23 02-11 01-31 02-19 02-08',
    holi: '03-14 03-04 03-22 03-11 03-01 03-20 03-09 03-27 03-16 03-05 03-24',
    diwali: '10-20 11-08 10-29 10-17 11-05 10-26 11-14 11-02 10-22 11-10 10-30',
    vesak: '05-12 05-01,05-31 05-20 05-09 05-27,05-28 05-17 05-07 05-25 05-14 05-03 05-22',
    fitr: '03-30 03-20 03-09 02-26 02-14 02-04 01-24 01-14 01-03,12-23 12-12 12-01',
    adha: '06-06 05-27 05-16 05-05 04-24 04-13 04-02 03-22 03-12 03-01 02-19',
    nowruz: '03-21 03-21 03-21 03-20 03-20 03-21 03-21 03-20 03-20 03-21 03-21'
  };
  // days around the main day that also show the look: [first, last]
  var SPAN = { lny: [0, 1], holi: [-1, 0], diwali: [-1, 1], vesak: [0, 0], fitr: [-1, 1], adha: [-1, 1], nowruz: [0, 0] };
  var FIXED = { newyear: ['01-01'], iwd: ['03-08'], earth: ['04-22'], children: ['06-01'], halloween: ['10-31'], christmas: ['12-25', '12-24', '12-26'] };
  // outside the table years: the browser's own calendars where it has them
  function intlFind(y, cal, mo, day) {
    try {
      var f = new Intl.DateTimeFormat('en-u-ca-' + cal, { month: 'numeric', day: 'numeric', timeZone: 'UTC' }), out = [];
      for (var t = Date.UTC(y, 0, 1); t < Date.UTC(y + 1, 0, 1); t += 864e5) {
        var p = {}; f.formatToParts(new Date(t)).forEach(function (x) { p[x.type] = x.value; });
        if (p.month === mo && p.day === day) out.push(new Date(t).toISOString().slice(5, 10));
      }
      return out;
    } catch (e) { return []; }
  }
  var cache = {};
  function mainDays(id, y) {
    var k = id + y; if (cache[k]) return cache[k];
    var r = [];
    if (FIXED[id]) r = [FIXED[id][0]];
    else if (y >= 2025 && y <= 2035) r = T[id].split(' ')[y - 2025].split(',');
    else if (id === 'fitr') r = intlFind(y, 'islamic-umalqura', '10', '1');
    else if (id === 'adha') r = intlFind(y, 'islamic-umalqura', '12', '10');
    else if (id === 'lny') r = intlFind(y, 'chinese', '1', '1');
    else if (id === 'nowruz') r = ['03-21'];
    return (cache[k] = r);
  }
  var ORDER = ['fitr', 'adha', 'diwali', 'lny', 'holi', 'nowruz', 'vesak', 'christmas', 'newyear', 'iwd', 'earth', 'children', 'halloween'];
  // every festival on this local date, main days first
  function festivalsOn(d) {
    var out = [], key = md(d);
    ORDER.forEach(function (id) {
      if (FIXED[id]) { var i = FIXED[id].indexOf(key); if (i !== -1) out.push({ id: id, main: i === 0 }); return; }
      var s = SPAN[id], hit = null;
      [d.getFullYear() - 1, d.getFullYear(), d.getFullYear() + 1].forEach(function (y) {
        mainDays(id, y).forEach(function (m) {
          var base = new Date(y, +m.slice(0, 2) - 1, +m.slice(3, 5)), diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - base) / 864e5);
          if (diff >= s[0] && diff <= s[1] && (!hit || diff === 0)) hit = { id: id, main: diff === 0 };
        });
      });
      if (id === 'nowruz' && !hit && key === '03-20') hit = { id: id, main: false }; // the equinox day
      if (hit) out.push(hit);
    });
    return out.sort(function (a, b) { return (b.main - a.main) || (ORDER.indexOf(a.id) - ORDER.indexOf(b.id)); });
  }

  // ---------- where the visitor is, roughly (time zone, then language region) ----------
  var TZ = ''; try { TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var SOUTH_TZ = /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Noumea|Efate|Apia|Port_Moresby|Norfolk|Rarotonga|Tahiti)|^America\/(Argentina|Buenos_Aires|Cordoba|Mendoza|Santiago|Punta_Arenas|Sao_Paulo|Montevideo|Asuncion|La_Paz|Lima|Campo_Grande|Cuiaba|Porto_Velho|Recife|Bahia|Maceio|Fortaleza|Araguaina|Rio_Branco|Manaus|Belem)|^Africa\/(Johannesburg|Maputo|Harare|Lusaka|Windhoek|Gaborone|Maseru|Mbabane|Blantyre|Lubumbashi|Luanda|Dar_es_Salaam|Kigali|Bujumbura)|^Indian\/(Antananarivo|Mauritius|Reunion|Mayotte|Comoro)|^Asia\/(Jakarta|Makassar|Jayapura|Dili)|^Atlantic\/(Stanley|St_Helena)/;
  var SOUTH_RG = /-(au|nz|za|ar|cl|uy|py|br|pe|bo|ao|mz|zw|zm|na|bw|ls|sz|mw|mg|mu|fj)$/;
  var SOUTH = TZ ? SOUTH_TZ.test(TZ) : SOUTH_RG.test(LANG);
  // [latitude, longitude] of big time zones, for sunset; others: longitude from the standard UTC offset
  var GEO = { 'Europe/London': [51.5, -0.1], 'Europe/Paris': [48.9, 2.4], 'Europe/Madrid': [40.4, -3.7], 'Europe/Berlin': [52.5, 13.4], 'Europe/Rome': [41.9, 12.5], 'Europe/Moscow': [55.8, 37.6], 'Europe/Istanbul': [41, 29], 'Africa/Cairo': [30, 31.2], 'Africa/Lagos': [6.5, 3.4], 'Africa/Nairobi': [-1.3, 36.8], 'Africa/Johannesburg': [-26.2, 28], 'Asia/Dubai': [25.2, 55.3], 'Asia/Riyadh': [24.7, 46.7], 'Asia/Tehran': [35.7, 51.4], 'Asia/Karachi': [24.9, 67], 'Asia/Kolkata': [22.6, 79], 'Asia/Calcutta': [22.6, 79], 'Asia/Dhaka': [23.8, 90.4], 'Asia/Bangkok': [13.8, 100.5], 'Asia/Jakarta': [-6.2, 106.8], 'Asia/Singapore': [1.3, 103.8], 'Asia/Manila': [14.6, 121], 'Asia/Shanghai': [31.2, 117], 'Asia/Hong_Kong': [22.3, 114.2], 'Asia/Tokyo': [35.7, 139.7], 'Asia/Seoul': [37.6, 127], 'Australia/Sydney': [-33.9, 151.2], 'Australia/Perth': [-31.9, 115.9], 'Pacific/Auckland': [-36.8, 174.8], 'America/New_York': [40.7, -74], 'America/Chicago': [41.9, -87.6], 'America/Denver': [39.7, -105], 'America/Los_Angeles': [34.1, -118.2], 'America/Mexico_City': [19.4, -99.1], 'America/Bogota': [4.7, -74.1], 'America/Lima': [-12, -77], 'America/Santiago': [-33.4, -70.7], 'America/Sao_Paulo': [-23.6, -46.6], 'America/Argentina/Buenos_Aires': [-34.6, -58.4] };
  function geo(d) {
    if (GEO[TZ]) return GEO[TZ];
    var y = d.getFullYear(), std = Math.max(new Date(y, 0, 1).getTimezoneOffset(), new Date(y, 6, 1).getTimezoneOffset());
    return [SOUTH ? -30 : 38, -std / 4];
  }
  // NOAA approximation; true when the sun is down at this moment
  function isNight(now) {
    var g = geo(now), lat = g[0] * Math.PI / 180, start = new Date(now.getFullYear(), 0, 0), n = Math.floor((now - start) / 864e5);
    var y = 2 * Math.PI / 365 * (n - 1);
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(y) - 0.032077 * Math.sin(y) - 0.014615 * Math.cos(2 * y) - 0.040849 * Math.sin(2 * y));
    var dec = 0.006918 - 0.399912 * Math.cos(y) + 0.070257 * Math.sin(y) - 0.006758 * Math.cos(2 * y) + 0.000907 * Math.sin(2 * y) - 0.002697 * Math.cos(3 * y) + 0.00148 * Math.sin(3 * y);
    var c = Math.cos(90.833 * Math.PI / 180) / (Math.cos(lat) * Math.cos(dec)) - Math.tan(lat) * Math.tan(dec);
    if (c > 1) return true; if (c < -1) return false; // polar night, midnight sun
    var ha = Math.acos(c) * 180 / Math.PI, off = -now.getTimezoneOffset();
    var rise = 720 - 4 * (g[1] + ha) - eq + off, set = 720 - 4 * (g[1] - ha) - eq + off, m = now.getHours() * 60 + now.getMinutes();
    return m >= set || m < rise;
  }
  function season(d) {
    var m = d.getMonth() + 1;
    if (SOUTH) m = ((m + 5) % 12) + 1; // the same season, six months later
    return m === 12 || m === 1 ? 'winter' : m >= 3 && m <= 5 ? 'spring' : m >= 9 && m <= 11 ? 'autumn' : '';
  }

  // ---------- the festivals ----------
  var ANIMAL = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
  var L = function (lang, text, dir) { return { lang: lang, text: text, dir: dir || '' }; };
  var XMAS = { es: '¡Feliz Navidad!', pt: 'Feliz Natal!', fr: 'Joyeux Noël !', de: 'Frohe Weihnachten!', it: 'Buon Natale!', nl: 'Vrolijk kerstfeest!', pl: 'Wesołych Świąt!', tl: 'Maligayang Pasko!', fil: 'Maligayang Pasko!', sw: 'Krismasi Njema!' };
  var NY = { es: '¡Feliz Año Nuevo!', pt: 'Feliz Ano Novo!', fr: 'Bonne année !', de: 'Frohes neues Jahr!', it: 'Buon anno!', nl: 'Gelukkig nieuwjaar!', ru: 'С Новым годом!', ja: 'あけましておめでとうございます', tr: 'Mutlu yıllar!', pl: 'Szczęśliwego Nowego Roku!', id: 'Selamat Tahun Baru!', sw: 'Heri ya Mwaka Mpya!' };
  var ll = LANG.split('-')[0];
  var F = {
    newyear: { g: 'Happy New Year!', s: function (y) { return 'Wishing you a bright ' + y + '.'; }, loc: NY[ll] ? L(ll, NY[ll]) : null, fx: 'fireworks' },
    lny: { g: 'Happy Lunar New Year!', s: function (y) { return 'Good luck and joy in the Year of the ' + ANIMAL[((y - 2020) % 12 + 12) % 12] + '.'; },
      loc: ll === 'ko' ? L('ko', '새해 복 많이 받으세요') : ll === 'vi' ? L('vi', 'Chúc mừng năm mới') : /^zh-(tw|hk|mo|hant)/.test(LANG) ? L('zh-Hant', '新年快樂') : L('zh-Hans', '新年快乐'), fx: 'fireworks' },
    nowruz: { g: 'Happy Nowruz!', s: 'A fresh start with the new spring.', loc: L('fa', 'نوروز مبارک', 'rtl'), fx: 'petals' },
    holi: { g: 'Happy Holi!', s: 'Have a bright and colourful day.', loc: L('hi', 'होली की शुभकामनाएँ'), fx: 'powder' },
    fitr: { g: 'Eid Mubarak!', s: 'Warm wishes for Eid al-Fitr.', loc: L('ar', 'عيد مبارك', 'rtl'), fx: 'stars' },
    adha: { g: 'Eid Mubarak!', s: 'Warm wishes for Eid al-Adha.', loc: L('ar', 'عيد أضحى مبارك', 'rtl'), fx: 'stars' },
    vesak: { g: 'Happy Vesak!', s: 'Peace and kindness to you.', loc: L('si', 'සුබ වෙසක්'), fx: 'lanterns' },
    diwali: { g: 'Happy Diwali!', s: 'May your days be full of light.', loc: L('hi', 'शुभ दीपावली'), fx: 'fireworks' },
    christmas: { g: 'Merry Christmas!', s: 'Warm wishes for the holidays.', loc: XMAS[ll] ? L(ll, XMAS[ll]) : null, fx: 'snow' },
    halloween: { g: 'Happy Halloween!', s: 'Lots of treats and no tricks.', fx: 'bats' },
    iwd: { g: 'Happy International Women’s Day!', s: 'Celebrating women everywhere.', fx: 'petals' },
    earth: { g: 'Happy Earth Day!', s: 'Here’s to our one shared home.', fx: 'leaves' },
    children: { g: 'Happy Children’s Day!', s: 'Big smiles to every child.', fx: 'balloons' }
  };
  var ALIAS = { eid: 'fitr', 'eid-al-fitr': 'fitr', 'eid-ul-fitr': 'fitr', 'eid-al-adha': 'adha', 'eid-ul-adha': 'adha', 'new-year': 'newyear', 'lunar-new-year': 'lny', 'chinese-new-year': 'lny', 'womens-day': 'iwd', 'earth-day': 'earth', 'childrens-day': 'children', 'deepavali': 'diwali', xmas: 'christmas' };
  var ICON = { // small band icons, 24 x 24, stroke = currentColor
    spark: '<path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19"/>',
    lantern: '<path d="M12 2v3M9 5h6M8 7c-2 1.5-2 8.5 0 10h8c2-1.5 2-8.5 0-10zM9 19h6M12 19v3"/>',
    diya: '<path d="M12 3c1.8 2.2 1.8 4 0 5.5-1.8-1.5-1.8-3.3 0-5.5zM3 12h18c-1 4-4.5 6-9 6s-8-2-9-6z"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10.5zM18 3l.6 1.6 1.6.6-1.6.6L18 7.4l-.6-1.6-1.6-.6 1.6-.6z"/>',
    flower: '<circle cx="12" cy="10" r="2.2"/><path d="M12 7.8c-1-3 2-3 1-0M12 22v-9.8M9.8 10c-3-1-3 2 0 1M14.2 10c3-1 3 2 0 1M12 12.2c-1 3 2 3 1 0M8 18c2 0 4 1 4 3M16 16c-2 0-4 1-4 3"/>',
    tree: '<path d="M12 2l4 5h-2.5l4 5H15l4 5H5l4-5H6.5l4-5H8zM12 17v5"/>',
    pumpkin: '<path d="M12 7.5c-1.6-1-4.6-1.2-6.6.6S3 12 3 13.8 4.6 20 8 20c1.6 0 2.6-.5 4-.5s2.4.5 4 .5c3.4 0 5-3.4 5-6.2s-.4-4-2.4-5.7-5-1.6-6.6-.6zM12 7.5c0-2 1-3.5 3-4.3M12 8c-1.6 3-1.6 8.5 0 11.5M12 8c1.6 3 1.6 8.5 0 11.5"/>',
    leaf: '<path d="M5 19c0-9 5-14 15-15-1 10-6 15-15 15zM5 19l8-8"/>',
    balloon: '<path d="M12 3c3.3 0 6 2.6 6 6.2 0 4-3.3 6.8-6 6.8s-6-2.8-6-6.8C6 5.6 8.7 3 12 3zM12 16l-1 2h2zM12 18c0 2-2 2-2 4"/>',
    drop: '<path d="M12 3c3 4 6 7 6 10.5a6 6 0 0 1-12 0C6 10 9 7 12 3z"/><path d="M9.5 14a2.5 2.5 0 0 0 2.5 2.5"/>',
    snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"/>'
  };
  var ICONOF = { newyear: 'spark', lny: 'lantern', nowruz: 'flower', holi: 'drop', fitr: 'moon', adha: 'moon', vesak: 'lantern', diwali: 'diya', christmas: 'tree', halloween: 'pumpkin', iwd: 'flower', earth: 'leaf', children: 'balloon' };
  var COLORS = { // for the celebration
    newyear: ['#ffd166', '#f4a261', '#c77dff', '#4cc9f0', '#ffffff'], lny: ['#ff3b3b', '#ffcc33', '#ff7a00', '#ffe9a8'], diwali: ['#ffb703', '#fb8500', '#ffd166', '#ff5d8f', '#ffe9a8'],
    holi: ['#ff006e', '#8338ec', '#3a86ff', '#ffbe0b', '#06d6a0', '#fb5607'], nowruz: ['#ff8fab', '#ffc2d1', '#b5e48c', '#fff1a8'], iwd: ['#c77dff', '#e0aaff', '#9d4edd', '#ffb3c6'],
    fitr: ['#ffe9a8', '#ffd166', '#ffffff', '#a8e6cf'], adha: ['#ffe9a8', '#ffd166', '#ffffff', '#a8e6cf'], vesak: ['#ffd166', '#ffb703', '#fff3c4', '#ff9f1c'],
    christmas: ['#ffffff', '#e8f4ff', '#dbeafe'], halloween: ['#2b1b3d', '#3d2357', '#ff7b00'], earth: ['#2d9d5a', '#57cc99', '#80b918', '#38a3a5'], children: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93']
  };

  // ---------- state ----------
  var force = null;
  (function () {
    var m = /[?&]festival=([a-z0-9,-]+)/i.exec(location.search); if (!m) return;
    force = {}; m[1].toLowerCase().split(',').forEach(function (v) {
      v = ALIAS[v] || v;
      if (F[v]) force.fest = v; else if (/^(winter|spring|autumn|fall)$/.test(v)) force.season = v === 'fall' ? 'autumn' : v; else if (v === 'night') force.night = true; else if (v === 'day') force.night = false; else if (v === 'off' || v === 'none') force.off = true;
    });
  })();
  function prefs() { try { return (W.Prefs && Prefs.get()) || {}; } catch (e) { return {}; } }
  function calm() { return root.hasAttribute('data-calm') || root.hasAttribute('data-lite') || !!(mqCalm && mqCalm.matches); }
  function compute() {
    var p = prefs(), now = new Date(), on = p.festive !== false, s = { day: ymd(now), year: now.getFullYear() };
    if (force && force.off) return s;
    if (force && (force.fest || force.season)) { s.fest = force.fest; s.season = force.fest ? '' : force.season; if (force.fest) s.extra = []; }
    else if (on) {
      var list = festivalsOn(now);
      if (list.length) { s.fest = list[0].id; s.extra = list.slice(1).filter(function (x) { return F[x.id].g !== F[s.fest].g; }).map(function (x) { return x.id; }); }
      else s.season = season(now);
    }
    var night = force && 'night' in force ? force.night : (on && p.theme === 'auto' && isNight(now));
    if (night && (on || force)) s.night = true;
    return s;
  }

  // ---------- drawing ----------
  var cssState = 0; // 0 not asked, 1 loading, 2 ready
  function withCss(cb) {
    if (cssState === 2) return cb();
    var l = document.getElementById('festCss');
    if (!l) { l = document.createElement('link'); l.id = 'festCss'; l.rel = 'stylesheet'; l.href = BASE + 'festivals.css' + (CSSV ? '?v=' + CSSV : ''); document.head.appendChild(l); cssState = 1; }
    l.addEventListener('load', function () { cssState = 2; cb(); });
    l.addEventListener('error', function () {});
  }
  var sig = '', cur = {};
  function svg(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICON[name] + '</svg>'; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function band(s) {
    var old = document.getElementById('festBand'); if (old) old.remove();
    if (!s.fest || (!force && store('gtnFestHide') === s.day + ':' + s.fest)) return;
    var f = F[s.fest], sub = typeof f.s === 'function' ? f.s(s.year) : f.s;
    var b = document.createElement('div');
    b.id = 'festBand'; b.className = 'fest-band'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Greeting');
    b.innerHTML = '<div class="fb-in"><span class="fb-ic">' + svg(ICONOF[s.fest]) + '</span><p><b>' + esc(f.g) + '</b> <span class="fb-s">' + esc(sub) + '</span>' +
      (f.loc ? ' <span class="fb-loc notranslate" translate="no" lang="' + f.loc.lang + '"' + (f.loc.dir ? ' dir="rtl"' : '') + '>' + esc(f.loc.text) + '</span>' : '') +
      (s.extra && s.extra.length ? ' <span class="fb-also">Also ' + s.extra.map(function (x) { return esc(F[x].g.replace(/!$/, '')); }).join(', ') + '!</span>' : '') +
      '</p><button type="button" class="fb-x" aria-label="Hide the greeting for today">×</button></div><span class="fb-deco" aria-hidden="true"></span>';
    b.querySelector('.fb-x').addEventListener('click', function () { store('gtnFestHide', s.day + ':' + s.fest); b.remove(); });
    if (SHELL) { var m = document.querySelector('.app .main'); m.insertBefore(b, m.firstChild); }
    else document.body.insertBefore(b, document.body.firstChild);
  }
  function vars(s) {
    var st = document.getElementById('festVars');
    if (!st) { st = document.createElement('style'); st.id = 'festVars'; document.head.appendChild(st); }
    st.textContent = s.fest ? ':root{--fest-greet:"' + F[s.fest].g.replace(/["\\]/g, '') + '"}' : '';
  }
  function attr(n, v) { if (v) root.setAttribute(n, v === true ? '' : v); else root.removeAttribute(n); }
  function apply() {
    var s = compute(), deco = !calm();
    var k = [s.fest, s.season, s.night, deco, s.day, (s.extra || []).join()].join('|');
    if (k === sig) return; sig = k;
    var any = s.fest || s.season || s.night;
    var draw = function () {
      attr('data-fest', s.fest || ''); attr('data-fest-season', s.season || ''); attr('data-fest-night', !!s.night); attr('data-fest-deco', deco && (s.fest || s.season) ? true : '');
      vars(s);
      if (s.fest !== cur.fest || s.day !== cur.day || !document.getElementById('festBand') !== !s.fest) band(s);
      cur = s;
      if (s.fest && deco) celebrate(s);
    };
    if (any) withCss(draw); else if (cur.fest || cur.season || cur.night) draw();
  }

  // ---------- the celebration on the first visit of the day (a canvas on top, never catches clicks) ----------
  var played = false;
  function celebrate(s) {
    if (played || document.hidden) return;
    var key = s.day + ':' + s.fest;
    if (!force && store('gtnFestFx') === key) return;
    played = true; store('gtnFestFx', key);
    setTimeout(function () { if (!calm()) fx(F[s.fest].fx, COLORS[s.fest] || COLORS.children); }, 450);
  }
  function fx(kind, cols) {
    var c = document.createElement('canvas'), x = c.getContext && c.getContext('2d'); if (!x) return;
    c.className = 'fest-fx'; c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    var dpr = Math.min(2, W.devicePixelRatio || 1), w, h;
    var size = function () { w = innerWidth; h = innerHeight; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener('resize', size);
    var R = Math.random, P = [], t0 = performance.now(), DUR = 4200, last = t0, nextSpawn = 0;
    var col = function () { return cols[(R() * cols.length) | 0]; };
    var small = w < 600, N = small ? .6 : 1;
    function burst(px, py) { var cc = col(), n = (34 * N) | 0; for (var i = 0; i < n; i++) { var a = i / n * 6.283, v = 1.6 + R() * 1.8; P.push({ k: 'p', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: R() < .2 ? '#fff' : cc, r: 2 + R() * 1.4 }); } }
    function spawn(t) {
      if (kind === 'fireworks' && t > nextSpawn && t < DUR - 1300) { nextSpawn = t + 260 + R() * 320; P.push({ k: 'rocket', x: w * (.12 + R() * .76), y: h, vy: -(h * .012 + 5 + R() * 3), ty: h * (.12 + R() * .3), c: col() }); }
      if (kind === 'powder' && t > nextSpawn && t < DUR - 1200) { nextSpawn = t + 220; var px = w * R(), py = h * (.1 + R() * .7), cc = col(); for (var i = 0; i < 14 * N; i++) { var a = R() * 6.283, v = R() * 2.4; P.push({ k: 'cloud', x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: cc, r: 8 + R() * 22 }); } }
    }
    var init = { snow: 90, petals: 46, leaves: 40, lanterns: 16, balloons: 16, stars: 46, bats: 9 }[kind] || 0;
    for (var i = 0; i < init * N; i++) {
      var p = { k: kind, x: R() * w, life: 1, c: col(), s: .6 + R() * .8, ph: R() * 6.283, d: R() * 1.2 };
      if (kind === 'lanterns' || kind === 'balloons') { p.y = h + 40 + R() * h * .6; p.vy = -(1.1 + R() * 1.3); }
      else if (kind === 'stars') { p.y = R() * h * .7; }
      else if (kind === 'bats') { p.x = -40 - R() * w * .5; p.y = h * (.08 + R() * .45); p.vx = 2.6 + R() * 2; }
      else { p.y = -20 - R() * h * .9; p.vy = 1 + R() * 1.6; p.vx = (R() - .5) * .8; p.rot = R() * 6.283; }
      P.push(p);
    }
    function frame(now) {
      var t = now - t0, dt = Math.min(2.5, (now - last) / 16.7); last = now;
      if (t > DUR + 700 || document.hidden || calm()) { c.remove(); removeEventListener('resize', size); return; }
      x.clearRect(0, 0, w, h);
      x.globalAlpha = t > DUR ? Math.max(0, 1 - (t - DUR) / 700) : Math.min(1, t / 300);
      var ga = x.globalAlpha;
      spawn(t);
      for (var i = P.length - 1; i >= 0; i--) {
        var p = P[i];
        if (p.k === 'rocket') { p.y += p.vy * dt; x.fillStyle = p.c; x.fillRect(p.x - 1, p.y, 2, 9); if (p.y <= p.ty) { burst(p.x, p.y); P.splice(i, 1); } continue; }
        if (p.k === 'p') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .04 * dt; p.vx *= .985; p.life -= .014 * dt; if (p.life <= 0) { P.splice(i, 1); continue; } x.globalAlpha = ga * p.life; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill(); x.globalAlpha = ga; continue; }
        if (p.k === 'cloud') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96; p.r += .25 * dt; p.life -= .011 * dt; if (p.life <= 0) { P.splice(i, 1); continue; } x.globalAlpha = ga * p.life * .35; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill(); x.globalAlpha = ga; continue; }
        p.ph += .05 * dt;
        if (p.k === 'snow') { p.y += p.vy * dt * .9; p.x += Math.sin(p.ph) * .5 * dt; x.fillStyle = 'rgba(255,255,255,.95)'; x.strokeStyle = 'rgba(120,150,190,.45)'; x.lineWidth = .8; x.beginPath(); x.arc(p.x, p.y, 2.2 * p.s + 1, 0, 6.283); x.fill(); x.stroke(); }
        else if (p.k === 'petals' || p.k === 'leaves') { p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.ph) * .8) * dt; p.rot += .03 * dt; x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.c; x.beginPath(); if (p.k === 'leaves') { x.moveTo(0, -8 * p.s); x.quadraticCurveTo(6 * p.s, 0, 0, 8 * p.s); x.quadraticCurveTo(-6 * p.s, 0, 0, -8 * p.s); } else x.ellipse(0, 0, 6 * p.s, 3.6 * p.s, 0, 0, 6.283); x.fill(); x.restore(); }
        else if (p.k === 'lanterns') { p.y += p.vy * dt; p.x += Math.sin(p.ph) * .3 * dt; var r = 11 * p.s; var gr = x.createRadialGradient(p.x, p.y, 1, p.x, p.y, r * 2.4); gr.addColorStop(0, 'rgba(255,200,90,.55)'); gr.addColorStop(1, 'rgba(255,200,90,0)'); x.fillStyle = gr; x.beginPath(); x.arc(p.x, p.y, r * 2.4, 0, 6.283); x.fill(); x.fillStyle = p.c; x.beginPath(); x.ellipse(p.x, p.y, r * .8, r, 0, 0, 6.283); x.fill(); x.fillStyle = '#9a3412'; x.fillRect(p.x - r * .45, p.y - r - 2, r * .9, 3); x.fillRect(p.x - r * .45, p.y + r - 1, r * .9, 3); }
        else if (p.k === 'balloons') { p.y += p.vy * dt; p.x += Math.sin(p.ph) * .4 * dt; var b = 14 * p.s; x.strokeStyle = 'rgba(100,100,120,.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(p.x, p.y + b * 1.2); x.quadraticCurveTo(p.x + 5, p.y + b * 2, p.x, p.y + b * 2.8); x.stroke(); x.fillStyle = p.c; x.beginPath(); x.ellipse(p.x, p.y, b, b * 1.2, 0, 0, 6.283); x.fill(); x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.ellipse(p.x - b * .35, p.y - b * .45, b * .22, b * .32, -.5, 0, 6.283); x.fill(); }
        else if (p.k === 'stars') { var a = .3 + .7 * Math.abs(Math.sin(p.ph + p.d)), sz = 5 * p.s + 2; x.globalAlpha = ga * a; x.fillStyle = p.c; x.beginPath(); x.moveTo(p.x, p.y - sz); x.quadraticCurveTo(p.x, p.y, p.x + sz, p.y); x.quadraticCurveTo(p.x, p.y, p.x, p.y + sz); x.quadraticCurveTo(p.x, p.y, p.x - sz, p.y); x.quadraticCurveTo(p.x, p.y, p.x, p.y - sz); x.fill(); x.globalAlpha = ga; }
        else if (p.k === 'bats') { p.x += p.vx * dt; p.y += Math.sin(p.ph * 1.3) * .6 * dt; var f = Math.sin(p.ph * 5) * 6 * p.s, bw = 14 * p.s; x.fillStyle = '#2b1b3d'; x.beginPath(); x.moveTo(p.x, p.y); x.quadraticCurveTo(p.x - bw * .5, p.y - 4 - f, p.x - bw, p.y - f); x.quadraticCurveTo(p.x - bw * .55, p.y + 1, p.x, p.y + 3); x.quadraticCurveTo(p.x + bw * .55, p.y + 1, p.x + bw, p.y - f); x.quadraticCurveTo(p.x + bw * .5, p.y - 4 - f, p.x, p.y); x.fill(); }
      }
      if (kind === 'stars') { // a crescent moon, top corner
        var mx = w - (small ? 50 : 110), my = small ? 120 : 130, mr = small ? 22 : 34;
        x.globalAlpha = ga * Math.min(1, t / 900); x.fillStyle = '#ffe9a8'; x.beginPath(); x.arc(mx, my, mr, 0, 6.283); x.arc(mx + mr * .42, my - mr * .22, mr * .86, 0, 6.283, true); x.fill('evenodd'); x.globalAlpha = ga;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ---------- keep in step with Settings, the clock and other tabs ----------
  W.GTNFest = { festivalsOn: function (d) { return festivalsOn(d || new Date()).map(function (x) { return x.id; }); }, season: function (d) { return season(d || new Date()); }, south: SOUTH, refresh: function () { sig = ''; apply(); }, play: function (id) { if (F[id]) fx(F[id].fx, COLORS[id]); } };
  var go = function () { apply(); };
  if (W.MutationObserver) new MutationObserver(go).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-lite', 'data-calm', 'data-nofest', 'style'] });
  if (mqCalm && mqCalm.addEventListener) mqCalm.addEventListener('change', go);
  addEventListener('storage', function (e) { if (e.key === 'gtn1') go(); });
  setInterval(go, 300000); // sunset, midnight
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})();
