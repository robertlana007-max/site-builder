#!/usr/bin/env node
// Link-preview pictures (Open Graph / Twitter cards) for WhatsApp, Facebook, X, LinkedIn, Telegram and Discord.
//
//   node tools/og/make-og.js                 make the pictures that are missing or whose inputs changed
//   node tools/og/make-og.js --force         make every picture again
//   node tools/og/make-og.js --only a,b      only these keys (tool slugs, or home, charts, app, guides, default)
//   node tools/og/make-og.js --quality 80    JPEG quality (default 74)
//   node tools/og/make-og.js --sheet x.png   also save a contact sheet of 24 pictures to x.png
//
// Then run `node build.js` so the pages link to the new pictures. Needs Playwright (npm i -g playwright, then
// npx playwright install chromium). build.js itself never needs Playwright: it only links to og/<key>.jpg files
// that exist and falls back to og/default.jpg.
//
// The inputs come from build.js itself (GTN_OG_DUMP=<file> node build.js writes them and stops without touching
// the site), so each picture uses the tool's own theme colours, heading font and icon. A picture is only made
// again when its inputs change: name, card text, colours, font, icon (hash kept in tools/og/hashes.json).
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'og');
const HASHES = path.join(__dirname, 'hashes.json');
const TEMPLATE_VERSION = 4; // bump when the design below changes, so every picture is made again
const W = 1200, H = 630;

const args = process.argv.slice(2);
const flag = n => args.includes(n);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const QUALITY = +opt('--quality', 74); // 74 keeps all ~405 pictures near 24 MB (40-80 KB each) with no visible loss
const ONLY = opt('--only', '') ? new Set(opt('--only', '').split(',').map(s => s.trim()).filter(Boolean)) : null;
const SHEET = opt('--sheet', '');

