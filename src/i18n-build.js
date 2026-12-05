// [i18n] The site's own interface in other languages. Called once from build.js.
// src/i18n/en.json            key -> English text of the site chrome (header, menus, Settings, home page, footer, app shell...)
// src/i18n/<lang>.json        key -> the same text in that language
// src/i18n/tools/<lang>.json  slug -> [tool name, one-line card text]
// The static HTML stays English (good for search engines). annotate() marks the English chrome in the templates with
// data-i18n keys, and assets/i18n.js swaps the text in the browser when the visitor chose a language that has a file.
// Text made by scripts (toasts, the sign-in dialog, My space, the app shell...) is matched by its English wording.
// Placeholders: {n} is a number, any other {name} is free text (a tool name, a search...). Tool pages, guides and
// other page contents are left to Google Translate.
const fs = require('fs');
const path = require('path');

// The languages with our own translation. [code used by the language menu and Google, English name]
const LANGS = [['es', 'Spanish'], ['fr', 'French'], ['de', 'German'], ['pt', 'Portuguese'], ['ar', 'Arabic'], ['hi', 'Hindi'], ['ur', 'Urdu'], ['bn', 'Bengali'], ['id', 'Indonesian'], ['ru', 'Russian'], ['tr', 'Turkish'], ['zh-CN', 'Chinese (Simplified)'], ['ja', 'Japanese'], ['ko', 'Korean'], ['vi', 'Vietnamese']];

const decode = s => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: '\u00a0' })[e]);
const norm = s => decode(s).replace(/\s+/g, ' ').trim();
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// "Search {n} tools…" -> /^Search (\d[\d,.]*) tools…$/
const patternOf = en => new RegExp('^' + en.split(/(\{[a-z]+\})/).map(p => p === '{n}' ? '(\\d[\\d,.]*)' : /^\{[a-z]+\}$/.test(p) ? '(.+?)' : reEsc(p)).join('') + '$');
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'svg', 'textarea', 'code', 'kbd', 'pre', 'noscript', 'title']);
const ATTRS = ['placeholder', 'aria-label', 'title'];

