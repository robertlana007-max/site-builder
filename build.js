#!/usr/bin/env node
// Static site generator. Run `node build.js` after changing config.json or anything in src/.
// Output is written to the repository root so GitHub Pages can serve it directly.
const fs = require('fs');
const path = require('path');
// short content hash for asset links, so a new release never pairs new pages with old cached CSS or JS
const _av = {};
const assetV = f => _av[f] || (_av[f] = require('crypto').createHash('md5').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 10));

const ROOT = __dirname;
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const tools = require('./src/tools.js');
const SITE = cfg.siteUrl.replace(/\/+$/, '');
const YEAR = new Date().getFullYear();
const TODAY = new Date().toISOString().slice(0, 10);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonLd = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
// [ogimages] Link previews (WhatsApp, Facebook, X, LinkedIn, Telegram, Discord). The 1200x630 pictures og/<key>.jpg
// are made by hand with `node tools/og/make-og.js` (needs Playwright). The build never needs Playwright: it only
// links to pictures that exist, and a page without its own picture gets og/default.jpg (or assets/og.png).
const OG_DUMP = process.env.GTN_OG_DUMP || ''; // set by make-og.js: write the picture inputs to this file and stop
const ogImg = key => {
  for (const k of [key, 'default']) if (k && fs.existsSync(path.join(ROOT, 'og', k + '.jpg'))) return { url: `${SITE}/og/${k}.jpg?v=${assetV('og/' + k + '.jpg')}`, type: 'image/jpeg' };
  return { url: `${SITE}/assets/og.png`, type: 'image/png' };
};
const ogMeta = ({ title, desc, url, key = '', alt = '', type = 'website' }) => {
  const im = ogImg(key);
  return [['og:type', type], ['og:site_name', cfg.siteName], ['og:locale', 'en_US'], ['og:title', title], ['og:description', desc], ['og:url', url],
    ['og:image', im.url], ['og:image:secure_url', im.url], ['og:image:type', im.type], ['og:image:width', '1200'], ['og:image:height', '630'], ['og:image:alt', alt || title]]
    .map(([p, c]) => `<meta property="${p}" content="${esc(c)}">`).join('\n') + '\n' +
    [['twitter:card', 'summary_large_image'], ['twitter:title', title], ['twitter:description', desc], ['twitter:image', im.url], ['twitter:image:alt', alt || title]]
      .map(([n, c]) => `<meta name="${n}" content="${esc(c)}">`).join('\n');
};

// Inline SVG icons (24x24, stroked with currentColor).
const svg = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const ICON = {
  'image-compressor': '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><path d="M14 10l7-7M3 21l7-7"/>',
  'image-resizer': '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><path d="M21 3l-7 7M3 21l7-7"/>',
  'qr-code-generator': '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v3M14 21h3M21 21h-1v-1"/>',
  'password-generator': '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/>',
  'word-counter': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  'case-converter': '<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
  'json-formatter': '<path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5a2 2 0 0 0 2 2h1M16 3h1a2 2 0 0 1 2 2v5a2 2 0 0 0 2 2 2 2 0 0 0-2 2v5a2 2 0 0 1-2 2h-1"/>',
  'age-calculator': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  'percentage-calculator': '<path d="M19 5L5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  'loan-calculator': '<path d="M3 21h18M5 21V10M19 21V10M9 21V10M15 21V10M12 3l9 5H3z"/>',
  'bmi-calculator': '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  'unit-converter': '<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/>',
  'image-converter': '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-8 9"/>',
  'mortgage-calculator': '<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',
  'compound-interest-calculator': '<polyline points="3 17 9 11 13 15 21 7"/><polyline points="15 7 21 7 21 13"/>',
  'salary-calculator': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  'sales-tax-calculator': '<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
  'discount-calculator': '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  'tip-calculator': '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>',
  'days-between-dates': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 15h8"/>',
  'random-number-generator': '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 9h.01M9 15h.01M15 15h.01M12 12h.01"/>',
  'uuid-generator': '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2"/><path d="M14 10h4M14 14h3"/>',
  'lorem-ipsum-generator': '<path d="M4 6h16M4 10h10M4 14h16M4 18h8"/>',
  'remove-duplicate-lines': '<path d="M4 6h16M4 12h10M4 18h6M17 14l4 4M21 14l-4 4"/>',
  'base64-encoder': '<polyline points="8 6 2 12 8 18"/><polyline points="16 6 22 12 16 18"/>',
  'url-encoder': '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
  'hash-generator': '<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',
  'color-converter': '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  'merge-pdf': '<path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3M12 8v8M8 12h8"/>',
  'split-pdf': '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>',
  'compress-pdf': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 10v3M10.5 11.5L12 13l1.5-1.5M12 19v-3M10.5 17.5L12 16l1.5 1.5"/>',
  'jpg-to-pdf': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><circle cx="10" cy="13" r="1"/><path d="M8 18l3-3 2 2 1-1 2 2"/>',
  'pdf-to-jpg': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9.5 14.5L12 17l2.5-2.5"/>',
  'pdf-to-text': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 12h6M9 15h6M9 18h3"/>',
  'rotate-pdf': '<path d="M21 12a9 9 0 1 1-3-6.7"/><polyline points="21 3 21 9 15 9"/>',
  'delete-pdf-pages': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 15h6"/>',
  'add-page-numbers-to-pdf': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 17h6M12 17v-5l-1.5 1"/>',
  'watermark-pdf': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 12h6M12 12v6"/>',
  'credit-card-payoff-calculator': '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  'profit-margin-calculator': '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
  'gpa-calculator': '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c2 2 10 2 12 0v-4.5M22 9v6"/>',
  'calorie-calculator': '<path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-7-1 2-2 3-3 3 0-3-1-6-4-8 0 4-4 6-4 12 0 4 3 7 7 7z"/>',
  'roman-numeral-converter': '<path d="M5 5h14M5 19h14M8 5v14M12 5v14M16 5v14"/>',
  'number-to-words': '<path d="M4 7h3v10M4 17h6M14 9a2 2 0 1 1 4 0c0 2-4 4-4 8h4"/>',
  'text-compare': '<path d="M8 3v12M5 12l3 3 3-3M16 21V9M13 12l3-3 3 3"/>',
  'text-to-binary': '<path d="M6 5l2-1v7M6 11h4M15 4h2a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM6 13h2a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1zM15 14l2-1v7M15 20h4"/>',
  'countdown-timer': '<path d="M6 3h12M6 21h12M7 3v4l5 5 5-5V3M7 21v-4l5-5 5 5v4"/>',
  'stopwatch': '<circle cx="12" cy="14" r="7"/><path d="M12 14v-3.5M10 3h4M12 3v4"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  share: '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13"/>',
  'edit-pdf': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 17l1-3 5-5 2 2-5 5z"/>',
  'image-text-editor': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 9h8M12 9v7M10 16h4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  undo: '<path d="M3 7v6h6"/><path d="M3 13a9 9 0 1 0 3-7.7L3 8"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  'online-notepad': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9.5 12.5L8 14l1.5 1.5M14.5 12.5L16 14l-1.5 1.5"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  theme: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  logo: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-2.4z"/>'
};
const icon = k => svg(ICON[k] || (tools.find(t => t.slug === k) || {}).icon || ICON.star);
// One flat colour per category. Key order here is also the order of sections on the home page.
const COLOR = { 'PDF tools': '#e5484d', 'Image tools': '#8b5cf6', 'Finance calculators': '#12a150', 'Calculators': '#d6409f', 'Time tools': '#d98e00', 'Generators': '#0e9fb5', 'Text tools': '#e86a17', 'Study tools': '#4f46e5', 'Social media tools': '#db2777', 'Media tools': '#0891b2', 'Developer tools': '#2563eb' };
// What each category is for, shown on the home page.
const CATINFO = {
  'PDF tools': ['Merge, split, compress, edit and sign PDF files', 'Join reports into one file, shrink a scan so it fits an email, change text inside a PDF in its original font, add page numbers or a watermark, and turn pages into pictures.'],
  'Image tools': ['Resize, compress, convert and edit pictures', 'Make a photo smaller without it looking worse, crop it for a profile, change JPG to PNG or WebP, and even click on text in a picture to change it.'],
  'Finance calculators': ['Loans, mortgages, salary, tax and savings', 'See the real monthly payment and total interest before you sign, plan how fast a card can be paid off, and work out take-home pay or compound growth.'],
  'Calculators': ['Everyday maths, health and school', 'Percentages, BMI and calories, age, GPA, discounts, tips and unit conversions, with the working shown clearly.'],
  'Time tools': ['Timers, stopwatch, clocks and dates', 'A countdown timer with an alarm, a stopwatch with laps, time zone converter and day counters for deadlines and birthdays.'],
  'Generators': ['Passwords, QR codes, random numbers and names', 'Strong passwords, QR codes for links or Wi-Fi, fair random picks, UUIDs and placeholder text, made on your device.'],
  'Text tools': ['Write, count, clean and edit text', 'A full notepad with tabs, word and character counter, case changer, remove duplicate lines, compare two texts and more.'],
  'Study tools': ['CGPA, marks, equations, graphs, citations and more', 'Work out your CGPA and percentage, see what you need in the final exam, solve equations and draw graphs, make citations for assignments, and study with flashcards and a Pomodoro timer.'],
  'Social media tools': ['Posts, thumbnails, hashtags and links for your socials', 'Make Instagram grids and no-crop posts, resize pictures for every platform, design YouTube thumbnails, pick hashtags, count characters and make WhatsApp chat links.'],
  'Media tools': ['Record your screen and voice, turn video into MP3, text into speech', 'Make a screen recording with sound, record your voice and save it as MP3, pull the audio out of a video, and have any text read out loud.'],
  'Developer tools': ['JSON, Base64, hashes, regex and more', 'Format and check JSON, encode and decode Base64 and URLs, make hashes, test regular expressions and convert colours.']
};
const tile = t => `<span class="tile" style="--c:${COLOR[t.cat]}">${icon(t.slug)}</span>`;

