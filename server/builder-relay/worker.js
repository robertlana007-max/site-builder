// GetToolNest builder relay: lets the AI Website Generator use Claude without visitors needing a key.
//
// The Anthropic key lives only in a Cloudflare secret named ANTHROPIC_API_KEY, never in this
// file and never in the website.
//
//   POST /generate   body: { system, messages, max_tokens?, output_config? }
//       -> forwards to https://api.anthropic.com/v1/messages with a fixed model, streaming,
//          and streams the answer (server-sent events) straight back.
//   GET  /          -> {"generate": true|false, "fetch": true, "crawl": true}: what this relay can do
//   GET  /fetch?url=https://example.com
//       -> the HTML of a public web page (GET only, http/https, max 2 MB, 10 s), with scripts
//          removed, so the generator can copy its layout and style. Private and local addresses
//          are refused.
//
// Limits: requests only from the GetToolNest origins, a per-IP rate limit, a body size cap and
// a max_tokens cap, so a stranger cannot run up the bill.
//
// NOT TESTED / NOT DEPLOYED: this file was written without a Cloudflare account to run it on.
// Deploy it, try the generator with AI mode and no key, and check the Anthropic usage page.

const ORIGINS = ['https://gettoolnest.xyz', 'https://www.gettoolnest.xyz'];
const MODEL = 'claude-opus-5-5';
const MAX_TOKENS = 64000;            // a full one-file website fits comfortably
const MAX_BODY = 1536 * 1024;        // request body cap: the current site (for edits) or a screenshot
const PER_HOUR = 12;                 // AI builds or edits per IP per hour
const FETCH_PER_HOUR = 40;           // reference page reads per IP per hour
const FETCH_MAX = 2 * 1024 * 1024;   // 2 MB
const FETCH_TIMEOUT = 10000;         // 10 s

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0], 'Vary': 'Origin' };
}
function json(obj, status, req, extra) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...cors(req), ...(extra || {}) } });
}
function err(type, message, status, req, extra) { return json({ type: 'error', error: { type, message } }, status, req, extra); }

// Per-IP rate limit. With a Workers Rate Limiting binding (LIMITER / FETCH_LIMITER in wrangler.toml)
// it is shared across the edge; without one it falls back to a best-effort count in this isolate.
const local = new Map();
async function limited(env, binding, key, perHour) {
  if (env[binding] && env[binding].limit) {
    try { const r = await env[binding].limit({ key }); return !r.success; } catch (e) { /* fall back */ }
  }
  const now = Date.now(), hour = 3600 * 1000;
  const list = (local.get(key) || []).filter((t) => now - t < hour);
  if (list.length >= perHour) { local.set(key, list); return true; }
  list.push(now); local.set(key, list);
  if (local.size > 5000) local.clear();
  return false;
}

// ---------- /generate ----------
async function generate(req, env) {
  if (!env.ANTHROPIC_API_KEY) return err('not_supported_error', 'This relay reads web pages only; AI building is turned off (no ANTHROPIC_API_KEY secret).', 501, req);
  const len = +(req.headers.get('Content-Length') || 0);
  if (len > MAX_BODY) return err('request_too_large', 'The request is too large.', 413, req);
  const raw = await req.text();
  if (raw.length > MAX_BODY) return err('request_too_large', 'The request is too large.', 413, req);
  let b;
  try { b = JSON.parse(raw); } catch (e) { return err('invalid_request_error', 'Body must be JSON.', 400, req); }
  if (!Array.isArray(b.messages) || !b.messages.length || b.messages.length > 6) return err('invalid_request_error', 'Bad messages.', 400, req);

  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  if (await limited(env, 'LIMITER', 'gen:' + ip, PER_HOUR)) return err('rate_limit_error', 'Too many AI builds from this address. Try again later.', 429, req, { 'Retry-After': '600' });

  // Only these fields are passed on; the model, streaming and caps are fixed here.
  const effort = b.output_config && ['low', 'medium', 'high'].includes(b.output_config.effort) ? b.output_config.effort : 'medium';
  const body = {
    model: MODEL,
    max_tokens: Math.min(MAX_TOKENS, Math.max(1024, +b.max_tokens || MAX_TOKENS)),
    stream: true,
    system: typeof b.system === 'string' ? b.system.slice(0, 8000) : undefined,
    messages: b.messages,
    output_config: { effort },
    fallbacks: 'default'
  };
  const up = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2026-10-21',
      'anthropic-beta': 'server-side-fallback-2026-07-01'
    },
    body: JSON.stringify(body)
  });
  const headers = { ...cors(req), 'Content-Type': up.headers.get('Content-Type') || 'text/event-stream', 'Cache-Control': 'no-store' };
  const ra = up.headers.get('retry-after'); if (ra) headers['Retry-After'] = ra;
  // Errors keep their status (401 here means the relay's own key is wrong), success streams through.
  return new Response(up.body, { status: up.status, headers });
}

