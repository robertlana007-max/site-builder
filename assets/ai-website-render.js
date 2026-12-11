/* GetToolNest AI Website Generator: design system and premium renderer.
   Loaded after assets/ai-website-engine.js. Turns the engine's spec into a finished one-file website.
   Everything it outputs is inline: no fonts, images or scripts from other sites. */
(function (G) {
  'use strict';
  var A = G.AISite || (typeof require === 'function' ? require('./ai-website-engine.js') : null);
  if (!A || !A._i) return;
  var I = A._i;
  var esc = I.esc, icon = I.icon, IC = I.IC, mix = I.mix, lum = I.lum, contrast = I.contrast, sat = I.sat, hue = I.hue;
  var rng = I.rng, pick = I.pick, shuffle = I.shuffle, hash = I.hash, clone = I.clone, slug = I.slug, cap = I.cap;
  var initials = I.initials, waNumber = I.waNumber, money = I.money, fill = I.fill, TYPES = I.TYPES, fmtDate = I.fmtDate, titleCase = I.titleCase, trimPunct = I.trimPunct, uniq = I.uniq;

  // ---------- colour helpers with guaranteed contrast ----------
  function rgb(h) { return I.hex2rgb(h); }
  function hx(c) { return I.rgb2hex(c); }
  function shade(h, t) { return t > 0 ? mix(h, '#ffffff', t) : mix(h, '#000000', -t); }
  // the colour nearest to c that reaches `need` contrast against every background in bgs
  function fit(c, bgs, need) {
    bgs = [].concat(bgs);
    var worst = function (x) { return Math.min.apply(0, bgs.map(function (b) { return contrast(x, b); })); };
    if (worst(c) >= need) return c;
    var avgL = bgs.reduce(function (s, b) { return s + lum(b); }, 0) / bgs.length;
    var dir = avgL > 0.4 ? '#000000' : '#ffffff', x = c;
    for (var i = 1; i <= 20; i++) { x = mix(c, dir, i * 0.05); if (worst(x) >= need) return x; }
    var other = dir === '#000000' ? '#ffffff' : '#000000';
    return worst(dir) >= worst(other) ? (avgL > 0.4 ? '#0b0c0e' : '#ffffff') : other;
  }
  function onOf(bg) { var w = contrast('#ffffff', bg), k = contrast('#111318', bg); return w >= 4.5 || w >= k ? '#ffffff' : '#111318'; }
  // a fill colour close to c that carries readable white or dark text (>= 4.5:1)
  function btnFill(c) {
    if (contrast('#ffffff', c) >= 4.5 || contrast('#111318', c) >= 4.5) return c;
    var x = c; for (var i = 1; i < 16; i++) { x = mix(c, '#000000', i * 0.05); if (contrast('#ffffff', x) >= 4.5) return x; }
    return mix(c, '#000000', 0.6);
  }

  // ---------- fonts (system stacks only, so nothing is downloaded) ----------
  var FS = {
    grotesk: '"Inter","Helvetica Neue","Arial Nova",Helvetica,Arial,system-ui,sans-serif',
    system: 'system-ui,-apple-system,"Segoe UI",Roboto,"Inter","Helvetica Neue",Arial,sans-serif',
    humanist: '"Avenir Next",Avenir,"Segoe UI","Inter",Ubuntu,"Helvetica Neue",sans-serif',
    geometric: '"Futura PT",Futura,"Century Gothic","Avenir Next","Inter",sans-serif',
    serif: '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua","Caladea",Georgia,serif',
    didone: 'Didot,"Bodoni 72","Bodoni MT","Iowan Old Style","Palatino Linotype",Georgia,serif',
    editorial: 'Charter,"Bitstream Charter","Sitka Text",Cambria,"Caladea",Georgia,serif',
    slab: 'Rockwell,"Roboto Slab","Zilla Slab","Courier New",Georgia,serif',
    mono: 'ui-monospace,"SF Mono","JetBrains Mono",Menlo,Consolas,"DejaVu Sans Mono",monospace',
    rounded: 'ui-rounded,"SF Pro Rounded","Nunito","Arial Rounded MT Bold","Varela Round",system-ui,sans-serif',
    condensed: '"Avenir Next Condensed","Helvetica Neue Condensed","Arial Narrow","Roboto Condensed","Inter",Impact,sans-serif',
    hand: '"Segoe Print","Bradley Hand","Chalkboard SE","Comic Neue","Comic Sans MS",cursive',
    ar: '"Noto Naskh Arabic","Segoe UI",Tahoma,"Geeza Pro",sans-serif',
    ur: '"Noto Nastaliq Urdu","Jameel Noori Nastaleeq","Noto Naskh Arabic","Segoe UI",Tahoma,sans-serif',
    hi: '"Noto Sans Devanagari","Nirmala UI",Mangal,system-ui,sans-serif'
  };

  // ---------- styles: complete token sets ----------
  // fh/fb fonts, hw heading weight, h1 max size (rem), ls tracking, tt case, r card radius, rb button radius,
  // sp section spacing, sh shadow, bd border, card surface, fx background effect, pal palette mood,
  // deco heading decoration, btn button kind, img picture shape, anim entrance, eb eyebrow kind,
  // ---------- styles: complete token sets ----------
  var STY = {}, STY_ORDER = [];
  function S(id, label, o) { o.id = id; o.label = label; STY[id] = o; STY_ORDER.push(id); }
  S('dawn', 'Clean store', { fh: 'grotesk', fb: 'system', hw: 650, h1: 4.2, ls: '-0.03em', tt: 'none', r: 14, rb: 10, sp: 104, sh: 'soft', bd: 'hair', card: 'plain', fx: 'none', pal: 'natural', deco: 'none', btn: 'solid', img: 'round', anim: 'up', eb: 'plain', heros: ['split', 'full', 'collage', 'center'] });
  S('prestige', 'Luxury', { fh: 'didone', fb: 'humanist', hw: 400, h1: 4.6, ls: '0', tt: 'none', r: 0, rb: 0, sp: 128, sh: 'none', bd: 'hair', card: 'line', fx: 'none', pal: 'lux', deco: 'rule', btn: 'outline', img: 'square', anim: 'fade', eb: 'spaced', heros: ['full', 'split', 'center'] });
  S('editorial', 'Editorial', { fh: 'editorial', fb: 'editorial', hw: 600, h1: 5, ls: '-0.02em', tt: 'none', r: 0, rb: 0, sp: 112, sh: 'none', bd: 'rule', card: 'line', fx: 'none', pal: 'paper', deco: 'italic', btn: 'underline', img: 'square', anim: 'fade', eb: 'numbered', heros: ['left', 'collage', 'split'] });
  S('neo', 'Neo-minimal', { fh: 'grotesk', fb: 'system', hw: 700, h1: 5.6, ls: '-0.045em', tt: 'none', r: 26, rb: 999, sp: 136, sh: 'none', bd: 'none', card: 'soft', fx: 'none', pal: 'neutral', deco: 'none', btn: 'pill', img: 'round', anim: 'up', eb: 'plain', heros: ['center', 'mesh', 'phone'] });
  S('glass', 'Glass', { fh: 'grotesk', fb: 'system', hw: 700, h1: 4.6, ls: '-0.035em', tt: 'none', r: 22, rb: 14, sp: 104, sh: 'float', bd: 'glass', card: 'glass', fx: 'mesh', pal: 'vivid', deco: 'gradient', btn: 'solid', img: 'round', anim: 'zoom', eb: 'chip', heros: ['mesh', 'center', 'bento'] });
  S('brutal', 'Brutalist', { fh: 'grotesk', fb: 'mono', hw: 900, h1: 5.4, ls: '-0.04em', tt: 'uppercase', r: 0, rb: 0, sp: 88, sh: 'hard', bd: 'thick', card: 'plain', fx: 'grid', pal: 'loud', deco: 'mark', btn: 'offset', img: 'square', anim: 'slide', eb: 'box', heros: ['left', 'split', 'bento'] });
  S('bento', 'Bento grid', { fh: 'grotesk', fb: 'system', hw: 700, h1: 4.4, ls: '-0.035em', tt: 'none', r: 26, rb: 12, sp: 96, sh: 'none', bd: 'hair', card: 'tint', fx: 'none', pal: 'neutral', deco: 'none', btn: 'solid', img: 'round', anim: 'up', eb: 'chip', heros: ['bento', 'split', 'center'] });
  S('retro', 'Retro 80s', { fh: 'condensed', fb: 'system', hw: 900, h1: 5.2, ls: '0.01em', tt: 'uppercase', r: 8, rb: 6, sp: 96, sh: 'glow', bd: 'neon', card: 'dark', fx: 'sun', pal: 'synth', deco: 'gradient', btn: 'glow', img: 'round', anim: 'zoom', eb: 'mono', heros: ['center', 'full', 'split'], mode: 'dark' });
  S('kids', 'Playful', { fh: 'rounded', fb: 'rounded', hw: 800, h1: 4.4, ls: '-0.01em', tt: 'none', r: 28, rb: 999, sp: 92, sh: 'pop', bd: 'none', card: 'pastel', fx: 'dots', pal: 'candy', deco: 'squiggle', btn: 'pop', img: 'blob', anim: 'zoom', eb: 'chip', heros: ['split', 'collage', 'center'] });
  S('corporate', 'Corporate', { fh: 'humanist', fb: 'system', hw: 700, h1: 3.8, ls: '-0.02em', tt: 'none', r: 10, rb: 8, sp: 96, sh: 'soft', bd: 'hair', card: 'plain', fx: 'none', pal: 'trust', deco: 'bar', btn: 'solid', img: 'round', anim: 'up', eb: 'plain', heros: ['split', 'full', 'center'] });
  S('neon', 'Dark tech', { fh: 'grotesk', fb: 'system', hw: 700, h1: 4.8, ls: '-0.04em', tt: 'none', r: 16, rb: 10, sp: 104, sh: 'glow', bd: 'hair', card: 'dark', fx: 'grid', pal: 'neon', deco: 'gradient', btn: 'glow', img: 'round', anim: 'up', eb: 'mono', heros: ['mesh', 'center', 'phone', 'bento'], mode: 'dark' });
  S('organic', 'Organic', { fh: 'serif', fb: 'humanist', hw: 600, h1: 4.6, ls: '-0.02em', tt: 'none', r: 28, rb: 999, sp: 112, sh: 'soft', bd: 'none', card: 'soft', fx: 'paper', pal: 'earth', deco: 'italic', btn: 'pill', img: 'arch', anim: 'up', eb: 'plain', heros: ['split', 'collage', 'full'] });
  S('swiss', 'Swiss grid', { fh: 'grotesk', fb: 'grotesk', hw: 800, h1: 5.2, ls: '-0.04em', tt: 'none', r: 0, rb: 0, sp: 96, sh: 'none', bd: 'rule', card: 'line', fx: 'none', pal: 'swiss', deco: 'number', btn: 'solid', img: 'square', anim: 'slide', eb: 'numbered', heros: ['left', 'split', 'bento'] });
  S('mesh', 'Gradient mesh', { fh: 'grotesk', fb: 'system', hw: 750, h1: 4.8, ls: '-0.04em', tt: 'none', r: 18, rb: 999, sp: 108, sh: 'float', bd: 'hair', card: 'plain', fx: 'mesh', pal: 'vivid', deco: 'gradient', btn: 'arrow', img: 'round', anim: 'up', eb: 'chip', heros: ['mesh', 'phone', 'split', 'center'] });
  S('newspaper', 'Newspaper', { fh: 'editorial', fb: 'editorial', hw: 800, h1: 4.6, ls: '-0.02em', tt: 'none', r: 0, rb: 0, sp: 72, sh: 'none', bd: 'rule', card: 'line', fx: 'paper', pal: 'ink', deco: 'rule', btn: 'solid', img: 'square', anim: 'fade', eb: 'mono', heros: ['left', 'collage'] });
  S('zen', 'Japanese minimal', { fh: 'serif', fb: 'humanist', hw: 400, h1: 4, ls: '0.01em', tt: 'none', r: 2, rb: 2, sp: 148, sh: 'none', bd: 'hair', card: 'line', fx: 'none', pal: 'zen', deco: 'dot', btn: 'outline', img: 'square', anim: 'fade', eb: 'spaced', heros: ['left', 'center', 'split'] });
  S('deco', 'Art deco', { fh: 'geometric', fb: 'humanist', hw: 500, h1: 4.4, ls: '0.12em', tt: 'uppercase', r: 0, rb: 0, sp: 112, sh: 'none', bd: 'double', card: 'line', fx: 'fan', pal: 'deco', deco: 'ornament', btn: 'outline', img: 'arch', anim: 'fade', eb: 'spaced', heros: ['center', 'full', 'split'], mode: 'dark' });
  S('sketch', 'Hand-drawn', { fh: 'hand', fb: 'humanist', hw: 700, h1: 4.4, ls: '0', tt: 'none', r: 14, rb: 12, sp: 96, sh: 'offset', bd: 'sketch', card: 'paper', fx: 'paper', pal: 'paper', deco: 'marker', btn: 'sketch', img: 'frame', anim: 'zoom', eb: 'plain', heros: ['split', 'collage', 'center'] });
  S('mono', 'Monochrome', { fh: 'grotesk', fb: 'system', hw: 800, h1: 5, ls: '-0.04em', tt: 'none', r: 4, rb: 4, sp: 112, sh: 'none', bd: 'hair', card: 'line', fx: 'none', pal: 'mono', deco: 'none', btn: 'solid', img: 'square', anim: 'fade', eb: 'mono', heros: ['left', 'full', 'center'] });
  S('pastel', 'Pastel', { fh: 'humanist', fb: 'system', hw: 700, h1: 4.4, ls: '-0.02em', tt: 'none', r: 24, rb: 999, sp: 100, sh: 'soft', bd: 'none', card: 'pastel', fx: 'blobs', pal: 'pastel', deco: 'none', btn: 'pill', img: 'blob', anim: 'up', eb: 'chip', heros: ['split', 'center', 'collage'] });
  S('boldtype', 'Bold type', { fh: 'condensed', fb: 'system', hw: 900, h1: 7, ls: '-0.03em', tt: 'uppercase', r: 0, rb: 0, sp: 96, sh: 'none', bd: 'none', card: 'block', fx: 'none', pal: 'loud', deco: 'mark', btn: 'solid', img: 'square', anim: 'slide', eb: 'box', heros: ['left', 'full', 'bento'] });
  S('splitscreen', 'Split screen', { fh: 'grotesk', fb: 'system', hw: 700, h1: 4.6, ls: '-0.035em', tt: 'none', r: 10, rb: 8, sp: 104, sh: 'soft', bd: 'hair', card: 'plain', fx: 'none', pal: 'natural', deco: 'none', btn: 'solid', img: 'square', anim: 'slide', eb: 'plain', heros: ['halves'] });
  S('cards', 'Card-heavy', { fh: 'grotesk', fb: 'system', hw: 700, h1: 4.2, ls: '-0.03em', tt: 'none', r: 20, rb: 12, sp: 88, sh: 'soft', bd: 'none', card: 'plain', fx: 'canvas', pal: 'natural', deco: 'none', btn: 'solid', img: 'round', anim: 'up', eb: 'chip', heros: ['bento', 'split', 'center'] });
  S('photo', 'Photo-led', { fh: 'humanist', fb: 'system', hw: 600, h1: 5, ls: '-0.03em', tt: 'none', r: 6, rb: 4, sp: 104, sh: 'none', bd: 'none', card: 'plain', fx: 'none', pal: 'natural', deco: 'none', btn: 'solid', img: 'square', anim: 'fade', eb: 'spaced', heros: ['full', 'collage'] });
  S('warm', 'Warm', { fh: 'serif', fb: 'humanist', hw: 600, h1: 4.6, ls: '-0.02em', tt: 'none', r: 18, rb: 999, sp: 104, sh: 'soft', bd: 'none', card: 'soft', fx: 'paper', pal: 'warm', deco: 'italic', btn: 'pill', img: 'arch', anim: 'up', eb: 'plain', heros: ['split', 'collage', 'full'] });
  S('elegant', 'Elegant', { fh: 'didone', fb: 'humanist', hw: 400, h1: 4.4, ls: '0', tt: 'none', r: 2, rb: 0, sp: 120, sh: 'none', bd: 'hair', card: 'line', fx: 'none', pal: 'lux', deco: 'rule', btn: 'outline', img: 'arch', anim: 'fade', eb: 'spaced', heros: ['center', 'split', 'full'] });
  S('modern', 'Modern', { fh: 'grotesk', fb: 'system', hw: 750, h1: 4.6, ls: '-0.035em', tt: 'none', r: 18, rb: 12, sp: 100, sh: 'soft', bd: 'hair', card: 'plain', fx: 'glow', pal: 'vivid', deco: 'none', btn: 'solid', img: 'round', anim: 'up', eb: 'chip', heros: ['split', 'center', 'mesh'] });
  S('bold', 'Bold', { fh: 'condensed', fb: 'system', hw: 900, h1: 5.6, ls: '-0.02em', tt: 'uppercase', r: 0, rb: 0, sp: 92, sh: 'hard', bd: 'thick', card: 'plain', fx: 'none', pal: 'loud', deco: 'mark', btn: 'offset', img: 'square', anim: 'slide', eb: 'box', heros: ['full', 'left', 'split'] });
  S('minimal', 'Minimal', { fh: 'grotesk', fb: 'system', hw: 650, h1: 4.8, ls: '-0.04em', tt: 'none', r: 12, rb: 999, sp: 128, sh: 'none', bd: 'hair', card: 'line', fx: 'none', pal: 'neutral', deco: 'none', btn: 'pill', img: 'round', anim: 'fade', eb: 'plain', heros: ['left', 'center'] });
  S('playful', 'Fun', { fh: 'rounded', fb: 'rounded', hw: 800, h1: 4.4, ls: '-0.01em', tt: 'none', r: 26, rb: 999, sp: 92, sh: 'pop', bd: 'none', card: 'pastel', fx: 'dots', pal: 'candy', deco: 'squiggle', btn: 'pop', img: 'blob', anim: 'zoom', eb: 'chip', heros: ['split', 'collage', 'center'] });

  // which styles suit each family of site, best first (the engine's own style choice is honoured first)
  var FAMILY_STY = {
    food: ['warm', 'dawn', 'organic', 'photo', 'editorial', 'prestige', 'sketch', 'pastel'],
    beauty: ['prestige', 'pastel', 'organic', 'zen', 'elegant', 'photo', 'dawn'],
    fitness: ['boldtype', 'neon', 'brutal', 'bold', 'splitscreen', 'photo', 'cards'],
    health: ['corporate', 'dawn', 'neo', 'pastel', 'cards', 'organic'],
    property: ['photo', 'prestige', 'dawn', 'splitscreen', 'corporate', 'swiss'],
    professional: ['corporate', 'swiss', 'editorial', 'prestige', 'neo', 'splitscreen'],
    tech: ['mesh', 'neon', 'glass', 'neo', 'bento', 'cards', 'swiss', 'retro'],
    creative: ['editorial', 'swiss', 'brutal', 'mono', 'bento', 'boldtype', 'zen', 'photo'],
    personal: ['neo', 'editorial', 'mono', 'zen', 'sketch', 'bento', 'swiss'],
    events: ['deco', 'prestige', 'elegant', 'retro', 'photo', 'pastel', 'boldtype'],
    education: ['kids', 'corporate', 'cards', 'pastel', 'dawn', 'sketch'],
    shop: ['dawn', 'photo', 'bento', 'cards', 'mono', 'prestige', 'pastel', 'brutal'],
    hospitality: ['photo', 'prestige', 'organic', 'zen', 'dawn', 'splitscreen'],
    trades: ['bold', 'corporate', 'splitscreen', 'cards', 'boldtype', 'dawn'],
    auto: ['neon', 'boldtype', 'photo', 'mono', 'bold', 'splitscreen'],
    entertainment: ['retro', 'neon', 'boldtype', 'glass', 'brutal', 'photo'],
    community: ['organic', 'kids', 'warm', 'cards', 'dawn', 'pastel'],
    pets: ['kids', 'pastel', 'organic', 'dawn', 'cards'],
    def: ['dawn', 'corporate', 'mesh', 'cards', 'splitscreen', 'neo', 'photo', 'organic']
  };
  function famStyles(t) { return FAMILY_STY[t.f] || FAMILY_STY.def; }

  // Small display fonts that can be embedded in the downloaded file (the tool supplies them as data: URLs).
  var EMB = { bebas: ['Bebas Neue', 'bebas-neue-latin-400-normal.woff2', 400], anton: ['Anton', 'anton-latin-400-normal.woff2', 400], righteous: ['Righteous', 'righteous-latin-400-normal.woff2', 400],
    playfair: ['Playfair Display', 'playfair-display-latin-700-normal.woff2', 700], kalam: ['Kalam', 'kalam-latin-400-normal.woff2', 400], dancing: ['Dancing Script', 'dancing-script-latin-400-normal.woff2', 400] };
  var FONT_DATA = {};
  // type pairings: [heading stack or embedded font, body stack, heading weight override]
  var FP = {
    g1: ['grotesk', 'system'], g2: ['grotesk', 'grotesk'], h1: ['humanist', 'humanist'], ge: ['geometric', 'humanist'], gg: ['geometric', 'system'],
    s1: ['serif', 'humanist'], s2: ['serif', 'grotesk'], d1: ['didone', 'humanist'], d2: ['didone', 'editorial'], e1: ['editorial', 'editorial'], e2: ['editorial', 'grotesk'],
    sl: ['slab', 'system'], m1: ['mono', 'system'], m2: ['mono', 'mono'], gm: ['grotesk', 'mono'], r1: ['rounded', 'rounded'], r2: ['rounded', 'system'], c1: ['condensed', 'system'], c2: ['condensed', 'grotesk'],
    hd: ['hand', 'humanist'], pf: ['@playfair', 'grotesk', 700], ps: ['@playfair', 'serif', 700], bb: ['@bebas', 'grotesk', 400], an: ['@anton', 'system', 400], rt: ['@righteous', 'rounded', 400], kl: ['@kalam', 'humanist', 400], dc: ['@dancing', 'serif', 400]
  };
  var STY_FP = {
    dawn: 'g1 h1 s2 ge pf', prestige: 'd1 d2 ps pf s1', editorial: 'e1 e2 d2 ps', neo: 'g1 g2 gg ge', glass: 'g1 gg ge g2', brutal: 'gm g2 m1 an c2', bento: 'g1 gg g2 ge', retro: 'c1 rt bb an', kids: 'r1 r2 rt kl', corporate: 'h1 g1 gg s2',
    neon: 'g1 gm gg m1', organic: 's1 kl ps h1', swiss: 'g2 g1 gm', mesh: 'g1 gg ge', newspaper: 'e1 d2 ps e2', zen: 's1 d1 h1', deco: 'ge d1 ps gg', sketch: 'hd kl r2', mono: 'g1 gm m1 g2', pastel: 'h1 r2 ge s2',
    boldtype: 'c1 bb an c2', splitscreen: 'g1 s2 pf ge', cards: 'g1 gg h1 r2', photo: 'h1 s2 pf d1', warm: 's1 ps kl s2', elegant: 'd1 ps dc d2', modern: 'g1 gg ge g2', bold: 'c1 bb an c2', minimal: 'g1 g2 h1', playful: 'r1 rt kl r2'
  };
  // What each style allows: page background treatments, photo treatments, corner scale, light/dark
  var BGS = ['plain', 'tint', 'dots', 'grid', 'glow', 'rules', 'noise'];
  var PHS = ['plain', 'round', 'arch', 'blob', 'frame', 'tilt', 'duotone', 'circle'];
  var STY_X = {
    dawn: ['plain tint glow', 'plain round', '0.6 1 1.4', 'l'], prestige: ['plain rules', 'plain arch frame', '0', 'ld'], editorial: ['plain rules', 'plain duotone frame', '0', 'l'], neo: ['plain glow tint', 'round circle plain', '0.8 1 1.2', 'ld'],
    glass: ['glow', 'round circle', '0.8 1 1.3', 'ld'], brutal: ['grid plain dots', 'plain frame tilt', '0', 'l'], bento: ['plain tint', 'round plain', '0.7 1 1.3', 'ld'], retro: ['glow grid', 'round duotone', '0.6 1', 'd'],
    kids: ['dots tint', 'blob round circle tilt', '0.8 1 1.3', 'l'], corporate: ['plain tint', 'round plain', '0.5 1 1.3', 'l'], neon: ['grid glow', 'round duotone', '0.7 1 1.3', 'd'], organic: ['noise tint', 'arch blob round', '0.8 1 1.2', 'l'],
    swiss: ['plain rules grid', 'plain duotone', '0', 'l'], mesh: ['glow', 'round circle', '0.7 1 1.3', 'ld'], newspaper: ['noise rules', 'plain duotone frame', '0', 'l'], zen: ['plain noise', 'plain arch', '0', 'l'],
    deco: ['rules glow', 'arch frame', '0', 'd'], sketch: ['noise dots', 'frame tilt', '0.8 1.2', 'l'], mono: ['plain grid', 'plain duotone round', '0 0.5 1', 'ld'], pastel: ['tint dots', 'blob round circle', '0.8 1 1.3', 'l'],
    boldtype: ['plain grid', 'plain duotone', '0', 'ld'], splitscreen: ['plain tint', 'plain round', '0.5 1 1.4', 'ld'], cards: ['tint dots', 'round', '0.7 1 1.3', 'ld'], photo: ['plain', 'plain round', '0 0.5 1', 'ld'],
    warm: ['noise tint', 'arch round frame', '0.7 1 1.2', 'l'], elegant: ['plain rules', 'arch plain frame', '0', 'ld'], modern: ['glow tint plain', 'round circle', '0.6 1 1.3', 'ld'], bold: ['plain grid', 'plain tilt', '0', 'ld'],
    minimal: ['plain', 'round plain', '0.5 1 1.3', 'ld'], playful: ['dots tint', 'blob round tilt', '0.8 1 1.3', 'l']
  };
  Object.keys(STY).forEach(function (id) {
    var s = STY[id], x = STY_X[id] || STY_X.dawn;
    s.fp = (STY_FP[id] || 'g1').split(' '); s.bgs = x[0].split(' '); s.phs = x[1].split(' '); s.rads = x[2].split(' ').map(Number); s.modes = x[3] === 'd' ? ['dark'] : x[3] === 'ld' ? ['light', 'light', 'dark'] : ['light'];
    if (s.mode === 'dark') s.modes = ['dark'];
  });

  // ---------- OKLCH colour generation (harmonious palettes from a seed) ----------
  function okToHex(L, C, H) {
    for (var tries = 0; tries < 30; tries++) {
      var h = H * Math.PI / 180, a = C * Math.cos(h), b = C * Math.sin(h);
      var l_ = L + 0.3963377774 * a + 0.2158037573 * b, m_ = L - 0.1055613458 * a - 0.0638541728 * b, s_ = L - 0.0894841775 * a - 1.2914855480 * b;
      var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
      var rgbl = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
      if (rgbl.every(function (v) { return v >= -0.001 && v <= 1.001; })) return hx(rgbl.map(function (v) { v = Math.max(0, Math.min(1, v)); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }));
      C *= 0.88;
    }
    return hx([L * 255, L * 255, L * 255]);
  }
  function hexToOk(hex) {
    var c = rgb(hex).map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    var l = Math.cbrt(0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2]), m = Math.cbrt(0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2]), s = Math.cbrt(0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2]);
    var L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, b = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    return [L, Math.sqrt(a * a + b * b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360];
  }
  var SCHEMES = ['analogous', 'complementary', 'triadic', 'split', 'mono', 'neutral'];
  // primary + accent from a hue and a harmony scheme
  function harmony(h0, scheme, r, mood) {
    var Lp = 0.5 + r() * 0.12, Cp = 0.13 + r() * 0.07;
    if (mood === 'lux' || mood === 'zen' || mood === 'earth' || mood === 'paper') { Cp *= 0.6; Lp -= 0.04; }
    if (mood === 'pastel' || mood === 'candy') { Cp = 0.12 + r() * 0.04; Lp = 0.62; }
    if (mood === 'neon' || mood === 'synth') { Cp = 0.2; Lp = 0.7; }
    var off = { analogous: 30 + r() * 20, complementary: 180, triadic: 120, split: 150, mono: 0, neutral: 25 }[scheme];
    var p = okToHex(Lp, scheme === 'neutral' ? 0.03 : Cp, h0);
    var a = scheme === 'mono' ? okToHex(Math.min(0.85, Lp + 0.22), Cp * 0.6, h0) : okToHex(0.68 + r() * 0.1, Math.max(0.11, Cp * 0.95), (h0 + off * (r() < 0.5 ? 1 : -1) + 360) % 360);
    if (scheme === 'neutral') a = okToHex(0.64, 0.17, (h0 + off) % 360);
    return [p, a];
  }

  // ---------- the design: everything visual is derived from one number (the design seed) ----------
  var VAR_KINDS = ['nav', 'feat', 'prod', 'gal', 'test', 'price', 'cta', 'foot', 'cont', 'about', 'team', 'faq', 'stats', 'ann', 'blog'];
  var HEROS = ['split', 'center', 'full', 'left', 'bento', 'mesh', 'phone', 'collage', 'halves'];
  var NVAR = 6;
  var USER_STYLE = { elegant: ['prestige', 'elegant', 'deco', 'zen'], minimal: ['neo', 'minimal', 'zen', 'swiss', 'mono'], bold: ['boldtype', 'bold', 'brutal'], playful: ['kids', 'playful', 'pastel'],
    corporate: ['corporate', 'swiss', 'dawn'], warm: ['warm', 'organic', 'sketch'], modern: ['mesh', 'glass', 'modern', 'bento', 'neo'] };
  var UNIVERSAL = ['dawn', 'neo', 'cards', 'splitscreen', 'photo', 'mesh', 'corporate', 'editorial', 'minimal', 'modern', 'mono', 'swiss', 'bento'];
  var APP_TYPES = /^(?:saas|app|product|game|course|aistartup|fintech|crypto|extension|opensource|cyber|itcompany|status|docs|changelog|dashboard)$/;
  function typeOf(spec) { return TYPES[spec.type] || TYPES.business; }
  function designSeed(spec) { return spec.design && spec.design.seed != null ? spec.design.seed >>> 0 : ((spec.seed ^ 0x2f6b5) >>> 0) % 9000000 + 1000; }
  // reference hints -> variants: nav layout, card columns, font feel
  var REF_NAV = { center: 1, split: 0, right: 2, pill: 3 }, REF_COLS = { 4: 0, 3: 1, 2: 3 };
  var REF_FP = { serif: ['s1', 's2', 'ps', 'd1'], condensed: ['c1', 'c2', 'bb', 'an'], rounded: ['r1', 'r2'], mono: ['m1', 'gm'], sans: ['g1', 'gg', 'h1', 'ge'] };
  function derive(spec) {
    var t = typeOf(spec), ds = designSeed(spec), o = (spec.design && spec.design.o) || {}, r = rng(ds * 2654435761 >>> 0);
    var D = { seed: ds, o: o }, RF = spec.refD || null; // RF: design hints from a reference website
    // style
    var sid = o.style;
    if (!sid && spec.styleUser) sid = STY[spec.styleUser] ? spec.styleUser : USER_STYLE[spec.styleUser] ? pick(r, USER_STYLE[spec.styleUser]) : null;
    if (!sid && RF && RF.style) sid = STY[RF.style] ? RF.style : USER_STYLE[RF.style] ? pick(r, USER_STYLE[RF.style]) : null;
    if (!sid) { var fam = famStyles(t); sid = r() < 0.72 ? pick(r, fam) : pick(r, UNIVERSAL.concat(fam)); }
    if (!STY[sid]) sid = 'dawn';
    var S0 = STY[sid]; D.style = sid; D.S = S0;
    var heros = S0.heros.slice(); if (APP_TYPES.test(t.id) || t.f === 'tech') heros.push('phone', 'mesh');
    if (t.f === 'shop' || t.f === 'food') heros.push('split', 'collage');
    D.hero = o.hero || (spec.heroUser && HEROS.indexOf(spec.hero) >= 0 ? spec.hero : RF && HEROS.indexOf(RF.hero) >= 0 ? RF.hero : pick(r, heros));
    if (D.hero === 'halves' && sid !== 'splitscreen' && r() < 0.5) D.hero = 'split';
    D.v = {}; VAR_KINDS.forEach(function (k) { D.v[k] = o.v && typeof o.v[k] === 'number' ? o.v[k] % NVAR : Math.floor(r() * NVAR); });
    if (RF && !(o.v && o.v.nav != null) && RF.nav in REF_NAV) D.v.nav = REF_NAV[RF.nav];
    if (RF && !(o.v && o.v.prod != null) && RF.cols in REF_COLS) D.v.prod = REF_COLS[RF.cols];
    // palette
    D.scheme = o.scheme || pick(r, SCHEMES);
    var baseHex = spec.colors && spec.colors.primary ? spec.colors.primary : '#2563eb';
    if (!(spec.colors && spec.colors.user) && t.p && t.p.length) baseHex = pick(r, t.p)[0];
    var h0 = hexToOk(baseHex)[2];
    if (RF && RF.primary && !(spec.colors && spec.colors.user)) h0 = hexToOk(RF.primary)[2];
    else if (!(spec.colors && spec.colors.user)) h0 = (r() < 0.3 ? r() * 360 : h0 + (r() - 0.5) * 50 + 360) % 360;
    D.hue = o.hue != null ? o.hue : Math.round(h0);
    D.mode = spec.modeUser ? (spec.mode === 'dark' ? 'dark' : 'light') : (o.mode || (RF && RF.dark != null ? (RF.dark ? 'dark' : 'light') : pick(r, S0.modes)));
    // type
    var fp = o.fp || pick(r, S0.fp);
    if (!o.fp && RF && RF.font && REF_FP[RF.font]) fp = pick(r, REF_FP[RF.font]);
    if (spec.font && spec.fontUser) fp = { serif: 's2', mono: 'm2', rounded: 'r1', sans: 'g1', condensed: 'c1', hand: 'hd', fancy: pick(r, ['pf', 'dc', 'ps']), display: pick(r, ['bb', 'an', 'pf']) }[spec.font] || fp;
    D.fp = FP[fp] ? fp : 'g1';
    // tokens
    var rm = pick(r, S0.rads); D.r = Math.round(S0.r * rm); D.rb = S0.rb >= 999 ? 999 : Math.round(S0.rb * rm);
    if (spec.radius === 'pill') D.rb = 999; else if (spec.radius === 'square') { D.rb = 0; D.r = Math.min(D.r, 4); } else if (spec.radius === 'round') { D.rb = Math.max(D.rb, 14); D.r = Math.max(D.r, 16); }
    D.density = o.density || pick(r, [0.86, 1, 1, 1.12]);
    D.bg = o.bg || pick(r, S0.bgs); D.ph = o.ph || pick(r, S0.phs); D.orn = o.orn != null ? o.orn : r() < 0.5;
    D.swaps = spec.orderUser || RF ? 0 : Math.floor(r() * 3); // a reference's section order is kept as it is
    D.or = r;
    D.tone = (spec.design && spec.design.tone) || ''; D.ps = (spec.design && spec.design.ps) || 0;
    D.photos = !(spec.design && spec.design.photos === false);
    D.scale = spec.scale || 1; D.logo = (spec.design && spec.design.logo) || 1;
    return D;
  }
  function signatureOf(D) { return [D.style, D.hero, VAR_KINDS.map(function (k) { return D.v[k]; }).join(''), D.scheme, Math.round(D.hue / 30) % 12, D.mode, D.fp, D.bg, D.ph].join('|'); }
  function signature(spec) { return signatureOf(derive(spec)); }
  // the number of different designs the generator can make (shown in the tool)
  function designCount() {
    var n = 0;
    STY_ORDER.forEach(function (id) { var s = STY[id]; n += s.heros.length * s.fp.length * s.bgs.length * s.phs.length * s.rads.length * (s.modes.indexOf('dark') >= 0 && s.modes.indexOf('light') >= 0 ? 2 : 1); });
    return { styleMixes: n, perStyleMixAtLeast: SCHEMES.length * 12 * Math.pow(NVAR, 6), total: n * SCHEMES.length * 12 * Math.pow(NVAR, 6) };
  }
  // A new design: a new seed whose signature is not among the recent ones and whose style differs from the last few.
  function newDesign(spec0, recent, salt) {
    recent = recent || []; var recentStyles = recent.slice(-3).map(function (s) { return s.split('|')[0]; });
    var base = (hash(String(salt == null ? Date.now() : salt)) ^ designSeed(spec0)) >>> 0, best = null;
    for (var i = 0; i < 60; i++) {
      var spec = clone(spec0); spec.design = Object.assign({}, spec0.design || {}, { seed: ((base + i * 7919) >>> 0) % 9000000 + 1000, o: {} });
      if (spec0.design && spec0.design.o && spec0.design.o.style && spec0.styleUser) spec.design.o.style = spec0.design.o.style;
      var D = derive(spec), sig = signatureOf(D);
      if (recent.indexOf(sig) < 0 && (recentStyles.indexOf(D.style) < 0 || i > 40)) return spec;
      best = spec;
    }
    return best;
  }

  // ---------- palettes: generated in OKLCH, every text colour checked against every surface it can sit on ----------
  // background "moods" per style: [light bg L, chroma, hue shift or fixed hue]; dark styles use their own
  var MOOD = {
    natural: { bg: [0.995, 0.003], sf: [0.968, 0.012] }, lux: { bg: [0.968, 0.014, 80], sf: [0.94, 0.02, 80] }, paper: { bg: [0.962, 0.02, 85], sf: [0.93, 0.026, 85] },
    neutral: { bg: [0.988, 0.002], sf: [0.962, 0.004] }, vivid: { bg: [0.995, 0.004], sf: [0.97, 0.016] }, loud: { bg: [0.995, 0], sf: [0.9, 0.08, 'a'] },
    synth: { dark: 1, bg: [0.17, 0.06, 300], sf: [0.21, 0.07, 300] }, candy: { bg: [0.975, 0.025, 'a'], sf: [0.95, 0.04] }, trust: { bg: [0.995, 0.002], sf: [0.968, 0.01] },
    neon: { dark: 1, bg: [0.15, 0.01], sf: [0.19, 0.015] }, earth: { bg: [0.958, 0.02, 75], sf: [0.925, 0.028, 75] }, swiss: { bg: [1, 0], sf: [0.955, 0] }, ink: { bg: [0.958, 0.018, 85], sf: [0.925, 0.02, 85] },
    zen: { bg: [0.972, 0.01, 85], sf: [0.945, 0.012, 85] }, deco: { dark: 1, bg: [0.2, 0.03, 175], sf: [0.24, 0.035, 175] }, mono: { bg: [1, 0], sf: [0.955, 0] }, pastel: { bg: [0.982, 0.018], sf: [0.952, 0.035, 'a'] },
    warm: { bg: [0.975, 0.016, 70], sf: [0.945, 0.03, 60] }
  };
  function palette(spec, D) {
    var S0 = D.S, mood = S0.pal, M = MOOD[mood] || MOOD.natural, user = spec.colors && spec.colors.user, r = rng(D.seed ^ 0xabc);
    var pa = harmony(D.hue, D.scheme, r, mood), p = pa[0], a = pa[1];
    var RFc = !user && spec.refD && spec.refD.primary ? spec.refD : null; // a reference site's brand colours are used as they are
    if (RFc) { user = true; p = RFc.primary; a = RFc.accent || a; }
    else if (user) { p = spec.colors.primary || p; a = spec.colors.accent || a; }
    if (mood === 'mono' && !user) { p = '#111111'; a = okToHex(0.6, 0.02, D.hue); }
    if (mood === 'swiss' && !user && D.scheme !== 'mono') p = okToHex(0.55, 0.21, [27, 250, 145, 60][Math.floor(r() * 4)]);
    if (mood === 'deco' && !user) { p = '#c9a24b'; a = '#e7d29b'; }
    var ah = hexToOk(a)[2];
    function tone(v, dk) { var h = v[2] === 'a' ? ah : v[2] != null ? v[2] : D.hue; return okToHex(v[0], v[1], h); }
    var light = { bg: tone(M.dark ? [0.99, 0.004] : M.bg), sf: tone(M.dark ? [0.962, 0.012] : M.sf), tx: okToHex(0.2, 0.02, D.hue) };
    light.card = M.dark ? '#ffffff' : (lum(light.bg) > 0.9 && (mood === 'natural' || mood === 'neutral' || mood === 'vivid' || mood === 'trust' || mood === 'mono' || mood === 'swiss') ? '#ffffff' : okToHex(Math.min(1, hexToOk(light.bg)[0] + 0.02), 0.008, D.hue));
    var dkH = M.dark ? null : D.hue;
    var dark = M.dark ? { bg: tone(M.bg), sf: tone(M.sf), tx: okToHex(0.97, 0.01, D.hue) } : { bg: okToHex(0.17, 0.018, dkH), sf: okToHex(0.205, 0.022, dkH), tx: okToHex(0.96, 0.008, dkH) };
    dark.card = okToHex(hexToOk(dark.sf)[0] + 0.025, 0.02, M.dark && M.bg[2] != null ? M.bg[2] : D.hue);
    if (spec.colors && spec.colors.bgLight) light.bg = spec.colors.bgLight;
    if (spec.colors && spec.colors.bgDark) dark.bg = spec.colors.bgDark;
    function finish(x, isDark) {
      x.soft = mix(p, x.card, isDark ? 0.8 : 0.88); x.soft2 = mix(a, x.card, isDark ? 0.8 : 0.84); x.tint = mix(p, x.bg, isDark ? 0.86 : 0.9);
      var bgs = [x.bg, x.sf, x.card, x.soft, x.soft2, x.tint];
      x.tx = fit(x.tx, bgs, 7);
      x.mu = fit(mix(x.tx, x.bg, isDark ? 0.3 : 0.38), bgs, 4.7);
      x.ln = mix(x.tx, x.bg, isDark ? 0.84 : 0.88); x.ln2 = mix(x.tx, x.bg, isDark ? 0.7 : 0.76);
      x.pt = fit(isDark ? shade(p, 0.15) : p, bgs, 4.6); x.at = fit(a, bgs, 4.6);
      x.pb = btnFill(isDark && lum(p) < 0.05 ? shade(p, 0.3) : p); x.pc = onOf(x.pb);
      x.ab = btnFill(a); x.ac = onOf(x.ab);
      var mp = mix(x.pc, x.pb, 0.22); x.mup = contrast(mp, x.pb) >= 4.6 ? mp : x.pc;
      x.lnp = mix(x.pc, x.pb, 0.7);
      x.p = p; x.a = a;
      x.st = fit('#e0a100', [x.card, x.bg, x.sf], 3.2);
      x.dk = isDark ? okToHex(0.12, 0.02, D.hue) : okToHex(0.2, 0.035, D.hue);
      x.dtx = '#ffffff'; x.dmu = fit('#c9ccd3', x.dk, 4.7); x.dln = mix('#ffffff', x.dk, 0.82);
      x.dpt = fit(shade(p, 0.25), x.dk, 4.6);
      x.ok = fit('#15803d', bgs, 4.6); x.bad = fit('#dc2626', bgs, 4.6);
      // tinted band (alt sections use sf; "tint" bands use a stronger brand tint)
      return x;
    }
    return { light: finish(light, false), dark: finish(dark, true), p: p, a: a };
  }

  // ---------- illustrations: flat, layered scenes drawn in SVG (no photos are downloaded) ----------
  var NAT = { wood: '#b98a5e', woodD: '#8e6240', woodL: '#d9b48a', cream: '#f5ead8', paper: '#fbf8f2', leaf: '#3d7a4e', leaf2: '#6aa86a', leaf3: '#2f6141', soil: '#5a3d2b', terra: '#c8693f', terraD: '#a3502d',
    gold: '#d6a842', goldD: '#a77b22', red: '#d9473a', tomato: '#e4523e', cheese: '#f4c34c', choc: '#56331f', berry: '#b3233c', crust: '#d99a4e', crustD: '#b06f2c', steel: '#c7cdd6', steelD: '#8c95a3', glass: '#dbe9f4', ink: '#1d2027',
    skin: ['#f3cdb0', '#e2ad86', '#c68b63', '#946042', '#6a442e'], hair: ['#2a1c15', '#5b3a22', '#c49556', '#151515', '#8a4429', '#e8e1d6'] };
  var IMGN = 0;
  function Ctx(seed) { this.uid = 'v' + (++IMGN) + (seed % 997); this.n = 0; this.defs = []; }
  Ctx.prototype.lin = function (c1, c2, ang) {
    var id = this.uid + 'g' + (++this.n), a = ((ang == null ? 90 : ang) - 90) * Math.PI / 180;
    var x = Math.cos(a) * 0.5, y = Math.sin(a) * 0.5;
    this.defs.push('<linearGradient id="' + id + '" x1="' + (0.5 - x).toFixed(2) + '" y1="' + (0.5 - y).toFixed(2) + '" x2="' + (0.5 + x).toFixed(2) + '" y2="' + (0.5 + y).toFixed(2) + '"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>');
    return 'url(#' + id + ')';
  };
  Ctx.prototype.rad = function (c1, c2, cx, cy, r) {
    var id = this.uid + 'r' + (++this.n);
    this.defs.push('<radialGradient id="' + id + '" cx="' + (cx == null ? 0.5 : cx) + '" cy="' + (cy == null ? 0.5 : cy) + '" r="' + (r || 0.6) + '"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></radialGradient>');
    return 'url(#' + id + ')';
  };
  Ctx.prototype.blur = function (sd) { var id = this.uid + 'b' + (++this.n); this.defs.push('<filter id="' + id + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="' + sd + '"/></filter>'); return 'url(#' + id + ')'; };
  function at(s, x, y, k, rot) { return '<g transform="translate(' + (+x).toFixed(1) + ' ' + (+y).toFixed(1) + ')' + (k && k !== 1 ? ' scale(' + (+k).toFixed(3) + ')' : '') + (rot ? ' rotate(' + rot + ')' : '') + '">' + s + '</g>'; }
  function E(cx, cy, rx, ry, f, ex) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (ex || '') + '/>'; }
  function C(cx, cy, r, f, ex) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + f + '"' + (ex || '') + '/>'; }
  function R(x, y, w, h, rx, f, ex) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + f + '"' + (ex || '') + '/>'; }
  function Pth(d, f, ex) { return '<path d="' + d + '" fill="' + f + '"' + (ex || '') + '/>'; }
  function Ln(d, s, w, ex) { return '<path d="' + d + '" fill="none" stroke="' + s + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (ex || '') + '/>'; }
  function shadow(cx, cy, rx, op) { return E(cx, cy, rx, rx * 0.16, '#000', ' opacity="' + (op || 0.16) + '"') + E(cx, cy, rx * 0.66, rx * 0.1, '#000', ' opacity="' + ((op || 0.16) * 0.8).toFixed(2) + '"'); }
  function leafy(c, x, y, k, col, n, spread) {
    var s = '';
    for (var i = 0; i < (n || 7); i++) {
      var ang = -90 + (i - ((n || 7) - 1) / 2) * (spread || 24), len = 26 + (i % 3) * 6;
      s += '<g transform="translate(' + x + ' ' + y + ') rotate(' + ang + ') scale(' + k + ')">' + Pth('M0 0 C 8 -6, ' + len * 0.8 + ' -8, ' + len + ' 0 C ' + len * 0.8 + ' 8, 8 6, 0 0Z', i % 2 ? (col || NAT.leaf) : NAT.leaf2) + Ln('M2 0 L' + (len - 4) + ' 0', 'rgba(255,255,255,.25)', 0.8) + '</g>';
    }
    return s;
  }

  // objects, each drawn in a 100 x 100 box standing on y = 92
  var OBJ = {
    plate: function (c, o, food) {
      var s = shadow(50, 84, 44, 0.14) + E(50, 66, 47, 22, c.lin('#ffffff', '#e8e4dd', 180)) + E(50, 64, 36, 15.5, '#f7f5f1', ' stroke="#e6e1d9" stroke-width="1"');
      food = food || 'steak';
      if (food === 'salad') { s += leafy(c, 50, 64, 0.62, NAT.leaf, 9, 38) + C(40, 60, 4.2, NAT.tomato) + C(58, 58, 4, NAT.tomato) + C(52, 66, 3.6, NAT.tomato) + C(39.2, 58.8, 1.2, '#fff', ' opacity=".6"') + R(45, 55, 5, 5, 1, NAT.cream) + R(60, 64, 5, 5, 1, NAT.cream); }
      else if (food === 'pasta') { for (var i = 0; i < 9; i++) s += Ln('M' + (32 + i * 4) + ' ' + (62 + (i % 3)) + ' q 6 -8 12 0 t 10 -2', '#efc25b', 2.2); s += E(52, 58, 8, 4, NAT.tomato) + leafy(c, 54, 56, 0.25, NAT.leaf, 3, 40) + C(46, 63, 2, NAT.cream); }
      else if (food === 'curry') { s += E(50, 63, 30, 12, '#d9822b') + E(50, 61, 26, 9, c.lin('#e8973a', '#c2651f', 180)) + Pth('M30 62 q 10 -14 22 -12 q 10 2 16 12 z', '#fbf6ea') + C(58, 60, 2, NAT.leaf2) + C(44, 58, 1.6, NAT.leaf2) + C(64, 63, 1.8, NAT.leaf) + C(38, 63, 2.2, '#9b3d16'); }
      else if (food === 'dessert') { s += Pth('M34 66 L66 60 L66 50 L40 46 Z', '#f8ead6') + Pth('M34 66 L34 56 L40 46 L40 56 Z', '#e7cfa9') + Ln('M35 61 L66 55', NAT.choc, 3) + Pth('M40 46 L66 50 L66 47 L42 43 Z', NAT.choc) + C(56, 44, 3.2, NAT.berry) + C(55, 43, 0.9, '#fff', ' opacity=".6"') + leafy(c, 60, 44, 0.16, NAT.leaf, 2, 60); }
      else { s += E(46, 62, 20, 10, c.lin('#8a4a2b', '#5a2c18', 170)) + Ln('M32 60 L56 56 M34 65 L60 60 M38 69 L62 64', '#3a1b0e', 1.4, ' opacity=".55"') + C(64, 64, 5, '#f0c870') + C(70, 59, 4.4, '#e9b955') + C(62, 57, 4, '#f3d283') + leafy(c, 56, 54, 0.3, NAT.leaf, 4, 30); }
      return s;
    },
    bowl: function (c, o) { return shadow(50, 88, 34) + Pth('M16 54 Q 18 88 50 88 Q 82 88 84 54 Z', c.lin(o.p, shade(o.p, -0.35), 180)) + E(50, 54, 34, 9, '#efe4cf') + leafy(c, 50, 52, 0.42, NAT.leaf, 7, 40) + C(38, 52, 4, NAT.tomato) + C(60, 51, 3.6, '#f2c94c') + C(48, 50, 3, NAT.berry) + R(55, 47, 5, 4, 1, NAT.cream); },
    pizza: function (c) { var s = shadow(50, 86, 44) + E(50, 64, 46, 24, NAT.woodL) + E(50, 62, 42, 21, c.lin(NAT.crust, NAT.crustD, 180)) + E(50, 61, 37, 18, '#c8412f') + E(50, 60, 34, 16, c.rad('#f7d46b', '#efb94a')); [[38, 56], [56, 54], [62, 64], [44, 67], [50, 60]].forEach(function (q) { s += E(q[0], q[1], 4.4, 2.6, '#b5352a') + E(q[0] - 1, q[1] - 0.6, 1.3, 0.7, '#fff', ' opacity=".35"'); }); s += leafy(c, 46, 60, 0.2, NAT.leaf, 3, 60) + leafy(c, 58, 66, 0.2, NAT.leaf, 3, 60); return s; },
    burger: function (c) { return shadow(50, 90, 34) + Pth('M18 74 h64 q0 14 -32 14 q -32 0 -32 -14z', c.lin(NAT.crust, NAT.crustD, 180)) + R(16, 64, 68, 10, 5, c.lin('#6b3a22', '#4a2414', 180)) + Pth('M14 64 l8 -4 l8 4 l8 -4 l8 4 l8 -4 l8 4 l8 -4 l8 4 l8 -4 v4 h-72z', NAT.leaf2) + Pth('M20 60 h60 l-6 6 l-6 -4 l-6 6 l-6 -5 l-6 6 l-6 -5 l-6 6 l-6 -5 l-6 5z', NAT.cheese) + Pth('M18 58 Q 18 30 50 30 Q 82 30 82 58 Z', c.lin('#e9a755', '#c4782f', 180)) + [[38, 40], [50, 36], [62, 41], [44, 47], [58, 48]].map(function (q) { return E(q[0], q[1], 1.6, 0.9, '#fbefd9'); }).join(''); },
    cup: function (c, o) { return shadow(50, 90, 34) + E(50, 86, 32, 7, c.lin('#ffffff', '#e5e1da', 180)) + E(50, 84.5, 22, 4.2, '#ebe7e0') + Pth('M71 56 q 14 0 14 10 q 0 10 -14 10', 'none', ' stroke="' + shade(o.p, 0.15) + '" stroke-width="5"') + Pth('M28 50 L72 50 L66 82 Q 50 88 34 82 Z', c.lin(shade(o.p, 0.1), shade(o.p, -0.25), 90)) + E(50, 50, 22, 5.5, '#6b3e22') + E(50, 50, 18, 4.2, '#c89566') + Pth('M50 53 c -6 -3 -7 -6 -3 -7 c 2 0 3 1 3 2 c 0 -1 1 -2 3 -2 c 4 1 3 4 -3 7z', '#f7ead7') + Ln('M42 40 q -4 -6 0 -12 t 0 -12', '#ffffff', 2, ' opacity=".7"') + Ln('M54 38 q -4 -6 0 -12 t 0 -10', '#ffffff', 2, ' opacity=".5"'); },
    croissant: function (c) { var s = shadow(50, 84, 40), cols = [NAT.crust, '#e0a557', NAT.crust, '#e0a557', NAT.crust]; [[22, 66, 12, 8, -30], [34, 58, 14, 11, -14], [50, 55, 15, 13, 0], [66, 58, 14, 11, 14], [78, 66, 12, 8, 30]].forEach(function (q, i) { s += '<ellipse cx="' + q[0] + '" cy="' + q[1] + '" rx="' + q[2] + '" ry="' + q[3] + '" transform="rotate(' + q[4] + ' ' + q[0] + ' ' + q[1] + ')" fill="' + c.lin(cols[i], NAT.crustD, 180) + '" stroke="' + NAT.crustD + '" stroke-width=".8"/>'; }); return s + Ln('M40 52 q 10 -6 20 0', '#f6d79a', 1.6, ' opacity=".8"'); },
    loaf: function (c) { return shadow(50, 86, 42) + Pth('M10 78 Q 8 44 50 40 Q 92 44 90 78 Z', c.lin('#dca05a', '#a86a2c', 180)) + Ln('M28 54 l10 -6 M44 50 l10 -6 M60 50 l10 -6', '#f3d7a4', 3) + Pth('M10 78 h80 q -2 6 -40 6 q -38 0 -40 -6z', '#93592a') + [[30, 46], [52, 44], [70, 48], [40, 60], [62, 58]].map(function (q) { return C(q[0], q[1], 0.9, '#fff', ' opacity=".55"'); }).join(''); },
    cake: function (c, o) { var top = shade(o.a, 0.5); return shadow(50, 90, 40) + E(50, 88, 40, 6, '#e8e4de') + R(16, 60, 68, 26, 6, c.lin('#fbf1e4', '#efdcc3', 180)) + R(16, 70, 68, 4, 0, shade(o.p, 0.3)) + R(24, 38, 52, 24, 6, c.lin('#fff7ee', '#f1e0c9', 180)) + R(24, 48, 52, 3.5, 0, shade(o.p, 0.3)) + Pth('M22 40 h56 v6 q -4 6 -7 0 q -4 8 -8 0 q -5 7 -9 0 q -4 8 -8 0 q -4 7 -8 0 q -4 6 -8 0 q -3 6 -8 0z', top) + Pth('M14 62 h72 v4 q -5 6 -9 0 q -5 8 -10 0 q -5 6 -9 0 q -5 8 -10 0 q -5 6 -9 0 q -5 8 -10 0 q -5 6 -9 0 q -3 5 -6 0z', top) + C(38, 36, 4, NAT.berry) + C(50, 34, 4.4, NAT.berry) + C(62, 36, 4, NAT.berry) + C(49, 32.6, 1.2, '#fff', ' opacity=".6"') + leafy(c, 56, 32, 0.16, NAT.leaf, 2, 50); },
    cupcake: function (c, o) { return shadow(50, 90, 26) + Pth('M30 60 L70 60 L64 88 L36 88 Z', c.lin(shade(o.p, 0.2), shade(o.p, -0.2), 90)) + Ln('M38 62 L40 86 M46 62 L47 86 M54 62 L53 86 M62 62 L60 86', '#fff', 1.2, ' opacity=".35"') + Pth('M26 62 Q 24 48 36 46 Q 36 32 50 30 Q 64 32 64 46 Q 76 48 74 62 Z', c.lin('#fff3f6', shade(o.a, 0.45), 180)) + C(50, 26, 4.5, NAT.berry) + Ln('M50 22 q 2 -6 6 -6', NAT.leaf, 1.5); },
    bottle: function (c, o) { return shadow(50, 92, 24) + R(34, 34, 32, 58, 9, c.lin(shade(o.p, 0.12), shade(o.p, -0.3), 90)) + R(42, 22, 16, 14, 3, shade(o.p, -0.2)) + R(40, 10, 20, 14, 4, c.lin('#2d2f36', '#111216', 90)) + R(38, 52, 24, 26, 2, NAT.paper) + R(42, 58, 16, 2.4, 1, shade(o.p, -0.2)) + R(42, 64, 11, 1.6, 0.8, '#9aa0a8') + R(42, 69, 13, 1.6, 0.8, '#9aa0a8') + R(37, 38, 4, 46, 2, '#fff', ' opacity=".22"'); },
    jar: function (c, o) { return shadow(50, 92, 32) + R(22, 44, 56, 48, 12, c.lin(shade(o.a, 0.35), shade(o.a, -0.15), 90)) + R(24, 34, 52, 13, 4, c.lin(NAT.woodL, NAT.wood, 180)) + R(30, 58, 40, 20, 3, NAT.paper) + R(36, 64, 28, 2.4, 1, shade(o.p, -0.2)) + R(40, 70, 20, 1.6, 0.8, '#9aa0a8') + R(26, 48, 5, 38, 2.5, '#fff', ' opacity=".25"'); },
    perfume: function (c, o) { return shadow(50, 92, 30) + Pth('M24 50 L76 50 L80 88 Q 50 94 20 88 Z', c.lin(shade(o.a, 0.6), shade(o.p, -0.05), 135), ' opacity=".95"') + Pth('M30 56 L48 56 L46 84 L28 84 Z', '#fff', ' opacity=".28"') + R(42, 38, 16, 13, 2, NAT.gold) + R(38, 22, 24, 17, 4, c.lin('#2c2c30', '#0e0e10', 90)) + R(40, 66, 20, 8, 1, '#fff', ' opacity=".7"'); },
    box: function (c, o) { return shadow(50, 92, 40) + R(16, 46, 68, 46, 4, c.lin(shade(o.p, 0.1), shade(o.p, -0.25), 90)) + R(12, 36, 76, 14, 4, c.lin(shade(o.p, 0.25), shade(o.p, -0.05), 90)) + R(45, 36, 10, 56, 0, o.a) + Pth('M50 36 C 36 18, 22 30, 46 36 Z', shade(o.a, -0.1)) + Pth('M50 36 C 64 18, 78 30, 54 36 Z', o.a) + R(16, 50, 68, 4, 0, '#000', ' opacity=".08"'); },
    sneaker: function (c, o) { return shadow(52, 90, 44) + Pth('M8 78 Q 8 70 16 68 L 40 62 Q 50 50 60 44 Q 66 42 70 48 L 74 58 Q 92 62 94 74 L 94 80 Q 50 84 10 82 Z', c.lin(shade(o.p, 0.15), shade(o.p, -0.2), 90)) + Pth('M8 80 Q 50 86 94 80 L 94 86 Q 50 92 8 86 Z', '#f4f4f2') + Pth('M30 70 Q 52 60 80 66 L 82 72 Q 54 68 32 76 Z', o.a) + Ln('M46 56 l8 4 M50 52 l8 4 M54 48 l8 4', '#ffffff', 2) + Pth('M60 44 Q 66 42 70 48 L 72 56 Q 64 54 58 50 Z', '#fff', ' opacity=".25"'); },
    tee: function (c, o) { return shadow(50, 92, 36) + Pth('M30 18 L42 14 Q 50 22 58 14 L 70 18 L 90 32 L 80 46 L 72 40 L 72 88 L 28 88 L 28 40 L 20 46 L 10 32 Z', c.lin(shade(o.p, 0.12), shade(o.p, -0.18), 90)) + Pth('M42 14 Q 50 24 58 14 Q 50 20 42 14Z', shade(o.p, -0.35)) + Ln('M36 50 q 4 18 -2 34 M64 52 q -4 16 2 32', '#000', 1, ' opacity=".1"') + C(50, 50, 9, o.a, ' opacity=".9"'); },
    mug: function (c, o) { return shadow(48, 90, 30) + Pth('M70 48 q 16 0 16 14 q 0 14 -16 14', 'none', ' stroke="' + shade(o.a, -0.1) + '" stroke-width="6"') + R(24, 36, 48, 54, 8, c.lin(shade(o.a, 0.1), shade(o.a, -0.25), 90)) + E(48, 37, 24, 5, shade(o.a, -0.3)) + E(48, 37.5, 20, 3.6, '#5e3620') + R(28, 42, 5, 40, 2.5, '#fff', ' opacity=".22"') + C(48, 62, 8, '#fff', ' opacity=".85"') + Pth('M48 66 c -5 -3 -6 -6 -2.5 -7 c 1.5 0 2.5 1 2.5 2 c 0 -1 1 -2 2.5 -2 c 3.5 1 2.5 4 -2.5 7z', o.p); },
    plant: function (c) { return shadow(50, 92, 26) + leafy(c, 50, 58, 1.05, NAT.leaf, 9, 22) + leafy(c, 50, 58, 0.8, NAT.leaf3, 5, 30) + Pth('M30 58 L70 58 L64 92 L36 92 Z', c.lin(NAT.terra, NAT.terraD, 90)) + R(28, 56, 44, 7, 2, '#d77b52'); },
    chair: function (c, o) { return shadow(50, 92, 40) + Ln('M26 70 L18 92 M74 70 L82 92 M40 74 L36 92 M60 74 L64 92', NAT.woodD, 3) + Pth('M18 50 Q 16 30 32 26 L 68 26 Q 84 30 82 50 L 80 66 Q 50 72 20 66 Z', c.lin(shade(o.p, 0.15), shade(o.p, -0.2), 90)) + Pth('M14 60 Q 50 54 86 60 L 86 70 Q 50 78 14 70 Z', c.lin(shade(o.p, 0.05), shade(o.p, -0.3), 90)) + Ln('M30 34 Q 50 30 70 34', '#fff', 1.4, ' opacity=".25"'); },
    sofa: function (c, o) { return shadow(50, 92, 46) + R(8, 46, 84, 36, 10, c.lin(shade(o.p, 0.1), shade(o.p, -0.25), 90)) + R(14, 34, 34, 26, 8, shade(o.p, 0.12)) + R(52, 34, 34, 26, 8, shade(o.p, 0.06)) + R(4, 50, 14, 30, 7, shade(o.p, -0.12)) + R(82, 50, 14, 30, 7, shade(o.p, -0.18)) + R(60, 40, 16, 14, 4, o.a) + Ln('M16 82 L14 90 M84 82 L86 90', NAT.woodD, 3); },
    lamp: function (c, o) { return E(30, 92, 14, 3, '#000', ' opacity=".15"') + E(30, 90, 12, 3, NAT.ink) + Ln('M30 90 L30 40 Q 30 16 58 16', NAT.ink, 2.4) + Pth('M46 18 Q 58 2 72 18 L 76 30 L 42 30 Z', c.lin(o.a, shade(o.a, -0.3), 180)) + E(59, 30, 17, 3.4, shade(o.a, 0.4)) + Pth('M44 31 L 74 31 L 92 70 L 26 70 Z', c.lin('rgba(255,236,190,.55)', 'rgba(255,236,190,0)', 180)); },
    headphones: function (c, o) { return shadow(50, 90, 32) + Ln('M22 60 Q 20 18 50 18 Q 80 18 78 60', shade(o.p, -0.3), 6) + R(14, 52, 18, 30, 8, c.lin(shade(o.p, 0.15), shade(o.p, -0.25), 90)) + R(68, 52, 18, 30, 8, c.lin(shade(o.p, 0.15), shade(o.p, -0.25), 90)) + R(28, 56, 6, 22, 3, NAT.ink) + R(66, 56, 6, 22, 3, NAT.ink) + R(17, 56, 4, 18, 2, '#fff', ' opacity=".25"'); },
    watch: function (c, o) { return shadow(50, 92, 24) + R(38, 6, 24, 88, 8, c.lin(shade(o.p, -0.1), shade(o.p, -0.4), 90)) + C(50, 50, 22, c.lin(NAT.steel, NAT.steelD, 135)) + C(50, 50, 18, '#11131a') + C(50, 50, 16, c.rad('#262a35', '#0d0f14')) + Ln('M50 50 L50 38 M50 50 L58 54', '#ffffff', 1.8) + C(50, 50, 1.6, o.a) + R(71, 46, 4, 8, 1.5, NAT.steelD); },
    bag: function (c, o) { return shadow(50, 92, 36) + Ln('M34 40 Q 34 14 50 14 Q 66 14 66 40', shade(o.p, -0.35), 4) + Pth('M18 40 L82 40 L88 90 L12 90 Z', c.lin(shade(o.p, 0.12), shade(o.p, -0.25), 90)) + R(18, 40, 64, 8, 0, '#000', ' opacity=".1"') + R(44, 52, 12, 8, 2, NAT.gold) + Ln('M22 44 L 18 86', '#fff', 1.4, ' opacity=".25"'); },
    phone: function (c, o) { return shadow(50, 94, 26) + R(28, 6, 44, 86, 8, '#121419') + R(31, 10, 38, 78, 5, c.lin(shade(o.p, 0.85), shade(o.p, 0.65), 180)) + R(34, 16, 20, 3, 1.5, shade(o.p, -0.1)) + R(34, 24, 32, 18, 3, c.lin(o.p, shade(o.a, 0), 135)) + R(34, 46, 32, 6, 2, '#fff') + R(34, 55, 32, 6, 2, '#fff') + R(34, 64, 32, 6, 2, '#fff') + R(34, 76, 32, 7, 3.5, o.p) + R(44, 7.5, 12, 2.4, 1.2, '#2b2e36'); },
    laptop: function (c, o) { return shadow(50, 92, 46) + R(14, 24, 72, 50, 4, '#1b1d23') + R(17, 27, 66, 44, 2, '#f6f7f9') + R(17, 27, 14, 44, 0, shade(o.p, 0.88)) + R(34, 31, 22, 3, 1.5, '#1b1d23') + R(34, 37, 46, 12, 2, c.lin(o.p, o.a, 90)) + R(34, 52, 14, 15, 2, shade(o.p, 0.85)) + R(50, 52, 14, 15, 2, shade(o.a, 0.8)) + R(66, 52, 14, 15, 2, shade(o.p, 0.9)) + Pth('M6 74 L94 74 L88 82 L12 82 Z', c.lin(NAT.steel, NAT.steelD, 180)) + R(42, 74, 16, 2, 1, NAT.steelD); },
    ring: function (c, o) { return shadow(50, 90, 24) + E(50, 66, 26, 22, 'none', ' stroke="' + NAT.gold + '" stroke-width="6"') + E(50, 66, 26, 22, 'none', ' stroke="#fff3c4" stroke-width="1.4" opacity=".7"') + Pth('M40 40 L50 30 L60 40 L50 52 Z', c.lin('#ffffff', shade(o.a, 0.4), 135)) + Pth('M40 40 L60 40 L50 52 Z', shade(o.a, 0.2), ' opacity=".7"') + Ln('M44 34 L 46 32', '#fff', 1.2); },
    bouquet: function (c, o) { var s = shadow(50, 92, 30) + Ln('M50 92 L44 54 M50 92 L56 54 M50 92 L50 50 M50 92 L38 60 M50 92 L62 60', NAT.leaf3, 2) + leafy(c, 50, 66, 0.55, NAT.leaf, 6, 40); [[38, 44, o.p], [50, 36, o.a], [62, 44, shade(o.p, 0.3)], [44, 52, shade(o.a, 0.3)], [57, 53, o.p]].forEach(function (f) { for (var k = 0; k < 6; k++) s += '<ellipse cx="' + f[0] + '" cy="' + (f[1] - 5) + '" rx="3.6" ry="6" transform="rotate(' + k * 60 + ' ' + f[0] + ' ' + f[1] + ')" fill="' + f[2] + '"/>'; s += C(f[0], f[1], 3, NAT.cheese); }); return s + Pth('M30 62 L70 62 L56 92 L44 92 Z', NAT.cream) + Pth('M30 62 L50 70 L44 92 Z', '#e9dcc4'); },
    car: function (c, o) { return shadow(50, 90, 48, 0.2) + Pth('M4 74 Q 4 62 14 60 L 28 58 Q 38 44 52 42 L 68 42 Q 78 44 86 56 Q 96 60 96 70 L 96 76 L 4 76 Z', c.lin(shade(o.p, 0.15), shade(o.p, -0.3), 180)) + Pth('M32 58 Q 40 48 52 47 L 54 58 Z', '#cfe3f3') + Pth('M58 47 L 68 47 Q 76 49 80 58 L 58 58 Z', '#bcd6ec') + R(4, 66, 92, 3, 1.5, '#fff', ' opacity=".18"') + R(88, 62, 8, 4, 2, '#fde68a') + R(4, 64, 6, 4, 2, '#ef4444') + C(26, 78, 11, '#16181d') + C(26, 78, 6, NAT.steel) + C(76, 78, 11, '#16181d') + C(76, 78, 6, NAT.steel) + C(26, 78, 2, '#16181d') + C(76, 78, 2, '#16181d'); },
    house: function (c, o) { var s = shadow(50, 94, 48, 0.12) + R(14, 46, 72, 46, 0, c.lin('#fbf7f0', '#ece3d3', 180)) + Pth('M8 48 L50 14 L92 48 Z', c.lin(shade(o.p, 0.05), shade(o.p, -0.3), 180)) + R(66, 18, 8, 18, 0, shade(o.p, -0.25)) + R(44, 64, 14, 28, 2, shade(o.a, -0.1)) + C(55, 78, 1.2, NAT.gold); [[22, 56], [66, 56]].forEach(function (w) { s += R(w[0], w[1], 14, 14, 1, '#cfe3f3') + Ln('M' + (w[0] + 7) + ' ' + w[1] + ' v14 M' + w[0] + ' ' + (w[1] + 7) + ' h14', '#fff', 1.4); }); return s + leafy(c, 16, 92, 0.4, NAT.leaf, 6, 26) + leafy(c, 84, 92, 0.4, NAT.leaf, 6, 26); },
    building: function (c, o) { var s = R(24, 8, 52, 86, 2, c.lin(shade(o.p, 0.2), shade(o.p, -0.25), 90)); for (var y = 14; y < 84; y += 9) for (var x = 29; x < 72; x += 10) s += R(x, y, 6, 5, 1, (x * y) % 7 < 2 ? '#fde68a' : '#d6e6f5', ' opacity=".9"'); return shadow(50, 94, 34) + s + R(42, 82, 16, 12, 1, shade(o.p, -0.4)); },
    dumbbell: function (c, o) { return shadow(50, 86, 44) + R(24, 56, 52, 7, 3, c.lin(NAT.steel, NAT.steelD, 180)) + R(10, 40, 10, 40, 3, c.lin('#2b2e36', '#121318', 90)) + R(20, 44, 8, 32, 3, c.lin(o.p, shade(o.p, -0.35), 90)) + R(80, 40, 10, 40, 3, c.lin('#2b2e36', '#121318', 90)) + R(72, 44, 8, 32, 3, c.lin(o.p, shade(o.p, -0.35), 90)); },
    kettlebell: function (c, o) { return shadow(50, 92, 30) + Pth('M34 40 Q 34 18 50 18 Q 66 18 66 40', 'none', ' stroke="#22252c" stroke-width="7"') + C(50, 64, 28, c.rad('#4a4f5b', '#15171c', 0.35, 0.3)) + R(38, 60, 24, 8, 4, o.a) + E(42, 52, 6, 3, '#fff', ' opacity=".18"'); },
    tooth: function (c, o) { return shadow(50, 92, 26) + Pth('M30 26 Q 40 18 50 24 Q 60 18 70 26 Q 80 36 74 54 L 68 84 Q 64 90 60 84 L 55 66 Q 50 60 45 66 L 40 84 Q 36 90 32 84 L 26 54 Q 20 36 30 26 Z', c.lin('#ffffff', '#dfe8f0', 135), ' stroke="#c9d6e2" stroke-width="1"') + Pth('M36 32 Q 40 28 46 30', 'none', ' stroke="#fff" stroke-width="3" stroke-linecap="round"') + Pth('M78 18 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2z', o.a); },
    cross: function (c, o) { return shadow(50, 92, 30) + C(50, 50, 38, c.lin(shade(o.p, 0.1), shade(o.p, -0.25), 135)) + R(42, 26, 16, 48, 3, '#fff') + R(26, 42, 48, 16, 3, '#fff') + C(50, 50, 33, 'none', ' stroke="#fff" stroke-width="1.4" opacity=".35"'); },
    books: function (c, o) { return shadow(50, 92, 40) + R(14, 72, 72, 18, 2, c.lin(shade(o.p, 0.05), shade(o.p, -0.25), 90)) + R(14, 72, 6, 18, 1, '#000', ' opacity=".15"') + R(20, 56, 64, 16, 2, c.lin(shade(o.a, 0.05), shade(o.a, -0.25), 90)) + R(22, 40, 58, 16, 2, c.lin('#f1ece2', '#d8cfbf', 90)) + R(26, 46, 24, 2, 1, shade(o.p, -0.2)) + R(60, 76, 18, 2, 1, '#fff', ' opacity=".6"') + Pth('M60 40 L 66 40 L 66 30 L 63 33 L 60 30 Z', NAT.red); },
    guitar: function (c, o) { return shadow(50, 94, 30) + R(46, 4, 8, 46, 2, NAT.woodD) + R(44, 2, 12, 8, 2, NAT.ink) + Pth('M50 40 Q 30 38 32 56 Q 22 64 28 80 Q 36 96 50 94 Q 64 96 72 80 Q 78 64 68 56 Q 70 38 50 40 Z', c.lin(NAT.woodL, NAT.wood, 135)) + C(50, 62, 7, '#2a1a10') + R(42, 78, 16, 4, 1, NAT.ink) + Ln('M48 8 L48 80 M52 8 L52 80', '#f3efe6', 0.6); },
    mic: function (c, o) { return shadow(50, 94, 24) + Ln('M50 64 L50 92 M38 92 L62 92', NAT.ink, 3) + Pth('M34 40 Q 34 62 50 62 Q 66 62 66 40', 'none', ' stroke="' + NAT.ink + '" stroke-width="3"') + R(38, 10, 24, 44, 12, c.lin('#3a3e49', '#16181e', 90)) + Ln('M40 22 h20 M40 28 h20 M40 34 h20', '#5b6170', 1.2) + R(41, 13, 4, 36, 2, '#fff', ' opacity=".18"') + R(38, 40, 24, 4, 0, o.a); },
    camera: function (c, o) { return shadow(50, 92, 42) + R(10, 34, 80, 50, 8, c.lin('#30343e', '#15171c', 90)) + R(22, 26, 22, 12, 3, '#22252c') + R(10, 46, 80, 6, 0, shade(o.p, -0.1)) + C(52, 60, 19, '#0d0f13') + C(52, 60, 15, c.rad(shade(o.p, 0.2), '#0a0b0e', 0.4, 0.35)) + C(46, 54, 4, '#fff', ' opacity=".35"') + C(80, 40, 3, o.a); },
    controller: function (c, o) { return shadow(50, 90, 44) + Pth('M24 40 L76 40 Q 94 40 96 64 Q 98 84 84 84 Q 74 84 68 72 L 32 72 Q 26 84 16 84 Q 2 84 4 64 Q 6 40 24 40 Z', c.lin(shade(o.p, 0.1), shade(o.p, -0.3), 180)) + R(18, 52, 16, 5, 2, '#fff', ' opacity=".9"') + R(23.5, 46.5, 5, 16, 2, '#fff', ' opacity=".9"') + C(72, 50, 3.6, o.a) + C(80, 56, 3.6, '#fff') + C(64, 56, 3.6, '#fff') + C(72, 62, 3.6, shade(o.a, 0.3)); },
    dog: function (c, o) { var fur = '#c98b52', furD = '#9c6433'; return shadow(50, 92, 32) + E(50, 74, 24, 18, c.lin(fur, furD, 180)) + Pth('M34 82 L 34 92 L 42 92 L 42 80 Z', furD) + Pth('M58 80 L 58 92 L 66 92 L 66 82 Z', furD) + C(50, 42, 18, c.lin('#d89a60', fur, 180)) + Pth('M34 32 Q 26 40 30 54 Q 36 50 38 40 Z', furD) + Pth('M66 32 Q 74 40 70 54 Q 64 50 62 40 Z', furD) + E(50, 50, 9, 7, '#f3dcc2') + C(50, 46, 3, '#1b1410') + C(43, 38, 2, '#1b1410') + C(57, 38, 2, '#1b1410') + Pth('M40 60 Q 50 64 60 60 L 60 64 Q 50 68 40 64Z', o.p) + C(50, 66, 2.4, NAT.gold); },
    suitcase: function (c, o) { return shadow(50, 94, 32) + R(40, 16, 20, 12, 4, 'none', ' stroke="' + NAT.ink + '" stroke-width="3"') + R(22, 26, 56, 62, 8, c.lin(shade(o.p, 0.12), shade(o.p, -0.25), 90)) + Ln('M36 30 v54 M64 30 v54', '#000', 2, ' opacity=".15"') + C(32, 92, 4, NAT.ink) + C(68, 92, 4, NAT.ink) + C(46, 46, 7, o.a) + R(52, 62, 14, 9, 2, NAT.cream, ' transform="rotate(-12 59 66)"'); },
    toolbox: function (c, o) { return shadow(50, 92, 42) + Pth('M38 40 L38 30 L62 30 L62 40', 'none', ' stroke="' + NAT.ink + '" stroke-width="4"') + R(10, 40, 80, 50, 4, c.lin(shade(o.p, 0.1), shade(o.p, -0.25), 90)) + R(10, 52, 80, 4, 0, '#000', ' opacity=".18"') + R(44, 50, 12, 10, 2, NAT.steel) + Ln('M20 34 L 34 20', NAT.steelD, 4) + C(18, 36, 4, 'none', ' stroke="' + NAT.steelD + '" stroke-width="3"') + R(66, 18, 6, 24, 1, NAT.woodD) + R(60, 14, 18, 8, 2, NAT.steelD); },
    bulb: function (c, o) { return C(50, 40, 40, c.rad('rgba(255,224,130,.55)', 'rgba(255,224,130,0)')) + C(50, 40, 22, c.rad('#fff8db', '#ffd65c', 0.4, 0.35)) + R(40, 58, 20, 10, 2, '#dcd8cc') + R(42, 68, 16, 8, 3, '#9aa0a8') + Ln('M44 42 L48 50 L52 42 L56 50', '#d39b1f', 1.6); },
    scissors: function (c, o) { return shadow(50, 92, 30) + C(32, 74, 10, 'none', ' stroke="' + o.p + '" stroke-width="5"') + C(68, 74, 10, 'none', ' stroke="' + o.p + '" stroke-width="5"') + Pth('M38 66 L 70 12 L 74 16 L 46 70 Z', c.lin(NAT.steel, NAT.steelD, 90)) + Pth('M62 66 L 30 12 L 26 16 L 54 70 Z', c.lin('#e7ebf0', NAT.steel, 90)) + C(50, 54, 2.4, NAT.ink); },
    sunglasses: function (c, o) { return shadow(50, 82, 40) + Pth('M8 44 Q 8 70 28 70 Q 44 70 46 50 L 54 50 Q 56 70 72 70 Q 92 70 92 44 Z', c.lin('#2a2d36', '#0d0e12', 180)) + Pth('M14 48 Q 18 64 30 64', 'none', ' stroke="' + shade(o.p, 0.4) + '" stroke-width="2.4" opacity=".6"') + Ln('M8 44 L2 40 M92 44 L98 40', '#2a2d36', 3); },
    vase: function (c, o) { return shadow(50, 94, 26) + leafy(c, 50, 40, 0.7, NAT.leaf, 7, 26) + [[38, 22], [52, 14], [64, 24]].map(function (f, i) { return C(f[0], f[1], 7, i === 1 ? o.a : o.p) + C(f[0], f[1], 2.6, NAT.cheese); }).join('') + Pth('M38 42 Q 26 64 36 90 L 64 90 Q 74 64 62 42 Z', c.lin(shade(o.a, 0.55), shade(o.a, 0.1), 90)) + R(40, 50, 4, 30, 2, '#fff', ' opacity=".3"'); },
    paw: function (c, o) { return C(50, 62, 18, o.p) + C(28, 40, 8, o.p) + C(42, 28, 8, o.p) + C(58, 28, 8, o.p) + C(72, 40, 8, o.p); },
    trophy: function (c, o) { return shadow(50, 94, 26) + Pth('M30 14 L70 14 L68 42 Q 64 60 50 60 Q 36 60 32 42 Z', c.lin('#f5d06b', NAT.goldD, 135)) + Pth('M30 20 Q 14 20 18 34 Q 22 44 32 42', 'none', ' stroke="' + NAT.gold + '" stroke-width="4"') + Pth('M70 20 Q 86 20 82 34 Q 78 44 68 42', 'none', ' stroke="' + NAT.gold + '" stroke-width="4"') + R(44, 60, 12, 14, 0, NAT.goldD) + R(32, 74, 36, 16, 3, NAT.ink) + R(40, 79, 20, 5, 1, NAT.gold); },
    globe: function (c, o) { return shadow(50, 94, 26) + C(50, 44, 30, c.lin(shade(o.p, 0.4), shade(o.p, -0.1), 135)) + Pth('M34 30 Q 44 24 48 34 Q 52 44 44 48 Q 36 50 34 40 Z', NAT.leaf2) + Pth('M56 50 Q 66 44 72 52 Q 72 64 62 66 Q 54 62 56 50 Z', NAT.leaf2) + Ln('M50 74 L50 86 M36 90 L64 90', NAT.ink, 3) + Pth('M18 44 A 32 32 0 0 0 82 44', 'none', ' stroke="' + NAT.goldD + '" stroke-width="2.4"'); },
    tent: function (c, o) { return shadow(50, 92, 46) + Pth('M8 90 L50 20 L92 90 Z', c.lin(shade(o.p, 0.1), shade(o.p, -0.3), 180)) + Pth('M50 20 L 64 90 L 36 90 Z', shade(o.p, -0.4)) + Pth('M50 44 L 58 90 L 42 90 Z', '#1a1c22'); },
    leafs: function (c) { return leafy(c, 50, 90, 1.2, NAT.leaf, 9, 18); }
  };

  // a person from the shoulders up, without facial features (keeps the flat illustration style)
  function person(c, o, skin, hair, top, hs, x, y, k) {
    var s = Pth('M10 100 Q 12 72 36 66 L 64 66 Q 88 72 90 100 Z', c.lin(top, shade(top, -0.25), 180)) + R(42, 52, 16, 18, 6, shade(skin, -0.12)) + Pth('M38 66 Q 50 78 62 66', 'none', ' stroke="' + shade(top, 0.25) + '" stroke-width="3"');
    var head = E(50, 40, 16, 19, skin);
    var H = [
      Pth('M33 40 Q 32 18 50 18 Q 68 18 67 40 Q 64 28 50 28 Q 38 28 33 40Z', hair),
      Pth('M32 44 Q 28 16 50 16 Q 74 16 68 46 L 70 70 Q 60 62 62 40 Q 56 30 46 28 Q 38 34 36 46 L 30 70 Q 28 56 32 44Z', hair),
      Pth('M33 40 Q 32 20 50 20 Q 68 20 67 40 Q 62 26 50 26 Q 38 26 33 40Z', hair) + C(50, 15, 8, hair),
      [[36, 26], [44, 20], [52, 19], [60, 22], [66, 30], [34, 34], [67, 38]].map(function (q) { return C(q[0], q[1], 7, hair); }).join(''),
      Pth('M30 46 Q 28 14 50 14 Q 72 14 70 46 L 72 66 Q 62 70 50 70 Q 38 70 28 66 Z', top === hair ? shade(hair, 0.3) : shade(o.a, -0.15)) + E(50, 42, 14, 16, skin),
      Pth('M34 34 Q 36 22 50 22 Q 64 22 66 34 L 66 30 Q 64 18 50 18 Q 36 18 34 30Z', hair)
    ][hs % 6];
    return at((hs % 6 === 1 ? Pth('M32 46 L 30 74 L 70 74 L 68 46 Z', hair) : '') + s + head + H, x, y, k);
  }

  // ---------- scenes ----------
  function wall(c, o, W, H, horizon, tone) {
    var w1 = tone || mix(o.p, '#fbf8f3', 0.9), w2 = mix(w1, '#ffffff', 0.4);
    return R(0, 0, W, H * horizon, 0, c.lin(w2, w1, 180)) + R(0, H * horizon, W, H * (1 - horizon), 0, c.lin(mix(w1, '#000', 0.06), mix(w1, '#000', 0.12), 180)) + R(0, H * horizon - 1, W, 2, 0, '#000', ' opacity=".05"');
  }
  function sky(c, o, W, H, night) {
    return R(0, 0, W, H, 0, night ? c.lin('#1d2245', '#5a3a6b', 180) : c.lin(mix(o.p, '#dceefb', 0.82), '#fdf3e4', 180)) + C(W * 0.76, H * 0.26, H * 0.1, night ? '#fdf2c9' : '#fff3cf', night ? '' : ' opacity=".95"');
  }
  function hills(c, o, W, H) {
    return Pth('M0 ' + H * 0.62 + ' Q ' + W * 0.2 + ' ' + H * 0.4 + ' ' + W * 0.42 + ' ' + H * 0.58 + ' T ' + W + ' ' + H * 0.5 + ' V ' + H + ' H 0 Z', mix(o.p, '#7aa489', 0.75)) +
      Pth('M0 ' + H * 0.74 + ' Q ' + W * 0.3 + ' ' + H * 0.6 + ' ' + W * 0.6 + ' ' + H * 0.72 + ' T ' + W + ' ' + H * 0.68 + ' V ' + H + ' H 0 Z', mix(o.p, '#4f8a62', 0.7));
  }
  function frameArt(c, o, x, y, w, h) { return R(x - 3, y - 3, w + 6, h + 6, 2, '#2a2520') + R(x, y, w, h, 0, c.lin(mix(o.a, '#fff', 0.5), mix(o.p, '#fff', 0.4), 135)) + C(x + w * 0.66, y + h * 0.36, Math.min(w, h) * 0.16, shade(o.a, 0.1)) + Pth('M' + x + ' ' + (y + h) + ' L ' + (x + w * 0.4) + ' ' + (y + h * 0.5) + ' L ' + (x + w * 0.7) + ' ' + (y + h) + ' Z', shade(o.p, -0.1)); }
  function windowPane(c, o, x, y, w, h) { return R(x - 4, y - 4, w + 8, h + 8, 3, '#ffffff') + R(x, y, w, h, 1, c.lin(mix(o.p, '#cfe7f8', 0.8), '#fff4dc', 180)) + Ln('M' + (x + w / 2) + ' ' + y + ' v' + h + ' M' + x + ' ' + (y + h / 2) + ' h' + w, '#ffffff', 3) + Pth('M' + x + ' ' + (y + h) + ' L ' + (x + w * 0.3) + ' ' + (y + h * 0.7) + ' L ' + (x + w * 0.6) + ' ' + (y + h * 0.85) + ' L ' + (x + w) + ' ' + (y + h * 0.6) + ' V ' + (y + h) + ' Z', mix(o.p, '#8fb79a', 0.7)); }
  function shelf(c, o, x, y, w, objs, k) { var s = R(x, y, w, 5, 2, NAT.wood) + R(x, y + 5, w, 2, 0, '#000', ' opacity=".12"'); objs.forEach(function (n, i) { s += at(OBJ[n](c, o), x + i * (w / objs.length) + 2, y - 100 * k + 6, k); }); return s; }

  var SCN = {
    studio: function (c, o, W, H, r, objs) {
      var s = wall(c, o, W, H, 0.66, mix(o.p, '#f6f1ea', 0.86)) + C(W * 0.78, H * 0.3, H * 0.34, c.rad(mix(o.a, '#fff', 0.55), 'rgba(255,255,255,0)'), ' opacity=".9"');
      s += E(W * 0.5, H * 0.8, W * 0.26, H * 0.06, '#000', ' opacity=".1"') + R(W * 0.26, H * 0.64, W * 0.48, H * 0.16, 6, c.lin(mix(o.p, '#ffffff', 0.7), mix(o.p, '#ffffff', 0.5), 180)) + E(W * 0.5, H * 0.64, W * 0.24, H * 0.045, mix(o.p, '#ffffff', 0.82));
      var main = objs[0], k = H * 0.5 / 100;
      s += at(OBJ[main](c, o), W * 0.5 - 50 * k, H * 0.66 - 92 * k, k);
      if (objs[1]) s += at(OBJ[objs[1]](c, o), W * 0.14, H * 0.86 - 92 * k * 0.55, k * 0.55);
      if (objs[2]) s += at(OBJ[objs[2]](c, o), W * 0.78, H * 0.9 - 92 * k * 0.42, k * 0.42);
      return s;
    },
    table: function (c, o, W, H, r, objs) {
      var s = R(0, 0, W, H, 0, c.lin(mix(o.p, '#f3ece2', 0.86), mix(o.p, '#e4d8c6', 0.8), 160));
      s += R(0, H * 0.48, W, H * 0.52, 0, c.lin(NAT.woodL, NAT.wood, 180)) + Ln('M0 ' + H * 0.62 + ' H' + W + ' M0 ' + H * 0.78 + ' H' + W + ' M0 ' + H * 0.92 + ' H' + W, NAT.woodD, 1, ' opacity=".25"');
      s += Pth('M' + W * 0.05 + ' ' + H * 0.98 + ' L ' + W * 0.24 + ' ' + H * 0.56 + ' L ' + W * 0.46 + ' ' + H * 0.58 + ' L ' + W * 0.34 + ' ' + H, mix(o.p, '#ffffff', 0.55), ' opacity=".9"');
      s += shelf(c, o, W * 0.56, H * 0.3, W * 0.36, ['jar', 'plant', 'bottle'], H * 0.0016);
      var k = H * 0.52 / 100;
      s += at(OBJ[objs[0]](c, o, objs[3]), W * 0.36 - 50 * k, H * 0.95 - 92 * k, k);
      if (objs[1]) s += at(OBJ[objs[1]](c, o), W * 0.7, H * 0.95 - 92 * k * 0.62, k * 0.62);
      if (objs[2]) s += at(OBJ[objs[2]](c, o), W * 0.06, H * 0.78 - 92 * k * 0.45, k * 0.45);
      s += Ln('M' + W * 0.62 + ' ' + H * 0.9 + ' l ' + W * 0.08 + ' -' + H * 0.2, NAT.steelD, 3) + Ln('M' + W * 0.66 + ' ' + H * 0.92 + ' l ' + W * 0.08 + ' -' + H * 0.2, NAT.steel, 3);
      return s;
    },
    storefront: function (c, o, W, H, r, objs) {
      var s = sky(c, o, W, H) + R(W * 0.08, H * 0.16, W * 0.84, H * 0.84, 0, c.lin('#f6efe4', '#e8dccb', 180));
      s += R(W * 0.06, H * 0.12, W * 0.88, H * 0.08, 2, shade(o.p, -0.25));
      for (var i = 0; i < 12; i++) s += Pth('M' + (W * 0.06 + i * W * 0.0733) + ' ' + H * 0.2 + ' h' + W * 0.0733 + ' v' + H * 0.1 + ' q -' + W * 0.0366 + ' ' + H * 0.05 + ' -' + W * 0.0733 + ' 0 z', i % 2 ? '#ffffff' : o.p);
      s += R(W * 0.14, H * 0.42, W * 0.46, H * 0.4, 2, '#3a2c22') + R(W * 0.155, H * 0.44, W * 0.43, H * 0.36, 1, c.lin('#dcebf5', '#f8efe0', 160));
      s += shelf(c, o, W * 0.17, H * 0.62, W * 0.38, objs.slice(0, 3), H * 0.0016) + shelf(c, o, W * 0.17, H * 0.76, W * 0.38, objs.slice(1, 4).concat(objs[0]).slice(0, 3), H * 0.0014);
      s += R(W * 0.66, H * 0.42, W * 0.18, H * 0.58, 2, shade(o.p, -0.2)) + R(W * 0.68, H * 0.45, W * 0.14, H * 0.24, 1, '#dcebf5') + C(W * 0.8, H * 0.74, 3, NAT.gold);
      s += R(0, H * 0.94, W, H * 0.06, 0, '#cfc6b8') + at(OBJ.plant(c, o), W * 0.86, H * 0.98 - 92 * H * 0.0024, H * 0.0024) + at(OBJ.plant(c, o), W * -0.02, H * 0.98 - 92 * H * 0.002, H * 0.002);
      return s;
    },
    room: function (c, o, W, H, r, objs) {
      var s = wall(c, o, W, H, 0.7) + windowPane(c, o, W * 0.08, H * 0.14, W * 0.22, H * 0.36) + frameArt(c, o, W * 0.58, H * 0.16, W * 0.16, H * 0.2);
      s += Pth('M' + W * 0.08 + ' ' + H * 0.55 + ' L ' + W * 0.3 + ' ' + H * 0.55 + ' L ' + W * 0.5 + ' ' + H + ' L ' + W * 0.02 + ' ' + H + ' Z', '#fff3d6', ' opacity=".35"');
      var k = H * 0.0058; s += at(OBJ[objs[0] || 'sofa'](c, o), W * 0.42 - 50 * k + W * 0.1, H * 0.9 - 92 * k, k);
      s += at(OBJ.lamp(c, o), W * 0.78, H * 0.92 - 92 * H * 0.0062, H * 0.0062) + at(OBJ.plant(c, o), W * 0.3, H * 0.94 - 92 * H * 0.0036, H * 0.0036);
      s += E(W * 0.52, H * 0.94, W * 0.3, H * 0.04, mix(o.a, '#fff', 0.5), ' opacity=".7"');
      return s;
    },
    desk: function (c, o, W, H, r, objs) {
      var s = wall(c, o, W, H, 0.64, mix(o.p, '#f2f4f8', 0.88)) + windowPane(c, o, W * 0.66, H * 0.1, W * 0.24, H * 0.34) + shelf(c, o, W * 0.08, H * 0.32, W * 0.3, ['books', 'plant', 'globe'], H * 0.0015);
      s += R(W * 0.04, H * 0.64, W * 0.92, H * 0.05, 3, NAT.woodD) + R(W * 0.06, H * 0.69, W * 0.88, H * 0.31, 0, '#000', ' opacity=".05"');
      var k = H * 0.0052; s += at(OBJ[objs[0] || 'laptop'](c, o), W * 0.42 - 50 * k, H * 0.66 - 82 * k, k);
      s += at(OBJ.mug(c, o), W * 0.72, H * 0.66 - 90 * H * 0.0016, H * 0.0016) + at(OBJ.plant(c, o), W * 0.14, H * 0.66 - 92 * H * 0.0024, H * 0.0024) + at(OBJ.lamp(c, o), W * 0.8, H * 0.66 - 92 * H * 0.003, H * 0.003);
      return s;
    },
    outdoor: function (c, o, W, H, r, objs) {
      var s = sky(c, o, W, H) + Pth('M0 ' + H * 0.56 + ' L ' + W * 0.18 + ' ' + H * 0.26 + ' L ' + W * 0.34 + ' ' + H * 0.5 + ' L ' + W * 0.52 + ' ' + H * 0.18 + ' L ' + W * 0.74 + ' ' + H * 0.52 + ' L ' + W * 0.88 + ' ' + H * 0.3 + ' L ' + W + ' ' + H * 0.5 + ' V ' + H + ' H 0Z', c.lin(mix(o.p, '#8aa0b8', 0.7), mix(o.p, '#c9d6e2', 0.7), 180));
      s += Pth('M' + W * 0.46 + ' ' + H * 0.26 + ' L ' + W * 0.52 + ' ' + H * 0.18 + ' L ' + W * 0.58 + ' ' + H * 0.27 + ' L ' + W * 0.54 + ' ' + H * 0.25 + ' L ' + W * 0.5 + ' ' + H * 0.28 + 'Z', '#ffffff', ' opacity=".9"') + hills(c, o, W, H);
      for (var i = 0; i < 7; i++) { var tx = W * (0.04 + i * 0.15 + r() * 0.04), ty = H * (0.7 + r() * 0.1), th = H * (0.12 + r() * 0.06); s += Pth('M' + tx + ' ' + ty + ' l ' + th * 0.3 + ' -' + th + ' l ' + th * 0.3 + ' ' + th + ' z', NAT.leaf3) + R(tx + th * 0.27, ty, th * 0.06, th * 0.15, 0, NAT.woodD); }
      if (objs[0]) { var k = H * 0.0038; s += at(OBJ[objs[0]](c, o), W * 0.56, H * 0.97 - 92 * k, k); }
      return s;
    },
    city: function (c, o, W, H, r, objs) {
      var night = r() < 0.4, s = sky(c, o, W, H, night);
      for (var layer = 0; layer < 2; layer++) {
        var x = -10, base = H * (layer ? 1 : 0.86), col = layer ? (night ? '#1a1d2e' : mix(o.p, '#3b4252', 0.6)) : (night ? '#2b2f4a' : mix(o.p, '#9aa7b8', 0.6));
        while (x < W) { var bw = W * (0.06 + r() * 0.08), bh = H * (0.2 + r() * (layer ? 0.38 : 0.5)); s += R(x, base - bh, bw, bh, 0, col); if (layer) for (var wy = base - bh + 8; wy < base - 6; wy += 12) for (var wx = x + 5; wx < x + bw - 6; wx += 10) if (r() < 0.55) s += R(wx, wy, 5, 6, 0.6, night ? '#fde68a' : '#dbe7f2', ' opacity="' + (night ? 0.9 : 0.6) + '"'); x += bw + 2; }
      }
      return s;
    },
    gym: function (c, o, W, H, r, objs) {
      var s = wall(c, o, W, H, 0.62, '#2a2d34') + R(0, H * 0.62, W, H * 0.38, 0, c.lin('#3a3d45', '#22242a', 180));
      for (var i = 0; i < 4; i++) s += Pth('M' + (W * (0.1 + i * 0.22)) + ' 0 L ' + (W * (0.2 + i * 0.22)) + ' 0 L ' + (W * (0.34 + i * 0.22)) + ' ' + H + ' L ' + (W * (0.18 + i * 0.22)) + ' ' + H + 'Z', '#ffffff', ' opacity=".045"');
      s += R(W * 0.06, H * 0.3, W * 0.88, H * 0.05, 2, '#151619') + R(W * 0.06, H * 0.12, W * 0.88, H * 0.02, 1, o.p);
      s += R(W * 0.06, H * 0.5, W * 0.4, H * 0.03, 1, '#55595f');
      var k = H * 0.0017; for (var j = 0; j < 4; j++) s += at(OBJ.dumbbell(c, o), W * (0.07 + j * 0.095), H * 0.5 - 70 * k, k);
      s += at(OBJ.kettlebell(c, o), W * 0.56, H * 0.92 - 92 * H * 0.0034, H * 0.0034) + at(OBJ.kettlebell(c, { p: o.p, a: o.p }), W * 0.74, H * 0.92 - 92 * H * 0.0026, H * 0.0026);
      s += R(W * 0.06, H * 0.84, W * 0.42, H * 0.08, 6, o.p, ' opacity=".9"');
      return s;
    },
    salon: function (c, o, W, H, r, objs) {
      var s = wall(c, o, W, H, 0.72, mix(o.a, '#f8efe8', 0.86)) + E(W * 0.5, H * 0.34, W * 0.14, H * 0.24, '#e9d9b8') + E(W * 0.5, H * 0.34, W * 0.125, H * 0.22, c.lin('#eef5fa', '#cfdde8', 135)) + Ln('M' + W * 0.44 + ' ' + H * 0.2 + ' l ' + W * 0.05 + ' -' + H * 0.06, '#fff', 3);
      s += shelf(c, o, W * 0.08, H * 0.4, W * 0.22, ['bottle', 'jar', 'perfume'], H * 0.0012) + shelf(c, o, W * 0.72, H * 0.4, W * 0.2, ['plant', 'bottle'], H * 0.0013);
      var k = H * 0.0052; s += at(OBJ.chair(c, o), W * 0.5 - 50 * k, H * 0.97 - 92 * k, k);
      return s;
    },
    clinic: function (c, o, W, H, r, objs) {
      var s = wall(c, o, W, H, 0.68, mix(o.p, '#f2f7fa', 0.9)) + windowPane(c, o, W * 0.08, H * 0.14, W * 0.24, H * 0.36);
      s += at(OBJ.cross(c, o), W * 0.62, H * 0.12, H * 0.0024) + R(W * 0.44, H * 0.58, W * 0.48, H * 0.06, 3, '#ffffff') + R(W * 0.46, H * 0.64, W * 0.44, H * 0.3, 2, '#eef2f6');
      s += at(OBJ[objs[0] || 'tooth'](c, o), W * 0.48, H * 0.58 - 92 * H * 0.0018, H * 0.0018) + at(OBJ.laptop(c, o), W * 0.66, H * 0.58 - 82 * H * 0.0022, H * 0.0022) + at(OBJ.plant(c, o), W * 0.1, H * 0.96 - 92 * H * 0.0046, H * 0.0046);
      return s;
    },
    stage: function (c, o, W, H, r) {
      var s = R(0, 0, W, H, 0, c.lin('#140d24', '#2a1640', 180));
      for (var i = 0; i < 5; i++) { var x = W * (0.1 + i * 0.2); s += Pth('M' + x + ' 0 L ' + (x - W * 0.12) + ' ' + H * 0.8 + ' L ' + (x + W * 0.12) + ' ' + H * 0.8 + ' Z', i % 2 ? o.a : o.p, ' opacity=".22"'); }
      s += R(0, H * 0.7, W, H * 0.06, 0, '#0b0712') + at(OBJ.mic(c, o), W * 0.46, H * 0.7 - 92 * H * 0.0032, H * 0.0032);
      for (var j = 0; j < 16; j++) { var px = W * (j / 15), py = H * (0.86 + r() * 0.06); s += C(px, py, H * 0.045, '#07040c') + E(px, py + H * 0.12, H * 0.07, H * 0.09, '#07040c'); }
      for (var k2 = 0; k2 < 3; k2++) s += Ln('M' + W * (0.2 + k2 * 0.3) + ' ' + H * 0.9 + ' l ' + W * 0.02 + ' -' + H * 0.16, '#07040c', H * 0.02);
      return s;
    },
    garage: function (c, o, W, H, r) {
      var s = wall(c, o, W, H, 0.66, '#dfe3e8') + R(W * 0.06, H * 0.1, W * 0.4, H * 0.36, 2, '#c4cad3');
      for (var i = 0; i < 6; i++) s += R(W * (0.08 + i * 0.062), H * 0.14, W * 0.012, H * 0.2, 1, i % 2 ? NAT.steelD : '#4b5563');
      s += at(OBJ.toolbox(c, o), W * 0.58, H * 0.1, H * 0.003) + R(0, H * 0.66, W, H * 0.34, 0, c.lin('#9aa3ae', '#7b8490', 180)) + R(W * 0.1, H * 0.92, W * 0.8, H * 0.02, 0, '#fbbf24', ' opacity=".8"');
      var k = H * 0.0068; s += at(OBJ.car(c, o), W * 0.5 - 50 * k, H * 0.95 - 90 * k, k);
      return s;
    },
    classroom: function (c, o, W, H, r) {
      var s = wall(c, o, W, H, 0.7, mix(o.a, '#fbf6ea', 0.85)) + R(W * 0.1, H * 0.1, W * 0.5, H * 0.34, 4, '#2f4a3e') + R(W * 0.1, H * 0.44, W * 0.5, H * 0.03, 1, NAT.wood);
      s += Ln('M' + W * 0.16 + ' ' + H * 0.22 + ' h' + W * 0.12 + ' M' + W * 0.16 + ' ' + H * 0.3 + ' h' + W * 0.2, '#f5f1e6', 3, ' opacity=".85"') + C(W * 0.48, H * 0.26, H * 0.07, 'none', ' stroke="#f5f1e6" stroke-width="3" opacity=".85"') + Pth('M' + W * 0.42 + ' ' + H * 0.36 + ' l ' + W * 0.04 + ' -' + H * 0.08 + ' l ' + W * 0.04 + ' ' + H * 0.08 + 'z', 'none', ' stroke="#f5f1e6" stroke-width="3" opacity=".85"');
      s += at(OBJ.globe(c, o), W * 0.7, H * 0.7 - 92 * H * 0.0034, H * 0.0034) + R(W * 0.06, H * 0.7, W * 0.88, H * 0.04, 2, NAT.woodD) + at(OBJ.books(c, o), W * 0.14, H * 0.7 - 92 * H * 0.0032, H * 0.0032) + at(OBJ.bulb(c, o), W * 0.42, H * 0.7 - 80 * H * 0.0026, H * 0.0026);
      return s;
    },
    people: function (c, o, W, H, r) {
      var s = R(0, 0, W, H, 0, c.lin(mix(o.p, '#ffffff', 0.84), mix(o.a, '#ffffff', 0.78), 135)) + C(W * 0.2, H * 0.2, H * 0.3, '#ffffff', ' opacity=".35"') + C(W * 0.85, H * 0.8, H * 0.35, '#ffffff', ' opacity=".25"');
      var k = H * 0.0062, tops = [o.p, o.a, shade(o.p, 0.35), shade(o.a, -0.25)];
      [[0.1, 0.36, 0.8], [0.62, 0.36, 0.8], [0.34, 0.3, 0.95]].forEach(function (q, i) { s += person(c, o, NAT.skin[(i * 2 + (r() * 5 | 0)) % 5], NAT.hair[(i + (r() * 6 | 0)) % 6], tops[i], (i * 2 + (r() * 6 | 0)) % 6, W * q[0], H * q[1], k * q[2]); });
      return s;
    },
    portrait: function (c, o, W, H, r) {
      var s = R(0, 0, W, H, 0, c.lin(mix(o.a, '#ffffff', 0.7), mix(o.p, '#ffffff', 0.6), 160)) + C(W * 0.5, H * 0.45, H * 0.38, '#ffffff', ' opacity=".35"');
      var k = H / 100; return s + person(c, o, NAT.skin[r() * 5 | 0], NAT.hair[r() * 6 | 0], o.p, r() * 6 | 0, W * 0.5 - 50 * k, 0, k);
    },
    flatlay: function (c, o, W, H, r) {
      var s = R(0, 0, W, H, 0, c.lin(mix(o.p, '#f4f1ec', 0.88), mix(o.p, '#e9e4dc', 0.84), 135));
      s += R(W * 0.1, H * 0.18, W * 0.3, H * 0.5, 4, '#ffffff', ' transform="rotate(-6 ' + W * 0.25 + ' ' + H * 0.4 + ')"') + Ln('M' + W * 0.14 + ' ' + H * 0.3 + ' h' + W * 0.2 + ' M' + W * 0.14 + ' ' + H * 0.38 + ' h' + W * 0.16 + ' M' + W * 0.14 + ' ' + H * 0.46 + ' h' + W * 0.18, '#d6d2ca', 3, ' transform="rotate(-6 ' + W * 0.25 + ' ' + H * 0.4 + ')"');
      s += R(W * 0.44, H * 0.2, W * 0.26, H * 0.16, 3, o.p, ' transform="rotate(8 ' + W * 0.57 + ' ' + H * 0.28 + ')"') + R(W * 0.48, H * 0.5, W * 0.16, H * 0.36, 6, '#1b1d23', ' transform="rotate(-10 ' + W * 0.56 + ' ' + H * 0.68 + ')"') + R(W * 0.495, H * 0.53, W * 0.13, H * 0.3, 4, c.lin(mix(o.p, '#fff', 0.6), mix(o.a, '#fff', 0.5), 180), ' transform="rotate(-10 ' + W * 0.56 + ' ' + H * 0.68 + ')"');
      s += C(W * 0.82, H * 0.3, H * 0.12, '#ffffff') + C(W * 0.82, H * 0.3, H * 0.09, '#6b3e22') + C(W * 0.82, H * 0.3, H * 0.07, '#c89566') + Ln('M' + W * 0.3 + ' ' + H * 0.82 + ' l ' + W * 0.12 + ' -' + H * 0.06, NAT.ink, 4) + leafy(c, W * 0.86, H * 0.8, 0.9, NAT.leaf, 6, 30) + C(W * 0.16, H * 0.82, H * 0.06, o.a);
      return s;
    },
    pet: function (c, o, W, H, r) { var s = wall(c, o, W, H, 0.7, mix(o.a, '#fbf4e8', 0.84)) + windowPane(c, o, W * 0.68, H * 0.12, W * 0.2, H * 0.3) + E(W * 0.5, H * 0.9, W * 0.3, H * 0.05, mix(o.p, '#fff', 0.4)); var k = H * 0.0062; return s + at(OBJ.dog(c, o), W * 0.5 - 50 * k, H * 0.92 - 92 * k, k) + at(OBJ.plant(c, o), W * 0.08, H * 0.94 - 92 * H * 0.004, H * 0.004); },
    build: function (c, o, W, H, r) {
      var s = sky(c, o, W, H) + R(0, H * 0.86, W, H * 0.14, 0, '#c8b89c');
      s += Ln('M' + W * 0.78 + ' ' + H * 0.86 + ' V ' + H * 0.1 + ' M' + W * 0.3 + ' ' + H * 0.12 + ' H ' + W * 0.92 + ' M' + W * 0.78 + ' ' + H * 0.1 + ' L ' + W * 0.86 + ' ' + H * 0.12, '#f2b705', 6) + Ln('M' + W * 0.4 + ' ' + H * 0.12 + ' v ' + H * 0.2, '#4b5563', 2) + R(W * 0.37, H * 0.32, W * 0.06, H * 0.05, 1, o.p);
      var k = H * 0.0062; s += at(OBJ.house(c, o), W * 0.32 - 50 * k, H * 0.88 - 94 * k, k);
      for (var i = 0; i < 4; i++) s += Ln('M' + W * (0.1 + i * 0.03) + ' ' + H * 0.86 + ' v -' + H * 0.4, '#d6a35b', 3);
      return s;
    },
    travel: function (c, o, W, H, r) {
      var s = sky(c, o, W, H) + hills(c, o, W, H) + R(0, H * 0.82, W, H * 0.18, 0, mix(o.p, '#e9d8b4', 0.8));
      s += Ln('M' + W * 0.06 + ' ' + H * 0.5 + ' Q ' + W * 0.4 + ' ' + H * 0.1 + ' ' + W * 0.78 + ' ' + H * 0.18, '#ffffff', 2.4, ' stroke-dasharray="6 7"') + Pth('M' + W * 0.78 + ' ' + H * 0.18 + ' l -16 -4 l 4 4 l -4 6 z', '#ffffff');
      var k = H * 0.0046; return s + at(OBJ.suitcase(c, o), W * 0.42, H * 0.96 - 94 * k, k) + at(OBJ.plant(c, o), W * 0.64, H * 0.96 - 92 * k * 0.6, k * 0.6);
    },
    map: function (c, o, W, H, r) {
      var s = R(0, 0, W, H, 0, mix(o.p, '#eef0ea', 0.9));
      s += Pth('M0 ' + H * 0.7 + ' Q ' + W * 0.3 + ' ' + H * 0.6 + ' ' + W * 0.5 + ' ' + H * 0.8 + ' T ' + W + ' ' + H * 0.74 + ' V ' + H + ' H 0Z', mix(o.p, '#bcdcf0', 0.75));
      for (var i = 0; i < 6; i++) s += R(W * (0.05 + r() * 0.8), H * (0.05 + r() * 0.5), W * (0.08 + r() * 0.1), H * (0.06 + r() * 0.08), 3, mix(o.p, '#d8e8cf', 0.8));
      s += Ln('M0 ' + H * 0.35 + ' C ' + W * 0.3 + ' ' + H * 0.3 + ', ' + W * 0.5 + ' ' + H * 0.5 + ', ' + W + ' ' + H * 0.4, '#ffffff', 10) + Ln('M' + W * 0.35 + ' 0 C ' + W * 0.4 + ' ' + H * 0.4 + ', ' + W * 0.3 + ' ' + H * 0.6 + ', ' + W * 0.42 + ' ' + H, '#ffffff', 8) + Ln('M' + W * 0.62 + ' 0 L ' + W * 0.7 + ' ' + H, '#ffffff', 6);
      s += Ln('M0 ' + H * 0.35 + ' C ' + W * 0.3 + ' ' + H * 0.3 + ', ' + W * 0.5 + ' ' + H * 0.5 + ', ' + W + ' ' + H * 0.4, '#f8d36b', 3);
      var px = W * 0.52, py = H * 0.4;
      return s + E(px, py + 20, 12, 4, '#000', ' opacity=".2"') + Pth('M' + px + ' ' + (py + 18) + ' C ' + (px - 24) + ' ' + (py - 6) + ', ' + (px - 14) + ' ' + (py - 34) + ', ' + px + ' ' + (py - 34) + ' C ' + (px + 14) + ' ' + (py - 34) + ', ' + (px + 24) + ' ' + (py - 6) + ', ' + px + ' ' + (py + 18) + 'Z', o.p) + C(px, py - 14, 7, '#ffffff');
    },
    abstract: function (c, o, W, H, r) {
      var s = R(0, 0, W, H, 0, c.lin(mix(o.p, '#fff', 0.3), mix(o.a, '#000', 0.1), 135));
      s += C(W * (0.2 + r() * 0.2), H * 0.3, H * 0.5, c.rad(mix(o.a, '#fff', 0.3), 'rgba(255,255,255,0)'), ' opacity=".8"') + C(W * 0.8, H * 0.8, H * 0.6, c.rad(mix(o.p, '#000', 0.1), 'rgba(0,0,0,0)'), ' opacity=".8"');
      s += R(W * 0.3, H * 0.28, W * 0.4, H * 0.44, H * 0.06, '#ffffff', ' opacity=".18"') + C(W * 0.5, H * 0.5, H * 0.12, '#ffffff', ' opacity=".35"');
      return s;
    }
  };
  // which scenes and products fit each site type (falls back by family and icon)
  var ART = {
    restaurant: { hero: ['table:plate:cup:plant:steak', 'table:pizza:cup:plant', 'table:plate:bowl::curry'], obj: ['plate', 'bowl', 'pizza', 'burger', 'plate', 'cup'], foods: ['steak', 'salad', 'pasta', 'curry', 'dessert'] },
    cafe: { hero: ['table:cup:croissant:plant', 'storefront:cup:jar:croissant:mug', 'table:mug:croissant'], obj: ['cup', 'mug', 'croissant', 'cup', 'loaf', 'cake'] },
    bakery: { hero: ['table:cake:croissant:loaf', 'storefront:loaf:cake:croissant:cupcake', 'table:loaf:cupcake:croissant'], obj: ['loaf', 'croissant', 'cake', 'cupcake', 'loaf', 'cake'] },
    salon: { hero: ['salon', 'studio:bottle:jar:perfume', 'studio:scissors:bottle'], obj: ['bottle', 'jar', 'perfume', 'scissors', 'bottle', 'jar'] },
    barber: { hero: ['salon', 'studio:scissors:bottle:jar'], obj: ['scissors', 'bottle', 'jar', 'bottle'] },
    gym: { hero: ['gym', 'studio:kettlebell:dumbbell'], obj: ['dumbbell', 'kettlebell', 'dumbbell', 'trophy'] },
    yoga: { hero: ['room:sofa', 'outdoor:tent', 'studio:plant:vase'], obj: ['plant', 'vase', 'jar', 'bottle'] },
    dentist: { hero: ['clinic:tooth', 'studio:tooth:plant'], obj: ['tooth', 'cross', 'tooth', 'bottle'] },
    clinic: { hero: ['clinic:cross', 'studio:cross:plant'], obj: ['cross', 'bottle', 'jar', 'tooth'] },
    vet: { hero: ['pet', 'clinic:cross'], obj: ['paw', 'dog', 'cross', 'bowl'] },
    petshop: { hero: ['pet', 'storefront:dog:box:jar:bowl'], obj: ['dog', 'bowl', 'box', 'jar'] },
    realestate: { hero: ['outdoor:house', 'room:sofa', 'city'], obj: ['house', 'building', 'house', 'sofa'] },
    hotel: { hero: ['room:sofa', 'outdoor:house', 'city'], obj: ['sofa', 'lamp', 'house', 'suitcase'] },
    travel: { hero: ['travel', 'outdoor:tent', 'city'], obj: ['suitcase', 'tent', 'globe', 'sunglasses'] },
    construction: { hero: ['build', 'outdoor:house'], obj: ['house', 'toolbox', 'building', 'house'] },
    plumber: { hero: ['garage', 'studio:toolbox:bulb'], obj: ['toolbox', 'bulb', 'house'] },
    electrician: { hero: ['studio:bulb:toolbox', 'build'], obj: ['bulb', 'toolbox', 'house'] },
    cleaning: { hero: ['room:sofa', 'studio:bottle:jar'], obj: ['bottle', 'jar', 'sofa', 'house'] },
    cardealer: { hero: ['garage', 'city', 'outdoor:car'], obj: ['car', 'car', 'car', 'car'] },
    mechanic: { hero: ['garage', 'studio:toolbox'], obj: ['car', 'toolbox', 'car', 'bulb'] },
    phonerepair: { hero: ['desk:phone', 'studio:phone:headphones'], obj: ['phone', 'headphones', 'laptop', 'watch'] },
    musician: { hero: ['stage', 'studio:guitar:mic'], obj: ['guitar', 'mic', 'headphones', 'guitar'] },
    podcast: { hero: ['studio:mic:headphones', 'stage'], obj: ['mic', 'headphones', 'mic', 'laptop'] },
    game: { hero: ['stage', 'studio:controller:headphones'], obj: ['controller', 'headphones', 'trophy', 'controller'] },
    wedding: { hero: ['studio:ring:bouquet:vase', 'outdoor', 'table:cake:vase'], obj: ['ring', 'bouquet', 'cake', 'vase'] },
    event: { hero: ['stage', 'people'], obj: ['mic', 'trophy', 'bouquet'] },
    school: { hero: ['classroom', 'people'], obj: ['books', 'globe', 'bulb', 'books'] },
    tutor: { hero: ['classroom', 'desk:books'], obj: ['books', 'bulb', 'globe'] },
    course: { hero: ['desk:laptop', 'classroom'], obj: ['laptop', 'books', 'bulb'] },
    nonprofit: { hero: ['people', 'outdoor'], obj: ['globe', 'plant', 'bowl'] },
    florist: { hero: ['studio:bouquet:vase:plant', 'storefront:vase:bouquet:plant'], obj: ['bouquet', 'vase', 'plant', 'bouquet'] },
    fashion: { hero: ['studio:tee:bag:sunglasses', 'storefront:tee:bag:sneaker'], obj: ['tee', 'bag', 'sneaker', 'sunglasses', 'watch'] },
    jewellery: { hero: ['studio:ring:watch', 'studio:watch:ring'], obj: ['ring', 'watch', 'ring', 'perfume'] },
    shop: { hero: ['studio:box:bag:plant', 'storefront:box:bag:mug'], obj: ['box', 'bag', 'mug', 'bottle', 'tee', 'sneaker'] },
    product: { hero: ['studio:headphones:plant', 'studio:watch:plant'], obj: ['headphones', 'watch', 'phone', 'bottle'] },
    photographer: { hero: ['studio:camera:plant', 'outdoor', 'city'], obj: ['camera', 'camera'] },
    agency: { hero: ['flatlay', 'desk:laptop', 'people'], obj: ['laptop', 'phone', 'bulb'] },
    designer: { hero: ['flatlay', 'desk:laptop'], obj: ['laptop', 'phone'] },
    portfolio: { hero: ['flatlay', 'desk:laptop', 'abstract'], obj: ['laptop', 'camera'] },
    lawfirm: { hero: ['desk:books', 'city'], obj: ['books', 'building'] },
    accountant: { hero: ['desk:laptop', 'city'], obj: ['laptop', 'books'] },
    resume: { hero: ['portrait', 'desk:laptop'], obj: ['laptop'] },
    personal: { hero: ['portrait', 'flatlay'], obj: ['laptop', 'books'] },
    blog: { hero: ['flatlay', 'desk:books'], obj: ['books', 'laptop', 'cup'] }
  };
  var FAM_ART = { food: 'restaurant', beauty: 'salon', fitness: 'gym', health: 'clinic', property: 'realestate', professional: 'accountant', tech: 'agency', creative: 'portfolio', personal: 'personal', events: 'event', education: 'school', shop: 'shop', hospitality: 'hotel', trades: 'construction', auto: 'mechanic', entertainment: 'musician', community: 'nonprofit', pets: 'petshop' };
  function artFor(t) { return ART[t.id] || ART[t.art] || ART[FAM_ART[t.f]] || ART.shop; }
  // draw one picture: `what` is "scene:obj1:obj2:obj3:food"
  function picture(what, o, seed, ratio, label) {
    var p = String(what).split(':'), kind = p[0], c = new Ctx(seed), r = rng(seed), W = 600, H = Math.round(600 * (ratio || 0.75));
    if (!SCN[kind]) { p = ['studio', kind]; kind = 'studio'; if (!OBJ[p[1]]) p[1] = 'box'; }
    var objs = p.slice(1).filter(function (x) { return OBJ[x]; });
    var food = p.slice(1).filter(function (x) { return /^(?:steak|salad|pasta|curry|dessert)$/.test(x); })[0];
    if (kind === 'studio' && !objs.length) objs = ['box'];
    if (kind === 'table' && !objs.length) objs = ['plate'];
    if (food) objs[3] = food;
    var body = SCN[kind](c, o, W, H, r, objs);
    return '<svg class="pic" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + esc(label || '') + '"><defs>' + c.defs.join('') + '</defs>' + body + '</svg>';
  }
  // a single product on a soft studio backdrop (product cards)
  function productPic(obj, o, seed, label, food) {
    var c = new Ctx(seed), W = 500, H = 500, bg1 = mix(o.p, '#f7f5f1', 0.9), bg2 = mix(o.a, '#efe9e0', 0.86);
    var s = R(0, 0, W, H, 0, c.lin(bg1, bg2, 160)) + C(W * 0.7, H * 0.3, H * 0.34, '#ffffff', ' opacity=".45"') + E(W / 2, H * 0.84, W * 0.32, H * 0.035, '#000', ' opacity=".08"');
    s += at(OBJ[obj] ? OBJ[obj](c, o, food) : OBJ.box(c, o), W * 0.18, H * 0.12, W * 0.0064);
    return '<svg class="pic" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + esc(label || '') + '"><defs>' + c.defs.join('') + '</defs>' + s + '</svg>';
  }
  function avatarPic(o, seed, label) {
    var c = new Ctx(seed), r = rng(seed), W = 200, H = 200;
    var s = R(0, 0, W, H, 0, c.lin(mix(o.p, '#ffffff', 0.72 + r() * 0.15), mix(o.a, '#ffffff', 0.7), 135)) + person(c, o, NAT.skin[r() * 5 | 0], NAT.hair[r() * 6 | 0], [o.p, o.a, shade(o.p, 0.3), '#334155', '#e5e7eb'][r() * 5 | 0], r() * 6 | 0, 0, 10, 2);
    return '<svg class="pic" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label || '') + '"><defs>' + c.defs.join('') + '</defs>' + s + '</svg>';
  }
  // Curated Unsplash photos (Unsplash License). Every id was fetched and checked by eye against its tags.
  var PHOTO_DB = "1504674900247-0877df9cc836 food dish restaurant table;1414235077428-338989a2e8c0 restaurant interior dining;1517248135467-4c7edcad34c4 restaurant interior dark;1565299624946-b28f40a0ae38 pizza food;1513104890138-7c749659a591 pizza food;1568901346375-23c9450c58cd burger food fastfood dark;1546069901-ba9599a7e63c salad healthy bowl food;1512621776951-a57141f2eefd salad healthy vegan food;1540189549336-e6e99c3679fe salad food dark;1555939594-58d7cb561ad1 grill bbq food;1565958011703-44f9829ba187 cake dessert bakery;1551782450-a2132b4ba21d burger fastfood food dark;1559339352-11d035aa65de restaurant terrace interior;1552566626-52f8b828add9 restaurant interior;1424847651672-bf20a4b0982b food brunch table;1467003909585-2f8a72700288 food dish restaurant;1476224203421-9ac39bcb3327 food dish;1473093295043-cdd812d0e601 pasta food;1563379926898-05f4575a45d8 pasta food dark;1585937421612-70a008356fbe curry indian food;1563245372-f21724e3856d dumplings asian food dark;1579871494447-9811cf80d66c sushi asian food;1553621042-f6e147245754 sushi asian;1484723091739-30a097e8f929 breakfast dessert food;1482049016688-2d3e1b311543 breakfast healthy food dark;1490645935967-10de6ba17061 healthy food vegan;1498837167922-ddd27525d352 healthy catering food;1504754524776-8f4f37790ca0 brunch breakfast catering;1528735602780-2552fd46c7af sandwich food cafe;1544025162-d76694265947 bbq food;1529692236671-f1f6cf9683ba steak bbq food dark;1600891964599-f61ba0e24092 food catering table;1588168333986-5078d3ae3976 steak food dark;1631452180519-c014fe946bc7 curry indian food;1495474472287-4d71bcdd2085 coffee cafe;1509042239860-f550ce710b93 coffee cafe;1501339847302-ac426a4a7cbb cafe interior dark;1554118811-1e0d58224f24 cafe interior;1442512595331-e89e73853f31 coffee cafe dark;1461023058943-07fcbe16d735 coffee cafe drink;1497935586351-b67a49e012bf coffee cafe dark;1511920170033-f8396924c348 coffee cafe;1453614512568-c4024d13c247 cafe interior counter;1521017432531-fbd92d768814 cafe interior;1445116572660-236099ec97a0 cafe interior;1559925393-8be0ec4767c8 cafe storefront street;1514432324607-a09d9b4aefdd coffee;1447933601403-0c6688de566e coffee texture dark;1509440159596-0249088772ff bread bakery;1555507036-ab1f4038808a croissant bakery dark;1517433670267-08bbd4be890f bakery storefront shop dark;1486427944299-d1955d23e34d cupcake bakery;1578985545062-69928b1d9587 cake bakery;1488477181946-6428a0291777 dessert bakery;1549931319-a545dcf3bc73 bread bakery;1608198093002-ad4e005484ec bread bakery;1612203985729-70726954388c cupcake bakery;1558961363-fa8fdf82db35 cookies bakery dark;1499636136210-6f4ee915583e cookies bakery;1563729784474-d77dbb933a9e cupcake bakery;1550617931-e17a7b70dce2 cupcake bakery;1551024601-bec78aea704b donut bakery;1568254183919-78a4f43a2877 bakery counter;1464349095431-e9a21285b5f3 cake birthday bakery dark;1535141192574-5d4897c12636 cake wedding bakery;1587668178277-295251f900ce cupcake bakery;1560066984-138dadb4c035 salon interior barber;1522337360788-8b13dee7a37e hair beauty salon;1503951914875-452162b0f3f1 barber dark;1585747860715-2ba37e788b70 barber interior dark;1521590832167-7bcbfaa6381f salon interior;1562322140-8baeececf3df salon hair;1516975080664-ed2fc6a32937 makeup beauty;1487412947147-5cebf100ffc2 makeup beauty;1570172619644-dfd03ed5d881 spa beauty skincare;1596462502278-27bfdc403348 makeup beauty cosmetics;1540555700478-4be289fbecef spa skincare;1544161515-4ab6ce6db874 spa massage;1519823551278-64ac92734fb1 spa massage;1600334129128-685c5582fd35 spa massage;1604654894610-df63bc536371 nails beauty;1599351431202-1e0f0137899a barber;1534438327276-14e5300c3a48 gym fitness;1571019613454-1cb2f99b2d8b fitness workout;1517836357463-d25dfeac3438 gym fitness dark;1540497077202-7c8a3999166f gym fitness interior;1571902943202-507ec2618e8f gym fitness interior dark;1599058917212-d750089bc07e gym fitness;1583454110551-21f2fa2afe61 gym fitness dark;1518611012118-696072aa579a fitness class;1544367567-0f2fcb009e0b yoga;1506126613408-eca07ce68773 yoga meditation;1575052814086-f385e2e2ad1b yoga;1552196563-55cd4e45efb3 yoga;1549060279-7e168fcee0c2 gym fitness dark;1517963879433-6ad2b056d712 gym fitness;1476480862126-209bfaa8edc8 running fitness;1519494026892-80bbd2d6fd0d clinic hospital interior;1576091160399-112ba8d25d1d doctor medical;1579684385127-1ef15d508118 medical hospital;1631217868264-e5b90bb7e133 doctor medical clinic;1588776814546-1ffcf47267a5 doctor medical;1606811971618-4486d14f3f99 dentist dental;1629909613654-28e377c37b09 dentist clinic interior;1576091160550-2173dba999ef medical doctor;1584515933487-779824d29309 care medical;1587854692152-cbe660dbde88 pharmacy pills;1471864190281-a93a3070b6de pharmacy pills;1612349317150-e413f6a5b16d doctor medical;1600596542815-ffad4c1539a9 house realestate pool;1600585154340-be6161a56a0c house realestate;1564013799919-ab600027ffc6 house realestate pool;1512917774080-9991f1c4c750 house realestate;1570129477492-45c003edd2be house realestate;1568605114967-8130f3a36994 house realestate dark;1580587771525-78b9dba3b914 house realestate pool;1502672260266-1c1ef2d93688 interior livingroom;1522708323590-d24dbb6b0267 interior livingroom;1560448204-e02f11c3d0e2 interior livingroom;1586023492125-27b2c045efd7 interior furniture chair;1555041469-a586c61ea9bc sofa furniture;1493809842364-78817add7ffb interior livingroom;1484154218962-a197022b5858 kitchen interior;1556909114-f6e7ad7d3136 kitchen people cooking;1505691938895-1758d7feb511 interior livingroom;1616486338812-3dadae4b4ace interior livingroom;1618221195710-dd6b41faaea6 interior livingroom;1600210492486-724fe5c67fb0 interior livingroom;1600607687939-ce8a6c25118c interior livingroom;1615529182904-14819c35db37 interior livingroom;1600585154526-990dced4db0d building architecture dark;1566073771259-6a8506099945 hotel resort pool;1551882547-ff40c63fe5fa hotel resort;1542314831-068cd1dbfeeb hotel resort pool;1520250497591-112f2f40a3f4 hotel resort pool tropical;1571896349842-33c89424de2d hotel resort pool;1611892440504-42a792e24d32 hotel room bedroom dark;1582719478250-c89cae4dc85b hotel room bedroom;1507525428034-b723cf961d3e beach travel;1469854523086-cc02fe5d8800 travel roadtrip;1476514525535-07fb3b4ae5f1 travel lake mountains;1488646953014-85cb44e25828 travel planning;1530789253388-582c481c54b0 travel balloons;1501785888041-af3ef285b470 travel lake mountains;1506905925346-21bda4d32df4 mountains nature;1464822759023-fed622ff2c3b mountains nature;1500530855697-b586d89ba3ee road travel desert;1441974231531-c6227db76b6e forest nature dark;1470071459604-3b5ec3a7fe05 nature landscape;1500375592092-40eb2168fd21 sea nature;1436491865332-7a61a109cc05 airplane travel sky;1529074963764-98f45c47344b airplane airline;1504150558240-0b4fd8946624 airport travel;1523906834658-6e24ef2386f9 venice travel city;1502602898657-3e91760cbb34 paris travel city;1513635269975-59663e0ac1ad london city;1512453979798-5ea266f8880c dubai city;1540959733332-eab4deabeeaf city street neon;1449824913935-59a10b8d2000 city street;1477959858617-67f85cf4f1df city skyline;1474302770737-173ee21bab63 jet airline;1556388158-158ea5ccacbd airplane airline;1497366216548-37526070297c office interior;1497366811353-6870744d04b2 office interior;1497215728101-856f4ea42174 office interior;1522071820081-009f0129c71c team coworking people dark;1552664730-d307ca884978 team meeting people;1521737604893-d14cc237f11d team meeting people;1556761175-5973dc0f32e7 team presentation people;1600880292203-757bb62b4baf business people office;1507679799987-c73779587ccf business suit dark;1556155092-490a1ba16284 laptop work;1524758631624-e2822e304c36 office interior;1504384308090-c894fdcc538d office coworking dark;1531482615713-2afd69097998 team people tech;1542744173-8e7e53415bb0 meeting office;1573164713988-8665fc963095 tech server people dark;1551434678-e076c223a692 team people tech;1460925895917-afdab827c52f dashboard analytics laptop;1551288049-bebda4e38f71 dashboard analytics dark;1454165804606-c3d57bc86b40 business laptop;1589829545856-d10d557cf95f law justice;1505664194779-8beaceb93744 law library dark;1450101499163-c8848c66ca85 signing law business;1554224155-6726b3ff858f accounting finance;1554224154-26032ffc0d07 accounting finance;1579621970563-ebec7560ff3e finance savings;1611974789855-9c2a0a7236a3 stocks finance trading dark;1563986768609-322da13575f3 laptop phone work;1518770660439-4636190af475 circuit tech dark;1517694712202-14dd9538aa97 code laptop;1555066931-4365d14bab8c code laptop dark;1461749280684-dccba630e2f6 code dark;1498050108023-c5249f4df085 code laptop;1488590528505-98d2b5aba04b code dark;1531297484001-80022131f5a1 laptop dark tech dark;1550751827-4bd374c3f58b circuit tech;1526374965328-7f61d4dc18c5 code matrix cyber dark;1677442136019-21780ecad995 ai tech;1485827404703-89b55fcc595e robot ai;1620712943543-bcc4688e7485 robot ai;1451187580459-43490279c0fa earth tech network dark;1558494949-ef010cbdcc31 server datacenter dark;1544197150-b99a580bb7a8 server network;1511707171634-5f897ff02aa9 phone app;1525547719571-a2d4ac8945e2 laptop tech dark;1496181133206-80ce9b88a853 laptop desk;1519389950473-47ba0277781c desk team laptop;1593642632559-0c6d3fc62b89 desk workspace;1505740420928-5e560c06d30e headphones product;1523275335684-37898b6baf30 watch product;1546868871-7041f2a55e12 smartwatch product;1572635196237-14b3f281503f sunglasses product;1491553895911-0055eca6402d sneaker product;1588872657578-7efd1f1555ed laptop product;1592899677977-9c10ca588bbd phone product dark;1608571423902-eed4a5ad8108 skincare product bottle;1441986300917-64674bd600d8 clothing store fashion dark;1445205170230-053b83016050 clothing rack fashion;1490481651871-ab68de25d43d clothing rack fashion;1483985988355-763728e1935b fashion shopping;1515886657613-9f3515b0c78f fashion streetwear;1539109136881-3be0616acf4b fashion;1496747611176-843222e1e57c fashion dress;1434389677669-e08b4cac3105 clothing knit fashion;1523381210434-271e8be1f52b clothing tshirt fashion;1521572163474-6864f9cf17ab tshirt fashion;1556905055-8f358a7a47b2 clothing flatlay fashion;1584917865442-de89df76afd3 handbag fashion;1553062407-98eeb64c6a62 backpack bag;1515562141207-7a88fb7ce338 jewellery necklace;1605100804763-247f67b3557e jewellery ring dark;1599643478518-a784e5dc4c8f jewellery necklace;1611591437281-460bfbe1220a jewellery bracelet;1535632066927-ab7c9ab60908 jewellery earrings;1524592094714-0f0654e20314 watch jewellery;1522312346375-d1a52e2b99b3 watch jewellery;1567538096630-e0c55bd6374c chair furniture;1503602642458-232111445657 stool furniture;1506439773649-6e0eb8cfb237 chair furniture dark;1592078615290-033ee584e267 chair furniture;1538688525198-9b88f6f53126 furniture interior;1513506003901-1e6a229e2d15 lamp furniture dark;1507473885765-e6ed057f782c lamp furniture;1485955900006-10f4d324d411 plant succulent;1416879595882-3373a0480b5b gardening plant dark;1459411552884-841db9b3cc2a cactus plant;1463936575829-25148e1db1b8 cactus plant;1501004318641-b39e6451bec6 plant;1490750967868-88aa4486c946 flowers;1487070183336-b863922373d4 flowers florist shop;1561181286-d3fee7d55364 flowers tulips;1508610048659-a06b669e3321 flowers roses;1526047932273-341f2a7631f9 flowers bouquet;1556228453-efd6c1ff04f6 interior livingroom;1514228742587-6b1558fcca3d mug product;1495195134817-aeb325a55b65 texture wood;1503376780353-7e6692767b70 car;1494976388531-d1058494cdd8 car;1492144534655-ae79c964c9d7 car showroom dark;1580273916550-e323be2ae537 car dark;1502877338535-766e1452684a car;1525609004556-c46c7d6cf023 car sports dark;1549317661-bd32c8ce0db2 car;1552519507-da3b142c6e3d car;1583121274602-3e2820c69888 car sports showroom;1486262715619-67b85e0b08d3 engine mechanic dark;1487754180451-c456f719a1fc mechanic car;1619642751034-765dfdf7c58e mechanic dark;1530046339160-ce3e530c7d2f factory industry;1449965408869-eaa3f722e40d car driving;1504307651254-35680f356dfd construction;1541888946425-d81bb19240f5 construction;1503387762-592deb58ef4e architect plans;1581094794329-c8112a89af12 code developer;1621905251189-08b45d6a269e electrician;1585704032915-c3400ca199e7 plumbing tap;1621905252507-b35492cc74b4 electrician;1558618666-fcd25c85cd64 plumber mechanic;1581578731548-c64695cc6952 cleaning;1527515637462-cff94eecc1ac cleaning;1558904541-efa843a96f01 lawn garden;1486406146926-c627a92ad1ab building city;1487958449943-2429e8be8625 architecture building;1511818966892-d7d671e672a2 building city;1449157291145-7efd050a4d0e building city;1503676260728-1c00da094a0b school education;1427504494785-3a9ca7044f45 library books;1580582932707-520aed937b7b classroom school;1524178232363-1fb2b075b655 classroom training;1509062522246-3755977927d7 classroom school;1497633762265-9d179a990aa6 books education;1481627834876-b7833e8f5570 library books;1507842217343-583bb7270b66 library books;1513475382585-d06e58bcb0e0 books dark;1488521787991-ed7bbaae773c children community;1503454537195-1dcabb73ffb9 children kids;1587654780291-39c9404d746b toys kids;1434030216411-0b793f4b4173 writing study;1501504905252-473c47e087f8 laptop study;1541339907198-e08756dedf3f graduation university;1562774053-701939374585 university campus;1519741497674-611481863552 wedding bouquet dark;1511285560929-80b456fea0bc wedding;1465495976277-4387d4b0b4c6 wedding couple;1606800052052-a08af7148866 wedding rings;1519225421980-715cb0215aed wedding venue table;1469371670807-013ccf25f16a wedding venue;1530103862676-de8c9debad1d party balloons;1492684223066-81342ee5ff30 concert event dark;1540575467063-178a50c2df87 conference event audience dark;1505373877841-8d25f7d46678 conference event dark;1475721027785-f74eccf877e2 mic event dark;1501281668745-f7f57925c3b4 concert festival dark;1533174072545-7a4b6ad7a6c3 concert festival dark;1514525253161-7a46d19cd819 concert festival;1470229722913-7c0e2dbbafd3 concert festival;1493225457124-a3eb161ffa5f concert music;1511379938547-c1f69419868d music guitar studio;1510915361894-db8b60106cb1 guitar music dark;1516280440614-37939bbacd81 mic music dark;1478737270239-2f02b77fc618 podcast mic studio dark;1590602847861-f357a9332bbc podcast mic dark;1598488035139-bdbb2231ce04 music studio dark;1542751371-adc38448a05e gaming esports dark;1538481199705-c710c4e965fc gaming keyboard dark;1511512578047-dfb367046420 gaming esports dark;1493711662062-fa541adb3fc8 gaming;1513151233558-d860c5398176 confetti party;1464347744102-11db6282f854 cake birthday;1558636508-e0db3814bd1d birthday dark;1452587925148-ce544e77e70d photography camera;1542038784456-1ea8e935640e photography camera;1513364776144-60967b0f800f art paint;1460661419201-fd4cecdf8a8b art paint;1547891654-e66ed7ebb968 art mural;1561214115-f2f134cc4912 art abstract;1561070791-2526d30994b5 design palette;1586717791821-3f44a563fa4c design tablet;1499951360447-b19be8fe80f5 desk workspace;1487017159836-4e23ece2e4cf desk workspace dark;1494438639946-1ebd1d20bf85 lamp interior minimal;1518998053901-5348d3961a04 gallery museum art;1566127444979-b3d2b654e3d7 museum travel;1554907984-15263bfd63bd museum art dark;1559027615-cd4628902d4a volunteer charity;1532629345422-7515f3d16bb6 charity donation;1593113598332-cd288d649433 volunteer charity;1469571486292-0ba58a3f068b charity community dark;1509099836639-18ba1795216d children community;1517486808906-6ca8b3f04846 community people;1529156069898-49953e39b3ac friends community;1511632765486-a01980e01a18 friends community;1543269865-cbf427effbad friends people cafe;1491438590914-bc09fcaaf77a people community;1517457373958-b7bdd4587205 community event;1543466835-00a7907e9de1 dog pet;1587300003388-59208cc962cb dog pet;1514888286974-6c03e2ca1dba cat pet;1574158622682-e40e69881006 cat pet;1548199973-03cce0bbc87b dog pet;1583337130417-3346a1be7dee dog pet;1530281700549-e82e7bf110d6 dog pet;1450778869180-41d0601e046e cat dog pet;1552053831-71594a27632d dog pet;1537151608828-ea2b11777ee8 dog pet;1415369629372-26f2fe60c467 cat pet;1495360010541-f48722b34f7d cat pet;1500937386664-56d1dfef3854 farm field;1464226184884-fa280b87c399 vegetables market farm;1500382017468-9049fed747ef farm field;1523348837708-15d4a09cfac2 plant seedlings farm dark;1488459716781-31db52582fe9 market vegetables farm;1542838132-92c53300491e grocery vegetables;1610832958506-aa56368176cf fruit;1619566636858-adf3ef46400b fruit;1557844352-761f2565b576 vegetables farm market;1560493676-04071c5f467b farm field;1595855759920-86582396756a vegetables asparagus;1587049352846-4a222e784d38 fruit watermelon;1625246333195-78d9c38ad449 farm plants;1586528116311-ad8dd3c8310d warehouse logistics;1553413077-190dd305871c warehouse logistics;1519003722824-194d4455a60c truck logistics;1494412574643-ff11b0a5c1c3 port shipping logistics;1578575437130-527eed3abbec port shipping logistics;1581091226825-a6a2a5aee158 factory engineering;1504917595217-d4dc5ebe6122 factory welding;1513828583688-c52646db42da factory industry;1494790108377-be9c29b29330 person woman;1507003211169-0a1dd7228f2d person man;1438761681033-6461ffad8d80 person woman;1500648767791-00dcc994a43e person man;1472099645785-5658abf4ff4e person man;1544005313-94ddf0286df2 person woman dark;1534528741775-53994a69daeb person woman;1506794778202-cad84cf45f1d person man dark;1517841905240-472988babdf9 person woman;1539571696357-5a69c17a67c6 person man;1524504388940-b1c1722653e1 person woman dark;1531123897727-8f129e1688ce person woman dark;1560250097-0b93528c311a person man;1573496359142-b8d87734a5a2 person woman;1580489944761-15a19d654956 person woman;1519085360753-af0119f7cbe7 person man business dark;1488426862026-3ee34a7d66df person woman;1527980965255-d3b416303d12 person man;1546961329-78bef0414d7c person woman;1554151228-14d9def656e4 person woman;1529626455594-4ff0802cfb7e person woman;1552058544-f2b08422138a person man;1566492031773-4f4e44671857 person man;1607746882042-944635dfe10e person woman dark;1570295999919-56ceb5ecca61 person man;1599566150163-29194dcaad36 person man;1487412720507-e7ab37603c6f person woman;1502823403499-6ccfcf4fb453 person woman;1489424731084-a5d8b219a5bb person woman;1492562080023-ab3db95bfbce person man;1567532939604-b6b5b0db2604 person woman;1508214751196-bcfd4ca60f91 person woman;1557862921-37829c790f19 person man;1568602471122-7832951cc4c5 person man;1595152772835-219674b2a8a6 person man dark;1614289371518-722f2615943d person man;1531746020798-e6953c6e8e04 person woman;1534751516642-a1af1ef26a56 person woman dark;1503023345310-bd7c1de61c7d travel nature;1557683316-973673baf926 gradient abstract;1557682250-33bd709cbe85 gradient abstract;1579546929518-9e396f3cc809 gradient abstract;1550684376-efcbd6e3f031 texture dark dark;1618005182384-a83a8bd57fbe gradient abstract;1614850523459-c2f4c699c52e gradient abstract dark;1604076913837-52ab5629fba9 gradient abstract;1553356084-58ef4a67b2a7 abstract paint;1541701494587-cb58502866ab abstract smoke dark;1508615039623-a25605d2b022 gradient abstract;1517816743773-6e0fd518b4a6 texture minimal;1533035353720-f1c6a75cd8ab texture minimal;1497250681960-ef046c08a56e nature leaves texture dark;1528459801416-a9e53bbf4e17 texture paint;1506318137071-a8e063b4bec0 stars space dark;1419242902214-272b3f66ee7a stars space night dark;1534796636912-3b95b3ab5986 stars space dark;1621761191319-c6fb62004040 crypto phone app;1518546305927-5a555bb7020d crypto bitcoin dark;1639762681485-074b7f938ba0 crypto blockchain;1622630998477-20aa696ecb05 crypto bitcoin dark;1640340434855-6084b1f4901c trading finance dark;1461896836934-ffe607ba8211 sports running athletics dark;1574629810360-7efbbe195018 sports football;1579952363873-27f3bade9f55 sports football;1546519638-68e109498ffc sports basketball dark;1517649763962-0c623066013b sports cycling;1530549387789-4c1017266635 sports swimming dark;1571008887538-b36bb32f4571 running sports;1593766788306-28561086694e sports cricket";
  var PHOTOS = PHOTO_DB.split(';').map(function (l) { var p = l.split(' '); return { id: p[0], tags: p.slice(1) }; });
  var BY_TAG = {}; PHOTOS.forEach(function (ph) { ph.tags.forEach(function (t) { (BY_TAG[t] = BY_TAG[t] || []).push(ph); }); });
  // which photos suit each kind of site: hero | gallery | products | about (comma lists of tags, best first)
  var PH = {
    restaurant: 'restaurant,food|food,restaurant,dish|food,dish,pizza,burger|restaurant,food', cafe: 'cafe,coffee|coffee,cafe|coffee,cake,croissant|cafe', bakery: 'bakery,bread|bakery,cake,cupcake|bread,cake,cupcake,croissant,cookies|bakery',
    salon: 'salon,hair|beauty,salon,makeup,nails|skincare,makeup|salon', barber: 'barber|barber,salon|barber|barber', gym: 'gym|gym,fitness|fitness,gym|gym', yoga: 'yoga|yoga,meditation|yoga|yoga',
    dentist: 'dentist,dental|clinic,dentist|dentist|clinic', clinic: 'clinic,doctor|medical,doctor,clinic|medical|doctor', vet: 'dog,pet|pet,dog,cat|pet|pet', petshop: 'pet,dog|pet,dog,cat|pet|pet',
    realestate: 'house,realestate|house,interior,livingroom|house,interior|interior', hotel: 'hotel,resort|hotel,resort,beach|hotel room,interior|hotel', travel: 'travel,mountains|travel,beach,city|travel|travel',
    construction: 'construction|construction,building,architecture|construction|architect', plumber: 'plumbing,plumber|plumbing,plumber|plumbing|plumber', electrician: 'electrician|electrician|electrician|electrician',
    cleaning: 'cleaning,interior|cleaning,interior,livingroom|cleaning|cleaning', cardealer: 'car|car|car|car', mechanic: 'mechanic,car|mechanic,engine,car|car,mechanic|mechanic', phonerepair: 'phone,laptop|phone,laptop,tech|phone,laptop|tech',
    musician: 'concert,music|music,concert,guitar|guitar,music|music', podcast: 'podcast,mic|podcast,mic,studio|mic|podcast', game: 'gaming,esports|gaming|gaming|gaming',
    wedding: 'wedding|wedding,flowers|wedding,flowers|wedding', event: 'event,conference,concert|event,concert,conference|event|event', school: 'school,classroom,children|classroom,school,library|books,education|school',
    tutor: 'study,books|books,study,classroom|books|study', course: 'laptop,study|study,laptop,books|laptop,study|study', nonprofit: 'charity,community,volunteer|community,children,volunteer|charity|community',
    florist: 'flowers,florist|flowers|flowers,plant|flowers', fashion: 'fashion,clothing|fashion,clothing|clothing,fashion,tshirt,handbag|fashion', jewellery: 'jewellery|jewellery,watch|jewellery,watch|jewellery',
    shop: 'product,clothing|product,fashion,furniture|product,mug,plant,chair,lamp,bag|product', product: 'product,headphones|product|product,headphones,watch,smartwatch|product', photographer: 'photography,camera|travel,nature,wedding,city,person|photography|photography',
    agency: 'team,office|office,team,design|design,laptop|team', designer: 'design,desk|design,desk,art|design|design', portfolio: 'desk,design|art,design,desk|art|desk', lawfirm: 'law|law,office,business|law|business',
    accountant: 'accounting,finance|finance,business,office|finance|business', resume: 'desk,laptop|desk,office|laptop|person', personal: 'desk,travel|travel,nature,desk|desk|person', blog: 'desk,writing|travel,food,desk,nature|desk|writing',
    saas: 'dashboard,laptop|dashboard,team,code|laptop|team', app: 'phone,app|phone,app|phone|team', comingsoon: 'gradient,abstract|abstract|abstract|abstract', business: 'office,team|office,team,business|business|team'
  };
  var PH_FAM = { food: 'restaurant', beauty: 'salon', fitness: 'gym', health: 'clinic', property: 'realestate', professional: 'accountant', tech: 'saas', creative: 'portfolio', personal: 'personal', events: 'event', education: 'school', shop: 'shop', hospitality: 'hotel', trades: 'construction', auto: 'mechanic', entertainment: 'musician', community: 'nonprofit', pets: 'petshop' };
  var WORD_TAG = { latte: 'coffee', espresso: 'coffee', cappuccino: 'coffee', coffee: 'coffee', mocha: 'coffee', americano: 'coffee', brew: 'coffee', croissant: 'croissant', croissants: 'croissant', bread: 'bread', loaf: 'bread', sourdough: 'bread', baguette: 'bread', bun: 'bread',
    cupcake: 'cupcake', cupcakes: 'cupcake', cookie: 'cookies', cookies: 'cookies', donut: 'donut', donuts: 'donut', doughnut: 'donut', cake: 'cake', cakes: 'cake', cheesecake: 'cake', brownie: 'dessert', dessert: 'dessert', pastry: 'bakery', pastries: 'bakery',
    pizza: 'pizza', burger: 'burger', burgers: 'burger', salad: 'salad', bowl: 'healthy', pasta: 'pasta', spaghetti: 'pasta', noodles: 'pasta', curry: 'curry', biryani: 'curry', karahi: 'curry', tikka: 'curry', daal: 'curry', sushi: 'sushi', dumplings: 'dumplings',
    steak: 'steak', lamb: 'grill', chicken: 'grill', grill: 'grill', kebab: 'grill', bbq: 'bbq', ribs: 'bbq', breakfast: 'breakfast', brunch: 'brunch', sandwich: 'sandwich', toast: 'breakfast', platter: 'food', flatbread: 'food',
    sneaker: 'sneaker', sneakers: 'sneaker', shoe: 'sneaker', shoes: 'sneaker', trainers: 'sneaker', watch: 'watch', watches: 'watch', smartwatch: 'smartwatch', headphones: 'headphones', earbuds: 'headphones', speaker: 'headphones', sunglasses: 'sunglasses',
    ring: 'ring', rings: 'ring', necklace: 'necklace', bracelet: 'bracelet', earrings: 'earrings', pendant: 'necklace', jewellery: 'jewellery', jewelry: 'jewellery', bag: 'handbag', handbag: 'handbag', tote: 'handbag', backpack: 'backpack',
    chair: 'chair', stool: 'stool', sofa: 'sofa', couch: 'sofa', lamp: 'lamp', light: 'lamp', mug: 'mug', cup: 'mug', plant: 'plant', succulent: 'succulent', cactus: 'cactus', flowers: 'flowers', bouquet: 'bouquet', roses: 'roses', tulips: 'tulips',
    tshirt: 'tshirt', 't-shirt': 'tshirt', tee: 'tshirt', shirt: 'tshirt', hoodie: 'clothing', jacket: 'fashion', dress: 'dress', knit: 'knit', sweater: 'knit', jeans: 'clothing', serum: 'skincare', cream: 'skincare', skincare: 'skincare', lipstick: 'makeup', makeup: 'makeup',
    laptop: 'laptop', phone: 'phone', camera: 'photography', car: 'car', suv: 'car', sedan: 'car', house: 'house', villa: 'house', apartment: 'interior', room: 'room', suite: 'room', massage: 'massage', facial: 'spa', spa: 'spa', haircut: 'hair', cut: 'barber', beard: 'barber', shave: 'barber',
    manicure: 'nails', nails: 'nails', yoga: 'yoga', pilates: 'yoga', hiit: 'fitness', boxing: 'gym', strength: 'gym', dog: 'dog', puppy: 'dog', cat: 'cat', kitten: 'cat', honey: 'honey', fruit: 'fruit', vegetables: 'vegetables' };
  function phPlan(t) { return (PH[t.id] || PH[t.ph] || PH[PH_FAM[t.f]] || PH.business).split('|').map(function (s) { return s.split(','); }); }
  // a photo for one slot. role: hero | gal | prod | about | person | wide. Returns null when photos are off.
  function photoPick(ctx, role, idx, hint) {
    var D = ctx.D, plan = ctx.plan, ri = { hero: 0, gal: 1, prod: 2, about: 3, wide: 1 }[role], tags = role === 'person' ? ['person'] : (plan[ri == null ? 1 : ri] || plan[0]).slice();
    if (hint) { var hw = String(hint).toLowerCase().split(/[^a-z-]+/), ht = null; for (var i = hw.length - 1; i >= 0 && !ht; i--) ht = WORD_TAG[hw[i]] || WORD_TAG[hw[i].replace(/s$/, '')]; if (ht && BY_TAG[ht]) tags.unshift(ht); }
    var pool = [], seen = {};
    tags.forEach(function (tg) { (BY_TAG[tg] || []).forEach(function (p) { if (!seen[p.id]) { seen[p.id] = 1; pool.push(p); } }); });
    if (!pool.length) pool = BY_TAG.abstract || PHOTOS;
    if (D.tone === 'dark') { var dk = pool.filter(function (p) { return p.tags.indexOf('dark') >= 0; }); if (dk.length >= 3) pool = dk.concat(pool.filter(function (p) { return dk.indexOf(p) < 0; })); }
    if (D.tone === 'light') pool = pool.filter(function (p) { return p.tags.indexOf('dark') < 0; }).concat(pool.filter(function (p) { return p.tags.indexOf('dark') >= 0; }));
    // the first tag's photos come first, in a seeded order; then the rest
    var first = hint && pool.length ? pool.filter(function (p) { return p.tags.indexOf(tags[0]) >= 0; }) : [];
    var rr = rng((D.seed + D.ps * 7777 + hash(role)) >>> 0), order = shuffle(rr, first).concat(shuffle(rr, pool.filter(function (p) { return first.indexOf(p) < 0; })));
    for (var k = 0; k < order.length; k++) { var c = order[(k + (hint ? 0 : idx)) % order.length]; if (!ctx.used[c.id]) { ctx.used[c.id] = 1; return c; } }
    return order[idx % order.length];
  }
  function phUrl(id, w, h, person) { return 'https://images.unsplash.com/photo-' + id + '?w=' + w + (h ? '&h=' + h : '') + '&q=75&auto=format&fit=crop' + (person ? '&crop=faces' : ''); }
  // fallback art shared through an SVG sprite, so each picture costs only a <use>
  function symFor(ctx, role, idx) {
    var t = ctx.t, art = artFor(t), o = ctx.o, key, what, ratio = 0.75;
    if (role === 'person') { key = 'pt' + (idx % 3); what = 'portrait'; ratio = 1; }
    else if (role === 'prod') { var ob = art.obj[idx % art.obj.length]; key = 'ob' + ob; what = ob; ratio = 1; }
    else { var list = art.hero; key = 'sc' + (idx % list.length); what = list[idx % list.length]; }
    if (!ctx.syms[key]) {
      var c = new Ctx(ctx.D.seed + hash(key)), r = rng(ctx.D.seed + hash(key)), W = 600, H = Math.round(600 * ratio), body;
      if (role === 'prod') { W = 500; H = 500; body = R(0, 0, W, H, 0, c.lin(mix(o.p, '#f7f5f1', 0.9), mix(o.a, '#efe9e0', 0.86), 160)) + C(W * 0.7, H * 0.3, H * 0.34, '#ffffff', ' opacity=".45"') + at(OBJ[what] ? OBJ[what](c, o) : OBJ.box(c, o), W * 0.18, H * 0.12, W * 0.0064); }
      else {
        var p = String(what).split(':'), kind = SCN[p[0]] ? p[0] : 'studio', objs = p.slice(1).filter(function (x) { return OBJ[x]; });
        if (kind === 'studio' && !objs.length) objs = [OBJ[p[0]] ? p[0] : 'box'];
        if (kind === 'table' && !objs.length) objs = ['plate'];
        body = SCN[kind](c, o, W, H, r, objs);
      }
      ctx.syms[key] = '<symbol id="' + key + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice"><defs>' + c.defs.join('') + '</defs>' + body + '</symbol>';
    }
    return key;
  }
  // <figure>-ready picture: fallback art underneath, real photo on top (removed if it fails to load)
  function pic(ctx, slot, role, idx, alt, w, ratio, o) {
    o = o || {}; ctx.slots.push(slot);
    var ov = ctx.spec.photos && ctx.spec.photos[slot], sym = symFor(ctx, role, idx), h = Math.round(w * (ratio || 0.75));
    var s = '<span class="pic' + (o.cls ? ' ' + o.cls : '') + '" data-slot="' + esc(slot) + '"><svg class="fb" aria-hidden="true" focusable="false"><use href="#' + sym + '" width="100%" height="100%"/></svg>';
    var src = null, srcset = '';
    if (ov && /^up:/.test(ov) && ctx.assets[ov.slice(3)]) src = ctx.assets[ov.slice(3)];
    else if (ov === 'none' || !ctx.D.photos) src = null;
    else {
      var ph = ov && /^u:/.test(ov) ? { id: ov.slice(2) } : photoPick(ctx, role, idx, o.hint);
      if (ph) { ctx.usedPhotos = true; src = phUrl(ph.id, w, h, role === 'person'); srcset = [0.5, 1, 1.5, 2].map(function (k) { var ww = Math.round(w * k); return phUrl(ph.id, ww, Math.round(ww * (ratio || 0.75)), role === 'person') + ' ' + ww + 'w'; }).join(', '); }
    }
    if (src) s += '<img src="' + esc(src) + '"' + (srcset ? ' srcset="' + esc(srcset) + '" sizes="' + (o.sizes || '(max-width: 760px) 100vw, 50vw') + '"' : '') + ' alt="' + esc(alt || '') + '" width="' + w + '" height="' + h + '"' + (o.eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async" onerror="this.remove()">';
    else s += '<span class="sr">' + esc(alt || '') + '</span>';
    return s + '</span>';
  }

  // ---------- pages: every business gets a real multi-page site ----------
  var MAIN_PAGE = { menu: ['menu', 'Menu'], products: ['shop', 'Shop'], services: ['services', 'Services'], portfolio: ['work', 'Work'], features: ['features', 'Features'], schedule: ['schedule', 'Schedule'], episodes: ['episodes', 'Episodes'], posts: ['articles', 'Articles'], experience: ['experience', 'Experience'] };
  var LEGAL = { privacy: 'Privacy Policy', terms: 'Terms & Conditions', refund: 'Refund & Return Policy', shipping: 'Shipping Policy', cookies: 'Cookie Policy', disclaimer: 'Disclaimer' };
  var SMALL = /^(?:resume|personal|wedding|comingsoon|invitation|birthday|memorial|linkinbio|notfound|maintenance|countdownpage)$/;
  function isShop(t) { return t.m[0] === 'products' || t.f === 'shop'; }
  function autoSite(spec) {
    var t = typeOf(spec), mk = t.m[0], pages = [{ id: 'home', title: 'Home', kind: 'home', nav: 1 }], f = t.f;
    var legacy = spec.pages && spec.pages.length > 1 ? spec.pages : null;
    var add = function (id, title, kind, nav, extra) { if (pages.some(function (p) { return p.id === id; })) return; var p = { id: id, title: title, kind: kind, nav: nav ? 1 : 0 }; if (extra) Object.assign(p, extra); pages.push(p); };
    if (legacy) legacy.slice(1).forEach(function (p) { add(p.id, p.title, 'sections', 1, { secs: p.secs.slice() }); });
    var small = SMALL.test(t.id) || t.small;
    if (!small) {
      if (!legacy && MAIN_PAGE[mk]) add(MAIN_PAGE[mk][0], (spec.lang === 'en' ? MAIN_PAGE[mk][1] : (I.L_(spec.lang).nav[mk] || MAIN_PAGE[mk][1])), 'main', 1);
      add('about', spec.person ? 'About me' : 'About us', 'about', 1);
      if (!legacy && /food|beauty|hospitality|events|property|creative|pets/.test(f)) add('gallery', 'Gallery', 'gallery', 0);
      if (!legacy && spec.sections.indexOf('pricing') >= 0) add('pricing', 'Pricing', 'pricing', 0);
      if (!/^(?:game|comingsoon)$/.test(t.id)) add('blog', 'Blog', 'blog', 0);
      if (!spec.person) add('reviews', 'Reviews', 'reviews', 0);
      add('faq', 'FAQ', 'faq', 0);
      if (!spec.person && /tech|professional|food|hospitality|trades|shop|fitness|beauty|education|health|auto/.test(f)) add('careers', 'Careers', 'careers', 0);
    }
    add('contact', spec.person ? 'Contact' : 'Contact', 'contact', 1);
    if (isShop(t)) add('cart', 'Cart', 'cart', 0, { util: 1 });
    add('privacy-policy', LEGAL.privacy, 'legal', 0, { legal: 'privacy' });
    if (!small) {
      add('terms', LEGAL.terms, 'legal', 0, { legal: 'terms' });
      if (isShop(t) || /food|beauty|fitness|health|education|hospitality|trades|auto|events|tech|professional|pets/.test(f)) add('refund-policy', isShop(t) ? LEGAL.refund : 'Cancellation & Refund Policy', 'legal', 0, { legal: 'refund' });
      if (isShop(t) || spec.wants.order) add('shipping-policy', isShop(t) ? LEGAL.shipping : 'Delivery Policy', 'legal', 0, { legal: 'shipping' });
      add('cookie-policy', LEGAL.cookies, 'legal', 0, { legal: 'cookies' });
      if (/health|professional|tech|education|fitness|personal|creative/.test(f) || t.id === 'blog') add('disclaimer', LEGAL.disclaimer, 'legal', 0, { legal: 'disclaimer' });
    }
    // show at most five pages in the main menu; the rest live in the footer
    var n = 0; pages.forEach(function (p) { if (p.nav) { n++; if (n > 5 && p.id !== 'contact') p.nav = 0; } });
    return { pages: pages };
  }
  function siteOf(spec) { return spec.site && spec.site.pages && spec.site.pages.length ? spec.site : autoSite(spec); }
  function homeSecs(spec) { return !spec.site && spec.pages && spec.pages.length > 1 ? spec.pages[0].secs : spec.sections; }
  function defaultSecs(spec, p) {
    var t = typeOf(spec), mk = t.m[0];
    switch (p.kind) {
      case 'home': return homeSecs(spec);
      case 'sections': return p.secs || [];
      case 'main': return (isShop(t) ? ['catalog'] : [mk + '*']).concat(spec.sections.indexOf('pricing') >= 0 && mk !== 'menu' ? ['pricing'] : [], mk === 'menu' || /beauty|fitness|health/.test(t.f) ? ['booking'] : [], ['cta']);
      case 'about': return ['story', 'values', 'team', 'timeline', 'stats', 'cta'];
      case 'gallery': return ['gallery*', 'cta'];
      case 'pricing': return ['pricing', 'faq'];
      case 'blog': return ['blog'];
      case 'reviews': return ['reviews', 'cta'];
      case 'faq': return ['faq*', 'cta'];
      case 'careers': return ['jobs', 'values'];
      case 'contact': return ['contact', 'hours', 'mapbox'];
      case 'cart': return ['cart'];
      case 'legal': return ['legal'];
      case 'custom': return ['custom-' + p.id];
    }
    return p.secs || [];
  }
  function secsOf(spec, p) { return p.kind === 'home' ? homeSecs(spec) : (p.secs || defaultSecs(spec, p)); }
  function materialize(spec) { // the tool calls this before the visitor edits pages
    if (spec.site && spec.site.pages) return spec;
    var s = autoSite(spec);
    if (spec.pages && spec.pages.length > 1) { spec.sections = spec.pages[0].secs.slice(); spec.pages = null; }
    spec.site = s; return spec;
  }

  // ---------- extra copy for inner pages ----------
  var VALUES = {
    food: [['Fresh every day', 'We cook from scratch each morning with ingredients from suppliers we know by name.'], ['Generous portions', 'Nobody leaves hungry. Honest food at honest prices.'], ['Warm welcome', 'Families, friends and solo diners are all treated like regulars.'], ['Clean kitchen', 'High hygiene standards, checked every single day.']],
    shop: [['Made to last', 'We choose materials and makers carefully, so what you buy stays with you for years.'], ['Fair prices', 'Clear pricing with no hidden fees at checkout.'], ['Easy returns', 'Changed your mind? Returns are simple and friendly.'], ['Real support', 'Questions answered by real people, usually within a day.']],
    tech: [['Customer obsessed', 'We build what our customers actually need, and we ship it fast.'], ['Security first', 'Your data is encrypted and never sold. Privacy is a feature, not an afterthought.'], ['Radical clarity', 'Simple pricing, clear docs and honest communication.'], ['Always improving', 'Small improvements every week, based on your feedback.']],
    def: [['Quality first', 'We never cut corners. Good materials, care and attention in everything we do.'], ['Honest advice', 'We tell you what you need, and what you do not.'], ['On time', 'We respect your time and keep our promises.'], ['Community', 'We are proud to be part of the neighbourhood and to give back.']]
  };
  var POSTS = {
    food: [['Behind the pass: a morning in our kitchen', 'Kitchen'], ['Five dishes our regulars order again and again', 'Menu'], ['How we choose our ingredients', 'Sourcing'], ['Planning a celebration? Here is how we can help', 'Events'], ['Our new seasonal specials', 'News'], ['The story behind our signature dish', 'Stories']],
    shop: [['How to choose the right size, every time', 'Guides'], ['Caring for your purchase so it lasts', 'Care'], ['Meet the makers behind our new collection', 'Stories'], ['Gift ideas for every budget', 'Gifts'], ['What is new this season', 'News'], ['Why we design for the long run', 'Values']],
    tech: [['Five ways teams save hours every week', 'Productivity'], ['What we shipped this month', 'Product'], ['A practical guide to getting started', 'Guides'], ['How we keep your data safe', 'Security'], ['Customer story: growing without the chaos', 'Customers'], ['Our roadmap for the year ahead', 'Company']],
    def: [['Five things to know before you book', 'Guides'], ['Answers to the questions we hear most', 'Tips'], ['A day in the life of our team', 'Team'], ['How we work with every client', 'Process'], ['What is new this season', 'News'], ['Customer story: a job well done', 'Stories']]
  };
  var JOBS = { food: [['Line cook', 'Full time'], ['Front of house team member', 'Part time'], ['Kitchen porter', 'Full time']], shop: [['Store assistant', 'Part time'], ['Customer care specialist', 'Full time'], ['Warehouse and packing', 'Full time']], tech: [['Senior software engineer', 'Full time · Remote'], ['Product designer', 'Full time · Hybrid'], ['Customer success manager', 'Full time']], def: [['Team member', 'Full time'], ['Customer service assistant', 'Part time'], ['Apprentice', 'Full time']] };
  function grp(t) { return /food/.test(t.f) ? 'food' : isShop(t) ? 'shop' : t.f === 'tech' ? 'tech' : 'def'; }
  function postsOf(ctx) {
    var t = ctx.t, c = ctx.c, n = ctx.spec.blogN || 6, list = POSTS[grp(t)], out = [], base = new Date(), item = (c.items[0] || {}).n || 'our work';
    if (ctx.spec.posts && ctx.spec.posts.length) return ctx.spec.posts;
    for (var i = 0; i < n; i++) {
      var p = list[i % list.length], d = new Date(base.getTime() - (i * 9 + 3) * 864e5);
      var title = p[0] + (i >= list.length ? ' (part ' + (Math.floor(i / list.length) + 1) + ')' : '');
      out.push({ slug: slug(title), title: title, cat: p[1], date: d.toISOString().slice(0, 10), mins: 3 + (i * 2) % 5,
        ex: 'A short read from the team at ' + c.name + ' about ' + p[1].toLowerCase() + ', with practical tips you can use straight away.',
        body: [c.name + ' has been ' + (c.city ? 'part of ' + c.city + ' ' : 'working with customers ') + 'for a while now, and one thing we have learned is that the details matter. In this post we share what goes on behind the scenes and why we do things the way we do.',
          'It starts with listening. Before anything else, we ask questions, take notes and make sure we understand what you actually need. Then we plan carefully, so there are no surprises later.',
          'A good example is ' + String(item).toLowerCase() + '. It is one of the things people ask us about most, so we put extra care into getting it right, every time.',
          'If you have a question about anything in this post, get in touch. We are always happy to help, and your questions often become our next article.'] });
    }
    return out;
  }
  function legalInfo(ctx) {
    var s = ctx.spec, L0 = s.legal || {}, t = ctx.t;
    return { name: ctx.c.name, email: ctx.email, country: s.country || (s.city ? s.city : ''), cur: s.currency || '$', days: L0.days || (isShop(t) ? 30 : 14), ship: L0.ship || (s.country ? s.country + ' and selected international destinations' : 'our country and selected international destinations'),
      shipDays: L0.shipDays || '2–5 business days', cancel: L0.cancel || 24, date: L0.date || new Date().toISOString().slice(0, 10), address: [s.address, s.city, s.country].filter(Boolean).join(', '), phone: s.phone, shop: isShop(t), age: L0.age || 16 };
  }
  // plain-language legal templates. [heading, paragraph or list]
  function legalDoc(kind, x) {
    var who = x.name, contact = 'email us at ' + x.email + (x.phone ? ' or call ' + x.phone : '');
    var D = {
      privacy: [['Who we are', who + ' ("we", "us") runs this website' + (x.address ? ' from ' + x.address : '') + '. This policy explains what personal information we collect, why, and the choices you have.'],
        ['What we collect', ['Information you give us, such as your name, email address, phone number and the content of messages you send through our forms or by email.', 'Order and booking details, such as the items or services you ask for and delivery address, if you place an order or booking request.', 'Basic technical information your browser sends, such as device type and pages visited, if analytics are enabled.']],
        ['How we use it', ['To answer your questions and provide the products or services you ask for.', 'To process orders, bookings, payments, refunds and deliveries.', 'To send updates you have agreed to receive. You can unsubscribe at any time.', 'To keep our website secure and improve it.']],
        ['Legal basis', 'We process personal information to perform a contract with you, to meet legal obligations, with your consent, or for our legitimate interests in running our business, as allowed by the law that applies to you.'],
        ['Sharing', 'We do not sell your personal information. We share it only with service providers who help us run the business (for example email, hosting, payment or delivery partners), under contracts that protect it, or when the law requires it.'],
        ['How long we keep it', 'We keep personal information only as long as needed for the purposes above, then delete or anonymise it. Records we must keep by law (such as invoices) are kept for the required period.'],
        ['Your rights', 'Depending on where you live, you can ask to access, correct, delete or export your information, or object to how we use it. To make a request, ' + contact + '. You can also complain to your local data protection authority.'],
        ['Children', 'Our website is not aimed at children under ' + x.age + ', and we do not knowingly collect their information.'],
        ['Changes', 'We may update this policy from time to time. The date at the top shows when it last changed.']],
      terms: [['Agreement', 'By using this website or buying from ' + who + ', you agree to these terms. If you do not agree, please do not use the website.'],
        ['Orders and bookings', 'Sending an order or booking request is an offer to buy. A contract is formed only when we confirm it. We may decline an order, for example if an item is unavailable or a price was shown in error.'],
        ['Prices and payment', 'Prices are shown in ' + x.cur + ' and include any taxes stated at checkout. Payment terms are confirmed with your order.'],
        ['Your responsibilities', ['Give accurate information when you contact or order from us.', 'Do not misuse the website, try to break its security, or copy its content without permission.']],
        ['Intellectual property', 'Text, images, logos and design on this website belong to ' + who + ' or our licensors. Photos are used under their licences.'],
        ['Liability', 'We take care to keep information accurate, but the website is provided "as is". To the extent the law allows, we are not liable for indirect or unforeseeable losses. Nothing in these terms limits rights you have as a consumer under the law.'],
        ['Governing law', 'These terms are governed by the laws of ' + (x.country || 'the country where we are based') + '. Disputes will be handled by the courts there, unless your local consumer law says otherwise.'],
        ['Contact', 'Questions about these terms? ' + cap(contact) + '.']],
      refund: [['Overview', x.shop ? 'We want you to love what you buy from ' + who + '. If something is not right, you can return it within ' + x.days + ' days of delivery.' : 'We understand plans change. This policy explains how cancellations and refunds work at ' + who + '.'],
        [x.shop ? 'Returns' : 'Cancellations', x.shop ? ['Items must be unused, in their original condition and packaging, with proof of purchase.', 'To start a return, ' + contact + ' with your order number.', 'Some items cannot be returned for hygiene or safety reasons (for example personalised or perishable goods). These are marked on the product page.'] : ['You can cancel or reschedule free of charge up to ' + x.cancel + ' hours before your appointment or service.', 'Late cancellations and missed appointments may be charged in full.', 'To cancel, ' + contact + '.']],
        ['Refunds', 'Once we receive and check your return' + (x.shop ? '' : ' or cancellation') + ', we will let you know if it is approved. Approved refunds are made to the original payment method within ' + x.days + ' days. Your bank may take a few extra days to show it.'],
        ['Damaged or wrong items', x.shop ? 'If your order arrives damaged or you received the wrong item, contact us within 48 hours with a photo and we will replace it or refund you in full, including delivery.' : 'If you are unhappy with a service, tell us within 7 days and we will do our best to put it right.'],
        ['Exchanges', x.shop ? 'Need a different size or colour? The fastest way is to return the item and place a new order.' : 'You can move a booking to another available date at no cost, subject to the notice period above.'],
        ['Your legal rights', 'This policy does not affect your statutory rights as a consumer.']],
      shipping: [['Where we deliver', 'We currently deliver to ' + x.ship + '. If your address is outside these areas, ' + contact + ' and we will check what is possible.'],
        ['Processing time', 'Orders are usually prepared within 1–2 business days. You will receive a confirmation when your order is on its way.'],
        ['Delivery times', 'Standard delivery normally takes ' + x.shipDays + ' after dispatch. Remote areas and international orders can take longer.'],
        ['Costs', 'Delivery costs are shown before you confirm your order. Any customs duties or import taxes for international orders are the buyer\'s responsibility.'],
        ['Tracking and problems', 'If your order has not arrived within the expected time, ' + contact + ' and we will track it down.']],
      cookies: [['What cookies are', 'Cookies and similar technologies (like local storage) are small files a website saves in your browser.'],
        ['What this website uses', ['Essential storage to remember your cart, your light or dark mode preference and your language. This stays on your device and is not used to track you.', 'Photos on this website are loaded from Unsplash\'s image servers, which may record standard technical information such as your IP address.', 'We do not use advertising cookies.']],
        ['Your choices', 'You can clear or block cookies and local storage in your browser settings. Essential features, like the cart, may not work without them.'],
        ['Contact', 'Questions? ' + cap(contact) + '.']],
      disclaimer: [['General information', 'The content on this website is for general information only. It is not professional advice for your specific situation.'],
        ['No guarantees', 'We try to keep information accurate and up to date, but we make no guarantees about its completeness or accuracy. Any action you take based on it is at your own risk.'],
        ['External links', 'Links to other websites are provided for convenience. We are not responsible for their content.'],
        ['Professional advice', 'For advice about your own circumstances, please speak to a qualified professional. In an emergency, contact your local emergency services.'],
        ['Contact', 'Questions? ' + cap(contact) + '.']]
    };
    return D[kind] || D.privacy;
  }

  // ---------- components ----------
  var LOGO_WORDS = ['Northpeak', 'Lumen', 'Fieldstone', 'Kinetic', 'Harborline', 'Orbitly', 'Meridian', 'Copperleaf', 'Brightwave', 'Tallwood'];
  var LOGO_SH = ['<circle cx="9" cy="9" r="7"/>', '<path d="M2 16 9 2l7 14z"/>', '<rect x="2" y="2" width="14" height="14" rx="4"/>', '<path d="M9 1l8 8-8 8-8-8z"/>', '<path d="M2 9a7 7 0 0 1 14 0v7H2z"/>'];
  function href(ctx, id) { if (id.charAt(0) === '#' && id.charAt(1) !== '/') return id; id = id.replace(/^#\/?/, ''); if (ctx.multi) return (id === '' || id === 'home' ? 'index' : id.replace(/\//g, '-')) + '.html'; return '#/' + (id === 'home' ? '' : id); }
  function pageHref(ctx, kind, fallback) { var p = ctx.pages.filter(function (x) { return x.kind === kind && !x.off; })[0]; return p ? href(ctx, p.id) : (fallback || href(ctx, 'contact')); }
  function H(ctx, title, sub, eb, cls) {
    var e = eb ? '<p class="eb">' + (ctx.D.S.eb === 'numbered' ? '<span class="num">' + String(++ctx.hn).padStart(2, '0') + '</span>' : '') + esc(eb) + '</p>' : '';
    return '<div class="sh' + (cls ? ' ' + cls : '') + '">' + e + '<h2 data-e="h">' + esc(title) + '</h2>' + (sub ? '<p class="lead">' + esc(sub) + '</p>' : '') + '</div>';
  }
  function B(label, h, cls) { return '<a class="btn' + (cls ? ' ' + cls : '') + '" href="' + esc(h) + '">' + esc(label) + (/arrow/.test(cls || '') || cls === 'link' ? icon('arrow', 'ic sm') : '') + '</a>'; }
  function stars(n) { var s = ''; for (var i = 0; i < 5; i++) s += '<svg class="star' + (i >= n ? ' off' : '') + '" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 14.9l-5.2 2.8 1-5.9L1.5 7.7l5.9-.8z"/></svg>'; return '<span class="stars" role="img" aria-label="' + n + ' out of 5 stars">' + s + '</span>'; }
  function logos(ctx, n) { var r = rng(ctx.D.seed ^ 77), w = shuffle(r, LOGO_WORDS).slice(0, n || 5); return '<ul class="logos" aria-label="Trusted by">' + w.map(function (x, i) { return '<li><svg viewBox="0 0 18 18" aria-hidden="true">' + LOGO_SH[(i + ctx.D.seed) % LOGO_SH.length] + '</svg>' + esc(x) + '</li>'; }).join('') + '</ul>'; }
  function avatars(ctx, n) { var s = '<span class="avs">'; for (var i = 0; i < n; i++) s += pic(ctx, 'av-' + i, 'person', 20 + i, '', 96, 1, { cls: 'av' }); return s + '</span>'; }
  function rating(ctx) { var n = 120 + (ctx.D.seed % 380); return '<p class="rating">' + avatars(ctx, 4) + '<span><b>' + esc(ctx.lang === 'en' ? (ctx.t.f === 'food' ? 'Loved by our regulars' : 'Join our happy customers') : ctx.c.name) + '</b><span>' + esc(ctx.lang === 'en' ? (ctx.spec.city ? 'Proudly serving ' + ctx.spec.city : 'Friendly service, every time') : '') + '</span></span></p>'; }
  function ctaHref(ctx) { var s = ctx.spec; if (homeSecs(s).indexOf('rsvp') >= 0) return '#rsvp'; if (isShop(ctx.t)) return pageHref(ctx, 'main'); if (s.wants.booking || /beauty|fitness|health/.test(ctx.t.f)) { var b = pageHref(ctx, 'main', null); return b + (ctx.multi ? '#booking' : ''); } return pageHref(ctx, 'contact'); }
  function annText(ctx) {
    var s = ctx.spec, t = ctx.t, c = ctx.c;
    if (isShop(t)) return (s.legal && s.legal.free ? s.legal.free : 'Free delivery on orders over ' + money(s.currency === '$' ? 50 : 5000, s.currency)) + ' · Easy ' + legalInfo(ctx).days + '-day returns';
    if (t.f === 'food') return s.wants.order || s.whatsapp ? 'Order online for pickup or delivery' + (s.whatsapp ? ' — WhatsApp us' : '') : 'Book your table for this weekend';
    if (s.date) return fmtDate(new Date(s.date.iso + 'T12:00:00'), ctx.lang) + (s.city ? ' · ' + s.city : '');
    if (t.f === 'tech') return 'New: see what we shipped this month →';
    if (s.hours) return 'Open ' + s.hours;
    return s.city ? 'Now welcoming new clients in ' + s.city : 'Now taking new bookings';
  }
  function annBar(ctx) {
    var v = ctx.D.v.ann; if (v >= 4 || ctx.lang !== 'en' && v >= 2) return '';
    var txt = esc(annText(ctx));
    if (v === 2) return '<div class="ann marq" role="note"><div class="mq"><span>' + txt + '</span><span aria-hidden="true">' + txt + '</span><span aria-hidden="true">' + txt + '</span><span aria-hidden="true">' + txt + '</span></div></div>';
    return '<div class="ann a' + v + '" role="note"><p>' + txt + '</p></div>';
  }
  function navHTML(ctx) {
    var v = ctx.D.v.nav, W = ctx.W, c = ctx.c, s = ctx.spec, shop = isShop(ctx.t);
    var items = ctx.pages.filter(function (p) { return p.nav && !p.off && !p.hidden; });
    var links = items.map(function (p) { return '<li><a href="' + href(ctx, p.id) + '" data-nav="' + esc(p.id) + '">' + esc(p.id === 'home' ? (W.nav.home || 'Home') : p.title) + '</a></li>'; }).join('');
    var ini = initials(c.name), sc = ctx.D.logo;
    var logo = '<a class="logo" href="' + href(ctx, 'home') + '"' + (sc !== 1 ? ' style="--lg:' + sc + '"' : '') + '>' + (s.logo ? '<img class="lgi" src="' + esc(ctx.assets[s.logo.slice(3)] || '') + '" alt="">' : '<span class="mark" aria-hidden="true">' + esc(ini) + '</span>') + '<span class="ln" data-e="name">' + esc(c.name) + '</span></a>';
    var cart = shop || ctx.hasCart ? '<a class="ib cartb" href="' + pageHref(ctx, 'cart') + '" aria-label="Cart">' + icon('bag') + '<span class="cc" data-cart-count hidden>0</span></a>' : '';
    var lang2 = s.lang2 ? '<button class="ib lgt" type="button" data-lang-toggle aria-label="Language">' + esc((s.lang2 || '').toUpperCase()) + '</button>' : '';
    var tools = '<div class="tools">' + (v === 2 ? '' : B(c.cta, ctaHref(ctx), 'sm hcta')) + lang2 + cart + '<button class="ib" id="tt" type="button" aria-pressed="false" aria-label="' + esc(W.m.toggle) + '"><span class="i-sun">' + icon('sun') + '</span><span class="i-moon">' + icon('moon') + '</span></button><button class="ib mb" id="mb" type="button" aria-expanded="false" aria-controls="nav" aria-label="' + esc(W.m.menuOpen) + '">' + icon('menu') + '</button></div>';
    var util = v === 4 ? '<div class="util"><div class="wrap"><span>' + (s.phone ? icon('phone', 'ic sm') + esc(s.phone) : icon('mail', 'ic sm') + esc(ctx.email)) + '</span><span>' + (s.city ? icon('pin', 'ic sm') + esc(s.city) : '') + (s.hours ? ' · ' + esc(s.hours) : '') + '</span></div></div>' : '';
    return util + '<header class="hdr n' + v + '"><div class="wrap nav">' + logo + '<nav id="nav" aria-label="Main"><ul>' + links + '</ul></nav>' + tools + '</div></header>';
  }

  // HTML/CSS product mockups for software and apps
  function browserMock(ctx) {
    var c = ctx.c, r = rng(ctx.D.seed ^ 5), pts = [];
    for (var i = 0; i < 12; i++) pts.push((i * 30) + ',' + Math.round(70 - 12 - i * 3.4 - r() * 16));
    var rows = ['Acme order #1042', 'Weekly report', 'New signup', 'Invoice paid'].map(function (x, i) { return '<li><span class="dot d' + i + '"></span>' + esc(x) + '<b>' + ['$1,240', '12 pages', 'Today', '$380'][i] + '</b></li>'; }).join('');
    return '<div class="mock br" aria-hidden="true"><div class="bar"><i></i><i></i><i></i><span>app.' + esc(slug(c.name)) + '.com</span></div><div class="mb2"><aside><b>' + esc(initials(c.name)) + '</b><i></i><i></i><i></i><i></i></aside><div class="mc"><div class="kpis"><div><small>Revenue</small><b>$48.2k</b><em>+12%</em></div><div><small>Users</small><b>3,912</b><em>+8%</em></div><div><small>Uptime</small><b>99.9%</b><em>30d</em></div></div><div class="chart"><svg viewBox="0 0 330 70" preserveAspectRatio="none"><polyline points="' + pts.join(' ') + '"/><polygon points="0,70 ' + pts.join(' ') + ' 330,70"/></svg></div><ul class="rows">' + rows + '</ul></div></div></div>';
  }
  function phoneMock(ctx, alt) {
    var c = ctx.c, it = c.items.slice(0, 3);
    return '<div class="mock ph' + (alt ? ' alt' : '') + '" aria-hidden="true"><div class="scr"><div class="sb"><span>9:41</span><span>●●●</span></div><div class="ah"><b>' + esc(c.name) + '</b><span class="mk">' + esc(initials(c.name)) + '</span></div><div class="hcard"><small>Today</small><b>' + esc(it[0] ? it[0].n : 'Welcome back') + '</b><span class="pbar"><i style="width:68%"></i></span></div>' + it.map(function (x, i) { return '<div class="li"><span class="ico">' + icon(['check', 'star', 'clock'][i]) + '</span><div><b>' + esc(x.n) + '</b><small>' + esc((x.p || x.meta || '').toString()) + '</small></div></div>'; }).join('') + '<div class="tb"><i></i><i></i><i></i><i></i></div></div></div>';
  }
  function heroMedia(ctx, kind) {
    var t = ctx.t, c = ctx.c;
    if ((APP_TYPES.test(t.id) || t.f === 'tech') && kind !== 'photo') return t.id === 'app' || t.id === 'game' ? phoneMock(ctx) : browserMock(ctx);
    return pic(ctx, 'hero-0', 'hero', 0, c.heroTitle, 1200, 0.8, { eager: 1, cls: 'ph-' + ctx.D.ph });
  }
  function floatCard(ctx) {
    var s = ctx.spec, t = ctx.t;
    var txt = isShop(t) ? ['Free delivery', 'On orders over ' + money(s.currency === '$' ? 50 : 5000, s.currency)] : t.f === 'food' ? ['Open today', s.hours || '11:00 – 22:00'] : t.f === 'tech' ? ['Set up in minutes', 'no credit card needed'] : s.date ? ['Save the date', fmtDate(new Date(s.date.iso + 'T12:00:00'), ctx.lang)] : s.city ? ['Local & friendly', s.city] : ['Friendly service', 'here to help'];
    return '<div class="fcard"><span class="ico">' + icon(isShop(t) ? 'box' : t.f === 'food' ? 'clock' : t.f === 'tech' ? 'bolt' : s.date ? 'calendar' : s.city ? 'pin' : 'heart') + '</span><div><b>' + esc(txt[0]) + '</b><small>' + esc(txt[1]) + '</small></div></div>';
  }
  function heroHTML(ctx) {
    var s = ctx.spec, c = ctx.c, W = ctx.W, D = ctx.D, h = D.hero, t = ctx.t;
    var meta = [s.city ? icon('pin', 'ic sm') + esc(s.city + (s.country && s.country !== s.city ? ', ' + s.country : '')) : '', s.date ? icon('calendar', 'ic sm') + esc(fmtDate(new Date(s.date.iso + 'T12:00:00'), ctx.lang)) : ''].filter(Boolean);
    var badge = '<p class="hb">' + (meta.length ? meta.join(' <span class="sep">·</span> ') : esc(ctx.lang === 'en' ? (t.f === 'tech' ? 'New · Built for modern teams' : isShop(t) ? 'New collection is here' : 'Welcome to ' + c.name) : c.name)) + '</p>';
    var b2 = s.phone && !isShop(t) ? '<a class="btn ghost" href="tel:' + esc(s.phone.replace(/[^\d+]/g, '')) + '">' + icon('phone', 'ic sm') + esc(W.b.call) + '</a>' : B(isShop(t) ? 'Shop all' : W.b.more, isShop(t) ? pageHref(ctx, 'main') : pageHref(ctx, 'about'), 'ghost');
    var trust = t.f === 'tech' || (t.f === 'professional' && t.id !== 'lawfirm') ? '<div class="trust"><small>' + esc(ctx.lang === 'en' ? 'Trusted by teams at' : '') + '</small>' + logos(ctx, 5) + '</div>' : rating(ctx);
    var text = '<div class="ht">' + badge + '<h1 data-e="h1">' + esc(c.heroTitle) + '</h1><p class="lead" data-e="sub">' + esc(c.heroSub) + '</p><div class="btns">' + B(c.cta, ctaHref(ctx), 'lg') + b2 + '</div>' + trust + '</div>';
    var out;
    switch (h) {
      case 'center': out = '<div class="wrap hc">' + text + '</div><div class="wrap hm">' + (t.f === 'tech' ? heroMedia(ctx) : '<div class="strip3">' + [0, 1, 2].map(function (i) { return pic(ctx, 'hero-' + i, i === 1 ? 'hero' : 'gal', i, c.gallery[i] || c.name, 800, 1.1, { eager: 1, cls: 'ph-' + D.ph }); }).join('') + '</div>') + '</div>'; break;
      case 'full': out = '<div class="hbg">' + pic(ctx, 'hero-0', 'hero', 0, c.heroTitle, 1800, 0.62, { eager: 1, sizes: '100vw' }) + '</div><div class="wrap">' + text + '</div>'; break;
      case 'left': out = '<div class="wrap">' + badge + '<h1 class="mega" data-e="h1">' + esc(c.heroTitle) + '</h1><div class="lrow"><div><p class="lead" data-e="sub">' + esc(c.heroSub) + '</p><div class="btns">' + B(c.cta, ctaHref(ctx), 'lg') + b2 + '</div>' + trust + '</div>' + heroMedia(ctx) + '</div></div>'; break;
      case 'bento': out = '<div class="wrap bgrid"><div class="bt t1">' + text + '</div><div class="bt t2">' + heroMedia(ctx) + '</div><div class="bt t3">' + pic(ctx, 'hero-1', 'gal', 1, c.gallery[1] || '', 600, 0.75, { eager: 1 }) + '</div><div class="bt t4"><b class="big">' + esc((c.stats[0] || ['4.9'])[0]) + '</b><span>' + esc((c.stats[0] || ['', 'rating'])[1]) + '</span></div><div class="bt t5">' + stars(5) + '<p>“' + esc(c.reviews[0]) + '”</p><small>— ' + esc(c.reviewers[0]) + '</small></div></div>'; break;
      case 'mesh': out = '<div class="meshbg" aria-hidden="true"></div><div class="wrap hc">' + text + '</div><div class="wrap hm">' + (t.f === 'tech' || APP_TYPES.test(t.id) ? browserMock(ctx) : pic(ctx, 'hero-0', 'hero', 0, c.heroTitle, 1400, 0.5, { eager: 1, cls: 'wide' })) + '</div>'; break;
      case 'phone': out = '<div class="wrap two hsp">' + text + '<div class="phones">' + phoneMock(ctx) + phoneMock(ctx, 1) + '</div></div>'; break;
      case 'collage': out = '<div class="wrap two hsp">' + text + '<div class="coll">' + [0, 1, 2].map(function (i) { return pic(ctx, 'hero-' + i, i ? 'gal' : 'hero', i, c.gallery[i] || c.name, 700, i === 0 ? 1.2 : 0.9, { eager: 1, cls: 'c' + i }); }).join('') + floatCard(ctx) + '</div></div>'; break;
      case 'halves': out = '<div class="halves"><div class="hl">' + text + '</div><div class="hr">' + heroMedia(ctx, 'photo') + '</div></div>'; break;
      default: out = '<div class="wrap two hsp">' + text + '<div class="hmed">' + heroMedia(ctx) + floatCard(ctx) + '</div></div>';
    }
    return '<section class="hero h-' + h + '" id="top" data-sec="hero">' + out + '</section>';
  }

  // ---------- money, payment links and ordering ----------
  function safeUrl(u) { u = String(u || '').trim(); return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; }
  function payLink(ctx, name) { var p = ctx.spec.pay || {}; return safeUrl((p.items || {})[name]) || safeUrl(p.def); }
  function priceNum(p) { var m = String(p || '').replace(/,/g, '').match(/\d+(?:\.\d+)?/); return m ? +m[0] : 0; }
  function orderMsg(ctx, name) { return (ctx.lang === 'en' ? 'Hello! I would like to order: ' : ctx.W.m.whatsappHello + ' ') + name; }
  function buyBtn(ctx, x, label, cls) {
    var pl = payLink(ctx, x.n);
    if (pl) return '<a class="btn ' + (cls || 'sm') + '" href="' + esc(pl) + '" target="_blank" rel="noopener">' + esc(label || 'Buy now') + '</a>';
    if (ctx.cart) return '<button class="btn ' + (cls || 'sm') + '" type="button" data-add="' + esc(x.n) + '" data-price="' + priceNum(x.p) + '" data-label="' + esc(x.p || '') + '">' + icon('bag', 'ic sm') + esc(label || (ctx.lang === 'en' ? 'Add to cart' : ctx.W.b.order)) + '</button>';
    var s = ctx.spec, h = s.whatsapp ? 'https://wa.me/' + waNumber(s.whatsapp, s.cc) + '?text=' + encodeURIComponent(orderMsg(ctx, x.n)) : 'mailto:' + ctx.email + '?subject=' + encodeURIComponent((ctx.lang === 'en' ? 'Enquiry: ' : '') + x.n);
    return '<a class="btn ' + (cls || 'sm') + '" href="' + esc(h) + '"' + (s.whatsapp ? ' target="_blank" rel="noopener"' : '') + '>' + esc(label || ctx.W.b.contact) + '</a>';
  }
  var CATS = [['Drinks', /coffee|latte|tea|chai|juice|shake|smoothie|soda|lemonade|espresso|cappuccino|drink|water|mocktail|lassi/i], ['Desserts', /cake|dessert|ice cream|brownie|pie|tart|pudding|kheer|gulab|cookie|sweet|waffle|pancake/i], ['Starters', /salad|soup|starter|bread|flatbread|fries|samosa|dip|wings|bites/i]];
  function catOf(ctx, x, i) {
    if (x.cat) return x.cat;
    if (ctx.t.m[0] === 'menu') { for (var k = 0; k < CATS.length; k++) if (CATS[k][1].test(x.n + ' ' + (x.d || ''))) return CATS[k][0]; return 'Mains'; }
    var w = (x.n || '').split(/\s+/); return w.length > 1 ? cap(w[w.length - 1].toLowerCase()) : 'All';
  }
  function filterBar(ctx, cats, search) {
    var u = uniq(cats); if (u.length < 2 && !search) return '';
    return '<div class="fbar" data-filter>' + (search ? '<label class="srch">' + icon('star', 'ic sm') + '<span class="sr">Search</span><input type="search" placeholder="' + esc(ctx.lang === 'en' ? 'Search…' : '…') + '" data-q></label>' : '') + (u.length > 1 ? '<div class="chips" role="tablist">' + ['All'].concat(u).map(function (c0, i) { return '<button type="button" role="tab" aria-selected="' + (i === 0) + '" data-cat="' + esc(i ? c0 : '') + '">' + esc(c0) + '</button>'; }).join('') + '</div>' : '') + (search ? '<select data-sort aria-label="Sort"><option value="">Featured</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option><option value="az">Name A–Z</option></select>' : '') + '</div>';
  }
  function prodCard(ctx, x, j, big) {
    var r = rng(ctx.D.seed + j), badge = j === 0 ? 'Bestseller' : j === 2 ? 'New' : j === 4 ? 'Sale' : '', pn = priceNum(x.p), cmp = badge === 'Sale' && pn ? money(Math.round(pn * 1.25), ctx.spec.currency) : '';
    var link = ctx.detail ? href(ctx, 'p/' + slug(x.n)) : '';
    var inner = pic(ctx, 'p-' + slug(x.n), 'prod', j, x.n, big ? 900 : 600, ctx.D.v.prod === 3 ? 0.8 : 1.15, { hint: x.n, sizes: '(max-width: 760px) 50vw, 25vw' });
    return '<article class="pc" data-item data-name="' + esc(x.n.toLowerCase()) + '" data-cat="' + esc(catOf(ctx, x, j)) + '" data-p="' + pn + '"><div class="pm">' + (link ? '<a href="' + link + '" tabindex="-1" aria-hidden="true">' + inner + '</a>' : inner) + (badge && ctx.lang === 'en' ? '<span class="tag' + (badge === 'Sale' ? ' sale' : '') + '">' + badge + '</span>' : '') + '<div class="qa">' + buyBtn(ctx, x, ctx.cart ? (ctx.lang === 'en' ? 'Quick add' : '+') : null) + '</div></div><div class="pb"><h3>' + (link ? '<a href="' + link + '">' + esc(x.n) + '</a>' : esc(x.n)) + '</h3>' + (x.d && (big || ctx.D.v.prod === 3) ? '<p>' + esc(x.d) + '</p>' : '') + '<p class="pp"><b>' + esc(x.p || '') + '</b>' + (cmp ? '<s>' + esc(cmp) + '</s>' : '') + '<span class="rv">' + stars(5) + '<small>(' + (12 + Math.floor(r() * 180)) + ')</small></span></p></div></article>';
  }
  function prodGrid(ctx, list, full) {
    var v = ctx.D.v.prod, cls = ['g4', 'g3 lg', 'scroller', 'g2 rowp', 'feat', 'g3 over'][v];
    var bar = full ? filterBar(ctx, list.map(function (x, i) { return catOf(ctx, x, i); }), true) : '';
    return bar + '<div class="pgrid ' + cls + '" data-list>' + list.map(function (x, j) { return prodCard(ctx, x, j, v === 4 && j === 0); }).join('') + '</div>' + (full ? '<p class="empty" hidden>' + esc(ctx.lang === 'en' ? 'Nothing matches your search.' : '—') + '</p>' : '');
  }
  function menuList(ctx, list, full) {
    var v = ctx.D.v.prod % 3, cats = list.map(function (x, i) { return catOf(ctx, x, i); });
    var bar = filterBar(ctx, cats, false), s = ctx.spec;
    var body = list.map(function (x, j) {
      var add = ctx.cart ? buyBtn(ctx, x, '+', 'sm add') : '';
      if (v === 1) return '<article class="mc2" data-item data-cat="' + esc(cats[j]) + '">' + pic(ctx, 'm-' + slug(x.n), 'prod', j, x.n, 500, 0.75, { hint: x.n }) + '<div><div class="mr"><h3>' + esc(x.n) + '</h3><b class="price">' + esc(x.p || '') + '</b></div>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + add + '</div></article>';
      if (v === 2) return '<article class="mi thumb" data-item data-cat="' + esc(cats[j]) + '">' + pic(ctx, 'm-' + slug(x.n), 'prod', j, x.n, 200, 1, { hint: x.n, cls: 'th' }) + '<div><div class="mr"><h3>' + esc(x.n) + '</h3><span class="dots" aria-hidden="true"></span><b class="price">' + esc(x.p || '') + '</b></div>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + '</div>' + add + '</article>';
      return '<article class="mi" data-item data-cat="' + esc(cats[j]) + '"><div><div class="mr"><h3>' + esc(x.n) + '</h3><span class="dots" aria-hidden="true"></span><b class="price">' + esc(x.p || '') + '</b></div>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + '</div>' + add + '</article>';
    }).join('');
    var order = !ctx.cart && (s.wants.order || s.whatsapp) ? '<p class="center">' + buyBtn(ctx, { n: '' }, ctx.lang === 'en' ? 'Order now' : ctx.W.b.order, 'lg') + '</p>' : '';
    return bar + '<div class="menu m' + v + '" data-list>' + body + '</div>' + order;
  }
  function svcList(ctx, list, kind) {
    var v = ctx.D.v.feat, t = ctx.t, c = ctx.c;
    var ic = function (j) { return icon(j === 0 ? t.i : ['star', 'check', 'heart', 'shield', 'clock', 'sparkle', 'tag', 'leaf'][j % 8]); };
    var price = function (x) { return x.p ? '<p class="price">' + esc(x.p) + '</p>' : ''; };
    var book = function (x) { return ctx.bookable ? '<a class="more" href="' + esc(ctx.bookHref) + '" data-book-pick="' + esc(x.n) + '">' + esc(ctx.W.b.book || 'Book') + icon('arrow', 'ic sm') + '</a>' : ''; };
    switch (v) {
      case 1: return '<div class="grid g3 imgc">' + list.map(function (x, j) { return '<article class="card"><div class="cm">' + pic(ctx, 's-' + j, 'gal', j + 3, x.n, 700, 0.7, { hint: x.n }) + '</div><div class="cb"><h3>' + esc(x.n) + '</h3>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + price(x) + book(x) + '</div></article>'; }).join('') + '</div>';
      case 2: return '<ol class="nlist">' + list.map(function (x, j) { return '<li><span class="n">' + String(j + 1).padStart(2, '0') + '</span><div><h3>' + esc(x.n) + '</h3>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + '</div>' + (x.p ? '<b class="price">' + esc(x.p) + '</b>' : '') + '</li>'; }).join('') + '</ol>';
      case 3: return '<div class="zig">' + list.slice(0, 4).map(function (x, j) { return '<article class="zr">' + pic(ctx, 's-' + j, 'gal', j + 3, x.n, 900, 0.7, { hint: x.n, cls: 'ph-' + ctx.D.ph }) + '<div><p class="eb">' + String(j + 1).padStart(2, '0') + '</p><h3>' + esc(x.n) + '</h3>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + price(x) + book(x) + '</div></article>'; }).join('') + '</div>' + (list.length > 4 ? '<div class="grid g3">' + list.slice(4).map(function (x, j) { return '<article class="card svc"><span class="ico">' + ic(j + 4) + '</span><h3>' + esc(x.n) + '</h3>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + price(x) + '</article>'; }).join('') + '</div>' : '');
      case 4: return '<div class="bento">' + list.map(function (x, j) { return '<article class="card svc b' + j + '">' + (j === 0 ? '<div class="cm">' + pic(ctx, 's-0', 'gal', 3, x.n, 900, 0.6, { hint: x.n }) + '</div>' : '<span class="ico">' + ic(j) + '</span>') + '<h3>' + esc(x.n) + '</h3>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + price(x) + '</article>'; }).join('') + '</div>';
      case 5: return '<div class="dl">' + list.map(function (x, j) { return '<details' + (j === 0 ? ' open' : '') + '><summary><span>' + esc(x.n) + '</span>' + (x.p ? '<b class="price">' + esc(x.p) + '</b>' : '') + '</summary>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + book(x) + '</details>'; }).join('') + '</div>';
    }
    return '<div class="grid g3">' + list.map(function (x, j) { return '<article class="card svc"><span class="ico">' + ic(j) + '</span><h3>' + esc(x.n) + '</h3>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + price(x) + book(x) + '</article>'; }).join('') + '</div>';
  }
  function galGrid(ctx, n, full) {
    var v = ctx.D.v.gal, c = ctx.c, caps = c.gallery.concat(c.gallery).slice(0, n);
    var cls = ['masonry', 'ugrid', 'feature', 'scroller', 'polar', 'strip'][v];
    return '<div class="gal ' + cls + '" data-lightbox>' + caps.map(function (g, j) { var ratio = v === 0 ? [1.25, 0.8, 1, 0.75, 1.3, 0.9][j % 6] : v === 5 ? 1.3 : v === 2 && j === 0 ? 0.75 : 0.8; return '<figure><button type="button" class="lb" aria-label="' + esc(g) + '">' + pic(ctx, 'g-' + j, 'gal', j, g, v === 2 && j === 0 ? 1200 : 700, ratio, {}) + '</button><figcaption>' + esc(g) + '</figcaption></figure>'; }).join('') + '</div>';
  }
  var MORE_Q = ['Absolutely brilliant from start to finish. Friendly, professional and great value. I have already recommended {name} to friends.', 'You can tell they really care about the details. Everything was exactly as promised, and a little better.', 'Fast, reliable and easy to deal with. Five stars without hesitation.'];
  function reviewsOf(ctx) { var c = ctx.c, q = c.reviews.concat(ctx.lang === 'en' ? MORE_Q.map(function (x) { return fill(x, c); }) : []); var n = ['Leah P.', 'Daniel K.', 'Mei W.']; return q.map(function (x, i) { return { q: x, who: c.reviewers[i] || n[i - 3] || 'Guest' }; }); }
  function quoteCard(ctx, r0, j) { return '<figure class="card quote">' + stars(5) + '<blockquote>' + esc(r0.q) + '</blockquote><figcaption>' + pic(ctx, 'rv-' + j, 'person', 40 + j, '', 96, 1, { cls: 'av' }) + '<span><b>' + esc(r0.who) + '</b><small>' + esc(ctx.lang === 'en' ? 'Verified customer' : '') + '</small></span></figcaption></figure>'; }
  function testimonials(ctx, full) {
    var v = full ? 4 : ctx.D.v.test, rv = reviewsOf(ctx), W = ctx.W;
    if (v === 1) return '<div class="slider" data-slider><div class="track">' + rv.map(function (r0, j) { return '<figure class="slide" aria-roledescription="slide"><blockquote>' + esc(r0.q) + '</blockquote><figcaption>' + pic(ctx, 'rv-' + j, 'person', 40 + j, '', 96, 1, { cls: 'av' }) + '<b>' + esc(r0.who) + '</b>' + stars(5) + '</figcaption></figure>'; }).join('') + '</div><div class="sctl"><button type="button" class="ib" data-prev aria-label="Previous">' + icon('arrow', 'ic flip') + '</button><span class="dots" data-dots></span><button type="button" class="ib" data-next aria-label="Next">' + icon('arrow') + '</button></div></div>';
    if (v === 2) return '<figure class="bigq"><div class="bqp">' + pic(ctx, 'rv-0', 'person', 40, '', 400, 1.1, {}) + '</div><div>' + stars(5) + '<blockquote>' + esc(rv[0].q) + '</blockquote><figcaption><b>' + esc(rv[0].who) + '</b></figcaption></div></figure>';
    if (v === 3) return '<div class="wall">' + rv.map(function (r0, j) { return quoteCard(ctx, r0, j); }).join('') + '</div>';
    if (v === 4) return '<div class="rsum"><div class="card score"><b>' + stars(5) + '</b><small>' + esc(ctx.lang === 'en' ? 'What our customers say about ' + ctx.c.name : '') + '</small></div><div class="wall">' + rv.slice(0, full ? 6 : 4).map(function (r0, j) { return quoteCard(ctx, r0, j); }).join('') + '</div></div>';
    if (v === 5) return '<div class="marq qm"><div class="mq">' + rv.concat(rv).map(function (r0, j) { return '<figure class="card quote sm"' + (j >= rv.length ? ' aria-hidden="true"' : '') + '>' + stars(5) + '<blockquote>' + esc(r0.q) + '</blockquote><figcaption><b>' + esc(r0.who) + '</b></figcaption></figure>'; }).join('') + '</div></div>';
    return '<div class="grid g3">' + rv.slice(0, 3).map(function (r0, j) { return quoteCard(ctx, r0, j); }).join('') + '</div>';
  }
  function plans(ctx) {
    var v = ctx.D.v.price, c = ctx.c, W = ctx.W, monthly = c.plans.some(function (p) { return p.per; });
    var amt = function (p) { var n = priceNum(p.p), y = n ? money(n * 10, ctx.spec.currency) : p.p; return '<p class="amt"><b data-m="' + esc(p.p) + '" data-y="' + esc(y) + '">' + esc(p.p) + '</b><span data-pm="' + esc(p.per) + '" data-py="' + esc(p.per ? (ctx.lang === 'en' ? '/year' : '') : '') + '">' + esc(p.per) + '</span></p>'; };
    var tog = monthly ? '<div class="ptog" data-ptog role="group" aria-label="Billing"><button type="button" aria-pressed="true" data-bill="m">' + esc(ctx.lang === 'en' ? 'Monthly' : '1') + '</button><button type="button" aria-pressed="false" data-bill="y">' + esc(ctx.lang === 'en' ? 'Yearly · 2 months free' : '12') + '</button></div>' : '';
    var cta = function (p) { var pl = payLink(ctx, p.n); return pl ? '<a class="btn' + (p.hot ? '' : ' ghost') + '" href="' + esc(pl) + '" target="_blank" rel="noopener">' + esc(W.b.choose) + '</a>' : B(W.b.choose, href(ctx, 'contact'), p.hot ? '' : 'ghost'); };
    if (v === 1) return tog + '<div class="tblw"><table class="cmp"><thead><tr><th scope="col"></th>' + c.plans.map(function (p) { return '<th scope="col">' + esc(p.n) + amt(p) + '</th>'; }).join('') + '</tr></thead><tbody>' + uniq([].concat.apply([], c.plans.map(function (p) { return p.f; }))).map(function (f) { return '<tr><th scope="row">' + esc(f) + '</th>' + c.plans.map(function (p) { return '<td>' + (p.f.indexOf(f) >= 0 ? icon('check', 'ic ok') : '<span aria-label="no">—</span>') + '</td>'; }).join('') + '</tr>'; }).join('') + '<tr><td></td>' + c.plans.map(function (p) { return '<td>' + cta(p) + '</td>'; }).join('') + '</tr></tbody></table></div>';
    if (v === 2) return tog + '<div class="prow">' + c.plans.map(function (p) { return '<article class="card plan row' + (p.hot ? ' hot' : '') + '"><div><h3>' + esc(p.n) + '</h3><p>' + esc(p.f.slice(0, 3).join(' · ')) + '</p></div>' + amt(p) + cta(p) + '</article>'; }).join('') + '</div>';
    return tog + '<div class="grid g3 plans pv' + v + '">' + c.plans.map(function (p) { return '<article class="card plan' + (p.hot ? ' hot' : '') + '">' + (p.hot ? '<span class="badge">' + esc(W.m.popular) + '</span>' : '') + '<h3>' + esc(p.n) + '</h3>' + amt(p) + '<ul>' + p.f.map(function (f) { return '<li>' + icon('check', 'ic sm') + esc(f) + '</li>'; }).join('') + '</ul>' + cta(p) + '</article>'; }).join('') + '</div>';
  }
  function statsHTML(ctx) { var c = ctx.c, v = ctx.D.v.stats; return '<div class="stats sv' + v + '">' + c.stats.concat(v === 1 || v === 4 ? [['24/7', ctx.lang === 'en' ? 'friendly support' : '']] : []).map(function (s, i) { var m = /^([^\d]*)([\d.,]+)(.*)$/.exec(s[0]); return '<div>' + (v === 4 ? '<span class="ico">' + icon(['star', 'users', 'heart', 'clock'][i % 4]) + '</span>' : '') + '<b' + (m ? ' data-count="' + esc(m[2].replace(/,/g, '')) + '" data-pre="' + esc(m[1]) + '" data-suf="' + esc(m[3]) + '"' : '') + '>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span></div>'; }).join('') + '</div>'; }
  function teamHTML(ctx, full) {
    var v = ctx.D.v.team, c = ctx.c, list = c.team.slice();
    if (full && ctx.lang === 'en') list = list.concat([['Jordan Blake', 'Operations'], ['Nadia Hassan', 'Customer care']]);
    var cls = ['tc', 'tround', 'trows', 'tover', 'thz', 'tmin'][v];
    return '<div class="team ' + cls + '">' + list.map(function (m, j) { return '<figure class="mem">' + (v === 5 ? '' : pic(ctx, 'tm-' + j, 'person', 10 + j, m[0], 500, v === 1 ? 1 : 1.2, { cls: v === 1 ? 'av' : '' })) + '<figcaption><b>' + esc(m[0]) + '</b><span>' + esc(m[1]) + '</span></figcaption></figure>'; }).join('') + '</div>';
  }
  function faqHTML(ctx, full) {
    var v = full ? 4 : ctx.D.v.faq, c = ctx.c, q = c.faq;
    var acc = function (list, start) { return list.map(function (x, j) { return '<details' + (j === 0 && v !== 3 ? ' open' : '') + ' data-item data-name="' + esc((x[0] + ' ' + x[1]).toLowerCase()) + '"><summary>' + (v === 5 ? '<span class="n">' + ((start || 0) + j + 1) + '</span>' : '') + esc(x[0]) + '</summary><p>' + esc(x[1]) + '</p></details>'; }).join(''); };
    if (v === 1) { var h = Math.ceil(q.length / 2); return '<div class="faq two">' + '<div>' + acc(q.slice(0, h)) + '</div><div>' + acc(q.slice(h), h) + '</div></div>'; }
    if (v === 3) return '<dl class="qgrid">' + q.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>';
    if (v === 4) return '<div data-filter><label class="srch wide">' + icon('star', 'ic sm') + '<span class="sr">Search questions</span><input type="search" data-q placeholder="' + esc(ctx.lang === 'en' ? 'Search questions…' : '…') + '"></label></div><div class="faq" data-list>' + acc(q) + '</div><p class="empty" hidden>' + esc(ctx.lang === 'en' ? 'No matching questions. Ask us directly.' : '—') + '</p>';
    return '<div class="faq">' + acc(q) + '</div>';
  }
  function hoursRows(ctx) { var s = ctx.spec, c = ctx.c, W = ctx.W; if (s.hours && /\n/.test(s.hours)) return s.hours.split(/\n/).filter(function (l) { return l.trim(); }).slice(0, 14).map(function (l) { var m = /^(.*?\S)\s*(?:[:=|]\s+|\s[–—-]\s|\t)(.+)$/.exec(l.trim()); return m ? [m[1], m[2], null] : [l.trim(), '', null]; }); return s.hours ? [[W.everyday, s.hours, null]] : c.hours.map(function (x) { return [W.days[x[0]] + (x[1] !== x[0] ? ' – ' + W.days[x[1]] : ''), x[2] ? x[2] + ' – ' + x[3] : W.closed, x]; }); }
  function hoursHTML(ctx) { var s = ctx.spec, c = ctx.c; var data = s.hours ? '' : ' data-hours="' + esc(JSON.stringify(c.hours)) + '"'; return '<div class="card hrs"' + data + '><p class="open-now" hidden></p><table><tbody>' + hoursRows(ctx).map(function (r0) { return '<tr><th scope="row">' + esc(r0[0]) + '</th><td>' + esc(r0[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>'; }
  function mapEmbed(ctx) {
    var s = ctx.spec, place = [s.address, s.city, s.country].filter(Boolean).join(', ');
    if (!place || s.noMap) return '';
    var q = encodeURIComponent(ctx.c.name + ', ' + place);
    return '<div class="map"><iframe title="' + esc('Map: ' + place) + '" src="https://www.google.com/maps?q=' + q + '&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div><p><a class="more" href="https://www.google.com/maps/dir/?api=1&amp;destination=' + q + '" target="_blank" rel="noopener">' + esc(ctx.W.b.directions || 'Get directions') + icon('arrow', 'ic sm') + '</a></p>';
  }
  function formHTML(ctx, kind) {
    ctx.forms = (ctx.forms || 0) + 1; // a form can appear on several pages of the one file: ids stay unique
    var W = ctx.W, c = ctx.c, s = ctx.spec, f = kind + (ctx.forms > 1 ? ctx.forms : ''), subj = kind === 'rsvp' ? 'RSVP – ' + c.name : (W.m.inquiry || 'Enquiry') + ' – ' + c.name;
    var o = '<form class="cf card" data-mailform="' + esc(ctx.email) + '" data-subject="' + esc(subj) + '" action="mailto:' + esc(ctx.email) + '?subject=' + encodeURIComponent(subj) + '" method="post" enctype="text/plain">';
    o += '<div class="fr2"><div class="fr"><label for="' + f + '-name">' + esc(W.f.name) + '</label><input id="' + f + '-name" name="name" required autocomplete="name"></div><div class="fr"><label for="' + f + '-email">' + esc(W.f.email) + '</label><input id="' + f + '-email" name="email" type="email" required autocomplete="email"></div></div>';
    if (kind === 'rsvp') o += '<fieldset class="fr"><legend>' + esc(W.f.attend) + '</legend><label class="rd"><input type="radio" name="attending" value="yes" checked> ' + esc(W.f.yes) + '</label><label class="rd"><input type="radio" name="attending" value="no"> ' + esc(W.f.no) + '</label></fieldset><div class="fr"><label for="' + f + '-guests">' + esc(W.f.guests) + '</label><input id="' + f + '-guests" name="guests" type="number" min="1" max="10" value="1"></div>';
    else o += '<div class="fr"><label for="' + f + '-phone">' + esc(W.f.phone) + '</label><input id="' + f + '-phone" name="phone" type="tel" autocomplete="tel"></div>';
    o += '<div class="fr"><label for="' + f + '-msg">' + esc(W.f.msg) + '</label><textarea id="' + f + '-msg" name="message" rows="4"' + (kind === 'rsvp' ? '' : ' required') + '></textarea></div><button class="btn" type="submit">' + esc(kind === 'rsvp' ? W.b.rsvp : W.b.send) + '</button><p class="note">' + esc(W.m.mailNote) + '</p></form>';
    return o;
  }
  function contactRows(ctx) {
    var s = ctx.spec, W = ctx.W, rows = [], place = [s.address, s.city, s.country].filter(Boolean).join(', ');
    if (s.phone) rows.push(['phone', W.m.phoneL, '<a href="tel:' + esc(s.phone.replace(/[^\d+]/g, '')) + '">' + esc(s.phone) + '</a>']);
    rows.push(['mail', W.m.emailL, '<a href="mailto:' + esc(ctx.email) + '">' + esc(ctx.email) + '</a>']);
    if (s.whatsapp) rows.push(['phone', 'WhatsApp', '<a href="https://wa.me/' + waNumber(s.whatsapp, s.cc) + '" target="_blank" rel="noopener">' + esc(s.whatsapp) + '</a>']);
    if (place) rows.push(['pin', W.m.addressL, '<span>' + esc(place) + '</span>']);
    if (s.hours) rows.push(['clock', W.t.hours, '<span>' + esc(s.hours) + '</span>']);
    return rows;
  }
  function contactHTML(ctx) {
    var v = ctx.D.v.cont, W = ctx.W, rows = contactRows(ctx);
    var list = '<ul class="cl">' + rows.map(function (r0) { return '<li>' + icon(r0[0]) + '<div><b>' + esc(r0[1]) + '</b>' + r0[2] + '</div></li>'; }).join('') + '</ul>';
    var head = H(ctx, W.t.contact, W.m.hereToHelp, ctx.lang === 'en' ? 'Get in touch' : '');
    if (v === 1) return head + '<div class="grid g3 ccards">' + rows.slice(0, 3).map(function (r0) { return '<div class="card"><span class="ico">' + icon(r0[0]) + '</span><b>' + esc(r0[1]) + '</b>' + r0[2] + '</div>'; }).join('') + '</div><div class="narrow">' + formHTML(ctx, 'contact') + '</div>';
    if (v === 3) return '<div class="two ct">' + '<div>' + head + list + pic(ctx, 'ct-0', 'about', 1, '', 800, 0.6, { cls: 'ph-' + ctx.D.ph }) + '</div>' + formHTML(ctx, 'contact') + '</div>';
    if (v === 4) return '<div class="narrow center">' + head + '</div><div class="narrow">' + formHTML(ctx, 'contact') + list + '</div>';
    return '<div class="two ct">' + '<div>' + head + list + '</div>' + formHTML(ctx, 'contact') + '</div>';
  }
  function bookingHTML(ctx) {
    var c = ctx.c, s = ctx.spec, W = ctx.W, times = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
    return '<div class="two bk"><div>' + H(ctx, ctx.lang === 'en' ? 'Book an appointment' : W.b.book, ctx.lang === 'en' ? 'Pick a service and a time that suits you. We will confirm by ' + (s.whatsapp ? 'WhatsApp' : 'email') + ' as soon as possible.' : '', ctx.lang === 'en' ? 'Booking' : '') + hoursHTML(ctx) + '</div><form class="cf card" data-book data-wa="' + esc(s.whatsapp ? waNumber(s.whatsapp, s.cc) : '') + '" data-email="' + esc(ctx.email) + '" data-biz="' + esc(c.name) + '"><div class="fr"><label for="bk-svc">' + esc(ctx.lang === 'en' ? 'Service' : W.t.services) + '</label><select id="bk-svc" name="service">' + c.items.map(function (x) { return '<option>' + esc(x.n) + '</option>'; }).join('') + '</select></div><div class="fr2"><div class="fr"><label for="bk-date">' + esc(ctx.lang === 'en' ? 'Date' : '📅') + '</label><input id="bk-date" name="date" type="date" required></div><div class="fr"><label for="bk-time">' + esc(ctx.lang === 'en' ? 'Time' : '⏰') + '</label><select id="bk-time" name="time">' + times.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></div></div><div class="fr2"><div class="fr"><label for="bk-name">' + esc(W.f.name) + '</label><input id="bk-name" name="name" required autocomplete="name"></div><div class="fr"><label for="bk-phone">' + esc(W.f.phone) + '</label><input id="bk-phone" name="phone" type="tel" autocomplete="tel"></div></div><div class="fr"><label for="bk-note">' + esc(W.f.msg) + '</label><textarea id="bk-note" name="note" rows="2"></textarea></div><div class="btns">' + (s.whatsapp ? '<button class="btn" type="submit" value="wa">' + esc(ctx.lang === 'en' ? 'Request on WhatsApp' : 'WhatsApp') + '</button>' : '') + '<button class="btn' + (s.whatsapp ? ' ghost' : '') + '" type="submit" value="mail">' + esc(ctx.lang === 'en' ? 'Request by email' : W.b.send) + '</button></div></form></div>';
  }
  function postCard(ctx, p, j, big) { return '<article class="post' + (big ? ' big' : '') + '"><a href="' + href(ctx, 'post/' + p.slug) + '">' + pic(ctx, 'b-' + j, 'gal', j + 6, p.title, big ? 1100 : 700, 0.62, {}) + '</a><div class="cb"><p class="eb">' + esc(p.cat) + ' · ' + esc(p.date) + '</p><h3><a href="' + href(ctx, 'post/' + p.slug) + '">' + esc(p.title) + '</a></h3><p>' + esc(p.ex) + '</p></div></article>'; }
  function blogHTML(ctx, n) { var v = ctx.D.v.blog % 3, ps = postsOf(ctx).slice(0, n || 99); if (v === 2) return '<div class="blog bf">' + postCard(ctx, ps[0], 0, 1) + '<div class="grid g2">' + ps.slice(1).map(function (p, j) { return postCard(ctx, p, j + 1); }).join('') + '</div></div>'; return '<div class="blog ' + (v ? 'blist' : 'grid g3') + '">' + ps.map(function (p, j) { return postCard(ctx, p, j); }).join('') + '</div>'; }

  // section keys: "kind", "kind*" (full version for its own page), "kind~2" (a duplicate)
  function kindOf(key) { return String(key).replace(/~\d+$/, '').replace(/\*$/, ''); }
  function sectionHTML(ctx, key, page) {
    var k = kindOf(key), full = /\*$/.test(key.replace(/~\d+$/, '')), c = ctx.c, W = ctx.W, s = ctx.spec, t = ctx.t, mk = t.m[0], en = ctx.lang === 'en', D = ctx.D;
    var mainTitle = c.mainTitle;
    switch (k) {
      case 'hero': return heroHTML(ctx);
      case 'about': {
        var v = D.v.about, paras = c.about.split(/(?<=\.)\s+(?=[A-Z])/).reduce(function (acc, x, j) { var n = Math.floor(j / 3); acc[n] = (acc[n] ? acc[n] + ' ' : '') + x; return acc; }, []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
        var head = H(ctx, s.person ? W.t.aboutMe : W.t.aboutUs, '', en ? (s.person ? 'Hello' : 'Our story') : '');
        var more = ctx.pages.some(function (p) { return p.kind === 'about'; }) && page.kind !== 'about' ? '<p>' + B(en ? 'More about us' : W.b.more, pageHref(ctx, 'about'), 'link') + '</p>' : '';
        if (v === 1) return '<div class="two ab"><div class="duo">' + pic(ctx, 'ab-0', 'about', 0, c.name, 700, 1.2, { cls: 'ph-' + D.ph }) + pic(ctx, 'ab-1', 'gal', 4, '', 500, 1, {}) + '</div><div>' + head + paras + statsHTML(ctx) + more + '</div></div>';
        if (v === 2) return '<div class="stmt"><p class="eb">' + esc(en ? 'Our story' : W.t.aboutUs) + '</p><p class="big" data-e="about">' + esc(c.about.split(/(?<=\.)\s/)[0]) + '</p><div class="grid g3">' + c.why.map(function (x) { return '<div><h3>' + esc(x[0]) + '</h3><p>' + esc(x[1]) + '</p></div>'; }).join('') + '</div>' + more + '</div>';
        if (v === 3 && !s.person) return '<div class="two ab founder"><div>' + pic(ctx, 'ab-f', 'person', 9, c.team[0][0], 700, 1.15, { cls: 'ph-' + D.ph }) + '</div><div>' + head + paras + '<p class="sig">— ' + esc(c.team[0][0]) + ', ' + esc(c.team[0][1]) + '</p>' + more + '</div></div>';
        return '<div class="two ab' + (v === 4 ? ' rev' : '') + '"><div>' + head + paras + (v === 5 ? '<ul class="ticks">' + c.why.map(function (x) { return '<li>' + icon('check', 'ic sm') + esc(x[0]) + '</li>'; }).join('') + '</ul>' : '') + more + '</div><div>' + pic(ctx, 'ab-0', s.person ? 'person' : 'about', 0, c.name, 800, 0.95, { cls: 'ph-' + D.ph }) + '</div></div>';
      }
      case 'story': return '<div class="two ab"><div>' + H(ctx, en ? 'Our story' : W.t.aboutUs, '', en ? 'Since ' + (s.since || (new Date().getFullYear() - 8)) : '') + c.about.split(/(?<=\.)\s+(?=[A-Z])/).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '<blockquote class="mission"><b>' + esc(en ? 'Our mission' : '') + '</b> ' + esc(en ? 'To make ' + (c.items[0] ? String(c.items[0].n).toLowerCase() : 'great work') + ' and everything around it simple, welcoming and worth coming back for.' : c.heroSub) + '</blockquote></div><div>' + pic(ctx, 'st-0', 'about', 0, c.name, 900, 1.1, { cls: 'ph-' + D.ph }) + '</div></div>';
      case 'values': { var vals = VALUES[grp(t)] || VALUES.def; return H(ctx, en ? 'What we believe' : W.t.features, '', en ? 'Values' : '') + '<div class="grid g4 vals">' + vals.map(function (x, i) { return '<div class="card"><span class="ico">' + icon(['heart', 'shield', 'star', 'users'][i]) + '</span><h3>' + esc(x[0]) + '</h3><p>' + esc(x[1]) + '</p></div>'; }).join('') + '</div>'; }
      case 'timeline': { var y0 = +(s.since || new Date().getFullYear() - 8), now = new Date().getFullYear(), steps = [[y0, en ? 'The beginning' : '', en ? c.name + ' opens its doors with a small team and a big idea.' : ''], [y0 + Math.max(1, Math.round((now - y0) / 3)), en ? 'Growing fast' : '', en ? 'Word spreads. We welcome our first thousand customers.' : ''], [y0 + Math.max(2, Math.round((now - y0) * 2 / 3)), en ? 'A bigger home' : '', en ? 'New space, new team members and a wider range.' : ''], [now, en ? 'Today' : '', en ? 'Still doing what we love, with the same care as day one.' : '']];
        return H(ctx, en ? 'Our journey' : '', '', en ? 'Timeline' : '') + '<ol class="tline">' + steps.map(function (x) { return '<li><b>' + x[0] + '</b><div><h3>' + esc(x[1]) + '</h3><p>' + esc(x[2]) + '</p></div></li>'; }).join('') + '</ol>'; }
      case 'menu': return H(ctx, mk === 'menu' ? mainTitle : W.t.menu, full && en ? 'Prices include tax. Ask us about allergies and dietary needs.' : '', en ? (s.city ? 'Fresh in ' + s.city : 'Fresh daily') : '') + menuList(ctx, c.items, full) + (!full && ctx.pages.some(function (p) { return p.kind === 'main'; }) ? '<p class="center">' + B(en ? 'See the full menu' : W.b.more, pageHref(ctx, 'main'), 'ghost arrow') + '</p>' : '');
      case 'products': case 'catalog': return H(ctx, k === 'catalog' ? (en ? 'Shop all' : mainTitle) : mainTitle, '', en ? (k === 'catalog' ? c.items.length + ' products' : 'Bestsellers') : '') + prodGrid(ctx, k === 'catalog' ? c.items : c.items.slice(0, D.v.prod === 4 ? 5 : D.v.prod === 1 ? 6 : 8), k === 'catalog') + (k !== 'catalog' && ctx.pages.some(function (p) { return p.kind === 'main'; }) ? '<p class="center">' + B(en ? 'View all products' : W.b.more, pageHref(ctx, 'main'), 'ghost arrow') + '</p>' : '');
      case 'services': case 'features': case 'portfolio': case 'experience': case 'schedule': case 'episodes': case 'posts': {
        var main = k === mk, list = main || k === 'services' ? c.items : null, title = main ? mainTitle : W.t[k];
        if (k === 'posts' && !main) return H(ctx, en ? 'From the blog' : W.t.posts, '', en ? 'Latest' : '') + blogHTML(ctx, 3) + '<p class="center">' + B(en ? 'All articles' : W.b.more, pageHref(ctx, 'blog'), 'ghost arrow') + '</p>';
        if (!list && k === 'features') { list = c.why.map(function (x) { return { n: x[0], d: x[1] }; }); title = en ? 'Why choose us' : W.t.features; }
        if (!list && k === 'portfolio') { list = c.gallery.map(function (g) { return { n: g }; }); }
        if (!list) list = c.items;
        if (k === 'portfolio' || (main && mk === 'portfolio')) return H(ctx, title, '', en ? 'Selected work' : '') + galGrid(ctx, full ? 9 : 6);
        if (k === 'experience' || k === 'schedule' || k === 'episodes') return H(ctx, title, '', '') + '<ol class="tl">' + list.map(function (x) { return '<li><span class="tm">' + esc(x.meta || x.p || '') + '</span><div><h3>' + esc(x.n) + '</h3>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + '</div></li>'; }).join('') + '</ol>';
        return H(ctx, title, full && en ? 'Everything we offer, with clear prices. Not sure what you need? Just ask.' : '', en ? (k === 'features' ? 'Features' : 'What we do') : '') + svcList(ctx, list, k) + (!full && main && ctx.pages.some(function (p) { return p.kind === 'main'; }) ? '<p class="center">' + B(en ? 'All ' + title.toLowerCase() : W.b.more, pageHref(ctx, 'main'), 'ghost arrow') + '</p>' : '');
      }
      case 'pricing': return H(ctx, W.t.pricing, en ? 'Simple, honest pricing. No hidden fees.' : '', en ? 'Pricing' : '', 'center') + plans(ctx);
      case 'process': return H(ctx, W.t.process, '', en ? 'How it works' : '') + '<ol class="steps">' + c.steps.map(function (x, j) { return '<li><span class="n">' + (j + 1) + '</span><h3>' + esc(x[0]) + '</h3><p>' + esc(x[1]) + '</p></li>'; }).join('') + '</ol>';
      case 'stats': return statsHTML(ctx);
      case 'gallery': return H(ctx, W.t.gallery, '', en ? 'Take a look' : '') + galGrid(ctx, full ? 12 : 6, full);
      case 'slider': return '<div class="slider gs" data-slider><div class="track">' + c.gallery.map(function (g, j) { return '<figure class="slide">' + pic(ctx, 'sl-' + j, 'gal', j, g, 1400, 0.5, {}) + '<figcaption>' + esc(g) + '</figcaption></figure>'; }).join('') + '</div><div class="sctl"><button type="button" class="ib" data-prev aria-label="Previous">' + icon('arrow', 'ic flip') + '</button><span class="dots" data-dots></span><button type="button" class="ib" data-next aria-label="Next">' + icon('arrow') + '</button></div></div>';
      case 'testimonials': case 'reviews': return H(ctx, W.t.testimonials, '', en ? 'Reviews' : '', 'center') + testimonials(ctx, k === 'reviews');
      case 'team': return H(ctx, W.t.team, '', en ? 'The people' : '') + teamHTML(ctx, page.kind === 'about');
      case 'faq': return '<div class="' + (D.v.faq === 2 ? 'two fq' : '') + '">' + H(ctx, W.t.faq, en ? 'Can’t find your answer? Contact us any time.' : '', en ? 'FAQ' : '') + faqHTML(ctx, full) + '</div>';
      case 'hours': return '<div class="two hw"><div>' + H(ctx, W.t.hours, en ? 'Come and see us. We would love to meet you.' : '', '') + '</div>' + hoursHTML(ctx) + '</div>';
      case 'skills': return H(ctx, W.t.skills, '', '') + '<div class="skills">' + c.skills.map(function (x, i) { var pc = 95 - (i * 7) % 30; return '<div class="sk"><span>' + esc(x) + '</span><i role="progressbar" aria-valuenow="' + pc + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(x) + '"><em style="width:' + pc + '%"></em></i></div>'; }).join('') + '</div>';
      case 'cta': {
        var v2 = D.v.cta, txt = '<h2 data-e="h">' + esc(W.m.ctaTitle) + '</h2><p>' + esc(fill(W.m.ctaText, c)) + '</p>', go = B(s.wants.donate ? (en ? 'Donate now' : W.b.contact) : c.cta, ctaHref(ctx), 'lg inv');
        if (v2 === 1) return '<div class="ctab card withpic"><div>' + txt + go + '</div>' + pic(ctx, 'cta-0', 'gal', 2, '', 800, 0.7, {}) + '</div>';
        var ceid = 'cta-email' + ((ctx.ctaN = (ctx.ctaN || 0) + 1) > 1 ? ctx.ctaN : '');
        if (v2 === 3) return '<div class="ctab split"><div>' + txt + '</div><form class="nlf" data-mailform="' + esc(ctx.email) + '" data-subject="Subscribe" action="mailto:' + esc(ctx.email) + '?subject=Subscribe" method="post" enctype="text/plain"><label class="sr" for="' + ceid + '">' + esc(W.f.email) + '</label><input id="' + ceid + '" name="email" type="email" required placeholder="you@example.com"><button class="btn inv" type="submit">' + esc(W.b.subscribe) + '</button></form></div>';
        if (v2 === 4) return '<div class="ctab photo"><div class="cbg">' + pic(ctx, 'cta-0', 'hero', 1, '', 1600, 0.45, { sizes: '100vw' }) + '</div><div class="cin">' + txt + go + '</div></div>';
        return '<div class="ctab c' + v2 + '"><div>' + txt + '</div>' + go + '</div>';
      }
      case 'countdown': return s.date ? '<div class="cd" data-date="' + esc(s.date.iso) + '"><h2>' + esc(W.t.countdown) + '</h2><p class="lead">' + esc(fmtDate(new Date(s.date.iso + 'T12:00:00'), ctx.lang)) + '</p><div class="cdn" role="timer" aria-live="off">' + [['d', W.m.d], ['h', W.m.h], ['m', W.m.mi], ['s', W.m.s]].map(function (u) { return '<div><b data-u="' + u[0] + '">0</b><span>' + esc(u[1]) + '</span></div>'; }).join('') + '</div></div>' : '';
      case 'newsletter': return '<div class="nl card">' + H(ctx, W.t.newsletter, W.m.nlText, '') + '<form class="nlf" data-mailform="' + esc(ctx.email) + '" data-subject="Subscribe" action="mailto:' + esc(ctx.email) + '?subject=Subscribe" method="post" enctype="text/plain"><label class="sr" for="nl-email-' + ctx.nlN + '">' + esc(W.f.email) + '</label><input id="nl-email-' + (ctx.nlN++) + '" name="email" type="email" required autocomplete="email" placeholder="you@example.com"><button class="btn" type="submit">' + esc(W.b.subscribe) + '</button></form></div>';
      case 'rsvp': return H(ctx, W.t.rsvp, '', '') + formHTML(ctx, 'rsvp');
      case 'contact': return contactHTML(ctx);
      case 'mapbox': return mapEmbed(ctx);
      case 'booking': return bookingHTML(ctx);
      case 'blog': return H(ctx, en ? 'Blog' : W.t.posts, en ? 'News, guides and stories from ' + c.name + '.' : '', '') + blogHTML(ctx);
      case 'jobs': return H(ctx, en ? 'Join our team' : '', en ? 'We are always happy to meet friendly, talented people.' : '', en ? 'Careers' : '') + '<ul class="jobs">' + (JOBS[grp(t)] || JOBS.def).map(function (j0) { return '<li class="card"><div><h3>' + esc(j0[0]) + '</h3><p>' + esc(j0[1] + (s.city ? ' · ' + s.city : '')) + '</p></div><a class="btn ghost sm" href="mailto:' + esc(ctx.email) + '?subject=' + encodeURIComponent('Application: ' + j0[0]) + '">' + esc(en ? 'Apply' : W.b.contact) + '</a></li>'; }).join('') + '</ul>';
      case 'cart': return H(ctx, en ? 'Your cart' : '🛒', '', '') + '<div class="cartv" data-cartview data-cur="' + esc(s.currency || '$') + '" data-wa="' + esc(s.whatsapp ? waNumber(s.whatsapp, s.cc) : '') + '" data-email="' + esc(ctx.email) + '" data-biz="' + esc(c.name) + '"><div class="cart-items"><p class="empty">' + esc(en ? 'Your cart is empty.' : '—') + '</p></div><form class="cf card co" data-checkout><h3>' + esc(en ? 'Send your order' : W.b.order) + '</h3><p class="tot"><span>' + esc(en ? 'Total' : 'Σ') + '</span><b data-total>0</b></p><div class="fr"><label for="co-name">' + esc(W.f.name) + '</label><input id="co-name" name="name" required autocomplete="name"></div><div class="fr"><label for="co-phone">' + esc(W.f.phone) + '</label><input id="co-phone" name="phone" type="tel" required autocomplete="tel"></div><div class="fr"><label for="co-addr">' + esc(W.m.addressL) + '</label><textarea id="co-addr" name="address" rows="2" required autocomplete="street-address"></textarea></div>' + (payLink(ctx, '') ? '<a class="btn" href="' + esc(payLink(ctx, '')) + '" target="_blank" rel="noopener">' + esc(en ? 'Pay online' : '💳') + '</a>' : '') + '<div class="btns">' + (s.whatsapp ? '<button class="btn" type="submit" value="wa">' + esc(en ? 'Order on WhatsApp' : 'WhatsApp') + '</button>' : '') + '<button class="btn' + (s.whatsapp ? ' ghost' : '') + '" type="submit" value="mail">' + esc(en ? 'Order by email' : W.b.send) + '</button></div><p class="note">' + esc(en ? 'No payment is taken here. We will confirm your order and total.' : W.m.mailNote) + '</p></form></div>';
      case 'legal': { var x = legalInfo(ctx), doc = legalDoc(page.legal, x); return '<article class="legal"><p class="eb">' + esc((en ? 'Last updated ' : '') + x.date) + '</p>' + doc.map(function (d) { return '<h2>' + esc(d[0]) + '</h2>' + (Array.isArray(d[1]) ? '<ul>' + d[1].map(function (li) { return '<li>' + esc(li) + '</li>'; }).join('') + '</ul>' : '<p>' + esc(d[1]) + '</p>'); }).join('') + '<h2>' + esc(en ? 'Contact' : W.t.contact) + '</h2><p>' + esc(x.name) + (x.address ? ', ' + esc(x.address) : '') + ' · <a href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a></p></article>'; }
      case 'logos': return '<div class="lstrip"><p class="center small">' + esc(en ? 'Trusted by people at' : '') + '</p>' + logos(ctx, 6) + '</div>';
      case 'progress': { var goal = (s.goal || 50000), raised = Math.round(goal * 0.64); return '<div class="prog card"><h2>' + esc(en ? 'Help us reach our goal' : W.m.ctaTitle) + '</h2><p class="pg"><b data-count="' + raised + '" data-pre="' + esc(s.currency || '$') + '">' + esc(money(raised, s.currency)) + '</b> ' + esc(en ? 'raised of ' + money(goal, s.currency) : '/ ' + money(goal, s.currency)) + '</p><i class="pbar" role="progressbar" aria-valuenow="64" aria-valuemin="0" aria-valuemax="100" aria-label="Progress"><em style="width:64%"></em></i><p class="small">' + esc(en ? (180 + s.seed % 300) + ' supporters · every gift counts' : '') + '</p>' + B(en ? 'Donate now' : W.b.contact, href(ctx, 'contact'), 'lg') + '</div>'; }
      case 'links': return '<div class="links">' + c.items.map(function (x) { return '<a class="btn lk" href="' + esc(safeUrl(x.url) || href(ctx, 'contact')) + '">' + esc(x.n) + '</a>'; }).join('') + '</div>';
      case 'timetable': { var days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], cls = c.items; return H(ctx, en ? 'Class timetable' : W.t.schedule || 'Timetable', '', '') + '<div class="tabs" data-tabs><div class="tabl" role="tablist">' + days.map(function (d, i) { return '<button type="button" role="tab" aria-selected="' + (i === 0) + '" data-tab="' + i + '">' + d + '</button>'; }).join('') + '</div>' + days.map(function (d, i) { return '<div class="tabp" role="tabpanel" data-panel="' + i + '"' + (i ? ' hidden' : '') + '><table class="tt"><tbody>' + ['07:00', '09:30', '12:30', '18:00', '19:30'].map(function (tm, j) { var x = cls[(i + j) % cls.length]; return '<tr><th scope="row">' + tm + '</th><td><b>' + esc(x.n) + '</b></td><td>' + esc(c.team[(i + j) % c.team.length][0]) + '</td><td>' + (45 + (j % 2) * 15) + ' min</td></tr>'; }).join('') + '</tbody></table></div>'; }).join('') + '</div>'; }
      case 'curriculum': return H(ctx, en ? 'Curriculum' : '', '', en ? c.items.length + ' modules' : '') + '<div class="faq cur">' + c.items.map(function (x, i) { return '<details' + (i ? '' : ' open') + '><summary><span class="n">' + (i + 1) + '</span>' + esc(x.n) + '<small>' + (3 + i % 4) + ' lessons</small></summary><p>' + esc(x.d || '') + '</p></details>'; }).join('') + '</div>';
      case 'speakers': return H(ctx, en ? 'Speakers' : '', '', '') + teamHTML(ctx, true);
      case 'docs': return '<div class="docs" data-filter><aside><label class="srch">' + icon('star', 'ic sm') + '<span class="sr">Search docs</span><input type="search" data-q placeholder="Search docs…"></label><ul data-list>' + c.items.map(function (x, i) { return '<li data-item data-name="' + esc((x.n + ' ' + (x.d || '')).toLowerCase()) + '"><a href="#doc-' + i + '">' + esc(x.n) + '</a></li>'; }).join('') + '</ul></aside><div class="dmain">' + c.items.map(function (x, i) { return '<article id="doc-' + i + '"><h2>' + esc(x.n) + '</h2><p>' + esc(x.d || '') + '</p><pre><code>' + esc('$ ' + slug(c.name) + ' ' + slug(x.n).split('-')[0] + ' --help') + '</code></pre></article>'; }).join('') + '</div></div>';
      case 'changelog': return H(ctx, en ? 'Changelog' : '', '', '') + '<ol class="tl chg">' + c.items.map(function (x, i) { return '<li><span class="tm">v' + (2 + Math.floor((c.items.length - i) / 3)) + '.' + ((c.items.length - i) % 3) + '.0</span><div><h3>' + esc(x.n) + '</h3><p>' + esc(x.d || '') + '</p></div></li>'; }).join('') + '</ol>';
      case 'status': return '<div class="status"><p class="allok">' + icon('check') + esc(en ? 'All systems operational' : 'OK') + '</p>' + c.items.map(function (x, i) { var bars = ''; for (var b = 0; b < 30; b++) bars += '<i' + ((b * 7 + i) % 23 === 0 ? ' class="w"' : '') + '></i>'; return '<div class="srow"><b>' + esc(x.n) + '</b><span class="up">99.9' + (9 - i % 3) + '%</span><span class="bars" aria-hidden="true">' + bars + '</span></div>'; }).join('') + '</div>';
      default: {
        var cu = s.custom[k] || { title: k.replace(/^custom-/, '').replace(/-/g, ' '), text: '' };
        var ct = cu.text || (en ? 'Find out more about ' + cu.title.toLowerCase() + ' at ' + c.name + '. Get in touch and our team will be happy to help with any questions.' : fill(W.m.ctaText, c));
        return '<div class="two cu"><div>' + H(ctx, cap(cu.title), '', '') + ct.split(/\n+/).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '<p>' + B(W.b.contact, href(ctx, 'contact'), 'ghost') + '</p></div>' + pic(ctx, 'cu-' + slug(k), 'gal', hash(k) % 6, cu.title, 800, 0.75, { hint: cu.title, cls: 'ph-' + D.ph }) + '</div>';
      }
    }
  }
  function productPage(ctx, x, j) {
    var c = ctx.c, en = ctx.lang === 'en', x2 = legalInfo(ctx), rel = c.items.filter(function (y) { return y !== x; }).slice(0, 4);
    return '<section class="sec pdp"><div class="wrap"><p class="crumbs"><a href="' + href(ctx, 'home') + '">' + esc(ctx.W.nav.home || 'Home') + '</a> / <a href="' + pageHref(ctx, 'main') + '">' + esc(c.mainTitle) + '</a> / <span>' + esc(x.n) + '</span></p><div class="two"><div class="pdg">' + pic(ctx, 'p-' + slug(x.n), 'prod', j, x.n, 1000, 1.1, { hint: x.n }) + '</div><div class="pdi"><h1>' + esc(x.n) + '</h1><p class="pp"><b>' + esc(x.p || '') + '</b>' + stars(5) + '</p><p class="lead">' + esc(x.d || '') + '</p><div class="btns">' + buyBtn(ctx, x, null, 'lg') + (ctx.spec.whatsapp ? '<a class="btn ghost lg" href="https://wa.me/' + waNumber(ctx.spec.whatsapp, ctx.spec.cc) + '?text=' + encodeURIComponent(orderMsg(ctx, x.n)) + '" target="_blank" rel="noopener">WhatsApp</a>' : '') + '</div><ul class="ticks"><li>' + icon('box', 'ic sm') + esc(en ? 'Ships in 1–2 business days' : '') + '</li><li>' + icon('check', 'ic sm') + esc(en ? x2.days + '-day returns' : '') + '</li><li>' + icon('shield', 'ic sm') + esc(en ? 'Secure checkout request' : '') + '</li></ul><div class="faq"><details open><summary>' + esc(en ? 'Details' : '…') + '</summary><p>' + esc(x.d || x.n) + '</p></details><details><summary>' + esc(en ? 'Shipping & returns' : '…') + '</summary><p>' + esc(en ? 'Delivered to ' + x2.ship + ' in ' + x2.shipDays + '. Returns accepted within ' + x2.days + ' days.' : '') + ' <a href="' + pageHref(ctx, 'legal') + '">' + esc(en ? 'Read our policies' : '→') + '</a></p></details></div></div></div>' + (rel.length ? '<h2 class="relh">' + esc(en ? 'You may also like' : '…') + '</h2><div class="pgrid g4">' + rel.map(function (y) { return prodCard(ctx, y, c.items.indexOf(y)); }).join('') + '</div>' : '') + '</div></section>';
  }
  function postPage(ctx, p, j) {
    var en = ctx.lang === 'en';
    return '<article class="sec postp"><div class="wrap narrow"><p class="crumbs"><a href="' + pageHref(ctx, 'blog') + '">' + esc(en ? '← All articles' : '←') + '</a></p><p class="eb">' + esc(p.cat + ' · ' + p.date + ' · ' + p.mins + (en ? ' min read' : '')) + '</p><h1>' + esc(p.title) + '</h1><p class="lead">' + esc(p.ex) + '</p></div><div class="wrap">' + pic(ctx, 'b-' + j, 'gal', j + 6, p.title, 1400, 0.5, {}) + '</div><div class="wrap narrow prose">' + p.body.map(function (b) { return '<p>' + esc(b) + '</p>'; }).join('') + '<p class="share"><a href="mailto:?subject=' + encodeURIComponent(p.title) + '">' + esc(en ? 'Share by email' : '✉') + '</a></p></div></article>';
  }

  // ---------- CSS ----------
  function rgba(h, a) { var c = rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function vars(x) { return ['bg', 'sf', 'card', 'tx', 'mu', 'ln', 'ln2', 'pt', 'at', 'pb', 'pc', 'ab', 'ac', 'mup', 'lnp', 'soft', 'soft2', 'tint', 'st', 'dk', 'dtx', 'dmu', 'dln', 'dpt', 'ok', 'bad'].map(function (k) { return '--' + k + ':' + x[k]; }).join(';') + ';--p:' + x.p + ';--a:' + x.a + ';--glow:' + rgba(x.p, 0.35) + ';--g1:' + rgba(x.p, 0.22) + ';--g2:' + rgba(x.a, 0.22); }
  function fontStack(ctx, key) {
    if (key.charAt(0) === '@') { var e = EMB[key.slice(1)]; if (e && FONT_DATA[key.slice(1)]) { ctx.fontFaces.push('@font-face{font-family:"' + e[0] + '";src:url(' + FONT_DATA[key.slice(1)] + ') format("woff2");font-weight:' + e[2] + ';font-display:swap}'); return '"' + e[0] + '",' + FS.serif; } return key === '@kalam' || key === '@dancing' ? FS.hand : key === '@playfair' ? FS.didone : FS.condensed; }
    return FS[key] || FS.system;
  }
  function buildCSS(ctx) {
    var D = ctx.D, S0 = D.S, P = ctx.P, fp = FP[D.fp], lang = ctx.lang;
    var fh = fontStack(ctx, fp[0]), fb = fontStack(ctx, fp[1]), hw = fp[2] || S0.hw;
    if (/^(?:ar|ur|hi)$/.test(lang)) { fb = FS[lang]; fh = FS[lang]; }
    var tt = S0.tt === 'uppercase' && /^(?:en|es|fr)$/.test(lang) && !/^@(?:kalam|dancing)/.test(fp[0]) ? 'uppercase' : 'none';
    if (/^@(?:bebas|anton)/.test(fp[0])) tt = 'uppercase';
    var sp = Math.round(S0.sp * D.density), sc = D.scale || 1;
    var sh = { none: 'none', soft: '0 1px 2px rgba(15,18,25,.05),0 10px 30px -12px rgba(15,18,25,.16)', float: '0 2px 4px rgba(15,18,25,.04),0 24px 48px -16px rgba(15,18,25,.22)', hard: '6px 6px 0 var(--tx)', offset: '4px 4px 0 var(--tx)', glow: '0 0 0 1px var(--ln),0 12px 40px -12px var(--glow)', pop: '0 6px 0 rgba(15,18,25,.10),0 14px 30px -14px rgba(15,18,25,.25)' }[S0.sh] || 'none';
    var bd = { none: '1px solid transparent', hair: '1px solid var(--ln)', thick: '3px solid var(--tx)', rule: '1px solid var(--ln2)', glass: '1px solid rgba(255,255,255,.5)', neon: '1px solid var(--ln2)', double: '3px double var(--ln2)', sketch: '2px solid var(--tx)' }[S0.bd] || '1px solid var(--ln)';
    var cardBg = { plain: 'var(--card)', line: 'transparent', soft: 'var(--sf)', tint: 'var(--soft)', glass: 'var(--card)', dark: 'var(--card)', pastel: 'var(--soft2)', paper: 'var(--card)', block: 'var(--soft)' }[S0.card] || 'var(--card)';
    var bgFx = { plain: '', tint: '', dots: 'background-image:radial-gradient(var(--ln) 1.2px,transparent 1.3px);background-size:22px 22px;', grid: 'background-image:linear-gradient(var(--ln) 1px,transparent 1px),linear-gradient(90deg,var(--ln) 1px,transparent 1px);background-size:56px 56px;', glow: 'background-image:radial-gradient(60rem 30rem at 85% -10%,var(--g1),transparent 70%),radial-gradient(50rem 30rem at -10% 10%,var(--g2),transparent 70%);background-repeat:no-repeat;', rules: '', noise: 'background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27160%27 height=%27160%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence baseFrequency=%27.9%27 numOctaves=%272%27/%3E%3CfeColorMatrix values=%270 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .05 0%27/%3E%3C/filter%3E%3Crect width=%27100%25%27 height=%27100%25%27 filter=%27url(%23n)%27/%3E%3C/svg%3E");' }[D.bg] || '';
    var dark = D.mode === 'dark';
    var css = [];
    css.push(':root{' + vars(dark ? P.dark : P.light) + ';--r:' + D.r + 'px;--rb:' + D.rb + 'px;--fh:' + fh + ';--fb:' + fb + ';--hw:' + hw + ';--ls:' + S0.ls + ';--tt:' + tt + ';--sp:' + sp + 'px;--sh:' + sh + ';--bd:' + bd + ';--cbg:' + cardBg + ';--h1:' + (S0.h1 * sc).toFixed(2) + 'rem;--max:' + (S0.id === 'zen' || S0.id === 'editorial' ? 1120 : 1220) + 'px;color-scheme:' + (dark ? 'dark' : 'light') + '}');
    css.push('html[data-theme="light"]{' + vars(P.light) + ';color-scheme:light}html[data-theme="dark"]{' + vars(P.dark) + ';color-scheme:dark}');
    css.push('*,*::before,*::after{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth;scroll-padding-top:84px}body{margin:0;background-color:var(--bg);color:var(--tx);font-family:var(--fb);font-size:' + (1.0625 * Math.min(1.1, Math.max(0.9, sc))).toFixed(3) + 'rem;line-height:1.65;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;overflow-x:hidden;' + bgFx + '}');
    css.push('img,svg{display:block;max-width:100%}a{color:var(--pt);text-underline-offset:.18em}a:hover{text-decoration-thickness:2px}p{margin:0 0 1em}h1,h2,h3{font-family:var(--fh);font-weight:var(--hw);letter-spacing:var(--ls);text-transform:var(--tt);line-height:1.08;margin:0 0 .5em;text-wrap:balance}h1{font-size:clamp(2.35rem,4.4vw + 1rem,var(--h1))}h2{font-size:clamp(1.8rem,2.2vw + 1rem,2.9rem)}h3{font-size:1.16rem;line-height:1.3;letter-spacing:0;text-transform:none;font-family:var(--fh)}' + (/^@(?:bebas|anton|righteous)/.test(fp[0]) ? 'h3{font-family:var(--fb);font-weight:700}h1,h2{font-weight:400;letter-spacing:.01em;line-height:1}' : ''));
    css.push(':focus-visible{outline:3px solid var(--pt);outline-offset:3px;border-radius:4px}.sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.skip{position:absolute;inset-inline-start:12px;top:-60px;background:var(--pb);color:var(--pc);padding:10px 16px;border-radius:8px;z-index:100}.skip:focus{top:12px}.center{text-align:center}.small{font-size:.9rem;color:var(--mu)}.wrap{width:100%;max-width:var(--max);margin-inline:auto;padding-inline:clamp(16px,4vw,32px)}.narrow{max-width:760px;margin-inline:auto}');
    css.push('.ic{width:1.25em;height:1.25em;flex:none}.ic.sm{width:1em;height:1em}.ic.flip{transform:scaleX(-1)}[dir="rtl"] .ic:not(.flip)[class~="ic"]{}');
    // buttons
    var btn = { solid: '', outline: '.btn{background:transparent;color:var(--tx);border-color:var(--tx)}.btn:hover{background:var(--tx);color:var(--bg)}', underline: '', pill: '', glow: '.btn{box-shadow:0 8px 30px -8px var(--glow)}', offset: '.btn{box-shadow:4px 4px 0 var(--tx)}.btn:hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 var(--tx)}', pop: '.btn{box-shadow:0 4px 0 rgba(0,0,0,.18)}.btn:active{transform:translateY(3px);box-shadow:none}', sketch: '.btn{border:2px solid var(--tx);box-shadow:3px 3px 0 var(--tx)}', arrow: '' }[S0.btn] || '';
    css.push('.btn{display:inline-flex;align-items:center;justify-content:center;gap:.5em;min-height:46px;padding:.72em 1.35em;border-radius:var(--rb);border:1.5px solid var(--pb);background:var(--pb);color:var(--pc);font:600 .98rem/1.2 var(--fb);text-decoration:none;cursor:pointer;transition:transform .2s,box-shadow .2s,background .2s,color .2s;white-space:nowrap}.btn:hover{transform:translateY(-1px)}.btn.lg{min-height:54px;padding:.85em 1.7em;font-size:1.03rem}.btn.sm{min-height:40px;padding:.5em 1em;font-size:.9rem}.btn.ghost{background:transparent;color:var(--tx);border-color:var(--ln2)}.btn.ghost:hover{border-color:var(--tx)}.btn.link{background:none;border:0;padding:0;min-height:0;color:var(--pt);text-decoration:underline}' + btn + '.btn.ghost{box-shadow:none}.btns{display:flex;flex-wrap:wrap;gap:12px;margin-top:1.6em}.more{display:inline-flex;gap:.4em;align-items:center;font-weight:600;text-decoration:none}');
    // header
    css.push('.ann{background:var(--dk);color:var(--dtx);font-size:.86rem;text-align:center}.ann p{margin:0;padding:9px 16px}.ann.a1{background:var(--pb);color:var(--pc)}.marq{overflow:hidden;white-space:nowrap}.marq .mq{display:inline-flex;gap:56px;padding:9px 0;animation:mq 30s linear infinite}@keyframes mq{to{transform:translateX(-50%)}}.util{background:var(--sf);font-size:.84rem;color:var(--mu)}.util .wrap{display:flex;justify-content:space-between;gap:16px;padding-block:7px;flex-wrap:wrap}.util span{display:inline-flex;gap:6px;align-items:center}');
    css.push('.hdr{position:sticky;top:0;z-index:40;background:' + (S0.card === 'glass' || D.v.nav === 3 ? 'transparent' : 'var(--bg)') + ';border-bottom:' + (D.v.nav === 3 ? '0' : '1px solid var(--ln)') + ';transition:box-shadow .2s}.hdr.scrolled{box-shadow:0 8px 24px -18px rgba(0,0,0,.35)}.nav{display:flex;align-items:center;gap:20px;min-height:72px}.logo{display:inline-flex;align-items:center;gap:10px;color:var(--tx);text-decoration:none;font:var(--hw) calc(1.22rem * var(--lg,1))/1 var(--fh);letter-spacing:var(--ls);margin-inline-end:auto;min-width:0}.logo .ln{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mark{display:grid;place-items:center;width:calc(38px * var(--lg,1));height:calc(38px * var(--lg,1));border-radius:calc(var(--rb) > 30px ? 50% : 10px);border-radius:min(var(--rb),12px);background:var(--pb);color:var(--pc);font:700 calc(.95rem * var(--lg,1))/1 var(--fb);letter-spacing:0;flex:none}.lgi{height:calc(40px * var(--lg,1));width:auto}');
    css.push('#nav ul{display:flex;gap:4px;list-style:none;margin:0;padding:0}#nav a{display:block;padding:10px 12px;border-radius:8px;color:var(--tx);text-decoration:none;font-weight:500;font-size:.97rem}#nav a:hover,#nav a[aria-current="page"]{color:var(--pt)}#nav a[aria-current="page"]{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:8px}.tools{display:flex;align-items:center;gap:8px}.ib{display:inline-grid;place-items:center;position:relative;width:44px;height:44px;border-radius:12px;border:1px solid var(--ln);background:transparent;color:var(--tx);cursor:pointer;text-decoration:none}.ib .i-moon,[data-theme="dark"] .ib .i-sun{display:none}[data-theme="dark"] .ib .i-moon{display:block}.cc{position:absolute;top:-6px;inset-inline-end:-6px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--pb);color:var(--pc);font:700 .72rem/20px var(--fb)}.mb{display:none}.lgt{font:700 .8rem var(--fb)}');
    css.push('.n1 .nav{flex-wrap:wrap;justify-content:center;padding-block:10px}.n1 .logo{margin-inline:auto;order:-2;width:100%;justify-content:center}.n1 #nav{order:1}.n1 .tools{position:absolute;inset-inline-end:clamp(16px,4vw,32px);top:16px}.n1 .wrap{position:relative}.n2 #nav{margin-inline-start:auto}.n2 .logo{margin-inline-end:0}.n3{padding:12px 0 0}.n3 .nav{background:var(--card);border:1px solid var(--ln);border-radius:999px;box-shadow:var(--sh);padding-inline:10px 8px;min-height:62px;max-width:calc(var(--max) - 40px)}.n3 .logo{padding-inline-start:8px}.n5 #nav{display:none}.n5 .mb{display:inline-grid}.n0 #nav{margin-inline:auto}');
    // sections
    css.push('main{display:block}.sec{padding-block:var(--sp)}.sec.alt{background:var(--sf)}.sec.tintb{background:var(--tint)}.sec.dark{background:var(--dk);color:var(--dtx);--tx:var(--dtx);--mu:var(--dmu);--ln:var(--dln);--pt:var(--dpt);--card:rgba(255,255,255,.06);--cbg:rgba(255,255,255,.06);--sf:rgba(255,255,255,.04);--soft:rgba(255,255,255,.08);--soft2:rgba(255,255,255,.08);--ln2:rgba(255,255,255,.3)}.sec.tight{padding-block:calc(var(--sp) * .5)}' + (D.bg === 'rules' ? '.sec+.sec{border-top:1px solid var(--ln)}' : '') + '.sh{max-width:720px;margin-bottom:clamp(28px,4vw,52px)}.sh.center{margin-inline:auto;text-align:center}.sh .lead{margin-top:.6em}.lead{font-size:1.15rem;color:var(--mu);max-width:62ch}.eb{font:600 .8rem/1.4 var(--fb);letter-spacing:' + (S0.eb === 'spaced' ? '.22em' : '.08em') + ';text-transform:uppercase;color:var(--pt);margin-bottom:1em;display:inline-flex;gap:.7em;align-items:center}' + (S0.eb === 'chip' ? '.sh .eb{background:var(--soft);color:var(--tx);padding:6px 12px;border-radius:999px;letter-spacing:.04em}' : '') + (S0.eb === 'box' ? '.sh .eb{border:2px solid var(--tx);color:var(--tx);padding:4px 10px}' : '') + (S0.eb === 'mono' ? '.eb{font-family:' + FS.mono + ';text-transform:none;letter-spacing:0}' : '') + '.eb .num{color:var(--mu)}');
    var deco = { rule: '.sh h2::after{content:"";display:block;width:56px;height:1px;background:var(--tx);margin-top:.5em}.sh.center h2::after{margin-inline:auto}', bar: '.sh h2::before{content:"";display:block;width:40px;height:5px;border-radius:3px;background:var(--pb);margin-bottom:.6em}.sh.center h2::before{margin-inline:auto}', gradient: '.hero h1{background:linear-gradient(100deg,var(--tx) 30%,var(--pt) 90%);-webkit-background-clip:text;background-clip:text;color:transparent}', ornament: '.sh h2::after{content:"✦";display:block;font-size:.9rem;color:var(--pt);margin-top:.6em;letter-spacing:0}.sh.center h2::after{text-align:center}', dot: '.sh h2::after{content:".";color:var(--pt)}', mark: '.hero h1{text-decoration:underline;text-decoration-color:var(--pb);text-decoration-thickness:.12em;text-underline-offset:.08em}', squiggle: '.sh h2::after{content:"";display:block;width:90px;height:10px;margin-top:.4em;background:radial-gradient(circle at 5px 0,transparent 4px,var(--pt) 4.5px,var(--pt) 6px,transparent 6.5px) 0 2px/10px 8px repeat-x}.sh.center h2::after{margin-inline:auto}', marker: '.sh h2{background:linear-gradient(transparent 62%,var(--soft2) 62%);display:inline;box-decoration-break:clone;-webkit-box-decoration-break:clone}.sh .eb{display:flex;width:fit-content}.sh.center .eb,.center .sh .eb{margin-inline:auto}', italic: '.hero h1 em,.sh h2 em{font-style:italic}', number: '' }[S0.deco] || '';
    if (D.orn) css.push(deco);
    // cards and grids
    css.push('.grid{display:grid;gap:clamp(16px,2.2vw,28px);grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}.g2{grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr))}.g4{grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))}.two{display:grid;grid-template-columns:1fr 1fr;gap:clamp(28px,5vw,80px);align-items:center}.card{background:var(--cbg);border:var(--bd);border-radius:var(--r);box-shadow:var(--sh);padding:clamp(20px,2.4vw,30px);transition:transform .25s,box-shadow .25s;min-width:0}' + (S0.card === 'glass' ? '.card{background:color-mix(in srgb,var(--card) 70%,transparent);backdrop-filter:blur(14px)}' : '') + '.card h3{margin-bottom:.4em}.card p{color:var(--mu)}.card p:last-child{margin-bottom:0}.ico{display:inline-grid;place-items:center;width:48px;height:48px;border-radius:min(14px,var(--r));background:var(--soft);color:var(--pt);margin-bottom:16px}.ico .ic{width:24px;height:24px}.price{font-weight:700;color:var(--tx)}.svc:hover,.imgc .card:hover{transform:translateY(-3px)}.cm{margin:calc(clamp(20px,2.4vw,30px) * -1) calc(clamp(20px,2.4vw,30px) * -1) 20px;border-radius:var(--r) var(--r) 0 0;overflow:hidden}.imgc .cb{padding:0}');
    css.push('.nlist{list-style:none;margin:0;padding:0;border-top:1px solid var(--ln)}.nlist li{display:grid;grid-template-columns:64px 1fr auto;gap:20px;padding:24px 0;border-bottom:1px solid var(--ln);align-items:baseline}.nlist .n{font:600 .9rem var(--fb);color:var(--pt)}.nlist p{color:var(--mu);margin:0}.zig{display:grid;gap:clamp(40px,6vw,88px)}.zr{display:grid;grid-template-columns:1.1fr 1fr;gap:clamp(24px,5vw,72px);align-items:center}.zr:nth-child(even)>.pic{order:2}.zr p{color:var(--mu)}.bento{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.bento .b0{grid-column:span 2;grid-row:span 2}.bento .b0 .cm{margin-bottom:24px}.dl{max-width:860px;border-top:1px solid var(--ln)}.dl details{border-bottom:1px solid var(--ln);padding:6px 0}.dl summary{display:flex;justify-content:space-between;gap:16px;font:var(--hw) 1.35rem/1.3 var(--fh);padding:16px 0;cursor:pointer;list-style:none}.dl p{color:var(--mu)}.dl summary>span{flex:1}.dl+p.center{max-width:860px;margin:28px 0 0;text-align:start}');
    // pictures
    css.push('.pic{position:relative;display:block;overflow:hidden;border-radius:var(--r);background:var(--sf);aspect-ratio:4/3;isolation:isolate}.pic .fb,.pic img{position:absolute;inset:0;width:100%;height:100%}.pic img{object-fit:cover;transition:transform .6s ease}.pic.av{border-radius:50%;aspect-ratio:1}.ph-round{border-radius:calc(var(--r) * 1.6 + 8px)}.ph-arch{border-radius:999px 999px var(--r) var(--r)}.ph-blob{border-radius:62% 38% 46% 54%/48% 58% 42% 52%}.ph-frame{outline:1px solid var(--ln2);outline-offset:10px;border-radius:2px}.ph-tilt{transform:rotate(-2deg);box-shadow:var(--sh)}.ph-circle{border-radius:50%;aspect-ratio:1!important}.ph-duotone img{filter:grayscale(1) contrast(1.05)}.ph-duotone::after{content:"";position:absolute;inset:0;background:var(--pb);mix-blend-mode:color;opacity:.75;pointer-events:none}');
    // hero
    css.push('.hero{position:relative;padding-block:clamp(48px,7vw,104px) clamp(56px,8vw,120px);overflow:hidden}.hero .two{align-items:center}.hb{display:inline-flex;align-items:center;gap:.5em;flex-wrap:wrap;font-size:.9rem;font-weight:600;color:var(--tx);background:var(--soft);padding:7px 14px;border-radius:999px;margin-bottom:1.4em}.hb .ic{color:var(--pt)}.hb .sep{color:var(--mu)}.hero .lead{font-size:clamp(1.08rem,.6vw + 1rem,1.3rem);margin-top:1em}.rating{display:flex;align-items:center;gap:14px;margin-top:2em;font-size:.92rem;color:var(--mu)}.rating>span:not(.avs){display:grid;gap:2px}.rating b{color:var(--tx)}.avs{display:flex}.avs .pic{width:40px;height:40px;border:2px solid var(--bg);margin-inline-start:-10px;flex:none}.avs .pic:first-child{margin-inline-start:0}.stars{display:inline-flex;gap:2px;color:var(--st)}.stars svg{width:16px;height:16px;fill:currentColor}.stars .off{opacity:.25}.trust{margin-top:2.2em}.trust small{display:block;color:var(--mu);margin-bottom:10px}.logos{display:flex;flex-wrap:wrap;gap:12px 28px;list-style:none;margin:0;padding:0;color:var(--mu);font:700 1rem/1 var(--fb);letter-spacing:-.01em}.logos li{display:inline-flex;align-items:center;gap:8px}.logos svg{width:18px;height:18px;fill:currentColor}');
    css.push('.hmed{position:relative}.hmed>.pic,.hsp .pic{aspect-ratio:4/5}.fcard{position:absolute;inset-inline-start:-18px;bottom:28px;display:flex;gap:12px;align-items:center;background:var(--card);color:var(--tx);border:1px solid var(--ln);border-radius:16px;padding:12px 16px;box-shadow:0 18px 40px -18px rgba(0,0,0,.35);max-width:260px}.fcard .ico{margin:0;width:40px;height:40px}.fcard b{display:block;font-size:.95rem}.fcard small{color:var(--mu)}.h-center .hc,.h-mesh .hc{text-align:center;max-width:900px}.h-center .lead,.h-mesh .lead{margin-inline:auto}.h-center .btns,.h-mesh .btns,.h-center .rating,.h-mesh .rating{justify-content:center}.h-center .trust,.h-mesh .trust{display:grid;justify-items:center}.hm{margin-top:clamp(36px,5vw,64px)}.strip3{display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:16px;align-items:end}.strip3 .pic{aspect-ratio:3/4}.strip3 .pic:nth-child(2){aspect-ratio:4/5}');
    css.push('.h-full{min-height:min(88vh,820px);display:flex;align-items:flex-end;color:#fff}.h-full .hbg{position:absolute;inset:0;z-index:-1}.h-full .hbg .pic{position:absolute;inset:0;border-radius:0;aspect-ratio:auto;height:100%}.h-full .hbg::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.42),rgba(0,0,0,.66) 55%,rgba(0,0,0,.78))}.h-full .ht{max-width:760px}.h-full h1,.h-full .lead,.h-full .rating,.h-full .rating b,.h-full .trust small,.h-full .logos{color:#fff}.h-full .hb{background:rgba(255,255,255,.16);color:#fff;backdrop-filter:blur(6px)}.h-full .hb .ic,.h-full .hb .sep{color:#fff}.h-full .btn.ghost{color:#fff;border-color:rgba(255,255,255,.7)}.h-full .avs .pic{border-color:#000}.h-full h1{background:none;-webkit-background-clip:border-box;background-clip:border-box}');
    css.push('.mega{font-size:clamp(2.6rem,7vw + .5rem,calc(var(--h1) * 1.35));line-height:.98;max-width:16ch}.lrow{display:grid;grid-template-columns:1fr 1.4fr;gap:clamp(24px,5vw,72px);align-items:end;margin-top:clamp(24px,4vw,48px)}.lrow .pic{aspect-ratio:16/10}.bgrid{display:grid;grid-template-columns:1.3fr 1fr 1fr;grid-template-rows:auto auto;gap:16px}.bt{background:var(--sf);border-radius:var(--r);overflow:hidden;min-width:0}.bt.t1{grid-row:span 2;padding:clamp(24px,4vw,48px);display:flex;align-items:center}.bt.t2{grid-column:span 2}.bt .pic,.bt .mock{border-radius:0;height:100%;aspect-ratio:auto;min-height:220px}.bt.t4,.bt.t5{padding:24px}.bt.t4{background:var(--pb);color:var(--pc);display:grid;align-content:end}.bt.t4 .big{font:var(--hw) 3.2rem/1 var(--fh)}.bt.t4 span{color:var(--mup)}.bt.t5 p{margin:.6em 0;font-weight:500}.bt.t5 small{color:var(--mu)}.bt.t3 .pic{min-height:200px}');
    css.push('.meshbg{position:absolute;inset:0;z-index:-1;background:radial-gradient(40rem 26rem at 20% 10%,var(--g1),transparent 70%),radial-gradient(36rem 24rem at 80% 20%,var(--g2),transparent 70%),radial-gradient(30rem 20rem at 50% 90%,var(--g1),transparent 70%)}.phones{position:relative;display:flex;justify-content:center;gap:20px}.phones .mock.alt{transform:translateY(48px)}.coll{position:relative;display:grid;grid-template-columns:1.2fr 1fr;grid-template-rows:1fr 1fr;gap:16px;min-height:480px}.coll .c0{grid-row:span 2;aspect-ratio:auto}.coll .c1,.coll .c2{aspect-ratio:auto}.coll .fcard{inset-inline-start:auto;inset-inline-end:-12px;bottom:-16px}.halves{display:grid;grid-template-columns:1fr 1fr;min-height:min(86vh,760px);margin-block:calc(clamp(48px,7vw,104px) * -1) calc(clamp(56px,8vw,120px) * -1)}.halves .hl{display:flex;align-items:center;padding:clamp(32px,6vw,96px);background:var(--sf)}.halves .hr .pic,.halves .hr .mock{height:100%;border-radius:0;aspect-ratio:auto}');
    // mockups
    css.push('.mock{font-family:' + FS.system + ';color:#1d2330;text-transform:none;letter-spacing:0}.mock.br{background:#fff;border:1px solid rgba(0,0,0,.08);border-radius:14px;box-shadow:0 30px 60px -24px rgba(15,23,42,.35);overflow:hidden;text-align:start}.mock .bar{display:flex;gap:6px;align-items:center;padding:10px 14px;background:#f3f4f6;border-bottom:1px solid #e5e7eb}.mock .bar i{width:10px;height:10px;border-radius:50%;background:#d1d5db}.mock .bar span{margin-inline-start:12px;font-size:.72rem;color:#4b5563;background:#fff;border-radius:6px;padding:3px 10px}.mb2{display:grid;grid-template-columns:52px 1fr}.mb2 aside{background:#f8fafc;border-inline-end:1px solid #eef0f3;display:grid;gap:12px;padding:14px 10px;align-content:start}.mb2 aside b{display:grid;place-items:center;height:30px;border-radius:8px;background:var(--pb);color:var(--pc);font-size:.75rem}.mb2 aside i{height:8px;border-radius:4px;background:#e5e7eb}.mc{padding:16px;display:grid;gap:14px}.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.kpis div{border:1px solid #eef0f3;border-radius:10px;padding:10px}.kpis small{display:block;font-size:.66rem;color:#4b5563}.kpis b{font-size:1rem}.kpis em{font-style:normal;font-size:.66rem;color:#047857;margin-inline-start:6px}.chart{height:96px;border:1px solid #eef0f3;border-radius:10px;padding:8px}.chart svg{width:100%;height:100%}.chart polyline{fill:none;stroke:var(--pb);stroke-width:2.5}.chart polygon{fill:var(--pb);opacity:.12}.rows{list-style:none;margin:0;padding:0;font-size:.76rem}.rows li{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid #f1f2f4}.rows b{margin-inline-start:auto;color:#111827}.dot{width:8px;height:8px;border-radius:50%;background:var(--pb)}.dot.d1{background:#f59e0b}.dot.d2{background:#10b981}.dot.d3{background:#6366f1}');
    css.push('.mock.ph{width:min(260px,70vw);aspect-ratio:9/19;border-radius:40px;background:#0b0c10;padding:10px;box-shadow:0 40px 70px -30px rgba(0,0,0,.5)}.mock.ph .scr{height:100%;border-radius:31px;background:#f6f7fb;overflow:hidden;display:flex;flex-direction:column;gap:10px;padding:12px 14px;font-size:.78rem}.sb{display:flex;justify-content:space-between;font-size:.66rem;font-weight:700;color:#111}.ah{display:flex;justify-content:space-between;align-items:center}.ah b{font-size:.95rem;color:#111}.ah .mk{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--pb);color:var(--pc);font-size:.66rem;font-weight:700}.hcard{background:var(--pb);color:var(--pc);border-radius:16px;padding:14px;display:grid;gap:4px}.hcard small{opacity:.9}.pbar{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.3)}.pbar i{display:block;height:100%;border-radius:3px;background:currentColor}.mock .li{display:flex;gap:10px;align-items:center;background:#fff;border-radius:12px;padding:9px}.mock .li .ico{width:30px;height:30px;margin:0;border-radius:9px;background:#eef2ff;color:#3730a3}.mock .li .ico .ic{width:16px;height:16px}.mock .li b{display:block;color:#111;font-size:.76rem}.mock .li small{color:#4b5563;font-size:.68rem}.tb{margin-top:auto;display:flex;justify-content:space-around;padding:8px;background:#fff;border-radius:14px}.tb i{width:18px;height:18px;border-radius:6px;background:#d1d5db}.tb i:first-child{background:var(--pb)}');
    // products, menu
    css.push('.pgrid{display:grid;gap:clamp(14px,2vw,24px)}.pgrid.g4{grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr))}.pgrid.g3{grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}.pgrid.g2{grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr))}.pgrid.scroller{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:12px}.pgrid.scroller .pc{flex:0 0 min(78%,280px);scroll-snap-align:start}.pgrid.feat{grid-template-columns:repeat(4,1fr)}.pgrid.feat .pc:first-child{grid-column:span 2;grid-row:span 2}.pc{position:relative;min-width:0}.pm{position:relative;border-radius:var(--r);overflow:hidden}.pm .pic{aspect-ratio:4/5;border-radius:var(--r)}.rowp .pm .pic{aspect-ratio:5/4}.pc:hover .pic img{transform:scale(1.05)}.tag{position:absolute;top:12px;inset-inline-start:12px;background:#111318;color:#fff;font:700 .72rem/1 var(--fb);padding:6px 9px;border-radius:999px;letter-spacing:.03em}.tag.sale{background:#b91c1c}.qa{position:absolute;inset-inline:12px;bottom:12px;opacity:0;transform:translateY(8px);transition:.25s}.qa .btn{width:100%}.pc:hover .qa,.pc:focus-within .qa{opacity:1;transform:none}@media (hover:none){.qa{opacity:1;transform:none;position:static;margin-top:10px}}.pb{padding:14px 2px 0}.pb h3{font-size:1.02rem;margin:0 0 4px}.pb h3 a{color:var(--tx);text-decoration:none}.pb p{color:var(--mu);font-size:.95rem}.pp{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin:0}.pp s{color:var(--mu);font-size:.9rem}.pp .rv{display:inline-flex;align-items:center;gap:4px;margin-inline-start:auto}.pp small{color:var(--mu)}.over .pb{position:absolute;inset-inline:0;bottom:0;padding:16px;background:linear-gradient(transparent,rgba(0,0,0,.78));color:#fff;border-radius:0 0 var(--r) var(--r)}.over .pb h3 a,.over .pb b,.over .pp small,.over .pp s{color:#fff}.over .qa{top:12px;bottom:auto;inset-inline:auto 12px;width:auto}');
    css.push('.fbar{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:28px}.chips{display:flex;flex-wrap:wrap;gap:8px}.chips button{min-height:40px;padding:0 16px;border-radius:999px;border:1px solid var(--ln2);background:transparent;color:var(--tx);font:500 .92rem var(--fb);cursor:pointer}.chips button[aria-selected="true"]{background:var(--pb);border-color:var(--pb);color:var(--pc)}.srch{display:flex;align-items:center;gap:8px;border:1px solid var(--ln2);border-radius:999px;padding:0 14px;min-height:44px;flex:1 1 220px;max-width:360px;color:var(--mu)}.srch.wide{max-width:640px;margin-bottom:24px}.srch input{border:0;background:transparent;color:var(--tx);font:inherit;min-height:42px;width:100%;outline:0}.fbar select{min-height:44px;border-radius:999px;border:1px solid var(--ln2);background:var(--bg);color:var(--tx);padding:0 14px;font:inherit}.empty{color:var(--mu)}');
    css.push('.menu{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:8px clamp(24px,5vw,64px)}.mi{display:flex;gap:16px;align-items:flex-start;padding:18px 0;border-bottom:1px solid var(--ln)}.mi>div{flex:1;min-width:0}.mr{display:flex;align-items:baseline;gap:10px}.mr h3{margin:0;font-size:1.08rem}.dots{flex:1;border-bottom:1.5px dotted var(--ln2);transform:translateY(-4px);min-width:16px}.mi p{color:var(--mu);margin:.3em 0 0;font-size:.96rem}.mi .th{width:72px;height:72px;aspect-ratio:1;border-radius:50%;flex:none}.mc2{display:grid;grid-template-columns:140px 1fr;gap:18px;align-items:center;padding:12px;border:1px solid var(--ln);border-radius:var(--r);background:var(--cbg)}.mc2 .pic{aspect-ratio:1;border-radius:calc(var(--r) * .7)}.mc2 .mr{justify-content:space-between}.mc2 p{color:var(--mu);font-size:.95rem;margin:.4em 0}.btn.add{min-width:40px;padding:0 12px}');
    // gallery, slider, lightbox
    css.push('.gal{display:grid;gap:14px}.gal figure{margin:0;position:relative}.gal .lb{all:unset;display:block;width:100%;cursor:zoom-in;border-radius:var(--r)}.gal .lb:focus-visible{outline:3px solid var(--pt)}.gal figcaption{font-size:.9rem;color:var(--mu);padding-top:8px}.gal .pic img{transition:transform .5s}.gal figure:hover .pic img{transform:scale(1.04)}.masonry{display:block;columns:3 260px;column-gap:14px}.masonry figure{break-inside:avoid;margin-bottom:14px}.masonry .pic{aspect-ratio:auto;height:auto}.masonry .pic img{position:relative;height:auto}.masonry .pic .fb{position:absolute}.ugrid{grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr))}.feature{grid-template-columns:repeat(3,1fr)}.feature figure:first-child{grid-column:span 2;grid-row:span 2}.feature figure:first-child .pic{height:100%;aspect-ratio:auto;min-height:300px}.scroller{display:flex;overflow-x:auto;scroll-snap-type:x mandatory}.gal.scroller figure{flex:0 0 min(80%,380px);scroll-snap-align:start}.polar{grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:28px}.polar figure{background:#fff;padding:12px 12px 4px;box-shadow:0 12px 30px -12px rgba(0,0,0,.3);transform:rotate(-1.5deg)}.polar figure:nth-child(even){transform:rotate(1.8deg)}.polar figcaption{color:#3f3f46;text-align:center}.strip{grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}.strip .pic{aspect-ratio:3/4}');
    css.push('.lbx{position:fixed;inset:0;z-index:90;background:rgba(8,9,12,.92);display:grid;place-items:center;padding:24px}.lbx[hidden]{display:none}.lbx img{max-height:84vh;width:auto;border-radius:8px}.lbx .ib{position:absolute;color:#fff;border-color:rgba(255,255,255,.4);background:rgba(0,0,0,.4)}.lbx .x{top:16px;inset-inline-end:16px}.lbx .pv{inset-inline-start:16px}.lbx .nx{inset-inline-end:16px}.lbx p{color:#fff;margin-top:10px;text-align:center}.slider{position:relative;overflow:hidden}.track{display:flex;transition:transform .5s ease}.slide{flex:0 0 100%;margin:0;padding:0 clamp(0px,6vw,80px);text-align:center}.slide blockquote{font:var(--hw) clamp(1.3rem,1.6vw + 1rem,2rem)/1.35 var(--fh);margin:0 auto 1em;max-width:30ch;letter-spacing:var(--ls)}.slide figcaption{display:flex;flex-direction:column;align-items:center;gap:8px}.slide .av{width:56px;height:56px}.gs .slide{padding:0}.gs .pic{aspect-ratio:2/1;border-radius:var(--r)}.gs figcaption{padding-top:10px;color:var(--mu)}.sctl{display:flex;justify-content:center;align-items:center;gap:16px;margin-top:20px}.sctl .dots{display:flex;gap:8px;border:0;flex:none;transform:none}.sctl .dots button{width:10px;height:10px;border-radius:50%;border:0;padding:0;background:var(--ln2);cursor:pointer}.sctl .dots button[aria-current="true"]{background:var(--pt);width:26px;border-radius:5px}');
    // testimonials, stats, team, faq
    css.push('.quote blockquote{margin:14px 0 20px;font-size:1.05rem;color:var(--tx);line-height:1.6}.quote figcaption{display:flex;align-items:center;gap:12px}.quote figcaption .av{width:44px;height:44px;flex:none}.quote figcaption span{display:grid}.quote small{color:var(--mu)}.quote.sm{width:340px;flex:none}.bigq{display:grid;grid-template-columns:minmax(0,.8fr) 1.4fr;gap:clamp(24px,5vw,72px);align-items:center;margin:0}.bigq .pic{aspect-ratio:4/5}.bigq blockquote{font:var(--hw) clamp(1.5rem,2vw + 1rem,2.5rem)/1.3 var(--fh);margin:.4em 0;letter-spacing:var(--ls)}.wall{columns:3 280px;column-gap:20px}.wall .card{break-inside:avoid;margin-bottom:20px;display:block}.rsum{display:grid;grid-template-columns:300px 1fr;gap:28px;align-items:start}.score{text-align:center;position:sticky;top:96px}.score>b{display:block;font:var(--hw) 4rem/1 var(--fh)}.score small{display:block;color:var(--mu);margin:6px 0 16px}.rb{display:grid;grid-template-columns:36px 1fr;gap:8px;align-items:center;font-size:.85rem}.rb i{height:8px;border-radius:4px;background:var(--ln)}.rb em{display:block;height:100%;border-radius:4px;background:var(--st)}.qm .mq{display:inline-flex;gap:20px;animation:mq 50s linear infinite;align-items:stretch;white-space:normal}');
    css.push('.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:24px;text-align:center}.stats b{display:block;font:var(--hw) clamp(2.2rem,3vw + 1rem,3.4rem)/1.05 var(--fh);color:var(--tx);letter-spacing:var(--ls)}.stats span{color:var(--mu)}.sv1>div{background:var(--cbg);border:var(--bd);border-radius:var(--r);padding:24px;box-shadow:var(--sh)}.sv3>div+div{border-inline-start:1px solid var(--ln)}.sv3{gap:0}.sv4>div{text-align:start}.ab .stats{text-align:start;margin:1.6em 0}.ab .stats b{font-size:2rem}');
    css.push('.team{display:grid;gap:24px;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr))}.mem{margin:0}.mem .pic{aspect-ratio:4/5}.mem figcaption{padding-top:12px;display:grid}.mem span{color:var(--mu)}.tround{text-align:center;grid-template-columns:repeat(auto-fill,minmax(min(100%,180px),1fr))}.tround .pic{width:150px;height:150px;margin:0 auto}.trows .mem{display:grid;grid-template-columns:96px 1fr;gap:18px;align-items:center}.trows .pic{aspect-ratio:1;border-radius:50%}.trows figcaption{padding:0}.tover .mem{position:relative}.tover figcaption{position:absolute;inset-inline:12px;bottom:12px;background:var(--card);color:var(--tx);border-radius:12px;padding:10px 14px}.thz{display:flex;overflow-x:auto;scroll-snap-type:x mandatory}.thz .mem{flex:0 0 min(70%,260px);scroll-snap-align:start}.tmin{grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));border-top:1px solid var(--ln)}.tmin .mem{padding:18px 0;border-bottom:1px solid var(--ln)}');
    css.push('.faq{max-width:860px}.faq.two{max-width:none;display:grid;grid-template-columns:1fr 1fr;gap:0 40px}.fq{align-items:start}.fq .faq{max-width:none}.faq details{border-bottom:1px solid var(--ln)}.faq summary{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:20px 0;font-weight:600;font-size:1.06rem;cursor:pointer;list-style:none}.faq summary::-webkit-details-marker,.dl summary::-webkit-details-marker{display:none}.faq summary::after,.dl summary::after{content:"+";font-size:1.5rem;font-weight:300;color:var(--pt);transition:transform .2s;flex:none}.faq details[open] summary::after,.dl details[open] summary::after{transform:rotate(45deg)}.faq details p{color:var(--mu);padding-bottom:18px;margin:0}.faq .n,.cur .n{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--soft);color:var(--tx);font-size:.85rem;margin-inline-end:12px;flex:none}.faq summary small{margin-inline-start:auto;color:var(--mu);font-weight:400}.qgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:28px 48px;margin:0}.qgrid dt{font-weight:700;margin-bottom:6px}.qgrid dd{margin:0;color:var(--mu)}');
    // pricing, cta, forms, contact
    css.push('.ptog{display:inline-flex;gap:4px;padding:4px;border:1px solid var(--ln2);border-radius:999px;margin:0 auto 32px;position:relative;left:50%;transform:translateX(-50%)}[dir="rtl"] .ptog{left:auto;right:50%;transform:translateX(50%)}.ptog button{min-height:40px;padding:0 16px;border-radius:999px;border:0;background:transparent;color:var(--tx);font:600 .9rem var(--fb);cursor:pointer}.ptog button[aria-pressed="true"]{background:var(--pb);color:var(--pc)}.plans{align-items:stretch}.plan{position:relative;display:flex;flex-direction:column}.plan ul{list-style:none;padding:0;margin:0 0 24px;display:grid;gap:10px;flex:1}.plan li{display:flex;gap:10px;align-items:flex-start;color:var(--tx)}.plan li .ic{color:var(--ok);margin-top:.25em}.amt{margin:.2em 0 1em}.amt b{font:var(--hw) 2.6rem/1 var(--fh);letter-spacing:var(--ls)}.amt span{color:var(--mu);margin-inline-start:4px}.plan.hot{border:2px solid var(--pb)}.pv3 .plan.hot{background:var(--dk);color:var(--dtx);--tx:var(--dtx);--mu:var(--dmu);--ok:#86efac;border-color:var(--dk)}.pv3 .plan.hot .btn{background:var(--pb);color:var(--pc)}.badge{position:absolute;top:-13px;inset-inline-start:24px;background:var(--pb);color:var(--pc);font:700 .75rem/1 var(--fb);padding:7px 12px;border-radius:999px}.prow{display:grid;gap:14px}.plan.row{flex-direction:row;align-items:center;gap:24px;flex-wrap:wrap}.plan.row>div{flex:1 1 260px}.plan.row .amt{margin:0}.tblw{overflow-x:auto}.cmp{width:100%;border-collapse:collapse;min-width:560px}.cmp th,.cmp td{padding:14px;border-bottom:1px solid var(--ln);text-align:center}.cmp tbody th{text-align:start;font-weight:500}.cmp .amt b{font-size:1.6rem}.cmp .ok{color:var(--ok);margin:auto}');
    css.push('.ctab{display:flex;align-items:center;justify-content:space-between;gap:24px 40px;flex-wrap:wrap;background:var(--pb);color:var(--pc);border-radius:calc(var(--r) * 1.2);padding:clamp(32px,5vw,64px)}.ctab h2{color:var(--pc);margin-bottom:.3em}.ctab p{color:var(--mup);margin:0;max-width:56ch}.ctab>div{flex:1 1 380px}.btn.inv{background:var(--pc);color:var(--pb);border-color:var(--pc)}.ctab.c2{flex-direction:column;text-align:center}.ctab.c2 p{margin-inline:auto}.ctab.c5{background:transparent;color:var(--tx);border:var(--bd);border-width:2px}.ctab.c5 h2{color:var(--tx)}.ctab.c5 p{color:var(--mu)}.ctab.c5 .btn.inv{background:var(--pb);color:var(--pc);border-color:var(--pb)}.ctab.withpic{padding:0;overflow:hidden;align-items:stretch}.ctab.withpic>div{padding:clamp(32px,5vw,56px);display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:20px}.ctab.withpic .pic{flex:1 1 320px;border-radius:0;aspect-ratio:auto;min-height:260px}.ctab.photo{position:relative;overflow:hidden;background:#111;min-height:340px;color:#fff}.ctab.photo .cbg{position:absolute;inset:0}.ctab.photo .cbg .pic{position:absolute;inset:0;border-radius:0;aspect-ratio:auto;height:100%}.ctab.photo .cbg::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,.62)}.ctab.photo .cin{position:relative;flex:1}.ctab.photo h2,.ctab.photo p{color:#fff}.ctab.photo .btn.inv{background:#fff;color:#111;border-color:#fff;margin-top:20px}.ctab.split .nlf{flex:1 1 320px}.ctab .nlf input{border-color:transparent}');
    css.push('.cf{display:grid;gap:16px}.fr{display:grid;gap:6px;min-width:0}.fr2{display:grid;grid-template-columns:1fr 1fr;gap:16px}.fr label,.fr legend{font-weight:600;font-size:.92rem}input,select,textarea{font:inherit;color:var(--tx);background:var(--bg);border:1px solid var(--ln2);border-radius:min(var(--r),12px);padding:12px 14px;min-height:48px;width:100%}textarea{resize:vertical}input:focus,select:focus,textarea:focus{outline:2px solid var(--pt);outline-offset:1px}fieldset{border:0;padding:0;margin:0}.rd{display:inline-flex;gap:8px;align-items:center;margin-inline-end:18px;font-weight:400}.rd input{width:auto;min-height:0}.note{font-size:.85rem;color:var(--mu);margin:0}.nlf{display:flex;gap:10px;flex-wrap:wrap}.nlf input{flex:1 1 220px}.nl{text-align:center;max-width:720px;margin-inline:auto}.nl .sh{margin-inline:auto}.nl .nlf{justify-content:center}');
    css.push('.cl{list-style:none;padding:0;margin:24px 0 0;display:grid;gap:18px}.cl li{display:flex;gap:14px;align-items:flex-start}.cl .ic{color:var(--pt);margin-top:3px}.cl b{display:block}.cl span{color:var(--mu)}.ct{align-items:start}.ct .pic{margin-top:28px;aspect-ratio:16/10}.ccards .card{display:grid;gap:4px;text-align:center;justify-items:center}.ccards .ico{margin-bottom:8px}.narrow .cf{margin-top:28px}.map{position:relative;aspect-ratio:16/7;border-radius:var(--r);overflow:hidden;border:1px solid var(--ln);background:var(--sf)}.map iframe{position:absolute;inset:0;width:100%;height:100%;border:0}.hrs table,.tt{width:100%;border-collapse:collapse}.hrs th,.hrs td,.tt th,.tt td{padding:12px 6px;border-bottom:1px solid var(--ln);text-align:start}.hrs td{text-align:end;color:var(--mu)}.open-now{display:inline-flex;gap:8px;align-items:center;font-weight:600;color:var(--ok)}.open-now.closed{color:var(--bad)}.open-now::before{content:"";width:9px;height:9px;border-radius:50%;background:currentColor}.hw{align-items:start}.bk{align-items:start}.bk .hrs{margin-top:20px}');
    // about, story, values, timeline, blog, jobs, cart, legal, misc
    css.push('.ab .pic{aspect-ratio:4/5}.ab.rev>div:first-child{order:2}.duo{position:relative;display:grid;grid-template-columns:1fr .7fr;gap:16px;align-items:end}.duo .pic:last-child{aspect-ratio:1;margin-bottom:-28px}.stmt .big{font:var(--hw) clamp(1.6rem,2.4vw + 1rem,3rem)/1.2 var(--fh);letter-spacing:var(--ls);max-width:28ch;margin-bottom:1.2em}.stmt .grid h3{font-size:1.1rem}.stmt .grid p{color:var(--mu)}.sig{font-style:italic;color:var(--mu)}.ticks{list-style:none;padding:0;margin:1em 0;display:grid;gap:10px}.ticks li{display:flex;gap:10px;align-items:center}.ticks .ic{color:var(--ok)}.mission{margin:1.6em 0 0;padding:20px 24px;border-inline-start:4px solid var(--pb);background:var(--sf);border-radius:0 var(--r) var(--r) 0;font-size:1.08rem}.tline,.tl{list-style:none;margin:0;padding:0;border-inline-start:2px solid var(--ln);display:grid;gap:28px}.tline li,.tl li{position:relative;padding-inline-start:28px;display:grid;grid-template-columns:110px 1fr;gap:16px}.tline li::before,.tl li::before{content:"";position:absolute;inset-inline-start:-7px;top:.4em;width:12px;height:12px;border-radius:50%;background:var(--pb)}.tline b,.tl .tm{font:var(--hw) 1.2rem var(--fh);color:var(--pt)}.tline p,.tl p{color:var(--mu);margin:0}');
    css.push('.post{display:grid;gap:14px;align-content:start}.post .pic{aspect-ratio:16/10}.post h3 a{color:var(--tx);text-decoration:none}.post h3 a:hover{color:var(--pt)}.post .eb{margin:0}.post p{color:var(--mu);margin:0}.blist{display:grid;gap:24px}.blist .post{grid-template-columns:minmax(0,280px) 1fr;align-items:center}.bf{display:grid;gap:28px}.post.big{grid-template-columns:1.3fr 1fr;align-items:center}.post.big h3{font-size:1.8rem}.postp h1{font-size:clamp(2rem,3vw + 1rem,3.4rem)}.postp>.wrap>.pic{aspect-ratio:2/1;margin:32px 0}.prose p{font-size:1.12rem;line-height:1.8}.crumbs{font-size:.9rem;color:var(--mu)}.crumbs a{color:var(--mu)}.jobs{list-style:none;padding:0;margin:0;display:grid;gap:14px}.jobs li{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}.jobs h3{margin:0}.jobs p{margin:0}.vals .card{background:var(--cbg)}');
    css.push('.cartv{display:grid;grid-template-columns:1.4fr 1fr;gap:32px;align-items:start}.cart-items{display:grid;gap:12px}.crow{display:grid;grid-template-columns:1fr auto auto;gap:12px;align-items:center;padding:14px 0;border-bottom:1px solid var(--ln)}.crow .q{display:inline-flex;align-items:center;gap:6px}.crow .q button{width:36px;height:36px;border-radius:50%;border:1px solid var(--ln2);background:transparent;color:var(--tx);cursor:pointer;font-size:1.1rem}.tot{display:flex;justify-content:space-between;font-size:1.2rem}.toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:var(--dk);color:var(--dtx);padding:12px 20px;border-radius:999px;z-index:95;box-shadow:0 10px 30px rgba(0,0,0,.3)}.toast[hidden]{display:none}.legal{max-width:760px}.legal h2{font-size:1.4rem;margin-top:1.8em}.legal p,.legal li{color:var(--tx)}.legal ul{padding-inline-start:1.2em}.ph-head{padding-block:clamp(40px,6vw,80px) clamp(24px,3vw,40px);background:var(--sf)}.ph-head h1{font-size:clamp(2.2rem,3vw + 1rem,3.6rem);margin:0}.ph-head .lead{margin:.8em 0 0}');
    css.push('.pdp .two{align-items:start}.pdg .pic{aspect-ratio:1}.pdi h1{font-size:clamp(1.8rem,2vw + 1rem,2.8rem)}.pdi .pp b{font-size:1.5rem}.relh{margin-top:clamp(48px,6vw,88px);font-size:1.6rem}.lstrip .logos{justify-content:center}.prog{max-width:760px;margin-inline:auto;text-align:center}.prog .pg b{font:var(--hw) 2.4rem var(--fh)}.prog .pbar{display:block;height:14px;border-radius:7px;background:var(--ln);margin:16px 0;overflow:hidden}.prog .pbar em{display:block;height:100%;background:var(--pb)}.links{max-width:520px;margin:0 auto;display:grid;gap:14px}.links .lk{width:100%;min-height:58px}.skills{display:grid;gap:14px;max-width:760px}.sk{display:grid;gap:6px}.sk i{display:block;height:10px;border-radius:5px;background:var(--ln)}.sk em{display:block;height:100%;border-radius:5px;background:var(--pb)}.tabl{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}.tabl button{min-height:42px;padding:0 18px;border-radius:999px;border:1px solid var(--ln2);background:transparent;color:var(--tx);cursor:pointer;font:600 .92rem var(--fb)}.tabl button[aria-selected="true"]{background:var(--pb);color:var(--pc);border-color:var(--pb)}.tt td{color:var(--mu)}.tt td b{color:var(--tx)}');
    css.push('.docs{display:grid;grid-template-columns:260px 1fr;gap:40px;align-items:start}.docs aside{position:sticky;top:90px}.docs aside ul{list-style:none;padding:0;margin:16px 0 0;display:grid;gap:4px}.docs aside a{color:var(--tx);text-decoration:none;display:block;padding:6px 10px;border-radius:8px}.docs aside a:hover{background:var(--sf)}.dmain article{padding-bottom:28px;border-bottom:1px solid var(--ln);margin-bottom:28px}pre{background:var(--dk);color:var(--dtx);padding:16px;border-radius:10px;overflow-x:auto}.status{max-width:860px;display:grid;gap:12px}.allok{display:flex;gap:10px;align-items:center;padding:18px;border-radius:var(--r);background:var(--soft);font-weight:700}.allok .ic{color:var(--ok)}.srow{display:grid;grid-template-columns:1fr auto;gap:8px;padding:14px 0;border-bottom:1px solid var(--ln)}.srow .up{color:var(--ok);font-weight:600}.bars{grid-column:1/-1;display:flex;gap:3px}.bars i{flex:1;height:28px;border-radius:3px;background:var(--ok);opacity:.8}.bars i.w{background:#d97706}.cu .pic{aspect-ratio:4/3}');
    // footer
    css.push('.ftr{background:' + (D.v.foot === 3 || D.v.foot === 5 ? 'var(--dk)' : 'var(--sf)') + ';color:var(--tx);padding-block:clamp(48px,6vw,88px) 28px;margin-top:0;' + (D.v.foot === 3 || D.v.foot === 5 ? '--tx:var(--dtx);--mu:var(--dmu);--ln:var(--dln);--pt:var(--dpt);' : '') + '}.ftr a{color:var(--mu);text-decoration:none}.ftr a:hover{color:var(--tx);text-decoration:underline}.fg{display:grid;grid-template-columns:1.4fr repeat(3,1fr);gap:32px}.fg h3{font-size:.85rem;text-transform:uppercase;letter-spacing:.08em;font-family:var(--fb);margin-bottom:14px}.fg ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}.fg p{color:var(--mu);max-width:36ch}.ftr .logo{margin-bottom:16px}.fbig{font:var(--hw) clamp(2.6rem,9vw,8rem)/.9 var(--fh);letter-spacing:-.04em;margin:0 0 40px;color:var(--tx);overflow-wrap:anywhere}.copy{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:48px;padding-top:24px;border-top:1px solid var(--ln);font-size:.88rem;color:var(--mu)}.copy a{color:var(--mu)}.f2 .fg{grid-template-columns:1fr;text-align:center;justify-items:center}.f2 .fg ul{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 20px}.soc{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.soc a{display:inline-flex;padding:8px 12px;border:1px solid var(--ln);border-radius:999px;font-size:.85rem}.fnl{display:flex;justify-content:space-between;gap:24px;align-items:center;flex-wrap:wrap;padding-bottom:40px;margin-bottom:40px;border-bottom:1px solid var(--ln)}.fnl h3{font-size:1.5rem;text-transform:none;letter-spacing:var(--ls);font-family:var(--fh);margin:0}.fnl .nlf{flex:1 1 320px;max-width:480px}.ftr input{background:transparent}');
    css.push('.wa{position:fixed;inset-inline-end:20px;bottom:20px;z-index:50;display:grid;place-items:center;width:58px;height:58px;border-radius:50%;background:#128c3d;color:#fff;box-shadow:0 10px 25px -5px rgba(0,0,0,.35)}.page[hidden]{display:none}');
    // motion
    var anim = { up: 'translateY(24px)', fade: 'none', zoom: 'scale(.96)', slide: 'translateX(-24px)' }[S0.anim] || 'translateY(24px)';
    css.push('html.js .rv{opacity:0;transform:' + anim + ';transition:opacity .7s ease,transform .7s cubic-bezier(.2,.7,.2,1)}html.js .rv.in{opacity:1;transform:none}.card:hover{box-shadow:var(--sh)}@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}html.js .rv{opacity:1;transform:none}}@media print{html.js .rv{opacity:1;transform:none}.hdr,.ann,.wa,.tools{display:none}.page[hidden]{display:block}}');
    // responsive
    css.push('@media (max-width:1000px){.fg{grid-template-columns:1fr 1fr}.bgrid{grid-template-columns:1fr 1fr}.bt.t1{grid-column:span 2;grid-row:auto}.bt.t2{grid-column:span 2}.pgrid.feat{grid-template-columns:repeat(2,1fr)}.rsum{grid-template-columns:1fr}.score{position:static}.docs{grid-template-columns:1fr}.docs aside{position:static}}');
    css.push('@media (max-width:860px){#nav{position:fixed;inset:72px 0 auto;background:var(--bg);border-bottom:1px solid var(--ln);padding:12px 16px 20px;display:none;max-height:calc(100vh - 72px);overflow:auto}#nav.open{display:block!important}#nav ul{flex-direction:column}#nav a{padding:14px 12px;font-size:1.06rem}.mb{display:inline-grid}.hcta{display:none}.n1 .tools{position:static}.n1 .logo{width:auto;margin-inline:0 auto}.n1 .nav{justify-content:space-between}.n3 .nav{border-radius:18px}.two,.zr,.lrow,.bigq,.cartv,.post.big,.halves{grid-template-columns:1fr}.zr:nth-child(even)>.pic{order:0}.ab.rev>div:first-child{order:0}.halves{margin:0}.halves .hr{min-height:300px}.hmed>.pic,.hsp .pic{aspect-ratio:4/3}.fcard{inset-inline-start:12px;bottom:12px}.coll{min-height:340px}.coll .fcard{inset-inline-end:12px;bottom:12px}.bento{grid-template-columns:1fr}.bento .b0{grid-column:auto;grid-row:auto}.feature{grid-template-columns:1fr 1fr}.faq.two{grid-template-columns:1fr}.sv3>div+div{border:0}.tline li,.tl li{grid-template-columns:1fr;gap:4px}.blist .post{grid-template-columns:1fr}.phones .mock.alt{display:none}.strip3{grid-template-columns:1fr 1fr}.strip3 .pic:nth-child(3){display:none}}');
    css.push('@media (max-width:560px){body{font-size:1rem}.fr2{grid-template-columns:1fr}.fg{grid-template-columns:1fr}.bgrid{grid-template-columns:1fr}.bt.t1,.bt.t2{grid-column:auto}.nlist li{grid-template-columns:44px 1fr}.nlist .price{grid-column:2}.mc2{grid-template-columns:96px 1fr}.pgrid.g4,.pgrid.g3{grid-template-columns:repeat(2,minmax(0,1fr))}.pgrid.feat .pc:first-child{grid-column:span 2;grid-row:auto}.pp .rv{display:none}.feature{grid-template-columns:1fr}.feature figure:first-child{grid-column:auto}.masonry{columns:2 140px}.btns .btn{flex:1 1 auto}.ctab{padding:28px 22px}.logo .ln{max-width:46vw}.mi .th{width:56px;height:56px}.trows .mem{grid-template-columns:72px 1fr}.wall{columns:1}.hero{padding-top:32px}.hb{font-size:.82rem}.tabl button{padding:0 12px}}');
    return ctx.fontFaces.join('') + css.join('\n');
  }

  // ---------- the script inside every generated site (no libraries, works offline) ----------
  function siteScript(CFG) {
    var d = document, root = d.documentElement, $$ = function (s, el) { return Array.prototype.slice.call((el || d).querySelectorAll(s)); };
    root.classList.add('js');
    var store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
    // theme
    var th = store.get(CFG.key + '-theme'); if (th === 'dark' || th === 'light') root.setAttribute('data-theme', th); else root.setAttribute('data-theme', CFG.mode);
    $$('#tt,#tt-l2').forEach(function (b) { b.setAttribute('aria-pressed', root.getAttribute('data-theme') === 'dark'); b.addEventListener('click', function () { var n = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; root.setAttribute('data-theme', n); store.set(CFG.key + '-theme', n); $$('#tt,#tt-l2').forEach(function (x) { x.setAttribute('aria-pressed', n === 'dark'); }); }); });
    // mobile menu
    $$('#mb,#mb-l2').forEach(function (mb) { mb.addEventListener('click', function () { var nav = mb.closest('header').querySelector('nav'), o = !nav.classList.contains('open'); nav.classList.toggle('open', o); mb.setAttribute('aria-expanded', o); }); });
    var hdr = d.querySelector('.hdr'); if (hdr) addEventListener('scroll', function () { hdr.classList.toggle('scrolled', scrollY > 8); }, { passive: true });
    // pages (hash routes like #/about, #/p/blue-mug, #/post/hello)
    function show(id, anchor) {
      var pages = $$('.page'); if (!pages.length) return;
      if (!pages.some(function (p) { return p.getAttribute('data-page') === id; })) id = 'home';
      pages.forEach(function (p) { p.hidden = p.getAttribute('data-page') !== id; });
      $$('#nav a, #nav-l2 a, .ftr a').forEach(function (a) { var on = a.getAttribute('data-nav') === id || a.getAttribute('href') === '#/' + (id === 'home' ? '' : id); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      var cur = pages.filter(function (p) { return !p.hidden; })[0]; if (cur && cur.getAttribute('data-title')) d.title = cur.getAttribute('data-title');
      $$('#nav,#nav-l2').forEach(function (n) { n.classList.remove('open'); }); $$('#mb,#mb-l2').forEach(function (m) { m.setAttribute('aria-expanded', 'false'); });
      if (anchor) { var t = d.getElementById(anchor); if (t) { t.scrollIntoView(); return; } }
      scrollTo(0, 0); reveal();
    }
    function route() {
      var h = decodeURIComponent(location.hash || '');
      if (/^#\/?$/.test(h) || !h) return show('home');
      if (h.indexOf('#/') === 0) return show(h.slice(2) || 'home');
      var el = d.getElementById(h.slice(1)); if (el) { var pg = el.closest('.page'); if (pg && pg.hidden) show(pg.getAttribute('data-page'), h.slice(1)); return; }
      if (d.querySelector('.page[data-page="' + h.slice(1).replace(/["\\]/g, '') + '"]')) show(h.slice(1)); // #about works as well as #/about
    }
    if (CFG.pages) { addEventListener('hashchange', route); route(); }
    // entrance animations
    var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' }) : null;
    function reveal() { $$('.sec .sh,.sec .card,.sec .pc,.sec .pic:not(.av),.sec .mi,.sec .mem,.stats>div,.ctab,.zr,.post').forEach(function (el) { if (el.classList.contains('rv')) return; if (!io) return; el.classList.add('rv'); io.observe(el); }); }
    reveal();
    // count-up numbers
    var cio = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; cio.unobserve(e.target); var el = e.target, to = parseFloat(el.getAttribute('data-count')), dec = (el.getAttribute('data-count').split('.')[1] || '').length, pre = el.getAttribute('data-pre') || '', suf = el.getAttribute('data-suf') || '', t0 = null; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; function f(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 1400); el.textContent = pre + (to * (1 - Math.pow(1 - k, 3))).toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g, dec ? '' : ',') + suf; if (k < 1) requestAnimationFrame(f); } requestAnimationFrame(f); }); }) : null;
    if (cio) $$('[data-count]').forEach(function (el) { cio.observe(el); });
    // countdowns
    $$('.cd[data-date]').forEach(function (cd) { var end = new Date(cd.getAttribute('data-date') + 'T00:00:00').getTime(); function tick() { var s = Math.max(0, Math.floor((end - Date.now()) / 1000)); [['d', Math.floor(s / 86400)], ['h', Math.floor(s / 3600) % 24], ['m', Math.floor(s / 60) % 60], ['s', s % 60]].forEach(function (u) { var b = cd.querySelector('[data-u="' + u[0] + '"]'); if (b) b.textContent = u[1]; }); } tick(); setInterval(tick, 1000); });
    // open now
    $$('[data-hours]').forEach(function (el) { try { var H = JSON.parse(el.getAttribute('data-hours')), now = new Date(), day = (now.getDay() + 6) % 7, mins = now.getHours() * 60 + now.getMinutes(), open = false; H.forEach(function (x) { if (day >= x[0] && day <= x[1] && x[2]) { var a = x[2].split(':'), b = x[3].split(':'); if (mins >= a[0] * 60 + +a[1] && mins < b[0] * 60 + +b[1]) open = true; } }); var p = el.querySelector('.open-now'); if (p) { p.hidden = false; p.textContent = open ? CFG.t.open : CFG.t.closed; p.classList.toggle('closed', !open); } } catch (e) { } });
    // filters, search and sort
    $$('[data-filter]').forEach(function (f) {
      var sec = f.closest('section') || d, items = $$('[data-item]', sec), q = f.querySelector('[data-q]'), sort = f.querySelector('[data-sort]'), cat = '', list = sec.querySelector('[data-list]'), empty = sec.querySelector('.empty');
      function apply() { var s = q ? q.value.trim().toLowerCase() : '', n = 0; items.forEach(function (it) { var ok = (!cat || it.getAttribute('data-cat') === cat) && (!s || (it.getAttribute('data-name') || it.textContent.toLowerCase()).indexOf(s) >= 0 || it.textContent.toLowerCase().indexOf(s) >= 0); it.hidden = !ok; if (ok) n++; }); if (empty) empty.hidden = n > 0; }
      $$('[data-cat]', f).forEach(function (b) { if (b.tagName !== 'BUTTON') return; b.addEventListener('click', function () { cat = b.getAttribute('data-cat'); $$('[data-cat]', f).forEach(function (x) { if (x.tagName === 'BUTTON') x.setAttribute('aria-selected', x === b); }); apply(); }); });
      if (q) q.addEventListener('input', apply);
      if (sort && list) sort.addEventListener('change', function () { var v = sort.value, arr = items.slice(); if (v) arr.sort(function (a, b) { var pa = +a.getAttribute('data-p'), pb = +b.getAttribute('data-p'); return v === 'lo' ? pa - pb : v === 'hi' ? pb - pa : a.getAttribute('data-name').localeCompare(b.getAttribute('data-name')); }); arr.forEach(function (x) { list.appendChild(x); }); });
    });
    // tabs
    $$('[data-tabs]').forEach(function (tb) { var bs = $$('[data-tab]', tb); bs.forEach(function (b) { b.addEventListener('click', function () { bs.forEach(function (x) { x.setAttribute('aria-selected', x === b); }); $$('[data-panel]', tb).forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== b.getAttribute('data-tab'); }); }); }); });
    // sliders
    $$('[data-slider]').forEach(function (sl) {
      var tr = sl.querySelector('.track'), n = tr.children.length, i = 0, dots = sl.querySelector('[data-dots]'), timer, rtl = root.dir === 'rtl';
      function go(k) { i = (k + n) % n; tr.style.transform = 'translateX(' + (rtl ? 100 : -100) * i + '%)'; Array.prototype.forEach.call(tr.children, function (c, j) { c.setAttribute('aria-hidden', j !== i); }); if (dots) Array.prototype.forEach.call(dots.children, function (b, j) { b.setAttribute('aria-current', j === i); }); }
      if (dots) for (var j = 0; j < n; j++) (function (j) { var b = d.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Slide ' + (j + 1)); b.addEventListener('click', function () { go(j); }); dots.appendChild(b); })(j);
      var p = sl.querySelector('[data-prev]'), nx = sl.querySelector('[data-next]'); if (p) p.addEventListener('click', function () { go(i - 1); }); if (nx) nx.addEventListener('click', function () { go(i + 1); });
      function auto() { clearInterval(timer); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(function () { go(i + 1); }, 6000); }
      sl.addEventListener('mouseenter', function () { clearInterval(timer); }); sl.addEventListener('mouseleave', auto); sl.addEventListener('focusin', function () { clearInterval(timer); });
      go(0); auto();
    });
    // pricing monthly/yearly
    $$('[data-ptog]').forEach(function (pt) { var sec = pt.closest('section') || d; $$('[data-bill]', pt).forEach(function (b) { b.addEventListener('click', function () { var y = b.getAttribute('data-bill') === 'y'; $$('[data-bill]', pt).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); $$('[data-m]', sec).forEach(function (a) { a.textContent = a.getAttribute(y ? 'data-y' : 'data-m'); }); $$('[data-pm]', sec).forEach(function (a) { a.textContent = a.getAttribute(y ? 'data-py' : 'data-pm'); }); }); }); });
    // lightbox
    var lbx = null;
    $$('[data-lightbox]').forEach(function (g) { var figs = $$('figure', g); figs.forEach(function (f, i) { var b = f.querySelector('.lb'); if (b) b.addEventListener('click', function () { open(figs, i); }); }); });
    function open(figs, i) {
      if (!lbx) { lbx = d.createElement('div'); lbx.className = 'lbx'; lbx.setAttribute('role', 'dialog'); lbx.setAttribute('aria-modal', 'true'); lbx.setAttribute('aria-label', 'Image viewer'); lbx.innerHTML = '<button class="ib x" type="button" aria-label="Close">✕</button><button class="ib pv" type="button" aria-label="Previous">‹</button><figure style="margin:0"></figure><button class="ib nx" type="button" aria-label="Next">›</button>'; d.body.appendChild(lbx); lbx.addEventListener('click', function (e) { if (e.target === lbx) close(); }); lbx.querySelector('.x').addEventListener('click', close); }
      var cur = i; function draw() { var f = figs[cur], im = f.querySelector('img'), fig = lbx.querySelector('figure'); fig.innerHTML = ''; if (im) { var big = d.createElement('img'); var ss = (im.getAttribute('srcset') || '').split(',').pop().trim().split(' ')[0]; big.src = ss || im.src; big.alt = im.alt; fig.appendChild(big); } else { var sv = f.querySelector('svg'); if (sv) { var c2 = sv.cloneNode(true); c2.style.width = 'min(90vw,900px)'; c2.style.height = '60vh'; fig.appendChild(c2); } } var cap = f.querySelector('figcaption'); if (cap) { var p = d.createElement('p'); p.textContent = cap.textContent; fig.appendChild(p); } }
      lbx.querySelector('.pv').onclick = function () { cur = (cur - 1 + figs.length) % figs.length; draw(); }; lbx.querySelector('.nx').onclick = function () { cur = (cur + 1) % figs.length; draw(); };
      d.onkeydown = function (e) { if (lbx.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') lbx.querySelector('.nx').click(); if (e.key === 'ArrowLeft') lbx.querySelector('.pv').click(); };
      draw(); lbx.hidden = false; lbx.querySelector('.x').focus();
    }
    function close() { if (lbx) lbx.hidden = true; }
    // toast
    var toastEl; function toast(m) { if (!toastEl) { toastEl = d.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); d.body.appendChild(toastEl); } toastEl.textContent = m; toastEl.hidden = false; clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.hidden = true; }, 2200); }
    // cart (kept in this browser)
    var CK = CFG.key + '-cart';
    function cart() { try { return JSON.parse(store.get(CK) || '[]') || []; } catch (e) { return []; } }
    function save(c) { store.set(CK, JSON.stringify(c)); paint(); }
    function fmt(n) { var cur = CFG.cur || '$'; var s = (Math.round(n * 100) / 100).toLocaleString(undefined, { maximumFractionDigits: 2 }); return /^[A-Za-z]/.test(cur) ? cur + ' ' + s : cur + s; }
    function paint() {
      var c = cart(), n = c.reduce(function (s, x) { return s + x.q; }, 0), tot = c.reduce(function (s, x) { return s + x.q * x.p; }, 0);
      $$('[data-cart-count]').forEach(function (el) { el.textContent = n; el.hidden = !n; });
      $$('[data-cartview]').forEach(function (v) {
        var box = v.querySelector('.cart-items'); box.innerHTML = '';
        if (!c.length) { var e = d.createElement('p'); e.className = 'empty'; e.textContent = CFG.t.empty; box.appendChild(e); }
        c.forEach(function (x, i) { var r = d.createElement('div'); r.className = 'crow'; var nm = d.createElement('b'); nm.textContent = x.n; var q = d.createElement('span'); q.className = 'q'; var m = d.createElement('button'); m.type = 'button'; m.textContent = '−'; m.setAttribute('aria-label', 'Remove one'); var qq = d.createElement('span'); qq.textContent = x.q; var pl = d.createElement('button'); pl.type = 'button'; pl.textContent = '+'; pl.setAttribute('aria-label', 'Add one'); m.onclick = function () { var c2 = cart(); c2[i].q--; if (c2[i].q <= 0) c2.splice(i, 1); save(c2); }; pl.onclick = function () { var c2 = cart(); c2[i].q++; save(c2); }; q.appendChild(m); q.appendChild(qq); q.appendChild(pl); var pr = d.createElement('span'); pr.textContent = x.p ? fmt(x.p * x.q) : (x.l || ''); r.appendChild(nm); r.appendChild(q); r.appendChild(pr); box.appendChild(r); });
        var t = v.querySelector('[data-total]'); if (t) t.textContent = fmt(tot);
      });
    }
    $$('[data-add]').forEach(function (b) { b.addEventListener('click', function () { var c = cart(), n = b.getAttribute('data-add'), it = c.filter(function (x) { return x.n === n; })[0]; if (it) it.q++; else c.push({ n: n, p: +b.getAttribute('data-price') || 0, l: b.getAttribute('data-label') || '', q: 1 }); save(c); toast(CFG.t.added.replace('{n}', n)); }); });
    function compose(form, lines, title) { var data = new FormData(form), body = lines.concat(['']).concat(Array.from(data.entries()).filter(function (e) { return e[1]; }).map(function (e) { return e[0] + ': ' + e[1]; })).join('\n'); return { body: body, title: title }; }
    function send(form, msg, via) { var wa = form.getAttribute('data-wa'), em = form.getAttribute('data-email'); if (via === 'wa' && wa) window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(msg.title + '\n' + msg.body), '_blank', 'noopener'); else location.href = 'mailto:' + em + '?subject=' + encodeURIComponent(msg.title) + '&body=' + encodeURIComponent(msg.body); }
    $$('[data-checkout]').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); var c = cart(); if (!c.length) { toast(CFG.t.empty); return; } var v = f.closest('[data-cartview]'); var lines = c.map(function (x) { return x.q + ' × ' + x.n + (x.p ? ' — ' + fmt(x.p * x.q) : ''); }); lines.push(CFG.t.total + ': ' + fmt(c.reduce(function (s, x) { return s + x.q * x.p; }, 0))); f.setAttribute('data-wa', v.getAttribute('data-wa')); f.setAttribute('data-email', v.getAttribute('data-email')); send(f, compose(f, lines, CFG.t.order + ' – ' + v.getAttribute('data-biz')), e.submitter && e.submitter.value); }); });
    $$('[data-book]').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); send(f, compose(f, [], CFG.t.booking + ' – ' + f.getAttribute('data-biz')), e.submitter && e.submitter.value); }); });
    $$('[data-book-pick]').forEach(function (a) { a.addEventListener('click', function () { var s = (a.closest('.lv') || d).querySelector('[id^="bk-svc"]'); if (s) s.value = a.getAttribute('data-book-pick'); }); });
    $$('[data-mailform]').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); f.setAttribute('data-email', f.getAttribute('data-mailform')); send(f, compose(f, [], f.getAttribute('data-subject')), 'mail'); }); });
    // language switch
    $$('[data-lang-toggle]').forEach(function (b) { b.addEventListener('click', function () { var lv = $$('.lv'), cur = lv.filter(function (x) { return !x.hidden; })[0], nx = lv[(lv.indexOf(cur) + 1) % lv.length]; lv.forEach(function (x) { x.hidden = x !== nx; }); root.lang = nx.getAttribute('data-lv'); root.dir = nx.getAttribute('data-dir'); store.set(CFG.key + '-lang', root.lang); }); });
    var sl = store.get(CFG.key + '-lang'); if (sl) $$('.lv').forEach(function (x) { if (x.getAttribute('data-lv') === sl) { $$('.lv').forEach(function (y) { y.hidden = y !== x; }); root.lang = sl; root.dir = x.getAttribute('data-dir'); } });
    paint();
    $$('#yr,#yr-l2').forEach(function (yr) { yr.textContent = new Date().getFullYear(); });
  }

  // ---------- assembling the site ----------
  var NO_WRAP = { hero: 1 };
  var JSONLD_TYPE = { food: 'Restaurant', health: 'MedicalBusiness', beauty: 'BeautySalon', hospitality: 'LodgingBusiness', education: 'EducationalOrganization', community: 'NGO', events: 'Event', shop: 'Store', auto: 'AutomotiveBusiness', property: 'RealEstateAgent', professional: 'ProfessionalService', fitness: 'SportsActivityLocation', trades: 'HomeAndConstructionBusiness', pets: 'PetStore', tech: 'Organization' };
  function makeCtx(spec, opts, lang) {
    var t = typeOf(spec), D = derive(spec), P = palette(spec, D), c = I.content(lang ? Object.assign(clone(spec), { lang: lang }) : spec);
    var email = spec.email || ('hello@' + (function () { var a = slug(c.name); if (a === 'website') a = slug((spec.city || '') + ' ' + spec.type); return a.replace(/-/g, ''); })() + '.com');
    var site = siteOf(spec), pages = site.pages.filter(function (p) { return !p.off; });
    var ctx = { spec: spec, t: t, D: D, P: P, c: c, W: c.W, lang: c.lang, email: email, pages: pages, multi: !!opts.multi, assets: opts.assets || ASSETS, used: {}, syms: {}, slots: [], plan: phPlan(t), o: { p: P.light.p, a: P.light.a }, fontFaces: [], hn: 0, nlN: 0 };
    c.email = email;
    ctx.cart = isShop(t) || !!spec.cartOn || (t.f === 'food' && (spec.wants.order || /\b(?:order online|online order|cart|delivery)\b/i.test(spec.prompt || '')));
    ctx.hasCart = ctx.cart;
    if (ctx.cart && !pages.some(function (p) { return p.kind === 'cart'; })) pages.push({ id: 'cart', title: 'Cart', kind: 'cart', nav: 0, util: 1 });
    ctx.detail = isShop(t);
    ctx.bookable = !!(spec.wants.booking || /beauty|fitness|health/.test(t.f)) && pages.some(function (p) { return p.kind === 'main'; });
    ctx.bookHref = ctx.multi ? pageHref(ctx, 'main') + '#booking' : '#booking';
    return ctx;
  }
  function bandOf(ctx, k, j) {
    var v = ctx.D.v;
    if (k === 'stats' && v.stats === 2) return ' dark'; if (k === 'stats' && v.stats === 5) return ' tintb';
    if (k === 'cta' || k === 'logos') return ' tight';
    if (k === 'testimonials' && ctx.D.bg === 'tint') return ' tintb';
    if (k === 'newsletter' || k === 'countdown') return ' alt';
    return j % 2 ? ' alt' : '';
  }
  function orderedHome(ctx, secs) {
    secs = secs.slice(); var n = ctx.D.swaps, r = rng(ctx.D.seed ^ 99);
    for (var i = 0; i < n; i++) { var a = 2 + Math.floor(r() * Math.max(1, secs.length - 4)); if (a + 1 < secs.length - 1 && !/^(?:hero|contact|rsvp)$/.test(secs[a]) && !/^(?:hero|contact|rsvp)$/.test(secs[a + 1])) { var tmp = secs[a]; secs[a] = secs[a + 1]; secs[a + 1] = tmp; } }
    return secs;
  }
  // A page can carry its own variant choices (p.v, e.g. from a screenshot of that page of a reference site).
  function pageBody(ctx, p) { var v0 = ctx.D.v; if (p.v) ctx.D.v = Object.assign({}, v0, p.v); try { return pageBody0(ctx, p); } finally { ctx.D.v = v0; } }
  function pageBody0(ctx, p) {
    var secs = secsOf(ctx.spec, p), used = {}, out = '';
    if (p.kind === 'home') secs = orderedHome(ctx, secs);
    if (p.kind !== 'home' && secs[0] !== 'hero') {
      var lead = { about: ctx.c.heroSub, main: ctx.lang === 'en' ? 'Everything we offer at ' + ctx.c.name + '.' : '', contact: ctx.W.m.hereToHelp, legal: '', blog: '', faq: '' }[p.kind] || '';
      out += '<header class="ph-head" data-sec="@head"><div class="wrap"><p class="eb">' + esc(ctx.c.name) + '</p><h1>' + esc(p.title) + '</h1>' + (lead ? '<p class="lead">' + esc(lead) + '</p>' : '') + '</div></header>';
    }
    secs.forEach(function (key, j) {
      var k = kindOf(key), inner = sectionHTML(ctx, key, p); if (!inner) return;
      if (NO_WRAP[k]) { out += inner; return; }
      var id = (p.kind === 'home' ? '' : p.id + '-') + k; if (used[id]) id += '-' + (++used[id]); else used[id] = 1;
      if (k === 'booking') id = 'booking'; if (k === 'contact' && p.kind === 'home') id = 'contact'; if (k === 'rsvp') id = 'rsvp';
      out += '<section class="sec s-' + esc(k.indexOf('custom-') === 0 ? 'custom' : k) + bandOf(ctx, k, j) + '" id="' + esc(id) + '" data-sec="' + esc(key) + '"><div class="wrap">' + inner + '</div></section>';
    });
    return out;
  }
  function footerHTML(ctx) {
    var v = ctx.D.v.foot, c = ctx.c, s = ctx.spec, W = ctx.W, en = ctx.lang === 'en';
    var main = ctx.pages.filter(function (p) { return p.kind !== 'legal' && !p.util; }), legal = ctx.pages.filter(function (p) { return p.kind === 'legal'; });
    var lk = function (list) { return '<ul>' + list.map(function (p) { return '<li><a href="' + href(ctx, p.id) + '">' + esc(p.id === 'home' ? (W.nav.home || 'Home') : p.title) + '</a></li>'; }).join('') + '</ul>'; };
    var social = (s.social || []).map(function (x) { var base = { instagram: 'https://www.instagram.com/', facebook: 'https://www.facebook.com/', tiktok: 'https://www.tiktok.com/@', youtube: 'https://www.youtube.com/@', twitter: 'https://x.com/', x: 'https://x.com/', linkedin: 'https://www.linkedin.com/in/' }[x[0]]; return base ? '<a href="' + esc(base + encodeURIComponent(x[1])) + '" target="_blank" rel="noopener">' + esc(cap(x[0])) + '</a>' : ''; }).join('');
    var logo = '<a class="logo" href="' + href(ctx, 'home') + '"><span class="mark" aria-hidden="true">' + esc(initials(c.name)) + '</span><span class="ln">' + esc(c.name) + '</span></a>';
    var contact = '<ul>' + (s.phone ? '<li><a href="tel:' + esc(s.phone.replace(/[^\d+]/g, '')) + '">' + esc(s.phone) + '</a></li>' : '') + '<li><a href="mailto:' + esc(ctx.email) + '">' + esc(ctx.email) + '</a></li>' + ([s.address, s.city, s.country].filter(Boolean).length ? '<li><span class="small">' + esc([s.address, s.city, s.country].filter(Boolean).join(', ')) + '</span></li>' : '') + '</ul>';
    var nl = '<form class="nlf" data-mailform="' + esc(ctx.email) + '" data-subject="Subscribe" action="mailto:' + esc(ctx.email) + '?subject=Subscribe" method="post" enctype="text/plain"><label class="sr" for="f-email">' + esc(W.f.email) + '</label><input id="f-email" name="email" type="email" required placeholder="you@example.com" autocomplete="email"><button class="btn" type="submit">' + esc(W.b.subscribe) + '</button></form>';
    var copy = '<div class="copy"><span>© <span id="yr">' + new Date().getFullYear() + '</span> ' + esc(c.name) + '. ' + esc(W.m.rights) + '</span><span>' + (ctx.usedPhotos ? (en ? 'Photos: ' : '📷 ') + '<a href="https://unsplash.com" target="_blank" rel="noopener">Unsplash</a>' : '') + '</span></div>';
    var cols = '<div><h3>' + esc(en ? 'Explore' : W.nav.home) + '</h3>' + lk(main) + '</div><div><h3>' + esc(en ? 'Policies' : '§') + '</h3>' + lk(legal) + '</div><div><h3>' + esc(W.t.contact) + '</h3>' + contact + '</div>';
    var inner;
    if (v === 1) inner = '<p class="fbig" aria-hidden="true">' + esc(c.name) + '</p><div class="fg">' + '<div><p>' + esc(c.heroSub) + '</p><div class="soc">' + social + '</div></div>' + cols + '</div>';
    else if (v === 2) inner = '<div class="fg"><div>' + logo + '<p>' + esc(c.heroSub) + '</p>' + lk(main.concat(legal)) + '<div class="soc">' + social + '</div></div></div>';
    else if (v === 3 || v === 5) inner = '<div class="fnl"><h3>' + esc(en ? 'Get news and offers first' : W.t.newsletter) + '</h3>' + nl + '</div><div class="fg"><div>' + logo + '<p>' + esc(c.heroSub) + '</p><div class="soc">' + social + '</div></div>' + cols + '</div>';
    else inner = '<div class="fg"><div>' + logo + '<p>' + esc(c.heroSub) + '</p><div class="soc">' + social + '</div>' + (v === 0 ? '' : nl) + '</div>' + cols + '</div>';
    return '<footer class="ftr f' + v + '"><div class="wrap">' + inner + copy + '</div></footer>';
  }
  function chrome(ctx) {
    var body = '';
    ctx.pages.forEach(function (p) { body += '\x00' + p.id + '\x01' + pageBody(ctx, p); });
    var extra = [];
    if (ctx.detail) ctx.c.items.forEach(function (x, j) { extra.push(['p/' + slug(x.n), x.n, productPage(ctx, x, j)]); });
    if (ctx.pages.some(function (p) { return p.kind === 'blog'; }) || homeSecs(ctx.spec).indexOf('posts') >= 0) postsOf(ctx).forEach(function (p, j) { extra.push(['post/' + p.slug, p.title, postPage(ctx, p, j)]); });
    return { parts: body.split('\x00').slice(1).map(function (x) { var i = x.indexOf('\x01'); return [x.slice(0, i), x.slice(i + 1)]; }), extra: extra };
  }
  function head(ctx, title, desc, css, multi, pageId) {
    var s = ctx.spec, c = ctx.c, t = ctx.t, P = ctx.P, dom = safeUrl(s.domain) || 'https://example.com', ini = initials(c.name);
    var favSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="' + P.light.pb + '"/><text x="32" y="42" font-family="Arial,sans-serif" font-size="28" font-weight="700" text-anchor="middle" fill="' + P.light.pc + '">' + esc(ini) + '</text></svg>';
    var ld = { '@context': 'https://schema.org', '@type': s.person ? 'Person' : (JSONLD_TYPE[t.f] || 'LocalBusiness'), name: c.name, description: c.heroSub, url: dom + '/' };
    if (!s.person) { ld.email = ctx.email; if (s.phone) ld.telephone = s.phone; if (s.city || s.address) ld.address = { '@type': 'PostalAddress', streetAddress: s.address || undefined, addressLocality: s.city || undefined, addressCountry: s.country || undefined }; }
    if (ld['@type'] === 'Event' && s.date) ld.startDate = s.date.iso;
    var canon = dom.replace(/\/$/, '') + '/' + (multi && pageId && pageId !== 'home' ? pageId.replace(/\//g, '-') + '.html' : '');
    return '<!DOCTYPE html>\n<html lang="' + ctx.lang + '" dir="' + ctx.W.dir + '" data-theme="' + ctx.D.mode + '">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(title) + '</title>\n<meta name="description" content="' + esc(desc) + '">\n<link rel="canonical" href="' + esc(canon) + '">\n<meta name="theme-color" content="' + P.light.pb + '">\n<meta property="og:type" content="website">\n<meta property="og:title" content="' + esc(title) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n<meta property="og:url" content="' + esc(canon) + '">\n' + (multi ? '<meta property="og:image" content="' + esc(dom.replace(/\/$/, '') + '/og-image.png') + '">\n<meta name="twitter:card" content="summary_large_image">\n<link rel="icon" href="favicon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<link rel="manifest" href="site.webmanifest">\n<link rel="stylesheet" href="style.css">\n' : '<meta name="twitter:card" content="summary">\n<link rel="icon" href="data:image/svg+xml,' + encodeURIComponent(favSvg) + '">\n') + (ctx.usedPhotos ? '<link rel="preconnect" href="https://images.unsplash.com">\n' : '') + '<!-- Made with the GetToolNest AI Website Generator. Design #' + ctx.D.seed + ' -->\n' + (multi ? '' : '<style>\n' + css + '\n</style>\n') + '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n</head>\n';
  }
  function scriptCfg(ctx, pages) { var en = ctx.lang === 'en'; return { key: slug(ctx.c.name), mode: ctx.D.mode, pages: pages, cur: ctx.spec.currency || '$', t: { open: en ? 'Open now' : '●', closed: en ? 'Closed now' : '○', empty: en ? 'Your cart is empty.' : '—', added: en ? 'Added {n} to your cart' : '+ {n}', total: en ? 'Total' : 'Σ', order: en ? 'New order' : 'Order', booking: en ? 'Booking request' : 'Booking' } }; }
  function sprite(ctx) { var k = Object.keys(ctx.syms); return k.length ? '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' + k.map(function (x) { return ctx.syms[x]; }).join('') + '</svg>' : ''; }
  var ASSETS = {};
  // The second-language copy gets its own ids (x -> x-l2) so anchors, labels and ARIA links stay inside that copy.
  function ownIds(h) {
    var ids = {}; h.replace(/ id="([^"]+)"/g, function (m, id) { ids[id] = 1; return m; });
    return h.replace(/ (id|for|aria-controls|aria-labelledby|aria-describedby)="([^"]+)"/g, function (m, at, v) { return ' ' + at + '="' + v.split(' ').map(function (x) { return ids[x] ? x + '-l2' : x; }).join(' ') + '"'; })
      .replace(/ href="#([^"/][^"]*)"/g, function (m, id) { return ids[id] ? ' href="#' + id + '-l2"' : m; });
  }
  // Same spec, same HTML: picture ids restart at every render (versions, downloads and reloads compare equal).
  function renderSite(spec0, opts) { IMGN = 0; var r = renderSite0(spec0, opts), al = spec0 && spec0.alts; if (typeof r === 'string') return altsOf(r, al); if (r && r.files) Object.keys(r.files).forEach(function (k) { if (/\.html$/.test(k)) r.files[k] = altsOf(r.files[k], al); }); return r; }
  // picture descriptions typed in the studio (alt text); '' marks a picture as decorative
  function altsOf(h, alts) {
    if (!alts || typeof alts !== 'object' || !Object.keys(alts).length) return h;
    return h.replace(/(data-slot="([^"]+)"[^>]*>(?:(?!<img\b|data-slot=)[\s\S]){0,600}<img\b[^>]*?\salt=")([^"]*)(")/g, function (m, a, slot, old, b) { return Object.prototype.hasOwnProperty.call(alts, slot) ? a + esc(String(alts[slot]).slice(0, 200)) + b : m; });
  }
  function renderSite0(spec0, opts) {
    opts = opts || {};
    var spec = clone(spec0); if (!spec.design) spec.design = {};
    var ctx = makeCtx(spec, opts), c = ctx.c, t = ctx.t;
    var ch = chrome(ctx), nav = navHTML(ctx), ann = annBar(ctx), foot = footerHTML(ctx), css = buildCSS(ctx);
    var desc = ctx.spec.seoDesc ? String(ctx.spec.seoDesc).slice(0, 300) : c.heroSub.length > 158 ? c.heroSub.slice(0, 155).replace(/\s+\S*$/, '') + '…' : c.heroSub;
    var titleOf = function (pt) { var x = pt ? c.name + ' – ' + pt : c.name + ' – ' + (c.heroTitle !== c.name ? c.heroTitle : t.h[0].replace(/\{name\}/g, c.name)); return x.length > 70 ? x.slice(0, 67).replace(/\s+\S*$/, '') + '…' : x; };
    var wa = spec.whatsapp ? '<a class="wa" href="https://wa.me/' + waNumber(spec.whatsapp, spec.cc) + '?text=' + encodeURIComponent(ctx.W.m.whatsappHello) + '" target="_blank" rel="noopener" aria-label="' + esc(ctx.W.b.wa) + '">' + I.WA_ICON + '</a>' : '';
    var skip = '<a class="skip" href="#main">' + esc(ctx.W.m.skip) + '</a>';
    if (opts.multi) {
      var files = {}, js = '(' + siteScript.toString() + ')(' + JSON.stringify(scriptCfg(ctx, false)) + ');';
      var all = ch.parts.map(function (x) { var p = ctx.pages.filter(function (q) { return q.id === x[0]; })[0]; return [x[0], p.kind === 'home' ? '' : p.title, x[1]]; }).concat(ch.extra);
      all.forEach(function (x) { var name = (x[0] === 'home' ? 'index' : x[0].replace(/\//g, '-')) + '.html'; files[name] = I.applyTextEdits(head(ctx, titleOf(x[1]), desc, '', true, x[0]) + '<body>\n' + skip + ann + nav + '\n<main id="main">' + x[2] + '</main>\n' + foot + wa + sprite(ctx) + '\n<script src="site.js"></script>\n</body>\n</html>\n', spec.textEdits); });
      files['style.css'] = css; files['site.js'] = js;
      return { files: files, ctx: ctx, pages: all.map(function (x) { return x[0]; }) };
    }
    var main = ch.parts.map(function (x, i) { var p = ctx.pages.filter(function (q) { return q.id === x[0]; })[0]; return '<div class="page" data-page="' + esc(x[0]) + '" data-title="' + esc(titleOf(p.kind === 'home' ? '' : p.title)) + '"' + (i ? ' hidden' : '') + '>' + x[1] + '</div>'; }).join('\n') + ch.extra.map(function (x) { return '<div class="page" data-page="' + esc(x[0]) + '" data-title="' + esc(titleOf(x[1])) + '" hidden>' + x[2] + '</div>'; }).join('\n');
    var bodyInner = ann + nav + '\n<main id="main">\n' + main + '\n</main>\n' + foot;
    if (spec.lang2 && I.L[spec.lang2] && spec.lang2 !== ctx.lang) {
      var ctx2 = makeCtx(spec, opts, spec.lang2), ch2 = chrome(ctx2);
      var main2 = ch2.parts.map(function (x, i) { return '<div class="page" data-page="' + esc(x[0]) + '"' + (i ? ' hidden' : '') + '>' + x[1] + '</div>'; }).join('\n') + ch2.extra.map(function (x) { return '<div class="page" data-page="' + esc(x[0]) + '" hidden>' + x[2] + '</div>'; }).join('\n');
      Object.assign(ctx.syms, ctx2.syms);
      bodyInner = '<div class="lv" data-lv="' + ctx.lang + '" data-dir="' + ctx.W.dir + '">' + bodyInner + '</div><div class="lv" data-lv="' + ctx2.lang + '" data-dir="' + ctx2.W.dir + '" data-l2="1" hidden>' + ownIds(annBar(ctx2) + navHTML(ctx2) + '<main>' + main2 + '</main>' + footerHTML(ctx2)) + '</div>';
    }
    var html = head(ctx, titleOf(''), desc, css, false) + '<body class="st-' + ctx.D.style + '">\n' + skip + '\n' + bodyInner + '\n' + wa + sprite(ctx) + '\n<script>\n' + '(' + siteScript.toString() + ')(' + JSON.stringify(scriptCfg(ctx, true)).replace(/</g, '\\u003c') + ');\n</script>\n</body>\n</html>\n';
    html = I.applyTextEdits(html, spec.textEdits);
    if (spec.linkEdits && spec.linkEdits.length) spec.linkEdits.forEach(function (e) { var u = safeUrl(e[1]) || (/^(?:mailto:|tel:|#)/.test(e[1]) ? e[1] : ''); if (!u) return; html = html.replace(new RegExp('(<a\\b[^>]*href=")[^"]*("[^>]*>)(' + esc(e[0]).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(</a>)', 'g'), '$1' + esc(u) + '$2$3$4'); });
    return html;
  }

  // ---------- understanding prompts and edits about design, pages and photos ----------
  var STYLE_RX = [['glass', /glass(?:morphism)?|frosted/], ['brutal', /brutal(?:ist|ism)?|raw|anti[- ]design/], ['editorial', /editorial|magazine|journal/], ['prestige', /luxury|luxurious|premium|high[- ]end|upscale|royal/], ['bento', /bento/], ['retro', /retro|80s|eighties|synthwave|vaporwave/],
    ['kids', /\bkids?\b|children|childish|cartoon/], ['neon', /neon|cyber(?:punk)?|dark tech|hacker/], ['organic', /organic|earthy|natural look|botanical/], ['swiss', /swiss|international style|grid[- ]based/], ['mesh', /gradient(?: mesh)?|colorful gradient/], ['newspaper', /newspaper|news[- ]paper|old news/],
    ['zen', /japanese|zen|wabi/], ['deco', /art deco|gatsby|1920s/], ['sketch', /hand[- ]?drawn|sketch|doodle|handmade feel/], ['mono', /monochrome|black and white|black & white|b&w/], ['pastel', /pastel|soft colou?rs/], ['boldtype', /bold typography|big type|huge text|massive text/],
    ['splitscreen', /split[- ]screen/], ['cards', /card[- ]heavy|cards? layout|lots of cards/], ['photo', /photo[- ]led|photo[- ]heavy|big photos|image[- ]heavy/], ['minimal', /minimal(?:ist)?|clean and simple|sleek/], ['corporate', /corporate|professional|formal|trustworthy/], ['warm', /warm|cosy|cozy|rustic|homely/], ['elegant', /elegant|classy|sophisticated|chic|timeless/], ['playful', /playful|\bfun\b|funky|quirky|cheerful/], ['bold', /\bbold\b|edgy|punchy|energetic|sporty/], ['modern', /modern|futuristic|trendy|contemporary|startup/]];
  // well-known sites people mention as a vibe; we only borrow the general feel, never their brand
  var VIBES = { apple: 'neo', stripe: 'mesh', linear: 'neon', vercel: 'mono', notion: 'minimal', airbnb: 'dawn', nike: 'boldtype', vogue: 'editorial', medium: 'editorial', tesla: 'mono', spotify: 'neon', shopify: 'dawn', framer: 'mesh', dribbble: 'cards', 'nytimes': 'newspaper', 'new york times': 'newspaper', muji: 'zen', chanel: 'prestige', rolex: 'prestige', lego: 'kids', mailchimp: 'sketch', google: 'minimal', amazon: 'cards', netflix: 'photo', figma: 'bento' };
  function styleFromText(low) {
    var m = /\b(?:like|similar to|inspired by|in the style of|style of|vibe of|look like)\s+(?:the\s+)?([a-z0-9.\- ]{2,30}?)(?:\.com|\.io|\.app)?(?:'s)?\s*(?:style|website|site|look|vibe|design|$|,|\.)/.exec(low) || /\b([a-z0-9.\-]{2,20})(?:\.com|\.io)?\s+(?:jais[aie]|jaisa|jesi|jaisi|wala|style mein|type)\b/.exec(low);
    if (m) { var k = m[1].trim().replace(/\.(?:com|io|app)$/, ''); if (VIBES[k]) return VIBES[k]; }
    for (var v in VIBES) if (new RegExp('\\b' + v.replace('.', '\\.') + '(?:\\.com)?\\s*(?:style|jaisi|jaisa|jesi|like|vibe)').test(low)) return VIBES[v];
    for (var i = 0; i < STYLE_RX.length; i++) if (STYLE_RX[i][1].test(low) && (/\b(?:style|design|look|theme|vibe|feel|website|site|layout|jaisi|jaisa|wala|banao|make|bana)\b/.test(low) || STYLE_RX[i][0] === 'glass' || STYLE_RX[i][0] === 'brutal')) return STYLE_RX[i][0];
    return null;
  }
  var EXTRA_ADJ = ['Signature', 'Classic', 'Deluxe', 'Seasonal', 'Mini', 'Limited edition', 'Family size', 'Special'];
  function moreItems(spec, n) {
    var t = typeOf(spec), base = spec.items.length ? spec.items : I.itemsOf(spec), out = base.slice(), r = rng(spec.seed + out.length);
    var pool = t.it.map(function (x) { return { n: x[0], d: x[1], p: money(x[2], spec.currency) }; });
    for (var i = 0; i < n; i++) { var b = pool[(out.length + i) % pool.length], adj = EXTRA_ADJ[(out.length + i) % EXTRA_ADJ.length], nm = adj + ' ' + b.n.charAt(0).toLowerCase() + b.n.slice(1); while (out.some(function (x) { return x.n === nm; })) nm += ' ' + (i + 2); out.push({ n: nm, d: b.d, p: b.p ? money(Math.round(priceNum(b.p) * (1 + r() * 0.4)), spec.currency) : '' }); }
    return out;
  }
  var NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, das: 10 };
  function num(s) { s = String(s || '').toLowerCase(); return /^\d+$/.test(s) ? +s : NUMW[s] || 0; }
  var NUMRX = '(\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|twelve|ek|do|teen|chaa?r|paanch|panch|chhe|saat|aath|das)';
  function parseHook(spec, prompt) {
    var low = prompt.toLowerCase(), t = typeOf(spec);
    var sty = styleFromText(low); if (sty) spec.styleUser = sty;
    if (/\b(?:dark|light)\s*(?:mode|theme|background|website|site|look|design)\b|\bblack background\b|\bnight mode\b/.test(low)) spec.modeUser = true;
    if (spec.mode === 'dark' && /\bdark\b|black/.test(low)) spec.modeUser = true;
    if (spec.font) spec.fontUser = true;
    if (/\b(?:fancy|script|calligraph|cursive)\b.{0,12}\bfont|\bfont.{0,12}\bfancy/.test(low)) { spec.font = 'fancy'; spec.fontUser = true; }
    if (/\bsplit hero\b|\bcent(?:er|re)d hero\b|\bimage (?:on the )?(?:right|left)\b/.test(low)) spec.heroUser = true;
    if (/(?:video|moving|animated)\s*(?:jaisa|jaisi|like|style)?\s*(?:hero|background|banner)|hero (?:mein|with|par) video/.test(low)) { spec.heroUser = true; spec.hero = 'full'; spec.heroMotion = true; }
    var tpal = (t.p || []).map(function (x) { return x[0]; });
    if (spec.colors.primary && tpal.indexOf(spec.colors.primary) < 0) spec.colors.user = true;
    var m;
    if ((m = new RegExp(NUMRX + '\\s+(?:\\w+\\s+)?(?:products?|items?|dishes|services|cars|rooms|properties|listings|courses|plans? ?)\\b').exec(low)) && !/pricing|plans?/.test(m[0])) { var n = Math.min(24, num(m[1])); if (n && !spec.items.length) spec.items = moreItems(spec, 0).slice(0, n); if (n && spec.items.length < n) spec.items = moreItems(spec, n - spec.items.length); }
    if ((m = new RegExp('blog\\s+(?:with\\s+)?' + NUMRX + '\\s+(?:posts|articles)|' + NUMRX + '\\s+(?:blog\\s+)?(?:posts|articles)').exec(low))) spec.blogN = Math.min(12, num(m[1] || m[2])) || 6;
    var L0 = {};
    if ((m = /(\d{1,3})[- ]?(?:day|din)s?\s*(?:return|refund|money[- ]back|exchange)|(?:returns?|refunds?)\s*(?:within|in|up to)?\s*(\d{1,3})\s*(?:days|din)/.exec(low))) L0.days = +(m[1] || m[2]);
    if ((m = /\b(?:ship(?:ping)?|deliver(?:y|ing)?)\s+(?:to|in|across|within)\s+([a-z ,&]{3,60}?)(?:\.|$|,\s*(?:and\s+)?(?:with|free|phone|email))/i.exec(prompt))) L0.ship = trimPunct(m[1]);
    if (Object.keys(L0).length) spec.legal = Object.assign(spec.legal || {}, L0);
    var pay = /https:\/\/(?:buy\.stripe\.com|www\.paypal\.(?:me|com)|paypal\.me|[a-z0-9-]+\.lemonsqueezy\.com|[a-z0-9-]+\.gumroad\.com|gumroad\.com)\/[^\s"'<>]+/i.exec(prompt); if (pay) spec.pay = { def: pay[0] };
    var dm = /\b(?:domain|website address|site address|url)\s*(?:is|:|will be)?\s*(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})\b/i.exec(prompt); if (dm && !/@/.test(dm[0])) spec.domain = 'https://' + dm[1].toLowerCase();
    var langs = Object.keys(I.L).filter(function (k) { return new RegExp('\\b(?:' + { en: 'english|angrezi', es: 'spanish|español', fr: 'french|français', ar: 'arabic', hi: 'hindi', ur: 'urdu' }[k] + ')\\b', 'i').test(prompt); });
    if (langs.length >= 2 && /\b(?:and|both|two languages|dono|aur|&)\b/i.test(prompt)) { spec.lang = langs.indexOf(spec.lang) >= 0 ? spec.lang : langs[0]; spec.lang2 = langs.filter(function (x) { return x !== spec.lang; })[0]; }
    spec.design = { seed: designSeed(spec) };
  }
  function findPage(spec, text) {
    var site = siteOf(spec), low = text.toLowerCase();
    var al = { refund: /refund|return|wapsi|cancellation/, privacy: /privacy/, terms: /terms|conditions/, shipping: /shipping|delivery policy/, cookies: /cookie/, disclaimer: /disclaimer/ };
    for (var k in al) if (al[k].test(low) && /polic|page|terms|condition|disclaimer/.test(low)) return site.pages.filter(function (p) { return p.legal === k; })[0] || null;
    return site.pages.filter(function (p) { return p.id !== 'home' && new RegExp('\\b' + p.title.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ (?:us|me)$/, '') + '(?: us| me)?\\s*(?:page|pe|par|mein|wala|section)?\\b').test(low) && /\bpage\b|\bpe\b|\bpar\b|\bmein\b|\bsafha\b/.test(low); })[0] || null;
  }
  function pageSecsM(spec, p) { if (!p.secs) p.secs = defaultSecs(spec, p).slice(); return p.secs; }
  function editHook(spec, clause) {
    var low = clause.toLowerCase().replace(/[“”]/g, '"'), m;
    var t = typeOf(spec);
    if (/\b(?:new|another|different|fresh|naya|nayi|dusra|doosra)\s+(?:design|look|style|layout)\b|\bshuffle\b|\bsurprise me\b|\bdesign badlo\b/.test(low)) { var ns = newDesign(spec, spec._recent || [], Date.now()); spec.design = ns.design; return 'made a new design (#' + spec.design.seed + ')'; }
    var sty = /\b(?:make|change|turn|switch|convert|use|bana|banao|kar|karo|do)\b|\bstyle\b|\bjais[aie]\b/.test(low) ? styleFromText(low) : null;
    if (!sty && /\b(?:colou?rful|vibrant|rang(?:een|in|eela)|bright(?:er)? colou?rs?)\b/.test(low) && !/\b(?:button|font|text)\b/.test(low)) sty = 'playful';
    if (sty && !/\b(?:font|button|photo|image|logo)\b/.test(low)) { spec.design = spec.design || {}; spec.design.o = Object.assign({}, spec.design.o, { style: sty }); delete spec.design.o.hero; delete spec.design.o.fp; spec.styleUser = sty; return 'switched to the ' + STY[sty].label.toLowerCase() + ' style'; }
    if (/\b(?:one|single|1|ek)[- ]?page\b|\bonepager\b|\blanding page only\b/.test(low) && !/\b(?:add|create|new)\b/.test(low)) {
      materialize(spec); var hid = 0;
      spec.site.pages.forEach(function (p) { if (p.kind !== 'home' && p.kind !== 'legal' && !p.util && !p.off) { p.off = 1; hid++; } });
      return hid ? 'made it a one-page site (' + hid + ' other page' + (hid === 1 ? ' is' : 's are') + ' hidden; say “show the about page” to bring one back; the legal pages stay in the footer)' : null;
    }
    if (/(?:video|moving|animated|motion)\s*(?:jaisa|jaisi|like|style|wala)?\s*(?:hero|background|banner|bg)|hero.{0,12}video/.test(low)) { spec.design = spec.design || {}; spec.design.o = Object.assign({}, spec.design.o, { hero: 'full' }); spec.heroMotion = true; return 'gave the top banner a full-width moving photo background'; }
    if (/\blogo\b/.test(low) && /\b(?:bigger|larger|bada|bara|barha|increase|big)\b/.test(low)) { spec.design = spec.design || {}; spec.design.logo = Math.min(2, ((spec.design.logo || 1) * 1.3)); return 'made the logo bigger'; }
    if (/\blogo\b/.test(low) && /\b(?:smaller|chhota|chota|decrease|small)\b/.test(low)) { spec.design = spec.design || {}; spec.design.logo = Math.max(0.7, ((spec.design.logo || 1) / 1.3)); return 'made the logo smaller'; }
    if (/\bbuttons?\b/.test(low) && /\b(?:gol|round(?:ed)?|pill|circular)\b/.test(low)) { spec.radius = 'pill'; return 'made the buttons round'; }
    if (/\bbuttons?\b/.test(low) && /\b(?:square|sharp|seedh[ae])\b/.test(low)) { spec.radius = 'square'; return 'made the buttons square'; }
    if (/\bfont\b/.test(low) && /\b(?:fancy|stylish|script|beautiful|khoobsurat|sundar|decorative)\b/.test(low)) { spec.font = 'fancy'; spec.fontUser = true; spec.design = Object.assign({}, spec.design, { o: Object.assign({}, (spec.design || {}).o) }); delete spec.design.o.fp; return 'changed to a fancy display font'; }
    if (/\bfont\b/.test(low) && /\b(?:bold|display|strong|heavy|motа)\b/.test(low) && !/\bbutton/.test(low)) { spec.font = 'display'; spec.fontUser = true; return 'changed to a bold display font'; }
    if (/\b(?:dark|night|andher[ae]|kaala?)\b.{0,20}\b(?:mode|theme|kar|karo|bana|make|it|site|website)\b|\bmake it dark\b/.test(low) && !/\b(?:photo|image|pic|button|text|colou?r)\b/.test(low)) { spec.mode = 'dark'; spec.modeUser = true; return 'switched to dark mode'; }
    if (/\b(?:light|roshan|white)\b.{0,20}\b(?:mode|theme|background)\b|\bmake it light\b/.test(low) && !/\bphoto|image/.test(low)) { spec.mode = 'light'; spec.modeUser = true; return 'switched to light mode'; }
    // photos
    if (/\b(?:photos?|images?|pictures?|pics?|tasveer(?:ein|en)?)\b/.test(low)) {
      spec.design = spec.design || {};
      if (/\b(?:darker|dark|moody|andher)/.test(low)) { spec.design.tone = 'dark'; spec.design.ps = (spec.design.ps || 0) + 1; return 'switched to darker, moodier photos'; }
      if (/\b(?:lighter|brighter|bright|light|roshan)/.test(low)) { spec.design.tone = 'light'; spec.design.ps = (spec.design.ps || 0) + 1; return 'switched to brighter photos'; }
      if (/\b(?:no|remove|without|hata|band|off|illustrat)/.test(low) && !/\bupload/.test(low)) { spec.design.photos = false; return 'replaced the photos with illustrations'; }
      if (/\b(?:change|different|new|other|shuffle|badlo|badal|dusr|another|swap)\b/.test(low) || /\b(?:use|add|show|wapas)\b.*\bphotos\b/.test(low)) { spec.design.photos = true; spec.design.ps = (spec.design.ps || 0) + 1; return 'picked different photos'; }
    }
    // countdown with a date
    if (/\bcount ?down\b/.test(low)) { var dt = I.findDate(clause); if (dt) spec.date = dt; if (!spec.date) return 'tell me the date, for example "add a countdown to 1 March"'; if (spec.sections.indexOf('countdown') < 0) spec.sections.splice(1, 0, 'countdown'); return 'added a countdown to ' + spec.date.iso; }
    if (/\b(?:add|daal|dalo|lagao|include|want)\b.*\b(?:slider|carousel|slideshow)\b|\b(?:slider|carousel|slideshow)\b.*\b(?:add|daal|dalo|lagao|chahiye)\b/.test(low)) { if (spec.sections.indexOf('slider') < 0) spec.sections.splice(1, 0, 'slider'); return 'added a photo slider'; }
    if ((m = new RegExp('\\b(?:add|daal\\w*|include|aur)\\s+' + NUMRX + '\\s+(?:more|aur|extra|new)?\\s*(?:products?|items?|dishes|services|cars|rooms|properties)').exec(low))) { var n = Math.min(20, num(m[1])); spec.items = moreItems(spec, n); return 'added ' + n + ' more ' + (t.m[0] === 'menu' ? 'dishes' : 'items'); }
    if ((m = /\b(?:change|convert|switch|make)\s+(?:all\s+)?(?:the\s+)?(?:prices?|currency)\s+(?:to|into|in)\s+([a-z$€£₹]+)/.exec(low)) || (m = /\b(?:prices?|currency)\s+([a-z$€£₹]+)\s+(?:mein|me|main)\b/.exec(low))) {
      var CUR = { rupees: 'Rs', rupee: 'Rs', rs: 'Rs', pkr: 'Rs', inr: '₹', 'indian': '₹', dollars: '$', dollar: '$', usd: '$', $: '$', euros: '€', euro: '€', eur: '€', '€': '€', pounds: '£', pound: '£', gbp: '£', '£': '£', dirhams: 'AED', aed: 'AED', riyals: 'SAR', sar: 'SAR', naira: '₦', yen: '¥', '₹': '₹' }, cur = CUR[m[1]];
      if (!cur) return null;
      var items = spec.items.length ? spec.items : I.itemsOf(spec); spec.currency = cur;
      spec.items = items.map(function (x) { var n0 = priceNum(x.p); return { n: x.n, d: x.d, p: n0 ? money(n0, cur) : x.p }; });
      return 'changed all prices to ' + cur;
    }
    if ((m = new RegExp('\\bblog\\b.*?' + NUMRX + '\\s+(?:posts|articles)|' + NUMRX + '\\s+(?:blog\\s+)?(?:posts|articles)').exec(low)) && /\b(?:add|daal|dalo|want|bana|create|include)\b/.test(low)) { spec.blogN = Math.min(12, num(m[1] || m[2])) || 5; materialize(spec); if (!spec.site.pages.some(function (p) { return p.kind === 'blog'; })) spec.site.pages.splice(Math.max(1, spec.site.pages.findIndex(function (p) { return p.kind === 'contact'; })), 0, { id: 'blog', title: 'Blog', kind: 'blog', nav: 1 }); else spec.site.pages.forEach(function (p) { if (p.kind === 'blog') p.nav = 1; }); if (spec.sections.indexOf('posts') < 0) spec.sections.splice(Math.max(1, spec.sections.indexOf('contact')), 0, 'posts'); return 'added a blog with ' + spec.blogN + ' posts'; }
    // map and address
    if (/\b(?:remove|hide|hata\w*|no)\b.*\bmap\b|\bmap\b.*\b(?:hata\w*|remove|band)\b/.test(low)) { spec.noMap = true; return 'removed the map'; }
    if (/\b(?:add|show|lagao)\b.*\bmap\b/.test(low)) { spec.noMap = false; return spec.address || spec.city ? 'added a map to the contact page' : 'the map needs an address: say "change address to …"'; }
    if ((m = /\b(?:change|set|update|new)\s+(?:the\s+)?address\s+(?:to|is|:)\s*(.+)$/i.exec(clause)) || (m = /\baddress\s+(.+?)\s+(?:kar|karo|rakh|likho)\b/i.exec(clause))) { spec.address = trimPunct(m[1]); spec.noMap = false; return 'changed the address'; }
    // payment links and domain
    if ((m = /(https:\/\/[^\s"'<>]+)/i.exec(clause)) && /\b(?:pay|payment|checkout|stripe|paypal|gumroad|lemon|buy)\b/.test(low)) { spec.pay = spec.pay || {}; var forM = /\bfor\s+(?:the\s+)?(.+?)\s+(?:is|to|:)\s+https/i.exec(clause), its = (spec.items.length ? spec.items : I.itemsOf(spec)); var it = forM ? its.filter(function (x) { return x.n.toLowerCase() === forM[1].toLowerCase(); })[0] : null; if (it) { spec.pay.items = spec.pay.items || {}; spec.pay.items[it.n] = m[1]; return 'added a payment link for ' + it.n; } spec.pay.def = m[1]; return 'added a payment link to the buy buttons'; }
    if ((m = /\b(?:domain|website address)\s*(?:is|to|:|will be)?\s*(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})/i.exec(clause))) { spec.domain = 'https://' + m[1].toLowerCase(); return 'set the domain to ' + m[1]; }
    // pages
    if ((m = /\b(?:add|create|make|bana\w*)\s+(?:a\s+|an\s+|new\s+)?page\s+(?:called|named|titled|for|:)?\s*"?([^"]{2,40})"?$/i.exec(clause)) || (m = /\b"?([\w &'-]{2,30})"?\s+(?:naam ka|ka|ki)\s+(?:page|safha)\s+(?:bana\w*|add|daal\w*)/i.exec(clause))) { materialize(spec); var title = titleCase(trimPunct(m[1])), id = slug(title); if (spec.site.pages.some(function (p) { return p.id === id; })) return 'there is already a page called ' + title; spec.custom['custom-' + id] = { title: title, text: '' }; var ci = spec.site.pages.findIndex(function (p) { return p.kind === 'contact'; }); spec.site.pages.splice(ci < 0 ? spec.site.pages.length : ci, 0, { id: id, title: title, kind: 'custom', nav: 1 }); return 'added a page called ' + title; }
    var pg = findPage(spec, clause);
    if (pg) {
      materialize(spec); pg = spec.site.pages.filter(function (p) { return p.id === pg.id; })[0];
      if (/\b(?:delete|remove|hata\w*|nikal\w*)\b/.test(low) && !/\b(?:section|team|faq|gallery|map)\b/.test(low)) { spec.site.pages = spec.site.pages.filter(function (p) { return p !== pg; }); return 'removed the ' + pg.title + ' page'; }
      if ((m = /\brename\b.*?\bto\s+"?([^"]{2,40})"?$/i.exec(clause)) || (m = /\b(?:ka|ki)\s+naam\s+"?([^"]{2,40})"?\s+(?:rakh|kar)/i.exec(clause))) { pg.title = titleCase(trimPunct(m[1])); return 'renamed the page to ' + pg.title; }
      if (/\bhide\b.*\b(?:menu|nav)|\b(?:menu|nav)\b.*\b(?:se hata|hide|remove)/.test(low)) { pg.nav = 0; return 'hid ' + pg.title + ' from the menu'; }
      if (/\b(?:show|add)\b.*\b(?:menu|nav)\b/.test(low)) { pg.nav = 1; return 'added ' + pg.title + ' to the menu'; }
      // bring back / hide a whole page ("show the about page", "about page wapas lao", "hide the blog page")
      if (pg.off && /\b(?:show|bring back|restore|unhide|enable|wapas|dikhao|add)\b/.test(low) && !/\bsection\b/.test(low)) { delete pg.off; if (pg.kind !== 'legal') pg.nav = 1; return 'brought back the ' + pg.title + ' page'; }
      if (!pg.off && pg.kind !== 'home' && /\b(?:hide|disable|chupa\w*)\b/.test(low) && !/\b(?:menu|nav|section)\b/.test(low)) { pg.off = 1; return 'hid the ' + pg.title + ' page (say “show the ' + pg.title.toLowerCase() + ' page” to bring it back)'; }
      if (pg.kind === 'legal') {
        var nums = clause.match(/\d+/g);
        if (nums && /\b(?:day|days|din)\b/.test(low)) { var nn = +nums[nums.length - 1]; spec.legal = spec.legal || {}; if (pg.legal === 'refund') { if (/hour|ghant/.test(low)) spec.legal.cancel = nn; else spec.legal.days = nn; } else if (pg.legal === 'shipping') spec.legal.shipDays = nn + ' business days'; else spec.legal.days = nn; return 'updated the ' + pg.title + ' to ' + nn + (/hour|ghant/.test(low) ? ' hours' : ' days'); }
        if ((m = /\bship(?:ping)?\s+(?:to|in)\s+(.+)$/i.exec(clause))) { spec.legal = spec.legal || {}; spec.legal.ship = trimPunct(m[1]); return 'updated where you ship to'; }
      }
      var sk = I.kindIn(spec, clause.replace(new RegExp(pg.title, 'i'), ''));
      if (sk && sk !== 'hero') { var ss = pageSecsM(spec, pg); if (I.REM_W.test(clause)) { pg.secs = ss.filter(function (x) { return kindOf(x) !== sk; }); return 'removed ' + I.label(spec, sk) + ' from the ' + pg.title + ' page'; } if (ss.indexOf(sk) < 0) ss.splice(Math.max(0, ss.indexOf('cta') >= 0 ? ss.indexOf('cta') : ss.length), 0, sk); return 'added ' + I.label(spec, sk) + ' to the ' + pg.title + ' page'; }
    }
    if ((m = /\b(?:this|is|yeh|ye|is wale)\s+section\b/.exec(low)) && spec._sel) {
      var key = spec._sel, list = spec.sections, i = list.indexOf(key);
      if (i < 0) return 'select a section on the home page first';
      if (/\b(?:up|upar|ooper|above|top|pehle)\b/.test(low)) { if (i <= 1) return 'it is already at the top'; list.splice(i, 1); list.splice(/\btop\b|sab se upar/.test(low) ? 1 : i - 1, 0, key); spec.orderUser = true; return 'moved the section up'; }
      if (/\b(?:down|neeche|niche|below|bottom|baad)\b/.test(low)) { if (i >= list.length - 1) return 'it is already at the bottom'; list.splice(i, 1); list.splice(i + 1, 0, key); spec.orderUser = true; return 'moved the section down'; }
      if (/\b(?:remove|delete|hata\w*|nikal\w*)\b/.test(low)) { list.splice(i, 1); return 'removed the section'; }
      if (/\b(?:duplicate|copy|double)\b/.test(low)) { var n2 = 2; while (list.indexOf(kindOf(key) + '~' + n2) >= 0) n2++; list.splice(i + 1, 0, kindOf(key) + '~' + n2); return 'duplicated the section'; }
    }
    if ((m = /\bmove\s+(?:the\s+)?(.+?)\s+(?:section\s+)?(?:up|to the top|upar|down|to the bottom)\b/i.exec(clause)) || (m = /\b(.+?)\s+(?:section\s+)?(?:ko\s+)?(?:upar|neeche|niche)\s+(?:le jao|karo|kar do)/i.exec(clause))) {
      var k2 = I.kindIn(spec, m[1]); if (k2 && spec.sections.indexOf(k2) > 0) { var l2 = spec.sections, j2 = l2.indexOf(k2), up = /\bup\b|top|upar/.test(low); l2.splice(j2, 1); l2.splice(up ? (/top/.test(low) ? 1 : Math.max(1, j2 - 1)) : Math.min(l2.length, j2 + 1), 0, k2); spec.orderUser = true; return 'moved ' + I.label(spec, k2) + (up ? ' up' : ' down'); }
    }
    if (/\b(?:add|include|lagao|daal\w*)\b.*\b(?:cart|online order(?:ing)?|shopping)\b/.test(low)) { spec.cartOn = true; return 'added a shopping cart'; }
    if (/\b(?:add|include|lagao|daal\w*)\b.*\b(?:booking|appointment)s?\s*(?:form|section|system)?\b/.test(low) && !/\bpage\b/.test(low)) { spec.wants.booking = true; if (spec.sections.indexOf('booking') < 0) spec.sections.splice(Math.max(1, spec.sections.indexOf('contact')), 0, 'booking'); return 'added a booking form'; }
    var simple = { 'logos': /\b(?:logos|trusted by|clients strip)\b/, 'progress': /\b(?:progress bar|fundrais|donation goal)\b/, 'video': /\b(?:video section|youtube|vimeo)\b/, 'timetable': /\btime ?table\b/, 'jobs': /\b(?:jobs|careers|vacancies)\b/, 'blog': /\bblog\b/ };
    for (var sk2 in simple) if (simple[sk2].test(low) && /\b(?:add|include|lagao|daal\w*|want|chahiye)\b/.test(low) && sk2 !== 'video' && sk2 !== 'blog') { if (spec.sections.indexOf(sk2) < 0) spec.sections.splice(Math.max(1, spec.sections.indexOf('contact')), 0, sk2); return 'added ' + sk2; }
    if (/\b(?:english|urdu|hindi|arabic|spanish|french)\b.*\b(?:and|aur|both|dono|toggle|switch|version)\b|\btwo languages\b|\blanguage (?:toggle|switch)\b/.test(low) && !/^(?:make|translate|change)\b/.test(low)) { var lw = { en: /english/, ur: /urdu/, hi: /hindi/, ar: /arabic/, es: /spanish/, fr: /french/ }, found = Object.keys(lw).filter(function (k) { return lw[k].test(low) && k !== spec.lang; }); if (found[0]) { spec.lang2 = found[0]; return 'added a ' + found[0].toUpperCase() + ' language switch'; } }
    return null;
  }
  function fallbackHook(spec, text) {
    var clean = trimPunct(text); if (clean.length < 12 || /\?$/.test(text) || clean.split(/\s+/).length < 3) return null;
    if (I.checkSafety && I.checkSafety(clean)) return null;
    var title = titleCase(clean.replace(/^(?:please\s+)?(?:add|include|put|show|write|create|make|i want|we need)\s+(?:a\s+|an\s+|the\s+|some\s+)?/i, '').split(/\s+/).slice(0, 4).join(' ')).replace(/[^\p{L}\p{N} &'-]/gu, '').slice(0, 40) || 'More';
    var key = 'custom-' + slug(title); if (spec.custom[key]) key += '-2';
    spec.custom[key] = { title: title, text: clean.charAt(0).toUpperCase() + clean.slice(1) + (/[.!]$/.test(clean) ? '' : '.') };
    var ci = spec.sections.indexOf('contact'); spec.sections.splice(ci > 0 ? ci : spec.sections.length, 0, key);
    return 'I wasn’t sure exactly what you meant, so I added a new section called “' + title + '” with your words. Click its text in the preview to change it.';
  }

  // ---------- reference websites: screenshots, crawled sites ----------
  // Layout facts from a screenshot's pixels (RGBA array). Pure, so it runs the same in the tool and in tests.
  //   { bg, primary, accent, dark, nav: center|split|right|'', hero: split|center|full|left|'', cols: 2..4|0, radius: square|round|pill|'', phone }
  function shotAnalyse(d, w, h) {
    var out = { bg: '', primary: '', accent: '', dark: false, nav: '', hero: '', cols: 0, radius: '', phone: w < 700 };
    if (!d || w < 50 || h < 50) return out;
    function at(x, y) { var i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; }
    function df(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); }
    function hx(c) { return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join(''); }
    // palette: background = most common colour, brand = most common saturated colours far from each other
    var bins = {}, step = Math.max(1, Math.floor(Math.sqrt(w * h / 40000)));
    for (var y = 0; y < h; y += step) for (var x = 0; x < w; x += step) {
      var i = (y * w + x) * 4; if (d[i + 3] < 200) continue;
      var k = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4), b = bins[k] || (bins[k] = { n: 0, c: [0, 0, 0] });
      b.n++; b.c[0] += d[i]; b.c[1] += d[i + 1]; b.c[2] += d[i + 2];
    }
    var list = Object.keys(bins).map(function (k) { var b = bins[k]; return { n: b.n, c: b.c.map(function (v) { return v / b.n; }) }; }).sort(function (a, b) { return b.n - a.n; });
    function satOf(c) { var mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]); return mx ? (mx - mn) / mx : 0; }
    var bgC = list[0].c, vivid = list.filter(function (e) { return satOf(e.c) > 0.35 && Math.max(e.c[0], e.c[1], e.c[2]) > 60 && e.n > 2; });
    var p = vivid[0], a = vivid.filter(function (e) { return p && df(e.c, p.c) > 90; })[0];
    out.bg = hx(bgC); out.primary = p ? hx(p.c) : ''; out.accent = a ? hx(a.c) : '';
    out.dark = (0.2126 * bgC[0] + 0.7152 * bgC[1] + 0.0722 * bgC[2]) / 255 < 0.25;
    // ink per row, against that row's own background (its left-edge colour)
    var xs = Math.max(1, Math.floor(w / 320)), rowBg = [], rowInk = [];
    for (y = 0; y < h; y++) {
      var rb = at(Math.min(2, w - 1), y), n = 0, m = 0;
      for (x = 0; x < w; x += xs) { m++; if (df(at(x, y), rb) > 48) n++; }
      rowBg.push(rb); rowInk.push(n / m);
    }
    // bands of rows with content, split by blank gaps
    var bands = [], cur = null, gap = 0, minGap = Math.max(4, Math.round(w * 0.006));
    for (y = 0; y < h; y++) {
      var on = rowInk[y] > 0.004 || df(rowBg[y], bgC) > 60;
      if (on) { if (!cur) cur = { y0: y, y1: y }; cur.y1 = y; gap = 0; }
      else if (cur && ++gap >= minGap) { bands.push(cur); cur = null; }
    }
    if (cur) bands.push(cur);
    function colRuns(y0, y1, mergeGap) {
      var ink = [], ys = Math.max(1, Math.floor((y1 - y0) / 60));
      for (var x = 0; x < w; x++) { var hit = 0; for (var yy = y0; yy <= y1; yy += ys) if (df(at(x, yy), rowBg[yy]) > 48) { hit = 1; break; } ink.push(hit); }
      var runs = [], r = null, g = 0;
      for (x = 0; x < w; x++) { if (ink[x]) { if (!r) r = { x0: x, x1: x }; r.x1 = x; g = 0; } else if (r && ++g > mergeGap) { runs.push(r); r = null; } }
      if (r) runs.push(r);
      return runs;
    }
    // nav: the first short band near the top that sits on the page background (skips a coloured announcement bar)
    var nav = null, bi = 0;
    for (; bi < bands.length && bands[bi].y0 < h * 0.25; bi++) {
      var bd = bands[bi], bh = bd.y1 - bd.y0;
      if (bh < 6) continue;
      if (bh < 64 && df(rowBg[bd.y0 + 1], bgC) > 60 && bi < bands.length - 1) continue; // announcement bar
      if (bh <= Math.max(140, w * 0.1)) nav = bd;
      break;
    }
    if (nav && !out.phone) {
      var runs = colRuns(nav.y0, nav.y1, Math.round(w * 0.012)), groups = [];
      runs.forEach(function (r) { var g = groups[groups.length - 1]; if (g && r.x0 - g.x1 < w * 0.07) g.x1 = r.x1; else groups.push({ x0: r.x0, x1: r.x1 }); });
      var leftmost = groups.length ? groups[0].x0 : 0;
      var centreHit = groups.some(function (g) { return g.x0 < w * 0.5 && g.x1 > w * 0.5; });
      if (groups.length && leftmost > w * 0.2 && centreHit) out.nav = 'center';
      else if (groups.length >= 3) out.nav = 'split';
      else if (groups.length === 2) out.nav = groups[1].x0 > w * 0.4 ? 'right' : 'split';
    }
    // hero: the area right under the nav
    var hy0 = nav ? nav.y1 + 1 : 0, hy1 = Math.min(h - 1, hy0 + Math.round((out.phone ? 1.1 : 0.42) * w));
    if (hy1 - hy0 > 40) {
      var cols = 12, rows = 6, cw = w / cols, ch = (hy1 - hy0) / rows, busy = [];
      for (var cy = 0; cy < rows; cy++) for (var cx = 0; cx < cols; cx++) {
        var tex = 0, off = 0, cnt = 0, txc = 0;
        for (var sy = 0; sy < 6; sy++) for (var sx = 0; sx < 6; sx++) {
          var px = Math.min(w - 2, Math.floor((cx + (sx + 0.5) / 6) * cw)), py = Math.min(h - 1, Math.floor(hy0 + (cy + (sy + 0.5) / 6) * ch)), c0 = at(px, py);
          var t1 = df(c0, at(px + 1, py)); tex += t1; if (t1 > 12) txc++; if (df(c0, rowBg[py]) > 60) off++; cnt++;
        }
        busy.push({ x: cx, y: cy, img: off / cnt > 0.7 && tex / cnt > 5 || off / cnt > 0.9, tx: txc / cnt > 0.3 });
      }
      var L = busy.filter(function (b) { return b.x < cols / 2 && b.img; }).length / (cols * rows / 2), R = busy.filter(function (b) { return b.x >= cols / 2 && b.img; }).length / (cols * rows / 2);
      var half = cols * rows / 2, TL = busy.filter(function (b) { return b.x < cols / 2 && b.tx; }).length / half, TR = busy.filter(function (b) { return b.x >= cols / 2 && b.tx; }).length / half;
      if (L > 0.72 && R > 0.72 || TL > 0.5 && TR > 0.5) out.hero = 'full';
      else if (!out.phone && Math.abs(L - R) > 0.35) out.hero = 'split';
      else {
        var minX = w, maxX = 0, sum = 0, nn = 0;
        for (y = hy0; y < hy1; y += 2) for (x = 0; x < w; x += xs) if (df(at(x, y), rowBg[y]) > 48) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); sum += x; nn++; }
        // centred text: on a desktop shot it keeps clear of the left edge; on a phone the two margins match
        var mid = Math.abs(sum / nn - w / 2) < w * 0.07;
        if (nn) out.hero = mid && (out.phone ? Math.abs(minX - (w - 1 - maxX)) < w * 0.05 && Math.abs(sum / nn - w / 2) < w * 0.04 : minX > w * 0.15) ? 'center' : 'left';
      }
    }
    // card rows: slices below the hero whose ink splits into 2-5 runs of similar width
    if (!out.phone) {
      var votes = {}, radii = [];
      for (var sy0 = hy1; sy0 + 40 < h; sy0 += 40) {
        var rr = colRuns(sy0, sy0 + 39, Math.round(w * 0.008)).filter(function (r) { return r.x1 - r.x0 > w * 0.06; });
        if (rr.length < 2 || rr.length > 5) continue;
        var ws = rr.map(function (r) { return r.x1 - r.x0; }), span = rr[rr.length - 1].x1 - rr[0].x0;
        if (Math.max.apply(null, ws) / Math.min.apply(null, ws) > 1.35 || span < w * 0.5) continue;
        votes[rr.length] = (votes[rr.length] || 0) + 1;
        // corner radius of the first card, when its edge stands out from the background
        if (radii.length < 12) rr.forEach(function (r) {
          // walk up from this slice to the card's real top edge (the first row above it is page background)
          var xm = Math.round((r.x0 + r.x1) / 2), top = -1, yy = sy0;
          while (yy < sy0 + 40 && df(at(xm, yy), rowBg[yy]) <= 48) yy++;
          if (yy >= sy0 + 40) return;
          while (yy > 0 && df(at(xm, yy - 1), rowBg[yy - 1]) > 48) yy--;
          top = yy; if (top < 1 || top + 40 >= h || top < hy1) return;
          for (var k = 0; k < 40; k++) if (df(at(r.x0 + 1, top + k), rowBg[top + k]) > 48) { radii.push(k); break; }
        });
      }
      var best = 0, bn = 0; Object.keys(votes).forEach(function (k) { if (votes[k] > bn) { bn = votes[k]; best = +k; } });
      if (bn >= 2) out.cols = Math.min(4, Math.max(2, best === 5 ? 4 : best));
      if (radii.length >= 2) { radii.sort(function (a, b) { return a - b; }); var md = radii[radii.length >> 1]; out.radius = md <= 2 ? 'square' : md >= 22 ? 'pill' : md >= 6 ? 'round' : ''; }
    }
    return out;
  }
  // Merge screenshot facts into a reference analysis (the engine's format), keeping what the HTML already told us.
  function refFromShot(s, base) {
    var r = base ? I.clone(base) : { sections: [], colors: { primary: '', accent: '', bg: '' }, dark: false, font: '', hero: '', radius: '', style: '', brand: '', words: [], login: false, fromImage: true };
    r.colors = r.colors || {};
    if (!r.colors.primary && s.primary) r.colors.primary = s.primary; if (!r.colors.accent && s.accent) r.colors.accent = s.accent; if (!r.colors.bg && s.bg) r.colors.bg = s.bg;
    if (!base) r.dark = s.dark;
    if (!r.hero && s.hero) r.hero = s.hero; if (!r.radius && s.radius) r.radius = s.radius === 'round' ? '' : s.radius;
    if (s.nav) r.nav = s.nav; if (s.cols) r.cols = s.cols;
    if (!r.style) r.style = s.radius === 'pill' ? 'modern' : s.radius === 'square' ? 'corporate' : s.primary ? 'modern' : 'minimal';
    return r;
  }
  var CRAWL_KIND = { about: ['about', 'about'], products: ['main'], product: ['main'], services: ['main'], contact: ['contact', 'contact'], blog: ['blog', 'blog'], 'blog-post': ['blog', 'blog'], faq: ['faq', 'faq'], pricing: ['pricing', 'pricing'], gallery: ['gallery', 'gallery'], careers: ['careers', 'careers'], reviews: ['reviews', 'reviews'] };
  function legalOf(title) { title = String(title || '').toLowerCase(); return /privacy/.test(title) ? 'privacy' : /term|condition/.test(title) ? 'terms' : /refund|return|cancel/.test(title) ? 'refund' : /shipping|delivery/.test(title) ? 'shipping' : /cookie/.test(title) ? 'cookies' : /disclaimer/.test(title) ? 'disclaimer' : ''; }
  var LEGAL_ID = { privacy: 'privacy-policy', terms: 'terms', refund: 'refund-policy', shipping: 'shipping-policy', cookies: 'cookie-policy', disclaimer: 'disclaimer' };
  // Give the visitor's site the same set of pages as the reference (own titles and text), in the reference's menu order.
  // pages: [{ kind, title, inNav, v? }] from a crawl (kind as /crawl returns it) or from labelled screenshots.
  function refPages(spec, pages) {
    materialize(spec);
    var t = typeOf(spec), list = spec.site.pages, navOrder = [], seen = {};
    function ensure(id, title, kind, extra) {
      var p = list.filter(function (x) { return x.id === id || (kind === 'main' && x.kind === 'main'); })[0];
      if (!p) { p = Object.assign({ id: id, title: title, kind: kind, nav: 0 }, extra || {}); var ci = list.findIndex(function (x) { return x.kind === 'legal' || x.util; }); list.splice(ci < 0 ? list.length : ci, 0, p); }
      delete p.off; return p;
    }
    pages.forEach(function (rp) {
      var p = null;
      if (rp.kind === 'home') p = list[0];
      else if (rp.kind === 'policy') { var lg = legalOf(rp.title); if (lg) p = ensure(LEGAL_ID[lg], LEGAL[lg], 'legal', { legal: lg }); }
      else if (CRAWL_KIND[rp.kind]) {
        var ck = CRAWL_KIND[rp.kind];
        if (ck[0] === 'main') { var mk = t.m[0]; p = ensure(MAIN_PAGE[mk] ? MAIN_PAGE[mk][0] : 'services', MAIN_PAGE[mk] ? MAIN_PAGE[mk][1] : 'Services', 'main'); }
        else p = ensure(ck[1], ck[1] === 'faq' ? 'FAQ' : titleCase(ck[1]), ck[0]);
      }
      if (!p) return;
      if (rp.v) p.v = Object.assign({}, p.v || {}, rp.v);
      if (rp.cols && REF_COLS[rp.cols] != null) p.v = Object.assign({}, p.v || {}, { prod: REF_COLS[rp.cols] });
      if (rp.inNav && !seen[p.id]) { seen[p.id] = 1; navOrder.push(p); }
    });
    if (navOrder.length) {
      list.forEach(function (p) { if (p.kind !== 'home') p.nav = navOrder.indexOf(p) >= 0 ? 1 : 0; });
      if (!list.some(function (p) { return p.kind === 'contact' && p.nav; })) { var c = list.filter(function (p) { return p.kind === 'contact'; })[0]; if (c) c.nav = 1; }
      var rest = list.filter(function (p) { return p.kind !== 'home' && navOrder.indexOf(p) < 0; });
      spec.site.pages = [list[0]].concat(navOrder.filter(function (p) { return p !== list[0]; }), rest);
    }
    return spec;
  }
  // Design hints that derive() reads (spec.refD), from the engine's reference analysis plus screenshot/crawl facts.
  var FONT_FEEL = [['serif', /playfair|garamond|georgia|times|merriweather|lora|cormorant|baskerville|dm serif|serif/], ['condensed', /oswald|bebas|anton|condensed|impact|league gothic|archivo narrow/], ['rounded', /nunito(?!\s*sans)|quicksand|varela round|comfortaa|fredoka|baloo|rounded/], ['mono', /mono|courier|consolas|menlo/]];
  function fontFeel(fonts) { var f = (fonts || []).join(' ').toLowerCase().replace(/sans-serif/g, ''); if (!f) return ''; for (var i = 0; i < FONT_FEEL.length; i++) if (FONT_FEEL[i][1].test(f)) return FONT_FEEL[i][0]; return 'sans'; }
  // Brand colours of a crawled site: the most used saturated colours across its stylesheets, skipping colours that
  // only belong to rating stars, icons and similar widgets.
  function crawlColors(site) {
    var skip = {}; Object.keys((site && site.vars) || {}).forEach(function (k) { if (/rating|star|review|icon|badge|sale|error|success|warning/i.test(k)) skip[String(site.vars[k]).toLowerCase()] = 1; });
    var list = ((site && site.colors) || []).filter(function (h) { return /^#[0-9a-f]{6}$/i.test(h) && !skip[h.toLowerCase()] && I.sat(h) > 0.3 && I.lum(h) > 0.03 && I.lum(h) < 0.8; });
    var p = list[0] || '', a = list.filter(function (h) { var d = Math.abs(I.hue(h) - I.hue(p)); return Math.min(d, 360 - d) > 35; })[0] || '';
    return { primary: p, accent: a };
  }
  function refDesign(spec, ref, crawl) {
    ref = ref || {}; var c = ref.colors || {};
    var primary = c.primary, accent = c.accent, font = ref.font;
    if (crawl && crawl.site) {
      var cc = crawlColors(crawl.site);
      if (cc.primary) { primary = cc.primary; accent = cc.accent || accent; }
      font = fontFeel(crawl.site.fonts) || font;
    }
    spec.refD = { style: ref.style || '', hero: ref.hero || '', nav: ref.nav || '', cols: ref.cols || 0, dark: ref.dark == null ? null : !!ref.dark, font: font || '', primary: primary || '', accent: accent || '' };
    if (spec.design) delete spec.design.o; // a reference resets the fixed design choices
    if (crawl && crawl.pages && crawl.pages.length > 1) {
      var navLabels = (crawl.site.nav || []).map(function (n) { return n.url; });
      refPages(spec, crawl.pages.map(function (p) { return { kind: p.kind, title: p.title, inNav: navLabels.indexOf(p.url.replace(/\/+$/, '')) >= 0 || navLabels.indexOf(p.url) >= 0 }; }));
    }
    return spec;
  }

  // ---------- editor operations used by the tool (pages panel, drag, hover buttons, image swap) ----------
  function pageById(spec, id) { return siteOf(spec).pages.filter(function (p) { return p.id === id; })[0]; }
  function secList(spec, pageId) { if (!pageId || pageId === 'home') return spec.sections; materialize(spec); return pageSecsM(spec, pageById(spec, pageId)); }
  var OPS = {
    materialize: materialize,
    pages: function (spec) { return siteOf(spec).pages.map(function (p) { return { id: p.id, title: p.title, kind: p.kind, nav: !!p.nav, off: !!p.off, legal: p.legal || '' }; }); },
    sections: function (spec, pageId) { var p = pageById(spec, pageId || 'home'); return p ? secsOf(spec, p).slice() : []; },
    move: function (spec, pageId, from, to) { var l = secList(spec, pageId); if (from < 0 || from >= l.length) return false; var k = l.splice(from, 1)[0]; l.splice(Math.max(0, Math.min(l.length, to)), 0, k); if (pageId === 'home' || !pageId) { spec.orderUser = true; var hi = l.indexOf('hero'); if (hi > 0) { l.splice(hi, 1); l.unshift('hero'); } } return true; },
    remove: function (spec, pageId, key) { var l = secList(spec, pageId), i = l.indexOf(key); if (i < 0) return false; l.splice(i, 1); return true; },
    duplicate: function (spec, pageId, key) { var l = secList(spec, pageId), i = l.indexOf(key); if (i < 0) return false; var n = 2, b = kindOf(key) + (/\*$/.test(key.replace(/~\d+$/, '')) ? '*' : ''); while (l.indexOf(b + '~' + n) >= 0) n++; l.splice(i + 1, 0, b + '~' + n); return true; },
    add: function (spec, pageId, kind, afterKey) { var l = secList(spec, pageId), i = afterKey ? l.indexOf(afterKey) : -1; if (/^custom$/.test(kind)) { var n = 1; while (spec.custom['custom-section-' + n]) n++; kind = 'custom-section-' + n; spec.custom[kind] = { title: 'New section', text: 'Click here to write about something new.' }; } if (l.indexOf(kind) >= 0) { var m = 2; while (l.indexOf(kind + '~' + m) >= 0) m++; kind = kind + '~' + m; } l.splice(i < 0 ? l.length : i + 1, 0, kind); return kind; },
    addPage: function (spec, title) { materialize(spec); title = titleCase(trimPunct(title)) || 'New page'; var id = slug(title), n = 2; while (pageById(spec, id)) id = slug(title) + '-' + (n++); spec.custom['custom-' + id] = { title: title, text: '' }; var ci = spec.site.pages.findIndex(function (p) { return p.kind === 'contact'; }); spec.site.pages.splice(ci < 0 ? spec.site.pages.length : ci, 0, { id: id, title: title, kind: 'custom', nav: 1 }); return id; },
    renamePage: function (spec, id, title) { materialize(spec); var p = pageById(spec, id); if (!p || !trimPunct(title)) return false; p.title = trimPunct(title).slice(0, 40); return true; },
    deletePage: function (spec, id) { if (id === 'home') return false; materialize(spec); spec.site.pages = spec.site.pages.filter(function (p) { return p.id !== id; }); return true; },
    movePage: function (spec, from, to) { materialize(spec); var a = spec.site.pages; if (from < 1 || to < 1 || from >= a.length) return false; var p = a.splice(from, 1)[0]; a.splice(Math.min(a.length, to), 0, p); return true; },
    setNav: function (spec, id, on) { materialize(spec); var p = pageById(spec, id); if (!p || id === 'home') return false; p.nav = on ? 1 : 0; return true; },
    setOn: function (spec, id, on) { materialize(spec); var p = pageById(spec, id); if (!p || id === 'home') return false; if (on) delete p.off; else p.off = 1; return true; },
    setPhoto: function (spec, slot, val) { spec.photos = spec.photos || {}; if (val == null) delete spec.photos[slot]; else spec.photos[slot] = val; return true; },
    nextPhoto: function (spec, slot) { var t = typeOf(spec), plan = phPlan(t), cur = spec.photos && spec.photos[slot], role = /^p-|^m-/.test(slot) ? 2 : /^tm-|^rv-|^av-/.test(slot) ? -1 : /^hero/.test(slot) ? 0 : 1; var tags = role < 0 ? ['person'] : plan[role]; var pool = []; tags.forEach(function (tg) { (BY_TAG[tg] || []).forEach(function (p) { if (pool.indexOf(p) < 0) pool.push(p); }); }); if (!pool.length) pool = PHOTOS; var i = cur && /^u:/.test(cur) ? pool.findIndex(function (p) { return 'u:' + p.id === cur; }) : -1; var nx = pool[(i + 1 + (i < 0 ? hash(slot) % pool.length : 0)) % pool.length]; spec.photos = spec.photos || {}; spec.photos[slot] = 'u:' + nx.id; return nx.id; },
    textEdit: function (spec, from, to) { from = String(from || '').trim(); to = String(to == null ? '' : to).trim(); if (!from || from === to) return false; spec.textEdits = (spec.textEdits || []).filter(function (e) { return e[0] !== from; }); spec.textEdits.forEach(function (e) { if (e[1] === from) e[1] = to; }); if (!spec.textEdits.some(function (e) { return e[1] === to && e[0] !== from; })) spec.textEdits.push([from, to]); return true; },
    linkEdit: function (spec, text, url) { spec.linkEdits = (spec.linkEdits || []).filter(function (e) { return e[0] !== text; }); spec.linkEdits.push([text, url]); return true; },
    kinds: ['about', 'services', 'features', 'gallery', 'slider', 'testimonials', 'pricing', 'stats', 'team', 'faq', 'process', 'cta', 'newsletter', 'hours', 'booking', 'contact', 'logos', 'posts', 'countdown', 'timetable', 'progress', 'mapbox', 'custom']
  };

  // ---------- plug into the engine ----------
  A._hooks.render = renderSite; A._hooks.parse.push(parseHook); A._hooks.edit.push(editHook); A._hooks.fallback = fallbackHook;
  var edit0 = A.edit;
  A.edit = function (spec0, text) {
    var r = edit0(spec0, text);
    if (r.ok && r.spec !== spec0) {
      var s = r.spec;
      if (JSON.stringify(s.colors) !== JSON.stringify(spec0.colors) && !s.colors.user) s.colors.user = true;
      // a later choice always wins over one fixed by an earlier edit (design.o)
      var o = s.design && s.design.o;
      if (s.font !== spec0.font) { s.fontUser = true; if (o) delete o.fp; }
      if (s.mode !== spec0.mode) { s.modeUser = true; if (o) delete o.mode; }
      if (s.hero !== spec0.hero) { s.heroUser = true; if (o) delete o.hero; }
      if (s.style !== spec0.style) { s.styleUser = s.style; if (o) delete o.style; }
      delete s._sel; delete s._recent;
    }
    return r;
  };
  var API2 = { render: renderSite, derive: derive, signature: signature, signatureOf: signatureOf, newDesign: newDesign, designCount: designCount, designSeed: designSeed, palette: palette, siteOf: siteOf, autoSite: autoSite, ops: OPS, legalDoc: legalDoc, legalInfo: legalInfo,
    shotAnalyse: shotAnalyse, crawlColors: crawlColors, refFromShot: refFromShot, refDesign: refDesign, refPages: refPages, fontFeel: fontFeel,
    STY: STY, STY_ORDER: STY_ORDER, PHOTOS: PHOTOS, phUrl: phUrl, EMB: EMB, setFont: function (k, dataUrl) { FONT_DATA[k] = dataUrl; }, setAssets: function (a) { ASSETS = a || {}; }, okToHex: okToHex, hexToOk: hexToOk, contrast: contrast, styleFromText: styleFromText, isShop: function (spec) { return isShop(typeOf(spec)); } };
  A.R = API2; G.AISiteR = API2;
  if (typeof module === 'object' && module.exports) module.exports = API2;
})(typeof window !== 'undefined' ? window : globalThis);