function write(rel, content) {
  if (OG_DUMP) return; // [ogimages] input dump only: write nothing
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function ad(slot) {
  if (!cfg.adsenseClient || !slot) return '';
  return `<div class="ad"><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(cfg.adsenseClient)}" data-ad-slot="${esc(slot)}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle = window.adsbygoogle || []).push({});</script></div>`;
}

// rel = path prefix back to the site root ('' for root pages, '../' for tool pages)
// Languages offered in the header menu. The page is translated in place by Google Translate.
const LANGS = [['en', 'English'], ['ur', 'اردو'], ['hi', 'हिन्दी'], ['ar', 'العربية'], ['es', 'Español'], ['fr', 'Français'], ['pt', 'Português'], ['de', 'Deutsch'], ['id', 'Indonesia'], ['tr', 'Türkçe'], ['ru', 'Русский'], ['bn', 'বাংলা'], ['zh-CN', '中文'], ['ja', '日本語'], ['ko', '한국어'], ['it', 'Italiano'], ['fa', 'فارسی'], ['vi', 'Tiếng Việt'], ['th', 'ไทย'], ['sw', 'Kiswahili'], ['nl', 'Nederlands'], ['pl', 'Polski'], ['ms', 'Melayu'], ['pa', 'ਪੰਜਾਬੀ']];

// Header links to the main sections of the home page.
const HAS_BUILDER = fs.existsSync(path.join(ROOT, 'src/builder.html'));
const NAV = [['PDF tools', 'PDF'], ['Image tools', 'Image'], ['Finance calculators', 'Finance'], ['Calculators', 'Calculators'], ['Developer tools', 'Developer']];
const catId = c => c.toLowerCase().replace(/[^a-z]+/g, '-');

// ---------- donation addresses: checked on every build ----------
function checkAddress({ chain, address: a }) {
  const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const b58 = s => { let n = 0n; for (const ch of s) { const i = B58.indexOf(ch); if (i < 0) return null; n = n * 58n + BigInt(i); } let hex = n.toString(16); if (hex.length % 2) hex = '0' + hex; return Buffer.concat([Buffer.alloc(s.length - s.replace(/^1+/, '').length), Buffer.from(n ? hex : '', 'hex')]); };
  const sha = b => crypto.createHash('sha256').update(b).digest();
  if (chain === 'eth') return /^0x[0-9a-fA-F]{40}$/.test(a);
  if (chain === 'sol') { const b = b58(a); return !!b && b.length === 32; }
  if (chain === 'tron') { const b = b58(a); return !!b && b.length === 25 && b[0] === 0x41 && sha(sha(b.subarray(0, 21))).subarray(0, 4).equals(b.subarray(21)); }
  if (chain === 'btc') {
    const CH = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l', s = a.toLowerCase(), p = s.lastIndexOf('1');
    if (p < 1) return false;
    const hrp = s.slice(0, p), data = [...s.slice(p + 1)].map(ch => CH.indexOf(ch));
    if (hrp !== 'bc' || data.some(v => v < 0)) return false;
    const G = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
    let chk = 1;
    for (const v of [...hrp].map(x => x.charCodeAt(0) >> 5).concat([0], [...hrp].map(x => x.charCodeAt(0) & 31), data)) {
      const top = chk >>> 25; chk = ((chk & 0x1ffffff) << 5) ^ v;
      for (let i = 0; i < 5; i++) if ((top >> i) & 1) chk ^= G[i];
    }
    return chk === (data[0] === 0 ? 1 : 0x2bc830a3);
  }
  return false;
}
const crypto = require('crypto');
for (const d of cfg.donate || []) if (!checkAddress(d)) throw new Error(`Donation address for ${d.coin} on ${d.network} is not valid: ${d.address}`);

function layout({ rel, urlPath, title, desc, body, slug = '', here = '', color = '', head = '', noindex = false, bodyClass = '', og = '', ogAlt = '' }) {
  const canonical = SITE + '/' + urlPath;
  return I18N.annotate(`<!doctype html>
<html lang="en" data-rel="${rel}"${slug ? ` data-slug="${slug}"` : ''}${color ? ` style="--c:${color}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
${ogMeta({ title, desc, url: canonical, key: og, alt: ogAlt })}
${cfg.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(cfg.googleSiteVerification)}">` : ''}
<link rel="icon" href="${rel}favicon.ico" sizes="48x48">
<link rel="icon" href="${rel}assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${rel}assets/icon-48.png" type="image/png" sizes="48x48">
<link rel="icon" href="${rel}assets/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="${rel}assets/icon-180.png">
<link rel="manifest" href="${rel}manifest.webmanifest">
<meta name="theme-color" content="#2563eb">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${esc(cfg.siteName)}">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="stylesheet" href="${rel}assets/style.css?v=${assetV('assets/style.css')}">
<script src="${rel}assets/tools-index.js?v=${assetV('assets/tools-index.js')}"></script>
<script src="${rel}assets/site.js?v=${assetV('assets/site.js')}"></script>
${I18N.tag(rel)}${'' /* i18n */}
<script defer src="${rel}assets/festivals.js?v=${assetV('assets/festivals.js')}" data-css="${assetV('assets/festivals.css')}"></script>
<script defer src="${rel}assets/personal.js?v=${assetV('assets/personal.js')}" data-v="${['personal.css', 'personal-dash.js', 'personal-voice.js'].map(f => assetV('assets/' + f)).join(',')}"></script>${'' /* personal: badges, voice search, My space */}
${slug || urlPath === '' || urlPath === 'share/' ? FR.script(rel) : ''}${'' /* filerouter */}
${cfg.firebase ? `<script>window.FIREBASE_CONFIG=${JSON.stringify(cfg.firebase).replace(/</g, '\\u003c')};</script><script defer src="${rel}assets/cloud.js" data-ts="${assetV('assets/toolsync.js')}${assetV('assets/toolsync.css')}"></script>` : ''}${'' /* toolsync: data-ts = version of assets/toolsync.js and .css */}
${cfg.adsenseClient ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(cfg.adsenseClient)}" crossorigin="anonymous"></script>` : ''}
${cfg.googleAnalyticsId ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(cfg.googleAnalyticsId)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${esc(cfg.googleAnalyticsId)}');</script>` : ''}
${head}
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
<header class="site-header"><div class="wrap">
  <a class="logo" href="${rel || './'}"><img src="${rel}assets/favicon.svg" alt="" width="30" height="30"><span class="notranslate" translate="no">${esc(cfg.siteName)}</span></a>
  <nav class="mainnav" aria-label="Sections">${NAV.map(([cat, label]) => `<a href="${rel}#${catId(cat)}">${label}</a>`).join('')}<a class="navcharts" href="${rel}charts/"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v4M7 15v6M17 3v6M17 17v4"/><rect x="5" y="7" width="4" height="8" rx=".5"/><rect x="15" y="9" width="4" height="8" rx=".5"/></svg><span>Live Charts</span></a>${HAS_BUILDER ? `<a class="navcharts navstudio" href="${rel}builder/" title="Website Studio: make a website"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg><span>Studio</span></a>` : ''}<a href="${rel}guides/">Guides</a><a class="navapp" href="${rel}app/" title="Get the app: Windows, Android, iPhone">${icon('phone')}<span>App</span></a></nav>
  <span class="sp"></span>
  <button class="hbtn" id="palBtn" aria-label="Search tools">${icon('search')}<span>Search</span></button>
  <button class="hbtn" id="langBtn" aria-label="Choose language" aria-haspopup="true" aria-expanded="false">${icon('globe')}<span class="notranslate" translate="no">EN</span></button>
  <button class="hbtn" id="themeBtn" aria-label="Switch light or dark theme">${icon('theme')}</button>
  <div class="acct">
      <button class="hbtn auth" id="authBtn" aria-haspopup="true" aria-expanded="false"><span id="authName">Sign in</span><svg class="i caret-d" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
      <div class="acct-menu" id="acctMenu" hidden>
        <div id="acctOut"><button data-auth="in">${icon('arrow')}Sign in</button><button data-auth="up">${icon('star')}Create account <small>New here?</small></button></div>
        <button data-auth="app">${icon('phone')}Get the app</button>
        <button data-auth="set">${icon('gear')}Settings</button>
        <button data-badges>${svg('<circle cx="12" cy="9" r="6"/><path d="M8.5 13.9L7 22l5-3 5 3-1.5-8.1"/>')}My badges</button>${'' /* personal */}
        <button class="only-s" data-auth="lang">${icon('globe')}Language</button>
        <div id="acctIn" hidden><p id="acctWho"></p><a href="${rel || './'}#mine">${icon('star')}My saved tools</a><button data-auth="out">${icon('undo')}Sign out</button></div>
      </div>
    </div>
  <div class="lang-menu notranslate" id="langMenu" translate="no" hidden><p>${'' /* i18n */}Languages marked ✓ use our own translation. The others are translated by Google.</p>${LANGS.map(([code, name]) => `<button data-lang="${code}" lang="${code}"${I18N.ver[code] ? ' class="own"' : ''}>${name}</button>`).join('')}<label class="lm-gt" hidden><input type="checkbox" data-gt><span>Also translate the tool pages with Google Translate</span></label></div>
</div>
<a class="chartsbar" href="${rel}charts/"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v4M7 15v6M17 3v6M17 17v4"/><rect x="5" y="7" width="4" height="8" rx=".5"/><rect x="15" y="9" width="4" height="8" rx=".5"/></svg><b>Live Charts</b><span>crypto, gold and forex, live</span><em>Open</em></a></header>
<div id="gt"></div>
<dialog class="palette" id="palette" aria-label="Search tools">
  <div class="finder">${icon('search')}<input type="search" id="palInput" data-empty="all" placeholder="Search ${tools.length} tools…" aria-label="Search tools" autocomplete="off"></div>
  <div class="f-list" id="palResults"></div>
  <p class="pal-hint">↑ ↓ to move · Enter to open · Esc to close</p>
</dialog>
<dialog class="palette authbox" id="authBox" aria-labelledby="authT">
  <button class="x" id="authClose" aria-label="Close">×</button>
  <div class="tabs" role="tablist"><button role="tab" data-tab="in" aria-selected="true">Sign in</button><button role="tab" data-tab="up" aria-selected="false">Create account</button></div>
  <h2 id="authT">Welcome back</h2>
  <p class="authsub" id="authSub">Sign in to keep your pinned tools and saved work on every device.</p>
  <button class="gbtn" id="authGoogle" type="button"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg><span id="gLabel">Continue with Google</span></button>
  <div class="or"><span>or use your email</span></div>
  <form id="authForm" novalidate>
    <div id="nameRow" hidden><label for="aName">Your name</label><input type="text" id="aName" autocomplete="name"></div>
    <label for="aEmail">Email</label><input type="email" id="aEmail" autocomplete="email" required>
    <label for="aPass">Password</label><input type="password" id="aPass" autocomplete="current-password" minlength="6" required>
    <p class="authmsg" id="authMsg" role="alert"></p>
    <button class="btn" id="authGo" type="submit">Sign in</button>
    <button class="linkbtn" id="authForgot" type="button">Forgot your password?</button>
  </form>
  <p class="authfoot" id="authSwitch">New here? <button class="linkbtn" type="button" data-tab="up">Create a free account</button></p>
</dialog>
<dialog class="palette setbox" id="setBox" aria-labelledby="setT">
  <div class="sethead"><h2 id="setT">${icon('gear')}Settings</h2><input type="search" id="setFind" placeholder="Search settings" aria-label="Search settings" autocomplete="off"><button class="x" id="setClose" aria-label="Close">×</button></div>
  <div class="setwrap">
  <nav class="setnav" aria-label="Settings sections"><button type="button" data-go="app">${icon('phone')}<span>App</span></button><button type="button" data-go="general">${icon('gear')}<span>General</span></button><button type="button" data-go="appearance">${icon('theme')}<span>Appearance</span></button><button type="button" data-go="access">${icon('zap')}<span>Accessibility</span></button><button type="button" data-go="home">${icon('star')}<span>Home page</span></button><button type="button" data-go="tools">${icon('search')}<span>Tools</span></button><button type="button" data-go="region">${icon('globe')}<span>Language and region</span></button><button type="button" data-go="privacy">${icon('shield')}<span>Privacy</span></button><button type="button" data-go="shortcuts">${icon('arrow')}<span>Shortcuts</span></button><button type="button" data-go="account">${icon('check')}<span>Account and data</span></button><button type="button" data-go="about">${icon('check')}<span>About</span></button></nav>
  <div class="setbody" id="setBody"><section id="set-app" data-sec="app"><h3>App</h3><p class="setnote" id="appState"></p><div class="setbtns"><button type="button" class="btn" data-install>Install the app</button></div><p class="setnote">The app is this website on your home screen: it opens full screen, works without internet for most tools, and gets every update and setting automatically.</p></section><section id="set-general" data-sec="general"><h3>General</h3><label class="tog"><input type="checkbox" data-pref="lite"><i></i><span><b>Lite mode: faster pages, less data</b><small>For slow or costly mobile data and older phones. No animations, decorations, live tiles or extra fonts. Every tool still works.</small></span></label><div class="row"><span>Theme<small>Auto follows your phone or computer.</small></span><div class="seg" data-pref="theme" role="group"><button type="button" data-v="light">☀ Light</button><button type="button" data-v="dark">☾ Dark</button><button type="button" data-v="auto">Auto</button></div></div><div class="row"><span>Colour</span><div class="sw" data-pref="accent" role="group"><button type="button" data-v="blue" style="--s:#2563eb" aria-label="Blue" title="Blue"></button><button type="button" data-v="violet" style="--s:#7c3aed" aria-label="Violet" title="Violet"></button><button type="button" data-v="green" style="--s:#059669" aria-label="Green" title="Green"></button><button type="button" data-v="teal" style="--s:#0d9488" aria-label="Teal" title="Teal"></button><button type="button" data-v="orange" style="--s:#ea580c" aria-label="Orange" title="Orange"></button><button type="button" data-v="pink" style="--s:#db2777" aria-label="Pink" title="Pink"></button><button type="button" data-v="red" style="--s:#dc2626" aria-label="Red" title="Red"></button><button type="button" data-v="gray" style="--s:#475569" aria-label="Gray" title="Gray"></button></div></div><div class="row"><span>Text size</span><div class="seg" data-pref="size" role="group"><button type="button" data-v="s">A</button><button type="button" data-v="m">A</button><button type="button" data-v="l">A</button><button type="button" data-v="xl">A</button></div></div><label class="tog"><input type="checkbox" data-pref="motion"><i></i><span><b>Animations</b><small>Turn off if movement bothers you or your phone is slow.</small></span></label><label class="tog"><input type="checkbox" data-pref="confetti"><i></i><span><b>Celebrations</b><small>A little burst of colour when you copy, pin or download.</small></span></label><label class="tog"><input type="checkbox" data-pref="festive"><i></i><span><b>Festival and season looks</b><small>Festive colours and a short greeting on holidays around the world, and a quiet seasonal touch on other days.</small></span></label><label class="tog"><input type="checkbox" data-pref="toasts"><i></i><span><b>Pop-up messages</b><small>Short notes such as “Saved” or “Copied” at the bottom of the screen.</small></span></label><label class="tog"><input type="checkbox" data-pref="sounds"><i></i><span><b>Sounds</b><small>The alarm when the online timer finishes.</small></span></label></section><section id="set-appearance" data-sec="appearance"><h3>Appearance</h3><div class="row"><span>Font</span><select data-pref="font" aria-label="Font"><option value="system">Standard</option><option value="readable">Wide and clear</option><option value="rounded">Rounded</option><option value="serif">Classic (serif)</option><option value="mono">Typewriter</option></select></div><div class="row"><span>Line spacing</span><div class="seg" data-pref="lineh" role="group"><button type="button" data-v="normal">Normal</button><button type="button" data-v="relaxed">Relaxed</button></div></div><div class="row"><span>Spacing</span><div class="seg" data-pref="density" role="group"><button type="button" data-v="comfy">Comfortable</button><button type="button" data-v="compact">Compact</button></div></div><div class="row"><span>Page width</span><div class="seg" data-pref="width" role="group"><button type="button" data-v="standard">Standard</button><button type="button" data-v="wide">Wide</button><button type="button" data-v="full">Full</button></div></div><div class="row"><span>Corners</span><div class="seg" data-pref="corners" role="group"><button type="button" data-v="round">Rounded</button><button type="button" data-v="square">Square</button></div></div><div class="row"><span>Cards</span><div class="seg" data-pref="cards" role="group"><button type="button" data-v="border">Outline</button><button type="button" data-v="shadow">Shadow</button><button type="button" data-v="flat">Flat</button></div></div><div class="row"><span>Icons</span><div class="seg" data-pref="icons" role="group"><button type="button" data-v="color">Colourful</button><button type="button" data-v="mono">Plain</button></div></div><div class="row"><span>Background</span><div class="seg" data-pref="bgstyle" role="group"><button type="button" data-v="plain">Plain</button><button type="button" data-v="dots">Dots</button><button type="button" data-v="grid">Grid</button></div></div><label class="tog"><input type="checkbox" data-pref="sticky"><i></i><span><b>Keep the top bar visible</b><small>The bar with Search and Sign in stays at the top while you scroll.</small></span></label></section><section id="set-access" data-sec="access"><h3>Accessibility</h3><label class="tog"><input type="checkbox" data-pref="contrast"><i></i><span><b>High contrast</b><small>Darker text and stronger borders.</small></span></label><label class="tog"><input type="checkbox" data-pref="gray"><i></i><span><b>Grey scale</b><small>Show the whole site without colour.</small></span></label><label class="tog"><input type="checkbox" data-pref="underline"><i></i><span><b>Underline links</b><small>Make every link easy to spot.</small></span></label><label class="tog"><input type="checkbox" data-pref="bigtargets"><i></i><span><b>Bigger buttons</b><small>Larger buttons and boxes that are easier to tap.</small></span></label><label class="tog"><input type="checkbox" data-pref="focus"><i></i><span><b>Strong keyboard focus</b><small>A thick outline around whatever you reach with the Tab key.</small></span></label><label class="tog"><input type="checkbox" data-pref="letters"><i></i><span><b>Easier reading</b><small>A little more space between letters and words.</small></span></label></section><section id="set-home" data-sec="home"><h3>Home page</h3><label class="tog"><input type="checkbox" data-pref="tiles"><i></i><span><b>Live tiles</b><small>The moving QR, timer and other tiles beside the search box.</small></span></label><label class="tog"><input type="checkbox" data-pref="popular"><i></i><span><b>Popular tools</b><small>The row of popular tool buttons under the search box.</small></span></label><label class="tog"><input type="checkbox" data-pref="desc"><i></i><span><b>Tool descriptions</b><small>The short line under each tool name.</small></span></label><label class="tog"><input type="checkbox" data-pref="welcome"><i></i><span><b>“Welcome back” box</b><small>Your pinned and recently used tools at the top.</small></span></label><label class="tog"><input type="checkbox" data-pref="sections"><i></i><span><b>Extra sections</b><small>How it works, who uses it, questions and answers.</small></span></label><div class="row"><span>Show first</span><select data-pref="homecat" aria-label="Category to show first"><option value="">All tools</option>${cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select></div><div class="row"><span>Order</span><div class="seg" data-pref="order" role="group"><button type="button" data-v="cat">By category</button><button type="button" data-v="az">A to Z</button></div></div></section><section id="set-tools" data-sec="tools"><h3>Tools</h3><label class="tog"><input type="checkbox" data-pref="newtab"><i></i><span><b>Open tools in a new tab</b><small>Keep the list open while you use a tool.</small></span></label><label class="tog"><input type="checkbox" data-pref="toolbar"><i></i><span><b>Pin and Share buttons</b><small>The buttons under each tool title.</small></span></label><label class="tog"><input type="checkbox" data-pref="guides"><i></i><span><b>How-to and questions</b><small>The steps and questions under each tool.</small></span></label><label class="tog"><input type="checkbox" data-pref="related"><i></i><span><b>“More tools” list</b><small>The list of other tools beside each tool.</small></span></label><div class="row"><span>Units<small>Starting units for the BMI and calorie calculators.</small></span><div class="seg" data-pref="units" role="group"><button type="button" data-v="metric">Metric (kg, cm)</button><button type="button" data-v="imperial">Imperial (lb, ft)</button></div></div><div class="row"><span>Picture format<small>Starting format for picture and PDF-to-picture tools.</small></span><select data-pref="imgfmt" aria-label="Picture format"><option value="auto">Tool decides</option><option value="jpg">JPG</option><option value="png">PNG</option><option value="webp">WebP</option></select></div><div class="row"><span>Picture quality</span><select data-pref="quality" aria-label="Picture quality"><option value="auto">Tool decides</option><option value="60">Smaller file (60%)</option><option value="75">Balanced (75%)</option><option value="90">Best look (90%)</option></select></div><div class="row"><span>PDF to picture sharpness</span><select data-pref="pdfres" aria-label="PDF to picture sharpness"><option value="auto">Tool decides</option><option value="1">Standard</option><option value="2">High</option><option value="3">Very high</option></select></div></section><section id="set-region" data-sec="region"><h3>Language and region</h3><div class="row"><span>Site language<small>Menus and tool names in 15 languages; other languages and page contents by Google Translate.</small></span><select id="setLang" aria-label="Site language">${LANGS.map(([code, name]) => `<option value="${code}">${name}${I18N.ver[code] ? ' ✓' : ''}</option>`).join('')}</select></div><label class="tog" hidden><input type="checkbox" data-gt><i></i><span><b>Also translate the tool pages with Google Translate</b><small>Our translation covers menus, buttons and tool names. Google translates the rest of each page.</small></span></label>${'' /* i18n */}<div class="row"><span>Number format</span><select data-pref="numfmt" aria-label="Number format"><option value="en-US">1,234,567.89</option><option value="en-IN">12,34,567.89 (lakh)</option><option value="de-DE">1.234.567,89</option><option value="fr-FR">1 234 567,89</option><option value="de-CH">1'234'567.89</option></select></div><div class="row"><span>Decimal places<small>For results that do not have a fixed format.</small></span><div class="seg" data-pref="decimals" role="group"><button type="button" data-v="auto">Auto</button><button type="button" data-v="0">0</button><button type="button" data-v="2">2</button><button type="button" data-v="4">4</button></div></div></section><section id="set-privacy" data-sec="privacy"><h3>Privacy</h3><label class="tog"><input type="checkbox" data-pref="rememberInputs"><i></i><span><b>Remember what I enter</b><small>Numbers and short text in a tool are kept for your next visit.</small></span></label><label class="tog"><input type="checkbox" data-pref="rememberRecent"><i></i><span><b>Remember tools I open</b><small>Shown as “Recently used” on the home page.</small></span></label><label class="tog"><input type="checkbox" data-pref="badges"><i></i><span><b>Achievements and streaks</b><small>Fun badges for using the site. Counted only on this device and never sent anywhere.</small></span></label><p class="setnote" id="setCounts"></p><div class="setbtns"><button type="button" class="btn ghost" id="setClearRecent">Clear history</button><button type="button" class="btn ghost" id="setClearPins">Unpin all tools</button><button type="button" class="btn ghost" id="setClearInputs">Delete saved entries</button></div><p class="setnote">Files you open in the tools are never uploaded or saved, whatever these settings say.</p></section><section id="set-shortcuts" data-sec="shortcuts"><h3>Keyboard shortcuts</h3><label class="tog"><input type="checkbox" data-pref="shortcuts"><i></i><span><b>Keyboard shortcuts</b><small>Turn off if they get in the way of your screen reader or other add-ons.</small></span></label><ul class="keys"><li><kbd>Ctrl</kbd> <kbd>K</kbd> or <kbd>/</kbd><span>Search tools</span></li><li><kbd>↑</kbd> <kbd>↓</kbd><span>Move in search results</span></li><li><kbd>Enter</kbd><span>Open the highlighted tool</span></li><li><kbd>Esc</kbd><span>Close a window or menu</span></li><li><kbd>Tab</kbd><span>Move between buttons and boxes</span></li></ul></section><section id="set-account" data-sec="account"><h3>Account and data</h3><p class="setnote" id="setAcct"></p><div class="setbtns"><button type="button" class="btn" id="setSignIn">Sign in or create account</button><button type="button" class="btn ghost" id="setSignOut" hidden>Sign out</button></div><div class="row" id="setNameRow" hidden><span>Your name<small>Shown on the Sign in button.</small></span><span class="inl"><input type="text" id="setName" autocomplete="name" maxlength="40"><button type="button" class="btn ghost" id="setNameSave">Save</button></span></div><h4>Your data</h4><div class="setbtns"><button type="button" class="btn ghost" id="setExport">Download my data</button><button type="button" class="btn ghost" id="setImportBtn">Load data from a file</button><input type="file" id="setImport" accept="application/json,.json" hidden></div><h4>Start again</h4><div class="setbtns"><button type="button" class="btn ghost" id="setReset">Reset settings</button><button type="button" class="btn ghost danger" id="setWipe">Delete everything on this device</button><button type="button" class="btn ghost danger" id="setDelAcct" hidden>Delete my account</button></div></section><section id="set-about" data-sec="about"><h3>About</h3><p class="setnote">${esc(cfg.siteName)} · ${tools.length} free tools that run in your browser.</p><div class="setbtns"><a class="btn ghost" href="${rel}about/">About</a><a class="btn ghost" href="${rel}privacy/">Privacy policy</a><a class="btn ghost" href="${rel}terms/">Terms</a><a class="btn ghost" href="${rel}contact/">Contact us</a></div></section><p class="setnote" id="setNone" hidden>No setting matches your search.</p></div>
  </div>
</dialog>
<dialog class="palette appbox" id="appBox" aria-labelledby="appT">
  <button class="x" id="appClose" aria-label="Close">×</button>
  <img src="${rel}assets/icon-192.png" alt="" width="64" height="64" loading="lazy">
  <h2 id="appT">Get the ${esc(cfg.siteName)} app</h2>
  <p class="setnote">Free. No app store needed. Works on Android, iPhone, iPad and computers, and stays in step with the website.</p>
  <div id="appAndroid"><button class="btn" type="button" data-install>Install now</button></div>
  <ol class="appsteps" id="appIos" hidden>
    <li>Open this site in <b>Safari</b>.</li>
    <li>Tap the <b>Share</b> button <span class="ico-share" aria-hidden="true">⎙</span> at the bottom (or top) of the screen.</li>
    <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
    <li>Tap <b>Add</b>. The ${esc(cfg.siteName)} icon appears on your home screen.</li>
  </ol>
  <ol class="appsteps" id="appOther" hidden>
    <li>Open this site in <b>Chrome</b> or <b>Edge</b>.</li>
    <li>Open the browser menu <b>⋮</b>.</li>
    <li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li>
  </ol>
  <p class="setnote" id="appDone" hidden>You are already using the app. 🎉</p>
</dialog>
<div class="appbar" id="appBar" hidden><img src="${rel}assets/icon-192.png" alt="" width="40" height="40" loading="lazy"><span><b>${esc(cfg.siteName)} app</b><small>Free · works offline</small></span><a class="btn" href="${rel}app/">Get</a><button class="x" id="appBarX" aria-label="Not now">×</button></div>
<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
<main class="wrap">
${body}
</main>
<footer class="site-footer"><div class="wrap">
  <div class="foot-grid">
    ${footCols.map(col => `<div><h2>${esc(col.title)}</h2>${col.items.map(t => `<a href="${rel}${t.slug}/">${esc(t.name)}</a>`).join('')}</div>`).join('\n    ')}
    <div><h2>Site</h2><a href="${rel}charts/">Live Charts</a>${HAS_BUILDER ? `<a href="${rel}builder/">Website Studio</a>` : ''}<a href="${rel}guides/">Guides and tutorials</a><a href="${rel}app/">Get the app</a><a href="${rel}about/">About</a><a href="${rel}contact/">Contact</a><a href="${rel}privacy/">Privacy</a><a href="${rel}terms/">Terms</a></div>
  </div>
  <div class="foot-bottom">© ${YEAR} ${esc(cfg.siteName)}. ${tools.length} free tools that run in your browser.</div>
</div></footer>
</body>
</html>
`); // i18n: data-i18n keys on the English chrome
}

const cats = Object.keys(COLOR).filter(c => tools.some(t => t.cat === c));
for (const t of tools) if (!(t.cat in COLOR)) throw new Error('Unknown category: ' + t.cat);
tools.sort((a, b) => cats.indexOf(a.cat) - cats.indexOf(b.cat)); // stable: keeps the order within a category
const footCols = cats.map(c => ({ title: c, items: tools.filter(t => t.cat === c) }));
const BADGE = { 'photo-editor': 'New', 'collage-maker': 'New', 'video-compressor': 'New', 'heic-to-jpg': 'New', 'background-remover': 'New', 'currency-converter': 'New', 'online-notepad': 'New', 'image-text-editor': 'New', 'edit-pdf': 'New', 'sign-pdf': 'New', 'image-to-text': 'New', 'screen-recorder': 'New', 'video-to-mp3': 'New', 'cgpa-calculator': 'New', 'invoice-generator': 'New', 'spin-the-wheel': 'New', 'scientific-calculator': 'Popular', 'crop-image': 'Popular', 'typing-speed-test': 'Popular', 'fancy-text-generator': 'Popular', 'merge-pdf': 'Popular', 'compress-pdf': 'Popular', 'image-compressor': 'Popular', 'mortgage-calculator': 'Popular', 'qr-code-generator': 'Popular', 'password-generator': 'Popular' };
const card = (t, rel) => `<div class="tool-card" style="--c:${COLOR[t.cat]}">${tile(t)}${BADGE[t.slug] ? `<span class="badge b-${BADGE[t.slug].toLowerCase()}">${BADGE[t.slug]}</span>` : ''}<a class="t-link" href="${rel}${t.slug}/">${esc(t.name)}</a><small>${esc(t.card)}</small><button class="star" data-slug="${t.slug}" aria-label="Pin ${esc(t.name)}" aria-pressed="false">${icon('star')}</button></div>`;
const bySlug = s => { const t = tools.find(t => t.slug === s); if (!t) throw new Error('No tool ' + s); return t; };
// filerouter: "drop any file" router, share target, "use this in another tool" (src/filerouter-build.js)
const FR = require('./src/filerouter-build.js')({ ROOT, tools, write, cfg, assetV });
// i18n: the site's own interface in 15 languages (src/i18n-build.js, src/i18n/, assets/i18n.js)
const I18N = require('./src/i18n-build.js')({ ROOT, tools, write, assetV, ALL: LANGS });

// Search index used by the finder, the palette and the "My tools" lists.
write('assets/tools-index.js', 'window.TOOLS=' + JSON.stringify(tools.map(t => [t.slug, t.name, t.cat, COLOR[t.cat], t.card])) + ';\n' + (HAS_BUILDER ? 'window.STUDIO_ENTRY=' + JSON.stringify(['builder', 'Website Studio', 'Developer tools', '#7c3aed', 'Make a full website from a prompt, with all pages.', 'website builder|ai website generator|make a website|create website|website maker|web design|online store|shop website|landing page|website banao|website bnao|site builder|homepage']) + ';\n' : ''));
// Search aliases (other names, common typos, other languages), loaded only when someone uses the search box.
{
  // src/aliases/core.js = English names, typos, task phrases (+ __synonyms); src/aliases/<lang>.js = one file per language.
  // Each is published as assets/aliases/<name>.js and loaded by the search box only when needed.
  const dir = path.join(ROOT, 'src', 'aliases'), slugs = new Set(tools.map(t => t.slug));
  const pack = (AL) => { const out = {}; for (const s of Object.keys(AL || {})) { if (!slugs.has(s) || !Array.isArray(AL[s]) || !AL[s].length) continue; out[s] = AL[s].map(x => String(x).replace(/\|/g, ' ')).join('|'); } return out; };
  const langs = [];
  if (fs.existsSync(dir)) {
    for (const f of fs.readdirSync(dir).filter(f => /^[a-z]{2,3}(-[a-z]+)?\.js$|^core\.js$/.test(f))) {
      let AL = {}; try { AL = require(path.join(dir, f)); } catch (e) { console.warn('aliases: skipped ' + f + ': ' + e.message); continue; }
      const name = f.replace(/\.js$/, ''), syn = name === 'core' && AL.__synonyms ? AL.__synonyms : null;
      write('assets/aliases/' + name + '.js', 'window.TOOL_ALIASES=window.TOOL_ALIASES||{};(function(a,s){for(var k in a)window.TOOL_ALIASES[k]=(window.TOOL_ALIASES[k]?window.TOOL_ALIASES[k]+"|":"")+a[k];' + (syn ? 'window.TOOL_SYNONYMS=s;' : '') + (name === 'core' && AL.__stop ? 'window.TOOL_STOP=' + JSON.stringify((Array.isArray(AL.__stop) ? AL.__stop : Object.keys(AL.__stop)).reduce((o, w) => (o[String(w).toLowerCase()] = 1, o), {})) + ';' : '') + '})(' + JSON.stringify(pack(AL)) + ',' + JSON.stringify(syn || 0) + ');\n');
      if (name !== 'core') langs.push(name);
    }
  }
  write('assets/aliases/list.js', 'window.ALIAS_LANGS=' + JSON.stringify(langs.sort()) + ';\n');
}

// ---------- home ----------
const keepLine = cfg.firebase
  ? 'Your work is saved on this device automatically. <b>Want it on every device? Sign in with Google</b> using the button at the top.'
  : 'Your work is saved on this device automatically, so it is still here when you come back.';
const homeFaq = [
  [`Is ${cfg.siteName} really free?`, 'Yes. Every tool is free, with no daily limits, no watermarks and no “premium” button hiding the good part. The site may show ads to cover its costs.'],
  ['Do you upload my files?', 'No. The tools are small programs that run inside your own browser. Your PDFs, photos and text are processed on your device and are never sent to us.'],
  ['Will my work still be here when I come back?', 'Yes. Pinned tools, recently used tools and the values you typed into calculators are saved in your browser on this device, so a calculation you left is waiting for you. Files and long text are not saved. Clearing your browser data erases it.'],
  ['How do I keep my data on all my devices?', cfg.firebase ? 'Press Sign in at the top and choose your Google account. Your pinned tools and saved entries then follow you to any device where you sign in.' : 'Right now your data is saved on the device you are using. Sign-in with Google, which keeps it in step across all your devices, is being added.'],
  ['Can I use the site in my own language?', 'Yes. Open the language menu at the top and choose from 24 languages, including Spanish, Arabic, Hindi and Chinese. Translation is done by Google Translate, so some wording may be imperfect.'],
  ['Does it work on a phone?', 'Yes. Every tool is built for a phone screen first and works the same on a tablet or laptop.'],
  ['What happens to my files when I close the page?', 'They are gone from the page. Nothing was uploaded, so there is nothing on a server to delete.'],
  ['A tool I need is missing. Can you add it?', 'Probably. Use the contact page to tell us what you need and we will consider building it.']
];

// Live tiles beside the hero: each one acts out what its tool does.
const live = (slug, label, scene) => { const t = bySlug(slug); return `<a class="live" style="--c:${COLOR[t.cat]}" href="${slug}/" aria-label="${esc(t.name)}"><span class="scene" aria-hidden="true">${scene}</span><b>${label}</b></a>`; };
const bento = [
  `<a class="live live-chart" id="liveChart" href="charts/" aria-label="Live Charts: live crypto, gold and forex prices"><span class="lc-top"><span class="lc-dot" aria-hidden="true"></span><span class="lc-name">Live market</span><span class="lc-price notranslate" translate="no"></span></span><canvas aria-hidden="true"></canvas><span class="lc-bot"><b>Live Charts</b><span class="lc-chg notranslate" translate="no"></span><em>Open →</em></span></a>`,
  live('qr-code-generator', 'QR code', `<span class="qr" id="liveQr">${'<i></i>'.repeat(49)}</span>`),
  live('countdown-timer', 'Timer', '<span class="sc-timer"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle class="arc" id="liveArc" cx="18" cy="18" r="15"/></svg><span id="liveTimer">05:00</span></span>'),
  live('stopwatch', 'Stopwatch', '<span class="sc-big" id="liveSw">00:00.00</span>'),
  live('password-generator', 'Password', '<span class="sc-pw" id="livePw">x7$Kq!9mZp</span>'),
  live('merge-pdf', 'Merge PDF', '<span class="sc-merge"><i></i><i></i></span>'),
  live('image-compressor', 'Compress', '<span class="sc-shrink"><u><i></i></u><em><span>4.2 MB</span><span>0.9 MB</span></em></span>'),
  live('edit-pdf', 'Edit PDF', '<span class="sc-edit"><span class="doc"><i></i><span id="liveEdit">Total: $500</span><i></i><i></i></span></span>'),
  live('random-number-generator', 'Random', '<span class="sc-big" id="liveDice">7</span>'),
  live('mortgage-calculator', 'Mortgage', `<span class="sc-bars">${[.45, .7, .55, .9, 1].map((h, k) => `<i style="--k:${k};--s:${h}"></i>`).join('')}</span>`)
].join('');
const popular = ['merge-pdf', 'edit-pdf', 'compress-pdf', 'image-compressor', 'image-text-editor', 'mortgage-calculator'].map(bySlug);
const spot = (slug, title, text, points, art) => { const t = bySlug(slug); return `<article class="spot-slide" style="--c:${COLOR[t.cat]}"><div class="spot-copy"><span class="spot-badge">★ Featured tool</span><h2>${esc(title)}</h2><p>${esc(text)}</p><ul>${points.map(p => `<li>${icon('check')}${esc(p)}</li>`).join('')}</ul><a class="btn" href="${slug}/">Open ${esc(t.name)} →</a></div><div class="spot-art" aria-hidden="true">${art}</div></article>`; };
const who = (title, text, slugs) => `<div class="who"><h3>${title}</h3><p>${text}</p>${slugs.map(sl => `<a class="who-link" href="${sl}/">${esc(bySlug(sl).name)}</a>`).join('')}</div>`;

write('index.html', layout({
  rel: '', urlPath: '', og: 'home', ogAlt: `${cfg.siteName}: ${tools.length} free online tools that run in your browser`,
  title: `${cfg.siteName} - Free Online Tools: PDF, Image, Calculators`,
  desc: `${tools.length} free online tools: merge PDF, edit PDF text, compress PDF, image compressor, mortgage calculator and more. No sign-up needed. Files never leave your device.`,
  head: `<style>${fs.readFileSync(path.join(ROOT, 'assets/style.css'), 'utf8').split('/* home page: live candlestick tile */')[1] || ''}</style>` + jsonLd({ '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.siteName, alternateName: 'GetToolNest free online tools', url: SITE + '/', potentialAction: { '@type': 'SearchAction', target: SITE + '/?q={search_term_string}', 'query-input': 'required name=search_term_string' } }) + jsonLd({ '@context': 'https://schema.org', '@type': 'Organization', name: cfg.siteName, url: SITE + '/', logo: SITE + '/assets/icon-512.png', email: cfg.contactEmail || undefined }) ,
  body: `<section class="hero hero2"><div class="hero-copy">
  <p class="hello"><span class="wave" aria-hidden="true">👋</span> Welcome, dear friends!</p>
  <h1>Use any tool you need, <span class="hl">completely free</span></h1>
  <p class="sub">Scroll down and pick whatever you need. All ${tools.length} tools for PDFs, pictures, money, text and code are free for everyone: unlimited use, no sign-up and nothing to install.</p>
  <p class="find-tip"><span aria-hidden="true">🔎</span> We have a lot of tools, so the one you need might take a little while to find. The quickest way is to search for it: type its name, or simply describe what you want to do in your own words and your own language, like “make my photo smaller” or “join two PDF files”. Don’t worry about spelling mistakes, we will still find it for you.</p>
  <div class="finder">${icon('search')}<input type="search" id="toolSearch" placeholder="Search in any language, e.g. “merge pdf” or “unir pdf”" aria-label="Search tools" autocomplete="off"><div class="f-list" id="heroResults" hidden></div></div>
  <p class="fr-home"><button class="btn fr-open" type="button" data-fr-open><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10v6M9 13l3-3 3 3"/></svg>Open a file</button><span>or drop any file on this page, and we show you what you can do with it</span></p>${'' /* filerouter */}
  <p class="popular">Popular: ${popular.map(t => `<a href="${t.slug}/">${esc(t.name)}</a>`).join('')}</p>
  ${HAS_BUILDER ? `<a class="charts-news studio-news" href="builder/"><span class="cn-ic" aria-hidden="true">✨</span><span class="cn-txt"><b>New: Website Studio</b><span>Make a complete website from one sentence. Describe your shop, restaurant, portfolio or business and get every page, including about, contact, refund, privacy and terms, with real photos. Change anything by chatting, press New design for a fresh look, and download the HTML. Free, no sign-up, no code.</span></span><em>Open Website Studio →</em></a>` : ''}
  <a class="charts-news" href="charts/"><span class="cn-ic" aria-hidden="true">📈</span><span class="cn-txt"><b>New: free live trading charts</b><span>Follow crypto, gold and forex prices live on professional candlestick charts. Tools that other charting websites charge for are completely free here, including drawing tools, indicators, take profit and stop loss, paper trading, price alerts and bar replay. Draw on your charts and mark them up however you like. You can start right away, no sign-up needed. <b class="cn-keep">Please sign up, it is free.</b> With an account, your charts, drawings, indicators, alerts and settings are saved and appear on every phone or computer where you sign in. Without one, they stay only in this browser and can be lost. We add new features all the time.${cfg.contactEmail ? ' Missing something you need? Email us at ' + esc(cfg.contactEmail) + ' and we will add it.' : ''}</span></span><em>Open Live Charts →</em></a>
  <ul class="trust"><li>${icon('check')}100% free</li><li>${icon('check')}Unlimited use</li><li>${icon('check')}Files stay on your device</li><li>${icon('check')}Works on your phone</li></ul>
  ${cfg.contactEmail ? `<div class="ask"><span class="ask-ic" aria-hidden="true">💌</span><p>Want something new added to a tool, or need a brand-new tool on the website? Just email us and we will make it for you.</p><a class="btn" href="mailto:${esc(cfg.contactEmail)}?subject=${encodeURIComponent('Idea for ' + cfg.siteName)}">Email us</a></div>` : ''}
  <a class="scrollcue" href="#tools">Scroll down to see all tools <span aria-hidden="true">↓</span></a>
</div><div class="bento" aria-label="Popular tools">${bento}</div></section>
<script>if(!document.documentElement.hasAttribute('data-lite'))document.body.appendChild(Object.assign(document.createElement('script'),{src:'assets/live-chart-tile.js?v=${assetV('assets/live-chart-tile.js')}'}))</script>
<section class="spot" aria-roledescription="carousel" aria-label="Featured tools">
  <div class="spot-track" id="spotTrack">
    ${spot('edit-pdf', 'Change the text inside any PDF', 'Click on a word in your PDF and type. The new text uses the same font and size, so nobody can tell it was changed.', ['Keeps the original font', 'No watermark', 'Nothing uploaded'], '<span class="art-doc"><i></i><i></i><span class="art-swap"><b>Total: $500</b><b>Total: $750</b></span><i></i><i class="s"></i></span>')}
    ${spot('online-notepad', 'GetToolNest Notepad', 'A full code and text editor with tabs, colours for 34 languages, find and replace, bookmarks and line tools. Your tabs are still there tomorrow.', ['Unlimited lines', 'Tabs saved automatically', 'Works offline'], '<span class="art-ed"><span class="art-bar"><i></i><i></i><i></i></span><i style="--w:55%;--k:0" class="k"></i><i style="--w:75%;--k:1" class="s"></i><i style="--w:40%;--k:2" class="n"></i><i style="--w:65%;--k:3" class="k"></i><i style="--w:30%;--k:4" class="s"></i></span>')}
    ${spot('image-text-editor', 'Edit the words in a picture', 'Click on text in a photo or a poster, type something new, and download it. The tool finds the text for you.', ['Finds text by itself', 'Matches the colour', 'JPG and PNG'], '<span class="art-pic"><span class="art-sun"></span><span class="art-hill"></span><span class="art-swap art-tag"><b>SALE 50%</b><b>SALE 70%</b></span></span>')}
    ${spot('merge-pdf', 'Join many PDFs into one', 'Drop your files, drag them into order and get one tidy PDF in a few seconds, even with dozens of pages.', ['Any number of files', 'Drag to reorder', 'Fast on phones'], '<span class="art-merge"><i></i><i></i><i></i></span>')}
    ${spot('qr-code-generator', 'Make a QR code in one second', 'Links, Wi-Fi passwords, phone numbers or text. Pick colours and download a sharp picture for print.', ['Wi-Fi and links', 'Your own colours', 'Never expires'], `<span class="art-qr">${Array.from({ length: 49 }, (_, i) => `<i style="--k:${(i * 7) % 13}"${[0, 1, 2, 7, 9, 14, 15, 16, 4, 5, 6, 11, 13, 18, 19, 20, 28, 29, 30, 35, 37, 42, 43, 44, 24, 26, 32, 38, 40, 46, 47, 22, 33].includes(i) ? ' class="on"' : ''}></i>`).join('')}</span>`)}
  </div>
  <button class="spot-nav prev" type="button" aria-label="Previous">‹</button><button class="spot-nav next" type="button" aria-label="Next">›</button>
  <div class="spot-dots" id="spotDots" role="tablist"></div>
</section>
<script>
(function () {
  var tr = document.getElementById('spotTrack'), dots = document.getElementById('spotDots'), slides = tr.children, i = 0, timer, hold = false;
  for (var k = 0; k < slides.length; k++) (function (k) { var d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', 'Slide ' + (k + 1)); d.onclick = function () { go(k); }; dots.appendChild(d); })(k);
  function go(k) { i = (k + slides.length) % slides.length; tr.scrollTo({ left: slides[i].offsetLeft - tr.offsetLeft, behavior: document.documentElement.hasAttribute('data-calm') ? 'auto' : 'smooth' }); mark(); }
  function mark() { for (var k = 0; k < dots.children.length; k++) dots.children[k].classList.toggle('on', k === i); }
  tr.addEventListener('scroll', function () { var n = Math.round(tr.scrollLeft / tr.clientWidth); if (n !== i) { i = n; mark(); } }, { passive: true });
  document.querySelector('.spot .prev').onclick = function () { go(i - 1); };
  document.querySelector('.spot .next').onclick = function () { go(i + 1); };
  var spot = document.querySelector('.spot');
  spot.addEventListener('mouseenter', function () { hold = true; }); spot.addEventListener('mouseleave', function () { hold = false; });
  spot.addEventListener('focusin', function () { hold = true; }); spot.addEventListener('focusout', function () { hold = false; });
  timer = setInterval(function () { if (!hold && !document.hidden && !document.documentElement.hasAttribute('data-calm')) go(i + 1); }, 5500);
  mark();
})();
</script>
<section class="mine" id="mine" hidden>
  <h2>Welcome back</h2>
  <p id="mineNote">${cfg.firebase ? 'Saved on this device. Sign in to sync across devices.' : 'Saved on this device.'}</p>
  <div id="minePinsBox"><h3>Pinned</h3><div class="chiprow" id="minePins"></div></div>
  <div id="mineRecentBox"><h3>Recently used</h3><div class="chiprow" id="mineRecent"></div></div>
</section>
<section class="block explore">
  <h2 class="section-title">Browse by category</h2>
  <div class="explore-grid">${cats.map(c => { const list = tools.filter(t => t.cat === c); return `<div class="ex" style="--c:${COLOR[c]}"><a class="ex-head" href="#${catId(c)}">${tile(list[0])}<span><b>${esc(c)}</b><small>${list.length} tools</small></span><em class="ex-go" aria-hidden="true">→</em></a><p>${esc(CATINFO[c][0])}</p><div class="ex-links">${list.slice(0, 3).map(t => `<a href="${t.slug}/">${esc(t.name)}</a>`).join('')}</div></div>`; }).join('')}</div>
</section>
<h2 class="section-title all-title">All tools</h2>
<div class="pills" id="tools" role="group" aria-label="Filter by category"><button class="pill on" data-cat="" aria-pressed="true">All tools</button>${cats.map(c => `<button class="pill" data-cat="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('')}</div>
${ad(cfg.adSlotTop)}
${cats.map(c => { const list = tools.filter(t => t.cat === c); return `<section class="cat" id="${catId(c)}" data-cat="${esc(c)}"><h2 class="cat-title">${esc(c)}<span>${list.length}</span></h2><div class="grid">${list.map(t => card(t, '')).join('')}</div></section>`; }).join('\n')}
${ad(cfg.adSlotBottom)}
<section class="block">
  <h2 class="section-title">Why people like it</h2>
  <div class="features">
    <div class="feature" style="--c:#12a150"><span class="tile">${icon('shield')}</span><h3>Private</h3><p>Every tool runs inside your browser. Your files, text and numbers are not uploaded to us.</p></div>
    <div class="feature" style="--c:#d98e00"><span class="tile">${icon('zap')}</span><h3>Fast</h3><p>Nothing to install and no waiting for uploads. Results appear as you type.</p></div>
    <div class="feature" style="--c:#8b5cf6"><span class="tile">${icon('star')}</span><h3>Remembers you</h3><p>Pin the tools you use most. Leave a calculation and it is still there next time.</p></div>
    <div class="feature" style="--c:#0e9fb5"><span class="tile">${icon('globe')}</span><h3>Your language</h3><p>Switch the whole site into ${LANGS.length} languages from the menu at the top.</p></div>
  </div>
</section>
`
}));

// ---------- tool pages ----------
// Full tutorials live in src/guides/<slug>.json (what, uses, tutorial, features, example, tips, problems).
const guideOf = slug => { const f = path.join(ROOT, 'src/guides', slug + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
function guideHtml(t, g) {
  if (!g) return `<h2 id="tutorial">How to use ${esc(t.name)}</h2>\n<ol class="steps">${t.steps.map(st => `<li>${esc(st)}</li>`).join('')}</ol>`;
  const toc = [['about', `What is ${t.name}?`], ['uses', 'What it is for'], ['tutorial', 'Step-by-step tutorial'], ['features', 'Features'], g.example && ['example', 'Example'], ['tips', 'Tips'], ['problems', 'Problems and fixes'], ['faq', 'Questions']].filter(Boolean);
  return `<nav class="toc" aria-label="On this page"><b>On this page</b>${toc.map(([id, l]) => `<a href="#${id}">${esc(l)}</a>`).join('')}</nav>
<section class="guide" id="about"><h2>What is ${esc(t.name)}?</h2>${g.what.map(p => `<p>${esc(p)}</p>`).join('')}</section>
<section class="guide" id="uses"><h2>What you can use it for</h2><div class="uses">${g.uses.map(([h, p]) => `<div class="use"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div></section>
<section class="guide" id="tutorial"><h2>Step-by-step tutorial: how to use ${esc(t.name)}</h2><ol class="tut">${g.tutorial.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join('')}</ol></section>
<section class="guide" id="features"><h2>Features</h2><ul class="feats">${g.features.map(([h, p]) => `<li>${icon('check')}<span><b>${esc(h)}</b>${esc(p)}</span></li>`).join('')}</ul></section>
${g.example ? `<section class="guide" id="example"><div class="example"><h2>${esc(g.example.title)}</h2><p>${esc(g.example.text)}</p></div></section>` : ''}
<section class="guide" id="tips"><h2>Tips and tricks</h2><ul class="tips">${g.tips.map(p => `<li>${esc(p)}</li>`).join('')}</ul></section>
<section class="guide" id="problems"><h2>Problems and how to fix them</h2><div class="faq probs">${g.problems.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>`;
}
// ---------- tool page themes: every tool page gets its own design (assets/themes.css) ----------
// One choice per dimension from a hash of the slug, so a tool keeps its look between builds. The whole page varies:
// palette and page background, header bar, heading font, hero layout and fill, family box, buttons, tool card,
// guide/FAQ sections, motion. Colours are computed here with a WCAG contrast solver, so every text colour on every
// surface reaches AA in light and dark mode. Neighbours in a category are pushed apart, and no two tools may share
// the full combination.
const THEME = (() => {
  const HEROES = ['aurora', 'grid', 'waves', 'paper', 'neon', 'glass', 'blobs', 'stripes', 'dots', 'sunrise', 'blueprint', 'confetti', 'mesh', 'bubbles', 'origami', 'terminal', 'retro', 'brutal', 'rings', 'memphis'];
  // te entrance, tt title effect, ti icon motion, tk card frame, td section divider, tb button hover, tl hero layout,
  // tc corners, mo icon motif, pt palette/tone, pb page background, hd header bar, ft heading font, fw heading style,
  // hf hero fill, fm family box, bs button shape, fq guide/FAQ style, ac accent hue
  const DIMS = { te: 10, tt: 11, ti: 7, tk: 24, td: 20, tb: 12, tl: 7, tc: 6, mo: 5, pt: 10, pb: 12, hd: 8, ft: 10, fw: 5, hf: 4, fm: 8, bs: 6, fq: 8, ac: 3 };
  const STRONG = ['hero', 'pt', 'pb', 'hd', 'ft', 'tl', 'fm', 'bs', 'fq', 'tk'];
  const FONTS = [ // [family, Google Fonts axis spec, fallback, size scale]
    ['Fraunces', 'Fraunces:wght@500..800', 'Georgia, serif', 1],
    ['Nunito', 'Nunito:wght@500..900', 'system-ui, sans-serif', 1.02],
    ['Space Grotesk', 'Space+Grotesk:wght@500..700', 'system-ui, sans-serif', 1],
    ['Oswald', 'Oswald:wght@500..700', '"Arial Narrow", sans-serif', 1.1],
    ['JetBrains Mono', 'JetBrains+Mono:wght@500..800', 'ui-monospace, monospace', .88],
    ['Unbounded', 'Unbounded:wght@500..800', 'system-ui, sans-serif', .82],
    ['Playfair Display', 'Playfair+Display:wght@500..800', 'Georgia, serif', 1.05],
    ['Roboto Slab', 'Roboto+Slab:wght@500..800', 'Rockwell, Georgia, serif', .97],
    ['Outfit', 'Outfit:wght@500..800', 'system-ui, sans-serif', 1.02],
    ['Bricolage Grotesque', 'Bricolage+Grotesque:wght@500..800', 'system-ui, sans-serif', 1]
  ];
  const DARKHERO = new Set(['neon', 'blueprint', 'terminal', 'retro']);
  const BOXHERO = new Set([...DARKHERO, 'paper', 'brutal', 'waves', 'sunrise', 'mesh', 'bubbles']);
  const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rand = s => { let a = fnv(s); return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ---- colour maths (sRGB, the same space CSS color-mix(in srgb) uses) ----
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const hex = a => '#' + a.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
  const hsl = (h, s, l) => {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return hex([r + m, g + m, b + m]);
  };
  const hueSat = hx => {
    const [r, g, b] = rgb(hx), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
    let h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [(h + 360) % 360, d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0];
  };
  const lum = hx => { const [r, g, b] = rgb(hx).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const cr = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + .05) / (Math.min(A, B) + .05); };
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v * (1 - t) + B[i] * t)); }; // t = share of b
  // walk the lightness from `from` towards `to` and return the first colour that passes
  const solve = (h, s, from, to, ok) => { const st = from < to ? 1 : -1; for (let l = from; st > 0 ? l <= to : l >= to; l += st) { const c = hsl(h, s, l); if (ok(c)) return c; } return hsl(h, s, to); };
  const all = (c, list, min) => list.every(x => cr(c, x) >= min);

  // ---- palettes: [light, dark]; a "dark" entry in both slots makes a page that is dark in either mode ----
  const TONES = [
    H => [{ bg: hsl(H, 18, 97), surface: '#ffffff' }, { bg: hsl(H, 14, 8), surface: hsl(H, 12, 12) }], // clean
    H => [{ bg: hsl(H, 55, 94), surface: hsl(H, 60, 99) }, { bg: hsl(H, 35, 10), surface: hsl(H, 28, 15) }], // tint
    H => [{ bg: hsl(H, 62, 87), surface: hsl(H, 70, 97) }, { bg: hsl(H, 45, 13), surface: hsl(H, 36, 19) }], // pastel
    () => [{ bg: hsl(40, 42, 91), surface: hsl(44, 60, 97), ink: '#2b2116' }, { bg: hsl(30, 14, 9), surface: hsl(32, 14, 13), ink: '#f1e8da' }], // paper
    () => [{ bg: hsl(214, 18, 89), surface: hsl(210, 25, 98), ink: hsl(215, 35, 12) }, { bg: hsl(216, 28, 8), surface: hsl(216, 24, 13) }], // slate
    H => [{ dark: 1, bg: hsl(H, 42, 8), surface: hsl(H, 34, 13) }, { bg: hsl(H, 42, 8), surface: hsl(H, 34, 13) }], // night
    () => [{ dark: 1, bg: '#0a0a0b', surface: '#161618', ink: '#f5f5f4' }, { bg: '#0a0a0b', surface: '#161618', ink: '#f5f5f4' }], // ink
    H => [{ bg: hsl(H + 150, 50, 93), surface: '#ffffff' }, { bg: hsl(H + 150, 30, 9), surface: hsl(H + 150, 22, 14) }], // duo
    H => [{ dark: 1, bg: hsl(H, 48, 15), surface: hsl(H, 40, 21) }, { bg: hsl(H, 48, 15), surface: hsl(H, 40, 21) }], // deep
    H => [{ bg: '#ffffff', surface: hsl(H, 35, 97) }, { bg: '#060607', surface: hsl(H, 18, 11) }] // white
  ];
  const palette = (t, H, Ha, dark) => {
    const p = { bg: t.bg, surface: t.surface };
    p.ink = t.ink || (dark ? hsl(H, 18, 94) : hsl(H, 28, 11));
    p.field = dark ? mix(t.bg, '#000000', .25) : (lum(t.surface) > .9 ? '#ffffff' : t.surface);
    const soft = a => { for (const k of [.15, .12, .09, .06]) { const s = mix(p.surface, a, k); if (cr(a, s) >= 4.5) return s; } return p.surface; };
    if (dark) {
      p.onAccent = hsl(Ha, 45, 8);
      p.accent = solve(Ha, 85, 58, 94, c => all(c, [p.bg, p.surface, p.field, p.onAccent], 4.6));
      p.onC = hsl(H, 45, 8);
      p.c = solve(H, 80, 52, 94, c => all(c, [p.bg, p.surface], 3.3) && cr(c, p.onC) >= 4.6);
      p.ok = solve(155, 60, 50, 92, c => all(c, [p.bg, p.surface], 4.6));
      p.bad = solve(4, 90, 62, 94, c => all(c, [p.bg, p.surface], 4.6));
      p.line = mix(p.bg, p.ink, .17);
    } else {
      p.onAccent = '#ffffff';
      p.accent = solve(Ha, 75, 48, 8, c => all(c, [p.bg, p.surface, p.field, '#ffffff'], 4.6));
      p.c = solve(H, 72, 46, 8, c => all(c, ['#ffffff'], 4.6) && all(c, [p.bg, p.surface], 3.3));
      p.onC = '#ffffff';
      p.ok = solve(152, 75, 34, 6, c => all(c, [p.bg, p.surface], 4.6));
      p.bad = solve(0, 72, 44, 8, c => all(c, [p.bg, p.surface], 4.6));
      p.line = mix(p.bg, p.ink, .13);
    }
    p.dark = dark;
    p.soft = soft(p.accent);
    p.muted = p.ink;
    for (let k = .5; k <= 1; k += .04) { const m = mix(p.surface, p.ink, k); if (all(m, [p.bg, p.surface, p.soft, p.field], p.dark ? 6.4 : 5.6)) { p.muted = m; break; } }
    p.dark = dark;
    return p;
  };
  const vars = p => `--bg:${p.bg};--surface:${p.surface};--field:${p.field};--ink:${p.ink};--muted:${p.muted};--line:${p.line};--accent:${p.accent};--accent-soft:${p.soft};--on-accent:${p.onAccent};--c:${p.c};--on-c:${p.onC};--ok:${p.ok};--bad:${p.bad};--shadow:${p.dark ? '0 1px 2px rgba(0,0,0,.5),0 10px 24px -14px rgba(0,0,0,.7)' : `0 1px 2px rgba(16,24,40,.05),0 8px 22px -12px ${mix(p.c, '#101828', .5)}55`};color-scheme:${p.dark ? 'dark' : 'light'}`;

  const out = {}, seen = new Map(), lastInCat = {};
  let minDiff = 99, minStrong = 99;
  const valid = (pick) => {
    const hero = HEROES[pick.hero];
    if (pick.tl === 5 && (BOXHERO.has(hero) || pick.hf)) return false; // open hero: no box to fill
    if (pick.hf && BOXHERO.has(hero)) return false; // these heroes paint their own box
    if (pick.ft === 5 && pick.fw === 1) return false; // wide font in capitals is too long
    if (pick.pb === 7 && (pick.hd === 1 || pick.tl === 5)) return false; // coloured band needs a solid header and a boxed hero
    return true;
  };
  for (const t of tools) {
    const prev = lastInCat[t.cat] || [];
    let hero = fnv(t.slug) % HEROES.length;
    for (let k = 0; k < HEROES.length && prev.slice(-3).some(p => p.hero === hero); k++) hero = (hero + 7) % HEROES.length;
    let pick, key, ok = false;
    for (let salt = 0; salt < 4000 && !ok; salt++) {
      const r = rand(t.slug + '|' + salt);
      pick = { hero };
      for (const d in DIMS) pick[d] = Math.floor(r() * DIMS[d]);
      key = Object.values(pick).join('.');
      if (seen.has(key) || !valid(pick)) continue;
      const p = prev[prev.length - 1];
      if (!p) { ok = true; break; }
      const diff = Object.keys(pick).filter(d => pick[d] !== p[d]).length;
      const strong = STRONG.filter(d => pick[d] !== p[d]).length;
      const far = prev.slice(-3).every(q => q.pt !== pick.pt && q.ft !== pick.ft) && prev.slice(-2).every(q => q.tl !== pick.tl && q.hd !== pick.hd && q.fm !== pick.fm);
      if (diff >= Object.keys(pick).length - 3 && strong === STRONG.length && far) { ok = true; minDiff = Math.min(minDiff, diff); minStrong = Math.min(minStrong, strong); }
    }
    if (!ok) throw new Error(`No distinct theme found for ${t.slug}`);
    if (seen.has(key)) throw new Error(`Theme combination of ${t.slug} is the same as ${seen.get(key)}`);
    seen.set(key, t.slug);
    (lastInCat[t.cat] = prev).push(pick);
    const r = rand(t.slug + '#look');
    const between = (a, b, dp = 0) => +(a + r() * (b - a)).toFixed(dp);
    // hue: the category colour turned by up to ±26°, so tools in one category still feel related
    const [H0, S0] = hueSat(COLOR[t.cat]);
    const H = Math.round(H0 + between(-26, 26)), Ha = H + [0, 38, -38][pick.ac];
    const sat = Math.max(55, Math.min(90, S0));
    const color = hsl(H, sat, 44);
    const tone = TONES[pick.pt](H);
    const L = palette(tone[0], H, Ha, !!tone[0].dark), D = palette(tone[1], H, Ha, true);
    // card palette: the tool card always follows the real light/dark mode, so tool screens look as designed
    const CL = L.dark ? palette({ bg: hsl(H, 30, 95), surface: '#ffffff' }, H, Ha, false) : L;
    // strong colours that carry white text: header bar, solid hero, family box
    const deep = (h, s) => solve(h, s, 42, 8, c => cr(c, '#ffffff') >= 6.2 && cr(mix(c, '#ffffff', .16), '#ffffff') >= 4.6);
    const deep1 = deep(H, Math.min(78, sat + 6)), deep2 = deep(Ha + 34, 70), deep3 = deep(H - 40, 62);
    const font = FONTS[pick.ft];
    const sel = 'html:not([data-contrast]) body.tv', selD = 'html[data-theme="dark"]:not([data-contrast]) body.tv';
    const css = `body.tv{--hf:"${font[0]}",${font[2]};--hs:${font[3]};--deep:${deep1};--deep2:${deep2};--deep3:${deep3};--onDeep:#fff}` +
      `${sel}{${vars(L)}}` + (CL !== L ? `${sel} .card{${vars(CL)}}` : '') + `${selD}{${vars(D)}}${selD} .card{${vars(D)}}`;
    const fontHref = `https://fonts.googleapis.com/css2?family=${font[1]}&display=swap`;
    out[t.slug] = { pick, color, css, fontHref, dark: [L.dark, D.dark], pal: { L, D, CL }, cls: `tv tv-${HEROES[pick.hero]} ` + Object.keys(DIMS).map(d => d + '-' + pick[d]).join(' ') + (L.dark ? ' tv-dk' : '') };
  }
  console.log(`Tool themes: ${tools.length} tools, ${seen.size} different combinations of ${Object.keys(DIMS).length + 1} dimensions; neighbours in a category differ in at least ${minDiff} dimensions and in all ${minStrong} strong ones (palette, page, header, font, hero, family box, buttons, sections, card)`);
  // the tool's own icon as hero motif, with positions, sizes and turns seeded by the slug
  const motif = (t, mo) => {
    const r = rand(t.slug + '#motif'), b = (a, c, dp = 0) => +(a + r() * (c - a)).toFixed(dp);
    const inner = ICON[t.slug] || t.icon || ICON.star;
    const ic = (st, draw) => `<svg class="i" viewBox="0 0 24 24" style="${st}">${draw ? inner.replace(/<(path|circle|rect|line|polyline|polygon|ellipse)\b/g, '<$1 pathLength="100"') : inner}</svg>`;
    if (mo === 0) return ic(`--x:${b(68, 80)}%;--y:${b(-18, 22)}%;--s:${b(150, 200)}px;--r:${b(-24, 24)}deg;--o:${b(.12, .17, 2)}`, true);
    if (mo === 1) return Array.from({ length: 6 }, (_, i) => ic(`--x:${b(71 + (i % 3) * 8, 76 + (i % 3) * 8)}%;--y:${b(i < 3 ? 4 : 48, i < 3 ? 30 : 74)}%;--s:${b(18, 42)}px;--r:${b(-40, 40)}deg;--o:${b(.17, .3, 2)};--d:${(.3 + i * .12).toFixed(2)}s;--t:${b(3, 6, 1)}s`)).join('');
    if (mo === 2) {
      const n = b(3, 4), R = b(58, 74), off = b(0, 90), s = b(18, 26);
      return `<span class="tv-orb" style="--x:${b(78, 88)}%;--y:${b(42, 58)}%">${ic(`--s:${b(54, 70)}px;--r:${b(-20, 20)}deg;--o:.22`)}<b style="--t:${b(22, 36)}s">${Array.from({ length: n }, (_, i) => ic(`--s:${s}px;--a:${Math.round(off + i * 360 / n)}deg;--R:${R}px;--o:.26;--r:0deg`)).join('')}</b></span>`;
    }
    if (mo === 3) {
      const svgTxt = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 40 40" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
      return `<span class="tv-tile" style="--u:url('data:image/svg+xml,${encodeURIComponent(svgTxt)}');--g:${b(36, 54)}px;--r:${b(-22, 22)}deg;--o:${b(.11, .15, 2)}"></span>`;
    }
    const cx = b(92, 98), R = b(120, 150), a0 = b(190, 205), a1 = b(265, 280);
    return Array.from({ length: 6 }, (_, i) => { const a = (a1 - (a1 - a0) * i / 5) * Math.PI / 180; return ic(`--x:calc(${cx}% + ${Math.round(R * Math.cos(a))}px);--y:calc(100% + ${Math.round(R * Math.sin(a) - 10)}px);--s:${36 - i * 4}px;--r:${b(-30, 30)}deg;--o:${b(.2, .3, 2)};--d:${(.3 + i * .1).toFixed(2)}s;--t:${b(3, 6, 1)}s`); }).join('');
  };
  for (const t of tools) { const o = out[t.slug]; o.art = `<div class="tv-art" aria-hidden="true"><i></i><i></i><i></i><i></i><span class="tv-m mo-${o.pick.mo}">${motif(t, o.pick.mo)}</span></div>`; }
  return out;
})();
// [ogimages] `GTN_OG_DUMP=<file> node build.js` (run by tools/og/make-og.js) writes each tool's picture inputs and stops
if (OG_DUMP) {
  fs.writeFileSync(OG_DUMP, JSON.stringify({
    siteName: cfg.siteName, siteUrl: SITE, count: tools.length, logo: fs.readFileSync(path.join(ROOT, 'assets/favicon.svg'), 'utf8'), icons: ICON, colors: COLOR,
    tools: tools.map(t => {
      const th = THEME[t.slug], L = th.pal.L, dp = th.css.match(/--deep:(#\w+);--deep2:(#\w+);--deep3:(#\w+)/);
      return { slug: t.slug, name: t.name, card: t.card, cat: t.cat, catColor: COLOR[t.cat], icon: ICON[t.slug] || t.icon || ICON.star,
        font: th.css.match(/--hf:([^;]+);/)[1], fontHref: th.fontHref, color: th.color, deep: dp.slice(1), bg: L.bg, surface: L.surface, accent: L.accent, c: L.c, ink: L.ink, dark: !!L.dark };
    })
  }));
  process.exit(0);
}
for (const t of tools) {
  const g = guideOf(t.slug);
  const th = THEME[t.slug];
  const body = fs.readFileSync(path.join(ROOT, 'src/tools', t.slug + '.html'), 'utf8').split('{{BUILDERAPI}}').join(JSON.stringify(cfg.builderApi || '')).split('{{CONTACT}}').join(cfg.contactEmail || '');
  const same = tools.filter(o => o !== t && o.cat === t.cat);
  const related = same.concat(tools.filter(o => o !== t && o.cat !== t.cat)).slice(0, Math.max(6, Math.min(same.length, 9)));
  write(`${t.slug}/index.html`, layout({
    rel: '../', urlPath: t.slug + '/', slug: t.slug, here: t.name, color: th.color, bodyClass: th.cls, og: t.slug, ogAlt: `${t.name}: ${t.card}`,
    title: `${t.title} | ${cfg.siteName}`, desc: t.desc,
    head: `<link rel="stylesheet" href="../assets/themes.css?v=${assetV('assets/themes.css')}">\n<meta name="gtn-font" content="${esc(th.fontHref)}"><script>window.gtnFonts&&gtnFonts()</script><noscript><link rel="stylesheet" href="${esc(th.fontHref)}"></noscript>\n<style>${th.css}</style>\n` + jsonLd({
      '@context': 'https://schema.org', '@type': 'WebApplication', name: t.name, url: `${SITE}/${t.slug}/`,
      description: t.desc, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
    }) + jsonLd({
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: t.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
    }) + (g ? jsonLd({
      '@context': 'https://schema.org', '@type': 'HowTo', name: `How to use ${t.name}`, description: g.what[0],
      step: g.tutorial.map(([h, p], i) => ({ '@type': 'HowToStep', position: i + 1, name: h, text: p, url: `${SITE}/${t.slug}/#tutorial` }))
    }) : '') + jsonLd({
      '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name: t.name, item: `${SITE}/${t.slug}/` }
      ]
    }),
    body: `<div class="tool-head">
  ${th.art}
  <p class="crumbs"><a href="../">Home</a> › <span>${esc(t.cat)}</span></p>
  <div class="title-row">${tile(t)}<h1 class="page-title">${esc(t.name)}</h1></div>
  <p class="lead">${esc(t.intro)}</p>
  ${cfg.contactEmail ? `<div class="family"><span class="fam-ic" aria-hidden="true">❤️</span><div class="fam-txt"><span>Unlimited use. Want something new added to ${esc(t.name)}, or need a new tool? Email us and we will make it for you.</span></div><a class="fam-btn" href="mailto:${esc(cfg.contactEmail)}?subject=${encodeURIComponent('Idea for ' + t.name)}">✉ Email us</a></div>` : ''}
  <div class="head-actions"><button id="pinBtn" aria-pressed="false">${icon('star')}<span>Pin this tool</span></button><button id="shareBtn">${icon('share')}<span>Share</span></button><button id="clearBtn" hidden>${icon('undo')}<span>Clear my saved entries</span></button></div>
</div>
<div class="cols${t.wide ? ' wide' : ''}" style="--c:${th.color}">
<div class="content">
<section class="card">
<!--i18n:off-->${body}<!--i18n:on-->
</section>
<p class="safe">${icon('shield')}Runs on your device. Nothing is uploaded.</p>
${ad(cfg.adSlotTop)}
${guideHtml(t, g)}
${ad(cfg.adSlotBottom)}
<h2 id="faq">Questions and answers</h2>
<div class="faq">${t.faq.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
</div>
<aside class="side">
  <div class="side-box" id="sidePins" hidden><h2>Your pinned tools</h2><div class="chiprow" id="sidePinsList"></div></div>
  <div class="side-box"><h2>More tools</h2>${related.map(o => `<a class="side-link" href="../${o.slug}/" style="--c:${COLOR[o.cat]}">${tile(o)}${esc(o.name)}</a>`).join('')}</div>
</aside>
</div>`
  }));
}

// ---------- info pages ----------
const contact = cfg.contactEmail
  ? `<p>Email us at <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>. We usually reply within a few days.</p>`
  : `<p>Found a bug or want a new tool? Please <a href="https://github.com/robertlana007-max/site-builder/issues" rel="noopener">open an issue on GitHub</a> and describe what you need.</p>`;
const contactPage = contact + `
<h2>What you can write to us about</h2>
<ul>
<li><b>A tool gives a wrong result or does not work.</b> Tell us the tool's name, what you entered, what you expected and what you got. Mention your browser and device (for example "Chrome on Android"). A screenshot helps.</li>
<li><b>An idea for a new tool, or a feature for an existing one.</b> Describe the job you are trying to do. Many of our tools were added because a visitor asked.</li>
<li><b>Your account.</b> Questions about signing in, the data saved to your account, or deleting your account.</li>
<li><b>Privacy or legal questions.</b> See our <a href="../privacy/">Privacy Policy</a> and <a href="../terms/">Terms of Use</a> first; if your question is not answered there, email us.</li>
<li><b>Partnerships and advertising enquiries.</b></li>
</ul>
<h2>Before you write</h2>
<p>Every tool page has a short guide and answers to common questions below the tool. Many problems are solved by reloading the page or updating the browser. Please do not send us files you consider private: our tools never need them, because all the work is done on your own device.</p>
<p>We read every message and usually reply within a few days. We write in English, and you are welcome to write to us in your own language.</p>`;
const adsPolicy = cfg.adsenseClient
  ? `<h2>Advertising</h2>
<p>We show ads from Google AdSense to keep the tools free. Google and its partners use cookies to serve ads based on your visits to this and other websites. You can opt out of personalised advertising in <a href="https://adssettings.google.com" rel="noopener">Google Ads Settings</a>, and you can read how Google uses data at <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">policies.google.com/technologies/partner-sites</a>. Third-party vendors, including Google, use cookies to serve ads based on your prior visits. Visitors in the European Economic Area, the UK and Switzerland are asked for consent before personalised ads are shown, and can change their choice at any time.</p>`
  : `<h2>Advertising</h2>
<p>This site does not currently show ads. If that changes, this page will be updated first to explain which advertising partners are used and what data they collect.</p>`;
const analytics = cfg.googleAnalyticsId
  ? `<p>We use Google Analytics to count visits and see which tools are popular. It sets cookies and collects information such as your approximate location, device type and the pages you view.</p>`
  : `<p>We do not use analytics cookies.</p>`;

const CARD = Object.assign({ presets: [5, 10, 25, 50], min: 2, max: 1000 }, cfg.card || {});
const SOON = 'Card payments are being set up and will open very soon. Until then you can use the Crypto tab. Thank you for your patience! ❤';
const pages = [
  { slug: 'about', title: 'About', desc: `What ${cfg.siteName} is and why the tools are free and private.`, html: `
<p>${esc(cfg.siteName)} is a small collection of free online tools for everyday jobs: merging PDFs, shrinking a photo, making a QR code or working out a loan payment.</p>
<h2>How it works</h2>
<p>Every tool is plain JavaScript that runs in your browser. When you compress an image or format JSON, the work is done by your own device. We have no server that receives your files.</p>
<h2>What you will find here</h2>
<p>There are ${tools.length} tools, grouped so the right one is easy to find:</p>
<ul>
<li><b>PDF tools:</b> merge, split, compress, convert, sign, edit text, add page numbers, OCR and more.</li>
<li><b>Image tools:</b> compress, resize, crop, convert formats, remove backgrounds, add text, blur and more.</li>
<li><b>Finance and everyday calculators:</b> loans, mortgages, savings, salary, percentages, units, dates and ages.</li>
<li><b>Text and writing:</b> word counter, case converter, resume and cover letter makers, and more.</li>
<li><b>Developer tools:</b> JSON, Base64, regular expressions, colour pickers, hashes and more.</li>
<li><b>Study, work and home:</b> timers, planners, trackers, whiteboards, charts and diagrams.</li>
</ul>
<p>Every tool page also has a written guide: what the tool does, step-by-step instructions, worked examples and answers to common questions.</p>
<h2>Our principles</h2>
<ul>
<li><b>Private by design.</b> Files and text are processed on your device and are not uploaded.</li>
<li><b>No sign-up needed.</b> Every tool works without an account. An optional free account only syncs your settings and saved data between devices.</li>
<li><b>Works everywhere.</b> On phones, tablets and computers, in many languages, and many tools also work offline.</li>
<li><b>Honest results.</b> We test the tools and fix mistakes quickly when visitors report them.</li>
</ul>
<h2>How the site is paid for</h2>
<p>The tools cost little to run because your browser does the work. The remaining costs are covered by advertising${cfg.adsenseClient ? '' : ' (once enabled)'} and by visitors who choose to <a href="../donate/">support us</a>.</p>
<h2>Feedback</h2>
${contact}` },
  { slug: 'contact', title: 'Contact', desc: `Get in touch with ${cfg.siteName} about a bug, a suggestion or a new tool.`, html: contactPage },
  { slug: 'privacy', title: 'Privacy Policy', desc: `How ${cfg.siteName} handles your data. Short version: your files and text stay on your device.`, html: `
<p>Last updated: ${TODAY}</p>
<h2>Data you enter into tools</h2>
<p>PDFs, images, text, numbers and passwords you enter are processed in your browser. They are not uploaded to or stored by ${esc(cfg.siteName)}${cfg.firebase ? ', except the tool data you choose to keep in your account while signed in (see “Tool data in your account” below)' : ''}.</p>
<h2>Local storage</h2>
<p>To make the site more useful when you come back, your browser's local storage keeps: your theme and language, the tools you pin, the tools you opened recently, and what you entered into the short fields of a tool (numbers, dates, sliders, tick boxes, menus and one-line text boxes), so a calculation is still there on your next visit. Large text boxes, files and generated passwords are never saved. This data stays on your device. You can erase it with the "Clear my saved entries" button on a tool, or by clearing this site's data in your browser.</p>
<h2>Translation</h2>
<p>If you choose a language other than English, the page is translated by Google Translate. Your browser then loads a script from Google, the text of the page is sent to Google to be translated, and Google sets a cookie that remembers the language. If you stay in English, none of this happens.</p>
${cfg.firebase ? `<h2>Optional account</h2>
<p>You can use every tool without an account. If you create one, with Google or with an email address and password, Google Firebase stores your name, email address and a user ID (passwords are handled by Firebase and never seen by us), and we store your pinned tools, recent tools and calculator settings in Google Firebase so they appear on your other devices. Files you process in the tools are still never uploaded. To delete this data, use <a href="../delete-account/">Delete my account</a> in Settings, or sign in and email us from the same address.</p>
<h2>Tool data in your account</h2>
<p>Some tools keep your own work so it is there when you come back: for example the Cash book, Habit tracker, Health log, Budget planner, Grocery list, Flashcards, Online notepad and Whiteboard. While you are signed in, this tool data is also saved to your account in Google Firebase (Cloud Firestore), so it appears on every device where you sign in. It is stored under your user ID, compressed, and only your signed-in account can read or change it. What is saved is exactly what the tool keeps in your browser: the lists, entries, notes, logs and drafts you typed in. Some of it can be personal, such as health logs, medicines or money records. Files and photos are not uploaded: receipt photos in the Warranty tracker, and the files you open in any tool, stay on your device. Calculations, passwords you generate and settings that only make sense on one device (such as a compass calibration) are not saved to your account.</p>
<p>You are in control. In Settings, under Account and data, switch off <b>Save tool data to my account</b> to stop saving it, or press <b>Delete my tool data from my account</b> to remove all of it from your account straight away (the copy on your device stays). Deleting your account also deletes all of your tool data. If you are not signed in, nothing changes: tool data stays only in your browser.</p>` : ''}
<h2>Analytics</h2>
${analytics}
${adsPolicy}
<h2>Hosting</h2>
<p>The site is served by GitHub Pages, which may log technical data such as IP addresses for security purposes. See the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener">GitHub privacy statement</a>.</p>
<p>Tool pages load one heading font from Google Fonts, so your browser asks Google for that font file. Google can see your IP address for that request. With Lite mode on (in Settings), no font is requested from Google. See the <a href="https://developers.google.com/fonts/faq/privacy" rel="noopener">Google Fonts privacy FAQ</a>.</p>
<h2>Contact</h2>
${contact}` },
  { slug: 'terms', title: 'Terms of Use', desc: `Terms for using the free tools on ${cfg.siteName}.`, html: `
<p>Last updated: ${TODAY}</p>
<h2>Using the tools</h2>
<p>The tools are free for personal and commercial use. Please do not try to disrupt the site or use it for anything unlawful.</p>
<h2>No warranty</h2>
<p>The tools are provided "as is", without warranties of any kind. We work to keep results correct, but we cannot guarantee they are free of errors.</p>
<h2>Not professional advice</h2>
<p>The finance, BMI and calorie calculators give general estimates only. They are not financial or medical advice. Check important decisions with a qualified professional.</p>
<h2>Live charts and market data</h2>
<p>Prices on Live Charts come from third-party market data providers and can be delayed or wrong. Paper trading is a simulation with no real money. Nothing on this site is investment advice or a recommendation to buy or sell anything.</p>
<h2>Your content</h2>
<p>You keep all rights to anything you create with the tools, including compressed images and QR codes. You are responsible for having the right to use any file you open in a tool.</p>
<h2>Accounts</h2>
<p>An account is optional. If you create one, keep your sign-in details safe. You can delete your account and the data saved in it at any time from Settings.</p>
<h2>Third-party services</h2>
<p>Some features use services run by others, such as Google sign-in, Google Translate and market data feeds. Their own terms and privacy policies apply to those services. Links to other websites are provided for convenience; we are not responsible for their content.</p>
<h2>Advertising</h2>
<p>The site may show ads from third parties such as Google. Ads are labelled, and we are not responsible for the products advertised. See the <a href="../privacy/">Privacy Policy</a> for how ad cookies work.</p>
<h2>Our content</h2>
<p>The site design, text and guides belong to ${esc(cfg.siteName)}. Please do not copy whole pages to other websites. Open-source libraries used by the tools keep their own licences.</p>
<h2>Limitation of liability</h2>
<p>To the extent the law allows, ${esc(cfg.siteName)} is not liable for any loss arising from use of the site or the tools, including lost data. Keep a copy of important files before you change them.</p>
<h2>Changes</h2>
<p>We may update the tools and these terms from time to time. Continued use of the site means you accept the current terms.</p>
<h2>Contact</h2>
${contact}` },
  { slug: 'app', title: 'Get the app', desc: `Install the free ${cfg.siteName} app on Android, iPhone, iPad or your computer. ${tools.length} tools that work offline.`, html: `
<div class="apphero">
  <img src="../assets/icon-512.png" alt="${esc(cfg.siteName)} app icon" width="96" height="96">
  <div><p class="lead" style="margin:0">All ${tools.length} tools in one free app. Opens full screen, most tools work without internet, and it updates by itself. Live Charts (trading) needs internet.</p></div>
</div>
<div class="app-note" role="note"><b>A quick note before you download</b><p>Sorry, our app is not on the Google Play Store or the Apple App Store yet. You can still download it safely right here, for Android phones and for computers (Windows, Linux and Chromebook).</p><p><b>To our iPhone, iPad and Mac users: we are truly sorry.</b> We cannot offer a downloadable app for Apple devices yet. On iPhone and iPad you can still add ${esc(cfg.siteName)} to your Home Screen from Safari (the steps are below), and it opens and works just like an app. On a Mac, every tool works right here in your browser.</p></div>
<div class="dlrow">
  ${cfg.androidApk ? `<a class="dl-card" data-os="android" href="../${cfg.androidApk}" download="GetToolNest.apk"><b>Download for Android</b><small>APK · version ${esc(cfg.androidApkVersion)} · ${Math.max(1, Math.round(fs.statSync(path.join(ROOT, cfg.androidApk)).size / 1024))} KB · Android 7 and newer</small></a>` : ''}
  ${cfg.windowsSetup ? `<a class="dl-card" data-os="windows" href="../${cfg.windowsSetup}" download="GetToolNest-Setup.exe"><b>Download for Windows</b><small>Setup .exe · version ${esc(cfg.windowsSetupVersion)} · ${(fs.statSync(path.join(ROOT, cfg.windowsSetup)).size / 1048576).toFixed(1)} MB · Windows 10 and 11 · installs like a normal program</small></a>` : `<button class="dl-card" type="button" data-os="windows" data-install><b>Download for Windows</b><small>Installs from Edge or Chrome · Windows 10 and 11</small></button>`}
  <button class="dl-card" type="button" data-os="ios" data-install><b>Get it on iPhone or iPad</b><small>Add to Home Screen from Safari</small></button>
  <button class="dl-card" type="button" data-os="mac" data-install><b>Linux, Chromebook</b><small>Installs from Chrome or Edge</small></button>
</div>
<div class="stores">
  <button class="btn big" type="button" data-install>${icon('phone')}Install now</button>
  ${cfg.playStoreUrl ? `<a class="store" href="${esc(cfg.playStoreUrl)}" rel="noopener"><small>GET IT ON</small><b>Google Play</b></a>` : ''}
  ${cfg.appStoreUrl ? `<a class="store" href="${esc(cfg.appStoreUrl)}" rel="noopener"><small>DOWNLOAD ON THE</small><b>App Store</b></a>` : ''}
</div>
<p class="appstate" id="appState2"></p>
<h2>Install on Android</h2>
<p><b>Option 1: the APK.</b></p>
<ol><li>Tap <b>Download for Android</b> above.</li><li>Open the downloaded file. If Android asks, allow your browser to <b>install unknown apps</b> (Android shows this for every app that does not come from Play Store).</li><li>Tap <b>Install</b>. Files you save in the app go to <b>Downloads/GetToolNest</b>.</li></ol>
<p><b>Option 2: straight from Chrome.</b> Tap <b>Install now</b>, or open the menu <b>⋮</b> and choose <b>Install app</b>. This version also lets you sign in with Google.</p>
<h2>Install on iPhone or iPad</h2>
<ol><li>Open ${esc(cfg.siteName)} in <b>Safari</b>.</li><li>Tap the <b>Share</b> button.</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol>
<h2>Install on Windows</h2>
${cfg.windowsSetup ? `<ol><li>Click <b>Download for Windows</b> above. This saves <b>GetToolNest-Setup.exe</b> (${(fs.statSync(path.join(ROOT, cfg.windowsSetup)).size / 1048576).toFixed(1)} MB) to your Downloads folder.</li><li>Open the downloaded file. Windows SmartScreen may show <b>"Windows protected your PC"</b>. This is because the app is new and not code-signed yet. Click <b>More info</b>, then <b>Run anyway</b>.</li><li>Setup installs ${esc(cfg.siteName)} for your Windows account, with no administrator rights needed, and adds it to the Start menu and your desktop. If your PC does not have Microsoft Edge WebView2 yet, Setup installs it too. If an older version (1.0 or 1.1) is installed for all users, Setup removes it once; only then Windows asks you to allow changes: click <b>Yes</b>.</li><li>Open ${esc(cfg.siteName)} from the Start menu or the desktop. It needs internet the first time; tools you opened before keep working offline. Files you save go to your <b>Downloads</b> folder. Closing the window keeps the app in the tray next to the clock (under the <b>^</b> arrow); choose <b>Quit</b> there to end it. The app updates itself automatically.</li><li>To remove it, open Settings → Apps → Installed apps, find ${esc(cfg.siteName)} and choose <b>Uninstall</b>.</li></ol>
<p>Prefer not to install a program? Open ${esc(cfg.siteName)} in Edge or Chrome and click the install icon in the address bar instead.</p>` : `<ol><li>Open ${esc(cfg.siteName)} in <b>Microsoft Edge</b> or <b>Google Chrome</b>.</li><li>Click <b>Download for Windows</b> above, then <b>Install</b>. (Or click the install icon at the right of the address bar.)</li><li>${esc(cfg.siteName)} opens in its own window and appears in the Start menu and taskbar. To remove it, use Settings → Apps.</li></ol>`}
<h2>Install on Linux or Chromebook</h2>
<ol><li>Open ${esc(cfg.siteName)} in Chrome or Edge.</li><li>Click the install icon in the address bar, or <b>Install now</b> above.</li></ol>
<h2>Why use the app</h2>
<ul><li><b>Works offline.</b> Calculators, converters, text tools and the PDF tools you have used before keep working without internet. <b>Live Charts (trading) always needs an internet connection</b>, because prices come in live.</li><li><b>Always up to date.</b> New tools and fixes arrive by themselves. There is nothing to update.</li><li><b>Same settings everywhere.</b> Sign in once and your theme, pinned tools and saved work follow you between the app and the website.</li><li><b>Private.</b> Like the website, the app never uploads your files.</li><li><b>Small.</b> It takes almost no space on your phone.</li></ul>` },
  { slug: 'donate', title: 'Support GetToolNest', desc: `${cfg.siteName} is free. If it helps you, you can support it ${CARD.checkoutApi ? "by card or " : ""}with USDT, USDC or Bitcoin.`, html: `
<p class="lead" style="margin-top:0"><b>All our services are free</b>, and they will stay free. There is nothing to buy and nothing locked.</p>
<p><b>But if you would like to support us, you can send a gift</b> ${CARD.checkoutApi ? "by card or " : ""}with crypto, in any amount. It pays for the website and helps us build new tools. Thank you! ❤</p>
<h2 class="pay-q">How would you like to give?</h2>
<div class="paypick" role="tablist" aria-label="How to give">
  <button type="button" role="tab" id="tabCard" aria-controls="payCard" aria-pressed="true"><span class="pp-ic" aria-hidden="true">💳</span><span class="pp-tx"><b>Card</b><small>Visa, Mastercard, Google Pay, Apple Pay</small></span><span class="pp-ok" aria-hidden="true">✓</span></button>
  <button type="button" role="tab" id="tabCrypto" aria-controls="payCrypto" aria-pressed="false"><span class="pp-ic" aria-hidden="true">🪙</span><span class="pp-tx"><b>Crypto</b><small>USDT, USDC, Bitcoin</small></span><span class="pp-ok" aria-hidden="true">✓</span></button>
</div>
<div class="paypanel" id="payCard" role="tabpanel" aria-labelledby="tabCard">
  <div class="pay-soon" id="paySoon"${CARD.checkoutApi ? ' hidden' : ''}>
    <div class="pay-soon-ic" aria-hidden="true">⏳</div>
    <b>Card payments are coming soon</b>
    <p>We are setting up a simple way for everyone to give by card. Until then, you can support us with <b>Crypto</b>. Thank you! ❤</p>
    <button class="btn" type="button" id="useCrypto">🪙 Use Crypto</button>
  </div>
  <div class="pay-form"${CARD.checkoutApi ? '' : ' hidden'}>
  <div class="pay-step"><span class="pay-n">1</span><b>Choose an amount</b></div>
  <div class="amts" role="group" aria-label="Amount">${(CARD.presets || []).map((a, i) => `<button type="button" class="amt" data-amt="${a}" aria-pressed="${i === Math.max(0, (CARD.presets || []).indexOf(10))}">$${a}</button>`).join('')}</div>
  <label class="amt-in amt-other"><b aria-hidden="true">$</b><input type="number" id="amtOwn" inputmode="decimal" min="${CARD.min}" max="${CARD.max}" step="0.01" placeholder="Other amount" aria-label="Other amount in US dollars" data-nomemo></label>
  <div class="pay-step"><span class="pay-n">2</span><b>Your email</b><small>for your receipt</small></div>
  <label class="amt-in"><input type="email" id="payEmail" autocomplete="email" maxlength="254" placeholder="you@example.com" aria-label="Your email" data-nomemo></label>
  <button class="btn paybtn" type="button" id="payGo" data-api="${esc(CARD.checkoutApi || '')}">💳 Pay with Card</button>
  <p class="msg" id="payMsg" role="status" aria-live="polite" hidden></p>
  <p class="pay-min">💳 <b>Minimum $<span id="payMin">${CARD.min}</span></b>: card companies do not accept smaller payments. Bigger gifts unlock more card options (Google Pay and Apple Pay from $10).</p>
  <p class="pay-next">Next: pick your card option on the secure page and pay. It takes about <b>1 minute</b>.</p>
  <p class="pay-safe">🔒 Secure checkout by PayMeGate. We never see your card.</p>
  </div>
</div>
<div class="paypanel" id="payCrypto" role="tabpanel" aria-labelledby="tabCrypto" hidden>
<div class="pay-step"><span class="pay-n">1</span><b>Pick a coin and copy its address</b></div>
<div class="warnbox"><b>Before you send:</b> choose the <b>same network</b> in your wallet as the one shown on the card. Crypto sent on a different network, or a different coin, cannot be recovered.</div>
<div class="coins">${(cfg.donate || []).map((d, i) => `<div class="coin" data-coin="${esc(d.coin)}">
  <div class="coin-head"><b>${esc(d.coin)}</b><span class="net">${esc(d.network)}</span></div>
  <code class="addr notranslate" translate="no">${esc(d.address)}</code>
  <button class="btn ghost" type="button" data-copy="${esc(d.address)}">Copy address</button>
  <small>Send only ${esc(d.coin)} on ${esc(d.network)}. Minimum ${esc(d.min)}.${d.note ? ' ' + esc(d.note) : ''}</small>
</div>`).join('')}</div>
</div>
<h2>Other ways to help</h2>
<ul><li><b>Share ${esc(cfg.siteName)}</b> with a friend, a class group or your colleagues.</li><li><b>Tell us</b> about a bug or a tool you need on the <a href="../contact/">contact page</a>.</li><li><b>Install the app</b> from <a href="../app/">Get the app</a> and keep using it.</li></ul>
<p class="setnote">Donations are voluntary gifts. They do not buy any product, service or extra features.</p>
<script>
(function () {
  document.querySelectorAll('[data-copy]').forEach(function (b) { b.addEventListener('click', function () { copyText(b.dataset.copy, b); }); });
  var tabs = { card: document.getElementById('tabCard'), crypto: document.getElementById('tabCrypto') };
  function show(k) {
    Object.keys(tabs).forEach(function (n) { tabs[n].setAttribute('aria-pressed', String(n === k)); document.getElementById(n === 'card' ? 'payCard' : 'payCrypto').hidden = n !== k; });
    if (history.replaceState) history.replaceState(null, '', k === 'crypto' ? '#crypto' : location.pathname);
  }
  tabs.card.addEventListener('click', function () { show('card'); });
  tabs.crypto.addEventListener('click', function () { show('crypto'); });
  var uc = document.getElementById('useCrypto');
  if (uc) uc.addEventListener('click', function () { show('crypto'); tabs.crypto.focus(); tabs.crypto.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  if (location.hash === '#crypto') show('crypto');

  var MIN = ${Number(CARD.min) || 2}, MAX = ${Number(CARD.max) || 1000}, SOON = ${JSON.stringify(SOON)};
  var own = document.getElementById('amtOwn'), go = document.getElementById('payGo'), msg = document.getElementById('payMsg');
  var amts = document.querySelectorAll('.amt');
  if (!go.dataset.api && go.dataset.testApi && /[?&]cardtest=1(?:&|$)/.test(location.search)) { go.dataset.api = go.dataset.testApi; document.getElementById('paySoon').hidden = true; }
  if (!go.dataset.api) { tabs.card.hidden = true; show('crypto'); if (history.replaceState) history.replaceState(null, '', location.pathname); }
  function say(text, cls) { msg.hidden = !text; msg.textContent = text || ''; msg.className = 'msg' + (cls ? ' ' + cls : ''); }
  function amount() {
    if (own.value.trim() !== '') return Math.round(parseFloat(own.value) * 100) / 100;
    var on = document.querySelector('.amt[aria-pressed="true"]');
    return on ? Number(on.dataset.amt) : NaN;
  }
  function label() { var a = amount(); go.textContent = '💳 Pay ' + (isFinite(a) && a > 0 ? '$' + (a % 1 ? a.toFixed(2) : a) + ' ' : '') + 'with Card'; }
  amts.forEach(function (b) { b.addEventListener('click', function () { amts.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); own.value = ''; if (go.dataset.api) say(''); label(); }); });
  own.addEventListener('input', function () { var typed = own.value.trim() !== ''; amts.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); if (!typed) (document.querySelector('.amt[data-amt="10"]') || amts[0]).setAttribute('aria-pressed', 'true'); if (go.dataset.api) say(''); label(); });
  label();
  // Ask the Worker for this visitor's minimum (by country: $2 where Stripe works, $6 elsewhere).
  // The same call wakes PayMeGate up, so the checkout opens fast when they press Pay.
  function setMin(m) {
    m = Number(m); if (!isFinite(m) || m <= 0) return;
    MIN = m; document.getElementById('payMin').textContent = m; own.min = m;
    var on = document.querySelector('.amt[aria-pressed="true"]'), first = null;
    amts.forEach(function (x) { var ok = Number(x.dataset.amt) >= m; x.hidden = !ok; if (ok && !first) first = x; if (!ok && x === on) on = null; });
    if (!on && own.value.trim() === '' && first) { amts.forEach(function (x) { x.setAttribute('aria-pressed', String(x === first)); }); }
    label();
  }
  var woke = 0;
  function wake() {
    if (!go.dataset.api || Date.now() - woke < 120000) return; woke = Date.now();
    var base = go.dataset.api.split('/checkout')[0];
    fetch(base + '/info', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { setMin(d.min); })
      .catch(function () { try { fetch(base + '/methods', { mode: 'no-cors', cache: 'no-store' }).catch(function () {}); } catch (e) {} });
  }
  wake();
  ['pointerdown', 'focusin', 'keydown'].forEach(function (ev) { document.getElementById('payCard').addEventListener(ev, wake); });
  go.addEventListener('click', function () {
    var api = go.dataset.api;
    if (!api) { say(SOON); document.getElementById('paySoon').hidden = true; return; }
    var a = amount();
    if (!isFinite(a) || a < MIN) { say('Minimum is $' + MIN + '.', 'bad'); own.focus(); return; }
    if (a > MAX) { say('Maximum is $' + MAX + '.', 'bad'); own.focus(); return; }
    var em = document.getElementById('payEmail'), email = em.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('Please enter your email address. The payment page needs it to send your receipt.', 'bad'); em.focus(); return; }
    go.disabled = true; go.textContent = '⏳ Opening secure checkout…'; say('Connecting to PayMeGate. This can take up to 10 seconds, please wait…');
    fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: a, email: email }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || !d.url) throw new Error(d.error || 'The checkout could not be opened. Please try again.'); try { localStorage.setItem('gtn-gift', JSON.stringify({ order: d.order || '', t: Date.now() })); } catch (e) {} location.href = d.url; }); })
      .catch(function (e) { go.disabled = false; label(); say(e && e.message && e.message !== 'Failed to fetch' ? e.message : 'Could not reach the payment service. Please check your internet and try again.', 'bad'); });
  });
  window.addEventListener('pageshow', function () { go.disabled = false; });
})();
</script>` },
  { slug: 'delete-account', title: 'Delete your account', desc: `How to delete your ${cfg.siteName} account and the data stored with it.`, html: `
<p>You can delete your ${esc(cfg.siteName)} account at any time, from the website or the app.</p>
<h2>Delete it yourself</h2>
<ol><li>Sign in.</li><li>Open the menu with your name at the top, then <b>Settings</b>.</li><li>Go to <b>Account and data</b> and press <b>Delete my account</b>.</li></ol>
<p>This removes your account (name, email address and sign-in details) and the pinned tools, history, saved entries, settings and tool data (lists, logs, notes and drafts you kept in tools) stored with it. It happens straight away and cannot be undone.</p>
<p>To remove only your tool data and keep the account, press <b>Delete my tool data from my account</b> in the same place.</p>
<h2>Ask us to delete it</h2>
<p>If you cannot sign in, email <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a> from the address you signed up with and ask us to delete your account. We do this within 30 days.</p>
<h2>What is not affected</h2>
<p>Files you open in the tools are never uploaded, so there is nothing of them to delete. Data saved in your browser on a device stays there until you clear it under Settings, Account and data, <b>Delete everything on this device</b>.</p>` }
];
pages.push({ slug: 'guides', title: 'Guides and tutorials', desc: `Step-by-step tutorials for all ${tools.length} ${cfg.siteName} tools: what each tool does, how to use it, tips and fixes.`, html: `
<p class="lead" style="margin-top:0">Every tool on ${esc(cfg.siteName)} has its own full tutorial: what the tool is, what you can use it for, a step-by-step guide, its features, a worked example, tips and fixes for common problems. Pick a tool below to read its guide.</p>
<div class="gfind"><input type="search" id="gq" placeholder="Search the guides, for example “compress”" aria-label="Search the guides" autocomplete="off" data-nomemo></div>
${cats.map(c => `<section class="gcat" data-cat="${esc(c)}"><h2 style="--c:${COLOR[c]}">${esc(c)}</h2><p class="cat-desc">${esc(CATINFO[c][1])}</p><div class="glist">${tools.filter(t => t.cat === c).map(t => { const g = guideOf(t.slug); return `<a class="gitem" href="../${t.slug}/#tutorial" style="--c:${COLOR[t.cat]}">${tile(t)}<span><b>How to use ${esc(t.name)}</b><small>${esc(g ? g.what[0] : t.intro)}</small><em>${g ? g.tutorial.length + ' steps · ' + g.tips.length + ' tips · ' + g.problems.length + ' fixes' : t.steps.length + ' steps'}</em></span></a>`; }).join('')}</div></section>`).join('')}
<script>
(function () {
  var q = document.getElementById('gq');
  q.addEventListener('input', function () {
    var v = q.value.trim().toLowerCase();
    document.querySelectorAll('.gcat').forEach(function (s) {
      var any = false;
      s.querySelectorAll('.gitem').forEach(function (a) { var ok = !v || a.textContent.toLowerCase().indexOf(v) !== -1; a.hidden = !ok; any = any || ok; });
      s.hidden = !any;
    });
  });
})();
</script>` });
for (const p of pages) {
  write(`${p.slug}/index.html`, layout({
    rel: '../', urlPath: p.slug + '/', title: `${p.title} | ${cfg.siteName}`, desc: p.desc, og: p.slug,
    here: p.title,
    body: `<div class="tool-head"><p class="crumbs"><a href="../">Home</a></p><h1 class="page-title">${esc(p.title)}</h1></div><section class="prose">${p.html}</section>`
  }));
}

FR.sharePage(layout); // filerouter: /share/, where files shared to the installed app land
// 404 is served from any path, so it needs absolute links.
const base = new URL(SITE + '/').pathname;
write('404.html', layout({
  rel: base, urlPath: '404.html', title: `Page not found | ${cfg.siteName}`, desc: 'This page does not exist.', noindex: true,
  body: `<section class="center"><h1>404</h1><p>That page does not exist. Every tool is on the home page.</p><p><a class="btn" href="${base}">See all tools</a></p></section>`
}));

// Thank-you page: PayMeGate sends people here after a card gift (https://gettoolnest.xyz/thank-you.html).
{
  const mail = cfg.contactEmail;
  write('thank-you.html', layout({
    rel: '', urlPath: 'thank-you.html', title: `Thank you! | ${cfg.siteName}`, desc: `Thank you for supporting ${cfg.siteName}.`, noindex: true,
    body: `<section class="ty">
  <div class="ty-state" id="tyCheck">
    <div class="ty-spin" aria-hidden="true"></div>
    <h1>Confirming your payment…</h1>
    <p>This usually takes a few seconds. Please keep this page open.</p>
  </div>

  <div class="ty-state" id="tyFail" hidden>
    <div class="ty-sicon" aria-hidden="true">🙂</div>
    <h1>Your payment was not completed</h1>
    <p>No problem at all, <b>nothing was charged</b>. You can try again whenever you like.</p>
    <p class="ty-small" id="tyWait" hidden>Already paid? Some cards take a minute to confirm. This page will update by itself.</p>
    <div class="ty-sbtns"><a class="btn" href="donate/">💳 Try again</a><a class="btn ghost" href="./">← Back to Tools</a></div>
  </div>

  <div class="ty-state" id="tyNone" hidden>
    <div class="ty-sicon" aria-hidden="true">💳</div>
    <h1>No payment found</h1>
    <p>Your thank-you message appears here right after a card gift.${mail ? ` Paid and still seeing this? Email <a href="mailto:${esc(mail)}?subject=${encodeURIComponent('Question about my gift')}">${esc(mail)}</a> and we will check it for you.` : ''}</p>
    <div class="ty-sbtns"><a class="btn" href="donate/">❤ Support us</a><a class="btn ghost" href="./">← Back to Tools</a></div>
  </div>

  <div id="tyPaid" hidden>
  <div class="ty-hero">
    <div class="ty-heart" aria-hidden="true">💖</div>
    <h1>Thank you, from the bottom of our hearts!</h1>
    <p class="ty-lead">Your payment is confirmed, and your gift made our whole day. You are awesome. 🙌</p>
    <div class="ty-stats"><span><b>${tools.length}+</b>free tools</span><span><b>0</b>ads</span><span><b>∞</b>unlimited use</span><span><b>0</b>sign-up</span></div>
  </div>

  <div class="ty-grid3">
    <div class="ty-card ty-letter ty-w2">
      <h2>💌 A note from us to you</h2>
      <p>Dear friend, everything here is free, and nobody asked you to pay. <b>You chose to help anyway</b>, and that means the world to us. ${esc(cfg.siteName)} is not a big company. It is a small project built with late nights, a lot of testing and a lot of love, and gifts like yours tell us the work really helps people.</p>
      
    </div>

    <div class="ty-card">
      <h2>🎯 Our goal</h2>
      <p class="ty-big">Useful tools, <span class="hl">completely free</span>, for everyone in the world. Forever.</p>
      <div class="ty-chips"><span>♾️ No limits</span><span>🔓 No sign-up</span><span>🔒 Files stay on your device</span></div>
    </div>

    <div class="ty-card ty-w2">
      <h2>🧭 Where your gift goes</h2>
      <div class="ty-tiles">
        <div><span>🌐</span><b>Keeps the site online</b><small>Domain, hosting and speed, every day</small></div>
        <div><span>🛠️</span><b>New tools</b><small>Design, coding and testing</small></div>
        <div><span>🐞</span><b>Fixes</b><small>Fewer bugs, faster tools</small></div>
        <div><span>🎓</span><b>Free for students</b><small>No limits, for everyone</small></div>
      </div>
    </div>

    <div class="ty-card">
      <h2>🤞 Our promises</h2>
      <ul class="ty-checks">
        <li>Every tool stays <b>free</b> to use</li>
        <li>We will <b>never sell</b> your email</li>
        <li>We <b>read every email</b> you send</li>
        <li>Your gift is used <b>honestly</b></li>
      </ul>
    </div>

    <div class="ty-card">
      <h2>🤝 Who you just helped</h2>
      <ul class="ty-people">
        <li><span>📚</span><em>A <b>student</b> submitting work on time</em></li>
        <li><span>🏪</span><em>A <b>shop owner</b> making a free invoice</em></li>
        <li><span>👩‍🏫</span><em>A <b>teacher</b> making a quiz in minutes</em></li>
        <li><span>🌍</span><em><b>Thousands of people</b> worldwide</em></li>
      </ul>
    </div>

    <div class="ty-card ty-idea">
      <h2>💡 Need a new tool?</h2>
      <p>Tell us your idea. <b>We will build it</b>, and email you <b>personally</b> the moment it goes live. ✨</p>
      ${mail ? `<a class="btn ty-wide" href="mailto:${esc(mail)}?subject=${encodeURIComponent('New tool idea for ' + cfg.siteName)}">✉ Email us your idea</a><p class="ty-mail">${esc(mail)}</p>` : ''}
    </div>

    <div class="ty-card ty-share">
      <h2>📣 One small favour</h2>
      <p>Liked our tools? Please share <b>gettoolnest.xyz</b> with your friends and groups. It takes 5 seconds and helps us a lot.</p>
      <div class="ty-btns"><button class="btn" type="button" id="tyCopy">🔗 Copy Website Link</button><a class="btn ghost" href="https://wa.me/?text=${encodeURIComponent('Free online tools for PDFs, photos, study and more. Free, no sign-up: ' + SITE + '/')}" target="_blank" rel="noopener">💬 WhatsApp</a><a class="btn ghost" href="./">← Back to Tools</a></div>
    </div>
  </div>

  <p class="ty-foot">🧾 Your receipt was sent to your email by PayMeGate. We never see your card details.${mail ? ` Questions? <a href="mailto:${esc(mail)}?subject=${encodeURIComponent('Question about my gift')}">${esc(mail)}</a>` : ''}</p>
  <p class="ty-sign">With love and gratitude, <b>the ${esc(cfg.siteName)} family</b> ❤</p>
  </div>
</section>
<script>
(function () {
  var API = ${JSON.stringify((CARD.checkoutApi || CARD.checkoutApiLater || '').replace(/\/checkout\/?$/, '/status'))};
  var $id = function (i) { return document.getElementById(i); };
  function show(k) { ['tyCheck', 'tyFail', 'tyNone', 'tyPaid'].forEach(function (i) { $id(i).hidden = i !== k; }); }
  var gift = null;
  try { gift = JSON.parse(localStorage.getItem('gtn-gift') || 'null'); } catch (e) {}
  if (!API || !gift || !gift.order || Date.now() - (gift.t || 0) > 3 * 864e5) { show('tyNone'); return; }

  var start = Date.now(), done = false;
  function paid() {
    done = true; show('tyPaid');
    try { gift.paid = true; localStorage.setItem('gtn-gift', JSON.stringify(gift)); } catch (e) {}
    var b = $id('tyCopy');
    b.addEventListener('click', function () { copyText(${JSON.stringify(SITE + '/')}, b); });
    if (window.burst) setTimeout(function () { burst(document.querySelector('.ty-heart')); }, 300);
  }
  function check() {
    if (done) return;
    var age = Date.now() - start;
    fetch(API + '?order=' + encodeURIComponent(gift.order), { cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) {
        var s = String(d.status || '');
        if (s === 'paid' || s === 'completed' || s === 'success') return paid();
        if (s === 'expired' || s === 'failed' || s === 'cancelled' || s === 'canceled') { done = true; show('tyFail'); return; }
        // unpaid / confirming / unknown: keep checking for up to 3 minutes
        if (age > 12000) { show('tyFail'); $id('tyWait').hidden = false; }
        if (age < 180000) setTimeout(check, age < 30000 ? 3000 : 8000); else $id('tyWait').hidden = true;
      })
      .catch(function () { if (age > 12000) { show('tyFail'); $id('tyWait').hidden = false; } if (age < 180000) setTimeout(check, 5000); });
  }
  check();
})();
</script>`
  }));
}

// ---------- crawl files ----------
// Live Charts is its own full-screen page (src/charts.html), separate from the tools.
write('charts/index.html', fs.readFileSync(path.join(ROOT, 'src/charts.html'), 'utf8').replace(/<meta property="og:[^>]*>\n?/g, '') // [ogimages] full link-preview tags
  .replace('</head>', ogMeta({ title: 'Live Charts - Free Live Crypto, Gold and Forex Charts', desc: 'Live candlestick charts with drawing tools, indicators, TP/SL tools, paper trading and alerts.', url: SITE + '/charts/', key: 'charts', alt: `Live Charts on ${cfg.siteName}: free live crypto, gold and forex candlestick charts` }) + '\n</head>')
  .split('{{SITE}}').join(SITE).split('{{FIREBASE}}').join(JSON.stringify(cfg.firebase && cfg.firebase.apiKey ? cfg.firebase : null)).split('{{CHARTSAPI}}').join(JSON.stringify(cfg.chartsApi || '')).split('{{OANDA}}').join(JSON.stringify(cfg.oandaToken || '')));
// [builder] The website generator studio is its own full-screen page (src/builder.html), like Live Charts.
if (HAS_BUILDER) write('builder/index.html', fs.readFileSync(path.join(ROOT, 'src/builder.html'), 'utf8').replace(/<meta property="og:[^>]*>\n?/g, '')
  .replace('</head>', ogMeta({ title: 'AI Website Builder - Make a Website from a Prompt, Free', desc: 'Describe your website and get a complete, editable site with all pages, then download the HTML. Free, no sign-up.', url: SITE + '/builder/', key: 'ai-website-generator', alt: `AI Website Builder on ${cfg.siteName}` }) + '\n</head>')
  .split('{{SITE}}').join(SITE).split('{{FIREBASE}}').join(JSON.stringify(cfg.firebase && cfg.firebase.apiKey ? cfg.firebase : null)).split('{{BUILDERAPI}}').join(JSON.stringify(cfg.builderApi || '')).split('{{CONTACT}}').join(cfg.contactEmail || ''));
// The app shell: the interface of the Windows and Android apps (src/appshell.html). It shows the real tool pages in
// frames, in "app mode" (see site.js). Not for search engines: noindex, and left out of the sitemap.
{
  const SHELLCAT = { 'PDF tools': 'pdf', 'Image tools': 'image', 'Finance calculators': 'finance', 'Calculators': 'calc', 'Time tools': 'time', 'Generators': 'gen', 'Text tools': 'text', 'Study tools': 'study', 'Social media tools': 'social', 'Media tools': 'media', 'Developer tools': 'dev' };
  const data = {
    n: tools.length,
    cats: cats.map(c => [c, COLOR[c], (CATINFO[c] || [''])[0], SHELLCAT[c] || 'gen']),
    icons: Object.fromEntries(tools.map(t => [t.slug, ICON[t.slug] || t.icon || ICON.star])),
    firebase: cfg.firebase && cfg.firebase.apiKey ? cfg.firebase : null,
    v: { site: assetV('assets/site.js'), index: assetV('assets/tools-index.js'), cloud: assetV('assets/cloud.js') },
    // newest app programs, so the shell can offer an update to an older installed app (it tells its version: ?app=win&v=1.1.0)
    latest: { win: cfg.windowsSetupVersion || '', android: cfg.androidApkVersion || '', winUrl: cfg.windowsSetup || '', androidUrl: cfg.androidApk || '' }
  };
  // windowsSha256: the Windows app (1.2+) downloads the Setup itself and runs it only when this hash matches
  const winSetupFile = data.latest.winUrl && path.join(ROOT, data.latest.winUrl);
  const windowsSha256 = winSetupFile && fs.existsSync(winSetupFile) ? require('crypto').createHash('sha256').update(fs.readFileSync(winSetupFile)).digest('hex') : '';
  write('appshell/version.json', JSON.stringify({ windows: data.latest.win, windowsSetup: SITE + '/' + data.latest.winUrl, windowsSha256, android: data.latest.android, androidApk: SITE + '/' + data.latest.androidUrl }, null, 2) + '\n');
  write('appshell/index.html', I18N.annotate(fs.readFileSync(path.join(ROOT, 'src/appshell.html'), 'utf8').split('{{SITE}}').join(SITE).split('{{N}}').join(String(tools.length))
    .split('{{VSITE}}').join(data.v.site).split('{{VINDEX}}').join(data.v.index).split('{{VFEST}}').join(assetV('assets/festivals.js')).split('{{VFESTCSS}}').join(assetV('assets/festivals.css')).split('{{I18N}}').join(I18N.tag('../', true))
    .split('{{DATA}}').join(JSON.stringify(data).replace(/</g, '\\u003c')))); // i18n: annotate
}
const urls = ['', 'charts/', ...(HAS_BUILDER ? ['builder/'] : []), ...tools.map(t => t.slug + '/'), ...pages.filter(p => p.slug !== 'donate').map(p => p.slug + '/')];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${SITE}/${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
if (cfg.adsenseClient) {
  write('ads.txt', `google.com, ${cfg.adsenseClient.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`);
}
write('.nojekyll', '');
// GitHub Pages reads the custom domain from this file.
const host = new URL(SITE).hostname;
if (!host.endsWith('.github.io')) write('CNAME', host + '\n');
write('assets/favicon.svg', "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#3b82f6\"/><stop offset=\"1\" stop-color=\"#7c3aed\"/></linearGradient><mask id=\"m\"><rect width=\"64\" height=\"64\" fill=\"#fff\"/><rect x=\"40\" y=\"6\" width=\"7\" height=\"12\" rx=\"1\" transform=\"rotate(45 43.5 12)\" fill=\"#000\"/></mask></defs><rect width=\"64\" height=\"64\" rx=\"15\" fill=\"url(#g)\"/><g mask=\"url(#m)\" fill=\"#fff\"><circle cx=\"41\" cy=\"17\" r=\"8.5\"/><rect x=\"18\" y=\"20\" width=\"6.5\" height=\"24\" rx=\"3.25\" transform=\"rotate(45 32 30)\"/></g><g fill=\"none\" stroke=\"#fff\" stroke-linecap=\"round\"><path d=\"M11 36c4 11.5 12 17 21 17s17-5.5 21-17\" stroke-width=\"5\"/><path d=\"M17.5 38c3 6 8 9 14.5 9s11.5-3 14.5-9\" stroke-width=\"3\" opacity=\".5\"/></g></svg>" + '\n');

// ---------- app: manifest and service worker ----------
const shortcuts = ['merge-pdf', 'edit-pdf', 'image-compressor', 'qr-code-generator'].map(bySlug);
write('manifest.webmanifest', JSON.stringify({
  id: '/', name: `${cfg.siteName} - Free Online Tools`, short_name: cfg.siteName,
  description: `${tools.length} free tools for PDFs, pictures, money and text. Works offline.`,
  start_url: '/?source=app', scope: '/', display: 'standalone', display_override: ['standalone', 'minimal-ui'],
  orientation: 'any', background_color: '#f6f7f9', theme_color: '#2563eb', lang: 'en', dir: 'ltr',
  categories: ['productivity', 'utilities', 'business'],
  share_target: FR.shareTarget, // filerouter: "Share → GetToolNest" from other apps
  icons: [
    { src: '/assets/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/assets/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    { src: '/assets/favicon.svg', sizes: 'any', type: 'image/svg+xml' }
  ],
  shortcuts: shortcuts.map(t => ({ name: t.name, short_name: t.name.replace(/ Calculator| Generator/, ''), url: `/${t.slug}/?source=app`, icons: [{ src: '/assets/icon-192.png', sizes: '192x192' }] })),
  screenshots: [
    { src: '/assets/screens/home-narrow.png', sizes: '780x1688', type: 'image/png', form_factor: 'narrow', label: 'All tools' },
    { src: '/assets/screens/tool-narrow.png', sizes: '780x1688', type: 'image/png', form_factor: 'narrow', label: 'Merge PDF' },
    { src: '/assets/screens/home-wide.png', sizes: '1280x800', type: 'image/png', form_factor: 'wide', label: 'All tools' },
    { src: '/assets/screens/tool-wide.png', sizes: '1280x800', type: 'image/png', form_factor: 'wide', label: 'Merge PDF' }
  ]
}, null, 2) + '\n');
// Everything needed to open any page offline. Big libraries (PDF, OCR) are cached the first time a tool uses them.
const shell = ['assets/style.css', 'assets/themes.css', 'assets/site.js', 'assets/festivals.js', 'assets/festivals.css', 'assets/personal.js', 'assets/personal.css', 'assets/personal-dash.js', 'assets/personal-voice.js', 'assets/tools-index.js', 'assets/pdf-tools.js', 'assets/cloud.js', 'assets/favicon.svg', 'assets/icon-192.png', 'assets/vendor/qrcode.js', 'manifest.webmanifest'].concat(FR.shell, I18N.shell);
const pagesList = urls.map(u => '/' + u).concat(['/appshell/'], FR.pages); // the app shell is cached for offline use, but not in the sitemap
const version = crypto.createHash('sha1').update(shell.concat(urls.concat(['appshell/']).map(u => (u || '') + 'index.html')).map(f => fs.readFileSync(path.join(ROOT, f))).join('')).digest('hex').slice(0, 10);
// the apps poll this to pick up every release within seconds
write('appshell/build.json', JSON.stringify({ build: version }) + '\n');
write('sw.js', `// ${cfg.siteName} service worker. Generated by build.js: do not edit by hand.
const VERSION = '${version}';
const SHELL = ${JSON.stringify(shell.map(f => '/' + f))};
const PAGES = ${JSON.stringify(pagesList)};
self.addEventListener('install', e => {
  e.waitUntil(caches.open('gtn-' + VERSION).then(c => c.addAll(SHELL.concat(PAGES))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('gtn-') && k !== 'gtn-' + VERSION && k !== 'gtn-lib').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
${FR.sw}${I18N.sw}self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('/build.json')) return; // sign-in, translation and ads go straight to the network
  if (req.mode === 'navigate') { // pages: newest from the network, cached copy when offline
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); if (res.ok) caches.open('gtn-' + VERSION).then(c => c.put(url.pathname, copy)); return res; })
      .catch(() => caches.match(url.pathname, { ignoreSearch: true }).then(r => r || caches.match('/'))));
    return;
  }
  const lib = url.pathname.startsWith('/assets/vendor/');
  // files: from the cache when we have them (each release gets a fresh cache), otherwise fetch and keep a copy
  e.respondWith(caches.match(req, { ignoreSearch: false }).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(lib ? 'gtn-lib' : 'gtn-' + VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});
`);

console.log(`Built ${urls.length} pages for ${SITE}`);
