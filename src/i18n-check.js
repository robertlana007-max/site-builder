#!/usr/bin/env node
// i18n check: node src/i18n-check.js   (run after node build.js)
// 1. every language file in src/i18n has every English key, no extra keys, no empty strings,
//    the same {placeholders} and HTML tags as English, and a name + card line for every tool
// 2. every data-i18n / data-i18n-html / data-i18n-attr key in the built pages exists in en.json
//    and in every language file
// Exit code 1 when something is missing.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const DIR = path.join(__dirname, 'i18n');
const tools = require('./tools.js');
const en = JSON.parse(fs.readFileSync(path.join(DIR, 'en.json'), 'utf8'));
const keys = Object.keys(en).filter(k => k[0] !== '_');
const ph = s => (String(s).match(/\{[a-z]+\}/gi) || []).sort().join(' ');
const tags = s => (String(s).match(/<\/?[a-z]+/gi) || []).map(t => t.toLowerCase()).sort().join(' ');
const langs = fs.readdirSync(DIR).filter(f => /\.json$/.test(f) && f !== 'en.json').map(f => f.slice(0, -5));
let bad = 0;
const L = {};
for (const lang of langs) {
  const d = JSON.parse(fs.readFileSync(path.join(DIR, lang + '.json'), 'utf8')); L[lang] = d;
  const probs = [];
  for (const k of keys) {
    if (!(k in d)) { probs.push('missing ' + k); continue; }
    if (!String(d[k]).trim()) probs.push('empty ' + k);
    if (ph(d[k]) !== ph(en[k])) probs.push('placeholders differ ' + k + ': ' + ph(en[k]) + ' / ' + ph(d[k]));
    if (tags(d[k]) !== tags(en[k])) probs.push('HTML tags differ ' + k);
  }
  for (const k of Object.keys(d)) if (k[0] !== '_' && !(k in en)) probs.push('extra ' + k);
  let t = {};
  try { t = JSON.parse(fs.readFileSync(path.join(DIR, 'tools', lang + '.json'), 'utf8')); } catch (e) { probs.push('no tools/' + lang + '.json'); }
  for (const x of tools) {
    const v = t[x.slug];
    if (!v || !v[0] || !v[1]) probs.push('tool missing ' + x.slug);
  }
  console.log((probs.length ? 'FAIL ' : 'ok   ') + lang.padEnd(6) + keys.length + ' strings, ' + tools.length + ' tools' + (probs.length ? ', ' + probs.length + ' problems' : ''));
  probs.slice(0, 30).forEach(p => console.log('       ' + p));
  bad += probs.length;
}
// keys used by the built pages
const pages = ['index.html', 'appshell/index.html', '404.html', 'about/index.html', 'tools/index.html'].concat(tools.map(t => t.slug + '/index.html'));
const used = new Map();
for (const p of pages) {
  let html; try { html = fs.readFileSync(path.join(ROOT, p), 'utf8'); } catch (e) { continue; }
  const re = /data-i18n(-html|-attr)?="([^"]*)"/g; let m;
  while ((m = re.exec(html))) {
    const list = m[1] === '-attr' ? m[2].split(/\s+/).map(x => x.split(':')[1]) : m[2].split(/\s+/);
    list.filter(Boolean).forEach(k => { if (!used.has(k)) used.set(k, p); });
  }
}
const unknown = [...used].filter(([k]) => !(k in en));
const notIn = langs.map(l => [l, [...used.keys()].filter(k => k in en && !(k in L[l]))]).filter(x => x[1].length);
console.log((unknown.length || notIn.length ? 'FAIL ' : 'ok   ') + 'pages  ' + used.size + ' keys used in ' + pages.length + ' pages');
unknown.slice(0, 30).forEach(([k, p]) => console.log('       not in en.json: ' + k + ' (' + p + ')'));
notIn.forEach(([l, ks]) => console.log('       ' + l + ' lacks ' + ks.slice(0, 10).join(', ')));
bad += unknown.length + notIn.reduce((n, x) => n + x[1].length, 0);
console.log(bad ? bad + ' problems' : 'All languages complete.');
process.exit(bad ? 1 : 0);
