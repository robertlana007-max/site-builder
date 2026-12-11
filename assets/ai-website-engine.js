/* GetToolNest AI Website Generator engine (built-in, offline).
   AISite.parse(prompt)            -> spec (what the visitor asked for)
   AISite.render(spec)             -> one self-contained HTML file
   AISite.edit(spec, instruction)  -> { spec, ok, msg }  (a new spec; the old one is left untouched)
   AISite.editHtml(html, instr)    -> { html, ok, msg }  (small edits on HTML made by the AI engine)
   AISite.checkSafety(text)        -> null or a polite refusal message
   AISite.analyseReference(doc)    -> style/structure of a reference page (DOMParser document)
   Everything is inline in the output: no scripts, fonts or images from other sites. */
(function (G) {
  'use strict';

  // ---------- small helpers ----------
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function pick(r, a) { return a[Math.floor(r() * a.length) % a.length]; }
  function shuffle(r, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function cap(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function titleCase(s) { return String(s || '').replace(/(^|[\s\-/&(])([\p{Ll}])/gu, function (m, a, b) { return a + b.toUpperCase(); }); }
  function trimPunct(s) { return String(s || '').replace(/^[\s"'“”‘’«»:,.\-–—]+|[\s"'“”‘’«»:,.\-–—!?]+$/g, ''); }
  function slug(s) { return String(s || 'website').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'website'; }
  function uniq(a) { var o = []; a.forEach(function (x) { if (o.indexOf(x) < 0) o.push(x); }); return o; }

  // ---------- colours ----------
  function hex2rgb(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgb2hex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function mix(a, b, t) { var x = hex2rgb(a), y = hex2rgb(b); return rgb2hex([0, 1, 2].map(function (i) { return x[i] + (y[i] - x[i]) * t; })); }
  function lum(h) { var c = hex2rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function sat(h) { var c = hex2rgb(h), mx = Math.max.apply(0, c), mn = Math.min.apply(0, c); return mx === 0 ? 0 : (mx - mn) / mx; }
  function hue(h) { var c = hex2rgb(h).map(function (v) { return v / 255; }), r = c[0], g = c[1], b = c[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, x = 0; if (!d) return 0; if (mx === r) x = ((g - b) / d) % 6; else if (mx === g) x = (b - r) / d + 2; else x = (r - g) / d + 4; return (x * 60 + 360) % 360; }
  // Darken or lighten a colour until it reads well on a background.
  function readable(c, bg, need) { need = need || 4.5; var dark = lum(bg) > 0.4, x = c; for (var i = 0; i < 20 && contrast(x, bg) < need; i++) x = mix(x, dark ? '#000000' : '#ffffff', 0.12); return x; }
  function onColor(c) { return contrast(c, '#ffffff') >= 3.2 ? '#ffffff' : '#111111'; }

  var COLORS = {
    red: '#dc2626', crimson: '#be123c', scarlet: '#e11d2e', maroon: '#7f1d1d', burgundy: '#7c2d3b', wine: '#7c2d3b', rose: '#e11d48', pink: '#db2777', 'hot pink': '#ec4899', blush: '#f4a6b8', coral: '#f26b5b', peach: '#f59e7b', salmon: '#fa8072',
    orange: '#ea580c', amber: '#d97706', gold: '#c9a227', golden: '#c9a227', yellow: '#eab308', mustard: '#ca8a04', lemon: '#facc15', cream: '#f3e9d2', beige: '#d6c3a3', sand: '#d4b483', tan: '#c19a6b', brown: '#7c4a21', chocolate: '#5b3418', coffee: '#6f4e37', caramel: '#b7712f',
    green: '#16a34a', 'dark green': '#14532d', emerald: '#059669', mint: '#34d399', lime: '#65a30d', olive: '#6b7a2a', forest: '#166534', sage: '#87a96b', teal: '#0d9488', turquoise: '#14b8a6', cyan: '#0891b2', aqua: '#06b6d4',
    blue: '#2563eb', 'light blue': '#60a5fa', 'sky blue': '#38bdf8', 'dark blue': '#1e3a8a', navy: '#1e2a5a', 'navy blue': '#1e2a5a', royal: '#1d4ed8', 'royal blue': '#1d4ed8', indigo: '#4f46e5', cobalt: '#0047ab', denim: '#1560bd',
    purple: '#7c3aed', violet: '#8b5cf6', lavender: '#a78bfa', lilac: '#c084fc', plum: '#7e3a6b', magenta: '#c026d3',
    black: '#111111', charcoal: '#2b2f36', grey: '#6b7280', gray: '#6b7280', silver: '#a8adb5', white: '#ffffff', 'off white': '#f8f6f1', ivory: '#fbf7ee',
    // other languages
    rojo: '#dc2626', azul: '#2563eb', verde: '#16a34a', amarillo: '#eab308', naranja: '#ea580c', morado: '#7c3aed', rosa: '#db2777', negro: '#111111', blanco: '#ffffff', dorado: '#c9a227', marrón: '#7c4a21', gris: '#6b7280', turquesa: '#14b8a6',
    rouge: '#dc2626', bleu: '#2563eb', vert: '#16a34a', jaune: '#eab308', violet2: '#7c3aed', noir: '#111111', blanc: '#ffffff', doré: '#c9a227', marron: '#7c4a21',
    laal: '#dc2626', lal: '#dc2626', neela: '#2563eb', nila: '#2563eb', hara: '#16a34a', peela: '#eab308', pila: '#eab308', kala: '#111111', safed: '#ffffff', gulabi: '#db2777', jamni: '#7c3aed', sunehra: '#c9a227', narangi: '#ea580c', aasmani: '#38bdf8', asmani: '#38bdf8',
    'أحمر': '#dc2626', 'أزرق': '#2563eb', 'أخضر': '#16a34a', 'أسود': '#111111', 'ذهبي': '#c9a227', 'وردي': '#db2777', 'بنفسجي': '#7c3aed',
    'लाल': '#dc2626', 'नीला': '#2563eb', 'हरा': '#16a34a', 'काला': '#111111', 'सुनहरा': '#c9a227', 'गुलाबी': '#db2777', 'पीला': '#eab308',
    'سرخ': '#dc2626', 'لال': '#dc2626', 'نیلا': '#2563eb', 'سبز': '#16a34a', 'ہرا': '#16a34a', 'کالا': '#111111', 'سنہری': '#c9a227', 'گلابی': '#db2777'
  };
  var COLOR_NAMES = Object.keys(COLORS).filter(function (k) { return k !== 'violet2'; }).sort(function (a, b) { return b.length - a.length; });
  function findColors(text) {
    var out = [], t = ' ' + String(text).toLowerCase() + ' ', taken = [];
    var re = /#([0-9a-f]{6}|[0-9a-f]{3})\b/gi, m;
    while ((m = re.exec(t))) out.push({ at: m.index, c: '#' + m[1].toLowerCase(), name: m[0] });
    COLOR_NAMES.forEach(function (n) {
      var rx = new RegExp('(^|[^\\p{L}])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^\\p{L}])', 'gu'), mm;
      while ((mm = rx.exec(t))) {
        var at = mm.index + mm[1].length;
        if (taken.some(function (r) { return at >= r[0] && at < r[1]; })) continue;
        taken.push([at, at + n.length]); out.push({ at: at, c: COLORS[n], name: n });
      }
    });
    return out.sort(function (a, b) { return a.at - b.at; });
  }

  // ---------- icons (24x24 stroke) ----------
  var IC = {
    dish: '<path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 8V6M10 6h4"/>',
    cup: '<path d="M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a2 2 0 0 1 0 4h-2M7 2v3M11 2v3M3 21h16"/>',
    cake: '<path d="M4 21h16v-8H4zM4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 4 0M8 13V9M12 13V9M16 13V9M8 6v.5M12 6v.5M16 6v.5"/>',
    scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>',
    dumbbell: '<path d="M6 5v14M18 5v14M3 8v8M21 8v8M6 12h12"/>',
    tooth: '<path d="M7 3c-3 0-4 3-3 6 1 3 1 6 2 9 .5 2 2.5 2 3 0l1-4c.3-1 1.7-1 2 0l1 4c.5 2 2.5 2 3 0 1-3 1-6 2-9 1-3 0-6-3-6-2 0-3 1-5 1S9 3 7 3z"/>',
    heart: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"/>',
    medic: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    house: '<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
    scale: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>',
    chart: '<path d="M3 3v18h18M7 15l4-4 3 3 5-6"/>',
    code: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6M14 4l-4 16"/>',
    mobile: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 2-1 3-1h1a3 3 0 0 0 3-3c0-5-4-9-9-9z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    pen: '<path d="M4 20h4L20 8l-4-4L4 16zM14 6l4 4"/>',
    rings: '<circle cx="9" cy="14" r="6"/><circle cx="15" cy="14" r="6"/><path d="M10 4l2 2 2-2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3"/><path d="M20 4v14h-7"/>',
    play: '<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M10 8l5 3-5 3zM8 21h8"/>',
    bag: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
    box: '<path d="M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10"/>',
    bed: '<path d="M3 18V6M3 14h18v4M21 14v-3a3 3 0 0 0-3-3h-7v6M7 11h.01"/>',
    mountain: '<path d="M3 20l6-10 4 6 3-4 5 8z"/><circle cx="17" cy="6" r="2"/>',
    helmet: '<path d="M3 17h18M5 17v-3a7 7 0 0 1 14 0v3M10 7V5h4v2M12 7v5"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    bolt: '<path d="M13 2L3 14h9l-1 8 10-12h-9z"/>',
    drop: '<path d="M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12z"/>',
    sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 3v4M17 5h4"/>',
    car: '<path d="M3 13l2-6h14l2 6v5h-3M3 13v5h3M3 13h18M6 18a2 2 0 1 0 4 0M14 18a2 2 0 1 0 4 0M10 18h4"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8"/>',
    game: '<path d="M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.5H9A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4zM7 11v3M5.5 12.5h3M15 12h.01M17.5 13.5h.01"/>',
    paw: '<circle cx="7" cy="9" r="2"/><circle cx="17" cy="9" r="2"/><circle cx="10" cy="5" r="2"/><circle cx="14" cy="5" r="2"/><path d="M12 12c-3 0-6 4-6 6.5S8 21 12 19.5c4 1.5 6 1 6-1.5S15 12 12 12z"/>',
    flower: '<circle cx="12" cy="8" r="2.5"/><path d="M12 5.5a2.5 2.5 0 1 1 2.5 2.5 2.5 2.5 0 1 1-2.5 2.5 2.5 2.5 0 1 1-2.5-2.5A2.5 2.5 0 1 1 12 5.5zM12 10.5V22M12 18c-2-2-5-2-6-1M12 16c2-2 5-2 6-1"/>',
    shirt: '<path d="M8 3L3 6l2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0z"/>',
    gem: '<path d="M6 3h12l4 6-10 12L2 9zM2 9h20M10 3l-2 6 4 12 4-12-2-6"/>',
    rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M9 15l-3-3c1-4 5-9 13-9 0 8-5 12-9 13zM15 9h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
    star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a7 7 0 0 1 4 6.5"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 13h18"/>',
    leaf: '<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19l8-8"/>',
    check: '<path d="M5 12l5 5L20 7"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    tag: '<path d="M3 12V3h9l9 9-9 9zM7.5 7.5h.01"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    pin: '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    quote: '<path d="M7 7h4v4c0 3-1.5 5-4 6M15 7h4v4c0 3-1.5 5-4 6"/>'
  };
  function icon(n, cls) { return '<svg class="' + (cls || 'ic') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || IC.star) + '</svg>'; }
  var WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" width="28" height="28"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5 5 0 0 0 1 2.7 11.5 11.5 0 0 0 4.4 3.9c1.6.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.6-.3z"/></svg>';


  // ---------- site types ----------
  // f family, i icon, k keywords (many languages), n name ideas, h hero titles, s subtitle, a about, m [main section kind, title],
  // it items [name, description, price], u price unit, sec default sections, st styles, p palettes "primary,accent",
  // q FAQ, c main button, g gallery captions, x stats [number, label]
  var TYPES = {}, ORDER = [];
  function T(id, o) { o.id = id; o.k = o.k.split(',').map(function (s) { return s.trim(); }).filter(Boolean); o.sec = o.sec.split(' '); o.st = o.st.split(' '); o.p = o.p.map(function (s) { return s.split(','); }); o.g = (o.g || '').split('|').filter(Boolean); TYPES[id] = o; ORDER.push(id); }

  T('restaurant', { f: 'food', i: 'dish', k: 'restaurant,restaurants,dining,diner,bistro,eatery,grill,steakhouse,bbq,barbecue,sushi,pizzeria,pizza,burger,burgers,takeaway,take-away,food truck,dhaba,khana,khaane,biryani,karahi,kebab,kabab,shawarma,tandoor,curry house,restaurante,comida,cantina,taquería,trattoria,brasserie,مطعم,रेस्टोरेंट,ढाबा,ریسٹورنٹ,بریانی,کڑاہی,ریستوران,مطعم شعبي,बिरयानी,ہوٹل کھانا,food place,fine dining,ramen,noodle bar,seafood',
    n: ['Saffron House', 'The Olive Table', 'Ember & Oak', 'Spice Route Kitchen'], h: ['Food made with care, served with a smile', 'Fresh flavours from our kitchen to your table', 'Come hungry, leave happy'],
    s: '{name}{in} serves honest, generous food cooked fresh every day. Book a table, order a takeaway or just walk in.',
    a: 'We started {name} with one simple idea: cook the food we love to eat, with fresh ingredients and no shortcuts. Our chefs prepare sauces and breads in-house every morning, and our team treats every guest like family. Whether it is a quick lunch, a family dinner or a celebration, we make sure you leave happy.',
    m: ['menu', 'Our menu'], it: [['House special platter', 'Our signature mix of grilled favourites with salad, sauces and warm bread.', 18], ['Chargrilled chicken', 'Marinated overnight in herbs and spices, grilled over open flame.', 14], ['Slow-cooked lamb', 'Tender lamb cooked for six hours with garlic, tomato and rosemary.', 19], ['Garden salad', 'Crisp greens, cherry tomatoes, cucumber and a lemon herb dressing.', 8], ['Wood-fired flatbread', 'Hot from the oven, brushed with garlic butter.', 4], ['Chocolate lava cake', 'Warm, soft-centred and served with vanilla ice cream.', 7]],
    sec: 'hero about menu gallery testimonials hours faq contact', st: 'warm elegant bold', p: ['#b45309,#facc15', '#9f1239,#f59e0b', '#14532d,#d97706'],
    q: [['Do I need to book a table?', 'Walk-ins are always welcome, but we recommend booking for groups of six or more and for Friday and Saturday evenings.'], ['Do you have vegetarian options?', 'Yes. Several dishes are vegetarian, and our kitchen can adapt many others. Just ask your server.'], ['Do you offer takeaway and delivery?', 'Yes. Call us to order takeaway, or message us for delivery in nearby areas.']],
    c: 'Book a table', g: 'Signature dishes|The dining room|From the grill|Fresh ingredients|Desserts|Family dinners', x: [['10+', 'years of cooking'], ['40', 'dishes on the menu'], ['4.8', 'average guest rating']] });

  T('cafe', { f: 'food', i: 'cup', k: 'cafe,café,coffee,coffee shop,coffeehouse,espresso,tea house,tea room,chai,chai shop,dhaba chai,roastery,brunch,cafetería,cafeteria,salon de thé,مقهى,कैफे,کیفے,کافی,juice bar,smoothie,bubble tea',
    n: ['Bean & Bloom', 'The Daily Grind', 'Copper Kettle Café', 'Little Corner Coffee'], h: ['Good coffee, warm welcome', 'Your daily cup, made with care', 'Slow mornings start here'],
    s: '{name}{in} is a cosy neighbourhood café for great coffee, fresh bakes and simple, tasty brunch.',
    a: 'At {name} we roast in small batches, bake every morning and keep the music low so you can talk, read or work. Our baristas will happily help you find your new favourite drink, and our sofas are always ready for one more cup.',
    m: ['menu', 'Coffee & food'], it: [['Flat white', 'Double shot of our house espresso with silky steamed milk.', 3.8], ['Cappuccino', 'Rich espresso, steamed milk and a deep layer of foam.', 3.6], ['Masala chai', 'Black tea brewed with ginger, cardamom and cinnamon.', 3.2], ['Iced caramel latte', 'Cold milk, espresso and house-made caramel over ice.', 4.5], ['Avocado toast', 'Sourdough, smashed avocado, lime, chilli and seeds.', 8.5], ['Almond croissant', 'Buttery, flaky and filled with almond cream.', 3.9]],
    sec: 'hero about menu gallery testimonials hours contact', st: 'warm minimal playful', p: ['#6f4e37,#e9b872', '#0f766e,#fbbf24', '#7c2d12,#fdba74'],
    q: [['Do you have Wi-Fi?', 'Yes, free Wi-Fi for all guests. Ask at the counter for the password.'], ['Do you have plant-based milk?', 'Yes: oat, almond and soy at no extra cost.'], ['Can I book the café for a private event?', 'Yes, for groups of up to 30 people outside normal hours. Send us a message with your date.']],
    c: 'See the menu', g: 'Latte art|Morning pastries|Cosy corner|Fresh beans|Brunch plates|Our baristas', x: [['6am', 'doors open'], ['12', 'single-origin coffees'], ['100%', 'fresh-baked daily']] });

  T('bakery', { f: 'food', i: 'cake', k: 'bakery,bakeries,bakehouse,baker,bakers,patisserie,pâtisserie,pastry,pastries,cake shop,cakes,cake,cupcake,cupcakes,bread,mithai,sweets,sweet shop,halwai,donut,doughnut,panadería,pastelería,boulangerie,بیکری,बेकरी,مخبز,حلوائی,मिठाई',
    n: ['Golden Crust Bakery', 'Sweet Crumb', 'Morning Loaf', 'Sugar & Flour'], h: ['Baked fresh every morning', 'Bread, cakes and little joys, made by hand'],
    s: 'Handmade bread, pastries and celebration cakes from {name}{in}. Order ahead or drop in while it is still warm.',
    a: 'Every day at {name} starts before sunrise, when the first loaves go into the oven. We use real butter, good flour and recipes we have perfected over years, and we never use ready-made mixes. From a simple loaf to a three-tier wedding cake, everything is made by hand.',
    m: ['menu', 'Fresh from the oven'], it: [['Sourdough loaf', 'Slow-fermented for 24 hours, with a crisp crust and soft crumb.', 6], ['Butter croissant', 'Flaky, golden and made with real butter.', 2.8], ['Chocolate fudge cake', 'Three layers of rich chocolate sponge and fudge icing.', 28], ['Red velvet cupcake', 'Soft red velvet with cream-cheese frosting.', 3.2], ['Cinnamon roll', 'Soft dough swirled with cinnamon sugar and glazed.', 3.5], ['Custom celebration cake', 'Your flavours, colours and message, made to order.', 45]],
    sec: 'hero about menu gallery testimonials hours faq contact', st: 'warm playful elegant', p: ['#b45309,#f4c98b', '#9d4b6e,#f6c4d4', '#7c4a21,#e9b872'],
    q: [['Can I order a custom cake?', 'Yes. Order at least 48 hours ahead with your flavour, size and message, and we will confirm the price.'], ['Do you make eggless or gluten-free cakes?', 'Yes, we make eggless cakes every day and gluten-free cakes to order.'], ['Do you deliver?', 'We deliver cakes and large orders nearby for a small fee. Call or message us to arrange it.']],
    c: 'Order a cake', g: 'Morning bake|Celebration cakes|Croissants|Fresh loaves|Cupcakes|Our counter', x: [['30+', 'fresh bakes daily'], ['48h', 'custom cake notice'], ['5★', 'loved by locals']] });

  T('salon', { f: 'beauty', i: 'sparkle', k: 'salon,beauty salon,hair salon,beauty parlour,beauty parlor,parlour,parlor,hairdresser,hair stylist,stylist,nail,nails,nail salon,makeup,make-up,makeup artist,bridal makeup,spa,massage,facial,lashes,brows,waxing,mehndi,henna,peluquería,salón de belleza,salon de coiffure,institut de beauté,صالون,ब्यूटी पार्लर,سیلون,بیوٹی پارلر',
    n: ['Glow Studio', 'Velvet Beauty Lounge', 'The Style Room', 'Bloom Hair & Beauty'], h: ['Look good, feel even better', 'Beauty that feels like you'],
    s: 'Hair, nails, skin and bridal styling at {name}{in}. Relax with our friendly experts and leave glowing.',
    a: '{name} is a calm, welcoming space where our trained stylists listen first and then create a look that suits you. We use quality products, keep every tool clean and sterilised, and take the time to make each visit a little treat.',
    m: ['services', 'Services & prices'], it: [['Haircut & blow-dry', 'Consultation, wash, precision cut and a smooth finish.', 35], ['Colour & highlights', 'Full colour, balayage or highlights with a gloss.', 85], ['Facial treatment', 'Deep cleanse, gentle exfoliation, mask and massage.', 45], ['Manicure & pedicure', 'Shape, cuticle care, polish and a relaxing hand and foot massage.', 40], ['Bridal makeup', 'Trial session plus your wedding-day look that lasts all day.', 150], ['Party makeup', 'Glam or natural makeup for your special evening.', 55]],
    sec: 'hero about services gallery team testimonials hours faq contact', st: 'elegant playful minimal', p: ['#be185d,#f9a8d4', '#7e3a6b,#e9c46a', '#0f766e,#f4c9a8'],
    q: [['Do I need an appointment?', 'Appointments are best, especially at weekends, but we take walk-ins when a stylist is free.'], ['Which products do you use?', 'Professional salon brands that are gentle on hair and skin. Tell us about any allergies before your visit.'], ['Do you offer bridal packages?', 'Yes. Bridal packages include a trial and can include hair, makeup and nails for the bride and her party.']],
    c: 'Book an appointment', g: 'Hair styling|Nail art|Bridal looks|Our studio|Skin care|Colour work', x: [['8', 'expert stylists'], ['5,000+', 'happy clients'], ['4.9', 'average rating']] });

  T('barber', { f: 'beauty', i: 'scissors', k: 'barber,barbers,barbershop,barber shop,men haircut,mens haircut,fade,beard,shave,grooming,naai,nai,hajjam,hajam,barbería,barbier,حلاق,नाई,حجام,نائی',
    n: ['Sharp & Co. Barbers', 'The Gentleman\'s Chair', 'Fade Factory', 'Old Town Barbers'], h: ['Sharp cuts. Clean fades. Good conversation.', 'Your best look starts in our chair'],
    s: 'Classic cuts, skin fades and hot-towel shaves at {name}{in}. Walk in or book your chair online.',
    a: '{name} is a proper barbershop: skilled barbers, sharp tools, hot towels and a relaxed atmosphere. Whether you want a timeless short-back-and-sides or the latest fade, we take our time and get the details right.',
    m: ['services', 'Cuts & prices'], it: [['Classic haircut', 'Scissor or clipper cut, styled and finished.', 20], ['Skin fade', 'Seamless fade with a sharp line-up.', 25], ['Beard trim & shape', 'Trim, shape and line-up with a hot towel.', 15], ['Hot-towel shave', 'Traditional straight-razor shave with warm towels.', 25], ['Cut & beard combo', 'Full haircut plus beard trim and shape.', 35], ['Kids cut', 'For boys under 12.', 15]],
    sec: 'hero services about gallery team testimonials hours contact', st: 'bold corporate minimal', p: ['#111827,#d4a017', '#7f1d1d,#e5e7eb', '#1e3a8a,#f59e0b'],
    q: [['Do you take walk-ins?', 'Yes, every day. Booking means you skip the wait.'], ['How long does a cut take?', 'About 30 minutes for a haircut, 45 minutes with a beard trim.']],
    c: 'Book your chair', g: 'Fresh fades|Beard work|The shop|Hot-towel shave|Classic cuts|Tools of the trade', x: [['15', 'years of cutting'], ['6', 'barber chairs'], ['20k+', 'cuts a year']] });

  T('gym', { f: 'fitness', i: 'dumbbell', k: 'gym,gyms,fitness,fitness center,fitness centre,health club,crossfit,personal trainer,personal training,trainer,bodybuilding,boxing,martial arts,karate,mma,kickboxing,pilates,zumba,dance studio,gimnasio,salle de sport,جيم,जिम,جم,ورزش',
    n: ['Iron Peak Fitness', 'PowerHouse Gym', 'Pulse Training Club', 'Forge Fitness'], h: ['Stronger every day', 'Train hard. Feel unstoppable.', 'Your fitness journey starts today'],
    s: 'Modern equipment, expert coaches and classes for every level at {name}{in}. Your first session is on us.',
    a: '{name} is a friendly gym for real people with real goals. Our certified coaches build plans around you, whether you want to lose weight, get strong or train for an event, and our community keeps you coming back.',
    m: ['services', 'Programs'], it: [['Strength training', 'Free weights, racks and coaching on proper technique.', ''], ['HIIT classes', '30-minute high-energy sessions that burn calories fast.', ''], ['Personal training', 'One-to-one coaching with a plan made for you.', 40], ['Yoga & mobility', 'Stretch, breathe and recover.', ''], ['Boxing fitness', 'Pads, bags and footwork for a full-body workout.', ''], ['Nutrition coaching', 'Simple, sustainable eating plans that fit your life.', 30]],
    sec: 'hero services stats pricing team testimonials hours faq contact', st: 'bold modern corporate', p: ['#dc2626,#111827', '#16a34a,#0f172a', '#f97316,#1f2937'],
    q: [['Do I need experience?', 'Not at all. Every new member gets a free induction and a beginner plan.'], ['Can I freeze my membership?', 'Yes, you can freeze for up to two months a year at no cost.'], ['Is there a joining fee?', 'No joining fee and no long contracts. Cancel any time with 30 days notice.']],
    c: 'Start free trial', g: 'Weights floor|Group classes|Personal training|Cardio zone|Boxing ring|Recovery area', x: [['1,200+', 'members'], ['40', 'classes a week'], ['15', 'certified coaches']] });

  T('yoga', { f: 'fitness', i: 'leaf', k: 'yoga,yoga studio,meditation,mindfulness,wellness,wellbeing,breathwork,retreat,reiki,holistic,ayurveda,yoga classes,योग,یوگا,يوغا',
    n: ['Still Water Yoga', 'Lotus Flow Studio', 'Breathe Wellness', 'Sunrise Yoga House'], h: ['Breathe, move and find your balance', 'A calm place for body and mind'],
    s: 'Gentle and dynamic yoga, meditation and wellness classes at {name}{in}, for complete beginners and experienced yogis.',
    a: 'At {name} we believe yoga is for every body. Our small classes, warm studio and caring teachers help you build strength, flexibility and calm at your own pace.',
    m: ['services', 'Classes'], it: [['Beginner yoga', 'Learn the basics of posture and breath in a relaxed class.', ''], ['Vinyasa flow', 'Flowing sequences linked with breath.', ''], ['Yin & restore', 'Slow, deep stretches to release tension.', ''], ['Guided meditation', 'Simple techniques to quieten a busy mind.', ''], ['Prenatal yoga', 'Safe, gentle practice for mums-to-be.', ''], ['Private sessions', 'One-to-one practice tailored to your needs.', 50]],
    sec: 'hero about services pricing team testimonials faq contact', st: 'minimal elegant warm', p: ['#5b7553,#e9c46a', '#6d5a8a,#f2c6b4', '#0f766e,#f4e3c3'],
    q: [['I am not flexible. Can I still join?', 'Yes. Flexibility comes from practice; you do not need it to start.'], ['What should I bring?', 'Comfortable clothes and water. Mats and props are provided.']],
    c: 'Book a class', g: 'Morning flow|The studio|Meditation|Outdoor sessions|Props & mats|Community', x: [['25', 'classes a week'], ['8', 'teachers'], ['1st', 'class free']] });

  T('dentist', { f: 'health', i: 'tooth', k: 'dentist,dentists,dental,dental clinic,orthodontist,braces,teeth,tooth,implants,teeth whitening,smile,dentista,clínica dental,dentiste,cabinet dentaire,طبيب أسنان,दंत चिकित्सक,ڈینٹسٹ,دانتوں',
    n: ['Bright Smile Dental', 'Pearl Dental Care', 'Gentle Tooth Clinic', 'City Smiles Dental'], h: ['Healthy smiles for the whole family', 'Gentle dental care you can trust'],
    s: '{name}{in} offers check-ups, cleaning, whitening, braces and implants in a calm, modern clinic.',
    a: 'Our dentists at {name} take time to explain every step and keep treatment as comfortable as possible. We use modern equipment, strict hygiene standards and clear pricing, so there are no surprises.',
    m: ['services', 'Treatments'], it: [['Check-up & cleaning', 'Full examination, scale and polish, and advice for your teeth.', 60], ['Teeth whitening', 'Safe professional whitening for a brighter smile.', 250], ['Fillings', 'Tooth-coloured fillings that look natural.', 90], ['Braces & aligners', 'Straighter teeth with metal, ceramic or clear aligners.', ''], ['Dental implants', 'Permanent replacement for missing teeth.', ''], ['Emergency care', 'Same-day appointments for pain or broken teeth.', '']],
    sec: 'hero services about team testimonials hours faq contact', st: 'corporate modern minimal', p: ['#0891b2,#a7f3d0', '#2563eb,#93c5fd', '#0d9488,#fde68a'],
    q: [['Do you see children?', 'Yes. We love seeing children and make their visits fun and relaxed.'], ['What if I am nervous?', 'Tell us. We go at your pace, explain everything and can offer extra support for anxious patients.'], ['Do you take emergency patients?', 'Yes. Call us early in the day and we will do our best to see you the same day.']],
    c: 'Book a check-up', g: 'Treatment room|Bright smiles|Modern equipment|Our team|Reception|Kids corner', x: [['20+', 'years of care'], ['10k+', 'patients'], ['Same day', 'emergency visits']] });

  T('clinic', { f: 'health', i: 'medic', k: 'clinic,medical clinic,doctor,doctors,gp,family doctor,physician,physiotherapy,physiotherapist,physio,chiropractor,pharmacy,chemist,hospital,pediatrician,paediatrician,dermatologist,skin clinic,eye clinic,optician,optometrist,therapist,psychologist,counselling,counseling,nutritionist,dietitian,lab,laboratory,diagnostic,clínica,médico,cabinet médical,médecin,عيادة,क्लिनिक,डॉक्टर,کلینک,ڈاکٹر,dawakhana,matab,hakeem',
    n: ['CareFirst Clinic', 'Wellspring Medical Centre', 'Harmony Health Clinic', 'Riverside Family Practice'], h: ['Caring for you and your family', 'Friendly, professional healthcare close to home'],
    s: '{name}{in} offers appointments with experienced practitioners, clear advice and a welcoming team.',
    a: '{name} is a modern clinic where patients are listened to and treated with respect. Our qualified team offers consultations, check-ups and follow-up care, and will refer you to specialists when needed. In an emergency, always call your local emergency number.',
    m: ['services', 'Our services'], it: [['General consultation', 'Appointments for everyday health concerns.', 40], ['Health check-up', 'Blood pressure, weight, blood tests and advice.', 80], ['Child health', 'Check-ups and care for babies and children.', ''], ['Vaccinations', 'Routine and travel vaccinations.', ''], ['Physiotherapy', 'Treatment and exercises for pain and injuries.', 50], ['Follow-up visits', 'Ongoing care for long-term conditions.', '']],
    sec: 'hero services about team testimonials hours faq contact', st: 'corporate modern minimal', p: ['#0e7490,#99f6e4', '#1d4ed8,#bfdbfe', '#15803d,#bbf7d0'],
    q: [['How do I book an appointment?', 'Call us, send a message or use the form below and we will confirm a time.'], ['Is this a substitute for emergency care?', 'No. For a medical emergency, call your local emergency number straight away.'], ['What should I bring?', 'Any medicines you take and previous reports or prescriptions.']],
    c: 'Book an appointment', g: 'Reception|Consultation room|Our doctors|Modern care|Children\'s area|Pharmacy', x: [['15', 'years serving'], ['6', 'practitioners'], ['6 days', 'a week']] });

  T('realestate', { f: 'property', i: 'house', k: 'real estate,realestate,realtor,estate agent,property,properties,property dealer,homes for sale,apartments,apartment,flats,rentals,rent,letting,housing,plots,plot,mortgage broker,inmobiliaria,immobilier,agence immobilière,عقارات,प्रॉपर्टी,प्रॉपर्टी डीलर,پراپرٹی,پراپرٹی ڈیلر,makan,ghar',
    n: ['Keystone Realty', 'Horizon Homes', 'Cornerstone Properties', 'Blue Door Estates'], h: ['Find the home that fits your life', 'Buy, sell and rent with confidence'],
    s: '{name}{in} helps you buy, sell and rent homes with honest advice, local knowledge and no pressure.',
    a: '{name} is an independent property agency that knows every street and school in the area. We value homes realistically, market them beautifully and negotiate hard for our clients, while keeping you informed at every step.',
    m: ['products', 'Featured properties'], it: [['Modern 3-bed family home', '3 bedrooms · 2 bathrooms · garden and parking.', 420000], ['City-centre apartment', '2 bedrooms · balcony · close to transport.', 285000], ['Cosy studio to rent', 'Furnished · bills included · ready now.', '1,100/month'], ['Townhouse with terrace', '4 bedrooms · roof terrace · quiet street.', 560000], ['Commercial shop space', 'Ground floor · busy high street.', '2,400/month'], ['Residential plot', 'Corner plot · all utilities available.', 150000]],
    sec: 'hero products services about stats testimonials team faq contact', st: 'corporate elegant modern', p: ['#1e3a8a,#c9a227', '#0f766e,#fbbf24', '#111827,#ca8a04'],
    q: [['How much is my home worth?', 'Book a free valuation and we will give you a realistic price based on recent local sales.'], ['What are your fees?', 'Our fees are clear and agreed in writing before we start, with no hidden extras.'], ['Can you help with rentals?', 'Yes, we find tenants and can manage the property for you.']],
    c: 'Book a free valuation', g: 'Bright living rooms|Modern kitchens|Garden homes|City views|New builds|Happy owners', x: [['500+', 'homes sold'], ['98%', 'asking price achieved'], ['12', 'years local']] });

  T('lawfirm', { f: 'professional', i: 'scale', k: 'law firm,lawfirm,lawyer,lawyers,attorney,attorneys,advocate,solicitor,solicitors,legal,legal services,barrister,notary,immigration lawyer,family lawyer,abogado,bufete,avocat,cabinet d\'avocats,محامي,वकील,وکیل,qanooni',
    n: ['Sterling & Hart Legal', 'Clearview Law', 'Justice Partners', 'Whitmore Advocates'], h: ['Clear legal advice when it matters most', 'Experienced lawyers on your side'],
    s: '{name}{in} gives practical, plain-English legal advice for families, individuals and businesses.',
    a: 'At {name}, our lawyers combine years of experience with a personal approach. We explain your options clearly, agree fees upfront and keep you updated, so you always know where your case stands.',
    m: ['services', 'Practice areas'], it: [['Family law', 'Divorce, custody, maintenance and agreements handled with care.', ''], ['Property law', 'Buying, selling, leases and disputes.', ''], ['Business & contracts', 'Company setup, contracts and commercial disputes.', ''], ['Immigration', 'Visas, residency and citizenship applications.', ''], ['Wills & estates', 'Wills, probate and inheritance.', ''], ['Civil disputes', 'Negotiation, mediation and court representation.', '']],
    sec: 'hero services about team stats testimonials faq contact', st: 'corporate elegant minimal', p: ['#1e2a5a,#b08d57', '#3f1d1d,#c9a227', '#0f3d3e,#d4af37'],
    q: [['Is the first meeting free?', 'We offer a short free call to understand your case and explain how we can help.'], ['How are your fees calculated?', 'Depending on the case we charge fixed fees or hourly rates, always agreed in writing before work starts.'], ['Is what I tell you confidential?', 'Yes. Everything you share with us is strictly confidential.']],
    c: 'Book a consultation', g: 'Our offices|Client meetings|The team|Library|Court support|Signing day', x: [['25+', 'years of practice'], ['1,500+', 'cases handled'], ['9', 'specialist lawyers']] });

  T('accountant', { f: 'professional', i: 'chart', k: 'accountant,accountants,accounting,bookkeeping,bookkeeper,tax,taxes,tax consultant,tax advisor,cpa,chartered accountant,audit,payroll,financial advisor,financial planner,finance,contable,asesoría,comptable,expert-comptable,محاسب,अकाउंटेंट,اکاؤنٹنٹ,ٹیکس',
    n: ['Ledger & Co. Accountants', 'BrightBooks Accounting', 'Northstar Tax Advisors', 'Clearsum Partners'], h: ['Numbers made simple', 'Accounting and tax help that saves you time and money'],
    s: '{name}{in} handles bookkeeping, tax returns, payroll and advice for freelancers and small businesses.',
    a: '{name} looks after the numbers so you can focus on your work. We keep your books tidy, file on time, find the savings you are entitled to and explain everything in plain language.',
    m: ['services', 'Services'], it: [['Bookkeeping', 'Monthly records, reconciliations and reports.', 150], ['Tax returns', 'Personal and business returns filed accurately and on time.', 200], ['Payroll', 'Salaries, payslips and filings for your team.', 100], ['Company setup', 'Registration and the right structure from day one.', 300], ['Business advice', 'Budgets, cash flow and growth planning.', ''], ['Audit support', 'Preparation and support during audits.', '']],
    sec: 'hero services about pricing stats testimonials faq contact', st: 'corporate minimal modern', p: ['#065f46,#a7f3d0', '#1e3a8a,#fcd34d', '#334155,#38bdf8'],
    q: [['Do you work with freelancers?', 'Yes, many of our clients are freelancers and sole traders.'], ['Can you work with my existing software?', 'Yes. We work with all common accounting software and spreadsheets.']],
    c: 'Get a free quote', g: 'Our office|Tax season|Client meeting|Reports|Planning|The team', x: [['300+', 'clients'], ['0', 'missed deadlines'], ['15', 'years experience']] });

  T('agency', { f: 'creative', i: 'rocket', k: 'agency,digital agency,marketing agency,marketing,advertising,branding agency,creative agency,seo,seo agency,social media marketing,web design agency,web development agency,consultancy,consulting,consultant,pr agency,media agency,agencia,agence,وكالة,एजेंसी,ایجنسی,digital marketing',
    n: ['Northwind Digital', 'Bright Spark Studio', 'Momentum Creative', 'Pixel & Pine'], h: ['We help brands grow online', 'Strategy, design and marketing that gets results'],
    s: '{name}{in} builds brands, websites and campaigns that turn attention into customers.',
    a: '{name} is a small team of strategists, designers and marketers. We start by understanding your business and customers, then plan, create and measure work that moves real numbers, not just likes.',
    m: ['services', 'What we do'], it: [['Brand strategy', 'Positioning, naming and a clear story for your brand.', ''], ['Web design & development', 'Fast, beautiful websites that convert visitors.', ''], ['Social media', 'Content plans, creative and community management.', ''], ['SEO', 'Rank higher on search engines and get found.', ''], ['Paid ads', 'Campaigns on search and social, measured every week.', ''], ['Content & video', 'Photos, videos and copy that people remember.', '']],
    sec: 'hero services portfolio process stats testimonials team pricing contact', st: 'bold modern minimal', p: ['#4f46e5,#f472b6', '#111827,#22d3ee', '#ea580c,#0f172a'],
    q: [['How long does a project take?', 'Most websites take 4 to 8 weeks; campaigns can start within days.'], ['Do you work with small businesses?', 'Yes. We have packages for start-ups and small businesses as well as larger brands.']],
    c: 'Start a project', g: 'Brand identity|Website launch|Social campaign|Product shoot|Strategy workshop|Ad creative', x: [['120+', 'projects delivered'], ['3x', 'average traffic growth'], ['9', 'years in business']] });

  T('saas', { f: 'tech', i: 'code', k: 'saas,software,startup,start-up,platform,tool,dashboard,crm,api,b2b,web app,webapp,cloud,ai tool,ai startup,productivity app,analytics,automation,tech company,it company,software house,software company,it services,landing page for my software,منصة,सॉफ्टवेयर,سافٹ ویئر',
    n: ['Flowbase', 'Tasklane', 'Metricly', 'Cloudnest'], h: ['Do more in less time', 'The simple way to run your work', 'Everything your team needs, in one place'],
    s: '{name} brings your work, data and team together in one fast, simple app. Start free in minutes, no credit card needed.',
    a: '{name} was built by a team tired of juggling ten different tools. We focus on speed, simplicity and security, and we ship improvements every week based on what our users ask for.',
    m: ['features', 'Features'], it: [['Smart automation', 'Let repeated tasks run themselves with simple rules.', ''], ['Real-time collaboration', 'Work together and see changes instantly.', ''], ['Powerful insights', 'Clear dashboards that show what matters.', ''], ['Bank-level security', 'Encryption, backups and access controls built in.', ''], ['Integrations', 'Connect the tools you already use.', ''], ['Works everywhere', 'Desktop, tablet and phone, online or offline.', '']],
    sec: 'hero features stats process pricing testimonials faq cta contact', st: 'modern bold minimal', p: ['#4f46e5,#22d3ee', '#0f172a,#a78bfa', '#2563eb,#34d399'],
    q: [['Is there a free plan?', 'Yes. The free plan is free forever for small teams.'], ['Can I cancel any time?', 'Yes. Plans are monthly and you can cancel in one click.'], ['Is my data safe?', 'Your data is encrypted in transit and at rest, and backed up daily.']],
    c: 'Start free', g: '', x: [['10k+', 'teams'], ['99.9%', 'uptime'], ['4.8/5', 'user rating']] });

  T('app', { f: 'tech', i: 'mobile', k: 'mobile app,app landing,app landing page,android app,ios app,iphone app,app store,play store,application,my app,aplicación,application mobile,تطبيق,ऐप,ایپ',
    n: ['Pocketly', 'Habitly', 'Snapnote', 'Walkr'], h: ['Your life, organised in one app', 'The app that makes every day easier'],
    s: 'Download {name} for iPhone and Android. Simple, fast and free to start.',
    a: '{name} is designed to be the simplest app in its class. No clutter, no confusing menus, just the things you need, beautifully done and private by default.',
    m: ['features', 'Why people love it'], it: [['Simple from day one', 'Set up in under a minute.', ''], ['Smart reminders', 'Gentle nudges at the right time.', ''], ['Sync everywhere', 'Phone, tablet and web, always up to date.', ''], ['Private by design', 'Your data stays yours.', ''], ['Works offline', 'No signal? No problem.', ''], ['Beautiful themes', 'Light, dark and colourful.', '']],
    sec: 'hero features process stats testimonials pricing faq cta', st: 'modern playful bold', p: ['#7c3aed,#22d3ee', '#ec4899,#8b5cf6', '#0ea5e9,#22c55e'],
    q: [['Is it free?', 'Yes, the core app is free. Premium adds extra features for a small monthly fee.'], ['Which phones does it support?', 'iPhone and Android phones from the last five years.']],
    c: 'Download the app', g: '', x: [['500k+', 'downloads'], ['4.8★', 'store rating'], ['30+', 'countries']] });

  T('portfolio', { f: 'creative', i: 'palette', k: 'portfolio,my portfolio,my work,showcase,creative portfolio,artist,illustrator,painter,art,artwork,writer,author,architect,interior designer,interior design,videographer,video editor,animator,3d artist,model,actor,portafolio,portfolio artistique,معرض أعمال,पोर्टफोलियो,پورٹ فولیو',
    n: ['Alex Rivera', 'Maya Chen', 'Sam Okafor', 'Lena Novak'], h: ['Hi, I\'m {name}. I make things people remember.', 'Ideas, made visible'],
    s: 'A selection of recent work by {name}{in}. Open for commissions and collaborations.',
    a: 'I\'m {name}, a creative{in} who loves turning ideas into work that feels clear, honest and a little surprising. I work closely with every client, from first sketch to final delivery, and I care about the details.',
    m: ['portfolio', 'Selected work'], it: [['Brand refresh', 'Identity', ''], ['Editorial series', 'Illustration', ''], ['Product launch', 'Campaign', ''], ['Gallery exhibition', 'Art', ''], ['Album artwork', 'Music', ''], ['Book cover', 'Publishing', '']],
    sec: 'hero portfolio about skills testimonials contact', st: 'minimal bold elegant', p: ['#111111,#f97316', '#1f2937,#a3e635', '#7c3aed,#fbbf24'],
    q: [], c: 'Work with me', g: '', x: [['8', 'years creating'], ['60+', 'clients'], ['12', 'awards & features']] });

  T('photographer', { f: 'creative', i: 'camera', k: 'photographer,photography,photo studio,photographs,photos,wedding photographer,portrait,portraits,videography,photo shoot,photoshoot,fotógrafo,fotografía,photographe,مصور,फोटोग्राफर,فوٹوگرافر',
    n: ['Lumen Photography', 'Golden Hour Studio', 'Frame & Light', 'Northlight Photo'], h: ['Moments you will want to keep forever', 'Natural, timeless photography'],
    s: 'Wedding, portrait, family and brand photography by {name}{in}. Relaxed sessions, beautiful results.',
    a: 'At {name} I believe the best photos happen when people feel relaxed. I guide you gently, look for natural light and real emotion, and deliver carefully edited images you will treasure.',
    m: ['portfolio', 'Portfolio'], it: [['Weddings', 'Full-day coverage', ''], ['Portraits', 'Studio & outdoor', ''], ['Family sessions', 'At home or outdoors', ''], ['Brand & product', 'For websites and social', ''], ['Events', 'Parties & corporate', ''], ['Newborn', 'Gentle, safe sessions', '']],
    sec: 'hero portfolio about pricing testimonials faq contact', st: 'minimal elegant bold', p: ['#111111,#d4a373', '#334155,#f1c27d', '#3f3f46,#e11d48'],
    q: [['How soon do we get our photos?', 'A sneak peek within 48 hours and the full gallery within three weeks.'], ['Do you travel?', 'Yes, I travel for weddings and events. Travel costs are agreed upfront.']],
    c: 'Check my availability', g: '', x: [['300+', 'sessions'], ['120', 'weddings'], ['3 weeks', 'gallery delivery']] });

  T('designer', { f: 'creative', i: 'pen', k: 'designer,graphic designer,ui designer,ux designer,ux,ui/ux,product designer,logo designer,web designer,freelance designer,freelancer,freelance,diseñador,graphiste,مصمم,डिज़ाइनर,ڈیزائنر',
    n: ['Nora Lind', 'Kai Morgan', 'Priya Das', 'Omar Haddad'], h: ['Design that makes complex things feel simple', 'Thoughtful design for brands and products'],
    s: '{name} is a designer{in} helping start-ups and small brands with identity, websites and product design.',
    a: 'I\'m {name}. I design logos, websites and apps that are clear, useful and good to look at. I start with research, share ideas early and work in small steps, so you are part of the process from day one.',
    m: ['portfolio', 'Case studies'], it: [['Fintech app redesign', 'Product design', ''], ['Coffee brand identity', 'Branding', ''], ['Non-profit website', 'Web design', ''], ['Design system', 'UI', ''], ['Packaging range', 'Print', ''], ['Onboarding flow', 'UX', '']],
    sec: 'hero portfolio services about process testimonials contact', st: 'minimal modern bold', p: ['#111827,#6366f1', '#0f766e,#f59e0b', '#be123c,#111827'],
    q: [], c: 'Start a project', g: '', x: [['70+', 'projects'], ['10', 'years designing'], ['4', 'design awards']] });

  T('resume', { f: 'personal', i: 'briefcase', k: 'resume,résumé,cv,curriculum,curriculum vitae,developer,software engineer,web developer,programmer,coder,full stack,frontend,backend,job seeker,personal cv,online cv,hoja de vida,currículum,سيرة ذاتية,बायोडाटा,रिज्यूमे,سی وی,ریزیومے,engineer,data scientist',
    n: ['Jordan Lee', 'Aisha Khan', 'Daniel Costa', 'Mei Tanaka'], h: ['{name}', 'Hi, I\'m {name}'],
    s: 'Software developer{in} building fast, reliable web apps. Open to new opportunities.',
    a: 'I\'m {name}, a developer who enjoys turning messy problems into clean, simple software. I care about performance, accessibility and writing code that the next person can understand. Outside work I mentor beginners and contribute to open source.',
    m: ['experience', 'Experience'], it: [['Senior Developer', 'Nimbus Labs · 2022 – now', 'Lead a team of four building a customer platform used by 200,000 people.'], ['Full-stack Developer', 'Brightline Studio · 2019 – 2022', 'Built web apps for retail and travel clients with JavaScript, Node and SQL.'], ['Junior Developer', 'Codecraft Agency · 2017 – 2019', 'Built and maintained websites and internal tools.'], ['BSc Computer Science', 'University · 2013 – 2017', 'Graduated with honours; final project on accessible web apps.']],
    sec: 'hero about experience skills portfolio contact', st: 'minimal modern corporate', p: ['#2563eb,#10b981', '#0f172a,#f59e0b', '#7c3aed,#06b6d4'],
    q: [], c: 'Contact me', g: '', x: [['7+', 'years experience'], ['40+', 'projects shipped'], ['5', 'languages']] });

  T('blog', { f: 'personal', i: 'pen', k: 'blog,blogger,blogging,journal,articles,magazine,news site,newsletter,personal blog,food blog,travel blog,tech blog,writing,stories,vlog,blog personal,بلاگ,ब्लॉग,مدونة',
    n: ['The Curious Notebook', 'Slow Days Journal', 'Wander & Write', 'Byte Sized'], h: ['Stories, ideas and lessons worth sharing', 'Notes from a curious mind'],
    s: '{name} is a blog about ideas, everyday life and the things that make it better. New posts every week.',
    a: 'I started {name} to share what I learn along the way: practical tips, honest stories and the occasional rabbit hole. Grab a cup of tea and stay a while.',
    m: ['posts', 'Latest posts'], it: [['10 small habits that changed my mornings', 'Lifestyle · 5 min read', 'Simple changes that made my days calmer and more productive.'], ['A weekend guide to slow travel', 'Travel · 7 min read', 'How to see more by doing less, with a packing list.'], ['What I learned from a year of journaling', 'Personal · 6 min read', 'The surprising benefits of writing every day.'], ['Easy weeknight recipes', 'Food · 4 min read', 'Five dinners that take less than 30 minutes.'], ['My favourite free tools', 'Tech · 5 min read', 'Apps and websites I use every single day.'], ['How to start reading again', 'Books · 3 min read', 'Tips for building a reading habit that sticks.']],
    sec: 'hero posts about newsletter contact', st: 'minimal elegant warm', p: ['#9a3412,#fde68a', '#1f2937,#f472b6', '#065f46,#fcd34d'],
    q: [], c: 'Read the latest', g: '', x: [] });

  T('wedding', { f: 'events', i: 'rings', k: 'wedding,weddings,marriage,getting married,engagement,shaadi,shadi,nikah,walima,mehndi night,barat,rsvp,bride,groom,boda,mariage,زفاف,शादी,विवाह,شادی,نکاح,anniversary',
    n: ['Sara & Adam', 'Emma & Noah', 'Ayesha & Bilal', 'Lucia & Marco'], h: ['{name}', 'We\'re getting married!'],
    s: 'Join us to celebrate our wedding{in}. We cannot wait to share our special day with you.',
    a: 'We met on an ordinary day that turned out to be the start of everything. Years of laughter, adventures and late-night talks later, we are so happy to celebrate with the people we love most.',
    m: ['schedule', 'The day'], it: [['Ceremony', '3:00 pm', 'Please arrive 20 minutes early to find your seat.'], ['Drinks & photos', '4:30 pm', 'Refreshments in the garden while we take photos.'], ['Dinner', '6:00 pm', 'A celebration dinner with speeches.'], ['Dancing', '8:00 pm', 'Music and dancing until late.']],
    sec: 'hero countdown about schedule gallery faq rsvp', st: 'elegant minimal warm', p: ['#9d6b53,#e8d5c4', '#5b7553,#f2e8cf', '#7e3a6b,#f6d6e0'],
    q: [['What should I wear?', 'Smart or formal. Comfortable shoes are a good idea for dancing!'], ['Can I bring a plus-one?', 'Your invitation says who is invited. Please message us if you are unsure.'], ['Is there parking?', 'Yes, free parking at the venue.']],
    c: 'RSVP', g: 'Our first trip|The proposal|Family|Adventures|Engagement day|Together', x: [] });

  T('event', { f: 'events', i: 'calendar', k: 'event,events,conference,summit,meetup,festival,concert,workshop,seminar,expo,exhibition,fair,hackathon,webinar,tickets,ticket,gala,launch party,party,mela,evento,conferencia,événement,conférence,فعالية,मेला,इवेंट,ایونٹ,میلہ',
    n: ['Future Forward Summit', 'Bright Ideas Conference', 'City Lights Festival', 'MakerFest'], h: ['{name}', 'Two days of ideas, people and inspiration'],
    s: 'Talks, workshops and great people{in}. Get your ticket before they sell out.',
    a: '{name} brings together speakers, makers and curious people for a day full of ideas. Expect practical talks, hands-on workshops, great food and plenty of time to meet new people.',
    m: ['schedule', 'Programme'], it: [['Doors open & coffee', '9:00', 'Pick up your badge and meet other guests.'], ['Opening keynote', '10:00', 'Where our industry is heading next.'], ['Workshops', '11:30', 'Choose from four hands-on sessions.'], ['Lunch & networking', '13:00', 'Food, music and conversation.'], ['Panel discussion', '14:30', 'Experts answer your questions.'], ['Closing party', '17:00', 'Celebrate with drinks and music.']],
    sec: 'hero countdown about schedule team pricing faq contact', st: 'bold modern playful', p: ['#7c3aed,#f59e0b', '#e11d48,#0f172a', '#0ea5e9,#facc15'],
    q: [['Are tickets refundable?', 'Tickets can be transferred to someone else at any time, and refunded up to 14 days before the event.'], ['Is the venue accessible?', 'Yes, the venue is step-free with accessible toilets. Tell us about any needs when you book.']],
    c: 'Get tickets', g: '', x: [['30+', 'speakers'], ['1,000', 'attendees'], ['12', 'workshops']] });

  T('school', { f: 'education', i: 'cap', k: 'school,schools,academy,college,institute,university,kindergarten,nursery,preschool,montessori,daycare,day care,madrasa,madrassa,primary school,high school,escuela,colegio,école,lycée,مدرسة,स्कूल,विद्यालय,اسکول,مدرسہ',
    n: ['Bright Future Academy', 'Greenfield School', 'Little Stars Montessori', 'Oakridge International School'], h: ['Where every child is seen, supported and inspired', 'Learning that lasts a lifetime'],
    s: '{name}{in} offers caring teachers, small classes and a well-rounded education. Admissions are now open.',
    a: 'At {name} we believe children learn best when they feel safe and curious. Our qualified teachers combine strong academics with sports, arts and character building, and we work closely with every family.',
    m: ['services', 'Programmes'], it: [['Early years', 'Play-based learning for ages 3–5.', ''], ['Primary', 'Strong foundations in reading, maths and science.', ''], ['Secondary', 'Exam preparation with subject specialists.', ''], ['Sports & arts', 'Football, swimming, music, art and drama.', ''], ['Languages', 'Daily language lessons from experienced teachers.', ''], ['After-school club', 'Homework help and activities until 6 pm.', '']],
    sec: 'hero about services stats team testimonials faq contact', st: 'playful corporate modern', p: ['#1d4ed8,#facc15', '#15803d,#fb923c', '#7c2d12,#38bdf8'],
    q: [['When do admissions open?', 'Admissions are open all year when places are available. Contact us to book a visit.'], ['What is the class size?', 'Classes have a maximum of 24 students.'], ['Do you provide transport?', 'Yes, school buses cover most nearby areas.']],
    c: 'Apply for admission', g: 'Classrooms|Sports day|Science lab|Art room|Library|Graduation', x: [['600', 'students'], ['1:12', 'teacher ratio'], ['98%', 'exam pass rate']] });

  T('tutor', { f: 'education', i: 'book', k: 'tutor,tutors,tutoring,tuition,tuition centre,tuition center,coaching,coaching centre,coaching center,coach,teacher,private teacher,home tuition,exam prep,test prep,ielts,sat,maths tutor,math tutor,language teacher,quran teacher,music teacher,driving school,profesor particular,clases particulares,cours particuliers,دروس خصوصية,ट्यूशन,कोचिंग,ٹیوشن,کوچنگ,life coach,career coach',
    n: ['Bright Minds Tutoring', 'Step Up Coaching', 'The Learning Hub', 'Ace Academy Tutors'], h: ['Better grades, more confidence', 'Expert tutoring that fits your child'],
    s: 'One-to-one and small-group tutoring{in} and online with {name}. Book a free trial lesson.',
    a: '{name} matches every student with an experienced tutor who explains things clearly and patiently. We find the gaps, build confidence and send parents short progress notes after every lesson.',
    m: ['services', 'Subjects'], it: [['Mathematics', 'From basics to advanced exam preparation.', 25], ['English', 'Reading, writing, grammar and speaking.', 25], ['Science', 'Physics, chemistry and biology made clear.', 25], ['Exam preparation', 'Practice papers and strategy for big exams.', 30], ['Languages', 'Conversation and grammar for all levels.', 25], ['Online lessons', 'Live lessons from anywhere.', 20]],
    sec: 'hero about services pricing testimonials faq contact', st: 'playful modern corporate', p: ['#2563eb,#fbbf24', '#0d9488,#f472b6', '#7c3aed,#34d399'],
    q: [['Is the first lesson free?', 'Yes, the first 30-minute trial lesson is free.'], ['Do you teach online?', 'Yes, online lessons work just as well, with a shared whiteboard.']],
    c: 'Book a free trial', g: '', x: [['400+', 'students helped'], ['92%', 'improved a grade'], ['15', 'expert tutors']] });

  T('course', { f: 'education', i: 'play', k: 'online course,course,courses,e-learning,elearning,masterclass,bootcamp,training program,learn online,video course,class online,curso,cursos,formation en ligne,cours en ligne,دورة,कोर्स,کورس',
    n: ['SkillUp Academy', 'Learn with Leo', 'CodeStart Bootcamp', 'The Photo Masterclass'], h: ['Learn a new skill in weeks, not years', 'The course that finally makes it click'],
    s: '{name} is a practical online course with video lessons, exercises and a friendly community. Learn at your own pace.',
    a: '{name} was created by a teacher with years of real-world experience. Every lesson is short, practical and builds on the last one, and you get feedback and support whenever you are stuck.',
    m: ['products', 'Courses'], it: [['Beginner course', '12 video lessons · exercises · certificate', 49], ['Complete course', '40 lessons · projects · community access', 129], ['Mentorship', 'Complete course plus four 1-to-1 calls', 299]],
    sec: 'hero features products about testimonials faq cta', st: 'modern bold playful', p: ['#7c3aed,#facc15', '#0f766e,#fb7185', '#1d4ed8,#22d3ee'],
    q: [['How long do I have access?', 'Lifetime access, including future updates.'], ['Is there a refund?', 'Yes, a full refund within 14 days if the course is not for you.']],
    c: 'Enroll now', g: '', x: [['5,000+', 'students'], ['4.9', 'course rating'], ['40', 'lessons']] });

  T('shop', { f: 'retail', i: 'bag', k: 'online shop,online store,shop,store,ecommerce,e-commerce,boutique,dukan,dukaan,grocery,supermarket,general store,kiryana,karyana,bookshop,bookstore,toy shop,electronics shop,gift shop,handmade,crafts,cosmetics,skincare brand,organic shop,tienda,tienda online,boutique en ligne,magasin,متجر,दुकान,ऑनलाइन स्टोर,دکان,آن لائن اسٹور,sell online,selling',
    n: ['Maple & Co.', 'The Little Market', 'Urban Basket', 'Corner Goods'], h: ['Good things, fairly priced', 'Shop our favourite finds'],
    s: 'Shop quality products at {name}{in}. Easy ordering, fast delivery and friendly service.',
    a: '{name} is a small, independent shop. We choose every product carefully, keep prices fair and pack each order by hand. Questions? Message us and a real person will reply.',
    m: ['products', 'Shop'], it: [['Bestseller gift box', 'Our most-loved items in one beautiful box.', 39], ['Everyday essentials set', 'Practical, long-lasting and great value.', 24], ['Handmade candle', 'Natural wax with a soft, warm scent.', 18], ['Tote bag', 'Sturdy cotton tote for everyday use.', 15], ['Notebook duo', 'Two recycled paper notebooks.', 12], ['Gift card', 'Let them choose their favourite.', 25]],
    sec: 'hero products about features testimonials faq contact', st: 'modern minimal playful', p: ['#0f766e,#fbbf24', '#9333ea,#f472b6', '#111827,#f97316'],
    q: [['How long does delivery take?', 'Orders usually arrive in 2–5 working days.'], ['Can I return an item?', 'Yes, unused items can be returned within 14 days.'], ['How do I pay?', 'Pay by card, bank transfer or cash on delivery where available.']],
    c: 'Shop now', g: '', x: [['2,000+', 'orders shipped'], ['4.9★', 'customer rating'], ['48h', 'dispatch']] });

  T('product', { f: 'retail', i: 'box', k: 'product,product launch,product page,gadget,device,headphones,smartwatch,water bottle,backpack,new product,launch my product,kickstarter,pre-order,preorder,producto,produit,منتج,प्रोडक्ट,پروڈکٹ',
    n: ['Aero One', 'Nimbus Bottle', 'Pulse Buds', 'Trailpack'], h: ['Meet {name}', 'Small product. Big difference.'],
    s: '{name} is designed to make every day a little easier. Thoughtful details, built to last.',
    a: 'We spent two years designing {name}, testing dozens of prototypes with real people. The result is simple, durable and a joy to use, backed by a two-year warranty.',
    m: ['features', 'Features'], it: [['Built to last', 'Premium materials tested for daily use.', ''], ['Thoughtful design', 'Every detail has a reason.', ''], ['All-day battery', 'Charge once, forget about it.', ''], ['Eco-friendly', 'Recycled materials and plastic-free packaging.', ''], ['2-year warranty', 'Free repairs or replacement.', ''], ['Free shipping', 'Delivered to your door.', '']],
    sec: 'hero features gallery stats pricing testimonials faq cta', st: 'minimal bold modern', p: ['#111111,#22c55e', '#1e40af,#f97316', '#0f172a,#e11d48'],
    q: [['When will it ship?', 'Orders ship within three working days.'], ['What is the warranty?', 'Two years, covering any manufacturing faults.']],
    c: 'Order now', g: 'Design details|In use|Colours|Packaging|On the go|Close-up', x: [['10k+', 'happy owners'], ['2 yr', 'warranty'], ['4.8★', 'reviews']] });

  T('hotel', { f: 'hospitality', i: 'bed', k: 'hotel,hotels,resort,guest house,guesthouse,bnb,b&b,bed and breakfast,hostel,motel,lodge,inn,villa,homestay,holiday rental,vacation rental,airbnb,riad,hotel boutique,hôtel,فندق,होटल,ہوٹل,guest house',
    n: ['The Harbour View Hotel', 'Palm Grove Resort', 'Maple Lodge', 'Casa Serena'], h: ['Your home away from home', 'Rest, relax and wake up somewhere beautiful'],
    s: 'Comfortable rooms, warm hospitality and a perfect location{in}. Book direct for the best rate.',
    a: '{name} is a family-run hotel where guests become friends. Spotless rooms, a generous breakfast and a team that knows the best local spots make every stay easy and memorable.',
    m: ['products', 'Rooms'], it: [['Standard room', 'Queen bed · free Wi-Fi · breakfast included', '90/night'], ['Deluxe room', 'King bed · balcony · city view', '130/night'], ['Family suite', 'Two bedrooms · sleeps four · kitchenette', '190/night'], ['Garden villa', 'Private terrace · bathtub · quiet garden', '240/night']],
    sec: 'hero about products features gallery testimonials faq contact', st: 'elegant warm modern', p: ['#0f766e,#d4a373', '#1e3a8a,#e9c46a', '#7c2d12,#f4a261'],
    q: [['What time is check-in?', 'Check-in is from 2 pm and check-out is until 11 am.'], ['Is breakfast included?', 'Yes, breakfast is included in all rooms booked direct.'], ['Do you have parking?', 'Free parking for all guests.']],
    c: 'Book your stay', g: 'Rooms|Breakfast|The pool|Lobby|Sunset views|Local sights', x: [['4.8', 'guest rating'], ['24/7', 'reception'], ['5 min', 'to the centre']] });

  T('travel', { f: 'hospitality', i: 'mountain', k: 'travel agency,travel,tours,tour,tour operator,trips,holidays,holiday packages,umrah,hajj,visa agency,tourism,safari,trekking,adventure,cruise,agencia de viajes,agence de voyage,سفر,ٹریول,ट्रैवल,سیاحت',
    n: ['Wanderlust Travel', 'Horizon Tours', 'Compass Journeys', 'Blue Sky Travels'], h: ['Trips you will talk about for years', 'Explore the world, worry-free'],
    s: '{name}{in} plans tours, holidays and visas from start to finish, so you only need to pack.',
    a: '{name} is a team of travel lovers who have visited every destination we sell. We handle flights, hotels, transfers and visas, and we are a phone call away during your trip.',
    m: ['products', 'Popular packages'], it: [['Mountain escape', '5 days · hotel · guided hikes', 650], ['City break', '3 nights · central hotel · city tour', 420], ['Beach holiday', '7 nights · resort · airport transfers', 980], ['Desert safari', '1 day · dinner · camel ride', 85], ['Cultural tour', '8 days · guide · museums', 1250], ['Family package', '6 nights · kids activities · flights', 2100]],
    sec: 'hero products about features testimonials faq contact', st: 'bold modern warm', p: ['#0369a1,#fbbf24', '#0f766e,#fb923c', '#7c3aed,#22d3ee'],
    q: [['Do you help with visas?', 'Yes, we guide you through the visa process and check your documents.'], ['Can I pay in instalments?', 'Yes, many packages can be paid in instalments.']],
    c: 'Plan my trip', g: 'Mountains|Beaches|City lights|Desert|Old towns|Happy travellers', x: [['8,000+', 'travellers'], ['40', 'destinations'], ['24/7', 'trip support']] });

  T('construction', { f: 'trades', i: 'helmet', k: 'construction,builder,builders,building contractor,contractor,general contractor,renovation,remodeling,remodelling,roofing,roofer,carpenter,carpentry,painter,painting,decorator,tiling,flooring,architecture firm,interior fit-out,thekedar,construcción,constructora,construction btp,بناء,निर्माण,کنسٹرکشن,تعمیرات',
    n: ['Solid Ground Builders', 'Brick & Beam Construction', 'Summit Contractors', 'TrueLine Renovations'], h: ['Built right, on time and on budget', 'Quality building and renovation you can rely on'],
    s: '{name}{in} handles new builds, extensions and renovations, from the first drawing to the final clean.',
    a: '{name} is a licensed, insured building company with a skilled in-house team. We give clear written quotes, keep sites tidy and safe, and stick to the timeline we promise.',
    m: ['services', 'Services'], it: [['New builds', 'Homes and commercial buildings from the ground up.', ''], ['Extensions', 'More space without moving house.', ''], ['Renovations', 'Kitchens, bathrooms and full refurbishments.', ''], ['Roofing', 'Repairs, replacements and waterproofing.', ''], ['Painting & finishing', 'Interior and exterior, done neatly.', ''], ['Project management', 'One point of contact from start to finish.', '']],
    sec: 'hero services portfolio about process stats testimonials faq contact', st: 'bold corporate modern', p: ['#ca8a04,#1f2937', '#ea580c,#0f172a', '#1e3a8a,#f59e0b'],
    q: [['Are you insured?', 'Yes, fully licensed and insured for all work.'], ['Do you give free quotes?', 'Yes, we visit, measure and send a detailed written quote for free.']],
    c: 'Get a free quote', g: 'Recent build|Kitchen renovation|Extension|On site|Roofing job|Finished interior', x: [['350+', 'projects'], ['20', 'years building'], ['10-year', 'workmanship guarantee']] });

  T('plumber', { f: 'trades', i: 'drop', k: 'plumber,plumbers,plumbing,pipe,leak,leaks,drain,drains,boiler,water heater,geyser,bathroom fitting,fontanero,plombier,سباك,प्लंबर,پلمبر',
    n: ['FlowRight Plumbing', 'Rapid Drain Services', 'BlueTap Plumbers', 'ProFix Plumbing'], h: ['Fast, reliable plumbing when you need it', 'Leaks fixed today'],
    s: 'Emergency repairs, installations and maintenance by {name}{in}. Clear prices, tidy work.',
    a: '{name} is a team of qualified, insured plumbers. We turn up when we say we will, explain the problem and the price before we start, and leave your home clean.',
    m: ['services', 'Services'], it: [['Emergency call-out', 'Burst pipes and leaks, day and night.', 80], ['Leak repairs', 'Find and fix leaks fast.', 60], ['Drain unblocking', 'Sinks, toilets and outside drains.', 70], ['Boiler & water heater', 'Repairs, servicing and installation.', 90], ['Bathroom installation', 'Full bathroom fitting.', ''], ['Taps & toilets', 'Replacement and repairs.', 50]],
    sec: 'hero services about stats testimonials hours faq contact', st: 'corporate bold modern', p: ['#0369a1,#facc15', '#1d4ed8,#f97316', '#0f766e,#fde047'],
    q: [['Do you charge for call-outs?', 'Our call-out fee is shown above and is included in the job price if we do the repair.'], ['How fast can you come?', 'For emergencies we usually arrive within 60 minutes.']],
    c: 'Call now', g: '', x: [['60 min', 'emergency response'], ['24/7', 'available'], ['12-month', 'guarantee']] });

  T('electrician', { f: 'trades', i: 'bolt', k: 'electrician,electricians,electrical,electric,wiring,rewiring,solar installer,solar panels,solar,ac repair,air conditioning,hvac,heating,cooling,ac service,electricista,électricien,كهربائي,इलेक्ट्रीशियन,الیکٹریشن,بجلی',
    n: ['BrightSpark Electric', 'Volt Pro Electrical', 'SafeWire Electricians', 'PowerUp Solar & Electric'], h: ['Safe, certified electrical work', 'Power problems solved, safely'],
    s: 'Wiring, repairs, lighting, solar and AC services from {name}{in}. Certified electricians, honest prices.',
    a: '{name} is run by certified electricians who put safety first. We test every job, tidy up after ourselves and give you a written certificate where needed.',
    m: ['services', 'Services'], it: [['Fault finding & repairs', 'Tripping switches, dead sockets and more.', 70], ['Rewiring', 'Full or partial rewires for homes and offices.', ''], ['Lighting', 'Indoor, outdoor and LED upgrades.', ''], ['Solar installation', 'Panels, inverters and batteries.', ''], ['AC installation & service', 'Install, clean and repair.', 60], ['Safety inspections', 'Certificates for landlords and buyers.', 120]],
    sec: 'hero services about stats testimonials hours faq contact', st: 'bold corporate modern', p: ['#f59e0b,#111827', '#2563eb,#fde047', '#16a34a,#0f172a'],
    q: [['Are you certified?', 'Yes, all our electricians are certified and insured.'], ['Do you install solar?', 'Yes, from design to installation and after-care.']],
    c: 'Book an electrician', g: '', x: [['2,000+', 'jobs done'], ['Same day', 'repairs'], ['100%', 'certified']] });

  T('cleaning', { f: 'trades', i: 'sparkle', k: 'cleaning,cleaner,cleaners,cleaning service,cleaning company,maid,maids,housekeeping,janitorial,deep clean,carpet cleaning,laundry,dry cleaning,dry cleaner,pest control,limpieza,ménage,nettoyage,تنظيف,सफाई,صفائی',
    n: ['Sparkle Clean Co.', 'FreshNest Cleaning', 'Pristine Home Services', 'ShineRight Cleaners'], h: ['A spotless home without lifting a finger', 'Cleaning you can count on'],
    s: '{name}{in} offers regular, deep and move-out cleaning by trusted, vetted cleaners.',
    a: '{name} sends the same friendly, background-checked cleaners every time. We bring eco-friendly products, follow your checklist and are not happy until you are.',
    m: ['services', 'Services'], it: [['Regular cleaning', 'Weekly or fortnightly visits.', 25], ['Deep cleaning', 'Top-to-bottom clean, inside cupboards too.', 120], ['Move-in / move-out', 'Get your deposit back.', 150], ['Office cleaning', 'Early morning or evening.', ''], ['Carpet & sofa cleaning', 'Steam cleaning that removes stains.', 60], ['Window cleaning', 'Inside and out.', 40]],
    sec: 'hero services about process pricing testimonials faq contact', st: 'modern playful corporate', p: ['#0ea5e9,#a3e635', '#14b8a6,#f472b6', '#2563eb,#fde047'],
    q: [['Do I need to be home?', 'No. Many clients give us a key or door code.'], ['Do you bring supplies?', 'Yes, we bring all products and equipment.']],
    c: 'Get a quote', g: '', x: [['5,000+', 'homes cleaned'], ['4.9★', 'rating'], ['100%', 'satisfaction guarantee']] });

  T('cardealer', { f: 'auto', i: 'car', k: 'car dealer,car dealership,dealership,used cars,new cars,cars for sale,car sales,auto sales,motors,showroom,car rental,rent a car,car hire,bikes for sale,motorcycle dealer,concesionario,coches,voitures d\'occasion,concessionnaire,معرض سيارات,कार डीलर,کار ڈیلر,گاڑیاں',
    n: ['Prime Motors', 'Velocity Auto Sales', 'Trusted Cars', 'Metro Motors'], h: ['Quality cars, honest prices', 'Drive away happy'],
    s: 'Inspected used and new cars at {name}{in}. Finance options, trade-ins and test drives available.',
    a: '{name} sells only cars we would drive ourselves. Every car is inspected, serviced and comes with a full history and warranty, and our team will never pressure you.',
    m: ['products', 'Cars for sale'], it: [['Compact hatchback', '2021 · 32,000 km · automatic', 14500], ['Family SUV', '2020 · 45,000 km · 7 seats', 26900], ['Executive sedan', '2022 · 18,000 km · leather', 32500], ['City car', '2019 · 50,000 km · great on fuel', 9800], ['Pickup truck', '2021 · 40,000 km · 4x4', 29900], ['Electric hatchback', '2023 · 9,000 km · 400 km range', 27500]],
    sec: 'hero products services about testimonials faq hours contact', st: 'bold corporate modern', p: ['#b91c1c,#111827', '#1e40af,#e5e7eb', '#111827,#f59e0b'],
    q: [['Do you offer finance?', 'Yes, we work with several lenders to find a monthly payment that suits you.'], ['Do you accept trade-ins?', 'Yes, get a free valuation for your current car.']],
    c: 'Book a test drive', g: '', x: [['150+', 'cars in stock'], ['12-month', 'warranty'], ['4.8★', 'reviews']] });

  T('mechanic', { f: 'auto', i: 'wrench', k: 'mechanic,mechanics,auto repair,car repair,garage,workshop,car service,servicing,tyres,tires,tyre shop,car wash,detailing,bodyshop,body shop,auto workshop,mistri,mechanic shop,taller mecánico,garage automobile,ميكانيكي,मैकेनिक,مکینک,ورکشاپ',
    n: ['Precision Auto Care', 'Gearhead Garage', 'QuickFix Motors', 'Ace Auto Repair'], h: ['Honest car repairs, done right the first time', 'Keep your car running like new'],
    s: 'Servicing, repairs, diagnostics and tyres at {name}{in}. Clear quotes before we start.',
    a: '{name} is an independent garage with experienced mechanics and modern diagnostic tools. We explain what your car needs, what can wait, and what it will cost, with no surprises.',
    m: ['services', 'Services'], it: [['Full service', 'Oil, filters, fluids and 50-point check.', 120], ['Diagnostics', 'Find warning-light faults fast.', 45], ['Brakes', 'Pads, discs and fluid.', 90], ['Tyres', 'Supply, fitting and balancing.', ''], ['AC re-gas', 'Cold air again.', 60], ['Car wash & detailing', 'Inside and out.', 35]],
    sec: 'hero services about stats testimonials hours faq contact', st: 'bold corporate minimal', p: ['#dc2626,#1f2937', '#ea580c,#111827', '#2563eb,#facc15'],
    q: [['Can I wait while you work?', 'Yes, we have a waiting area with Wi-Fi and coffee.'], ['Do you guarantee repairs?', 'All repairs come with a 12-month parts and labour guarantee.']],
    c: 'Book a service', g: '', x: [['15', 'years fixing cars'], ['10k+', 'cars serviced'], ['12-month', 'guarantee']] });

  T('phonerepair', { f: 'auto', i: 'mobile', k: 'phone repair,mobile repair,mobile phone repair,cell phone repair,iphone repair,screen repair,laptop repair,computer repair,pc repair,electronics repair,mobile shop,mobile accessories,reparación de móviles,réparation téléphone,تصليح جوالات,मोबाइल रिपेयर,موبائل ریپئر,موبائل',
    n: ['FixIt Fast Mobile', 'Phone Doctor', 'iCare Repairs', 'QuickScreen Repair'], h: ['Cracked screen? Fixed in 30 minutes.', 'Fast, affordable phone and laptop repairs'],
    s: 'Screen, battery, charging port and water damage repairs at {name}{in}. Most repairs done while you wait.',
    a: '{name} repairs phones, tablets and laptops of all major brands. We use quality parts, give a warranty on every repair and never charge if we cannot fix it.',
    m: ['services', 'Repairs & prices'], it: [['Screen replacement', 'Most models done in 30–60 minutes.', 59], ['Battery replacement', 'Like-new battery life.', 39], ['Charging port repair', 'Charge properly again.', 35], ['Water damage', 'Free diagnosis, careful cleaning.', 49], ['Laptop repair', 'Screens, keyboards, upgrades.', ''], ['Data recovery', 'Get your photos back.', '']],
    sec: 'hero services about process testimonials hours faq contact', st: 'modern bold corporate', p: ['#2563eb,#22c55e', '#7c3aed,#facc15', '#0f172a,#38bdf8'],
    q: [['How long does a repair take?', 'Most screen and battery repairs take under an hour.'], ['Is there a warranty?', 'Yes, 6 months on parts and labour.']],
    c: 'Get a repair quote', g: '', x: [['30 min', 'average repair'], ['6-month', 'warranty'], ['25k+', 'devices fixed']] });

  T('musician', { f: 'entertainment', i: 'music', k: 'musician,band,singer,rapper,dj,artist music,music artist,songwriter,producer,orchestra,choir,qawwali,qawwal,live music,concerts,album,músico,banda,cantante,musicien,groupe,موسيقي,संगीतकार,गायक,گلوکار,موسیقار',
    n: ['The Night Owls', 'Luna Vega', 'Echo Valley', 'DJ Nova'], h: ['{name}', 'New music out now'],
    s: 'Listen, watch and catch {name} live. New single out now on all platforms.',
    a: '{name} makes music that feels like a late-night drive with the windows down. After years of playing small clubs, we have toured widely and released two albums, and we are just getting started.',
    m: ['schedule', 'Tour dates'], it: [['City Hall Arena', 'Fri 14 March', 'Doors 7 pm · tickets available'], ['The Blue Room', 'Sat 22 March', 'Acoustic night · limited seats'], ['Summer Sound Festival', 'Sun 6 April', 'Main stage, 8 pm'], ['Riverside Club', 'Fri 18 April', 'Album launch party']],
    sec: 'hero about schedule gallery newsletter contact', st: 'bold minimal playful', p: ['#e11d48,#0f172a', '#7c3aed,#facc15', '#111111,#22d3ee'],
    q: [], c: 'Listen now', g: 'Live on stage|In the studio|Tour bus|Album shoot|Crowd|Backstage', x: [] });

  T('podcast', { f: 'entertainment', i: 'mic', k: 'podcast,podcasts,podcaster,radio show,talk show,episodes,youtube channel,youtuber,content creator,influencer,streamer,twitch,podcast en español,پوڈکاسٹ,पॉडकास्ट,بودكاست',
    n: ['The Curious Hour', 'Off the Record', 'Small Talk Big Ideas', 'The Long Walk'], h: ['{name}', 'Honest conversations with interesting people'],
    s: 'A weekly show about ideas, work and life. Listen on all major podcast apps.',
    a: '{name} is hosted by two friends who ask the questions you actually want answered. Every week we talk with a guest about their journey, their mistakes and what they learned.',
    m: ['episodes', 'Latest episodes'], it: [['Ep. 48 · Starting over at 40', '52 min', 'A chef turned software developer shares how she changed careers.'], ['Ep. 47 · The science of sleep', '45 min', 'Simple, research-backed tips for better rest.'], ['Ep. 46 · Building a small business', '58 min', 'From market stall to three shops.'], ['Ep. 45 · Learning in public', '41 min', 'Why sharing your progress speeds it up.']],
    sec: 'hero episodes about team newsletter contact', st: 'bold modern playful', p: ['#7c3aed,#f97316', '#0f172a,#facc15', '#be123c,#fbbf24'],
    q: [], c: 'Listen now', g: '', x: [['48', 'episodes'], ['200k+', 'listens'], ['4.9★', 'rating']] });

  T('game', { f: 'tech', i: 'game', k: 'game,video game,indie game,mobile game,gaming,esports,gaming clan,game studio,steam game,juego,videojuego,jeu vidéo,لعبة,गेम,گیم',
    n: ['Starfall Odyssey', 'Pixel Quest', 'Neon Drift', 'Kingdom of Ash'], h: ['{name}', 'An adventure like no other'],
    s: 'Explore, fight and build your legend. {name} is coming to PC, console and mobile.',
    a: '{name} is made by a small independent studio that loves games with heart. Hand-drawn worlds, a moving story and tight controls, with no pay-to-win, ever.',
    m: ['features', 'Game features'], it: [['Huge open world', 'Five regions to explore, each with secrets.', ''], ['Deep combat', 'Easy to learn, hard to master.', ''], ['Co-op multiplayer', 'Play with up to four friends.', ''], ['Original soundtrack', 'An orchestral score you will hum for days.', ''], ['Build & craft', 'Create your base and gear.', ''], ['Fair play', 'No pay-to-win, ever.', '']],
    sec: 'hero features gallery about faq newsletter', st: 'bold playful modern', p: ['#7c3aed,#22d3ee', '#dc2626,#facc15', '#0f172a,#a3e635'],
    q: [['When does it release?', 'Join the newsletter to hear first about release dates and beta access.'], ['Which platforms?', 'PC first, then consoles and mobile.']],
    c: 'Wishlist now', g: 'The world|Boss battles|Co-op mode|Crafting|Cities|Night sky', x: [] });

  T('nonprofit', { f: 'community', i: 'heart', k: 'nonprofit,non-profit,charity,charitable,ngo,foundation,trust,welfare,volunteer,volunteers,donate,donation,fundraiser,fundraising,community group,mosque,masjid,church,temple,gurdwara,relief,orphanage,animal rescue,ong,organización benéfica,association caritative,جمعية خيرية,चैरिटी,एनजीओ,فلاحی,خیراتی,ٹرسٹ',
    n: ['Hope Bridge Foundation', 'Helping Hands Trust', 'Brighter Days Charity', 'Open Door Community'], h: ['Together we can change lives', 'Small acts, big difference'],
    s: '{name}{in} provides food, education and support to families in need. Join us as a donor or volunteer.',
    a: '{name} was started by local volunteers who saw neighbours struggling and decided to help. Today we run food drives, school support and health camps, and every donation goes directly to the people we serve.',
    m: ['services', 'Our programmes'], it: [['Food support', 'Monthly food packs for families in need.', ''], ['Education', 'School supplies, fees and tutoring for children.', ''], ['Health camps', 'Free check-ups and medicines.', ''], ['Clean water', 'Wells and filters for villages.', ''], ['Emergency relief', 'Fast help after floods and disasters.', ''], ['Volunteer network', 'People giving their time and skills.', '']],
    sec: 'hero about stats services gallery testimonials cta faq contact', st: 'warm modern corporate', p: ['#15803d,#facc15', '#0369a1,#fb923c', '#be123c,#fde68a'],
    q: [['How is my donation used?', 'Every donation goes to our programmes; we publish a yearly report of where money goes.'], ['How can I volunteer?', 'Fill in the contact form and we will invite you to our next volunteer day.']],
    c: 'Donate now', g: 'Food drive|Classroom|Health camp|Volunteers|Clean water|Smiles', x: [['12,000', 'families helped'], ['300', 'volunteers'], ['95%', 'goes to programmes']] });

  T('petshop', { f: 'retail', i: 'paw', k: 'pet shop,pet store,pets,pet supplies,dog,dogs,cat,cats,pet grooming,dog grooming,groomer,dog walker,dog walking,pet sitter,pet sitting,kennel,cattery,aquarium,tienda de mascotas,animalerie,متجر حيوانات,पेट शॉप,پالتو,pet care',
    n: ['Happy Paws', 'Whisker & Wag', 'The Pet Pantry', 'Furry Friends Co.'], h: ['Everything your pet loves', 'Happy pets, happy homes'],
    s: 'Food, toys, grooming and care for dogs, cats and small pets at {name}{in}.',
    a: '{name} is run by lifelong animal lovers. We stock healthy food and safe toys, give honest advice, and our gentle groomers treat every pet like their own.',
    m: ['services', 'Shop & services'], it: [['Premium dog food', 'Healthy recipes for every age.', 35], ['Cat food & treats', 'Grain-free and vet-approved.', 22], ['Dog grooming', 'Bath, cut, nails and ears.', 40], ['Toys & accessories', 'Leads, beds, bowls and more.', ''], ['Pet sitting', 'Care while you are away.', 25], ['Aquarium supplies', 'Fish, tanks and plants.', '']],
    sec: 'hero services about gallery testimonials hours faq contact', st: 'playful warm modern', p: ['#ea580c,#22c55e', '#0ea5e9,#f472b6', '#7c3aed,#facc15'],
    q: [['Do I need to book grooming?', 'Yes, please book grooming at least a few days ahead.'], ['Do you deliver pet food?', 'Yes, free local delivery on larger orders.']],
    c: 'Book grooming', g: 'Grooming day|Happy dogs|Cat corner|Toys|Treats|Our team', x: [['3,000+', 'happy pets'], ['4.9★', 'rating'], ['7 days', 'a week']] });

  T('vet', { f: 'health', i: 'paw', k: 'vet,vets,veterinary,veterinarian,animal hospital,animal clinic,pet clinic,pet hospital,veterinaria,vétérinaire,clinique vétérinaire,طبيب بيطري,पशु चिकित्सक,ویٹرنری,جانوروں کا ڈاکٹر',
    n: ['Gentle Paws Vet Clinic', 'Riverside Animal Hospital', 'Healthy Tails Veterinary', 'Ark Animal Clinic'], h: ['Caring for the pets you love', 'Expert, gentle care for every animal'],
    s: 'Check-ups, vaccinations, surgery and emergency care at {name}{in}.',
    a: 'At {name}, our vets and nurses treat every animal with patience and kindness. We explain treatment options clearly and give honest advice on costs.',
    m: ['services', 'Services'], it: [['Wellness check-ups', 'Full health check and advice.', 45], ['Vaccinations', 'Puppy, kitten and boosters.', 35], ['Dental care', 'Cleaning and treatment.', 120], ['Surgery', 'Spay, neuter and other procedures.', ''], ['Microchipping', 'Quick and safe.', 25], ['Emergency care', 'Urgent help when it matters.', '']],
    sec: 'hero services about team testimonials hours faq contact', st: 'modern corporate playful', p: ['#0d9488,#fbbf24', '#2563eb,#a7f3d0', '#16a34a,#f9a8d4'],
    q: [['What if my pet has an emergency?', 'Call us right away. Outside our hours, contact your nearest emergency animal hospital.'], ['Do you see exotic pets?', 'We see rabbits, birds and small mammals; please call to check.']],
    c: 'Book a visit', g: '', x: [['20', 'years caring'], ['8', 'vets & nurses'], ['15k+', 'pets treated']] });

  T('florist', { f: 'retail', i: 'flower', k: 'florist,florists,flower shop,flowers,flower delivery,bouquet,bouquets,floral,floral design,plants,plant shop,nursery plants,garden centre,garden center,floristería,fleuriste,محل زهور,फूलों की दुकान,پھول,پھولوں کی دکان',
    n: ['Petal & Stem', 'Wild Bloom Florist', 'The Flower Room', 'Rosewood Flowers'], h: ['Fresh flowers for every moment', 'Say it with flowers'],
    s: 'Hand-tied bouquets, wedding flowers and same-day delivery from {name}{in}.',
    a: '{name} is an independent florist. We buy fresh flowers several times a week and arrange every bouquet by hand, so no two are ever the same.',
    m: ['products', 'Bouquets'], it: [['Seasonal bouquet', 'Florist\'s choice of the freshest blooms.', 35], ['Classic red roses', 'A dozen long-stem roses.', 55], ['Pastel dream', 'Soft pinks, creams and greenery.', 45], ['Potted orchid', 'Long-lasting and elegant.', 40], ['Sympathy flowers', 'Calm whites and greens.', 50], ['Wedding flowers', 'Bridal bouquets and venue styling.', '']],
    sec: 'hero products about gallery testimonials faq contact', st: 'elegant playful warm', p: ['#be185d,#86efac', '#7e3a6b,#fcd34d', '#15803d,#f9a8d4'],
    q: [['Do you deliver the same day?', 'Yes, for orders placed before 1 pm.'], ['Can I add a message?', 'Yes, every order includes a free handwritten card.']],
    c: 'Order flowers', g: 'Bouquets|Roses|Wedding flowers|Our shop|Plants|Gift boxes', x: [['Same day', 'delivery'], ['100%', 'hand-tied'], ['4.9★', 'rating']] });

  T('fashion', { f: 'retail', i: 'shirt', k: 'fashion,clothing,clothes,apparel,boutique clothing,fashion brand,streetwear,tailor,tailoring,darzi,dresses,abaya,hijab,saree,sari,kurta,shalwar kameez,lawn suits,menswear,womenswear,kids clothes,shoes,footwear,ropa,moda,vêtements,mode,أزياء,ملابس,कपड़े,फैशन,کپڑے,فیشن,درزی',
    n: ['Thread & Co.', 'Noor Couture', 'Urban Loom', 'Maison Lila'], h: ['Wear what feels like you', 'New season, new favourites'],
    s: 'Discover the new collection at {name}{in}. Quality fabrics, timeless cuts and easy returns.',
    a: '{name} designs clothes that look good and last. We work with skilled tailors, choose comfortable, quality fabrics and make small batches, so you will not see your outfit everywhere.',
    m: ['products', 'New collection'], it: [['Linen summer dress', 'Breathable linen · 4 colours', 69], ['Classic white shirt', 'Crisp cotton, tailored fit', 45], ['Embroidered kurta', 'Hand embroidery, soft cotton', 55], ['Everyday trousers', 'Stretch comfort, smart look', 50], ['Silk scarf', 'Hand-printed pattern', 30], ['Made-to-measure', 'Tailored to your size', '']],
    sec: 'hero products about gallery testimonials faq newsletter contact', st: 'elegant minimal bold', p: ['#111111,#d4a373', '#7c2d3b,#f3e9d2', '#1e3a8a,#f9a8d4'],
    q: [['How do I find my size?', 'Each product has a size guide. Message us and we will help.'], ['Do you offer returns?', 'Yes, free returns within 14 days on unworn items.']],
    c: 'Shop the collection', g: 'New season|Details|Studio|Street style|Fabrics|Lookbook', x: [] });

  T('jewellery', { f: 'retail', i: 'gem', k: 'jewellery,jewelry,jeweller,jeweler,jewellers,gold jewellery,diamond,diamonds,rings,necklace,earrings,bracelet,engagement rings,silver jewellery,watches,sunar,zevar,joyería,bijouterie,joaillerie,مجوهرات,ज्वेलरी,गहने,زیورات,جیولری',
    n: ['Aurelia Jewels', 'Golden Thread Jewellers', 'Lumière Fine Jewellery', 'Noor Gold House'], h: ['Timeless pieces for unforgettable moments', 'Crafted to be treasured'],
    s: 'Fine gold, silver and diamond jewellery from {name}{in}. Custom designs and lifetime care.',
    a: 'For years {name} has crafted jewellery with care and honesty. Every piece is hallmarked, every stone is certified, and our designers can turn your idea into a one-of-a-kind piece.',
    m: ['products', 'Collections'], it: [['Solitaire engagement ring', 'Certified diamond, 18k gold', 1450], ['Gold bangle set', '22k gold, hand-finished', 980], ['Pearl drop earrings', 'Freshwater pearls, silver', 120], ['Name necklace', 'Personalised in gold or silver', 95], ['Tennis bracelet', 'Lab-grown diamonds', 650], ['Custom design', 'Your idea, made real', '']],
    sec: 'hero products about gallery testimonials faq contact', st: 'elegant minimal warm', p: ['#a16207,#1c1917', '#1e293b,#d4af37', '#7c2d3b,#e9c46a'],
    q: [['Is your gold hallmarked?', 'Yes, every gold piece is hallmarked and comes with a certificate.'], ['Can you resize rings?', 'Yes, resizing is free within 30 days.']],
    c: 'View collections', g: 'Rings|Bridal sets|Necklaces|Earrings|Workshop|Gift boxes', x: [['30', 'years of craft'], ['100%', 'certified stones'], ['Lifetime', 'cleaning & care']] });

  T('comingsoon', { f: 'tech', i: 'rocket', k: 'coming soon,launching soon,launch soon,under construction,waitlist,wait list,pre-launch,prelaunch,teaser,próximamente,bientôt,قريبا,जल्द आ रहा है,جلد آرہا ہے',
    n: ['Nova', 'Lumen', 'Orbit', 'Kindle & Co.'], h: ['Something new is coming', '{name} is almost here'],
    s: 'We are putting the finishing touches on {name}. Join the list and be the first to know when we launch.',
    a: '{name} is being built with care. Sign up to get early access, launch news and a little thank-you gift.',
    m: ['features', 'What to expect'], it: [['Early access', 'Be first in line on launch day.', ''], ['Launch offer', 'A special price for early supporters.', ''], ['Behind the scenes', 'Updates as we build.', '']],
    sec: 'hero countdown features newsletter', st: 'bold minimal modern', p: ['#7c3aed,#f472b6', '#0f172a,#22d3ee', '#ea580c,#111827'],
    q: [], c: 'Notify me', g: '', x: [] });

  T('personal', { f: 'personal', i: 'user', k: 'personal website,personal homepage,personal page,about me,my website,my own website,homepage,personal site,link in bio,bio page,mi página personal,site personnel,موقع شخصي,पर्सनल वेबसाइट,ذاتی ویب سائٹ,meri website',
    n: ['Sam Taylor', 'Zara Ahmed', 'Lucas Martin', 'Ana Silva'], h: ['Hi, I\'m {name}', 'Hello, nice to meet you'],
    s: 'Welcome to my corner of the internet. Here you can find out what I do, what I love and how to reach me.',
    a: 'I\'m {name}{in}. I love learning new things, meeting interesting people and working on projects that make life a bit better. This site is where I share my work, my interests and ways to get in touch.',
    m: ['features', 'What I do'], it: [['Projects', 'Things I have built and am building.', ''], ['Writing', 'Notes and ideas I want to share.', ''], ['Speaking', 'Talks and workshops.', ''], ['Volunteering', 'Causes I care about.', '']],
    sec: 'hero about features gallery contact', st: 'minimal playful elegant', p: ['#2563eb,#f59e0b', '#0f766e,#f472b6', '#7c3aed,#34d399'],
    q: [], c: 'Get in touch', g: 'Travels|Projects|Weekends|Favourite places|Books|Friends', x: [] });

  T('business', { f: 'professional', i: 'briefcase', k: 'business,company,firm,services,small business,local business,enterprise,startup business,corporate,trading,import export,manufacturer,factory,wholesale,distributor,logistics,courier,security services,printing,events company,catering,caterer,empresa,negocio,entreprise,شركة,कंपनी,व्यापार,کمپنی,کاروبار,karobar',
    n: ['Summit Solutions', 'BluePeak Services', 'Northgate Group', 'Evergreen Trading'], h: ['Reliable service, real results', 'Helping our customers grow since day one'],
    s: '{name}{in} delivers dependable products and services with a personal touch.',
    a: '{name} is built on simple values: do great work, keep our promises and treat every customer fairly. Our experienced team works closely with you to understand what you need and deliver it on time.',
    m: ['services', 'Our services'], it: [['Consultation', 'We listen first and recommend what fits.', ''], ['Tailored solutions', 'Plans built around your needs.', ''], ['Fast delivery', 'On time, every time.', ''], ['Ongoing support', 'Here when you need us.', ''], ['Quality guarantee', 'We stand behind our work.', ''], ['Fair pricing', 'Clear quotes, no hidden fees.', '']],
    sec: 'hero about services stats process testimonials faq contact', st: 'corporate modern minimal', p: ['#1d4ed8,#f59e0b', '#0f766e,#fbbf24', '#334155,#22c55e'],
    q: [['How do I get a quote?', 'Send us a message with what you need and we will reply within one working day.'], ['Which areas do you serve?', 'We serve local customers and can work remotely with clients anywhere.']],
    c: 'Get a quote', g: 'Our team|At work|Projects|Customers|Office|Quality', x: [['10+', 'years in business'], ['500+', 'happy customers'], ['24h', 'reply time']] });

  // Price multipliers from a US-dollar style base to other currencies.
  var CURR = { '$': [1, 1], 'US$': [1, 1], '€': [0.92, 1], '£': [0.8, 1], 'Rs': [280, 50], 'PKR': [280, 50], '₹': [83, 10], 'INR': [83, 10], 'AED': [3.67, 5], 'SAR': [3.75, 5], 'QAR': [3.64, 5], 'KWD': [0.31, 1], 'Rp': [16000, 1000], 'R$': [5, 1], 'MX$': [17, 5], 'NGN': [1500, 500], '₦': [1500, 500], 'KES': [130, 50], 'ZAR': [18, 5], 'R': [18, 5], 'BDT': [118, 10], '৳': [118, 10], '¥': [150, 100], 'CA$': [1.36, 1], 'A$': [1.5, 1], 'TL': [33, 10], '₺': [33, 10], 'EGP': [48, 5], 'MAD': [10, 5], 'PHP': [57, 10], '₱': [57, 10], 'RM': [4.7, 1], 'LKR': [300, 50], 'NPR': [133, 10] };

  // ---------- words in each language ----------
  var L = {};
  L.en = {
    dir: 'ltr', name: 'English',
    nav: { home: 'Home', about: 'About', services: 'Services', menu: 'Menu', products: 'Shop', portfolio: 'Work', pricing: 'Pricing', features: 'Features', process: 'How it works', gallery: 'Gallery', testimonials: 'Reviews', team: 'Team', faq: 'FAQ', hours: 'Hours', contact: 'Contact', schedule: 'Schedule', experience: 'Experience', skills: 'Skills', posts: 'Blog', episodes: 'Episodes', newsletter: 'Newsletter', rsvp: 'RSVP', countdown: 'Countdown', stats: 'Numbers', location: 'Location', cta: 'Start', custom: 'More' },
    t: { aboutUs: 'About us', aboutMe: 'About me', gallery: 'Gallery', testimonials: 'What people say', team: 'Meet the team', faq: 'Frequently asked questions', hours: 'Opening hours', contact: 'Get in touch', pricing: 'Simple, honest pricing', process: 'How it works', skills: 'Skills & tools', newsletter: 'Stay in the loop', countdown: 'Counting down', rsvp: 'Will you join us?', location: 'Find us', features: 'Features', menu: 'Menu', services: 'Services', products: 'Products', portfolio: 'Selected work', schedule: 'Schedule', experience: 'Experience', posts: 'Latest posts', episodes: 'Latest episodes', stats: 'In numbers' },
    b: { contact: 'Contact us', call: 'Call us', send: 'Send message', directions: 'Get directions', wa: 'Chat on WhatsApp', subscribe: 'Subscribe', more: 'Learn more', book: 'Book now', choose: 'Choose plan', order: 'Order', read: 'Read more', listen: 'Listen', view: 'View project', rsvp: 'Send RSVP' },
    f: { name: 'Your name', email: 'Email address', phone: 'Phone (optional)', msg: 'Your message', guests: 'Number of guests', attend: 'Will you attend?', yes: 'Yes, I will be there', no: 'Sorry, I can\'t make it' },
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], closed: 'Closed', everyday: 'Every day',
    m: { rights: 'All rights reserved.', toggle: 'Switch between light and dark mode', menuOpen: 'Open menu', skip: 'Skip to content', popular: 'Most popular', d: 'days', h: 'hours', mi: 'min', s: 'sec', emailL: 'Email', phoneL: 'Phone', addressL: 'Address', ask: 'Ask for price', mailNote: 'Sending opens your email app with your message ready to go.', nlText: 'Get news and offers in your inbox. No spam, unsubscribe any time.', perMonth: '/month', from: 'From', free: 'Free', hereToHelp: 'We usually reply within one working day.', ctaTitle: 'Ready when you are', ctaText: 'Get in touch with {name} today and we will get back to you quickly.', since: 'Proudly serving our customers', whatsappHello: 'Hello! I found your website and have a question.', launched: 'We are live!', inquiry: 'Website enquiry', cityLine: 'Based in {city}' },
    steps: [['Tell us what you need', 'Send a message or call. We listen and ask the right questions.'], ['Get a clear plan', 'You receive a simple plan and an honest price, with no hidden extras.'], ['Relax, we deliver', 'We get to work and keep you updated until the job is done.']],
    stepsTech: [['Sign up free', 'Create your account in less than a minute.'], ['Set it up your way', 'Import your data and invite your team.'], ['Get more done', 'Watch busywork disappear and results improve.']],
    plans: ['Starter', 'Standard', 'Premium'], planExtra: ['Friendly support', 'Priority support', 'Free consultation', 'Everything included'],
    faqGen: [['How can I contact you?', 'Use the contact form, email or phone below. We reply as soon as we can.'], ['Where are you based?', 'See the contact section for our address and a map link.']],
    stats: [['10+', 'years of experience'], ['1,000+', 'happy customers'], ['4.9', 'average rating']],
    teamRoles: ['Founder', 'Manager', 'Specialist'],
    gallery: ['Our work', 'Behind the scenes', 'Happy customers', 'Details', 'Our place', 'Favourites'],
    skills: ['Communication', 'Problem solving', 'Teamwork', 'Planning', 'Creativity', 'Attention to detail']
  };
  L.es = {
    dir: 'ltr', name: 'Español',
    nav: { home: 'Inicio', about: 'Nosotros', services: 'Servicios', menu: 'Menú', products: 'Tienda', portfolio: 'Trabajos', pricing: 'Precios', features: 'Ventajas', process: 'Cómo funciona', gallery: 'Galería', testimonials: 'Opiniones', team: 'Equipo', faq: 'Preguntas', hours: 'Horario', contact: 'Contacto', schedule: 'Programa', experience: 'Experiencia', skills: 'Habilidades', posts: 'Blog', episodes: 'Episodios', newsletter: 'Boletín', rsvp: 'Confirmar', countdown: 'Cuenta atrás', stats: 'Cifras', location: 'Ubicación', cta: 'Empezar', custom: 'Más' },
    t: { aboutUs: 'Sobre nosotros', aboutMe: 'Sobre mí', gallery: 'Galería', testimonials: 'Lo que dicen de nosotros', team: 'Nuestro equipo', faq: 'Preguntas frecuentes', hours: 'Horario', contact: 'Contáctanos', pricing: 'Precios claros', process: 'Cómo funciona', skills: 'Habilidades', newsletter: 'Mantente al día', countdown: 'Cuenta atrás', rsvp: '¿Nos acompañas?', location: 'Dónde estamos', features: 'Ventajas', menu: 'Nuestro menú', services: 'Nuestros servicios', products: 'Productos', portfolio: 'Trabajos destacados', schedule: 'Programa', experience: 'Experiencia', posts: 'Últimas entradas', episodes: 'Últimos episodios', stats: 'En cifras' },
    b: { contact: 'Contáctanos', call: 'Llámanos', send: 'Enviar mensaje', directions: 'Cómo llegar', wa: 'Escríbenos por WhatsApp', subscribe: 'Suscribirme', more: 'Saber más', book: 'Reservar', choose: 'Elegir plan', order: 'Pedir', read: 'Leer más', listen: 'Escuchar', view: 'Ver proyecto', rsvp: 'Confirmar asistencia' },
    f: { name: 'Tu nombre', email: 'Correo electrónico', phone: 'Teléfono (opcional)', msg: 'Tu mensaje', guests: 'Número de invitados', attend: '¿Asistirás?', yes: 'Sí, allí estaré', no: 'Lo siento, no podré ir' },
    days: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'], closed: 'Cerrado', everyday: 'Todos los días',
    m: { rights: 'Todos los derechos reservados.', toggle: 'Cambiar entre modo claro y oscuro', menuOpen: 'Abrir menú', skip: 'Saltar al contenido', popular: 'El más elegido', d: 'días', h: 'horas', mi: 'min', s: 'seg', emailL: 'Correo', phoneL: 'Teléfono', addressL: 'Dirección', ask: 'Consultar precio', mailNote: 'Al enviar se abrirá tu aplicación de correo con el mensaje listo.', nlText: 'Recibe novedades y ofertas en tu correo. Sin spam.', perMonth: '/mes', from: 'Desde', free: 'Gratis', hereToHelp: 'Normalmente respondemos en un día laborable.', ctaTitle: 'Cuando tú quieras', ctaText: 'Escribe hoy a {name} y te responderemos enseguida.', since: 'Al servicio de nuestros clientes', whatsappHello: '¡Hola! Vi su página web y tengo una pregunta.', launched: '¡Ya estamos aquí!', inquiry: 'Consulta desde la web', cityLine: 'En {city}' },
    steps: [['Cuéntanos qué necesitas', 'Escríbenos o llámanos. Te escuchamos con atención.'], ['Recibe un plan claro', 'Un plan sencillo y un precio honesto, sin sorpresas.'], ['Nosotros nos encargamos', 'Trabajamos y te mantenemos informado hasta terminar.']],
    plans: ['Básico', 'Estándar', 'Premium'], planExtra: ['Atención amable', 'Soporte prioritario', 'Consulta gratuita', 'Todo incluido'],
    faqGen: [['¿Cómo puedo contactaros?', 'Usa el formulario, el correo o el teléfono. Respondemos lo antes posible.'], ['¿Dónde estáis?', 'En la sección de contacto tienes la dirección y un enlace al mapa.'], ['¿Cuánto cuesta?', 'Los precios aparecen arriba. Para un presupuesto a medida, escríbenos.']],
    stats: [['10+', 'años de experiencia'], ['1.000+', 'clientes felices'], ['4,9', 'valoración media']],
    teamRoles: ['Fundador/a', 'Gerente', 'Especialista'],
    gallery: ['Nuestro trabajo', 'Entre bastidores', 'Clientes felices', 'Detalles', 'Nuestro local', 'Favoritos'],
    quotes: ['Un trato excelente y un resultado perfecto. ¡Volveremos!', '{name} superó todas nuestras expectativas.', 'Profesionales, amables y con precios justos.', 'Lo recomiendo a todo el mundo.'],
    names: ['Lucía G.', 'Carlos M.', 'Sofía R.', 'Javier P.', 'Valentina L.', 'Diego H.', 'Elena S.', 'Mateo F.'],
    team: ['Ana Torres', 'Pablo Ruiz', 'Marta Gil', 'Andrés Vega'],
    skills: ['Comunicación', 'Resolución de problemas', 'Trabajo en equipo', 'Organización', 'Creatividad', 'Atención al detalle']
  };
  L.fr = {
    dir: 'ltr', name: 'Français',
    nav: { home: 'Accueil', about: 'À propos', services: 'Services', menu: 'Carte', products: 'Boutique', portfolio: 'Réalisations', pricing: 'Tarifs', features: 'Atouts', process: 'Comment ça marche', gallery: 'Galerie', testimonials: 'Avis', team: 'Équipe', faq: 'FAQ', hours: 'Horaires', contact: 'Contact', schedule: 'Programme', experience: 'Expérience', skills: 'Compétences', posts: 'Blog', episodes: 'Épisodes', newsletter: 'Newsletter', rsvp: 'Réponse', countdown: 'Compte à rebours', stats: 'Chiffres', location: 'Accès', cta: 'Commencer', custom: 'Plus' },
    t: { aboutUs: 'Qui sommes-nous', aboutMe: 'À propos de moi', gallery: 'Galerie', testimonials: 'Ils parlent de nous', team: 'Notre équipe', faq: 'Questions fréquentes', hours: 'Horaires d\'ouverture', contact: 'Contactez-nous', pricing: 'Des tarifs clairs', process: 'Comment ça marche', skills: 'Compétences', newsletter: 'Restez informé', countdown: 'Compte à rebours', rsvp: 'Serez-vous des nôtres ?', location: 'Nous trouver', features: 'Nos atouts', menu: 'Notre carte', services: 'Nos services', products: 'Nos produits', portfolio: 'Réalisations', schedule: 'Programme', experience: 'Expérience', posts: 'Derniers articles', episodes: 'Derniers épisodes', stats: 'En chiffres' },
    b: { contact: 'Nous contacter', call: 'Appeler', send: 'Envoyer', directions: 'Itinéraire', wa: 'Écrire sur WhatsApp', subscribe: 'S\'abonner', more: 'En savoir plus', book: 'Réserver', choose: 'Choisir', order: 'Commander', read: 'Lire la suite', listen: 'Écouter', view: 'Voir le projet', rsvp: 'Envoyer ma réponse' },
    f: { name: 'Votre nom', email: 'Adresse e-mail', phone: 'Téléphone (facultatif)', msg: 'Votre message', guests: 'Nombre d\'invités', attend: 'Serez-vous présent ?', yes: 'Oui, je serai là', no: 'Désolé, je ne pourrai pas venir' },
    days: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'], closed: 'Fermé', everyday: 'Tous les jours',
    m: { rights: 'Tous droits réservés.', toggle: 'Basculer entre mode clair et sombre', menuOpen: 'Ouvrir le menu', skip: 'Aller au contenu', popular: 'Le plus choisi', d: 'jours', h: 'heures', mi: 'min', s: 'sec', emailL: 'E-mail', phoneL: 'Téléphone', addressL: 'Adresse', ask: 'Prix sur demande', mailNote: 'L\'envoi ouvre votre messagerie avec le message prêt.', nlText: 'Nouveautés et offres dans votre boîte mail. Sans spam.', perMonth: '/mois', from: 'À partir de', free: 'Gratuit', hereToHelp: 'Nous répondons en général sous un jour ouvré.', ctaTitle: 'Quand vous voulez', ctaText: 'Contactez {name} dès aujourd\'hui, nous vous répondrons vite.', since: 'Au service de nos clients', whatsappHello: 'Bonjour ! J\'ai vu votre site et j\'ai une question.', launched: 'Nous sommes en ligne !', inquiry: 'Demande depuis le site', cityLine: 'À {city}' },
    steps: [['Dites-nous ce qu\'il vous faut', 'Écrivez-nous ou appelez-nous, nous vous écoutons.'], ['Recevez un plan clair', 'Un plan simple et un prix honnête, sans surprise.'], ['On s\'occupe de tout', 'Nous vous tenons informé jusqu\'à la fin.']],
    plans: ['Essentiel', 'Standard', 'Premium'], planExtra: ['Accompagnement', 'Support prioritaire', 'Conseil offert', 'Tout compris'],
    faqGen: [['Comment vous contacter ?', 'Par le formulaire, par e-mail ou par téléphone. Nous répondons vite.'], ['Où êtes-vous situés ?', 'L\'adresse et un lien vers la carte sont dans la section contact.'], ['Quels sont vos tarifs ?', 'Les prix sont indiqués plus haut. Pour un devis, écrivez-nous.']],
    stats: [['10+', 'ans d\'expérience'], ['1 000+', 'clients satisfaits'], ['4,9', 'note moyenne']],
    teamRoles: ['Fondateur·rice', 'Responsable', 'Spécialiste'],
    gallery: ['Notre travail', 'En coulisses', 'Clients heureux', 'Détails', 'Notre lieu', 'Coups de cœur'],
    quotes: ['Accueil chaleureux et travail impeccable. Nous reviendrons !', '{name} a dépassé toutes nos attentes.', 'Professionnels, sympathiques et à des prix justes.', 'Je recommande les yeux fermés.'],
    names: ['Camille D.', 'Lucas M.', 'Chloé B.', 'Hugo L.', 'Inès R.', 'Julien P.', 'Manon T.', 'Karim S.'],
    team: ['Claire Martin', 'Thomas Bernard', 'Sophie Petit', 'Nadia Benali'],
    skills: ['Communication', 'Résolution de problèmes', 'Travail d\'équipe', 'Organisation', 'Créativité', 'Rigueur']
  };
  L.ar = {
    dir: 'rtl', name: 'العربية',
    nav: { home: 'الرئيسية', about: 'من نحن', services: 'الخدمات', menu: 'القائمة', products: 'المتجر', portfolio: 'أعمالنا', pricing: 'الأسعار', features: 'المزايا', process: 'كيف نعمل', gallery: 'الصور', testimonials: 'آراء العملاء', team: 'الفريق', faq: 'الأسئلة', hours: 'المواعيد', contact: 'اتصل بنا', schedule: 'البرنامج', experience: 'الخبرة', skills: 'المهارات', posts: 'المدونة', episodes: 'الحلقات', newsletter: 'النشرة', rsvp: 'تأكيد الحضور', countdown: 'العد التنازلي', stats: 'أرقام', location: 'الموقع', cta: 'ابدأ', custom: 'المزيد' },
    t: { aboutUs: 'من نحن', aboutMe: 'نبذة عني', gallery: 'معرض الصور', testimonials: 'ماذا يقول عملاؤنا', team: 'تعرّف على فريقنا', faq: 'الأسئلة الشائعة', hours: 'ساعات العمل', contact: 'تواصل معنا', pricing: 'أسعار واضحة', process: 'كيف نعمل', skills: 'المهارات', newsletter: 'ابقَ على اطلاع', countdown: 'العد التنازلي', rsvp: 'هل ستنضم إلينا؟', location: 'موقعنا', features: 'المزايا', menu: 'قائمة الطعام', services: 'خدماتنا', products: 'منتجاتنا', portfolio: 'أعمال مختارة', schedule: 'البرنامج', experience: 'الخبرة', posts: 'أحدث المقالات', episodes: 'أحدث الحلقات', stats: 'بالأرقام' },
    b: { contact: 'تواصل معنا', call: 'اتصل بنا', send: 'إرسال', directions: 'الاتجاهات', wa: 'راسلنا على واتساب', subscribe: 'اشترك', more: 'اعرف المزيد', book: 'احجز الآن', choose: 'اختر الباقة', order: 'اطلب', read: 'اقرأ المزيد', listen: 'استمع', view: 'عرض المشروع', rsvp: 'تأكيد' },
    f: { name: 'اسمك', email: 'البريد الإلكتروني', phone: 'الهاتف (اختياري)', msg: 'رسالتك', guests: 'عدد الضيوف', attend: 'هل ستحضر؟', yes: 'نعم، سأحضر', no: 'للأسف لا أستطيع' },
    days: ['الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'], closed: 'مغلق', everyday: 'كل يوم',
    m: { rights: 'جميع الحقوق محفوظة.', toggle: 'التبديل بين الوضع الفاتح والداكن', menuOpen: 'فتح القائمة', skip: 'انتقل إلى المحتوى', popular: 'الأكثر طلبًا', d: 'يوم', h: 'ساعة', mi: 'دقيقة', s: 'ثانية', emailL: 'البريد', phoneL: 'الهاتف', addressL: 'العنوان', ask: 'اسأل عن السعر', mailNote: 'عند الإرسال يفتح تطبيق البريد ورسالتك جاهزة.', nlText: 'احصل على الأخبار والعروض في بريدك. بدون رسائل مزعجة.', perMonth: '/شهريًا', from: 'من', free: 'مجانًا', hereToHelp: 'نرد عادةً خلال يوم عمل واحد.', ctaTitle: 'نحن جاهزون متى شئت', ctaText: 'تواصل مع {name} اليوم وسنرد عليك بسرعة.', since: 'في خدمة عملائنا دائمًا', whatsappHello: 'مرحبًا! رأيت موقعكم ولدي سؤال.', launched: 'انطلقنا!', inquiry: 'استفسار من الموقع', cityLine: 'في {city}' },
    steps: [['أخبرنا بما تحتاجه', 'راسلنا أو اتصل بنا، ونحن نستمع إليك جيدًا.'], ['احصل على خطة واضحة', 'خطة بسيطة وسعر عادل بدون مفاجآت.'], ['اترك الباقي علينا', 'نعمل ونبقيك على اطلاع حتى ننتهي.']],
    plans: ['الأساسية', 'القياسية', 'المميزة'], planExtra: ['دعم ودود', 'دعم بأولوية', 'استشارة مجانية', 'كل شيء مشمول'],
    faqGen: [['كيف أتواصل معكم؟', 'عبر النموذج أو البريد أو الهاتف في الأسفل، ونرد في أسرع وقت.'], ['أين تقعون؟', 'تجد العنوان ورابط الخريطة في قسم التواصل.'], ['كم الأسعار؟', 'الأسعار موضحة أعلاه، ولعرض سعر خاص راسلنا.']],
    stats: [['+10', 'سنوات من الخبرة'], ['+1000', 'عميل سعيد'], ['4.9', 'متوسط التقييم']],
    teamRoles: ['المؤسس', 'المدير', 'أخصائي'],
    gallery: ['أعمالنا', 'خلف الكواليس', 'عملاء سعداء', 'تفاصيل', 'مكاننا', 'المفضلة'],
    quotes: ['خدمة رائعة ونتيجة ممتازة. سنعود بالتأكيد!', '{name} فاق كل توقعاتنا.', 'محترفون ولطفاء وأسعارهم عادلة.', 'أنصح به الجميع.'],
    names: ['سارة م.', 'أحمد ع.', 'ليلى ح.', 'محمد ك.', 'نور س.', 'يوسف ر.'],
    team: ['مريم خالد', 'عمر حسن', 'هدى سالم', 'خالد يوسف'],
    skills: ['التواصل', 'حل المشكلات', 'العمل الجماعي', 'التنظيم', 'الإبداع', 'الدقة']
  };
  L.hi = {
    dir: 'ltr', name: 'हिन्दी',
    nav: { home: 'होम', about: 'हमारे बारे में', services: 'सेवाएँ', menu: 'मेन्यू', products: 'दुकान', portfolio: 'काम', pricing: 'कीमतें', features: 'ख़ूबियाँ', process: 'कैसे काम करता है', gallery: 'गैलरी', testimonials: 'रिव्यू', team: 'टीम', faq: 'सवाल', hours: 'समय', contact: 'संपर्क', schedule: 'कार्यक्रम', experience: 'अनुभव', skills: 'कौशल', posts: 'ब्लॉग', episodes: 'एपिसोड', newsletter: 'न्यूज़लेटर', rsvp: 'आमंत्रण जवाब', countdown: 'उलटी गिनती', stats: 'आंकड़े', location: 'पता', cta: 'शुरू करें', custom: 'और' },
    t: { aboutUs: 'हमारे बारे में', aboutMe: 'मेरे बारे में', gallery: 'गैलरी', testimonials: 'लोग क्या कहते हैं', team: 'हमारी टीम', faq: 'अक्सर पूछे जाने वाले सवाल', hours: 'खुलने का समय', contact: 'संपर्क करें', pricing: 'साफ़ और सही कीमतें', process: 'कैसे काम करता है', skills: 'कौशल', newsletter: 'जुड़े रहें', countdown: 'उलटी गिनती', rsvp: 'क्या आप आएँगे?', location: 'हमें ढूँढें', features: 'ख़ूबियाँ', menu: 'हमारा मेन्यू', services: 'हमारी सेवाएँ', products: 'हमारे प्रोडक्ट', portfolio: 'चुनिंदा काम', schedule: 'कार्यक्रम', experience: 'अनुभव', posts: 'नई पोस्ट', episodes: 'नए एपिसोड', stats: 'आंकड़ों में' },
    b: { contact: 'संपर्क करें', call: 'कॉल करें', send: 'संदेश भेजें', directions: 'रास्ता देखें', wa: 'WhatsApp पर बात करें', subscribe: 'सब्सक्राइब करें', more: 'और जानें', book: 'अभी बुक करें', choose: 'प्लान चुनें', order: 'ऑर्डर करें', read: 'और पढ़ें', listen: 'सुनें', view: 'प्रोजेक्ट देखें', rsvp: 'जवाब भेजें' },
    f: { name: 'आपका नाम', email: 'ईमेल', phone: 'फ़ोन (वैकल्पिक)', msg: 'आपका संदेश', guests: 'मेहमानों की संख्या', attend: 'क्या आप आएँगे?', yes: 'हाँ, मैं आऊँगा/आऊँगी', no: 'माफ़ कीजिए, नहीं आ पाऊँगा/पाऊँगी' },
    days: ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'], closed: 'बंद', everyday: 'हर दिन',
    m: { rights: 'सर्वाधिकार सुरक्षित।', toggle: 'लाइट और डार्क मोड बदलें', menuOpen: 'मेन्यू खोलें', skip: 'सामग्री पर जाएँ', popular: 'सबसे लोकप्रिय', d: 'दिन', h: 'घंटे', mi: 'मिनट', s: 'सेकंड', emailL: 'ईमेल', phoneL: 'फ़ोन', addressL: 'पता', ask: 'कीमत पूछें', mailNote: 'भेजने पर आपका ईमेल ऐप संदेश के साथ खुलेगा।', nlText: 'नई ख़बरें और ऑफ़र सीधे ईमेल में पाएँ।', perMonth: '/महीना', from: 'शुरुआत', free: 'मुफ़्त', hereToHelp: 'हम आमतौर पर एक कार्यदिवस में जवाब देते हैं।', ctaTitle: 'जब आप तैयार हों', ctaText: 'आज ही {name} से संपर्क करें, हम जल्दी जवाब देंगे।', since: 'ग्राहकों की सेवा में', whatsappHello: 'नमस्ते! मैंने आपकी वेबसाइट देखी, मेरा एक सवाल है।', launched: 'हम आ गए हैं!', inquiry: 'वेबसाइट से पूछताछ', cityLine: '{city} में' },
    steps: [['बताइए क्या चाहिए', 'संदेश भेजें या कॉल करें, हम ध्यान से सुनते हैं।'], ['साफ़ योजना पाएँ', 'आसान योजना और सही कीमत, कोई छुपा ख़र्च नहीं।'], ['बाक़ी हम पर छोड़ें', 'हम काम करते हैं और आपको लगातार जानकारी देते हैं।']],
    plans: ['बेसिक', 'स्टैंडर्ड', 'प्रीमियम'], planExtra: ['दोस्ताना मदद', 'प्राथमिक सहायता', 'मुफ़्त सलाह', 'सब कुछ शामिल'],
    faqGen: [['आपसे संपर्क कैसे करें?', 'नीचे दिए फ़ॉर्म, ईमेल या फ़ोन से। हम जल्दी जवाब देते हैं।'], ['आप कहाँ हैं?', 'संपर्क सेक्शन में पता और नक्शे का लिंक है।'], ['कीमत कितनी है?', 'कीमतें ऊपर दी गई हैं। ख़ास कोटेशन के लिए संदेश भेजें।']],
    stats: [['10+', 'साल का अनुभव'], ['1,000+', 'ख़ुश ग्राहक'], ['4.9', 'औसत रेटिंग']],
    teamRoles: ['संस्थापक', 'मैनेजर', 'विशेषज्ञ'],
    gallery: ['हमारा काम', 'पर्दे के पीछे', 'ख़ुश ग्राहक', 'बारीकियाँ', 'हमारी जगह', 'पसंदीदा'],
    quotes: ['बहुत अच्छी सेवा और शानदार नतीजा। हम फिर आएँगे!', '{name} ने हमारी हर उम्मीद पूरी की।', 'पेशेवर, विनम्र और सही दाम।', 'सबको इसकी सलाह देता हूँ।'],
    names: ['प्रिया श.', 'राहुल व.', 'अनीता क.', 'अमित स.', 'नेहा ग.', 'विकास म.'],
    team: ['सुनीता शर्मा', 'अर्जुन मेहता', 'कविता राव', 'इमरान ख़ान'],
    skills: ['संचार', 'समस्या समाधान', 'टीमवर्क', 'योजना', 'रचनात्मकता', 'बारीकी']
  };
  L.ur = {
    dir: 'rtl', name: 'اردو',
    nav: { home: 'ہوم', about: 'ہمارے بارے میں', services: 'خدمات', menu: 'مینیو', products: 'دکان', portfolio: 'کام', pricing: 'قیمتیں', features: 'خوبیاں', process: 'طریقہ کار', gallery: 'گیلری', testimonials: 'آراء', team: 'ٹیم', faq: 'سوالات', hours: 'اوقات', contact: 'رابطہ', schedule: 'پروگرام', experience: 'تجربہ', skills: 'مہارتیں', posts: 'بلاگ', episodes: 'اقساط', newsletter: 'نیوز لیٹر', rsvp: 'جواب دیں', countdown: 'الٹی گنتی', stats: 'اعداد و شمار', location: 'پتہ', cta: 'شروع کریں', custom: 'مزید' },
    t: { aboutUs: 'ہمارے بارے میں', aboutMe: 'میرے بارے میں', gallery: 'تصاویر', testimonials: 'لوگ کیا کہتے ہیں', team: 'ہماری ٹیم', faq: 'عام سوالات', hours: 'اوقاتِ کار', contact: 'ہم سے رابطہ کریں', pricing: 'واضح قیمتیں', process: 'ہم کیسے کام کرتے ہیں', skills: 'مہارتیں', newsletter: 'باخبر رہیں', countdown: 'الٹی گنتی', rsvp: 'کیا آپ تشریف لائیں گے؟', location: 'ہمارا پتہ', features: 'خوبیاں', menu: 'ہمارا مینیو', services: 'ہماری خدمات', products: 'ہماری مصنوعات', portfolio: 'منتخب کام', schedule: 'پروگرام', experience: 'تجربہ', posts: 'نئی تحریریں', episodes: 'نئی اقساط', stats: 'اعداد میں' },
    b: { contact: 'رابطہ کریں', call: 'کال کریں', send: 'پیغام بھیجیں', directions: 'راستہ دیکھیں', wa: 'واٹس ایپ پر بات کریں', subscribe: 'سبسکرائب کریں', more: 'مزید جانیں', book: 'ابھی بک کریں', choose: 'پلان منتخب کریں', order: 'آرڈر کریں', read: 'مزید پڑھیں', listen: 'سنیں', view: 'پروجیکٹ دیکھیں', rsvp: 'جواب بھیجیں' },
    f: { name: 'آپ کا نام', email: 'ای میل', phone: 'فون (اختیاری)', msg: 'آپ کا پیغام', guests: 'مہمانوں کی تعداد', attend: 'کیا آپ آئیں گے؟', yes: 'جی ہاں، میں آؤں گا/گی', no: 'معذرت، نہیں آ سکوں گا/گی' },
    days: ['پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ', 'اتوار'], closed: 'بند', everyday: 'روزانہ',
    m: { rights: 'جملہ حقوق محفوظ ہیں۔', toggle: 'لائٹ اور ڈارک موڈ بدلیں', menuOpen: 'مینیو کھولیں', skip: 'مواد پر جائیں', popular: 'سب سے مقبول', d: 'دن', h: 'گھنٹے', mi: 'منٹ', s: 'سیکنڈ', emailL: 'ای میل', phoneL: 'فون', addressL: 'پتہ', ask: 'قیمت پوچھیں', mailNote: 'بھیجنے پر آپ کی ای میل ایپ پیغام کے ساتھ کھل جائے گی۔', nlText: 'نئی خبریں اور آفرز اپنی ای میل میں پائیں۔', perMonth: '/ماہانہ', from: 'شروع', free: 'مفت', hereToHelp: 'ہم عموماً ایک کاروباری دن میں جواب دیتے ہیں۔', ctaTitle: 'جب آپ تیار ہوں', ctaText: 'آج ہی {name} سے رابطہ کریں، ہم جلد جواب دیں گے۔', since: 'اپنے گاہکوں کی خدمت میں', whatsappHello: 'السلام علیکم! میں نے آپ کی ویب سائٹ دیکھی، ایک سوال ہے۔', launched: 'ہم حاضر ہیں!', inquiry: 'ویب سائٹ سے سوال', cityLine: '{city} میں' },
    steps: [['بتائیں آپ کو کیا چاہیے', 'پیغام بھیجیں یا کال کریں، ہم توجہ سے سنتے ہیں۔'], ['واضح منصوبہ حاصل کریں', 'آسان منصوبہ اور مناسب قیمت، کوئی چھپا خرچ نہیں۔'], ['باقی ہم پر چھوڑ دیں', 'ہم کام کرتے ہیں اور آپ کو باخبر رکھتے ہیں۔']],
    plans: ['بنیادی', 'معیاری', 'پریمیم'], planExtra: ['دوستانہ مدد', 'ترجیحی سپورٹ', 'مفت مشورہ', 'سب کچھ شامل'],
    faqGen: [['آپ سے رابطہ کیسے کریں؟', 'نیچے دیے فارم، ای میل یا فون سے۔ ہم جلد جواب دیتے ہیں۔'], ['آپ کہاں واقع ہیں؟', 'رابطے کے حصے میں پتہ اور نقشے کا لنک موجود ہے۔'], ['قیمت کتنی ہے؟', 'قیمتیں اوپر درج ہیں۔ خاص قیمت کے لیے پیغام بھیجیں۔']],
    stats: [['10+', 'سال کا تجربہ'], ['1,000+', 'مطمئن گاہک'], ['4.9', 'اوسط ریٹنگ']],
    teamRoles: ['بانی', 'منیجر', 'ماہر'],
    gallery: ['ہمارا کام', 'پسِ منظر', 'خوش گاہک', 'تفصیلات', 'ہماری جگہ', 'پسندیدہ'],
    quotes: ['بہترین سروس اور شاندار نتیجہ۔ ہم دوبارہ آئیں گے!', '{name} نے ہماری ہر توقع پوری کی۔', 'پیشہ ور، خوش اخلاق اور مناسب قیمت۔', 'میں سب کو اس کا مشورہ دیتا ہوں۔'],
    names: ['عائشہ خ.', 'علی ر.', 'فاطمہ ن.', 'حمزہ ا.', 'زینب م.', 'عمر ف.'],
    team: ['سارہ احمد', 'بلال حسین', 'ماریہ خان', 'عثمان علی'],
    skills: ['رابطہ کاری', 'مسائل کا حل', 'ٹیم ورک', 'منصوبہ بندی', 'تخلیقی صلاحیت', 'باریک بینی']
  };

  // Main copy for other languages, by group of site types: h title, s subtitle, a about, it 3 items [name, text].
  var GROUP = { food: 'food', beauty: 'care', fitness: 'care', health: 'care', property: 'home', trades: 'home', auto: 'home', professional: 'pro', community: 'pro', creative: 'creative', personal: 'creative', entertainment: 'creative', tech: 'tech', education: 'learn', retail: 'shop', hospitality: 'stay', events: 'stay' };
  var COPY = {
    es: {
      food: { h: 'Comida hecha con cariño', s: '{name}{in} cocina cada día con ingredientes frescos. Reserva mesa o pide para llevar.', a: 'En {name} cocinamos lo que nos gusta comer: recetas caseras, ingredientes frescos y sin atajos. Te recibimos como en casa.', it: [['Especialidad de la casa', 'Nuestro plato más pedido, con guarnición.'], ['Plato del día', 'Cambia cada día según el mercado.'], ['Postre casero', 'Dulce, recién hecho y para compartir.']] },
      care: { h: 'Cuidamos de ti', s: 'Profesionales con experiencia en {name}{in}. Pide tu cita hoy.', a: '{name} es un espacio tranquilo donde te escuchamos primero y te atendemos con calma, higiene y productos de calidad.', it: [['Primera consulta', 'Te escuchamos y te recomendamos lo mejor.'], ['Tratamiento completo', 'Atención personalizada de principio a fin.'], ['Seguimiento', 'Revisamos el resultado contigo.']] },
      home: { h: 'Trabajo bien hecho, a tiempo', s: '{name}{in}: presupuesto claro, trabajo limpio y garantía.', a: 'En {name} llegamos puntuales, explicamos el precio antes de empezar y dejamos todo limpio.', it: [['Presupuesto gratis', 'Visitamos y te damos un precio claro.'], ['Reparaciones', 'Rápidas y con garantía.'], ['Instalaciones', 'Hechas por profesionales.']] },
      pro: { h: 'Te ayudamos a avanzar', s: '{name}{in} ofrece asesoramiento claro y cercano.', a: '{name} combina experiencia y trato personal. Te explicamos tus opciones sin tecnicismos.', it: [['Asesoramiento', 'Te orientamos desde el primer día.'], ['Gestión completa', 'Nos ocupamos de todo el proceso.'], ['Soporte continuo', 'Siempre disponibles cuando nos necesitas.']] },
      creative: { h: 'Hola, soy {name}', s: 'Trabajos recientes y proyectos{in}. Abierto a nuevas colaboraciones.', a: 'Soy {name} y me encanta convertir ideas en trabajos claros y bonitos. Cuido cada detalle.', it: [['Proyecto destacado', 'Identidad'], ['Serie personal', 'Ilustración'], ['Campaña', 'Diseño']] },
      tech: { h: 'Haz más en menos tiempo', s: '{name} reúne tu trabajo y tu equipo en una sola app. Empieza gratis.', a: '{name} nació para simplificar. Rápido, seguro y mejorando cada semana.', it: [['Automatización', 'Las tareas repetidas se hacen solas.'], ['Colaboración', 'Trabaja con tu equipo en tiempo real.'], ['Seguridad', 'Tus datos cifrados y protegidos.']] },
      learn: { h: 'Aprender con confianza', s: '{name}{in}: profesores dedicados y grupos reducidos.', a: 'En {name} cada alumno recibe atención personal para avanzar a su ritmo.', it: [['Clases particulares', 'Atención uno a uno.'], ['Grupos reducidos', 'Aprender juntos.'], ['Preparación de exámenes', 'Práctica y estrategia.']] },
      shop: { h: 'Cosas bonitas a buen precio', s: 'Compra en {name}{in}. Envío rápido y atención cercana.', a: '{name} es una tienda independiente. Elegimos cada producto con cuidado y lo empaquetamos a mano.', it: [['Más vendido', 'El favorito de nuestros clientes.'], ['Novedad', 'Recién llegado.'], ['Caja regalo', 'Perfecta para sorprender.']] },
      stay: { h: 'Experiencias que se recuerdan', s: '{name}{in}: todo organizado para que solo disfrutes.', a: 'En {name} cuidamos cada detalle para que vivas una experiencia inolvidable.', it: [['Opción estándar', 'Todo lo necesario.'], ['Opción superior', 'Más comodidad y extras.'], ['Opción premium', 'La mejor experiencia.']] }
    },
    fr: {
      food: { h: 'Une cuisine faite avec amour', s: '{name}{in} cuisine chaque jour des produits frais. Réservez ou commandez à emporter.', a: 'Chez {name}, nous cuisinons ce que nous aimons manger : des recettes maison, des produits frais et aucun raccourci.', it: [['Spécialité de la maison', 'Notre plat le plus demandé.'], ['Plat du jour', 'Selon le marché.'], ['Dessert maison', 'Fait le jour même.']] },
      care: { h: 'Prendre soin de vous', s: 'Des professionnels attentifs chez {name}{in}. Prenez rendez-vous.', a: '{name} est un lieu calme où l\'on vous écoute d\'abord, avec hygiène et produits de qualité.', it: [['Première consultation', 'Écoute et conseils.'], ['Soin complet', 'Un accompagnement sur mesure.'], ['Suivi', 'Nous faisons le point ensemble.']] },
      home: { h: 'Du travail bien fait, à l\'heure', s: '{name}{in} : devis clair, chantier propre et garantie.', a: 'Chez {name}, nous arrivons à l\'heure, annonçons le prix avant de commencer et laissons tout propre.', it: [['Devis gratuit', 'Nous venons et chiffrons clairement.'], ['Réparations', 'Rapides et garanties.'], ['Installations', 'Réalisées par des pros.']] },
      pro: { h: 'Des conseils clairs quand il le faut', s: '{name}{in} vous accompagne avec simplicité.', a: '{name} allie expérience et approche personnelle. Nous expliquons vos options sans jargon.', it: [['Conseil', 'Un regard expert dès le départ.'], ['Accompagnement', 'Nous gérons tout le processus.'], ['Suivi', 'Toujours disponibles.']] },
      creative: { h: 'Bonjour, je suis {name}', s: 'Projets récents{in}. Ouvert aux collaborations.', a: 'Je suis {name}. J\'aime transformer les idées en réalisations claires et soignées.', it: [['Projet phare', 'Identité'], ['Série personnelle', 'Illustration'], ['Campagne', 'Design']] },
      tech: { h: 'Faites plus en moins de temps', s: '{name} réunit votre travail et votre équipe dans une seule app. Essai gratuit.', a: '{name} est né pour simplifier : rapide, sûr et amélioré chaque semaine.', it: [['Automatisation', 'Les tâches répétitives se font seules.'], ['Collaboration', 'En temps réel avec votre équipe.'], ['Sécurité', 'Données chiffrées et protégées.']] },
      learn: { h: 'Apprendre avec confiance', s: '{name}{in} : enseignants passionnés et petits groupes.', a: 'Chez {name}, chaque élève progresse à son rythme avec un suivi personnalisé.', it: [['Cours particuliers', 'Un suivi individuel.'], ['Petits groupes', 'Apprendre ensemble.'], ['Préparation aux examens', 'Méthode et entraînement.']] },
      shop: { h: 'De belles choses à prix juste', s: 'Achetez chez {name}{in}. Livraison rapide et service attentionné.', a: '{name} est une boutique indépendante : chaque produit est choisi avec soin et emballé à la main.', it: [['Meilleure vente', 'Le préféré de nos clients.'], ['Nouveauté', 'Tout juste arrivé.'], ['Coffret cadeau', 'Pour faire plaisir.']] },
      stay: { h: 'Des moments inoubliables', s: '{name}{in} : tout est organisé, vous n\'avez qu\'à profiter.', a: 'Chez {name}, nous soignons chaque détail pour une expérience mémorable.', it: [['Formule standard', 'L\'essentiel.'], ['Formule confort', 'Plus d\'espace et d\'extras.'], ['Formule premium', 'Le meilleur de nous.']] }
    },
    ar: {
      food: { h: 'طعام يُحضَّر بحب', s: '{name}{in} يطبخ يوميًا بمكونات طازجة. احجز طاولتك أو اطلب سفري.', a: 'في {name} نطبخ ما نحب أن نأكله: وصفات بيتية ومكونات طازجة بدون اختصارات، ونستقبلك كأنك في بيتك.', it: [['طبق المطعم المميز', 'الطبق الأكثر طلبًا مع المقبلات.'], ['طبق اليوم', 'يتغير يوميًا حسب السوق.'], ['حلوى منزلية', 'طازجة وتكفي للمشاركة.']] },
      care: { h: 'نهتم بك', s: 'خبراء محترفون في {name}{in}. احجز موعدك اليوم.', a: '{name} مكان هادئ نستمع فيه إليك أولًا ونخدمك بعناية ونظافة ومنتجات عالية الجودة.', it: [['استشارة أولى', 'نستمع إليك وننصحك بالأفضل.'], ['جلسة كاملة', 'رعاية شخصية من البداية للنهاية.'], ['متابعة', 'نراجع النتيجة معك.']] },
      home: { h: 'عمل متقن وفي الموعد', s: '{name}{in}: سعر واضح وعمل نظيف وضمان.', a: 'في {name} نصل في الموعد ونوضح السعر قبل البدء ونترك المكان نظيفًا.', it: [['معاينة مجانية', 'نزورك ونعطيك سعرًا واضحًا.'], ['إصلاحات', 'سريعة ومضمونة.'], ['تركيبات', 'على يد محترفين.']] },
      pro: { h: 'نساعدك على التقدم', s: '{name}{in} يقدم استشارات واضحة وقريبة منك.', a: '{name} يجمع بين الخبرة والاهتمام الشخصي، ونشرح لك خياراتك بلغة بسيطة.', it: [['استشارة', 'نوجهك من اليوم الأول.'], ['إدارة كاملة', 'نتولى العملية كلها.'], ['دعم مستمر', 'متواجدون دائمًا عند الحاجة.']] },
      creative: { h: 'مرحبًا، أنا {name}', s: 'أعمال ومشاريع حديثة{in}. متاح لتعاونات جديدة.', a: 'أنا {name}، أحب تحويل الأفكار إلى أعمال واضحة وجميلة، وأهتم بكل التفاصيل.', it: [['مشروع مميز', 'هوية بصرية'], ['سلسلة شخصية', 'رسوم'], ['حملة', 'تصميم']] },
      tech: { h: 'أنجز أكثر في وقت أقل', s: '{name} يجمع عملك وفريقك في تطبيق واحد. ابدأ مجانًا.', a: 'وُلد {name} ليجعل العمل أبسط: سريع وآمن ويتحسن كل أسبوع.', it: [['أتمتة', 'المهام المتكررة تُنجز تلقائيًا.'], ['تعاون', 'اعمل مع فريقك لحظيًا.'], ['أمان', 'بياناتك مشفرة ومحمية.']] },
      learn: { h: 'تعلّم بثقة', s: '{name}{in}: معلمون متميزون ومجموعات صغيرة.', a: 'في {name} يحصل كل طالب على اهتمام شخصي ليتقدم بسرعته.', it: [['دروس خصوصية', 'اهتمام فردي.'], ['مجموعات صغيرة', 'نتعلم معًا.'], ['التحضير للامتحانات', 'تدريب واستراتيجية.']] },
      shop: { h: 'منتجات جميلة بأسعار عادلة', s: 'تسوّق من {name}{in}. توصيل سريع وخدمة ودودة.', a: '{name} متجر مستقل، نختار كل منتج بعناية ونغلّفه يدويًا.', it: [['الأكثر مبيعًا', 'المفضل لدى عملائنا.'], ['وصل حديثًا', 'جديد المتجر.'], ['صندوق هدايا', 'مثالي للمفاجآت.']] },
      stay: { h: 'تجارب لا تُنسى', s: '{name}{in}: كل شيء منظم لتستمتع فقط.', a: 'في {name} نهتم بكل التفاصيل لتعيش تجربة لا تُنسى.', it: [['الباقة العادية', 'كل ما تحتاجه.'], ['الباقة المميزة', 'راحة أكثر وإضافات.'], ['الباقة الفاخرة', 'أفضل تجربة.']] }
    },
    hi: {
      food: { h: 'प्यार से बना खाना', s: '{name}{in} रोज़ ताज़ी चीज़ों से खाना बनाता है। टेबल बुक करें या घर मँगाएँ।', a: '{name} में हम वही बनाते हैं जो हमें ख़ुद खाना पसंद है: घर जैसे स्वाद, ताज़ा सामान और कोई शॉर्टकट नहीं।', it: [['हाउस स्पेशल', 'हमारी सबसे ज़्यादा माँगी जाने वाली डिश।'], ['आज की थाली', 'रोज़ बदलने वाला ताज़ा खाना।'], ['घर की मिठाई', 'ताज़ा और मीठा।']] },
      care: { h: 'आपकी देखभाल, हमारी ज़िम्मेदारी', s: '{name}{in} में अनुभवी विशेषज्ञ। आज ही अपॉइंटमेंट लें।', a: '{name} एक शांत जगह है जहाँ हम पहले आपकी बात सुनते हैं और सफ़ाई व अच्छे प्रोडक्ट के साथ सेवा देते हैं।', it: [['पहली सलाह', 'हम सुनते हैं और सही सुझाव देते हैं।'], ['पूरा ट्रीटमेंट', 'शुरू से अंत तक ख़ास ध्यान।'], ['फ़ॉलो-अप', 'नतीजे को साथ में देखते हैं।']] },
      home: { h: 'सही काम, सही समय पर', s: '{name}{in}: साफ़ कोटेशन, साफ़-सुथरा काम और गारंटी।', a: '{name} समय पर पहुँचता है, काम से पहले कीमत बताता है और जगह साफ़ छोड़ता है।', it: [['मुफ़्त कोटेशन', 'हम आकर साफ़ कीमत बताते हैं।'], ['मरम्मत', 'जल्दी और गारंटी के साथ।'], ['इंस्टॉलेशन', 'प्रोफ़ेशनल हाथों से।']] },
      pro: { h: 'आगे बढ़ने में आपकी मदद', s: '{name}{in} साफ़ और भरोसेमंद सलाह देता है।', a: '{name} अनुभव और निजी ध्यान को साथ लाता है। हम आसान भाषा में आपके विकल्प समझाते हैं।', it: [['सलाह', 'पहले दिन से सही दिशा।'], ['पूरा प्रबंधन', 'पूरी प्रक्रिया हम संभालते हैं।'], ['लगातार सहायता', 'ज़रूरत पड़ने पर हमेशा मौजूद।']] },
      creative: { h: 'नमस्ते, मैं {name} हूँ', s: 'हाल के काम और प्रोजेक्ट{in}। नए सहयोग के लिए उपलब्ध।', a: 'मैं {name} हूँ। मुझे विचारों को साफ़ और सुंदर काम में बदलना पसंद है।', it: [['ख़ास प्रोजेक्ट', 'ब्रांडिंग'], ['निजी सीरीज़', 'चित्रकारी'], ['कैंपेन', 'डिज़ाइन']] },
      tech: { h: 'कम समय में ज़्यादा काम', s: '{name} आपके काम और टीम को एक ऐप में लाता है। मुफ़्त शुरू करें।', a: '{name} काम आसान बनाने के लिए बना है: तेज़, सुरक्षित और हर हफ़्ते बेहतर।', it: [['ऑटोमेशन', 'दोहराए जाने वाले काम अपने आप।'], ['साथ मिलकर काम', 'टीम के साथ रियल-टाइम में।'], ['सुरक्षा', 'आपका डेटा सुरक्षित।']] },
      learn: { h: 'भरोसे के साथ सीखें', s: '{name}{in}: समर्पित शिक्षक और छोटे बैच।', a: '{name} में हर छात्र पर निजी ध्यान दिया जाता है ताकि वह अपनी गति से आगे बढ़े।', it: [['व्यक्तिगत ट्यूशन', 'एक-एक पर ध्यान।'], ['छोटे बैच', 'साथ मिलकर सीखना।'], ['परीक्षा की तैयारी', 'अभ्यास और रणनीति।']] },
      shop: { h: 'अच्छी चीज़ें, सही दाम', s: '{name}{in} से ख़रीदें। तेज़ डिलीवरी और अच्छी सेवा।', a: '{name} एक स्वतंत्र दुकान है। हर प्रोडक्ट ध्यान से चुना जाता है और हाथ से पैक होता है।', it: [['बेस्टसेलर', 'ग्राहकों की पहली पसंद।'], ['नया आया', 'ताज़ा कलेक्शन।'], ['गिफ़्ट बॉक्स', 'तोहफ़े के लिए बढ़िया।']] },
      stay: { h: 'यादगार अनुभव', s: '{name}{in}: सब कुछ व्यवस्थित, आप बस आनंद लें।', a: '{name} में हम हर बारीकी का ध्यान रखते हैं ताकि आपका अनुभव यादगार बने।', it: [['स्टैंडर्ड', 'ज़रूरत की हर चीज़।'], ['डीलक्स', 'ज़्यादा आराम।'], ['प्रीमियम', 'सबसे बेहतरीन अनुभव।']] }
    },
    ur: {
      food: { h: 'محبت سے بنا کھانا', s: '{name}{in} روزانہ تازہ اجزاء سے کھانا بناتا ہے۔ ٹیبل بک کریں یا گھر منگوائیں۔', a: '{name} میں ہم وہی پکاتے ہیں جو ہمیں خود کھانا پسند ہے: گھر جیسا ذائقہ، تازہ اجزاء اور کوئی شارٹ کٹ نہیں۔', it: [['ہاؤس اسپیشل', 'ہماری سب سے زیادہ پسند کی جانے والی ڈش۔'], ['آج کا خاص کھانا', 'روزانہ بدلنے والا تازہ کھانا۔'], ['گھر کی میٹھی ڈش', 'تازہ اور مزیدار۔']] },
      care: { h: 'آپ کا خیال، ہماری ذمہ داری', s: '{name}{in} میں تجربہ کار ماہرین۔ آج ہی وقت لیں۔', a: '{name} ایک پرسکون جگہ ہے جہاں ہم پہلے آپ کی بات سنتے ہیں اور صفائی و معیاری مصنوعات کے ساتھ خدمت کرتے ہیں۔', it: [['پہلا مشورہ', 'ہم سنتے ہیں اور بہترین مشورہ دیتے ہیں۔'], ['مکمل سروس', 'شروع سے آخر تک خاص توجہ۔'], ['فالو اپ', 'نتیجہ آپ کے ساتھ دیکھتے ہیں۔']] },
      home: { h: 'درست کام، وقت پر', s: '{name}{in}: واضح قیمت، صاف ستھرا کام اور گارنٹی۔', a: '{name} وقت پر پہنچتا ہے، کام سے پہلے قیمت بتاتا ہے اور جگہ صاف چھوڑتا ہے۔', it: [['مفت تخمینہ', 'ہم آ کر واضح قیمت بتاتے ہیں۔'], ['مرمت', 'جلد اور گارنٹی کے ساتھ۔'], ['تنصیب', 'ماہر ہاتھوں سے۔']] },
      pro: { h: 'آگے بڑھنے میں آپ کی مدد', s: '{name}{in} واضح اور قابلِ اعتماد مشورہ دیتا ہے۔', a: '{name} تجربے اور ذاتی توجہ کو یکجا کرتا ہے۔ ہم آسان زبان میں آپ کے اختیارات سمجھاتے ہیں۔', it: [['مشاورت', 'پہلے دن سے درست رہنمائی۔'], ['مکمل انتظام', 'سارا عمل ہم سنبھالتے ہیں۔'], ['مسلسل مدد', 'ضرورت پر ہمیشہ موجود۔']] },
      creative: { h: 'السلام علیکم، میں {name} ہوں', s: 'حالیہ کام اور پروجیکٹس{in}۔ نئے تعاون کے لیے دستیاب۔', a: 'میں {name} ہوں۔ مجھے خیالات کو واضح اور خوبصورت کام میں بدلنا پسند ہے۔', it: [['خاص پروجیکٹ', 'برانڈنگ'], ['ذاتی سیریز', 'مصوری'], ['مہم', 'ڈیزائن']] },
      tech: { h: 'کم وقت میں زیادہ کام', s: '{name} آپ کے کام اور ٹیم کو ایک ایپ میں لاتا ہے۔ مفت شروع کریں۔', a: '{name} کام آسان بنانے کے لیے بنا ہے: تیز، محفوظ اور ہر ہفتے بہتر۔', it: [['آٹومیشن', 'بار بار کے کام خود بخود۔'], ['مل کر کام', 'ٹیم کے ساتھ فوری۔'], ['حفاظت', 'آپ کا ڈیٹا محفوظ۔']] },
      learn: { h: 'اعتماد کے ساتھ سیکھیں', s: '{name}{in}: محنتی اساتذہ اور چھوٹی کلاسیں۔', a: '{name} میں ہر طالب علم پر ذاتی توجہ دی جاتی ہے تاکہ وہ اپنی رفتار سے آگے بڑھے۔', it: [['انفرادی ٹیوشن', 'ایک ایک پر توجہ۔'], ['چھوٹے گروپ', 'مل کر سیکھنا۔'], ['امتحان کی تیاری', 'مشق اور حکمتِ عملی۔']] },
      shop: { h: 'اچھی چیزیں، مناسب دام', s: '{name}{in} سے خریدیں۔ تیز ڈیلیوری اور اچھی سروس۔', a: '{name} ایک آزاد دکان ہے۔ ہر چیز احتیاط سے چنی جاتی ہے اور ہاتھ سے پیک ہوتی ہے۔', it: [['سب سے زیادہ فروخت', 'گاہکوں کی پہلی پسند۔'], ['نیا مال', 'تازہ کلیکشن۔'], ['گفٹ باکس', 'تحفے کے لیے بہترین۔']] },
      stay: { h: 'یادگار تجربات', s: '{name}{in}: سب کچھ منظم، آپ بس لطف اٹھائیں۔', a: '{name} میں ہم ہر تفصیل کا خیال رکھتے ہیں تاکہ آپ کا تجربہ یادگار ہو۔', it: [['عام پیکج', 'ضرورت کی ہر چیز۔'], ['ڈیلکس پیکج', 'زیادہ آرام۔'], ['پریمیم پیکج', 'بہترین تجربہ۔']] }
    }
  };

  // English reviews by family.
  var QUOTES = {
    food: ['The food at {name} is always fresh and full of flavour. Our new favourite place!', 'Friendly staff, generous portions and fair prices. We come back every week.', 'Ordered for a family party and everyone asked where it came from.', 'Lovely atmosphere and the best dessert I have had in years.'],
    beauty: ['I always leave {name} feeling like a new person.', 'Professional, spotless and so relaxing. Highly recommend!', 'They listened to exactly what I wanted and nailed it.', 'My look for the wedding was perfect and lasted all day.'],
    fitness: ['I have lost 12 kg since joining {name} and feel stronger than ever.', 'The coaches actually care. Best place I have trained.', 'Great classes, friendly people and zero pressure.', 'Clean, well equipped and never too crowded.'],
    health: ['The team at {name} made me feel completely at ease.', 'Clear explanations, no rushing and very kind staff.', 'Booking was easy and I was seen on time.', 'I trust them with my whole family.'],
    property: ['{name} sold our house in three weeks, above the asking price.', 'Honest advice and great communication throughout.', 'They found us the perfect flat within our budget.', 'Professional, friendly and they really know the area.'],
    professional: ['{name} made a complicated situation simple.', 'Responsive, clear and great value.', 'Finally I understand where my money goes. Thank you!', 'We have worked with them for years and would not go anywhere else.'],
    creative: ['Working with {name} was a joy from start to finish.', 'Delivered on time and better than we imagined.', 'Creative, reliable and easy to talk to.', 'Our customers noticed the difference straight away.'],
    tech: ['{name} saves our team hours every week.', 'Set up in minutes, and support replies in minutes too.', 'The simplest tool we have used, and the most powerful.', 'We replaced three apps with this one.'],
    education: ['My son went from a C to an A in one term.', 'Patient, encouraging teachers who really care.', 'The best decision we made for our daughter.', 'Clear lessons and quick progress. Highly recommended.'],
    retail: ['Beautiful products and fast delivery. Will order again!', 'Great quality for the price, packed with care.', 'Customer service was quick and friendly.', 'My go-to shop for gifts.'],
    hospitality: ['Everything was organised perfectly. Best trip ever!', 'Spotless rooms and the friendliest staff.', 'Great value and an amazing location.', 'We are already planning our next visit.'],
    trades: ['Turned up on time, fixed it fast and left everything spotless.', 'Fair price, quality work and very polite.', 'I will call {name} for every job from now on.', 'Clear quote and no surprises. Highly recommended.'],
    auto: ['Honest, quick and fairly priced.', 'They explained everything before starting the work.', 'Fixed in no time and works like new!', 'Easy, pressure-free experience.'],
    entertainment: ['One of the best shows I have ever seen.', 'I listen every week on my way to work.', 'Absolutely love the new release!', 'Real, warm and always interesting.'],
    community: ['{name} helped my family through a very hard time.', 'Volunteering here is the best part of my week.', 'You can see exactly where your donation goes.', 'A true blessing for our community.'],
    events: ['Best event of the year: great speakers and great people.', 'So well organised from start to finish.', 'I learned more in one day than in months.', 'Cannot wait for next year!'],
    personal: ['A thoughtful, talented person to work with.', 'Always generous with time and ideas.', 'Highly recommended.', 'Smart, kind and reliable.']
  };
  var NAMES_EN = ['Sarah M.', 'James O.', 'Priya K.', 'Ahmed R.', 'Emily T.', 'Carlos D.', 'Grace L.', 'Hannah W.', 'Tom B.', 'Fatima Z.', 'Michael A.', 'Aisha N.', 'Kenji S.', 'Olivia P.'];
  var TEAM_EN = ['Maria Lopez', 'David Chen', 'Amara Okoye', 'Omar Siddiqui', 'Elena Rossi', 'Ravi Patel', 'Sophie Laurent', 'Yusuf Ali', 'Hana Kim', 'Lucas Silva'];
  var ROLES = {
    food: ['Head Chef', 'Owner', 'Pastry Chef'], beauty: ['Senior Stylist', 'Makeup Artist', 'Nail Technician'], fitness: ['Head Coach', 'Personal Trainer', 'Nutrition Coach'],
    health: ['Lead Practitioner', 'Senior Nurse', 'Practice Manager'], property: ['Director', 'Sales Agent', 'Lettings Manager'], professional: ['Managing Partner', 'Senior Advisor', 'Client Manager'],
    creative: ['Creative Director', 'Designer', 'Strategist'], tech: ['Founder & CEO', 'Head of Product', 'Customer Success'], education: ['Principal', 'Head Teacher', 'Admissions Lead'],
    retail: ['Founder', 'Store Manager', 'Customer Care'], hospitality: ['General Manager', 'Guest Relations', 'Head of Housekeeping'], trades: ['Owner', 'Lead Technician', 'Project Manager'],
    auto: ['Owner', 'Senior Technician', 'Service Advisor'], entertainment: ['Host', 'Producer', 'Sound Engineer'], community: ['Founder', 'Programme Lead', 'Volunteer Coordinator'],
    events: ['Organiser', 'Programme Lead', 'Guest Speaker'], personal: ['Founder', 'Collaborator', 'Mentor']
  };
  // [first day, last day, open, close] with 0 = Monday
  var HOURS = {
    food: [[0, 3, '12:00', '22:00'], [4, 5, '12:00', '23:00'], [6, 6, '12:00', '21:00']], cafe: [[0, 4, '07:00', '19:00'], [5, 6, '08:00', '18:00']], bakery: [[0, 5, '07:00', '19:00'], [6, 6, '08:00', '14:00']],
    beauty: [[0, 0, '', ''], [1, 5, '10:00', '19:00'], [6, 6, '11:00', '17:00']], fitness: [[0, 4, '06:00', '22:00'], [5, 6, '08:00', '20:00']],
    health: [[0, 4, '09:00', '18:00'], [5, 5, '09:00', '13:00'], [6, 6, '', '']], trades: [[0, 5, '08:00', '18:00'], [6, 6, '', '']],
    retail: [[0, 5, '10:00', '20:00'], [6, 6, '12:00', '18:00']], def: [[0, 4, '09:00', '17:00'], [5, 5, '10:00', '14:00'], [6, 6, '', '']]
  };
  var PRICING = { fitness: [29, 49, 79, 1], tech: [0, 12, 29, 1], education: [80, 150, 220, 1], trades: [79, 149, 249, 0], creative: [300, 800, 1500, 0], events: [49, 99, 199, 0], professional: [49, 99, 199, 1], beauty: [60, 110, 180, 0], hospitality: [90, 130, 190, 0], def: [29, 59, 99, 1] };

  // ---------- safety: no copies of real brands' sign-in or payment pages ----------
  var BRANDS = ['paypal', 'facebook', 'instagram', 'whatsapp', 'google', 'gmail', 'youtube', 'apple id', 'apple', 'icloud', 'itunes', 'microsoft', 'outlook', 'hotmail', 'office 365', 'office365', 'amazon', 'netflix', 'twitter', 'linkedin', 'tiktok', 'snapchat', 'telegram', 'binance', 'coinbase', 'metamask', 'trust wallet', 'blockchain.com', 'kraken', 'chase', 'wells fargo', 'bank of america', 'citibank', 'hsbc', 'barclays', 'santander', 'lloyds', 'natwest', 'revolut', 'venmo', 'cash app', 'cashapp', 'zelle', 'stripe', 'mastercard', 'american express', 'amex', 'steam', 'roblox', 'epic games', 'fortnite', 'dhl', 'fedex', 'usps', 'royal mail', 'irs', 'hmrc', 'ebay', 'yahoo', 'dropbox', 'adobe', 'docusign', 'hbl', 'meezan', 'ubl', 'mcb', 'allied bank', 'jazzcash', 'easypaisa', 'sadapay', 'nayapay', 'paytm', 'phonepe', 'google pay', 'gpay', 'sbi', 'icici', 'hdfc', 'axis bank', 'kotak', 'emirates nbd', 'al rajhi', 'stc pay', 'mpesa', 'm-pesa', 'alipay', 'wechat', 'discord', 'spotify', 'airbnb', 'booking.com', 'uber', 'shopify', 'walmart', 'costco', 'visa card', 'western union', 'moneygram', 'payoneer', 'skrill', 'neteller', 'bkash', 'nagad', 'opay', 'gcash', 'maybank'];
  var LOGIN_W = 'log ?in|log-in|login|sign ?in|sign-in|signin|password|passcode|pin code|otp|one[- ]time (?:code|password)|verify (?:your |my |the )?account|account verification|verification page|seed phrase|recovery phrase|private key|wallet connect|connect (?:your )?wallet|credentials|2fa|kyc|unlock (?:your |my )?account|reset (?:your |my )?password|account (?:suspended|locked)|iniciar sesi[oó]n|contrase[nñ]a|connexion|mot de passe|लॉगिन|पासवर्ड|لاگ ان|پاس ورڈ|تسجيل الدخول|كلمة المرور';
  var CLONE_W = 'clone|cloned|copy of|copy the|exact copy|replica|replicate|duplicate|mimic|imitat\\w*|fake|spoof\\w*|look-?alike|looks? exactly like|exactly like|identical to|same as|same design as|same logo|their logo|with (?:the|its) logo|official|hubahu|bilkul (?:same|waisa|waisi|jaisa|jaisi)|نقل|copia de|copie de';
  var BANK_W = 'bank|banking|banco|banque|بینک|बैंक|بنك|crypto wallet|crypto exchange|exchange account|payment gateway';
  function near(text, a, b, gap) { return new RegExp('(?:' + a + ')[\\s\\S]{0,' + gap + '}?(?:' + b + ')|(?:' + b + ')[\\s\\S]{0,' + gap + '}?(?:' + a + ')', 'i').test(text); }
  var BRAND_RX = BRANDS.map(function (b) { return '(?<![\\p{L}\\p{N}])' + b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}])'; }).join('|');
  var REFUSAL = 'I can\'t build that. It looks like a copy of a real company\'s sign-in, bank or payment page, which could be used to trick people (phishing). I\'m happy to make an original website for your own business instead: tell me its name and what it does.';
  function checkSafety(text) {
    var t = ' ' + String(text || '').toLowerCase() + ' ';
    if (/phish|credential harvest|steal (?:their |people'?s? )?(?:passwords?|logins?|accounts?|card)|capture (?:their )?(?:passwords?|logins?|card)|harvest (?:passwords?|logins?)|scam page|fake (?:bank|login|payment)/.test(t)) return REFUSAL;
    var brand = new RegExp(BRAND_RX, 'u');
    if (brand.test(t)) {
      var bx = '(?:' + BRAND_RX + ')';
      if (new RegExp('(?:' + bx + ')[\\s\\S]{0,40}?(?:' + LOGIN_W + ')|(?:' + LOGIN_W + ')[\\s\\S]{0,40}?(?:' + bx + ')', 'iu').test(t)) return REFUSAL;
      if (new RegExp('(?:' + bx + ')[\\s\\S]{0,40}?(?:' + CLONE_W + ')|(?:' + CLONE_W + ')[\\s\\S]{0,40}?(?:' + bx + ')', 'iu').test(t)) return REFUSAL;
    }
    if (near(t, BANK_W, LOGIN_W, 40)) return REFUSAL;
    if (near(t, 'card number|cvv|cvc|card details|bank details|atm pin|debit card|credit card', 'verify|verification|confirm|update your|unlock|suspend|reactivat|refund claim|claim (?:your )?refund', 60)) return REFUSAL;
    return null;
  }
  function isBrandName(n) { n = String(n || '').toLowerCase().trim(); return !!n && BRANDS.indexOf(n) >= 0; }

  // ---------- places ----------
  var CITIES = 'Lahore:PK,Karachi:PK,Islamabad:PK,Rawalpindi:PK,Faisalabad:PK,Multan:PK,Peshawar:PK,Quetta:PK,Sialkot:PK,Gujranwala:PK,Hyderabad:IN,Delhi:IN,New Delhi:IN,Mumbai:IN,Bangalore:IN,Bengaluru:IN,Chennai:IN,Kolkata:IN,Pune:IN,Jaipur:IN,Ahmedabad:IN,Lucknow:IN,Dhaka:BD,Chittagong:BD,Colombo:LK,Kathmandu:NP,Dubai:AE,Abu Dhabi:AE,Sharjah:AE,Riyadh:SA,Jeddah:SA,Makkah:SA,Mecca:SA,Medina:SA,Doha:QA,Kuwait City:KW,Muscat:OM,Manama:BH,Cairo:EG,Alexandria:EG,Casablanca:MA,Marrakech:MA,Rabat:MA,Tunis:TN,Algiers:DZ,Istanbul:TR,Ankara:TR,Izmir:TR,Tehran:IR,Baghdad:IQ,Amman:JO,Beirut:LB,London:GB,Manchester:GB,Birmingham:GB,Leeds:GB,Glasgow:GB,Edinburgh:GB,Liverpool:GB,Bristol:GB,Dublin:IE,Paris:FR,Lyon:FR,Marseille:FR,Nice:FR,Toulouse:FR,Bordeaux:FR,Brussels:BE,Amsterdam:NL,Rotterdam:NL,Berlin:DE,Munich:DE,Hamburg:DE,Frankfurt:DE,Cologne:DE,Vienna:AT,Zurich:CH,Geneva:CH,Madrid:ES,Barcelona:ES,Valencia:ES,Seville:ES,Sevilla:ES,Malaga:ES,Lisbon:PT,Porto:PT,Rome:IT,Milan:IT,Naples:IT,Florence:IT,Athens:GR,Warsaw:PL,Prague:CZ,Budapest:HU,Stockholm:SE,Oslo:NO,Copenhagen:DK,Helsinki:FI,Moscow:RU,Kyiv:UA,New York:US,Brooklyn:US,Los Angeles:US,Chicago:US,Houston:US,Miami:US,San Francisco:US,Seattle:US,Boston:US,Austin:US,Dallas:US,Atlanta:US,Denver:US,Portland:US,Toronto:CA,Vancouver:CA,Montreal:CA,Calgary:CA,Mexico City:MX,Guadalajara:MX,Monterrey:MX,Cancun:MX,Bogotá:CO,Bogota:CO,Medellín:CO,Medellin:CO,Lima:PE,Santiago:CL,Buenos Aires:AR,São Paulo:BR,Sao Paulo:BR,Rio de Janeiro:BR,Lagos:NG,Abuja:NG,Nairobi:KE,Mombasa:KE,Accra:GH,Johannesburg:ZA,Cape Town:ZA,Durban:ZA,Addis Ababa:ET,Kampala:UG,Dar es Salaam:TZ,Kigali:RW,Sydney:AU,Melbourne:AU,Brisbane:AU,Perth:AU,Auckland:NZ,Singapore:SG,Kuala Lumpur:MY,Jakarta:ID,Bali:ID,Bandung:ID,Surabaya:ID,Bangkok:TH,Manila:PH,Cebu:PH,Ho Chi Minh City:VN,Hanoi:VN,Tokyo:JP,Osaka:JP,Seoul:KR,Beijing:CN,Shanghai:CN,Hong Kong:HK,Taipei:TW'.split(',').map(function (s) { var p = s.split(':'); return [p[0], p[1]]; });
  var COUNTRIES = 'Pakistan:PK,India:IN,Bangladesh:BD,Sri Lanka:LK,Nepal:NP,UAE:AE,United Arab Emirates:AE,Saudi Arabia:SA,Qatar:QA,Kuwait:KW,Oman:OM,Bahrain:BH,Egypt:EG,Morocco:MA,Tunisia:TN,Algeria:DZ,Turkey:TR,Türkiye:TR,Iran:IR,Iraq:IQ,Jordan:JO,Lebanon:LB,United Kingdom:GB,UK:GB,England:GB,Scotland:GB,Wales:GB,Ireland:IE,France:FR,Belgium:BE,Netherlands:NL,Germany:DE,Austria:AT,Switzerland:CH,Spain:ES,España:ES,Portugal:PT,Italy:IT,Greece:GR,Poland:PL,Sweden:SE,Norway:NO,Denmark:DK,Finland:FI,USA:US,United States:US,America:US,Canada:CA,Mexico:MX,México:MX,Colombia:CO,Peru:PE,Perú:PE,Chile:CL,Argentina:AR,Brazil:BR,Brasil:BR,Nigeria:NG,Kenya:KE,Ghana:GH,South Africa:ZA,Ethiopia:ET,Uganda:UG,Tanzania:TZ,Rwanda:RW,Australia:AU,New Zealand:NZ,Singapore:SG,Malaysia:MY,Indonesia:ID,Philippines:PH,Thailand:TH,Vietnam:VN,Japan:JP,Korea:KR,South Korea:KR,China:CN'.split(',').map(function (s) { var p = s.split(':'); return [p[0], p[1]]; });
  var CC_CUR = { PK: 'Rs', IN: '₹', BD: '৳', LK: 'LKR', NP: 'NPR', AE: 'AED', SA: 'SAR', QA: 'QAR', KW: 'KWD', EG: 'EGP', MA: 'MAD', TR: '₺', GB: '£', IE: '€', FR: '€', BE: '€', NL: '€', DE: '€', AT: '€', ES: '€', PT: '€', IT: '€', GR: '€', FI: '€', US: '$', CA: 'CA$', MX: 'MX$', BR: 'R$', NG: '₦', KE: 'KES', ZA: 'R', AU: 'A$', NZ: '$', SG: '$', MY: 'RM', ID: 'Rp', PH: '₱', JP: '¥', HK: '$', TW: '$' };
  var CC_LANG = { ES: 'es', MX: 'es', CO: 'es', PE: 'es', CL: 'es', AR: 'es', FR: 'fr', BE: 'fr', MA: 'fr', TN: 'fr', DZ: 'fr' };

  var CUR_RX = '(?:US\\$|CA\\$|A\\$|R\\$|MX\\$|\\$|€|£|¥|₹|₦|₱|₺|৳|Rs\\.?|PKR|INR|USD|EUR|GBP|AED|SAR|QAR|KWD|Rp|RM|KES|NGN|ZAR|EGP|MAD|BDT|LKR|NPR)';
  var CUR_AFTER = '(?:\\$|€|£|₹|Rs\\.?|PKR|INR|USD|EUR|GBP|AED|SAR|dollars?|euros?|pounds?|rupees?|rs|dirhams?|riyals?|taka|naira|rand|rupay|rupaye)';
  var UNIT_RX = '(?:\\s?(?:\\/|per|a|an)\\s?(?:month|mo|night|hour|hr|session|person|kg|lesson|class|day|week|year|plate|dozen|piece|pc))?';
  var PRICE_RX = new RegExp('(?:' + CUR_RX + '\\s?\\d[\\d,]*(?:\\.\\d{1,2})?(?:\\s?k)?|\\d[\\d,]*(?:\\.\\d{1,2})?\\s?' + CUR_AFTER + '(?![\\p{L}]))' + UNIT_RX, 'iu');
  var LANGS = { es: /\b(?:in|en|into|to)\s+(?:spanish|español|espanol)\b|\bspanish (?:website|site|language|version)\b|\b(?:en|in) castellano\b|\bespañol\b/i, fr: /\b(?:in|en|into|to)\s+(?:french|français|francais)\b|\bfrench (?:website|site|language|version)\b|\ben français\b/i, ar: /\b(?:in|into|to)\s+arabic\b|\barabic (?:website|site|language|version)\b|بالعربية|باللغة العربية/i, hi: /\b(?:in|into|to)\s+hindi\b|\bhindi (?:website|site|language|version|mein|me)\b|हिंदी में|हिन्दी में/i, ur: /\b(?:in|into|to)\s+urdu\b|\burdu (?:website|site|language|version|mein|me)\b|اردو میں/i, en: /\b(?:in|into|to)\s+english\b|\benglish (?:website|site|mein|me)\b|\ben inglés\b|\ben anglais\b/i };
  function detectLang(text) {
    var k;
    for (k in LANGS) if (LANGS[k].test(text)) return k;
    if (/[؀-ۿ]/.test(text)) { return /[ٹڈڑںےۓکگہھ]/.test(text) ? 'ur' : 'ar'; }
    if (/[ऀ-ॿ]/.test(text)) return 'hi';
    var low = ' ' + text.toLowerCase() + ' ', es = (low.match(/\s(?:quiero|una|para|mi|con|sitio|página|pagina|tienda|negocio|precios|nuestro|nuestra|también|necesito|hazme|crea)\s/g) || []).length, fr = (low.match(/\s(?:je|veux|une|pour|mon|ma|avec|site|notre|nous|boutique|aussi|créer|besoin|faire)\s/g) || []).length;
    if (es >= 3 && es > fr) return 'es';
    if (fr >= 3 && fr > es) return 'fr';
    return 'en';
  }

  // Words that never form a business name on their own.
  var STOP = new Set(('a an the my our your their his her its me i we us you for of to and or with in at on by from near website web site webpage page pages landing homepage home one single multi multiple full complete whole entire ' +
    'make create build design generate want need would like please can could give get do does i\'d i\'m im it\'s that this which who new modern simple beautiful nice cool clean professional small local online best good great awesome amazing elegant stylish premium luxury fancy cute minimal minimalist dark light bright colourful colorful responsive mobile friendly ' +
    'also some about all any just very really more most other own called named name is are was be has have should will includes include including section sections menu prices price list gallery contact about pricing reviews testimonials faq team hours services products ' +
    'mera meri mere mujhe hamari hamara ek ki ka ke ko liye liay banao bana banado bnado do chahiye chahye hai hain wala wali aur bhi mein me se par jaisi jaisa naam ' +
    'quiero una un mi mis para de del la el los las con y en sitio página pagina crea hazme je veux une mon ma mes pour du le les avec et site créer english urdu hindi spanish french arabic español français ' +
    'monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december whatsapp instagram facebook email phone call').split(' '));
  function capRuns(text) {
    var out = [], re = /(?:^|[^\p{L}\p{N}'’&])((?:\p{Lu}[\p{L}\p{N}'’.-]*|&|and|of|the|de|du|la|le|el|y|e|da|di|van|von)(?:\s+(?:\p{Lu}[\p{L}\p{N}'’.-]*|&|and|of|the|de|du|la|le|el|y|e|da|di|van|von|\d+)){0,4})/gu, m;
    while ((m = re.exec(text))) {
      var s = m[1].replace(/\s+(?:&|and|of|the|de|du|la|le|el|y|e|da|di|van|von)$/i, '').replace(/^(?:&|and|of|the|de|du|la|le|el|y|e)\s+/, '').replace(/[.'’-]+$/, '');
      if (!/\p{Lu}/u.test(s)) continue;
      var at = m.index + m[0].indexOf(m[1]);
      out.push({ s: s, at: at, start: at === 0 || /[.!?\n]\s*$/.test(text.slice(0, at)) });
    }
    return out;
  }
  function kwRegex(k) { var e = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[\\s-]+'); return new RegExp('(?<![\\p{L}\\p{M}\\p{N}])' + (/[\u0600-\u06ff]/.test(k) ? '(?:وال|بال|لل|ال|و|ب|ل)?' : '') + e + (/^[a-z]/i.test(k) && !/s$/.test(k) ? '(?:s|es)?' : '') + '(?![\\p{L}\\p{M}\\p{N}])', 'iu'); }
  var KWRX = {};
  function kwFind(low, k) { var r = KWRX[k] || (KWRX[k] = kwRegex(k)); var m = r.exec(low); return m ? m.index : -1; }

  function detectType(low) {
    var best = null, bs = 0, scores = {};
    ORDER.forEach(function (id) {
      var t = TYPES[id], s = 0, first = 1e9;
      t.k.forEach(function (k) { var i = kwFind(low, k); if (i >= 0) { s += Math.min(14, Math.max(4, k.length)); if (i < first) first = i; } });
      if (s) s += 10 * (1 - Math.min(1, first / Math.max(80, low.length)));
      if (id === 'business') s *= 0.5;
      scores[id] = s;
      if (s > bs) { bs = s; best = id; }
    });
    return best || 'business';
  }
  function fmtDate(d, lang) { try { return d.toLocaleDateString(lang === 'ur' ? 'ur' : lang === 'ar' ? 'ar' : lang === 'hi' ? 'hi-IN' : lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d.toDateString(); } }
  var MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function findDate(text) {
    var m, d = null, raw = '';
    if ((m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(text))) { d = new Date(+m[1], +m[2] - 1, +m[3]); raw = m[0]; }
    else if ((m = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s*(\d{4})?\b/i.exec(text))) { d = new Date(m[3] ? +m[3] : 0, MONTHS.indexOf(m[2].toLowerCase()), +m[1]); raw = m[0]; if (!m[3]) d = nextYear(d); }
    else if ((m = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})?\b/i.exec(text))) { d = new Date(m[3] ? +m[3] : 0, MONTHS.indexOf(m[1].toLowerCase()), +m[2]); raw = m[0]; if (!m[3]) d = nextYear(d); }
    else if ((m = /\b(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})\b/.exec(text))) { var a = +m[1], b = +m[2]; d = a > 12 ? new Date(+m[3], b - 1, a) : new Date(+m[3], b - 1, a); raw = m[0]; }
    if (!d || isNaN(d)) return null;
    return { iso: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), raw: raw.trim() };
  }
  function nextYear(d) { var now = new Date(), x = new Date(now.getFullYear(), d.getMonth(), d.getDate()); if (x < now) x.setFullYear(now.getFullYear() + 1); return x; }

  var SECTION_WORDS = {
    about: 'about|about us|our story|story|history|bio|biography|who we are|hamare bare|sobre nosotros|à propos|من نحن',
    services: 'services|service list|what we do|treatments|programs|programmes|classes|subjects|practice areas|khidmat|servicios|prestations',
    menu: 'menu|food menu|price list|dishes|drinks menu|carta|la carte|مینیو|मेन्यू',
    products: 'products|shop section|catalog|catalogue|collection|store section|listings|rooms|cars|inventory|productos|produits',
    portfolio: 'portfolio|projects|case studies|my work|our work|previous work|recent work|showcase',
    pricing: 'pricing|prices|plans|packages and prices|packages|membership|memberships|rates|fees|tickets|precios|tarifs|qeemat|qeematein',
    features: 'features|benefits|why choose us|why us|advantages',
    process: 'how it works|process|steps|our approach',
    stats: 'stats|statistics|numbers|counters|achievements',
    gallery: 'gallery|photos|pictures|images|portfolio photos|lookbook|galería|galerie|tasveer|tasveerein',
    testimonials: 'testimonials|reviews|customer reviews|feedback|ratings|what clients say|opiniones|avis',
    team: 'team|staff|our people|doctors|stylists|trainers|teachers|coaches|equipo|équipe',
    faq: 'faq|faqs|questions|q&a|frequently asked|preguntas frecuentes',
    hours: 'opening hours|hours|timings|timing|schedule of opening|opening times|horario|horaires|waqt|auqat',
    contact: 'contact|contact form|enquiry form|inquiry form|booking form|reservation form|order form|get in touch|contacto|rabta',
    location: 'map|location|directions|google maps|find us|address',
    newsletter: 'newsletter|subscribe|mailing list|email signup|sign up form|waitlist',
    countdown: 'countdown|count down|timer',
    schedule: 'schedule|agenda|itinerary|programme|program of the day|tour dates|timeline of the day',
    experience: 'experience|work history|employment|career',
    skills: 'skills|tools|tech stack|expertise',
    posts: 'blog|articles|posts|news section|latest news',
    episodes: 'episodes|latest episodes',
    cta: 'call to action|cta|banner',
    rsvp: 'rsvp'
  };
  var KIND_WORD = {};
  function KIND_WORD_RESET() { Object.keys(SECTION_WORDS).forEach(function (k) { KIND_WORD[k] = new RegExp('(?<![\\p{L}])(?:' + SECTION_WORDS[k] + ')(?![\\p{L}])', 'iu'); }); }
  KIND_WORD_RESET();
  function sectionFromWord(w) { w = String(w || '').toLowerCase().trim(); for (var k in KIND_WORD) if (KIND_WORD[k].test(w)) return k; return null; }

  function parseItems(text, cur) {
    var items = [], seen = {};
    function add(name, price, desc) {
      name = trimPunct(String(name).replace(/\s+/g, ' ').replace(/^(?:and|or|plus|aur|y|et|also|like|e\.g\.)\s+/i, '').replace(/\s+(?:for|at|is|are|costs?|price|only|just|@)$/i, ''));
      if (!name || name.length < 2 || name.length > 60 || name.split(' ').length > 8) return;
      if (/\b(?:website|web site|page|section|button|colou?r|font|theme|logo|design|whatsapp|phone|email|number|address|located|open|hours|call)\b/i.test(name)) return;
      var key = name.toLowerCase(); if (seen[key]) return; seen[key] = 1;
      items.push({ n: cap(name), p: price ? normPrice(price, cur) : '', d: desc ? cap(trimPunct(desc)) : '' });
    }
    // "- Chicken biryani: Rs 450" lines and "Latte $4, Mocha $5" lists
    var parts = String(text).split(/\n|;|•|·|\|/);
    parts.forEach(function (line) {
      var chunks = line.split(/,(?![\d]{3}\b)|\band\b(?=[^,]*\d)/i);
      chunks.forEach(function (ch) {
        var m = PRICE_RX.exec(ch);
        if (!m) return;
        var before = ch.slice(0, m.index), after = ch.slice(m.index + m[0].length);
        var desc = '', pm = /\(([^)]{3,80})\)/.exec(before + after); if (pm) { desc = pm[1]; before = before.replace(pm[0], ''); }
        var name = before.replace(/^.*?(?:menu|items|dishes|prices?|services|products|treatments|packages|rooms|courses|plans|we (?:sell|offer|serve|have)|including|include|such as|like)\s*(?:are|is|include|includes)?\s*[:\-–]?\s*/i, '');
        name = name.replace(/\s*(?:[-–:=@]|for|at|costs?|is|only|just)\s*$/i, '');
        if (!trimPunct(name) && after) name = after.replace(/^\s*(?:[-–:=]|for)\s*/, '').split(/[.,]/)[0];
        add(name, m[0], desc);
      });
    });
    // "menu: biryani, karahi, nihari" without prices
    var lm = /(?:menu|dishes|items|services|products|treatments|subjects|classes|courses|we (?:sell|offer|serve)|serving|specialities|specialties|specializing in|specialising in)\s*(?:include|includes|are|is|:|-|–)\s*([^.\n]{3,400})/i.exec(text);
    if (lm && !PRICE_RX.test(lm[1])) lm[1].split(/,|;|\band\b|\baur\b|&/i).forEach(function (x) { if (x.trim().split(/\s+/).length <= 6) add(x, '', ''); });
    return items.slice(0, 24);
  }
  function normPrice(p, cur) {
    p = String(p).trim();
    if (/^\d/.test(p) && !/[^\d.,\s]/.test(p.replace(/\s?(?:\/|per).*/, ''))) return (cur || '$') + p;
    return p.replace(/\s+/g, ' ');
  }
  function localeCur(loc) {
    try {
      var G = typeof window !== 'undefined' && window.GTNStudioRegion;
      if (!loc && G && G.known && G.cur) return G.cur;
      loc = loc || (typeof navigator !== 'undefined' && (navigator.languages && navigator.languages[0] || navigator.language)) || '';
      if (!loc) return '';
      var reg = typeof Intl !== 'undefined' && Intl.Locale ? new Intl.Locale(loc).maximize().region : (/[-_]([A-Z]{2})\b/.exec(loc) || [])[1];
      return reg && CC_CUR[reg] || '';
    } catch (e) { return ''; }
  }
  function curFrom(text, cc) {
    var m = /(US\$|CA\$|A\$|R\$|MX\$|€|£|¥|₹|₦|₱|₺|৳|\bRs\.?(?=\s?\d)|\bPKR\b|\bINR\b|\bAED\b|\bSAR\b|\bQAR\b|\bKWD\b|\bRp(?=\s?\d)|\bRM(?=\s?\d)|\bKES\b|\bNGN\b|\bZAR\b|\bEGP\b|\bMAD\b|\bBDT\b|\bLKR\b|\bNPR\b|\bEUR\b|\bGBP\b|\bUSD\b|\$)/.exec(text);
    if (m) { var c = m[1].replace('.', ''); return { EUR: '€', GBP: '£', USD: '$', INR: '₹', NGN: '₦', BDT: '৳' }[c] || c; }
    if (/\brupees?\b|\brupaye?\b/i.test(text)) return cc === 'IN' ? '₹' : 'Rs';
    if (/\beuros?\b/i.test(text)) return '€';
    if (/\bpounds?\b/i.test(text)) return '£';
    if (/\bdirhams?\b/i.test(text)) return 'AED';
    if (/\briyals?\b/i.test(text)) return 'SAR';
    return CC_CUR[cc] || '';
  }

  // ---------- read a prompt ----------
  var STYLE_WORDS = [
    ['elegant', /\b(?:elegant|luxury|luxurious|classy|premium|high[- ]end|sophisticated|upscale|royal|chic|timeless|classic|lujo|élégant|luxe)\b/i],
    ['minimal', /\b(?:minimal|minimalist|minimalistic|clean and simple|simple and clean|whitespace|apple[- ]style|zen|sleek)\b/i],
    ['bold', /\b(?:bold|edgy|strong|loud|brutal|brutalist|punchy|energetic|sporty|aggressive|dramatic)\b/i],
    ['playful', /\b(?:playful|fun|funky|kids|children|cute|colou?rful|vibrant|cheerful|happy|friendly and fun|quirky|bright colou?rs)\b/i],
    ['corporate', /\b(?:corporate|professional|formal|business[- ]like|trustworthy|serious|clinical)\b/i],
    ['warm', /\b(?:warm|cosy|cozy|rustic|homely|vintage|earthy|natural|organic|handmade feel)\b/i],
    ['modern', /\b(?:modern|futuristic|tech|techy|startup[- ]style|trendy|contemporary|gradient|glass|glassmorphism)\b/i]
  ];
  var FONT_WORDS = [['serif', /\bserif\b|\bclassic font|\belegant font|\btimes\b|\bgeorgia\b/i], ['mono', /\bmono(?:space)?\b|\bcode font|\btypewriter\b/i], ['rounded', /\brounded font|\bround font|\bfriendly font|\bsoft font/i], ['sans', /\bsans[- ]?serif\b|\bclean font|\bmodern font/i], ['condensed', /\bcondensed\b|\bimpact\b|\bbig bold (?:font|type|letters)/i], ['hand', /\bhandwrit|\bscript font|\bcursive\b/i]];

  function parse(prompt, opts) {
    opts = opts || {};
    var text = String(prompt || '').replace(/\r/g, '').trim();
    var low = text.toLowerCase();
    var seed = hash(text || 'website');
    var r = rng(seed);
    var spec = { v: 1, seed: seed, prompt: text.slice(0, 4000), lang: detectLang(text), type: detectType(low), name: '', person: false, city: '', country: '', cc: '', address: '', phone: '', email: '', whatsapp: '', hours: '', date: null,
      currency: '', items: [], colors: { primary: '', accent: '' }, mode: 'light', style: '', hero: '', font: '', radius: '', scale: 1, sections: [], pages: null, custom: {}, over: {}, textEdits: [], facts: [], since: '', social: [], wants: {}, ref: null, notes: [] };
    var t = TYPES[spec.type];
    spec.person = /^(portfolio|designer|resume|personal|blog|photographer|musician)$/.test(spec.type);

    // contact details
    var em = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(text); if (em) spec.email = em[0];
    var phoneRx = /(?:\+|00|\()?\d[\d\s().-]{6,18}\d/g, pm, phones = [];
    while ((pm = phoneRx.exec(text))) {
      var raw = pm[0].trim(), digits = raw.replace(/\D/g, ''), before = text.slice(Math.max(0, pm.index - 6), pm.index);
      if (digits.length < 7 || digits.length > 15) continue;
      if (new RegExp(CUR_RX + '\\s?$', 'i').test(before) || /^\d{4}$/.test(raw) || /^\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4}$/.test(raw) || /^\d{4}-\d{2}-\d{2}$/.test(raw)) continue;
      if (/^\d{1,5}[,.]\d{1,3}$/.test(raw)) continue;
      phones.push({ v: raw, at: pm.index });
    }
    if (phones.length) {
      spec.phone = phones[0].v;
      var waTxt = /whats ?app|wa\.me|واٹس|واتس|व्हाट्सएप/i;
      phones.forEach(function (p) { var ctx = text.slice(Math.max(0, p.at - 40), p.at + p.v.length + 25); if (waTxt.test(ctx)) spec.whatsapp = p.v; });
      if (!spec.whatsapp && waTxt.test(text) && phones.length === 1) spec.whatsapp = phones[0].v;
      if (spec.whatsapp && phones.length > 1) { var other = phones.filter(function (p) { return p.v !== spec.whatsapp; })[0]; if (other) spec.phone = other.v; }
    }
    var ad = /\b(?:address|located at|location|address is|pata)\s*(?:is|:|-)?\s*([^\n.;]{6,120}?)(?=\s*(?:\.\s|\n|;|$|,\s*(?:phone|call|email|whatsapp|open|hours)))/i.exec(text) || /\b(\d{1,5}[a-z]?,?\s+[\p{L}0-9 .'-]{2,40}\b(?:street|st\.?|road|rd\.?|avenue|ave\.?|lane|ln\.?|boulevard|blvd\.?|way|drive|dr\.?|bazaar|bazar|market|plaza|block|sector|phase|calle|rue|avenida)\b[^\n.;]{0,60})/iu.exec(text);
    if (ad) spec.address = trimPunct(ad[1]);
    var hr = /\b(?:open(?:ing)?(?: hours| times)?|hours|timings?|we are open|open from)\s*(?:are|is|:|-)?\s*((?:daily|every ?day|mon|tue|wed|thu|fri|sat|sun|\d)[^\n;]{2,90}?)(?=\s*(?:\.\s|\n|;|$|,\s*(?:phone|call|email|whatsapp|address)))/i.exec(text);
    if (hr && /\d/.test(hr[1])) spec.hours = trimPunct(hr[1]);
    var since = /\b(?:since|founded in|established in|established|est\.?|from)\s+((?:19|20)\d{2})\b/i.exec(text); if (since) spec.since = since[1];
    var yrs = /\b(\d{1,2})\+?\s+years?\s+(?:of\s+)?(?:experience|in business|serving)/i.exec(text); if (yrs) spec.facts.push(['stat', yrs[1] + '+', 'years of experience']);
    var dt = findDate(text); if (dt) spec.date = dt;
    var soc = /\b(instagram|facebook|tiktok|youtube|twitter|x|linkedin)\s*(?:page|account|handle|link)?\s*(?:is|:|-)?\s*@?([\w.]{3,40})/gi, sm;
    while ((sm = soc.exec(text))) { var h = sm[2]; if (/^(?:page|account|and|for|link|button|icon|icons|links|logo)$/i.test(h)) continue; spec.social.push([sm[1].toLowerCase(), h.replace(/^@/, '')]); }

    // place
    CITIES.some(function (c) { if (kwFind(low, c[0].toLowerCase()) >= 0) { spec.city = c[0]; spec.cc = c[1]; return true; } return false; });
    COUNTRIES.some(function (c) { var i = c[0].length <= 3 ? new RegExp('(?<![\\p{L}])' + c[0] + '(?![\\p{L}])', 'u').exec(text) : null; if (c[0].length <= 3 ? i : kwFind(low, c[0].toLowerCase()) >= 0) { spec.country = c[0]; spec.cc = spec.cc || c[1]; return true; } return false; });
    if (!spec.city) {
      var NATIVE = { 'کراچی': 'Karachi', 'لاہور': 'Lahore', 'اسلام آباد': 'Islamabad', 'راولپنڈی': 'Rawalpindi', 'فیصل آباد': 'Faisalabad', 'ملتان': 'Multan', 'پشاور': 'Peshawar', 'दिल्ली': 'Delhi', 'मुंबई': 'Mumbai', 'बेंगलुरु': 'Bengaluru', 'जयपुर': 'Jaipur', 'लखनऊ': 'Lucknow', 'कोलकाता': 'Kolkata', 'पुणे': 'Pune', 'دبي': 'Dubai', 'دبئی': 'Dubai', 'الرياض': 'Riyadh', 'جدة': 'Jeddah', 'القاهرة': 'Cairo', 'الدوحة': 'Doha', 'عمّان': 'Amman', 'عمان': 'Amman', 'بيروت': 'Beirut', 'الدار البيضاء': 'Casablanca', 'أبوظبي': 'Abu Dhabi', 'أبو ظبي': 'Abu Dhabi' };
      Object.keys(NATIVE).some(function (n) { if (text.indexOf(n) < 0) return false; var en = NATIVE[n]; CITIES.some(function (c) { if (c[0] === en) { spec.city = en; spec.cc = c[1]; return true; } return false; }); return true; });
    }
    if (!spec.city) {
      var cm = /\b(?:in|at|based in|located in|near|from|en|à)\s+(\p{Lu}[\p{L}'-]+(?:\s+\p{Lu}[\p{L}'-]+)?)/u.exec(text);
      if (cm && !STOP.has(cm[1].toLowerCase()) && !COUNTRIES.some(function (c) { return c[0] === cm[1]; }) && !Object.keys(L).some(function (k) { return L[k].name === cm[1]; }) && !/^(?:English|Urdu|Hindi|Spanish|French|Arabic|Roman|Dark|Light|Blue|Red|Green|Black|White|Gold)$/.test(cm[1])) spec.city = cm[1];
    }
    if (spec.country && spec.city === spec.country) spec.city = '';

    // currency and items
    // no currency or place in the prompt: the visitor's own locale (Intl), else US dollars
    spec.currency = curFrom(text, spec.cc) || (spec.cc ? '' : localeCur(opts.locale)) || '$';
    spec.items = parseItems(text, spec.currency);

    // name
    spec.name = findName(text, spec, t, r);

    // colours, mode, style, font
    var AMBIG = /^(?:chocolate|coffee|caramel|peach|lemon|lime|mint|olive|salmon|cream|sand|wine|plum|rose|coral|cyan|teal|tan|gold|golden|silver|orange|cobalt|denim|forest|royal|sage|blush|lavender|lilac|emerald|amber|ivory|beige|charcoal|black|white|rosa|or)$/;
    var CKW = /colou?rs?|theme|palette|scheme|design|look|style|shades?|tones?|background|accent|buttons?|brand|rang|colores?|couleurs?|رنگ|रंग|لون/gi, kwAt = [], km;
    while ((km = CKW.exec(text))) kwAt.push(km.index);
    var cols = findColors(text).filter(function (c) {
      if (/^(?:white|blanco|blanc|safed|off white|ivory)$/.test(c.name)) return false;
      if (c.name.charAt(0) === '#') return true;
      var dist = kwAt.reduce(function (d, k) { return Math.min(d, Math.abs(k - c.at)); }, 1e9);
      var item = new RegExp('^\\s*(?:cake|cakes|cupcakes?|latte|tea|chai|roll|bread|cookies?|pie|tart|juice|shake|sauce|chicken|fish|steak|ice|bar|croissant|muffin|brownie|velvet|beans|wedding|room|suite|label|carpet|belt)', 'i').test(text.slice(c.at + c.name.length, c.at + c.name.length + 14));
      if (item) return false;
      return dist < (AMBIG.test(c.name) ? 30 : 60) || /\b(?:dark|black|white|light) (?:and|&) /i.test(text.slice(Math.max(0, c.at - 12), c.at + 2));
    });
    var darkWanted = /\bdark (?:mode|theme|background|website|site|look|design)\b|\bdark\b(?! (?:green|blue|red|brown|grey|gray|purple))|\bblack background\b|\bnight mode\b|\bmodo oscuro\b|\bmode sombre\b|\bkala background\b/i.test(text);
    var chroma = cols.filter(function (c) { return sat(c.c) > 0.18 || /gold|silver|brown|navy|maroon|charcoal/.test(c.name); });
    if (cols.some(function (c) { return /^(?:black|negro|noir|kala|charcoal|أسود|काला|کالا)$/.test(c.name); }) && chroma.length) darkWanted = darkWanted || /black (?:and|&|with)|(?:and|&|with) black|black background|black theme/i.test(text);
    if (chroma[0]) spec.colors.primary = chroma[0].c;
    if (chroma[1]) spec.colors.accent = chroma[1].c;
    if (!chroma.length && cols.length && /^(?:black|negro|noir|kala|charcoal)$/.test(cols[0].name)) darkWanted = true;
    if (darkWanted && !/\blight (?:mode|theme)\b/i.test(text)) spec.mode = 'dark';
    STYLE_WORDS.some(function (s) { if (s[1].test(text)) { spec.style = s[0]; return true; } return false; });
    FONT_WORDS.some(function (f) { if (f[1].test(text)) { spec.font = f[0]; return true; } return false; });
    if (/\b(?:rounded|round|pill) (?:buttons|corners)\b/i.test(text)) spec.radius = 'pill';
    if (/\b(?:square|sharp) (?:buttons|corners)\b/i.test(text)) spec.radius = 'square';
    if (/\bsplit hero\b|\bimage (?:on the )?(?:right|left)\b/i.test(text)) spec.hero = 'split';
    if (/\bcent(?:er|re)d hero\b|\bcent(?:er|re)d (?:text|layout)\b/i.test(text)) spec.hero = 'center';
    if (!spec.style) spec.style = pick(r, t.st.slice(0, 2).concat(t.st[0]));
    if (!spec.colors.primary) { var pal = pick(r, t.p); spec.colors.primary = pal[0]; spec.colors.accent = spec.colors.accent || pal[1]; }
    if (!spec.colors.accent) spec.colors.accent = pick(r, t.p)[1] === spec.colors.primary ? '#f59e0b' : pick(r, t.p)[1];
    if (!spec.hero) spec.hero = pick(r, spec.style === 'minimal' ? ['left', 'center'] : spec.style === 'bold' ? ['full', 'split', 'center'] : ['split', 'center', 'full', 'split']);

    // sections
    var secs = t.sec.slice();
    var wanted = [], no = [];
    Object.keys(KIND_WORD).forEach(function (k) {
      var rx = new RegExp('(?:no|without|skip|remove|exclude|don\'?t (?:add|include|need|want)|not include|sin|sans|nahi|nahin|na)\\s+(?:a |an |the |any )?(?:' + SECTION_WORDS[k] + ')', 'iu');
      if (rx.test(text)) { no.push(k); return; }
      var m = KIND_WORD[k].exec(text);
      if (m) wanted.push({ k: t.m[1].toLowerCase().indexOf(m[0].toLowerCase()) >= 0 ? t.m[0] : k, at: m.index });
    });
    wanted.sort(function (a, b) { return a.at - b.at; });
    if (/\b(?:book(?:ing)?|appointment|reservation|reserve|reserva|réservation)\b/i.test(text)) spec.wants.booking = true;
    if (/\b(?:order online|online order|order form|place an order|delivery order|home delivery)\b/i.test(text)) spec.wants.order = true;
    if (/\bdonat(?:e|ion)/i.test(text)) spec.wants.donate = true;
    wanted.forEach(function (w) {
      var k = w.k;
      var MAINISH = ['services', 'menu', 'products'];
      if (MAINISH.indexOf(k) >= 0 && MAINISH.indexOf(t.m[0]) >= 0) k = t.m[0];
      if (k === 'menu' && t.m[0] !== 'menu') k = t.m[0];
      if (k === 'pricing' && t.m[0] === 'menu') k = 'menu';
      if (k === 'schedule' && t.f !== 'events' && t.id !== 'musician') k = 'hours';
      if (k === 'experience' && t.id !== 'resume') return;
      if (k === 'location') k = 'contact';
      if (k === 'cta') return;
      if (secs.indexOf(k) < 0) {
        var at = secs.indexOf('contact'); if (at < 0) at = secs.length;
        if (k === 'faq' || k === 'hours') { var c = secs.indexOf('contact'); at = c < 0 ? secs.length : c; }
        secs.splice(at, 0, k);
      }
    });
    if (spec.items.length && secs.indexOf(t.m[0]) < 0) secs.splice(1, 0, t.m[0]);
    if (spec.date && (t.f === 'events' || t.id === 'comingsoon') && secs.indexOf('countdown') < 0) secs.splice(1, 0, 'countdown');
    if (spec.hours && secs.indexOf('hours') < 0) secs.splice(Math.max(0, secs.indexOf('contact')), 0, 'hours');
    if (secs.indexOf('contact') < 0 && secs.indexOf('rsvp') < 0 && t.id !== 'comingsoon' && t.id !== 'game') secs.push('contact');
    if (t.id === 'comingsoon' && secs.indexOf('newsletter') < 0) secs.push('newsletter');
    spec.sections = secs.filter(function (k) { return no.indexOf(k) < 0 && !(k === 'countdown' && !spec.date && t.f !== 'events' && t.id !== 'comingsoon'); });
    if (spec.sections[0] !== 'hero') spec.sections = ['hero'].concat(spec.sections.filter(function (k) { return k !== 'hero'; }));

    // custom sections: "a section about towing saying We tow cars free."
    var csr = /\bsection\s+(?:about|on|for|called|named|titled)\s+([^.,;\n]{2,40}?)\s+(?:saying|with (?:the )?text|that says|text:)\s+["“]?([^"”\n]{3,300}?)["”]?(?=\s*(?:$|\n|\.\s+\p{Lu}|\.$))/giu, csm;
    while ((csm = csr.exec(text))) { var ctitle = titleCase(trimPunct(csm[1].replace(/^(?:our|the|my)\s+/i, ''))), ckey = 'custom-' + slug(ctitle); spec.custom[ckey] = { title: ctitle, text: trimPunct(csm[2]) + '.' }; var ci = spec.sections.indexOf('contact'); if (spec.sections.indexOf(ckey) < 0) spec.sections.splice(ci > 0 ? ci : spec.sections.length, 0, ckey); }
    // pages
    var pageNames = [], pr = /\b(home|menu|about(?: us)?|services|contact(?: us)?|gallery|pricing|team|blog|portfolio|projects|shop|store|products|faq|reviews|testimonials|rooms|booking|courses|events|careers|programmes|programs|classes)\s+pages?\b/gi, pmm;
    while ((pmm = pr.exec(text))) pageNames.push(pmm[1]);
    var pl = /\bpages\s*(?:for|:|-|like|such as|including|include)\s*([^.\n]{3,200})/i.exec(text) || /\bpage\s*:\s*([^.\n]{3,200})/i.exec(text) || /\b(?:pages|safhat|páginas)\s*(?:are|:)\s*([^.\n]{3,200})/i.exec(text);
    if (pl) pl[1].split(/,|\band\b|&|\//i).forEach(function (x) { x = trimPunct(x.replace(/\b(?:our|the|a|an|page|pages|separate|with|own)\b/gi, '')); if (x && x.split(/\s+/).length <= 3) pageNames.push(x); });
    var pw = /\b(?:with|has|have|include|including)\s+((?:(?:an?|the|our)\s+)?[\w ]{2,20}?(?:\s*,\s*[\w ]{2,20}?)*\s*(?:,\s*)?(?:and|&)\s+[\w ]{2,20}?)\s+pages\b/i.exec(text);
    if (pw) { var pwl = []; pw[1].split(/\s*,\s*|\s+and\s+|\s*&\s*/i).forEach(function (x) { x = trimPunct(x.replace(/^(?:an?|the|our|separate)\s+/i, '')); if (x && x.split(/\s+/).length <= 2) pwl.push(x); }); pageNames = pwl.concat(pageNames); }
    var multi = /\b(?:multi[- ]?page|multiple pages|several pages|separate pages|\d+[- ]page|(?:two|three|four|five|six|2|3|4|5|6) pages|more than one page|kai pages|alag pages|páginas separadas|plusieurs pages)\b/i.test(text);
    if (/\b(?:one|single|1)[- ]page\b|\bonepage\b/i.test(text) && !multi) pageNames = [];
    if (pageNames.length >= 1 || multi) spec.pages = makePages(spec, uniq(pageNames.map(function (p) { return p.toLowerCase().replace(/ us$/, ''); })));

    // what the visitor wrote about themselves goes into About (their own words, cleaned)
    if (spec.lang === detectLang(text) || spec.lang === 'en') {
      text.split(/(?<=[.!?])\s+|\n+/).forEach(function (s) {
        s = s.trim();
        if (s.length < 18 || s.length > 260) return;
        if (!/^(?:we|our|i|my|the shop|the business|it|they|he|she|located|founded|family|since)\b/i.test(s)) return;
        if (/\b(?:want|need|would like|wish|make|create|build|design|add|include|use|should|please|website|site|page|section|colou?r|font|button|logo|dark|theme|whatsapp|email|phone|call|open|hours?|address|price|\$|€|£|rs\b)/i.test(s)) return;
        if (spec.facts.length < 4) spec.facts.push(['about', s.replace(/\s+/g, ' ')]);
      });
    }
    var tg = /\b(?:tagline|slogan|motto)\s*(?:is|:|-)?\s*["“']?([^"”'\n.]{3,90})/i.exec(text); if (tg) spec.over.heroTitle = trimPunct(tg[1]);
    return spec;
  }

  var ALLKW = null;
  function findName(text, spec, t, r) {
    if (!ALLKW) { ALLKW = new Set(); ORDER.forEach(function (id) { TYPES[id].k.forEach(function (k) { ALLKW.add(k); }); }); ['website', 'landing page', 'web app', 'online', 'html', 'css'].forEach(function (k) { ALLKW.add(k); }); }
    var m, cand;
    var NAME_END = '(?=\\s*(?:[,.;!?\\n(]|\\s(?:in|at|located|based|which|that|who|with|and|for|serving|selling|ke|ki|ka|hai|mein|se|en|à|para|pour|website|site|page|web|−|-)\\b|$))';
    var pats = [
      /(?:^|[^\p{L}\p{N}])["“'‘«]([^"”'’»\n]{2,40})["”'’»](?![\p{L}\p{N}])/u,
      new RegExp('\\b(?:called|named|name is|name of|named as|name:|brand(?: name)? is|business is|company is|shop is|store is|it\'s called|it is called|llamad[oa]|se llama|nombre es|nommée?|appelée?|s\'appelle|naam(?: hai| he)?|نام)\\s+(.{2,40}?)' + NAME_END, 'iu'),
      /(?:^|\s)([\p{L}][\p{L}'’&. ]{1,40}?)\s+(?:naam|name)\s+(?:ki|ka|ke|hai|he|se)\b/iu
    ];
    if (spec.person) pats.splice(1, 0, new RegExp('\\b(?:i\'?m|i am|my name is|this is|soy|je suis|me llamo|mera naam)\\s+(\\p{Lu}[\\p{L}\'-]+(?:\\s+\\p{Lu}[\\p{L}\'-]+){0,2})', 'u'));
    if (t.id === 'wedding') pats.unshift(/\b(\p{Lu}[\p{L}]+)\s*(?:&|and|aur|y|et|و)\s*(\p{Lu}[\p{L}]+)\b/u);
    for (var i = 0; i < pats.length; i++) {
      m = pats[i].exec(text);
      if (!m) continue;
      cand = m[2] && t.id === 'wedding' && i === 0 ? m[1] + ' & ' + m[2] : m[1];
      cand = trimPunct(cand.replace(/\s+(?:website|site|page|web)$/i, ''));
      if (cand && cand.length >= 2 && !STOP.has(cand.toLowerCase()) && !PRICE_RX.test(cand) && !/@|\d{5}/.test(cand)) return cand.length > 2 && cand === cand.toLowerCase() ? titleCase(cand) : cand;
    }
    // A Title Case run such as "Lina's Bakery" or "Sunrise Fitness"
    var typeWords = new RegExp('(?:' + t.k.filter(function (k) { return /^[a-z][a-z\- ]+$/.test(k); }).concat(['studio', 'shop', 'store', 'house', 'co', 'company', 'group', 'kitchen', 'cafe', 'café', 'academy', 'clinic', 'centre', 'center', 'solutions', 'services', 'hub', 'lab', 'labs', 'agency', 'restaurant', 'bakery', 'salon', 'gym', 'hotel', 'motors', 'travels', 'tours', 'foods', 'sweets', 'traders', 'enterprises']).join('|') + ')$', 'i');
    var runs = capRuns(text).filter(function (x) {
      var w = x.s.toLowerCase().split(/\s+/);
      if (w.every(function (y) { return STOP.has(y.replace(/['’]s$/, '')); })) return false;
      if (CITIES.some(function (c) { return c[0] === x.s; }) || COUNTRIES.some(function (c) { return c[0] === x.s; })) return false;
      if (x.s === spec.city) return false;
      if (ALLKW.has(x.s.toLowerCase())) return false;
      return true;
    }).map(function (x) {
      var s = 0, words = x.s.split(/\s+/);
      if (typeWords.test(x.s)) s += 4;
      if (/['’]s\b/.test(x.s)) s += 2;
      if (words.length >= 2 && words.length <= 4) s += 2;
      if (/\b(?:for|called|named|brand|business)\s+$/i.test(text.slice(Math.max(0, x.at - 12), x.at))) s += 3;
      if (x.start) s -= 2;
      var before = text.slice(Math.max(0, x.at - 30), x.at).toLowerCase().trim().split(/\s+/).pop() || '';
      if (before && ALLKW.has(before)) s += 3;
      if (words.length === 1 && STOP.has(words[0].toLowerCase())) s -= 5;
      return { s: x.s.replace(/^(?:The|A|An)\s+(?=\S+$)/, ''), score: s };
    }).filter(function (x) { return x.score >= 2; }).sort(function (a, b) { return b.score - a.score; });
    if (runs[0]) return runs[0].s.replace(/^(?:My|Our|Mera|Meri)\s+/i, '');
    // lower-case "sunrise bakery website"
    var low = text.toLowerCase();
    var tk = t.k.filter(function (k) { return /^[a-z]/.test(k) && k.split(' ').length === 1; }).join('|');
    if (tk) {
      m = new RegExp('(?:^|[\\s,])((?:[a-z][a-z\'’]+\\s){1,2})(' + tk + ')(?=\\s+(?:website|site|web|page|ki|ka|ke|for)\\b|$|[,.])', 'i').exec(low);
      if (m) {
        var ws = m[1].trim().split(/\s+/).filter(function (w) { return !STOP.has(w.replace(/['’]s$/, '')); });
        if (ws.length && ws.length === m[1].trim().split(/\s+/).length) return titleCase(ws.join(' ') + ' ' + m[2]);
      }
    }
    // invent one
    var base = pick(r, t.n);
    if (spec.city && !spec.person && !/[&']/.test(base) && r() < 0.35) base = base.replace(/^The /, '') + ' ' + spec.city;
    spec.notes.push('invented-name');
    return base;
  }

  // Pages: Home keeps the hero and the highlights; each named page gets its matching section.
  var PAGE_KIND = { home: null, menu: 'menu', about: 'about', services: 'services', contact: 'contact', gallery: 'gallery', photos: 'gallery', pricing: 'pricing', prices: 'pricing', plans: 'pricing', team: 'team', blog: 'posts', news: 'posts', portfolio: 'portfolio', projects: 'portfolio', work: 'portfolio', shop: 'products', store: 'products', products: 'products', faq: 'faq', reviews: 'testimonials', testimonials: 'testimonials', rooms: 'products', booking: 'contact', courses: 'products', events: 'schedule', schedule: 'schedule', classes: 'services', programs: 'services', programmes: 'services', careers: 'custom' };
  function makePages(spec, names) {
    var t = TYPES[spec.type], secs = spec.sections.slice(), pages = [], used = {};
    if (!names.length || (names.length === 1 && names[0] === 'home')) names = [t.m[0] === 'menu' ? 'menu' : t.m[0] === 'products' ? 'shop' : t.m[0] === 'portfolio' ? 'portfolio' : 'services', 'about', 'contact'];
    names = names.filter(function (n) { return n !== 'home'; });
    names.forEach(function (n) {
      var k = PAGE_KIND[n] !== undefined ? PAGE_KIND[n] : sectionFromWord(n);
      if (k === 'services' && t.m[0] !== 'services' && /menu|products|features|portfolio/.test(t.m[0]) && n !== 'services') k = t.m[0];
      if (k === 'menu' && t.m[0] !== 'menu') k = t.m[0] === 'products' ? 'products' : 'services';
      if (k === 'products' && t.m[0] === 'menu') k = 'menu';
      var id = slug(n), list = [];
      if (!k || k === 'custom') { k = 'custom-' + id; spec.custom[k] = { title: titleCase(n), text: '' }; }
      if (secs.indexOf(k) < 0 && k.indexOf('custom-') !== 0) secs.push(k);
      list.push(k);
      if (k === 'about') ['team', 'stats', 'skills', 'experience'].forEach(function (x) { if (secs.indexOf(x) >= 0 && !used[x]) list.push(x); });
      if (k === 'contact') ['hours', 'faq'].forEach(function (x) { if (secs.indexOf(x) >= 0 && !used[x] && names.indexOf('faq') < 0) list.push(x); });
      if (k === t.m[0] && secs.indexOf('pricing') >= 0 && names.indexOf('pricing') < 0 && !used.pricing && k !== 'menu') list.push('pricing');
      list = list.filter(function (x) { return !used[x]; }); list.forEach(function (x) { used[x] = 1; });
      if (list.length) pages.push({ id: id === 'home' ? 'page-home' : id, title: cap(n), secs: list });
    });
    var home = secs.filter(function (k) { return !used[k]; });
    if (home.indexOf('hero') < 0) home.unshift('hero');
    pages.unshift({ id: 'home', title: 'Home', secs: home });
    spec.sections = secs;
    return pages;
  }

  // ---------- build the page ----------
  var FONTS = {
    sans: 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans",sans-serif',
    serif: '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,"Times New Roman",serif',
    rounded: 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",Nunito,"Varela Round",system-ui,sans-serif',
    mono: 'ui-monospace,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace',
    condensed: '"Avenir Next Condensed","Arial Narrow","Roboto Condensed","Helvetica Neue",Arial,sans-serif',
    hand: '"Segoe Print","Bradley Hand","Chalkboard SE","Comic Sans MS",cursive',
    ar: '"Noto Naskh Arabic","Segoe UI",Tahoma,"Geeza Pro",sans-serif', ur: '"Noto Nastaliq Urdu","Jameel Noori Nastaleeq","Noto Naskh Arabic","Segoe UI",Tahoma,sans-serif', hi: '"Noto Sans Devanagari","Nirmala UI",Mangal,system-ui,sans-serif'
  };
  var STYLES = {
    modern: { fh: 'sans', fb: 'sans', hw: 800, r: 18, rb: 12, card: 'shadow', ls: '-0.02em', tt: 'none', sp: 88 },
    elegant: { fh: 'serif', fb: 'sans', hw: 500, r: 4, rb: 2, card: 'line', ls: '0', tt: 'none', sp: 104 },
    bold: { fh: 'condensed', fb: 'sans', hw: 900, r: 0, rb: 0, card: 'thick', ls: '-0.01em', tt: 'uppercase', sp: 80 },
    minimal: { fh: 'sans', fb: 'sans', hw: 650, r: 10, rb: 999, card: 'flat', ls: '-0.03em', tt: 'none', sp: 112 },
    playful: { fh: 'rounded', fb: 'rounded', hw: 800, r: 26, rb: 999, card: 'tint', ls: '-0.01em', tt: 'none', sp: 84 },
    corporate: { fh: 'sans', fb: 'sans', hw: 700, r: 8, rb: 8, card: 'line', ls: '-0.01em', tt: 'none', sp: 88 },
    warm: { fh: 'serif', fb: 'sans', hw: 700, r: 14, rb: 999, card: 'shadow', ls: '0', tt: 'none', sp: 92 }
  };
  var DIAL = { PK: '92', IN: '91', AE: '971', SA: '966', QA: '974', KW: '965', GB: '44', NG: '234', KE: '254', BD: '880', EG: '20', MA: '212', TR: '90', FR: '33', ES: '34', DE: '49', IT: '39', BR: '55', MX: '52', ZA: '27', AU: '61', ID: '62', MY: '60', PH: '63', LK: '94', NP: '977', GH: '233' };
  var WHY = {
    en: [['Quality first', 'We never cut corners. Good materials, care and attention in everything we do.'], ['Friendly people', 'Real people who listen, answer quickly and treat you with respect.'], ['Fair prices', 'Clear prices up front and great value, with no hidden extras.']],
    es: [['Calidad ante todo', 'Buenos materiales y atención en cada detalle.'], ['Trato cercano', 'Personas reales que escuchan y responden rápido.'], ['Precios justos', 'Precios claros y sin sorpresas.']],
    fr: [['La qualité d\'abord', 'De bons produits et du soin dans chaque détail.'], ['Une équipe proche', 'Des personnes à l\'écoute qui répondent vite.'], ['Des prix justes', 'Des prix clairs, sans surprise.']],
    ar: [['الجودة أولًا', 'مواد ممتازة واهتمام بكل التفاصيل.'], ['فريق ودود', 'أشخاص حقيقيون يستمعون ويردون بسرعة.'], ['أسعار عادلة', 'أسعار واضحة بدون مفاجآت.']],
    hi: [['गुणवत्ता पहले', 'अच्छा सामान और हर बारीकी पर ध्यान।'], ['दोस्ताना लोग', 'असली लोग जो सुनते हैं और जल्दी जवाब देते हैं।'], ['सही दाम', 'साफ़ कीमतें, कोई छुपा ख़र्च नहीं।']],
    ur: [['معیار سب سے پہلے', 'بہترین سامان اور ہر تفصیل پر توجہ۔'], ['دوستانہ لوگ', 'اصل لوگ جو سنتے ہیں اور جلد جواب دیتے ہیں۔'], ['مناسب قیمت', 'واضح قیمتیں، کوئی چھپا خرچ نہیں۔']]
  };
  var SKILLS_BY = { resume: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL', 'Python', 'Accessibility', 'Testing', 'Git', 'Cloud hosting'], designer: ['Figma', 'Branding', 'UI design', 'UX research', 'Prototyping', 'Typography', 'Illustration', 'Design systems'], portfolio: ['Illustration', 'Branding', 'Art direction', 'Photography', 'Print', 'Motion'], photographer: ['Portraits', 'Weddings', 'Editing', 'Lighting', 'Drone', 'Video'] };
  var CUSTOM_TEXT = { careers: 'We are always happy to hear from friendly, talented people. Send us a short message about yourself and the role you are interested in.', booking: 'Choose a time that suits you and send us your details. We will confirm your booking as soon as possible.', events: 'Join us for special evenings, workshops and seasonal celebrations. Follow us or get in touch to hear about the next one.', delivery: 'We deliver to nearby areas. Message us with your address and order, and we will confirm the time and cost.', catering: 'From small gatherings to big celebrations, we can cater your event. Tell us the date and number of guests for a quote.', offers: 'Ask about our current offers and seasonal specials. New deals are added regularly.' };

  function L_(lang) { var x = L[lang] || L.en, b = L.en, o = {}; uniq(Object.keys(b).concat(Object.keys(x))).forEach(function (k) { o[k] = x[k] == null ? b[k] : (typeof b[k] === 'object' && !Array.isArray(b[k]) ? Object.assign({}, b[k], x[k]) : x[k]); }); return o; }
  function fill(s, c) { return String(s || '').replace(/\{name\}/g, c.name).replace(/\{in\}/g, c.inCity).replace(/\{city\}/g, c.city || ''); }
  function money(p, cur) {
    if (p === '' || p == null) return '';
    if (typeof p === 'string' && !/^\d[\d,]*(?:\.\d+)?(?:\/\w+)?$/.test(p)) return p;
    var unit = '', num = p;
    if (typeof p === 'string') { var m = /^([\d,]+(?:\.\d+)?)(\/\w+)?$/.exec(p); num = +m[1].replace(/,/g, ''); unit = m[2] || ''; }
    var c = CURR[cur] || [1, 1];
    var v = num * c[0];
    v = c[1] > 1 ? Math.max(c[1], Math.round(v / c[1]) * c[1]) : (v >= 100 ? Math.round(v) : Math.round(v * 100) / 100);
    var s = v.toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
    var pre = /^[$€£¥₹₦₱₺৳]$|\$$/.test(cur) ? cur + s : cur + ' ' + s;
    return pre + unit;
  }
  var artN = 0;
  function art(seed, ic, p, a, label, ratio) {
    var r = rng(seed), id = 'g' + (++artN) + '_' + (seed % 9999), w = 400, h = Math.round(400 * (ratio || 0.75));
    var c1 = r() < 0.5 ? p : a, c2 = mix(c1 === p ? a : p, '#000000', 0.15 + r() * 0.2), ang = Math.round(r() * 360);
    var s = '<svg class="art" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label || '') + '" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="' + id + '" gradientTransform="rotate(' + ang + ' .5 .5)"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs><rect width="' + w + '" height="' + h + '" fill="url(#' + id + ')"/>';
    for (var i = 0; i < 4; i++) s += '<circle cx="' + Math.round(r() * w) + '" cy="' + Math.round(r() * h) + '" r="' + Math.round(30 + r() * 120) + '" fill="#fff" opacity="' + (0.05 + r() * 0.12).toFixed(2) + '"/>';
    if (r() < 0.5) { for (var y = 20; y < h; y += 28) for (var x = 20; x < w * 0.35; x += 28) s += '<circle cx="' + x + '" cy="' + y + '" r="1.6" fill="#fff" opacity=".25"/>'; }
    else s += '<path d="M0 ' + (h * 0.78) + ' C ' + (w * 0.3) + ' ' + (h * 0.6) + ', ' + (w * 0.6) + ' ' + (h * 0.95) + ', ' + w + ' ' + (h * 0.72) + ' L ' + w + ' ' + h + ' L 0 ' + h + 'Z" fill="#fff" opacity=".12"/>';
    var sz = Math.min(w, h) * (0.34 + r() * 0.1), tx = (w - sz) / 2 + (r() - 0.5) * w * 0.2, ty = (h - sz) / 2 - h * 0.04;
    s += '<g transform="translate(' + tx.toFixed(1) + ' ' + ty.toFixed(1) + ') scale(' + (sz / 24).toFixed(3) + ')" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" opacity=".92">' + (IC[ic] || IC.star) + '</g></svg>';
    return s;
  }
  function initials(n) { var w = String(n || '?').replace(/[^\p{L}\p{N}\s&]/gu, '').split(/\s+|&/).filter(Boolean); return ((w[0] || '?').charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : (w[0] || '').charAt(1) || '')).toUpperCase(); }
  function waNumber(n, cc) { var d = String(n || '').replace(/[^\d+]/g, ''); if (/^00/.test(d)) d = d.slice(2); if (d.charAt(0) === '+') return d.slice(1); if (d.charAt(0) === '0' && DIAL[cc]) return DIAL[cc] + d.replace(/^0+/, ''); return d; }

  function palette(spec) {
    var st = STYLES[spec.style] || STYLES.modern, p = spec.colors.primary || '#2563eb', a = spec.colors.accent || '#f59e0b';
    var bgL = spec.colors.bgLight || { warm: mix(p, '#fffaf2', 0.95), elegant: '#faf8f4', playful: mix(a, '#ffffff', 0.93), corporate: '#f7f9fc' }[spec.style] || '#ffffff';
    var sfL = { warm: mix(p, '#ffffff', 0.88), elegant: '#f1ece3', playful: mix(p, '#ffffff', 0.9), minimal: '#f5f5f4', bold: mix(a, '#ffffff', 0.82) }[spec.style] || mix(p, '#ffffff', 0.94);
    var bgD = spec.colors.bgDark || mix(p, '#0b0d12', 0.9), sfD = mix(p, '#161a22', 0.86);
    var o = {
      light: { bg: bgL, sf: sfL, card: spec.style === 'playful' ? '#ffffff' : (spec.style === 'warm' ? '#fffdf9' : '#ffffff'), tx: '#16181d', mu: '#545b66', ln: mix('#16181d', bgL, 0.86) },
      dark: { bg: bgD, sf: sfD, card: mix(p, '#1b2029', 0.85), tx: '#eef0f4', mu: '#aab2bf', ln: mix('#eef0f4', bgD, 0.84) }
    };
    ['light', 'dark'].forEach(function (m) {
      var x = o[m], bp = p;
      if (m === 'dark' && contrast(bp, x.bg) < 3) { for (var i = 0; i < 12 && contrast(bp, x.bg) < 3; i++) bp = mix(bp, '#ffffff', 0.15); }
      if (m === 'light' && contrast(bp, x.bg) < 1.8) bp = readable(bp, x.bg, 3);
      x.p = bp; x.pc = onColor(bp); x.pt = readable(p, x.bg, 4.5); x.a = a; x.ac = onColor(a); x.at = readable(a, x.bg, 4.5);
      x.mu = readable(x.mu, x.sf, 4.6);
    });
    o.st = st;
    return o;
  }

  function content(spec) {
    var t = TYPES[spec.type] || TYPES.business, lang = L[spec.lang] ? spec.lang : 'en', W = L_(lang), r = rng(spec.seed ^ 0x9e3779b9);
    var IN = { en: ' in {c}', es: ' en {c}', fr: ' à {c}', ar: ' في {c}', hi: ' ({c})', ur: ' ({c})' };
    var c = { t: t, lang: lang, W: W, name: spec.name || pick(r, t.n), city: spec.city, r: r };
    c.inCity = spec.city ? IN[lang].replace('{c}', spec.city) : '';
    var g = lang === 'en' ? null : COPY[lang][GROUP[t.f] || 'pro'];
    c.heroTitle = spec.over.heroTitle || fill(g ? (/\{name\}/.test(t.h[0]) && t.h[0].indexOf('{name}') === 0 && t.h[0].length < 8 ? '{name}' : g.h) : pick(r, t.h), c);
    c.heroSub = spec.over.heroSub || fill(g ? g.s : t.s, c);
    var facts = spec.facts.filter(function (f) { return f[0] === 'about'; }).map(function (f) { return f[1]; });
    c.about = spec.over.about || [fill(g ? g.a : t.a, c)].concat(lang === 'en' || facts.length ? facts : []).join(' ');
    if (spec.since && !spec.over.about && lang === 'en') c.about += ' Proudly serving customers since ' + spec.since + '.';
    c.cta = spec.over.cta || (lang === 'en' ? t.c : (spec.wants.booking ? W.b.book : W.b.contact));
    // the main list
    var userItems = spec.items.length > 0, base = t.it;
    if (userItems) c.items = spec.items.map(function (x) { return { n: x.n, d: x.d, p: x.p }; });
    else if (lang === 'en') c.items = base.map(function (x) { return /experience|schedule|episodes|posts/.test(t.m[0]) ? { n: x[0], meta: x[1], d: x[2] } : { n: x[0], d: x[1], p: money(x[2], spec.currency) }; });
    else c.items = g.it.map(function (x, i) { return { n: x[0], d: x[1], p: base[i] && t.m[0] !== 'portfolio' && t.m[0] !== 'features' ? money(base[i][2], spec.currency) : '' }; });
    c.userItems = userItems;
    c.mainKind = t.m[0]; c.mainTitle = lang === 'en' ? t.m[1] : W.t[t.m[0]] || W.t.services;
    c.reviews = shuffle(r, lang === 'en' ? QUOTES[t.f] || QUOTES.professional : W.quotes).slice(0, 3).map(function (q) { return fill(q, c); });
    c.reviewers = shuffle(r, lang === 'en' ? NAMES_EN : W.names).slice(0, 3);
    c.team = shuffle(r, lang === 'en' ? TEAM_EN : W.team).slice(0, 3).map(function (n, i) { return [n, lang === 'en' ? (ROLES[t.f] || ROLES.professional)[i] : W.teamRoles[i]]; });
    c.faq = (lang === 'en' ? t.q.concat(W.faqGen) : W.faqGen).slice(0, 5);
    c.stats = (lang === 'en' && t.x.length ? t.x : W.stats).map(function (x) { return x.slice(); });
    spec.facts.forEach(function (f) { if (f[0] === 'stat' && lang === 'en') c.stats[0] = [f[1], f[2]]; });
    if (spec.since && lang === 'en') c.stats[0] = [String(new Date().getFullYear() - (+spec.since)) + '+', 'years since ' + spec.since];
    c.gallery = (lang === 'en' && t.g.length ? t.g : W.gallery).slice(0, 6);
    c.steps = lang === 'en' && t.f === 'tech' ? W.stepsTech : W.steps;
    c.why = WHY[lang] || WHY.en;
    c.skills = lang === 'en' ? (SKILLS_BY[t.id] || W.skills) : W.skills;
    var pr = PRICING[t.f] || PRICING.def;
    c.plans = W.plans.map(function (n, i) {
      var feats = c.items.slice(0, Math.min(c.items.length, 2 + i)).map(function (x) { return x.n; }).concat([W.planExtra[i], i === 2 ? W.planExtra[3] : null]).filter(Boolean);
      return { n: n, p: pr[i] === 0 ? W.m.free : money(pr[i], spec.currency), per: pr[3] && pr[i] ? W.m.perMonth : '', f: feats, hot: i === 1 };
    });
    c.hours = spec.hours ? null : (HOURS[t.id] || HOURS[t.f] || HOURS.def);
    // lists typed in by hand in the studio's section forms replace the made-up ones
    var F = spec.fields || {}, pairs = function (a) { return (Array.isArray(a) ? a : []).filter(function (x) { return Array.isArray(x) && String(x[0] || '').trim(); }).slice(0, 60).map(function (x) { return [String(x[0]).slice(0, 3000), String(x[1] == null ? '' : x[1]).slice(0, 3000)]; }); };
    if (F.faq) c.faq = pairs(F.faq);
    if (F.reviews) { var rv = pairs(F.reviews); c.reviews = rv.map(function (x) { return x[0]; }); c.reviewers = rv.map(function (x) { return x[1]; }); }
    if (F.team) c.team = pairs(F.team);
    if (F.stats) c.stats = pairs(F.stats);
    if (Array.isArray(F.gallery)) c.gallery = F.gallery.map(function (x) { return String(x || '').slice(0, 200); });
    return c;
  }

  function sectionHTML(k, spec, c, P, idx) {
    var W = c.W, t = c.t, i, h = '', st = STYLES[spec.style] || STYLES.modern;
    var head = function (title, sub, eyebrow) { return '<div class="sh">' + (eyebrow ? '<p class="eb">' + esc(eyebrow) + '</p>' : '') + '<h2>' + esc(title) + '</h2>' + (sub ? '<p class="lead">' + esc(sub) + '</p>' : '') + '</div>'; };
    var contactHref = spec.sections.indexOf('rsvp') >= 0 ? '#rsvp' : '#contact';
    var orderHref = function (name) { return spec.whatsapp ? 'https://wa.me/' + waNumber(spec.whatsapp, spec.cc) + '?text=' + encodeURIComponent((c.lang === 'en' ? 'Hello! I would like to order: ' : W.m.whatsappHello + ' ') + name) : contactHref; };
    switch (k) {
      case 'hero': {
        var btn2 = spec.phone ? '<a class="btn ghost" href="tel:' + esc(spec.phone.replace(/[^\d+]/g, '')) + '">' + icon('phone') + esc(W.b.call) + '</a>' : '<a class="btn ghost" href="#' + esc(spec.sections[1] || 'about') + '">' + esc(W.b.more) + '</a>';
        var meta = [spec.city ? icon('pin') + esc(spec.city + (spec.country && spec.country !== spec.city ? ', ' + spec.country : '')) : '', spec.date ? icon('calendar') + esc(fmtDate(new Date(spec.date.iso + 'T12:00:00'), c.lang)) : ''].filter(Boolean).map(function (x) { return '<span>' + x + '</span>'; }).join('');
        var text = '<div class="ht">' + (meta ? '<p class="meta">' + meta + '</p>' : '') + '<h1>' + esc(c.heroTitle) + '</h1><p class="lead">' + esc(c.heroSub) + '</p><div class="btns"><a class="btn" href="' + contactHref + '">' + esc(c.cta) + '</a>' + btn2 + '</div></div>';
        var pic = '<div class="hart">' + art(spec.seed, t.i, P.light.p, P.light.a, spec.name, 0.85) + '</div>';
        return '<section id="top" class="hero h-' + spec.hero + '"><div class="wrap">' + (spec.hero === 'split' ? text + pic : text) + '</div>' + (spec.hero === 'center' ? '<div class="wrap hstrip">' + art(spec.seed + 7, t.i, P.light.p, P.light.a, '', 0.3) + '</div>' : '') + '</section>';
      }
      case 'about': {
        var ab = '<div class="two"><div>' + head(spec.person ? W.t.aboutMe : W.t.aboutUs) + c.about.split(/(?<=\.)\s+(?=[A-Z])/).reduce(function (acc, s, j) { var n = Math.floor(j / 3); acc[n] = (acc[n] ? acc[n] + ' ' : '') + s; return acc; }, []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div><div class="aart">' + art(spec.seed + 3, spec.person ? 'user' : t.i, P.light.a, P.light.p, spec.name, 0.8) + '</div></div>';
        return ab;
      }
      case 'menu': {
        h = head(c.mainKind === 'menu' ? c.mainTitle : W.t.menu);
        h += '<div class="menu">' + c.items.map(function (x) { return '<div class="mi"><div class="mr"><h3>' + esc(x.n) + '</h3><span class="dots" aria-hidden="true"></span><b class="price">' + esc(x.p || '') + '</b></div>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + '</div>'; }).join('') + '</div>';
        if (spec.wants.order || spec.whatsapp) h += '<p class="center"><a class="btn" href="' + orderHref('') + '">' + esc(c.lang === 'en' ? 'Order now' : W.b.order) + '</a></p>';
        return h;
      }
      case 'services': case 'features': case 'products': case 'portfolio': case 'experience': case 'schedule': case 'episodes': case 'posts': {
        var main = k === c.mainKind || (c.userItems && k === 'services' && c.mainKind !== 'services' && spec.sections.indexOf(c.mainKind) < 0);
        var list = main ? c.items : null, title = main ? c.mainTitle : W.t[k];
        if (!list) {
          if (k === 'features') { list = c.why.map(function (x) { return { n: x[0], d: x[1] }; }); title = c.lang === 'en' ? 'Why choose us' : W.t.features; }
          else if (k === 'portfolio') list = c.gallery.map(function (g, j) { return { n: g, meta: c.lang === 'en' ? ['Project', 'Recent', 'Client work', 'Featured', 'Case study', 'Highlight'][j] : '' }; });
          else if (k === 'services' || k === 'products') list = c.items;
          else list = c.items;
        }
        var kind = k;
        if (c.userItems && main && /portfolio|experience|schedule|episodes|posts|features/.test(k)) kind = 'services';
        h = head(title);
        if (kind === 'portfolio') h += '<div class="grid g3 port">' + list.map(function (x, j) { return '<figure class="pf">' + art(spec.seed + 11 + j, t.i, j % 2 ? P.light.a : P.light.p, j % 2 ? P.light.p : P.light.a, x.n, 0.75) + '<figcaption><b>' + esc(x.n) + '</b>' + (x.meta || x.d ? '<span>' + esc(x.meta || x.d) + '</span>' : '') + '</figcaption></figure>'; }).join('') + '</div>';
        else if (kind === 'experience' || kind === 'schedule') h += '<ol class="tl">' + list.map(function (x) { return '<li><span class="tm">' + esc(x.meta || x.p || '') + '</span><div><h3>' + esc(x.n) + '</h3>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + '</div></li>'; }).join('') + '</ol>';
        else if (kind === 'episodes' || kind === 'posts') h += '<div class="grid g3">' + list.map(function (x, j) { return '<article class="card post">' + art(spec.seed + 21 + j, kind === 'episodes' ? 'mic' : 'pen', j % 2 ? P.light.a : P.light.p, j % 2 ? P.light.p : P.light.a, '', 0.5) + '<div class="cb"><p class="eb">' + esc(x.meta || '') + '</p><h3>' + esc(x.n) + '</h3>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + '<a class="more" href="' + contactHref + '">' + esc(kind === 'episodes' ? W.b.listen : W.b.read) + ' ' + icon('arrow', 'ic sm') + '</a></div></article>'; }).join('') + '</div>';
        else if (kind === 'products') h += '<div class="grid g3">' + list.map(function (x, j) { return '<article class="card prod">' + art(spec.seed + 31 + j, t.i, j % 2 ? P.light.a : P.light.p, j % 2 ? P.light.p : P.light.a, x.n, 0.7) + '<div class="cb"><h3>' + esc(x.n) + '</h3>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + '<div class="pr"><b class="price">' + esc(x.p || W.m.ask) + '</b><a class="btn sm" href="' + orderHref(x.n) + '">' + esc(spec.wants.booking || t.f === 'hospitality' ? W.b.book : (t.f === 'property' || t.f === 'auto' ? W.b.contact : W.b.order)) + '</a></div></div></article>'; }).join('') + '</div>';
        else h += '<div class="grid g3">' + list.map(function (x, j) { return '<article class="card svc"><span class="ico">' + icon(kind === 'features' && main ? ['check', 'star', 'shield', 'clock', 'globe', 'heart'][j % 6] : (j === 0 ? t.i : ['star', 'check', 'heart', 'shield', 'clock', 'sparkle', 'tag', 'leaf'][j % 8])) + '</span><h3>' + esc(x.n) + '</h3>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + (x.p ? '<p class="price">' + esc(/^\d|^[$€£¥₹₦₱₺৳]|^[A-Z]{2,3}\s|^R[sp$M]|^Rs/.test(x.p) && kind !== 'products' && !c.userItems ? (W.m.from + ' ' + x.p) : x.p) + '</p>' : '') + '</article>'; }).join('') + '</div>';
        return h;
      }
      case 'pricing':
        return head(W.t.pricing) + '<div class="grid g3 plans">' + c.plans.map(function (p) { return '<article class="card plan' + (p.hot ? ' hot' : '') + '">' + (p.hot ? '<span class="badge">' + esc(W.m.popular) + '</span>' : '') + '<h3>' + esc(p.n) + '</h3><p class="amt"><b>' + esc(p.p) + '</b><span>' + esc(p.per) + '</span></p><ul>' + p.f.map(function (f) { return '<li>' + icon('check', 'ic sm') + esc(f) + '</li>'; }).join('') + '</ul><a class="btn' + (p.hot ? '' : ' ghost') + '" href="' + contactHref + '">' + esc(W.b.choose) + '</a></article>'; }).join('') + '</div>';
      case 'process':
        return head(W.t.process) + '<ol class="steps">' + c.steps.map(function (s, j) { return '<li><span class="n">' + (j + 1) + '</span><h3>' + esc(s[0]) + '</h3><p>' + esc(s[1]) + '</p></li>'; }).join('') + '</ol>';
      case 'stats':
        return '<div class="stats">' + c.stats.map(function (s) { return '<div><b>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span></div>'; }).join('') + '</div>';
      case 'gallery':
        return head(W.t.gallery) + '<div class="gal">' + c.gallery.map(function (g, j) { return '<figure>' + art(spec.seed + 41 + j, j % 3 === 1 ? 'star' : t.i, j % 2 ? P.light.a : P.light.p, j % 2 ? P.light.p : P.light.a, g, j % 3 === 0 ? 1 : 0.75) + '<figcaption>' + esc(g) + '</figcaption></figure>'; }).join('') + '</div>';
      case 'testimonials':
        return head(W.t.testimonials) + '<div class="grid g3">' + c.reviews.map(function (q, j) { return '<figure class="card quote"><div class="stars" aria-label="5/5">★★★★★</div><blockquote>' + esc(q) + '</blockquote><figcaption><span class="av" aria-hidden="true">' + esc(initials(c.reviewers[j])) + '</span>' + esc(c.reviewers[j]) + '</figcaption></figure>'; }).join('') + '</div>';
      case 'team':
        return head(W.t.team) + '<div class="grid g3 team">' + c.team.map(function (m, j) { return '<figure class="card member"><span class="avatar" aria-hidden="true" style="--c:' + (j % 2 ? 'var(--a);--cc:var(--ac)' : 'var(--p);--cc:var(--pc)') + '">' + esc(initials(m[0])) + '</span><figcaption><b>' + esc(m[0]) + '</b><span>' + esc(m[1]) + '</span></figcaption></figure>'; }).join('') + '</div>';
      case 'faq':
        return head(W.t.faq) + '<div class="faq">' + c.faq.map(function (q) { return '<details><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>'; }).join('') + '</div>';
      case 'hours':
        return '<div class="two hrs"><div>' + head(W.t.hours) + '</div><div class="card"><table class="ht2"><tbody>' + (spec.hours ? '<tr><th scope="row">' + esc(W.everyday) + '</th><td>' + esc(spec.hours) + '</td></tr>' : c.hours.map(function (x) { return '<tr><th scope="row">' + esc(W.days[x[0]] + (x[1] !== x[0] ? ' – ' + W.days[x[1]] : '')) + '</th><td>' + (x[2] ? esc(x[2] + ' – ' + x[3]) : esc(W.closed)) + '</td></tr>'; }).join('')) + '</tbody></table></div></div>';
      case 'skills':
        return head(W.t.skills) + '<ul class="chips">' + c.skills.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>';
      case 'cta':
        return '<div class="ctab"><div><h2>' + esc(W.m.ctaTitle) + '</h2><p>' + esc(fill(W.m.ctaText, c)) + '</p></div><a class="btn inv" href="' + contactHref + '">' + esc(spec.wants.donate ? (c.lang === 'en' ? 'Donate now' : W.b.contact) : c.cta) + '</a></div>';
      case 'countdown': {
        if (!spec.date) return head(W.t.countdown) + '<p class="lead center">' + esc(W.m.since) + '</p>';
        return '<div class="cd" data-date="' + esc(spec.date.iso) + '"><h2>' + esc(W.t.countdown) + '</h2><p class="lead">' + esc(fmtDate(new Date(spec.date.iso + 'T12:00:00'), c.lang)) + '</p><div class="cdn" role="timer" aria-live="off"><div><b data-u="d">0</b><span>' + esc(W.m.d) + '</span></div><div><b data-u="h">0</b><span>' + esc(W.m.h) + '</span></div><div><b data-u="m">0</b><span>' + esc(W.m.mi) + '</span></div><div><b data-u="s">0</b><span>' + esc(W.m.s) + '</span></div></div></div>';
      }
      case 'newsletter':
        return '<div class="nl card">' + head(W.t.newsletter, W.m.nlText) + '<form class="nlf" action="mailto:' + esc(c.email) + '?subject=' + encodeURIComponent('Subscribe') + '" method="post" enctype="text/plain"><label class="sr" for="nl-email">' + esc(W.f.email) + '</label><input id="nl-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com"><button class="btn" type="submit">' + esc(W.b.subscribe) + '</button></form></div>';
      case 'rsvp':
        return head(W.t.rsvp) + form(spec, c, 'rsvp');
      case 'contact': return contactHTML(spec, c);
      default: {
        var cu = spec.custom[k] || { title: k, text: '' };
        var key = slug(cu.title).split('-')[0];
        var txt = cu.text || (c.lang === 'en' ? (CUSTOM_TEXT[key] || ('Find out more about ' + cu.title.toLowerCase() + ' at ' + c.name + '. Get in touch and our team will be happy to help with any questions.')) : fill(W.m.ctaText, c));
        return '<div class="two"><div>' + head(cu.title) + '<p>' + esc(txt) + '</p><p><a class="btn" href="' + contactHref + '">' + esc(W.b.contact) + '</a></p></div><div class="aart">' + art(spec.seed + hash(k), t.i, P.light.p, P.light.a, cu.title, 0.7) + '</div></div>';
      }
    }
  }
  function form(spec, c, kind) {
    var W = c.W, subj = kind === 'rsvp' ? 'RSVP – ' + c.name : W.m.inquiry + ' – ' + c.name, f = kind;
    var s = '<form class="cf card" action="mailto:' + esc(c.email) + '?subject=' + encodeURIComponent(subj) + '" method="post" enctype="text/plain">';
    s += '<div class="fr"><label for="' + f + '-name">' + esc(W.f.name) + '</label><input id="' + f + '-name" name="name" required autocomplete="name"></div>';
    s += '<div class="fr"><label for="' + f + '-email">' + esc(W.f.email) + '</label><input id="' + f + '-email" name="email" type="email" required autocomplete="email"></div>';
    if (kind === 'rsvp') {
      s += '<fieldset class="fr"><legend>' + esc(W.f.attend) + '</legend><label class="rd"><input type="radio" name="attending" value="yes" checked> ' + esc(W.f.yes) + '</label><label class="rd"><input type="radio" name="attending" value="no"> ' + esc(W.f.no) + '</label></fieldset>';
      s += '<div class="fr"><label for="' + f + '-guests">' + esc(W.f.guests) + '</label><input id="' + f + '-guests" name="guests" type="number" min="1" max="10" value="1"></div>';
    } else {
      s += '<div class="fr"><label for="' + f + '-phone">' + esc(W.f.phone) + '</label><input id="' + f + '-phone" name="phone" type="tel" autocomplete="tel"></div>';
      if (spec.wants.booking) s += '<div class="fr"><label for="' + f + '-date">' + esc(c.lang === 'en' ? 'Preferred date' : W.nav.schedule) + '</label><input id="' + f + '-date" name="date" type="date"></div>';
    }
    s += '<div class="fr"><label for="' + f + '-msg">' + esc(W.f.msg) + '</label><textarea id="' + f + '-msg" name="message" rows="4"' + (kind === 'rsvp' ? '' : ' required') + '></textarea></div>';
    s += '<button class="btn" type="submit">' + esc(kind === 'rsvp' ? W.b.rsvp : W.b.send) + '</button><p class="note">' + esc(W.m.mailNote) + '</p></form>';
    return s;
  }
  function contactHTML(spec, c) {
    var W = c.W, rows = [];
    if (spec.phone) rows.push('<li>' + icon('phone') + '<div><b>' + esc(W.m.phoneL) + '</b><a href="tel:' + esc(spec.phone.replace(/[^\d+]/g, '')) + '">' + esc(spec.phone) + '</a></div></li>');
    rows.push('<li>' + icon('mail') + '<div><b>' + esc(W.m.emailL) + '</b><a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a></div></li>');
    if (spec.whatsapp) rows.push('<li>' + icon('phone') + '<div><b>WhatsApp</b><a href="https://wa.me/' + waNumber(spec.whatsapp, spec.cc) + '" target="_blank" rel="noopener">' + esc(spec.whatsapp) + '</a></div></li>');
    var place = [spec.address, spec.city, spec.country].filter(Boolean).join(', ');
    if (place) rows.push('<li>' + icon('pin') + '<div><b>' + esc(W.m.addressL) + '</b><span>' + esc(place) + '</span><a href="https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent([c.name].concat(place ? [place] : []).join(', ')) + '" target="_blank" rel="noopener">' + esc(W.b.directions) + ' ' + icon('arrow', 'ic sm') + '</a></div></li>');
    if (spec.hours && spec.sections.indexOf('hours') < 0) rows.push('<li>' + icon('clock') + '<div><b>' + esc(W.t.hours) + '</b><span>' + esc(spec.hours) + '</span></div></li>');
    return '<div class="two ct"><div><div class="sh"><h2>' + esc(W.t.contact) + '</h2><p class="lead">' + esc(W.m.hereToHelp) + '</p></div><ul class="cl">' + rows.join('') + '</ul></div>' + form(spec, c, 'contact') + '</div>';
  }

  var NAV_SKIP = { hero: 1, stats: 1, cta: 1, countdown: 1 };
  function render(spec) {
    spec = clone(spec); artN = 0;
    var t = TYPES[spec.type] || TYPES.business, P = palette(spec), c = content(spec), W = c.W, st = P.st;
    c.email = spec.email || ('hello@' + (function () { var a = slug(c.name); if (a === 'website') a = slug((spec.city || '') + ' ' + spec.type); return a.replace(/-/g, ''); })() + '.com');
    var lang = c.lang, dir = W.dir;
    var fh = FONTS[spec.font === 'serif' || spec.font === 'condensed' || spec.font === 'hand' ? spec.font : (spec.font || st.fh)] || FONTS.sans, fb = FONTS[spec.font === 'mono' || spec.font === 'rounded' ? spec.font : (spec.font === 'sans' ? 'sans' : st.fb)] || FONTS.sans;
    if (lang === 'ar' || lang === 'ur' || lang === 'hi') { fb = FONTS[lang]; if (spec.font !== 'serif') fh = FONTS[lang]; }
    var rad = st.r, rb = spec.radius === 'pill' ? 999 : spec.radius === 'square' ? 0 : spec.radius === 'round' ? 14 : st.rb;
    var tt = spec.font === 'condensed' || (st.tt === 'uppercase' && !spec.font) ? 'uppercase' : 'none';
    if (lang !== 'en' && lang !== 'es' && lang !== 'fr') tt = 'none';
    // which sections, in which pages
    var pages = spec.pages && spec.pages.length > 1 ? spec.pages : null;
    var navItems = pages ? pages.map(function (p) { return [p.id, p.id === 'home' ? W.nav.home : (W.nav[sectionKindOf(p)] && c.lang !== 'en' ? W.nav[sectionKindOf(p)] : p.title)]; })
      : spec.sections.filter(function (k) { return !NAV_SKIP[k]; }).slice(0, 7).map(function (k) { return [k, k.indexOf('custom-') === 0 ? (spec.custom[k] || {}).title : (k === c.mainKind && c.lang === 'en' ? navLabel(c.mainTitle, W.nav[k]) : W.nav[k] || cap(k))]; });
    var secHTML = function (k, j) { var inner = sectionHTML(k, spec, c, P, j); if (k === 'hero') return inner; return '<section id="' + esc(k) + '" class="sec s-' + esc(k.indexOf('custom-') === 0 ? 'custom' : k) + (j % 2 ? ' alt' : '') + '"><div class="wrap">' + inner + '</div></section>'; };
    var body = pages ? pages.map(function (p, pi) { return '<div class="page" data-page="' + esc(p.id) + '"' + (pi ? ' hidden' : '') + '>' + (pi && p.secs[0] !== 'hero' ? '<header class="ph"><div class="wrap"><p class="eb">' + esc(c.name) + '</p><h1>' + esc(p.id === 'home' ? c.heroTitle : (W.nav[sectionKindOf(p)] && c.lang !== 'en' ? W.nav[sectionKindOf(p)] : p.title)) + '</h1></div></header>' : '') + p.secs.map(secHTML).join('') + '</div>'; }).join('')
      : spec.sections.map(secHTML).join('');
    var themeKey = 'theme-' + slug(c.name);
    var desc = c.heroSub.length > 158 ? c.heroSub.slice(0, 155).replace(/\s+\S*$/, '') + '…' : c.heroSub;
    var title = c.name + ' – ' + (c.heroTitle !== c.name ? c.heroTitle : (c.lang === 'en' ? t.h[1] || t.h[0] : c.heroSub)).replace(/\{name\}/g, c.name);
    if (title.length > 70) title = title.slice(0, 67).replace(/\s+\S*$/, '') + '…';
    var ld = { '@context': 'https://schema.org', '@type': spec.person ? 'Person' : ({ food: 'Restaurant', health: 'MedicalBusiness', beauty: 'BeautySalon', hospitality: 'LodgingBusiness', education: 'EducationalOrganization', community: 'NGO', events: 'Event' }[t.f] || 'LocalBusiness'), name: c.name, description: desc };
    if (t.id === 'cafe') ld['@type'] = 'CafeOrCoffeeShop'; if (t.id === 'bakery') ld['@type'] = 'Bakery'; if (t.id === 'dentist') ld['@type'] = 'Dentist';
    if (ld['@type'] === 'Event') { ld.startDate = spec.date ? spec.date.iso : undefined; ld.location = { '@type': 'Place', name: spec.city || c.name, address: [spec.address, spec.city, spec.country].filter(Boolean).join(', ') || undefined }; }
    else if (!spec.person) { if (spec.phone) ld.telephone = spec.phone; ld.email = c.email; if (spec.city || spec.address) ld.address = { '@type': 'PostalAddress', streetAddress: spec.address || undefined, addressLocality: spec.city || undefined, addressCountry: spec.country || undefined }; }
    var ini = initials(c.name);
    var fav = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="' + P.light.p + '"/><text x="32" y="42" font-family="Arial,sans-serif" font-size="28" font-weight="700" text-anchor="middle" fill="' + P.light.pc + '">' + esc(ini) + '</text></svg>');
    var css = buildCSS(spec, P, { fh: fh, fb: fb, rad: rad, rb: rb, tt: tt, st: st });
    var wa = spec.whatsapp ? '<a class="wa" href="https://wa.me/' + waNumber(spec.whatsapp, spec.cc) + '?text=' + encodeURIComponent(W.m.whatsappHello) + '" target="_blank" rel="noopener" aria-label="' + esc(W.b.wa) + '">' + WA_ICON + '</a>' : '';
    var social = spec.social.map(function (s) { var base = { instagram: 'https://www.instagram.com/', facebook: 'https://www.facebook.com/', tiktok: 'https://www.tiktok.com/@', youtube: 'https://www.youtube.com/@', twitter: 'https://x.com/', x: 'https://x.com/', linkedin: 'https://www.linkedin.com/in/' }[s[0]]; return '<a href="' + esc(base + encodeURIComponent(s[1])) + '" target="_blank" rel="noopener">' + esc(cap(s[0]) + ' @' + s[1]) + '</a>'; }).join('');
    var headerCta = '<a class="btn sm hcta" href="' + (spec.sections.indexOf('rsvp') >= 0 ? '#rsvp' : '#contact') + '">' + esc(c.cta) + '</a>';
    var html = '<!DOCTYPE html>\n<html lang="' + lang + '" dir="' + dir + '" data-theme="' + (spec.mode === 'dark' ? 'dark' : 'light') + '">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(title) + '</title>\n<meta name="description" content="' + esc(desc) + '">\n<meta name="theme-color" content="' + P.light.p + '">\n<meta property="og:type" content="website">\n<meta property="og:title" content="' + esc(c.name) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n<meta name="twitter:card" content="summary">\n<link rel="icon" href="' + fav + '">\n<!-- Made with the GetToolNest AI Website Generator. Everything is in this one file. -->\n<style>\n' + css + '\n</style>\n<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n</head>\n<body class="st-' + spec.style + ' card-' + st.card + '">\n<a class="skip" href="#main">' + esc(W.m.skip) + '</a>\n<header class="hdr"><div class="wrap nav"><a class="logo" href="#' + (pages ? 'home' : 'top') + '"><span class="mark" aria-hidden="true">' + esc(ini) + '</span><span class="ln">' + esc(c.name) + '</span></a><nav id="nav" aria-label="Main"><ul>' + navItems.map(function (n) { return '<li><a href="#' + esc(n[0]) + '">' + esc(n[1]) + '</a></li>'; }).join('') + '</ul></nav><div class="tools">' + headerCta + '<button class="ib" id="tt" type="button" aria-pressed="' + (spec.mode === 'dark') + '" aria-label="' + esc(W.m.toggle) + '"><span class="i-sun">' + icon('sun') + '</span><span class="i-moon">' + icon('moon') + '</span></button><button class="ib mb" id="mb" type="button" aria-expanded="false" aria-controls="nav" aria-label="' + esc(W.m.menuOpen) + '">' + icon('menu') + '</button></div></div></header>\n<main id="main">\n' + body + '\n</main>\n<footer class="ftr"><div class="wrap fg"><div><a class="logo" href="#' + (pages ? 'home' : 'top') + '"><span class="mark" aria-hidden="true">' + esc(ini) + '</span><span class="ln">' + esc(c.name) + '</span></a><p>' + esc(c.heroSub) + '</p></div><div><ul class="fl">' + navItems.map(function (n) { return '<li><a href="#' + esc(n[0]) + '">' + esc(n[1]) + '</a></li>'; }).join('') + '</ul></div><div class="fc">' + (spec.phone ? '<a href="tel:' + esc(spec.phone.replace(/[^\d+]/g, '')) + '">' + esc(spec.phone) + '</a>' : '') + '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>' + (spec.city ? '<span>' + esc([spec.address, spec.city, spec.country].filter(Boolean).join(', ')) + '</span>' : '') + social + '</div></div><div class="wrap copy">© <span id="yr">' + new Date().getFullYear() + '</span> ' + esc(c.name) + '. ' + esc(W.m.rights) + '</div></footer>\n' + wa + '\n<script>\n' + SCRIPT.replace('__KEY__', JSON.stringify(themeKey)).replace('__PAGES__', pages ? 'true' : 'false') + '\n</script>\n</body>\n</html>\n';
    return applyTextEdits(html, spec.textEdits);
  }
  function sectionKindOf(p) { return p.secs && p.secs[0] ? (p.secs[0].indexOf('custom-') === 0 ? 'custom' : p.secs[0]) : 'custom'; }
  function navLabel(title, fallback) { return title.split(/\s+/).length <= 2 ? title : fallback; }

  // Replace text the visitor asked to change, only in text between tags (never inside tags, styles or scripts).
  function applyTextEdits(html, edits) {
    if (!edits || !edits.length) return html;
    var parts = html.split(/(<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]+>)/);
    edits.forEach(function (e) {
      var a = esc(e[0]), b = esc(e[1]), rx = new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), e[2] ? 'gi' : 'g');
      for (var i = 0; i < parts.length; i += 2) parts[i] = parts[i].replace(rx, b);
      // the page title follows the visible text too
      for (var j = 1; j < parts.length; j += 2) if (/^<title|^<meta (?:name|property)="(?:description|og:|twitter:)|^<div class="page"/.test(parts[j])) parts[j] = parts[j].replace(rx, b); // page titles (data-title) too
    });
    return parts.join('');
  }
  function countText(html, s) {
    var parts = html.split(/(<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]+>)/), a = esc(s).toLowerCase(), n = 0;
    for (var i = 0; i < parts.length; i += 2) n += parts[i].toLowerCase().split(a).length - 1;
    return n;
  }

  function buildCSS(spec, P, o) {
    var L1 = P.light, D = P.dark;
    var vars = function (x) { return '--p:' + x.p + ';--pc:' + x.pc + ';--pt:' + x.pt + ';--a:' + x.a + ';--ac:' + x.ac + ';--at:' + x.at + ';--bg:' + x.bg + ';--sf:' + x.sf + ';--card:' + x.card + ';--tx:' + x.tx + ';--mu:' + x.mu + ';--ln:' + x.ln + ';'; };
    var css = [
      ':root{' + vars(L1) + '--r:' + o.rad + 'px;--rb:' + o.rb + 'px;--fh:' + o.fh + ';--fb:' + o.fb + ';--hw:' + o.st.hw + ';--ls:' + o.st.ls + ';--tt:' + o.tt + ';--sp:' + o.st.sp + 'px;color-scheme:light}',
      '[data-theme=dark]{' + vars(D) + 'color-scheme:dark}',
      'a[href^="tel:"],a[href^="mailto:"],.ltr{direction:ltr;unicode-bidi:isolate}',
      '*,*::before,*::after{box-sizing:border-box}',
      'html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}',
      '@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important;animation:none!important}}',
      'body{margin:0;background:var(--bg);color:var(--tx);font-family:var(--fb);font-size:' + (17 * (spec.scale || 1)).toFixed(1) + 'px;line-height:1.65;overflow-x:hidden;overflow-wrap:break-word;-webkit-font-smoothing:antialiased}',
      'svg{max-width:100%}a{color:var(--pt)}p{margin:0 0 1em}',
      'h1,h2,h3{font-family:var(--fh);font-weight:var(--hw);line-height:1.15;letter-spacing:var(--ls);text-transform:var(--tt);margin:0 0 .5em;hyphens:auto}',
      'h1{font-size:clamp(2.1rem,6vw,4rem)}h2{font-size:clamp(1.6rem,4vw,2.5rem)}h3{font-size:1.15rem;letter-spacing:0}',
      '.wrap{width:min(1160px,100% - 32px);margin-inline:auto}',
      '.skip{position:absolute;inset-inline-start:-9999px;top:8px}.skip:focus{inset-inline-start:16px;z-index:99;background:var(--card);color:var(--tx);padding:8px 12px;border-radius:8px}',
      '.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
      '.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:10px 22px;border-radius:var(--rb);background:var(--p);color:var(--pc);border:2px solid var(--p);font:inherit;font-weight:700;text-decoration:none;cursor:pointer;transition:transform .15s,box-shadow .15s;text-align:center}',
      '.btn:hover{transform:translateY(-2px);box-shadow:0 10px 22px -10px var(--p)}',
      '.btn.ghost{background:transparent;color:var(--tx);border-color:var(--ln)}.btn.sm{min-height:40px;padding:6px 14px;font-size:.92rem}.btn.inv{background:var(--pc);color:var(--p);border-color:var(--pc)}',
      '.btn .ic{width:18px;height:18px}.ic{width:22px;height:22px;flex:none}.ic.sm{width:16px;height:16px;vertical-align:-3px}',
      ':focus-visible{outline:3px solid var(--at);outline-offset:2px}',
      '.hdr{position:sticky;top:0;z-index:50;background:var(--bg);background:color-mix(in srgb,var(--bg) 90%,transparent);-webkit-backdrop-filter:saturate(1.4) blur(10px);backdrop-filter:saturate(1.4) blur(10px);border-bottom:1px solid var(--ln)}',
      '.nav{display:flex;align-items:center;gap:12px;min-height:68px;position:relative}',
      '.logo{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--tx);font-family:var(--fh);font-weight:800;font-size:1.12rem;min-width:0;text-transform:none}',
      '.logo .ln{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.mark{display:grid;place-items:center;width:38px;height:38px;border-radius:calc(var(--r) * .5 + 6px);background:var(--p);color:var(--pc);font-size:.9rem;flex:none;letter-spacing:0}',
      '#nav{margin-inline-start:auto}#nav ul{display:flex;gap:2px;list-style:none;margin:0;padding:0}',
      '#nav a{display:block;padding:8px 11px;border-radius:8px;color:var(--tx);text-decoration:none;font-weight:600;font-size:.95rem}',
      '#nav a:hover,#nav a[aria-current=page]{color:var(--pt);background:var(--sf)}',
      '.tools{display:flex;align-items:center;gap:8px}',
      '.ib{width:44px;height:44px;display:grid;place-items:center;border:1px solid var(--ln);background:var(--card);color:var(--tx);border-radius:12px;cursor:pointer;padding:0}',
      '.mb{display:none}[data-theme=dark] .i-moon,[data-theme=light] .i-sun{display:none}.i-sun,.i-moon{display:grid}',
      '@media (max-width:960px){.mb{display:grid}.hcta{display:none}.tools{margin-inline-start:auto}#nav{position:absolute;inset-inline:-16px;top:100%;background:var(--bg);border-bottom:1px solid var(--ln);box-shadow:0 18px 30px -18px rgba(0,0,0,.35);display:none;padding:8px 16px 16px;margin:0}#nav.open{display:block}#nav ul{flex-direction:column}#nav a{padding:13px 12px;font-size:1.05rem}}',
      '.hero{padding:clamp(48px,8vw,112px) 0 clamp(44px,6vw,84px);position:relative;overflow:hidden;scroll-margin-top:70px}',
      '.hero .wrap{display:grid;gap:40px;align-items:center;position:relative}',
      '.h-split .wrap{grid-template-columns:1.1fr .9fr}',
      '.h-center{text-align:center}.h-center .ht{max-width:820px;margin-inline:auto}.h-center .btns,.h-center .meta{justify-content:center}.h-center .lead{margin-inline:auto}',
      '.h-full{background:var(--p);background:linear-gradient(135deg,var(--p),color-mix(in srgb,var(--p) 58%,#000));color:var(--pc)}',
      '.h-full::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 85% 20%,rgba(255,255,255,.18),transparent 40%),radial-gradient(circle at 10% 90%,rgba(255,255,255,.12),transparent 35%);pointer-events:none}',
      '.h-full .lead,.h-full .meta{color:inherit;opacity:.92}.h-full .btn{background:var(--pc);color:var(--p);border-color:var(--pc)}.h-full .btn.ghost{background:transparent;color:var(--pc);border-color:currentColor}',
      '.h-full .ht{max-width:780px}',
      '.h-left h1{font-size:clamp(2.5rem,8.5vw,5.6rem);max-width:15ch}.h-left .ht{border-inline-start:6px solid var(--a);padding-inline-start:clamp(16px,3vw,32px)}',
      '.hero .lead{font-size:1.2rem;color:var(--mu);max-width:60ch}',
      '.meta{display:flex;flex-wrap:wrap;gap:8px 16px;color:var(--mu);font-weight:600;font-size:.95rem;margin-bottom:14px}.meta span{display:inline-flex;gap:6px;align-items:center}.meta .ic{width:18px;height:18px}',
      '.btns{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}',
      '.hart .art{display:block;width:100%;height:auto;aspect-ratio:400/340;border-radius:var(--r);box-shadow:0 30px 60px -30px rgba(0,0,0,.45)}',
      '.hstrip{margin-top:48px}.hstrip .art{display:block;width:100%;height:auto;aspect-ratio:400/110;border-radius:var(--r)}',
      '@media (max-width:820px){.h-split .wrap{grid-template-columns:1fr}}',
      '.sec{padding:var(--sp) 0;scroll-margin-top:68px}.sec.alt{background:var(--sf)}',
      '.sh{max-width:720px;margin-bottom:36px}.sh .lead{margin:0}',
      '.eb{text-transform:uppercase;letter-spacing:.12em;font-size:.78rem;font-weight:700;color:var(--pt);margin:0 0 8px}',
      '.lead{font-size:1.1rem;color:var(--mu)}.center{text-align:center}',
      '.two{display:grid;grid-template-columns:1fr 1fr;gap:clamp(28px,5vw,64px);align-items:center}@media (max-width:820px){.two{grid-template-columns:1fr}}',
      '.aart .art{display:block;width:100%;height:auto;aspect-ratio:400/320;border-radius:var(--r)}',
      '.grid{display:grid;gap:22px}.g3{grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}',
      '.card{background:var(--card);border-radius:var(--r);padding:26px;border:1px solid var(--ln);min-width:0}',
      '.card-shadow .card{border-color:transparent;box-shadow:0 1px 2px rgba(0,0,0,.05),0 14px 34px -18px rgba(0,0,0,.3)}',
      '.card-thick .card{border:2px solid var(--tx);box-shadow:6px 6px 0 var(--p)}',
      '.card-flat .card{border-color:transparent;background:var(--sf)}.card-flat .sec.alt .card{background:var(--bg)}',
      '.card-tint .card{border-color:transparent;background:color-mix(in srgb,var(--p) 7%,var(--card))}',
      '.card h3{margin-bottom:.35em}.card p{color:var(--mu);margin:.3em 0 0}',
      '.svc .ico{display:inline-grid;place-items:center;width:52px;height:52px;border-radius:calc(var(--r) * .6 + 6px);background:color-mix(in srgb,var(--p) 14%,transparent);color:var(--pt);margin-bottom:14px}',
      '.price{font-weight:800;color:var(--pt)}.card p.price{color:var(--pt);margin-top:12px}',
      '.prod,.post{padding:0;overflow:hidden}.prod .art{display:block;width:100%;height:auto;aspect-ratio:400/280}.post .art{display:block;width:100%;height:auto;aspect-ratio:2/1}.cb{padding:20px 22px 24px}',
      '.pr{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:16px;flex-wrap:wrap}',
      '.more{display:inline-flex;align-items:center;gap:6px;margin-top:12px;font-weight:700;text-decoration:none}',
      '.menu{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:4px 48px}',
      '.mi{padding:16px 0;border-bottom:1px dashed var(--ln)}.mr{display:flex;align-items:baseline;gap:10px}.mr h3{margin:0;font-size:1.1rem;min-width:0}',
      '.dots{flex:1;border-bottom:2px dotted var(--ln);min-width:16px;transform:translateY(-4px)}.mr .price{white-space:nowrap}.mi p{margin:.25em 0 0;color:var(--mu);font-size:.95rem}',
      '.pf{margin:0;border-radius:var(--r);overflow:hidden;background:var(--card);border:1px solid var(--ln)}.pf .art{display:block;width:100%;height:auto;aspect-ratio:4/3}.pf figcaption{padding:14px 16px;display:flex;flex-direction:column}.pf figcaption span{color:var(--mu);font-size:.9rem}',
      '.tl{list-style:none;padding:0;margin:0;border-inline-start:3px solid var(--p);max-width:820px}',
      '.tl li{display:grid;grid-template-columns:170px 1fr;gap:16px;padding:0 0 28px;padding-inline-start:26px;position:relative}',
      '.tl li::before{content:"";position:absolute;inset-inline-start:-10px;top:6px;width:17px;height:17px;border-radius:50%;background:var(--bg);border:3px solid var(--p)}',
      '.tl h3{margin:0 0 .2em}.tl p{margin:0;color:var(--mu)}.tm{font-weight:700;color:var(--pt)}@media (max-width:600px){.tl li{grid-template-columns:1fr;gap:2px}}',
      '.plan{display:flex;flex-direction:column;position:relative}.plan ul{list-style:none;padding:0;margin:16px 0 24px;flex:1}.plan li{display:flex;gap:8px;padding:6px 0;color:var(--mu)}.plan li .ic{color:var(--pt);margin-top:4px}',
      '.amt{margin:.2em 0 0}.amt b{font-size:2.1rem;font-family:var(--fh);color:var(--tx)}.amt span{color:var(--mu)}',
      '.plan.hot{border:2px solid var(--p)}@media (min-width:900px){.plan.hot{transform:translateY(-8px)}}',
      '.badge{position:absolute;top:-13px;inset-inline-start:24px;background:var(--a);color:var(--ac);font-size:.78rem;font-weight:800;padding:4px 12px;border-radius:999px}',
      '.steps{list-style:none;padding:0;margin:0;display:grid;gap:22px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}.steps p{color:var(--mu);margin:0}',
      '.steps .n{display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:var(--a);color:var(--ac);font-weight:800;margin-bottom:12px;font-size:1.1rem}',
      '.s-stats{padding:calc(var(--sp) * .55) 0}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:20px;text-align:center}',
      '.stats b{display:block;font-family:var(--fh);font-size:clamp(2rem,5vw,3rem);line-height:1.1;color:var(--pt);font-weight:var(--hw)}.stats span{color:var(--mu)}',
      '.gal{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.gal figure{margin:0;position:relative;border-radius:var(--r);overflow:hidden;min-width:0}',
      '.gal .art{display:block;width:100%;height:100%;aspect-ratio:4/3}.gal figure:first-child{grid-row:span 2;grid-column:span 2}.gal figure:first-child .art{aspect-ratio:auto;min-height:100%}',
      '.gal figcaption{position:absolute;inset-inline:0;bottom:0;padding:28px 14px 10px;color:#fff;font-weight:700;background:linear-gradient(transparent,rgba(0,0,0,.62))}',
      '@media (max-width:700px){.gal{grid-template-columns:1fr 1fr}.gal figure:first-child{grid-column:span 2;grid-row:auto}.gal figure:first-child .art,.gal figure:last-child .art{aspect-ratio:16/9}.gal figure:last-child{grid-column:span 2}}',
      '.quote{margin:0;display:flex;flex-direction:column}.stars{color:#e0a106;letter-spacing:2px}.quote blockquote{margin:10px 0 18px;font-size:1.05rem;flex:1}',
      '.quote figcaption{display:flex;align-items:center;gap:10px;font-weight:700}.av{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--a);color:var(--ac);font-size:.82rem;flex:none}',
      '.member{text-align:center;margin:0}.member figcaption{display:flex;flex-direction:column}.member figcaption span{color:var(--mu)}',
      '.avatar{display:grid;place-items:center;width:96px;height:96px;margin:0 auto 14px;border-radius:50%;background:var(--c);color:var(--cc,#fff);font-size:1.6rem;font-weight:800;font-family:var(--fh)}',
      '.faq{max-width:820px}.st-elegant .faq{margin-inline:auto}details{border-bottom:1px solid var(--ln)}',
      'summary{cursor:pointer;font-weight:700;padding:16px 0;list-style:none;display:flex;justify-content:space-between;gap:12px;align-items:center}summary::-webkit-details-marker{display:none}',
      'summary::after{content:"+";font-size:1.5rem;line-height:1;color:var(--pt);flex:none}details[open] summary::after{content:"\\2013"}details p{color:var(--mu);margin:0 0 16px}',
      '.ht2{width:100%;border-collapse:collapse}.ht2 th,.ht2 td{padding:11px 4px;border-bottom:1px solid var(--ln);text-align:start}.ht2 td{text-align:end}.ht2 tr:last-child th,.ht2 tr:last-child td{border-bottom:0}',
      '.chips{list-style:none;display:flex;flex-wrap:wrap;gap:10px;padding:0;margin:0}.chips li{padding:8px 16px;border-radius:999px;background:var(--card);border:1px solid var(--ln);font-weight:600}',
      '.ctab{display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap;background:var(--p);color:var(--pc);border-radius:var(--r);padding:clamp(28px,5vw,56px)}.ctab p{opacity:.92;margin:0}.ctab h2{margin-bottom:.3em}',
      '.cd{text-align:center}.cd .lead{margin:0}.cdn{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:24px}',
      '.cdn div{min-width:84px;padding:16px 8px;border-radius:var(--r);background:var(--card);border:1px solid var(--ln)}.cdn b{display:block;font-size:2.1rem;line-height:1.2;font-family:var(--fh);color:var(--pt)}.cdn span{color:var(--mu);font-size:.85rem}',
      '.nl{text-align:center;max-width:760px;margin-inline:auto}.nl .sh{margin-inline:auto;margin-bottom:20px}.nlf{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}.nlf input{flex:1;min-width:min(100%,220px)}',
      '.cf{display:grid;gap:14px}.fr{display:grid;gap:6px;border:0;padding:0;margin:0;min-width:0}label,legend{font-weight:600;font-size:.95rem}legend{padding:0;margin-bottom:4px}',
      'input,textarea{font:inherit;color:var(--tx);background:var(--bg);border:1px solid var(--ln);border-radius:calc(var(--r) * .4 + 4px);padding:11px 14px;min-height:46px;width:100%;max-width:100%}textarea{resize:vertical}',
      '.rd{display:flex;gap:8px;align-items:center;font-weight:400;padding:4px 0}.rd input{width:auto;min-height:0}.note{font-size:.85rem;color:var(--mu);margin:0}',
      '.cl{list-style:none;padding:0;margin:0;display:grid;gap:18px}.cl li{display:flex;gap:14px;align-items:flex-start}.cl .ic{color:var(--pt);margin-top:3px}.cl div{display:flex;flex-direction:column;min-width:0}.cl a{overflow-wrap:anywhere}',
      '.ph{padding:56px 0 0}.ph h1{font-size:clamp(2rem,5vw,3.2rem)}',
      '.ftr{background:var(--sf);padding:56px 0 24px;border-top:1px solid var(--ln)}.fg{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:32px}.ftr p{color:var(--mu);margin-top:12px}',
      '.fl{list-style:none;padding:0;margin:0;display:grid;gap:6px}.fl a,.fc a{color:var(--tx);text-decoration:none}.fl a:hover,.fc a:hover{color:var(--pt);text-decoration:underline}',
      '.fc{display:flex;flex-direction:column;gap:8px;overflow-wrap:anywhere}.copy{margin-top:32px;padding-top:20px;border-top:1px solid var(--ln);color:var(--mu);font-size:.9rem}@media (max-width:760px){.fg{grid-template-columns:1fr}}',
      '.wa{position:fixed;inset-inline-end:18px;bottom:18px;width:58px;height:58px;border-radius:50%;background:#1faa53;color:#fff;display:grid;place-items:center;box-shadow:0 10px 24px -8px rgba(0,0,0,.45);z-index:60}',
      '.st-bold h1{line-height:.98}.st-bold .eb{background:var(--a);color:var(--ac);display:inline-block;padding:2px 8px}.st-bold .sec.alt{background:var(--sf)}',
      '.st-elegant .sh{text-align:center;margin-inline:auto}.st-elegant .sh h2::after{content:"";display:block;width:56px;height:1px;background:var(--a);margin:18px auto 0}.st-elegant .eb{letter-spacing:.3em}.st-elegant .two .sh{text-align:start;margin-inline:0}.st-elegant .two .sh h2::after{margin-inline:0}',
      '.st-playful .sec.alt{background:color-mix(in srgb,var(--a) 13%,var(--bg))}.st-playful .btn{box-shadow:0 5px 0 color-mix(in srgb,var(--p) 55%,#000)}.st-playful .btn.ghost{box-shadow:none}',
      '.st-minimal .sec.alt{background:transparent;border-top:1px solid var(--ln)}',
      '.st-corporate .hdr{background:var(--card)}.st-corporate .sh h2{border-inline-start:4px solid var(--p);padding-inline-start:14px}',
      '.st-modern .hero:not(.h-full)::before,.st-playful .hero:not(.h-full)::before{content:"";position:absolute;width:560px;height:560px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--a) 32%,transparent),transparent 70%);top:-180px;inset-inline-end:-140px;pointer-events:none}',
      '[data-theme=dark] .card-thick .card{border-color:var(--ln)}',
      '@media print{.hdr,.wa,.mb,#tt{display:none}.page[hidden]{display:block!important}}'
    ];
    return css.join('\n');
  }

  // The script inside every generated site: menu, dark mode, pages, countdown. It must never throw,
  // including inside a sandboxed preview where storage and history are blocked.
  function siteScript(KEY, PAGES) {
    var d = document, h = d.documentElement;
    try { var saved = localStorage.getItem(KEY); if (saved === 'dark' || saved === 'light') h.setAttribute('data-theme', saved); } catch (e) {}
    var tb = d.getElementById('tt');
    function sync() { if (tb) tb.setAttribute('aria-pressed', String(h.getAttribute('data-theme') === 'dark')); }
    sync();
    if (tb) tb.addEventListener('click', function () { var n = h.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; h.setAttribute('data-theme', n); sync(); try { localStorage.setItem(KEY, n); } catch (e) {} });
    var mb = d.getElementById('mb'), nv = d.getElementById('nav');
    function close() { if (nv) nv.classList.remove('open'); if (mb) mb.setAttribute('aria-expanded', 'false'); }
    if (mb && nv) mb.addEventListener('click', function () { var o = nv.classList.toggle('open'); mb.setAttribute('aria-expanded', String(o)); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    var pages = PAGES ? Array.prototype.slice.call(d.querySelectorAll('[data-page]')) : [];
    function show(id) {
      pages.forEach(function (p) { p.hidden = p.getAttribute('data-page') !== id; });
      Array.prototype.forEach.call(d.querySelectorAll('#nav a'), function (a) { if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    }
    function go(id, smooth) {
      var target = d.getElementById(id), page = pages.length ? d.querySelector('[data-page="' + id + '"]') : null;
      if (page) { show(id); window.scrollTo(0, 0); }
      else if (target) {
        var holder = target.closest ? target.closest('[data-page]') : null;
        if (holder && holder.hidden) show(holder.getAttribute('data-page'));
        target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
      } else if (id === 'top' || id === 'home') window.scrollTo(0, 0);
      try { history.replaceState(null, '', '#' + id); } catch (e) {}
    }
    d.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var id = decodeURIComponent(a.getAttribute('href').slice(1));
      if (!id) return;
      e.preventDefault(); close(); go(id, true);
    });
    window.addEventListener('hashchange', function () { var id = ''; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) {} if (id && (d.getElementById(id) || d.querySelector('[data-page="' + id + '"]'))) go(id, false); });
    if (pages.length) { var start = ''; try { start = decodeURIComponent(location.hash.slice(1)); } catch (e) {} if (start && d.getElementById(start)) go(start, false); else show(pages[0].getAttribute('data-page')); }
    var cd = d.querySelector('.cd[data-date]');
    if (cd) {
      var end = new Date(cd.getAttribute('data-date') + 'T00:00:00').getTime();
      var tick = function () {
        var s = Math.max(0, Math.floor((end - Date.now()) / 1000)), v = { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
        Array.prototype.forEach.call(cd.querySelectorAll('[data-u]'), function (b) { b.textContent = String(v[b.getAttribute('data-u')]); });
      };
      tick(); setInterval(tick, 1000);
    }
  }
  var SCRIPT = '(' + siteScript.toString() + ')(__KEY__, __PAGES__);';

  // ---------- changes ("make it dark", "add a pricing section", ...) ----------
  var KIND_LABEL = { hero: 'top banner', about: 'About', services: 'Services', menu: 'Menu', products: 'Products', portfolio: 'Portfolio', pricing: 'Pricing', features: 'Features', process: 'How it works', stats: 'Numbers', gallery: 'Gallery', testimonials: 'Reviews', team: 'Team', faq: 'FAQ', hours: 'Opening hours', contact: 'Contact', newsletter: 'Newsletter', countdown: 'Countdown', schedule: 'Schedule', experience: 'Experience', skills: 'Skills', posts: 'Blog posts', episodes: 'Episodes', cta: 'Call-to-action banner', rsvp: 'RSVP' };
  function label(spec, k) { return k.indexOf('custom-') === 0 ? ((spec.custom[k] || {}).title || 'custom') : (KIND_LABEL[k] || k); }
  var LANG_WORDS = { en: /\b(?:english|inglés|anglais|angrezi)\b/i, es: /\b(?:spanish|español|espanol|castellano)\b/i, fr: /\b(?:french|français|francais)\b/i, ar: /\barabic\b|العربية/i, hi: /\bhindi\b|हिंदी|हिन्दी/i, ur: /\burdu\b|اردو/i };
  var SPLIT = /\s*(?:;|\n|\.\s+(?=\p{Lu})|,?\s+and then\s+|,?\s+then\s+|,?\s+also\s+|,\s*(?=(?:make|change|add|remove|delete|move|put|use|set|rename|call|translate|show|hide|replace|switch|turn)\b)|\s+and\s+(?=(?:make|change|add|remove|delete|move|put|use|set|rename|call|translate|show|hide|replace|switch|turn)\b))\s*/iu;
  var ADD_W = /\b(?:add|include|insert|put in|show|create|give me|need|want|i'd like|daal(?:o| do)?|dalo|lagao|laga do|add kar(?:o| do)?|bana do|añade|agrega|ajoute[rz]?)\b/i;
  var REM_W = /\b(?:remove|delete|hide|drop|get rid of|take out|take away|without|no more|don'?t (?:want|need|show)|hata(?:o| do| dein)?|nikal(?:o| do)|band kar(?:o| do)|quita|elimina|supprime[rz]?|enlève)\b/i;

  function itemsOf(spec) {
    if (spec.items.length) return spec.items.slice();
    var c = content(spec);
    return c.items.map(function (x) { return { n: x.n, d: x.d || '', p: x.p || x.meta || '' }; });
  }
  function hasKind(spec, k) { return spec.sections.indexOf(k) >= 0; }
  function addKind(spec, k, pos) {
    if (hasKind(spec, k)) return false;
    var at = pos == null ? spec.sections.indexOf('contact') : pos;
    if (at < 0 || at > spec.sections.length) at = spec.sections.length;
    if (k === 'contact' || k === 'newsletter') at = spec.sections.length;
    spec.sections.splice(Math.max(1, at), 0, k);
    if (spec.pages) { var hp = spec.pages[0]; if (k === 'contact' && spec.pages.some(function (p) { return p.secs.indexOf('contact') >= 0; })) return true; hp.secs.push(k); }
    return true;
  }
  function removeKind(spec, k) {
    var i = spec.sections.indexOf(k); if (i < 0) return false;
    spec.sections.splice(i, 1);
    if (spec.pages) { spec.pages.forEach(function (p) { p.secs = p.secs.filter(function (x) { return x !== k; }); }); spec.pages = spec.pages.filter(function (p, j) { return j === 0 || p.secs.length; }); if (spec.pages.length < 2) spec.pages = null; }
    return true;
  }
  function kindIn(spec, text) {
    var t = TYPES[spec.type], k = sectionFromWord(text);
    var cust = Object.keys(spec.custom).filter(function (key) { return new RegExp('\\b' + spec.custom[key].title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text); })[0];
    if (cust) return cust;
    if (/\b(?:hero|banner|header image|top section|intro)\b/i.test(text)) return 'hero';
    if (/\bnumbers|stats|statistics|counters\b/i.test(text)) return 'stats';
    if (/\bcall[- ]to[- ]action|\bcta\b|\bbanner\b/i.test(text)) return 'cta';
    if (!k) return null;
    var MAINISH = ['services', 'menu', 'products'];
    if (MAINISH.indexOf(k) >= 0 && MAINISH.indexOf(t.m[0]) >= 0 && !hasKind(spec, k)) k = t.m[0];
    if (k === 'location') k = 'contact';
    if (k === 'schedule' && t.f !== 'events' && t.id !== 'musician' && !/schedule|agenda|programme/i.test(text)) k = 'hours';
    return k;
  }

  function edit(spec0, instruction) {
    var spec = clone(spec0), done = [], fail = [], text = String(instruction || '').trim();
    if (!text) return { spec: spec0, ok: false, msg: 'Type what you would like to change, for example “make it dark” or “add a pricing section”.' };
    var bad = checkSafety(text); if (bad) return { spec: spec0, ok: false, refused: true, msg: bad };
    var clauses = text.split(SPLIT).map(function (s) { return s.trim(); }).filter(Boolean);
    clauses.forEach(function (cl) { var r = editOne(spec, cl); if (r === true) return; if (typeof r === 'string') done.push(r); else fail.push(cl); });
    if (!done.length && HOOKS.fallback) { var fb = HOOKS.fallback(spec, text); if (fb) return { spec: spec, ok: true, partial: true, custom: true, msg: fb }; }
    if (!done.length) return { spec: spec0, ok: false, msg: 'I couldn\'t do “' + text + '” with the built-in engine. Try saying it another way, for example “make the buttons green”, “add a FAQ section”, “change the name to Sunrise Bakery” or “change Welcome to Hello”. For free-form changes, switch on AI mode.' };
    var msg = 'Done: ' + done.join('; ') + '.';
    if (fail.length) msg += ' I couldn\'t do “' + fail.join('”, “') + '” with the built-in engine; try other words or AI mode.';
    return { spec: spec, ok: true, partial: fail.length > 0, msg: msg };
  }

  function editOne(spec, o) {
    for (var hi = 0; hi < HOOKS.edit.length; hi++) { var hr = HOOKS.edit[hi](spec, o); if (hr != null) return hr; }
    return editCore(spec, o);
  }
  function editCore(spec, o) {
    var c = o.toLowerCase().replace(/[“”]/g, '"').replace(/[‘’]/g, '\''), m, t = TYPES[spec.type], q = o.replace(/[“”]/g, '"').replace(/[‘’]/g, '\'');
    // name
    if ((m = /(?:change|set|update|make|switch)\s+(?:the\s+)?(?:business\s+|site\s+|shop\s+|store\s+|company\s+|brand\s+|website\s+|restaurant\s+|my\s+)?name\s+(?:to|as|into|=|:)\s*(.+)$/i.exec(q)) || (m = /^rename\s+(?:it\s+|the\s+(?:site|business|website|shop)\s+)?(?:to\s+|as\s+)?(.+)$/i.exec(q)) || (m = /^(?:call it|name it|the name (?:should be|is))\s+(.+)$/i.exec(q)) || (m = /naam\s+(?:badal\s*(?:kar)?\s*(?:ke|kay|k)?\s+)?(.+?)\s+(?:rakh|kar)\s*(?:do|dein|dain|den)?$/i.exec(q))) {
      var nn = trimPunct(m[1].replace(/^["']|["']$/g, ''));
      if (!nn) return false;
      if (isBrandName(nn)) return 'I kept the old name, because “' + nn + '” is a well-known brand and using it could mislead people';
      spec.name = nn; spec.notes = spec.notes.filter(function (x) { return x !== 'invented-name'; });
      return 'renamed to “' + nn + '”';
    }
    // language
    if (/\b(?:translate|switch|change|make|convert|write|turn|put)\b|\b(?:in|into|to|mein|me)\b/.test(c)) {
      for (var lg in LANG_WORDS) if (LANG_WORDS[lg].test(c) && (/\b(?:translate|language|version|switch|change|convert|write|mein|me|kar|into)\b/.test(c) || /\b(?:make|turn|put|show|have)\b.*\bin\b/.test(c) || /^(?:in )?\w+(?: please)?$/.test(c.trim()))) { spec.lang = lg; spec.over = {}; return 'site text switched to ' + L[lg].name; }
    }
    // contact details
    var em = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(o);
    if (em && /\b(?:email|e-mail|mail|address|contact)\b/i.test(c) || em && c.replace(em[0].toLowerCase(), '').trim().length < 12) { spec.email = em[0]; return 'email set to ' + em[0]; }
    var ph = /(?:\+|00)?\d[\d\s().-]{6,18}\d/.exec(o);
    if (/\bwhats ?app\b/.test(c) && REM_W.test(c) && !ph) { if (!spec.whatsapp) return 'there was no WhatsApp button to remove'; spec.whatsapp = ''; return 'removed the WhatsApp button'; }
    if (ph && /\b(?:phone|number|mobile|cell|contact|call|whats ?app|tel|telephone|numero|número)\b/.test(c)) {
      if (/whats ?app/.test(c)) { spec.whatsapp = ph[0].trim(); if (!spec.phone) spec.phone = spec.whatsapp; return 'WhatsApp set to ' + spec.whatsapp + ' (with a chat button)'; }
      spec.phone = ph[0].trim(); return 'phone set to ' + spec.phone;
    }
    if ((m = /\baddress\s+(?:to|is|=|:|should be)\s*(.+)$/i.exec(q))) { spec.address = trimPunct(m[1]); return 'address set to ' + spec.address; }
    if ((m = /\b(?:city|location|town)\s+(?:to|is|=|:|should be)\s*(.+)$/i.exec(q)) || (m = /\b(?:we are|we're|i am|i'm) (?:based |located )?in\s+(.+)$/i.exec(q))) { spec.city = trimPunct(m[1]); return 'location set to ' + spec.city; }
    if (/\bwhats ?app\b/.test(c) && ADD_W.test(c) && !ph) { if (spec.whatsapp) return 'the WhatsApp button is already there'; if (!spec.phone) return 'I need the WhatsApp number first, for example “WhatsApp +44 7700 900123”'; spec.whatsapp = spec.phone; return 'added a WhatsApp chat button using ' + spec.phone; }
    if ((m = /\b(?:opening hours|hours|timings?|opening times|open)\s+(?:to|are|is|=|:|should be|from)\s*(.+\d.*)$/i.exec(q)) || (m = /^(?:set\s+|change\s+)?(?:the\s+)?(?:opening hours|open hours|hours|timings?|opening times)\s*[:\-]?\s*(.*\d.*)$/i.exec(q))) { spec.hours = trimPunct(m[1]); addKind(spec, 'hours'); return 'opening hours set to ' + spec.hours; }
    // headline, subtitle, about, button
    if ((m = /(?:change|set|make|update|replace)\s+(?:the\s+)?(?:main\s+|big\s+|top\s+)?(?:heading|headline|title|hero (?:title|text|heading)|h1)\s+(?:to|as|with|:|=)\s*(.+)$/i.exec(q))) { spec.over.heroTitle = trimPunct(m[1].replace(/^["']|["']$/g, '')); return 'main heading changed'; }
    if ((m = /(?:change|set|make|update|replace)\s+(?:the\s+)?(?:subtitle|sub-?heading|tagline|slogan|intro text|hero subtitle|description)\s+(?:to|as|with|:|=)\s*(.+)$/i.exec(q))) { spec.over.heroSub = trimPunct(m[1].replace(/^["']|["']$/g, '')); return 'subtitle changed'; }
    if ((m = /(?:change|set|make|update|replace)\s+(?:the\s+)?about(?:\s+us)?(?:\s+(?:text|section|paragraph))?\s+(?:to|as|with|:|=)\s*(.+)$/i.exec(q))) { spec.over.about = trimPunct(m[1].replace(/^["']|["']$/g, '')); addKind(spec, 'about', 1); return 'About text changed'; }
    if ((m = /(?:change|set|make|update|rename)\s+(?:the\s+)?(?:main\s+)?(?:button|cta)(?:\s+(?:text|label))?\s+(?:to|as|:|=)\s*(.+)$/i.exec(q))) { spec.over.cta = trimPunct(m[1].replace(/^["']|["']$/g, '')); return 'button text changed to “' + spec.over.cta + '”'; }
    // items: price, add to menu, remove from menu
    if ((m = /(?:change|set|make|update)\s+(?:the\s+)?price\s+(?:of\s+|for\s+)?(.+?)\s+(?:to|=|:)\s*(.+)$/i.exec(q)) || (m = /^(?:change|set|make|update)?\s*(?:the\s+)?(.+?)(?:'s)?\s+(?:price|should cost|costs?)\s+(?:to|is now|should be|=)?\s*(.+)$/i.exec(q))) {
      var its = itemsOf(spec), nm = trimPunct(m[1]).toLowerCase(), hit = its.filter(function (x) { return x.n.toLowerCase() === nm || x.n.toLowerCase().indexOf(nm) >= 0; })[0];
      if (!hit) return false;
      var pm2 = PRICE_RX.exec(m[2]); hit.p = pm2 ? normPrice(pm2[0], spec.currency) : normPrice(trimPunct(m[2]), spec.currency); spec.items = its;
      return 'price of ' + hit.n + ' set to ' + hit.p;
    }
    if ((m = /\b(?:add|include|put)\s+(.+?)\s+(?:to|in|on|into)\s+(?:the\s+|our\s+)?(?:menu|services|service list|products|product list|price list|list|shop|store|items)\b/i.exec(q))) {
      var ni = parseItems(m[1], spec.currency); if (!ni.length) ni = [{ n: cap(trimPunct(m[1])), p: '', d: '' }];
      var its2 = itemsOf(spec); ni.forEach(function (x) { its2.push(x); }); spec.items = its2;
      if (!hasKind(spec, t.m[0]) && /menu|services|products/.test(t.m[0])) addKind(spec, t.m[0], 1);
      return 'added ' + ni.map(function (x) { return x.n + (x.p ? ' (' + x.p + ')' : ''); }).join(', ');
    }
    if ((m = /\b(?:remove|delete|take off|drop)\s+(?:the\s+)?(.+?)\s+from\s+(?:the\s+|our\s+)?(?:menu|services|service list|products|product list|price list|list|shop|store|items)\b/i.exec(q))) {
      var its3 = itemsOf(spec), nm3 = trimPunct(m[1]).toLowerCase(), before = its3.length;
      its3 = its3.filter(function (x) { return x.n.toLowerCase() !== nm3 && x.n.toLowerCase().indexOf(nm3) < 0; });
      if (its3.length === before) return false;
      spec.items = its3; return 'removed ' + trimPunct(m[1]);
    }
    // pages
    if (/\bpages?\b/.test(c) && !/\b(?:landing|home ?page|one[- ]page|single[- ]page)\b(?!.*\bpage for)/.test(c.replace(/\b(?:one|single)[- ]page\b.*$/, '')) || /\b(?:one|single)[- ]page\b/.test(c)) {
      if (/\b(?:one|single)[- ]page\b|\bno (?:extra )?pages\b|\bmerge (?:the )?pages\b/.test(c)) { if (!spec.pages) return 'it is already one page'; spec.pages = null; return 'turned it back into one long page'; }
      if (REM_W.test(c) && spec.pages) {
        var rp = spec.pages.filter(function (p, j) { return j && c.indexOf(p.title.toLowerCase()) >= 0; })[0];
        if (!rp) return false;
        spec.pages = spec.pages.filter(function (p) { return p !== rp; }); spec.pages[0].secs = spec.pages[0].secs.concat(rp.secs.filter(function (x) { return spec.pages[0].secs.indexOf(x) < 0; }));
        if (spec.pages.length < 2) spec.pages = null;
        return 'removed the ' + rp.title + ' page (its content is back on the home page)';
      }
      if (ADD_W.test(c) || /\bpage for\b|\bseparate page\b|\bnew page\b|\bown page\b/.test(c)) {
        var pn = (m = /\bpages?\s+(?:for|about|called|named|with|:)\s+(?:our\s+|the\s+|my\s+)?(.+)$/i.exec(o)) ? m[1] : ((m = /(?:add|create|make|new|include)\s+(?:a\s+|an\s+|another\s+|one\s+more\s+)?(?:separate\s+|new\s+)?(.+?)\s+pages?\b/i.exec(o)) ? m[1] : '');
        pn = trimPunct(pn.replace(/\b(?:our|the|a|an|separate|new|page|pages)\b/gi, ' ').replace(/\s+/g, ' ')).toLowerCase();
        if (!pn) return false;
        var names = spec.pages ? spec.pages.slice(1).map(function (p) { return p.title.toLowerCase(); }) : [];
        if (names.indexOf(pn) >= 0) return 'there is already a ' + pn + ' page';
        var keepCustom = spec.custom;
        var sp2 = clone(spec); sp2.pages = null;
        var pages = makePages(sp2, names.concat([pn]));
        spec.sections = sp2.sections; spec.custom = Object.assign({}, keepCustom, sp2.custom); spec.pages = pages;
        var tm = /\b(?:saying|with (?:the )?text|that says|text:)\s+(.+)$/i.exec(o);
        var last = pages[pages.length - 1];
        if (tm && last && last.secs[0].indexOf('custom-') === 0) spec.custom[last.secs[0]].text = trimPunct(tm[1]);
        return 'added a “' + titleCase(pn) + '” page (pages switch from the top menu)';
      }
    }
    // text replacement with quotes: change "A" to "B"
    if ((m = /(?:change|replace|swap|edit|update|rename)\s+"(.+?)"\s+(?:to|with|into|by|for|->)\s+"(.+?)"/i.exec(q)) || (m = /^"(.+?)"\s*(?:->|=>|to|with)\s*"(.+?)"$/i.exec(q))) return textEdit(spec, m[1], m[2]);
    // move
    if ((m = /\b(?:move|put|place|bring|shift)\s+(?:the\s+)?(.+?)\s+(?:section\s+)?(to the top|at the top|first|to the start|higher|up|to the bottom|at the bottom|last|to the end|lower|down|above|below|before|after|under|over)\s*(?:the\s+)?(.*)$/i.exec(c))) {
      var k1 = kindIn(spec, m[1]); if (!k1 || !hasKind(spec, k1) || k1 === 'hero') return false;
      var where = m[2], k2 = m[3] ? kindIn(spec, m[3]) : null, list = spec.sections.filter(function (x) { return x !== k1; }), idx;
      if (/top|first|start/.test(where)) idx = 1; else if (/bottom|last|end/.test(where)) idx = list.length; else if (where === 'up' || where === 'higher') idx = Math.max(1, spec.sections.indexOf(k1) - 1); else if (where === 'down' || where === 'lower') idx = Math.min(list.length, spec.sections.indexOf(k1) + 1);
      else { if (!k2 || !hasKind(spec, k2)) return false; idx = list.indexOf(k2) + (/below|after|under/.test(where) ? 1 : 0); if (k2 === 'hero') idx = 1; }
      list.splice(Math.max(1, idx), 0, k1); spec.sections = list;
      if (spec.pages) spec.pages.forEach(function (p) { if (p.secs.indexOf(k1) >= 0) p.secs = list.filter(function (x) { return p.secs.indexOf(x) >= 0; }); });
      return 'moved ' + label(spec, k1);
    }
    // remove section
    if (REM_W.test(c) && !/\b(?:colou?r|font|dark|light)\b/.test(c)) {
      var kr = kindIn(spec, c.replace(REM_W, ' '));
      if (kr === 'hero') return 'the top banner stays, because every page needs one; you can change its text instead';
      if (kr) { if (!removeKind(spec, kr)) return 'there was no ' + label(spec, kr) + ' section'; return 'removed ' + label(spec, kr); }
    }
    // add section (known or custom)
    if (ADD_W.test(c) && !/\b(?:colou?r|font|shadow|animation|logo)\b/.test(c)) {
      var cm = /\bsection\s+(?:about|on|for|called|named|titled)\s+(.+?)(?:\s+(?:saying|with (?:the )?text|that says|text:|:)\s+(.+))?$/i.exec(o);
      var ka = cm ? null : kindIn(spec, c.replace(ADD_W, ' '));
      if (ka && ka !== 'hero') {
        var pos = null, rel = /\b(after|below|under|before|above)\s+(?:the\s+)?(.+)$/i.exec(c);
        if (rel) { var kr2 = kindIn(spec, rel[2]); if (kr2 && hasKind(spec, kr2)) pos = spec.sections.indexOf(kr2) + (/after|below|under/.test(rel[1]) ? 1 : 0); }
        if (/\b(?:at the top|first)\b/.test(c)) pos = 1;
        if (ka === 'countdown' && !spec.date) { var dd = findDate(o); if (dd) spec.date = dd; }
        if (!addKind(spec, ka, pos)) return 'the ' + label(spec, ka) + ' section is already there';
        if (ka === 'contact' && /\bbook|appointment|reserv/.test(c)) spec.wants.booking = true;
        return 'added a ' + label(spec, ka) + ' section';
      }
      if (cm) {
        var title = titleCase(trimPunct(cm[1].replace(/^(?:our|the|my)\s+/i, ''))), key = 'custom-' + slug(title);
        spec.custom[key] = { title: title, text: cm[2] ? trimPunct(cm[2]) : '' };
        addKind(spec, key);
        return 'added a “' + title + '” section';
      }
    }
    // colours
    var cols = findColors(c);
    var colourWords = /\b(?:colou?rs?|theme|button|buttons|accent|background|bg|primary|brand|links?|highlight|rang|color de|couleur)\b/;
    if (cols.length && (colourWords.test(c) || /^(?:make (?:it|everything|the site|the website)\s+)?(?:more\s+)?[\w\s#]+$/.test(c))) {
      var only = cols.filter(function (x) { return !/^(?:white|blanco|blanc|safed)$/.test(x.name); });
      if (/\b(?:background|bg)\b/.test(c)) {
        var bgc = cols[0].c;
        if (lum(bgc) < 0.2) { spec.mode = 'dark'; spec.colors.bgDark = bgc; return 'background set to ' + cols[0].name + ' (dark mode)'; }
        spec.mode = 'light'; spec.colors.bgLight = lum(bgc) > 0.75 ? bgc : mix(bgc, '#ffffff', 0.85); return 'background set to ' + cols[0].name;
      }
      if (!only.length) { if (/black/.test(c)) { spec.mode = 'dark'; return 'switched to a dark look'; } return false; }
      if (/\b(?:accent|secondary|highlight|second)\b/.test(c)) { spec.colors.accent = only[0].c; return 'accent colour set to ' + only[0].name; }
      spec.colors.primary = only[0].c; if (only[1]) spec.colors.accent = only[1].c;
      if (sat(only[0].c) < 0.1 && lum(only[0].c) < 0.05 && /black/.test(only[0].name)) spec.mode = spec.mode;
      return (/\bbuttons?\b/.test(c) ? 'buttons and main colour set to ' : 'main colour set to ') + only[0].name + (only[1] ? ', accent ' + only[1].name : '');
    }
    // dark / light
    if (/\b(?:dark|night|black)\b(?!\s+(?:blue|green|red|brown|grey|gray|purple))/.test(c) && /\b(?:mode|theme|make|switch|turn|use|look|version|background|kar|karo|it|design)\b|^dark$/.test(c)) { if (spec.mode === 'dark') return 'it is already dark'; spec.mode = 'dark'; return 'switched to dark mode (visitors can still switch with the sun/moon button)'; }
    if (/\b(?:light|white|bright)\b/.test(c) && /\b(?:mode|theme|make|switch|turn|use|background|version|kar|karo|it)\b|^light$/.test(c) && !/\blight(?:er)? (?:blue|green|pink|grey|gray)\b/.test(c)) { if (spec.mode === 'light') return 'it is already light'; spec.mode = 'light'; return 'switched to light mode'; }
    // fonts and text size
    if (/\b(?:bigger|larger|increase|bigger text|large text|easier to read)\b/.test(c) && /\b(?:text|font|letters|size|writing|read)\b/.test(c)) { spec.scale = Math.min(1.3, Math.round(((spec.scale || 1) + 0.1) * 100) / 100); return 'text made bigger'; }
    if (/\b(?:smaller|decrease|reduce)\b/.test(c) && /\b(?:text|font|letters|size)\b/.test(c)) { spec.scale = Math.max(0.85, Math.round(((spec.scale || 1) - 0.08) * 100) / 100); return 'text made smaller'; }
    if (/\b(?:font|fonts|typeface|typography|lettering|writing style)\b/.test(c)) {
      var f = /\bsans\b|modern|clean|simple/.test(c) ? 'sans' : /serif|classic|elegant|traditional|times|georgia/.test(c) ? 'serif' : /mono|code|typewriter/.test(c) ? 'mono' : /round|friendly|soft|playful|fun/.test(c) ? 'rounded' : /condensed|bold|strong|impact|tall/.test(c) ? 'condensed' : /hand|script|cursive/.test(c) ? 'hand' : '';
      if (/\bsans[- ]?serif\b/.test(c)) f = 'sans';
      if (!f) return false;
      spec.font = f; return 'font changed to ' + { sans: 'a clean sans-serif', serif: 'a classic serif', mono: 'a monospace', rounded: 'a rounded, friendly', condensed: 'a bold condensed', hand: 'a handwritten-style' }[f] + ' style';
    }
    // buttons shape
    if (/\bbuttons?|corners?\b/.test(c) && /\b(?:round|rounded|pill|circular|curved|soft)\b/.test(c)) { spec.radius = 'pill'; return 'buttons made round'; }
    if (/\bbuttons?|corners?\b/.test(c) && /\b(?:square|sharp|straight|boxy)\b/.test(c)) { spec.radius = 'square'; return 'buttons made square'; }
    // hero layout
    if (/\b(?:hero|header|banner|top section|heading)\b/.test(c) || /\bimage (?:on the )?(?:right|left)\b/.test(c)) {
      if (/cent(?:er|re)/.test(c)) { spec.hero = 'center'; return 'top banner centred'; }
      if (/split|side by side|picture|image|two columns/.test(c)) { spec.hero = 'split'; return 'top banner split into text and picture'; }
      if (/full|colou?red|gradient|big|bold/.test(c)) { spec.hero = 'full'; return 'top banner made full-colour'; }
      if (/left|simple|minimal|plain/.test(c)) { spec.hero = 'left'; return 'top banner made simple and left-aligned'; }
    }
    // overall style
    var styleMap = [['playful', /colou?rful|vibrant|fun|playful|brighter|lively|cheerful|kids|rangeen|rangin/], ['minimal', /minimal|simpler|simple|cleaner|clean|less clutter|plain/], ['elegant', /elegant|luxury|luxurious|classy|premium|fancy|sophisticated|royal/], ['bold', /bold|stronger|punchy|edgy|loud|sporty/], ['corporate', /professional|corporate|formal|serious|business-like|trustworthy/], ['warm', /warm|cosy|cozy|rustic|homely|friendlier|vintage/], ['modern', /modern|futuristic|trendy|fresh|up to date|stylish|sleek|better|nicer|prettier|beautiful|attractive|achi|acha|khoobsurat/]];
    for (var si = 0; si < styleMap.length; si++) if (styleMap[si][1].test(c) && /\b(?:make|more|look|style|feel|design|it|change|turn|kar|karo|bana|less)\b/.test(c)) {
      var sn = styleMap[si][0];
      if (sn === 'playful') { var vivid = [['#ec4899', '#facc15'], ['#7c3aed', '#22d3ee'], ['#f97316', '#10b981'], ['#2563eb', '#f472b6']]; var pal = vivid[(spec.seed + spec.sections.length) % vivid.length]; spec.colors.primary = pal[0]; spec.colors.accent = pal[1]; }
      if (spec.style === sn && sn === 'modern') { spec.hero = spec.hero === 'split' ? 'full' : 'split'; return 'refreshed the design with a new top banner'; }
      spec.style = sn; if (sn === 'minimal') spec.hero = 'left'; if (sn === 'elegant' && spec.hero === 'full') spec.hero = 'center';
      return 'style changed to ' + sn + (sn === 'playful' ? ' with brighter colours' : '');
    }
    // new design
    if (/\b(?:different|another|new|other|fresh)\s+(?:design|layout|look|style|version|theme)\b|\bredesign\b|\bshuffle\b|\bsurprise me\b|\bregenerate\b|\btry again\b|\bdesign badal\b/.test(c)) {
      var sts = Object.keys(STYLES).filter(function (x) { return x !== spec.style; }), r2 = rng(spec.seed + Date.now() % 100000);
      spec.style = pick(r2, t.st.filter(function (x) { return x !== spec.style; }).concat(sts.slice(0, 2)));
      spec.hero = pick(r2, ['split', 'center', 'full', 'left'].filter(function (x) { return x !== spec.hero; }));
      var pal2 = pick(r2, t.p); spec.colors.primary = pal2[0]; spec.colors.accent = pal2[1]; spec.font = '';
      return 'new design (' + spec.style + ' style)';
    }
    // unquoted "change X to Y" as a last resort
    if ((m = /^(?:please\s+)?(?:change|replace|swap|update|edit)\s+(?:the\s+(?:text|word|words|phrase)\s+)?(.+?)\s+(?:to|with|into|->)\s+(.+)$/i.exec(q))) return textEdit(spec, trimPunct(m[1].replace(/^the\s+/i, '')), trimPunct(m[2]));
    return false;
  }
  function textEdit(spec, a, b) {
    if (!a || a === b) return false;
    var html = render(spec), n = countText(html, a);
    if (!n) {
      var alt = a.replace(/^the\s+/i, ''); if (alt !== a && countText(html, alt)) a = alt; else return 'I couldn\'t find “' + a + '” on the page, so nothing was replaced';
    }
    var exact = html.split(/(<[^>]+>)/).some(function (p, i) { return i % 2 === 0 && p.indexOf(esc(a)) >= 0; });
    spec.textEdits.push([a, b, exact ? 0 : 1]);
    return 'changed “' + a + '” to “' + b + '”';
  }

  // Small edits on pages written by the AI engine (no spec to work from).
  function editHtml(html, instruction) {
    var text = String(instruction || '').trim(), q = text.replace(/[“”]/g, '"').replace(/[‘’]/g, '\''), m, done = [];
    var bad = checkSafety(text); if (bad) return { html: html, ok: false, refused: true, msg: bad };
    var parts = html.split(/(<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]+>)/);
    function replaceText(a, b) {
      var ea = esc(a), n = 0;
      [ea, a].forEach(function (x) { if (n) return; for (var i = 0; i < parts.length; i += 2) if (parts[i].indexOf(x) >= 0) { n += parts[i].split(x).length - 1; parts[i] = parts[i].split(x).join(esc(b)); } });
      for (var j = 1; j < parts.length; j += 2) if (/^<title|^<meta /.test(parts[j]) && parts[j].indexOf(ea) >= 0) parts[j] = parts[j].split(ea).join(esc(b));
      return n;
    }
    if ((m = /(?:change|set|update|make)\s+(?:the\s+)?(?:business\s+|site\s+|shop\s+|company\s+|brand\s+)?name\s+(?:to|as)\s+(.+)$/i.exec(q)) || (m = /^rename\s+(?:it\s+)?(?:to\s+)?(.+)$/i.exec(q))) {
      var tt = /<title>([^<]*)<\/title>/i.exec(html), old = tt ? tt[1].split(/\s+[–|-]\s+/)[0].trim() : '';
      var nn = trimPunct(m[1]); if (isBrandName(nn)) return { html: html, ok: false, msg: 'I kept the old name, because “' + nn + '” is a well-known brand.' };
      if (old && replaceText(old.replace(/&amp;/g, '&'), nn)) return { html: parts.join(''), ok: true, msg: 'Done: renamed to “' + nn + '”.' };
    } else if ((m = /(?:change|replace|swap|edit|update)\s+"(.+?)"\s+(?:to|with|into|by)\s+"(.+?)"/i.exec(q)) || (m = /^(?:change|replace|swap|update)\s+(?:the\s+(?:text|word)\s+)?(.+?)\s+(?:to|with|into)\s+(.+)$/i.exec(q))) {
      var a = trimPunct(m[1]), b = trimPunct(m[2]);
      if (!/\b(?:colou?r|font|button|background|theme|dark|light|section|page)\b/i.test(a) && replaceText(a, b)) return { html: parts.join(''), ok: true, msg: 'Done: changed “' + a + '” to “' + b + '”.' };
    }
    var ph = /(?:\+|00)?\d[\d\s().-]{6,18}\d/.exec(text);
    if (ph && /phone|number|mobile|call/i.test(text)) {
      var tel = /href="tel:([^"]+)"[^>]*>([^<]*)</i.exec(html);
      if (tel) { var h2 = html.split('tel:' + tel[1]).join('tel:' + ph[0].replace(/[^\d+]/g, '')); if (tel[2].trim()) h2 = h2.split('>' + tel[2] + '<').join('>' + esc(ph[0].trim()) + '<'); return { html: h2, ok: true, msg: 'Done: phone set to ' + ph[0].trim() + '.' }; }
    }
    var em = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(text);
    if (em) { var mm = /mailto:([^"?]+)/i.exec(html); if (mm) return { html: html.split(mm[1]).join(em[0]), ok: true, msg: 'Done: email set to ' + em[0] + '.' }; }
    var cols = findColors(text);
    if (cols.length && /colou?r|button|theme|accent|primary|brand|rang/i.test(text)) {
      var vars = /:root\s*{([^}]*)}/.exec(html);
      if (vars) {
        var names = []; vars[1].replace(/(--[\w-]+)\s*:\s*(#[0-9a-f]{3,8}|rgb[^;]+)/gi, function (x, n) { names.push(n); return x; });
        var want = /accent|secondary/i.test(text) ? /accent|secondary/ : /primary|brand|main|accent|btn|button|p\b/;
        var nm = names.filter(function (n) { return want.test(n); })[0] || names.filter(function (n) { return /p$|primary/.test(n); })[0];
        if (nm) { var h3 = html.replace(new RegExp('(' + nm + '\\s*:\\s*)(#[0-9a-fA-F]{3,8}|rgb[^;]+)', 'g'), '$1' + cols[0].c); if (h3 !== html) return { html: h3, ok: true, msg: 'Done: ' + nm + ' set to ' + cols[0].name + '.' }; }
      }
    }
    if (/\bdark\b/i.test(text) && /data-theme=["']light["']/.test(html.slice(0, 400))) return { html: html.replace(/data-theme=(["'])light\1/, 'data-theme="dark"'), ok: true, msg: 'Done: switched to dark mode.' };
    if (/\blight\b/i.test(text) && /data-theme=["']dark["']/.test(html.slice(0, 400))) return { html: html.replace(/data-theme=(["'])dark\1/, 'data-theme="light"'), ok: true, msg: 'Done: switched to light mode.' };
    return { html: html, ok: false, msg: 'I couldn\'t do that with the built-in engine, because this version was written by the AI engine. Try AI mode, or simple text changes like “change Welcome to Hello”.' };
  }

  // ---------- reference websites: take the layout and style, never the words, logos or pictures ----------
  var REF_KINDS = [
    ['skip', /\b(?:logos?|clients?|partners?|sponsors?|brands?|press|as-seen|trusted-by|cookie|modal|popup|banner-ad|advert)\b/],
    ['hero', /\b(?:hero|jumbotron|masthead|splash|intro|cover|showcase|landing|banner|welcome|top-section)\b/],
    ['about', /\b(?:about|story|who-we-are|mission|our-story|bio|introduction)\b/],
    ['pricing', /\b(?:pricing|prices?|plans?|packages?|tiers?|subscription)\b/],
    ['testimonials', /\b(?:testimonials?|reviews?|quotes?|feedback|what-(?:people|clients|customers)-say|ratings?)\b/],
    ['faq', /\b(?:faqs?|questions|accordion|q-and-a|help)\b/],
    ['team', /\b(?:team|staff|people|members?|founders?|crew)\b/],
    ['gallery', /\b(?:gallery|photos?|images|instagram|lookbook|carousel|slider)\b/],
    ['portfolio', /\b(?:portfolio|projects?|work|case-stud(?:y|ies)|showreel)\b/],
    ['process', /\b(?:process|how-it-works|steps?|workflow|approach)\b/],
    ['stats', /\b(?:stats?|statistics|counters?|numbers|metrics|achievements|facts)\b/],
    ['features', /\b(?:features?|benefits?|why|advantages|highlights)\b/],
    ['services', /\b(?:services?|offerings?|what-we-do|solutions|treatments|capabilities)\b/],
    ['menu', /\b(?:menu-section|food-menu|our-menu|dishes|drinks|carte)\b/],
    ['products', /\b(?:products?|shop|store|collection|catalog(?:ue)?|items|listings?|rooms)\b/],
    ['posts', /\b(?:blog|news|posts?|articles?|journal|stories)\b/],
    ['hours', /\b(?:hours|opening|timings?)\b/],
    ['newsletter', /\b(?:newsletter|subscribe|signup|sign-up|mailing)\b/],
    ['cta', /\b(?:cta|call-to-action|get-started|start-now|banner-cta)\b/],
    ['contact', /\b(?:contact|get-in-touch|reach-us|enquir(?:y|ies)|location|map|visit-us|find-us)\b/]
  ];
  function words(el) { return ((el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : (el.getAttribute && el.getAttribute('class')) || '') + ' ' + (el.getAttribute && (el.getAttribute('aria-label') || '') || '')).toLowerCase().replace(/[_\s]+/g, '-').replace(/-+/g, '-'); }
  function headText(el) { var h = el.querySelector && el.querySelector('h1,h2,h3'); return h ? h.textContent.toLowerCase().replace(/\s+/g, '-').slice(0, 60) : ''; }
  function analyseReference(doc, raw) {
    raw = String(raw || (doc && doc.documentElement ? doc.documentElement.outerHTML : ''));
    var out = { sections: [], colors: { primary: '', accent: '', bg: '' }, dark: false, font: '', hero: '', radius: '', style: '', brand: '', words: [], login: false, navCount: 0 };
    if (!doc || !doc.body) return out;
    // sign-in, bank and payment pages are never used as a reference
    var pw = doc.querySelector('input[type=password]'), cc = doc.querySelector('input[autocomplete^="cc-"],input[name*="card" i],input[name*="cvv" i],input[id*="cvv" i]');
    var title = (doc.title || '').trim(), og = doc.querySelector('meta[property="og:site_name"]');
    if (pw || cc || /\b(?:log ?in|sign ?in|verify your|account verification|online banking|internet banking)\b/i.test(title)) out.login = true;
    out.brand = trimPunct(((og && og.getAttribute('content')) || title.split(/\s+[|–—:-]\s+/)[0] || '').trim()).slice(0, 60);
    var logo = doc.querySelector('header img[alt], .logo img[alt], [class*=logo] img[alt], a[class*=logo], .logo, [class*=brand]');
    if (!out.brand && logo) out.brand = trimPunct((logo.getAttribute('alt') || logo.textContent || '').trim()).slice(0, 60);
    Array.prototype.forEach.call(doc.querySelectorAll('h1,h2,h3,p,li,a,button,title'), function (e) { var s = (e.textContent || '').replace(/\s+/g, ' ').trim(); if (s.length > 14) out.words.push(s.slice(0, 80)); });
    var nav = doc.querySelector('nav'); out.navCount = nav ? nav.querySelectorAll('a').length : 0;
    // sections in order
    var picked = [];
    function consider(el, depth) {
      if (depth > 6 || !el || !el.children) return;
      var tag = el.tagName.toLowerCase();
      if (/^(script|style|noscript|svg|template|nav|form|ul|ol|table|button|a|p|h1|h2|h3|h4|img|picture|video|iframe)$/.test(tag)) return;
      var w = words(el), isBlock = /^(section|article|aside|footer|header|main)$/.test(tag) || /\b(?:section|block|wrapper|container|row|module|area|band|panel|part)\b/.test(w) || !!el.id;
      var kind = null;
      if (tag === 'footer' || /\bfooter\b/.test(w)) return;
      if (tag === 'header' && !el.querySelector('h1')) return;
      if (isBlock) {
        var key = w + ' ' + headText(el);
        for (var i = 0; i < REF_KINDS.length; i++) if (REF_KINDS[i][1].test(key)) { kind = REF_KINDS[i][0]; break; }
        if (!kind && el.querySelector('h1') && !picked.length) kind = 'hero';
        if (!kind && el.querySelector('form textarea, input[type=email]')) kind = 'contact';
        if (!kind && el.querySelector('details, [class*=accordion]')) kind = 'faq';
        if (!kind && el.querySelector('blockquote')) kind = 'testimonials';
        if (kind && el.querySelectorAll('section, [class*=section]').length > 1 && kind !== 'hero') kind = null;
      }
      if (kind) { if (kind !== 'skip') picked.push({ k: kind, el: el }); return; }
      Array.prototype.forEach.call(el.children, function (ch) { consider(ch, depth + 1); });
    }
    consider(doc.body, 0);
    var seen = {};
    picked.forEach(function (p) { if (!seen[p.k]) { seen[p.k] = 1; out.sections.push(p.k); } });
    if (out.sections.length && out.sections[0] !== 'hero') out.sections = ['hero'].concat(out.sections.filter(function (k) { return k !== 'hero'; }));
    // colours
    var css = Array.prototype.map.call(doc.querySelectorAll('style'), function (s) { return s.textContent; }).join('\n') + '\n' + Array.prototype.map.call(doc.querySelectorAll('[style]'), function (e) { return e.getAttribute('style'); }).join(';\n');
    var count = {}, bgCount = {};
    function norm(v) {
      v = v.trim().toLowerCase(); var m;
      if ((m = /^#([0-9a-f]{3}|[0-9a-f]{6})\b/.exec(v))) return '#' + (m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1]);
      if ((m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+%?))?/.exec(v))) { if (m[4] && parseFloat(m[4]) < 0.5) return null; return rgb2hex([+m[1], +m[2], +m[3]]); }
      if (COLORS[v] && /^[a-z]+$/.test(v)) return COLORS[v];
      return null;
    }
    css.replace(/(?:^|[;{\s])(--[\w-]+|color|background(?:-color)?|border(?:-[a-z]+)?-color|border|fill|stroke|outline)\s*:\s*([^;}]+)/gi, function (all, prop, val) {
      var isBg = /^background/i.test(prop) || /--[\w-]*(?:bg|background|surface)/i.test(prop);
      (val.match(/#[0-9a-fA-F]{3,6}\b|rgba?\([^)]*\)|\b[a-z]{3,12}\b/g) || []).forEach(function (x) {
        var h = norm(x); if (!h) return;
        var w = /--[\w-]*(?:primary|brand|accent|main)/i.test(prop) ? 6 : 1;
        count[h] = (count[h] || 0) + w; if (isBg) bgCount[h] = (bgCount[h] || 0) + 1;
      });
      return all;
    });
    var bodyBg = null, bm = /(?:body|html|:root)\s*{[^}]*background(?:-color)?\s*:\s*([^;}]+)/i.exec(css); if (bm) bodyBg = norm(bm[1].split(/\s/)[0]);
    var bgList = Object.keys(bgCount).sort(function (a, b) { return bgCount[b] - bgCount[a]; });
    out.colors.bg = bodyBg || (bgList.filter(function (h) { return sat(h) < 0.15; })[0] || '');
    out.dark = !!out.colors.bg && lum(out.colors.bg) < 0.12;
    var chroma = Object.keys(count).filter(function (h) { var l = lum(h); return sat(h) > 0.28 && l > 0.02 && l < 0.85; }).sort(function (a, b) { return count[b] - count[a]; });
    if (chroma[0]) { out.colors.primary = chroma[0]; var acc = chroma.filter(function (h) { var d = Math.abs(hue(h) - hue(chroma[0])); return Math.min(d, 360 - d) > 35; })[0]; if (acc) out.colors.accent = acc; }
    // fonts, corners, hero layout, style
    var fams = (css.match(/font-family\s*:\s*([^;}]+)/gi) || []).join(' ').toLowerCase();
    if (/playfair|garamond|georgia|times|merriweather|lora|cormorant|libre baskerville|dm serif|(?:^|[\s,'"])serif/.test(fams.replace(/sans-serif/g, ''))) out.font = 'serif';
    else if (/oswald|bebas|anton|condensed|impact|league gothic/.test(fams)) out.font = 'condensed';
    else if (/nunito(?!\s*sans)|quicksand|varela round|comfortaa|fredoka|baloo|rounded/.test(fams)) out.font = 'rounded';
    else if (/mono|courier|consolas|menlo/.test(fams)) out.font = 'mono';
    else if (fams) out.font = 'sans';
    var rad = []; css.replace(/([^{}]*){([^}]*)}/g, function (all, sel, body) { if (/btn|button|cta/i.test(sel)) { var r = /border-radius\s*:\s*([\d.]+)(px|rem|em|%)?/i.exec(body); if (r) rad.push(r[2] === '%' ? 50 : parseFloat(r[1]) * (/r?em/.test(r[2] || '') ? 16 : 1)); } return all; });
    if (rad.length) { var avg = rad.reduce(function (a, b) { return a + b; }, 0) / rad.length; out.radius = avg >= 20 ? 'pill' : avg <= 1 ? 'square' : ''; }
    var hero = picked.filter(function (p) { return p.k === 'hero'; })[0];
    if (hero) {
      var he = hero.el, hw = words(he) + ' ' + Array.prototype.map.call(he.querySelectorAll('*'), function (e) { return words(e); }).join(' ');
      var media = he.querySelector('img, picture, video, svg, [class*=image], [class*=img], [class*=media]');
      var cols = /\b(?:split|two-col|col-md-6|col-lg-6|col-6|half|columns|grid-2|row)\b/.test(hw) || /grid-template-columns\s*:\s*(?:1fr\s+1fr|repeat\(2)/i.test(css) && /hero/.test(css);
      if (media && cols) out.hero = 'split';
      else if (/text-center|centered|center/.test(hw) || /\.hero[^{]*{[^}]*text-align\s*:\s*center/i.test(css)) out.hero = 'center';
      else if (/background-image|bg-image|overlay|full|cover/.test(hw + ' ' + (he.getAttribute('style') || ''))) out.hero = 'full';
      else if (media) out.hero = 'split';
      else out.hero = 'left';
    }
    var upper = /text-transform\s*:\s*uppercase/i.test(css);
    out.style = out.font === 'serif' ? 'elegant' : out.font === 'condensed' || (upper && out.radius === 'square') ? 'bold' : out.font === 'rounded' ? 'playful' : !out.colors.primary ? 'minimal' : out.radius === 'pill' ? 'modern' : 'corporate';
    return out;
  }
  // A palette taken from a screenshot (the page does the pixel work with a canvas).
  function refFromPalette(p) {
    p = p || {}; var out = { sections: [], colors: { primary: p.primary || '', accent: p.accent || '', bg: p.bg || '' }, dark: !!p.bg && lum(p.bg) < 0.12, font: '', hero: '', radius: '', style: p.primary ? 'modern' : 'minimal', brand: '', words: [], login: false, fromImage: true };
    return out;
  }
  function applyReference(spec0, ref, userText) {
    var spec = clone(spec0), t = TYPES[spec.type], said = String(userText || '');
    if (!ref) return spec;
    if (ref.sections && ref.sections.length >= 2) {
      var ok = { hero: 1, about: 1, services: 1, menu: 1, products: 1, portfolio: 1, pricing: 1, features: 1, process: 1, stats: 1, gallery: 1, testimonials: 1, team: 1, faq: 1, hours: 1, contact: 1, newsletter: 1, posts: 1, cta: 1 };
      var MAINISH = ['services', 'menu', 'products'], list = [];
      ref.sections.forEach(function (k) { if (!ok[k]) return; if (MAINISH.indexOf(k) >= 0 && MAINISH.indexOf(t.m[0]) >= 0) k = t.m[0]; if (k === 'posts' && t.m[0] !== 'posts') return; if (list.indexOf(k) < 0) list.push(k); });
      if (list.indexOf(t.m[0]) < 0) list.splice(Math.min(list.length, list.indexOf('about') >= 0 ? list.indexOf('about') + 1 : 1), 0, t.m[0]);
      spec.sections.forEach(function (k) { if ((k === 'hours' || k === 'countdown' || k === 'rsvp' || k === 'schedule') && list.indexOf(k) < 0) list.splice(k === 'countdown' ? 1 : list.length, 0, k); });
      if (list.indexOf('contact') < 0 && list.indexOf('rsvp') < 0) list.push('contact');
      if (list[0] !== 'hero') list = ['hero'].concat(list.filter(function (k) { return k !== 'hero'; }));
      spec.sections = list; spec.pages = spec.pages ? makePages(spec, spec.pages.slice(1).map(function (p) { return p.title.toLowerCase(); })) : null;
    }
    var saidColour = findColors(said).length > 0;
    if (!saidColour && ref.colors) { if (ref.colors.primary) spec.colors.primary = ref.colors.primary; if (ref.colors.accent) spec.colors.accent = ref.colors.accent; if (ref.colors.bg && !ref.dark && lum(ref.colors.bg) < 0.97 && lum(ref.colors.bg) > 0.75) spec.colors.bgLight = ref.colors.bg; if (ref.dark) { spec.mode = 'dark'; if (ref.colors.bg) spec.colors.bgDark = ref.colors.bg; } }
    if (!STYLE_WORDS.some(function (s) { return s[1].test(said); }) && ref.style) spec.style = ref.style;
    if (ref.font && !FONT_WORDS.some(function (f) { return f[1].test(said); })) spec.font = ref.font === 'sans' ? '' : ref.font;
    if (ref.radius) spec.radius = ref.radius;
    if (ref.hero) spec.hero = ref.hero;
    spec.ref = { brand: ref.brand || '', fromImage: !!ref.fromImage };
    return spec;
  }
  function refBrandClash(spec, ref) {
    if (!ref || !ref.brand) return false;
    var b = ref.brand.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), n = String(spec.name || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (!b || b.length < 3) return false;
    return n === b || (b.length >= 4 && n.indexOf(b) >= 0);
  }
  function cleanReferenceHtml(html, max) {
    max = max || 60000;
    var s = String(html || '')
      .replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<noscript[\s\S]*?<\/noscript>/gi, '').replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
      .replace(/<svg[\s\S]*?<\/svg>/gi, '<svg></svg>').replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\s(?:src|srcset|data-[\w-]+|on\w+)="[^"]*"/gi, '').replace(/url\(data:[^)]*\)/gi, 'url()').replace(/base64,[A-Za-z0-9+/=]{100,}/g, 'base64,…')
      .replace(/\s{2,}/g, ' ');
    if (s.length > max) s = s.slice(0, max) + '\n<!-- trimmed -->';
    return s;
  }

  // ---------- checks used by the tool ----------
  function validate(html) {
    var s = String(html || '').trim(), problems = [];
    if (!/^<!doctype html/i.test(s) && !/^<html/i.test(s)) problems.push('does not start with <!DOCTYPE html>');
    if (!/<\/html>\s*$/i.test(s)) problems.push('does not end with </html>');
    if (!/<body[\s>]/i.test(s) || !/<\/body>/i.test(s)) problems.push('has no complete <body>');
    if (/<script[^>]+src\s*=\s*["']?(?:https?:)?\/\//i.test(s)) problems.push('loads a script from another site');
    return problems;
  }

  // Hooks let the add-on files (types, renderer) extend the engine without changing it.
  var HOOKS = { render: null, parse: [], edit: [], fallback: null };
  function parseX(prompt, opts) { var spec = parse(prompt, opts); HOOKS.parse.forEach(function (f) { try { f(spec, String(prompt || '')); } catch (e) { } }); return spec; }
  function renderX(spec, o) { return HOOKS.render ? HOOKS.render(spec, o) : render(spec); }
  var API = { parse: parseX, render: renderX, renderClassic: render, edit: edit, editHtml: editHtml, checkSafety: checkSafety, isBrandName: isBrandName, analyseReference: analyseReference, refFromPalette: refFromPalette, applyReference: applyReference, refBrandClash: refBrandClash, cleanReferenceHtml: cleanReferenceHtml, validate: validate, slug: slug, esc: esc, TYPES: TYPES, types: ORDER.slice(), L: L, findColors: findColors, countText: countText, REFUSAL: REFUSAL };
  API._hooks = HOOKS;
  API._i = { checkSafety: checkSafety, esc: esc, icon: icon, IC: IC, mix: mix, lum: lum, contrast: contrast, sat: sat, hue: hue, rng: rng, pick: pick, shuffle: shuffle, hash: hash, clone: clone, slug: slug, cap: cap, titleCase: titleCase, trimPunct: trimPunct, uniq: uniq,
    initials: initials, waNumber: waNumber, money: money, fill: fill, TYPES: TYPES, ORDER: ORDER, T: T, fmtDate: fmtDate, findDate: findDate, hex2rgb: hex2rgb, rgb2hex: rgb2hex, content: content, L: L, L_: L_, curFrom: curFrom, parseItems: parseItems,
    sectionFromWord: sectionFromWord, KIND_LABEL: KIND_LABEL, SECTION_WORDS: SECTION_WORDS, PAGE_KIND: PAGE_KIND, WA_ICON: WA_ICON, applyTextEdits: applyTextEdits, editCore: editCore, addKind: addKind, removeKind: removeKind, kindIn: kindIn, itemsOf: itemsOf, label: label,
    resetKeywords: function () { ALLKW = null; KIND_WORD_RESET(); }, REM_W: REM_W, ADD_W: ADD_W, STYLE_WORDS: STYLE_WORDS, DIAL: DIAL, CUR_RX: CUR_RX };
  G.AISite = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