// ---------- /fetch ----------
function privateHost(h) {
  h = h.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.lan') || h.endsWith('.home.arpa') || !h.includes('.') && !h.includes(':')) return true;
  if (h.includes(':')) return true; // IPv6 literals are not needed for public sites; refuse them all
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (/^[\d.]+$/.test(h) && !m) return true; // odd numeric forms such as 2130706433 or 127.1
  if (m) {
    const [a, b] = [+m[1], +m[2]];
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
  }
  return false;
}
function checkUrl(s) {
  let u;
  try { u = new URL(s); } catch (e) { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  if (u.username || u.password) return null;
  if (u.port && !['80', '443'].includes(u.port)) return null;
  if (privateHost(u.hostname)) return null;
  return u;
}
function stripScripts(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<script\b[^>]*>/gi, '')
    .replace(/<noscript\b[\s\S]*?<\/noscript\s*>/gi, '')
    .replace(/<iframe\b[\s\S]*?<\/iframe\s*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}
// Reads one page with every redirect hop checked again. Throws { status, type, message } on failure.
class ReadError extends Error { constructor(status, type, message) { super(message); this.status = status; this.type = type; } }
const BAD_PATH = /\/(?:login|log-in|signin|sign-in|signup|sign-up|register|auth|oauth|account|accounts|my-account|cart|basket|bag|checkout|payment|pay|wallet|admin|wp-admin|wp-login|logout|password|reset)(?:\/|$|\.|-)/i;
function badTarget(u) {
  return /(?:^|\.)(?:login|signin|accounts?|auth|secure|bank|pay|checkout|wallet)\b/i.test(u.hostname) || BAD_PATH.test(u.pathname + '/');
}
async function fetchText(u, opts) {
  const { signal, max = FETCH_MAX, accept = 'text/html,application/xhtml+xml', want = /text\/html|application\/xhtml/i } = opts;
  let res;
  for (let hop = 0; ; hop++) { // follow redirects by hand so every hop is checked
    if (hop > 4) throw new ReadError(502, 'api_error', 'Too many redirects.');
    res = await fetch(u.toString(), { method: 'GET', redirect: 'manual', signal, headers: { 'User-Agent': 'GetToolNest-reference-reader/1.1', 'Accept': accept } });
    const loc = res.headers.get('Location');
    if (res.status >= 300 && res.status < 400 && loc) {
      const next = checkUrl(new URL(loc, u).toString());
      if (!next || badTarget(next)) throw new ReadError(400, 'invalid_request_error', 'The page redirects to an address that is not allowed.');
      u = next; continue;
    }
    break;
  }
  if (!res.ok) throw new ReadError(502, 'api_error', 'The page answered with status ' + res.status + '.');
  if (!want.test(res.headers.get('Content-Type') || '')) throw new ReadError(415, 'invalid_request_error', 'That address is not a web page.');
  if (+(res.headers.get('Content-Length') || 0) > max) throw new ReadError(413, 'request_too_large', 'The page is larger than ' + Math.round(max / 1048576) + ' MB.');
  const reader = res.body.getReader(), chunks = []; let size = 0;
  for (;;) {
    const r = await reader.read(); if (r.done) break;
    size += r.value.length;
    if (size > max) { try { reader.cancel(); } catch (e) {} throw new ReadError(413, 'request_too_large', 'The page is larger than ' + Math.round(max / 1048576) + ' MB.'); }
    chunks.push(r.value);
  }
  const all = new Uint8Array(size); let at = 0; for (const c of chunks) { all.set(c, at); at += c.length; }
  return { text: new TextDecoder('utf-8', { fatal: false }).decode(all), url: u };
}
function ipOf(req) { return req.headers.get('CF-Connecting-IP') || 'unknown'; }
function startUrl(req, url) {
  const u = checkUrl(url.searchParams.get('url') || '');
  if (!u) return err('invalid_request_error', 'Give a public http or https address.', 400, req);
  if (badTarget(u)) return err('invalid_request_error', 'Sign-in, bank and payment pages cannot be used as a reference.', 400, req);
  return u;
}

async function readPage(req, env, url) {
  if (await limited(env, 'FETCH_LIMITER', 'fetch:' + ipOf(req), FETCH_PER_HOUR)) return err('rate_limit_error', 'Too many page reads from this address. Try again later.', 429, req, { 'Retry-After': '600' });
  const u = startUrl(req, url); if (u instanceof Response) return u;
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), FETCH_TIMEOUT);
  try {
    const r = await fetchText(u, { signal: ctl.signal });
    return new Response(stripScripts(r.text), { status: 200, headers: { ...cors(req), 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Final-Url': r.url.toString() } });
  } catch (e) {
    if (e instanceof ReadError) return err(e.type, e.message, e.status, req);
    return err('api_error', e && e.name === 'AbortError' ? 'The page took longer than 10 seconds.' : 'The page could not be read.', 504, req);
  } finally { clearTimeout(timer); }
}

// ---------- /crawl ----------
// Reads the home page, then same-site links found in its <nav>, <header> and <footer> (breadth-first,
// those pages' menus too), up to CRAWL_PAGES pages. Returns the structure and style of each page,
// never its scripts. The answer is streamed as newline-separated JSON:
//   {"type":"progress","done":3,"total":9,"url":"…"}   (one per page read)
//   {"type":"result","site":{…},"pages":[…]}           (last line; or {"type":"error",…})
const CRAWL_PAGES = 12, CRAWL_TIMEOUT = 25000, CRAWL_CONCURRENCY = 4, CRAWL_PER_HOUR = 10;
const CSS_FILES = 4, CSS_MAX = 512 * 1024, HOME_HTML_MAX = 400 * 1024;
// The order and number of pages of each kind a crawl prefers (the first round takes one of each).
const KIND_ORDER = ['about', 'products', 'contact', 'product', 'services', 'pricing', 'blog', 'faq', 'gallery', 'reviews', 'policy', 'careers', 'blog-post', 'page'];
const KIND_CAP = { products: 2, policy: 4, page: 2 };
const FILE_EXT = /\.(?:pdf|jpe?g|png|gif|webp|avif|svg|ico|bmp|tiff?|zip|rar|7z|gz|tar|mp[34]|m4a|wav|ogg|webm|mov|avi|docx?|xlsx?|pptx?|csv|txt|xml|json|rss|atom|css|js|woff2?|ttf|eot|exe|dmg|apk|ics)$/i;

function decodeEntities(s) {
  return s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos|nbsp|#39));/gi, (m, d, h, n) => d ? String.fromCodePoint(+d) : h ? String.fromCodePoint(parseInt(h, 16)) : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" })[n.toLowerCase()] || m);
}
function textOf(html) { return decodeEntities(html.replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(); }
function attr(tag, name) { const m = new RegExp('\\s' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag); return m ? decodeEntities(m[1] ?? m[2] ?? m[3] ?? '') : ''; }
function baseDomain(h) { h = h.toLowerCase().replace(/^www\./, ''); const p = h.split('.'); return p.length > 2 && /^(?:co|com|org|net|ac|gov|edu)$/.test(p[p.length - 2]) && p[p.length - 1].length === 2 ? p.slice(-3).join('.') : p.slice(-2).join('.'); }
function sameSite(u, home) { return u.hostname.replace(/^www\./, '') === home.hostname.replace(/^www\./, ''); }
function normUrl(u) { const c = new URL(u.toString()); c.hash = ''; if (c.pathname.length > 1) c.pathname = c.pathname.replace(/\/+$/, ''); c.hostname = c.hostname.toLowerCase(); return c.toString(); }
// Links in the site's menus. Falls back to every link when a page has no nav/header/footer.
function menuLinks(html, base) {
  const blocks = []; const rx = /<(nav|header|footer)\b[\s\S]*?<\/\1\s*>/gi; let m;
  while ((m = rx.exec(html))) blocks.push({ where: m[1].toLowerCase(), html: m[0] });
  const scan = blocks.length ? blocks : [{ where: 'body', html }];
  const out = [];
  for (const b of scan) {
    const arx = /<a\b[^>]*>([\s\S]*?)<\/a\s*>/gi; let a;
    while ((a = arx.exec(b.html))) {
      const href = attr(a[0].slice(0, a[0].indexOf('>') + 1), 'href'); if (!href || /^(?:#|mailto:|tel:|javascript:|data:|sms:|whatsapp:)/i.test(href.trim())) continue;
      let u; try { u = new URL(href.trim(), base); } catch (e) { continue; }
      out.push({ u, label: textOf(a[1]).slice(0, 60) || attr(a[0], 'aria-label').slice(0, 60) || attr(a[0], 'title').slice(0, 60), where: b.where });
    }
  }
  return out;
}
function crawlable(u, home) {
  if (/\/(?:search|tracking|track-my-order|order-status|wishlist|compare)(?:\/|$)/i.test(u.pathname)) return false;
  return (u.protocol === 'https:' || u.protocol === 'http:') && sameSite(u, home) && !u.search && !FILE_EXT.test(u.pathname) && !badTarget(u) && !!checkUrl(u.toString());
}
const KIND_RULES = [
  ['policy', /privacy|terms|conditions|refund|returns?(?:-policy)?\b|shipping|delivery-(?:info|policy)|payment-policy|cookie|legal|policies|disclaimer|imprint|impressum|gdpr|accessibility/],
  ['product', /\/products?\/[^/]+$|\/p\/[^/]+$|\/item\/[^/]+$|\/shop\/[^/]+\/[^/]+$/],
  ['products', /\/(?:collections?|shop|store|products?|catalog(?:ue)?|categories|category|range|menu)(?:\/|$)/],
  ['blog-post', /\/blogs\/[^/]+\/[^/]+$|\/(?:blog|news|journal|articles?|posts?|stories)\/[^/]+$/],
  ['blog', /\/(?:blogs?|news|journal|articles?|posts?|stories|insights|press)(?:\/|$)/],
  ['about', /\/(?:about|about-us|our-story|story|who-we-are|company|team|mission|history)(?:\/|$)/],
  ['contact', /\/(?:contact|contact-us|get-in-touch|enquir|inquir|find-us|locations?|stores?|visit)/],
  ['faq', /\/(?:faqs?|help|support|questions)(?:\/|$)/],
  ['services', /\/(?:services?|solutions|what-we-do|treatments|classes|courses|programs?)(?:\/|$)/],
  ['pricing', /\/(?:pricing|prices|plans|packages|rates)(?:\/|$)/],
  ['gallery', /\/(?:gallery|portfolio|work|projects|lookbook|photos)(?:\/|$)/],
  ['careers', /\/(?:careers|jobs|join-us|vacancies|work-with-us)(?:\/|$)/],
  ['reviews', /\/(?:reviews|testimonials)(?:\/|$)/]
];
function classify(u, title, h1, isHome) {
  if (isHome) return 'home';
  const p = u.pathname.toLowerCase();
  for (const [k, rx] of KIND_RULES) if (rx.test(p)) return k;
  const t = (title + ' ' + h1).toLowerCase();
  if (/privacy|terms|refund|return policy|shipping|cookie/.test(t)) return 'policy';
  if (/about|our story/.test(t)) return 'about';
  if (/contact|get in touch/.test(t)) return 'contact';
  if (/faq|frequently asked/.test(t)) return 'faq';
  if (/blog|news|journal/.test(t)) return 'blog';
  return 'page';
}
const SEC_WORDS = [
  ['announcement', /announcement|promo-bar|top-bar|topbar|ticker|marquee/], ['hero', /hero|banner|slideshow|masthead|jumbotron|splash|carousel|cover/],
  ['products', /product|collection|featured-collection|shop|catalog|grid--product|card-product/], ['testimonials', /testimonial|review|quote/],
  ['newsletter', /newsletter|subscribe|signup|sign-up|email-capture/], ['faq', /faq|accordion|collapsible/], ['gallery', /gallery|lookbook|instagram|masonry/],
  ['features', /feature|benefit|icon-?with-?text|usp|value-prop|multicolumn/], ['image-text', /image-with-text|media-with-text|split|image-text/],
  ['logos', /logo-?list|logos|partners|brands|clients|as-seen/], ['video', /video/], ['team', /team|staff|people/], ['pricing', /pricing|plans/],
  ['stats', /stats|counter|numbers/], ['blog', /blog|article|news/], ['contact', /contact|map|location/], ['cta', /cta|call-to-action/], ['text', /rich-?text|text-block|about|story/]
];
// Section order: top-level <section> elements and Shopify/WordPress style section wrappers, with their first heading.
// A wrapper whose only content is another section (no heading or text between them) is merged into it.
function sectionsOf(html) {
  const body = (/<body\b[\s\S]*$/i.exec(html) || [html])[0];
  const starts = []; const rx = /<(section|header|footer|main|article|aside|div)\b([^>]*)>/gi; let m;
  while ((m = rx.exec(body)) && starts.length < 80) {
    const tag = m[1].toLowerCase();
    const cls = (attr(m[0], 'class') + ' ' + attr(m[0], 'id') + ' ' + attr(m[0], 'data-section-type')).toLowerCase();
    const isSec = tag === 'section' || tag === 'header' || tag === 'footer' || /shopify-section|wp-block-cover|wp-block-group|elementor-section|(?:^|\s)section(?:\s|$|-)/.test(cls);
    if (!isSec || /shopify-section-group|section__inner/.test(cls)) continue;
    const words0 = cls.replace(/shopify-section-group-[\w-]*/g, ' ');
    let kind = tag === 'footer' || /(?:^|\s)(?:site-|page-|main-)?footer(?:\s|$)/.test(words0) ? 'footer' : tag === 'header' || /(?:^|\s)(?:site-|page-|main-)?header(?:\s|$)/.test(words0) ? 'header' : '';
    const words = cls.replace(/shopify-section[\w-]*|elementor-section[\w-]*|wp-block-[\w-]*/g, ' ');
    if (!kind) for (const [k, w] of SEC_WORDS) if (w.test(words)) { kind = k; break; }
    starts.push({ at: m.index, end: m.index + m[0].length, kind });
  }
  const out = []; let carry = '';
  for (let i = 0; i < starts.length; i++) {
    const s = starts[i], next = starts[i + 1];
    const own = body.slice(s.end, next ? next.at : Math.min(body.length, s.end + 6000));
    const hm = /<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1\s*>/i.exec(own);
    const heading = hm ? textOf(hm[2]).slice(0, 90) : '';
    let kind = s.kind || carry;
    if (next && !heading && textOf(own).length < 20 && s.kind !== 'header' && s.kind !== 'footer') { carry = kind; continue; } // just a wrapper
    carry = '';
    if (!kind) { if (!heading && textOf(own).length < 200) continue; kind = 'content'; }
    const prev = out[out.length - 1];
    if (prev && prev.kind === kind && (prev.heading === heading || kind === 'footer' || kind === 'header')) continue;
    out.push({ kind, heading });
    if (out.length >= 40) break;
  }
  return out;
}
function outlineOf(html) {
  const out = []; const rx = /<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi; let m;
  while ((m = rx.exec(html)) && out.length < 40) { const t = textOf(m[2]).slice(0, 120); if (t) out.push({ level: +m[1], text: t }); }
  return out;
}
// Colours and fonts from CSS text, most used first.
function styleOf(css) {
  const colors = new Map(), fonts = new Map(), vars = {};
  const add = (map, k, n) => map.set(k, (map.get(k) || 0) + (n || 1));
  const vrx = /(--[\w-]*(?:color|colour|bg|background|accent|primary|secondary|brand|text|foreground|button)[\w-]*)\s*:\s*([^;}{]+)/gi; let m;
  while ((m = vrx.exec(css)) && Object.keys(vars).length < 40) { const v = m[2].trim(); if (/^#|^rgb|^hsl|^\d+\s*,\s*\d+\s*,\s*\d+$|^oklch/.test(v) && !(m[1] in vars)) vars[m[1]] = v.slice(0, 40); }
  const crx = /#([0-9a-f]{3,8})\b|rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})/gi;
  while ((m = crx.exec(css))) {
    let hex;
    if (m[1]) { let h = m[1].toLowerCase(); if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split('').map((c) => c + c).join(''); else if (h.length === 8) h = h.slice(0, 6); else if (h.length !== 6) continue; hex = '#' + h; }
    else hex = '#' + [m[2], m[3], m[4]].map((n) => Math.min(255, +n).toString(16).padStart(2, '0')).join('');
    add(colors, hex);
  }
  const frx = /font-family\s*:\s*([^;}{]+)/gi;
  while ((m = frx.exec(css))) { const f = m[1].split(',')[0].replace(/["']/g, '').replace(/!important/i, '').trim(); if (f && !/^var\(|^inherit$|^initial$|^unset$|^-apple-system$|^system-ui$/i.test(f) && f.length < 50) add(fonts, f); }
  const top = (map, n) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map((e) => e[0]);
  return { colors: top(colors, 12), fonts: top(fonts, 6), vars };
}
function inlineCss(html) {
  let css = ''; const rx = /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi; let m;
  while ((m = rx.exec(html)) && css.length < 300000) css += m[1] + '\n';
  const srx = /\sstyle\s*=\s*"([^"]*)"/gi; let n = 0;
  while ((m = srx.exec(html)) && n++ < 400) css += '{' + decodeEntities(m[1]) + '}\n';
  return css;
}
function cssLinks(html, base, home) {
  const out = []; const rx = /<link\b[^>]*>/gi; let m;
  while ((m = rx.exec(html))) {
    if (!/stylesheet/i.test(attr(m[0], 'rel'))) continue;
    let u; try { u = new URL(attr(m[0], 'href'), base); } catch (e) { continue; }
    const h = u.hostname.toLowerCase();
    if (u.protocol === 'https:' || u.protocol === 'http:') {
      if (h === 'fonts.googleapis.com') { out.push({ google: u.searchParams.getAll('family').map((f) => f.split(':')[0].replace(/\+/g, ' ')) }); continue; }
      if ((sameSite(u, home) || baseDomain(h) === baseDomain(home.hostname)) && checkUrl(u.toString())) out.push({ u });
    }
  }
  return out;
}
function analyse(html, u, isHome) {
  const title = textOf((/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(html) || ['', ''])[1]).slice(0, 140);
  const outline = outlineOf(html);
  const h1 = (outline.find((h) => h.level === 1) || outline[0] || { text: '' }).text;
  const desc = attr((/<meta\b[^>]*name\s*=\s*["']description["'][^>]*>/i.exec(html) || [''])[0], 'content').slice(0, 300);
  const st = styleOf(inlineCss(html));
  const sections = sectionsOf(html);
  if (!sections.some((s) => !/^(?:announcement|header|footer)$/.test(s.kind))) sections.splice(Math.max(0, sections.findIndex((s) => s.kind === 'footer')) || sections.length, 0, { kind: 'content', heading: h1 });
  return { url: u.toString(), path: u.pathname, title, description: desc, kind: classify(u, title, h1, isHome), outline, sections, colors: st.colors, fonts: st.fonts, vars: st.vars, words: textOf((/<body\b[\s\S]*$/i.exec(html) || [html])[0]).split(' ').length };
}

async function crawl(req, env, url) {
  // A crawl counts as several page reads.
  if (await limited(env, 'CRAWL_LIMITER', 'crawl:' + ipOf(req), CRAWL_PER_HOUR)) return err('rate_limit_error', 'Too many site reads from this address. Try again later.', 429, req, { 'Retry-After': '600' });
  const start = startUrl(req, url); if (start instanceof Response) return start;
  const max = Math.max(1, Math.min(CRAWL_PAGES, +url.searchParams.get('max') || CRAWL_PAGES));
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), CRAWL_TIMEOUT), t0 = Date.now();
  const { readable, writable } = new TransformStream();
  const w = writable.getWriter(), enc = new TextEncoder();
  const send = (o) => w.write(enc.encode(JSON.stringify(o) + '\n')).catch(() => {});

  (async () => {
    let home = start;
    const cands = [], picks = {};
    const seen = new Set(), pages = [], skipped = [], navLabels = [], footerLabels = [], cssQueue = [], google = new Set();
    let homeHtml = '';
    const queue = [{ u: start, depth: 0, label: '' }]; seen.add(normUrl(start));
    let total = 1, done = 0, running = 0;
    const readOne = async (job) => {
      try {
        const r = await fetchText(job.u, { signal: ctl.signal });
        if (job.depth === 0) { home = r.url; seen.add(normUrl(r.url)); }
        else if (!sameSite(r.url, home)) throw new ReadError(400, 'invalid_request_error', 'Redirected off the site.');
        const html = r.text, isHome = job.depth === 0;
        const page = analyse(html, r.url, isHome); page.label = job.label; page.depth = job.depth;
        for (const c of cssLinks(html, r.url, home)) {
          if (c.google) c.google.forEach((f) => google.add(f));
          else if (!cssQueue.some((x) => x.toString() === c.u.toString())) cssQueue.push(c.u);
        }
        if (isHome) homeHtml = stripScripts(html).slice(0, HOME_HTML_MAX);
        const links = menuLinks(html, r.url);
        page.nav = [];
        for (const l of links) {
          if (l.label && !page.nav.includes(l.label) && l.where !== 'footer' && page.nav.length < 30) page.nav.push(l.label);
          if (isHome && l.label) { const list = l.where === 'footer' ? footerLabels : navLabels; if (!list.some((x) => x.label === l.label) && list.length < 40) list.push({ label: l.label, url: crawlable(l.u, home) ? normUrl(l.u) : '' }); }
          if (!crawlable(l.u, home)) continue;
          const key = normUrl(l.u);
          if (seen.has(key)) continue;
          seen.add(key);
          cands.push({ u: new URL(key), depth: job.depth + 1, label: l.label, kind: classify(new URL(key), l.label, '', false), at: cands.length });
        }
        // Choose the next pages for variety: one or two of each kind before more of the same.
        const left = max - total;
        if (left > 0 && cands.length) {
          const picked = [];
          for (let round = 0; round < 3 && picked.length < left; round++) {
            for (const kind of KIND_ORDER) {
              const used = picks[kind] || 0;
              const limit = round === 0 ? 1 : round === 1 ? (KIND_CAP[kind] || 1) : Infinity; // one of each, then up to the cap, then anything
              if (used >= limit) continue;
              const c = cands.find((x) => x.kind === kind && !x.taken);
              if (!c) continue;
              c.taken = true; picks[kind] = used + 1; picked.push(c);
              if (picked.length >= left) break;
            }
          }
          picked.sort((a, b) => a.at - b.at);
          for (const c of picked) { total++; queue.push(c); }
        }
        cands.filter((c) => !c.taken).forEach((c) => { if (skipped.length < 40 && !skipped.includes(c.u.toString())) skipped.push(c.u.toString()); });
        cands.length = 0;
        pages.push(page);
      } catch (e) {
        if (job.depth === 0) throw e;
        skipped.push(normUrl(job.u));
      } finally {
        done++;
        send({ type: 'progress', done, total, url: job.u.toString() });
      }
    };
    try {
      // The home page first (its menus fill the queue), then breadth-first with CRAWL_CONCURRENCY at a time.
      await readOne(queue.shift());
      await new Promise((resolve) => {
        const pump = () => {
          if (ctl.signal.aborted) { queue.length = 0; }
          while (running < CRAWL_CONCURRENCY && queue.length) {
            const job = queue.shift(); running++;
            readOne(job).finally(() => { running--; pump(); });
          }
          if (!running && !queue.length) resolve();
        };
        pump();
      });
      // Site-wide colours and fonts from the linked same-site stylesheets (capped).
      let css = '';
      for (const cu of cssQueue.slice(0, CSS_FILES)) {
        if (ctl.signal.aborted) break;
        try { css += (await fetchText(cu, { signal: ctl.signal, max: CSS_MAX, accept: 'text/css,*/*;q=0.1', want: /text\/css|text\/plain|octet-stream|^$/i })).text + '\n'; } catch (e) { /* skip */ }
      }
      const homePage = pages.find((p) => p.depth === 0) || pages[0];
      const st = styleOf(css + inlineCss(homeHtml));
      const order = { home: 0 }; pages.sort((a, b) => a.depth - b.depth || (order[a.kind] ?? 1) - (order[b.kind] ?? 1));
      pages.forEach((p) => { delete p.depth; });
      await send({
        type: 'result',
        site: { url: home.toString(), title: homePage ? homePage.title : '', nav: navLabels, footer: footerLabels, colors: st.colors, fonts: [...google, ...st.fonts].filter((f, i, a) => a.indexOf(f) === i).slice(0, 8), vars: st.vars, ms: Date.now() - t0, timedOut: ctl.signal.aborted },
        pages, skipped, homeHtml
      });
    } catch (e) {
      const status = e instanceof ReadError ? e.status : 504;
      const message = e instanceof ReadError ? e.message : e && e.name === 'AbortError' ? 'The site took longer than 25 seconds.' : 'The site could not be read.';
      await send({ type: 'error', status, error: { type: e instanceof ReadError ? e.type : 'api_error', message } });
    } finally {
      clearTimeout(timer);
      try { await w.close(); } catch (e) {}
    }
  })();

  return new Response(readable, { status: 200, headers: { ...cors(req), 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors(req), 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' } });
    const routes = ['/generate', '/fetch', '/crawl'];
    const origin = req.headers.get('Origin') || '';
    if (routes.includes(url.pathname) && !ORIGINS.includes(origin)) return err('permission_error', 'Requests are accepted only from GetToolNest.', 403, req);
    if (url.pathname === '/generate') {
      if (req.method !== 'POST') return err('invalid_request_error', 'Use POST.', 405, req);
      return generate(req, env);
    }
    if (url.pathname === '/fetch' || url.pathname === '/crawl') {
      if (req.method !== 'GET') return err('invalid_request_error', 'Use GET.', 405, req);
      return url.pathname === '/fetch' ? readPage(req, env, url) : crawl(req, env, url);
    }
    // GET / tells the tool what this relay can do (AI building only when the secret is set).
    return json({ name: 'GetToolNest builder relay', generate: !!env.ANTHROPIC_API_KEY, fetch: true, crawl: true, maxPages: CRAWL_PAGES }, 200, req, { 'Cache-Control': 'no-store' });
  }
};