// ---------- inputs from build.js ----------
const dumpFile = path.join(os.tmpdir(), `gtn-og-${process.pid}.json`);
execFileSync(process.execPath, [path.join(ROOT, 'build.js')], { cwd: ROOT, env: { ...process.env, GTN_OG_DUMP: dumpFile }, stdio: ['ignore', 'ignore', 'inherit'] });
const D = JSON.parse(fs.readFileSync(dumpFile, 'utf8'));
fs.unlinkSync(dumpFile);
const domain = D.siteUrl.replace(/^https?:\/\//, '');

const BOOK = '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20v3H6.5M9 7h7M9 11h5"/>';
const CHART = '<path d="M7 3v4M7 15v6M17 3v6M17 17v4"/><rect x="5" y="7" width="4" height="8" rx=".5"/><rect x="15" y="9" width="4" height="8" rx=".5"/>';
const SITE_FONT = '"Inter",system-ui,"Segoe UI",Roboto,Arial,sans-serif';
const INTER = 'https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&display=swap';
const showcase = ['merge-pdf', 'image-compressor', 'qr-code-generator', 'mortgage-calculator', 'password-generator', 'word-counter', 'screen-recorder', 'json-formatter', 'stopwatch']
  .map(s => D.tools.find(t => t.slug === s)).filter(Boolean).map(t => ({ icon: t.icon, color: t.catColor }));
const brand = { deep: ['#1d4ed8', '#7c3aed', '#4338ca'], surface: '#ffffff', accent: '#4338ca', font: SITE_FONT, fontHref: INTER, dark: false };

const jobs = [
  ...D.tools.map(t => ({ key: t.slug, kind: 'tool', chip: t.cat, chipColor: t.catColor, title: t.name, text: t.card, icon: t.icon, deep: t.deep, surface: t.surface, accent: t.c, font: t.font, fontHref: t.fontHref, dark: t.dark })),
  { ...brand, key: 'home', kind: 'grid', chip: domain, chipColor: '#60a5fa', title: `${D.count} free online tools`, text: 'PDF, image, video, money and study tools. Free, private, no sign-up.', grid: showcase },
  { ...brand, key: 'default', kind: 'grid', chip: domain, chipColor: '#60a5fa', title: D.siteName, text: `Free online tools that run in your browser. ${D.count} tools, no sign-up.`, grid: showcase },
  { ...brand, key: 'app', kind: 'tool', chip: 'Windows · Android · iPhone', chipColor: '#34d399', title: 'Get the app', text: `All ${D.count} tools on your phone and computer. Works offline.`, icon: D.icons.phone },
  { ...brand, key: 'guides', kind: 'tool', chip: 'Guides and tutorials', chipColor: '#fbbf24', deep: ['#0f766e', '#1d4ed8', '#155e75'], accent: '#0f766e', title: 'Guides and tutorials', text: `Step-by-step how-tos, tips and fixes for all ${D.count} tools.`, icon: BOOK },
  { ...brand, key: 'charts', kind: 'charts', chip: 'Live Charts', chipColor: '#12a06b', deep: ['#10141b', '#162033', '#0b0f15'], title: 'Live Charts', text: 'Free live crypto, gold and forex candlestick charts.', icon: CHART }
].filter(j => !ONLY || ONLY.has(j.key));

const hashOf = j => crypto.createHash('sha1').update(JSON.stringify([TEMPLATE_VERSION, QUALITY, D.siteName, domain, j])).digest('hex').slice(0, 16);
let hashes = {}; try { hashes = JSON.parse(fs.readFileSync(HASHES, 'utf8')); } catch (e) { /* first run */ }
const todo = jobs.filter(j => flag('--force') || hashes[j.key] !== hashOf(j) || !fs.existsSync(path.join(OUT, j.key + '.jpg')));

// ---------- the picture ----------
const fontLinks = [...new Set([INTER, ...jobs.map(j => j.fontHref)])].map(h => `<link rel="stylesheet" href="${h}">`).join('');
const html = `<!doctype html><html><head><meta charset="utf-8">${fontLinks}<style>
*{box-sizing:border-box;margin:0}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#000}
#c{position:relative;width:${W}px;height:${H}px;overflow:hidden;color:#fff;font-family:${SITE_FONT};
  background:radial-gradient(760px 480px at 84% 22%,color-mix(in srgb,var(--d1) 62%,#fff 38%) 0%,transparent 66%),radial-gradient(620px 420px at 100% 100%,color-mix(in srgb,var(--d2) 55%,transparent) 0%,transparent 70%),linear-gradient(128deg,var(--d1) 0%,var(--d3) 62%,color-mix(in srgb,var(--d3) 72%,#000) 100%)}
#pat{position:absolute;inset:-200px;transform:rotate(-14deg);opacity:.085;background-size:78px 78px}
#c::after{content:"";position:absolute;inset:0;background:radial-gradient(700px 400px at 0% 100%,rgba(0,0,0,.28),transparent 70%);pointer-events:none}
#left{position:absolute;left:72px;top:0;bottom:104px;width:650px;z-index:2;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding-bottom:6px}
#chip{display:inline-flex;align-items:center;gap:12px;padding:9px 20px 9px 16px;border-radius:99px;background:rgba(255,255,255,.14);border:1.5px solid rgba(255,255,255,.22);font-weight:700;font-size:23px;letter-spacing:.02em}
#chip i{width:14px;height:14px;border-radius:50%;background:var(--chip);box-shadow:0 0 0 3px rgba(255,255,255,.25)}
#t{margin-top:30px;font-family:var(--hf);font-weight:800;line-height:1.04;letter-spacing:-.015em;text-wrap:balance;text-shadow:0 2px 18px rgba(0,0,0,.18)}
#d{margin-top:22px;font-weight:500;line-height:1.3;color:rgba(255,255,255,.9);text-wrap:pretty}
#art{position:absolute;right:86px;top:92px;width:340px;height:340px;z-index:2}
.med{position:absolute;inset:0;border-radius:50%;background:var(--surf);box-shadow:0 0 0 18px rgba(255,255,255,.13),0 0 0 40px rgba(255,255,255,.06),0 30px 60px -20px rgba(0,0,0,.45);display:grid;place-items:center}
.med svg{width:190px;height:190px;fill:none;stroke:var(--acc);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.grid{position:absolute;inset:-10px;display:grid;grid-template-columns:repeat(3,1fr);gap:22px;transform:rotate(-6deg)}
.grid span{border-radius:28px;background:#fff;display:grid;place-items:center;box-shadow:0 18px 30px -16px rgba(0,0,0,.5)}
.grid svg{width:58px;height:58px;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.candles{position:absolute;inset:-20px -30px 0 -40px}
footer{position:absolute;left:0;right:0;bottom:0;height:104px;display:flex;align-items:center;gap:18px;padding:0 72px;background:rgba(0,0,0,.2);border-top:1.5px solid rgba(255,255,255,.12);z-index:3}
footer img{width:54px;height:54px;border-radius:13px;box-shadow:0 0 0 2px rgba(255,255,255,.25)}
footer b{font-size:32px;font-weight:800;letter-spacing:-.01em}
footer .dom{font-size:26px;font-weight:600;color:rgba(255,255,255,.82);padding-left:18px;border-left:2px solid rgba(255,255,255,.3)}
footer em{margin-left:auto;font-style:normal;font-size:23px;font-weight:600;color:rgba(255,255,255,.9);display:flex;gap:10px}
footer em span{padding:7px 16px;border-radius:99px;background:rgba(255,255,255,.13)}
</style></head><body><div id="c"><div id="pat"></div><div id="left"><div id="chip"><i></i><span id="chipT"></span></div><h1 id="t"></h1><p id="d"></p></div><div id="art"></div>
<footer><img id="logo" alt=""><b id="sn"></b><span class="dom" id="dom"></span><em><span>Free</span><span>Private</span><span>No sign-up</span></em></footer></div></body></html>`;

// runs in the browser: fill in one picture and fit the text
async function render(j) {
  const $ = id => document.getElementById(id);
  const c = $('c');
  const sv = (p, st = '') => `<svg viewBox="0 0 24 24" style="${st}">${p}</svg>`;
  c.style.cssText = `--d1:${j.deep[0]};--d2:${j.deep[1]};--d3:${j.deep[2]};--surf:${j.surface};--acc:${j.accent};--chip:${j.chipColor};--hf:${j.font}`;
  const tileSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 44 44" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${j.icon || j.grid[0].icon}</svg>`;
  $('pat').style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(tileSvg)}")`;
  $('chipT').textContent = j.chip;
  $('t').textContent = j.title;
  $('d').textContent = j.text;
  $('logo').src = 'data:image/svg+xml,' + encodeURIComponent(j.logo);
  $('sn').textContent = j.siteName;
  $('dom').textContent = j.domain;
  const art = $('art');
  if (j.kind === 'grid') art.innerHTML = `<div class="grid">${j.grid.map(g => `<span>${sv(g.icon, `stroke:${g.color}`)}</span>`).join('')}</div>`;
  else if (j.kind === 'charts') {
    // a seeded candlestick chart
    let s = 7, p = 60; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const bars = Array.from({ length: 16 }, (_, i) => { const o = p; p = Math.max(20, Math.min(92, p + (rnd() - .4) * 18)); const hi = Math.max(o, p) + rnd() * 7, lo = Math.min(o, p) - rnd() * 7; return { i, o, c: p, hi, lo }; });
    const y = v => 330 - v * 3.3;
    art.innerHTML = `<svg class="candles" viewBox="0 0 400 360">${[60, 140, 220, 300].map(v => `<line x1="0" x2="400" y1="${v}" y2="${v}" stroke="rgba(255,255,255,.08)" stroke-width="1.5"/>`).join('')}` +
      bars.map(b => { const x = 14 + b.i * 24.5, up = b.c >= b.o, col = up ? '#12a06b' : '#e5484d'; return `<line x1="${x + 7}" x2="${x + 7}" y1="${y(b.hi)}" y2="${y(b.lo)}" stroke="${col}" stroke-width="2.5"/><rect x="${x}" y="${y(Math.max(b.o, b.c))}" width="14" height="${Math.max(3, Math.abs(b.c - b.o) * 3.3)}" rx="2" fill="${col}"/>`; }).join('') +
      `<polyline fill="none" stroke="#f5b83d" stroke-width="3" stroke-linejoin="round" points="${bars.map(b => `${21 + b.i * 24.5},${y((b.o + b.c) / 2 + 4)}`).join(' ')}"/></svg>`;
  } else art.innerHTML = `<div class="med">${sv(j.icon)}</div>`;
  // fonts: wait for this picture's heading font (falls back quietly when offline)
  await Promise.race([Promise.all([document.fonts.load(`800 90px ${j.font}`, j.title), document.fonts.load(`500 34px Inter`, j.text), document.fonts.load('800 32px Inter')]), new Promise(r => setTimeout(r, 4000))]);
  // fit: title at most 2 lines, text at most 3 lines, both above the footer
  const t = $('t'), d = $('d');
  const lines = (el, px, lh) => Math.round(el.scrollHeight / (px * lh));
  let tp = 98; t.style.fontSize = tp + 'px';
  while (tp > 50 && (lines(t, tp, 1.04) > 2 || t.scrollWidth > t.clientWidth + 1)) { tp -= 3; t.style.fontSize = tp + 'px'; }
  let dp = 35; d.style.fontSize = dp + 'px';
  const room = () => $('left').clientHeight - 40 - (d.offsetTop + d.offsetHeight);
  while (dp > 24 && (lines(d, dp, 1.3) > 3 || room() < 0)) { dp -= 1; d.style.fontSize = dp + 'px'; }
  return { tp, dp, overflow: room() < 0 };
}