module.exports = function ({ ROOT, tools, write, assetV, ALL = [] }) {
  const dir = path.join(ROOT, 'src', 'i18n');
  const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const EN = read('en.json');
  const exact = new Map(), pats = [], html = new Map();
  for (const [k, v] of Object.entries(EN)) {
    if (k.startsWith('_')) continue;
    if (/<[a-z]/i.test(v)) html.set(v.replace(/\s+/g, ' ').trim(), k);
    else if (/\{[a-z]+\}/.test(v)) pats.push([patternOf(v), k]);
    else if (!exact.has(v)) exact.set(v, k);
  }
  const keyOf = s => exact.get(s) || (pats.find(([re]) => re.test(s)) || [])[1];

  // ---------- build: one file per language, published as assets/i18n/<lang>.json ----------
  const ver = {};
  for (const [code] of LANGS) {
    if (!fs.existsSync(path.join(dir, code + '.json'))) continue;
    const S = read(code + '.json'), T = fs.existsSync(path.join(dir, 'tools', code + '.json')) ? read('tools/' + code + '.json') : {};
    const s = {}, t = {};
    for (const k of Object.keys(EN)) if (!k.startsWith('_') && typeof S[k] === 'string' && S[k]) s[k] = S[k];
    for (const x of tools) if (Array.isArray(T[x.slug]) && T[x.slug][0]) t[x.slug] = [T[x.slug][0], T[x.slug][1] || ''];
    const body = JSON.stringify({ lang: code, en: Object.fromEntries(Object.entries(EN).filter(([k]) => !k.startsWith('_'))), s, t });
    write('assets/i18n/' + code + '.json', body + '\n');
    ver[code] = require('crypto').createHash('md5').update(body).digest('hex').slice(0, 8);
  }

  // ---------- annotate: add data-i18n keys to the English chrome of a built page ----------
  // Text between <!--i18n:off--> and <!--i18n:on--> (a tool's own body) is left alone.
  function annotate(src) {
    const out = [], stack = [];
    const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|[^<]+|</g;
    let m, off = 0, raw = null;
    while ((m = re.exec(src))) {
      const tok = m[0];
      if (raw) { // inside <script>, <style>, <svg>...: copy until it closes
        out.push(tok);
        if (tok[0] === '<' && tok[1] === '/' && m[1] && m[1].toLowerCase() === raw) { raw = null; stack.pop(); }
        continue;
      }
      if (tok.startsWith('<!--')) { if (tok === '<!--i18n:off-->') off++; else if (tok === '<!--i18n:on-->') off--; out.push(tok); continue; }
      if (tok[0] === '<' && m[1]) {
        const name = m[1].toLowerCase();
        if (tok[1] === '/') { // closing tag
          let i = stack.length - 1; while (i >= 0 && stack[i].name !== name) i--;
          if (i >= 0) {
            const el = stack[i];
            if (!off && !el.skip && el.depth0) {
              const inner = src.slice(el.end, m.index).replace(/\s+/g, ' ').trim();
              const k = html.get(inner);
              if (k) { el.htmlKey = k; for (let j = el.outAt + 1; j < out.length; j++) if (typeof out[j] === 'object') out[j].dead = true; }
            }
            stack.length = i;
          }
          out.push(tok); continue;
        }
        const attrs = m[2] || '';
        const el = { name, keys: [], attrKeys: [], outAt: out.length, end: m.index + tok.length, depth0: true, tag: tok,
          skip: /\btranslate="no"|\bdata-i18n-skip\b|\bid="langMenu"|class="[^"]*\blogo\b/.test(attrs) || (stack.length && stack[stack.length - 1].skip) };
        if (!off && !el.skip) for (const a of ATTRS) {
          const am = attrs.match(new RegExp('\\s' + a + '="([^"]*)"'));
          const k = am && keyOf(norm(am[1]));
          if (k) el.attrKeys.push(a + ':' + k);
        }
        out.push(el);
        if (VOID.has(name) || m[3]) { el.closed = true; continue; }
        stack.push(el);
        if (RAW.has(name)) raw = name;
        continue;
      }
      // text
      const parent = stack[stack.length - 1];
      const s = norm(tok);
      if (s && parent && !off && !parent.skip) { const k = keyOf(s); if (k && !parent.keys.includes(k)) parent.keys.push(k); }
      out.push(tok);
    }
    return out.map(x => {
      if (typeof x === 'string') return x;
      let add = '';
      if (!x.dead && x.htmlKey) add += ` data-i18n-html="${x.htmlKey}"`;
      else if (!x.dead && x.keys.length) add += ` data-i18n="${x.keys.join(' ')}"`;
      if (x.attrKeys.length) add += ` data-i18n-attr="${x.attrKeys.join(' ')}"`;
      return add ? x.tag.replace(/\s*(\/?)>$/, add + '$1>') : x.tag;
    }).join('');
  }

  const v = assetV('assets/i18n.js');
  const tag = (rel, names) => `<script src="${rel}assets/i18n.js?v=${v}" data-v='${JSON.stringify(ver)}' data-css="${assetV('assets/i18n.css')}"${names ? ` data-names='${JSON.stringify(ALL).replace(/'/g, '&#39;')}'` : ''}></script>`;
  return {
    LANGS, annotate, tag, ver,
    shell: ['assets/i18n.js', 'assets/i18n.css'],
    files: Object.keys(ver).map(c => `/assets/i18n/${c}.json?v=${ver[c]}`),
    // service worker: a page asks to keep its chosen language file offline
    sw: `self.addEventListener('message', e => { const u = e.data && e.data.i18n; if (typeof u === 'string' && /^\\/[\\w\\/.-]*assets\\/i18n\\/[\\w-]+\\.json\\?v=\\w+$/.test(u)) e.waitUntil(caches.open('gtn-' + VERSION).then(c => c.match(u).then(h => h || c.add(u)))); });\n`
  };
};