(async () => {
  console.log(`Link previews: ${jobs.length} pictures, ${todo.length} to make${todo.length ? '' : ' (all up to date)'}`);
  fs.mkdirSync(OUT, { recursive: true });
  let browser;
  if (todo.length || SHEET) {
    const { chromium } = require('playwright');
    browser = await chromium.launch();
  }
  if (todo.length) {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: 'load', timeout: 60000 }).catch(() => {});
    let n = 0;
    for (const j of todo) {
      const r = await page.evaluate(render, { ...j, logo: D.logo, siteName: D.siteName, domain });
      if (r.overflow) console.warn(`  ${j.key}: text is too long for the picture`);
      await page.screenshot({ path: path.join(OUT, j.key + '.jpg'), type: 'jpeg', quality: QUALITY, clip: { x: 0, y: 0, width: W, height: H } });
      hashes[j.key] = hashOf(j);
      if (++n % 50 === 0) { console.log(`  ${n}/${todo.length}`); fs.writeFileSync(HASHES, JSON.stringify(hashes, null, 1) + '\n'); }
    }
    // forget keys that no longer exist (the old pictures stay until removed by hand)
    const keys = new Set(jobs.map(j => j.key));
    if (!ONLY) for (const k of Object.keys(hashes)) if (!keys.has(k)) delete hashes[k];
    fs.writeFileSync(HASHES, JSON.stringify(Object.fromEntries(Object.entries(hashes).sort()), null, 1) + '\n');
  }
  const files = fs.readdirSync(OUT).filter(f => f.endsWith('.jpg'));
  const sizes = files.map(f => fs.statSync(path.join(OUT, f)).size);
  const total = sizes.reduce((a, b) => a + b, 0);
  console.log(`og/: ${files.length} pictures, ${(total / 1048576).toFixed(1)} MB in all, ${Math.round(Math.min(...sizes) / 1024)}-${Math.round(Math.max(...sizes) / 1024)} KB each, average ${Math.round(total / files.length / 1024)} KB`);
  if (SHEET) {
    // contact sheet: 24 pictures in a 4x6 grid, spread over the list, the special pages first
    const keys = ['home', 'charts', 'app', 'guides'].concat(D.tools.map(t => t.slug).filter((_, i, a) => i % Math.floor(a.length / 20) === 0).slice(0, 20)).filter(k => fs.existsSync(path.join(OUT, k + '.jpg')));
    const cw = 400, ch = 210, cols = 4, rows = Math.ceil(keys.length / cols), gap = 16;
    const page = await browser.newPage({ viewport: { width: cols * cw + (cols + 1) * gap, height: rows * ch + (rows + 1) * gap } });
    await page.setContent(`<body style="margin:0;background:#e9ebf0;display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:${gap}px;padding:${gap}px">${keys.map(k => `<img style="width:${cw}px;height:${ch}px;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,.2)" src="data:image/jpeg;base64,${fs.readFileSync(path.join(OUT, k + '.jpg')).toString('base64')}">`).join('')}</body>`);
    await page.screenshot({ path: SHEET });
    console.log(`Contact sheet: ${SHEET}`);
  }
  if (browser) await browser.close();
  if (todo.length) console.log('Now run `node build.js` so the pages link to the new pictures.');
})().catch(e => { console.error(e); process.exit(1); });
