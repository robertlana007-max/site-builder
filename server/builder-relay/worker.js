// GetToolNest builder relay: lets the AI Website Generator use Claude without visitors needing a key.
//
// The Anthropic key lives only in a Cloudflare secret named ANTHROPIC_API_KEY, never in this
// file and never in the website.
//
//   POST /generate   body: { system, messages, max_tokens?, output_config? }
//       -> forwards to https://api.anthropic.com/v1/messages with a fixed model, streaming,
//          and streams the answer (server-sent events) straight back.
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
  if (!env.ANTHROPIC_API_KEY) return err('api_error', 'The relay has no ANTHROPIC_API_KEY secret yet.', 500, req);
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
async function readPage(req, env, url) {
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  if (await limited(env, 'FETCH_LIMITER', 'fetch:' + ip, FETCH_PER_HOUR)) return err('rate_limit_error', 'Too many page reads from this address. Try again later.', 429, req, { 'Retry-After': '600' });
  let u = checkUrl(url.searchParams.get('url') || '');
  if (!u) return err('invalid_request_error', 'Give a public http or https address.', 400, req);
  if (/(?:^|\.)(?:login|signin|accounts?|auth|secure|bank|pay|checkout|wallet)\b/i.test(u.hostname) || /\/(?:login|signin|sign-in|auth|checkout|payment|wallet)\b/i.test(u.pathname)) return err('invalid_request_error', 'Sign-in, bank and payment pages cannot be used as a reference.', 400, req);

  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), FETCH_TIMEOUT);
  try {
    let res;
    for (let hop = 0; hop < 4; hop++) { // follow redirects by hand so every hop is checked
      res = await fetch(u.toString(), { method: 'GET', redirect: 'manual', signal: ctl.signal, headers: { 'User-Agent': 'GetToolNest-reference-reader/1.0', 'Accept': 'text/html,application/xhtml+xml' } });
      if (res.status >= 300 && res.status < 400 && res.headers.get('Location')) {
        u = checkUrl(new URL(res.headers.get('Location'), u).toString());
        if (!u) return err('invalid_request_error', 'The page redirects to an address that is not allowed.', 400, req);
        continue;
      }
      break;
    }
    if (!res.ok) return err('api_error', 'The page answered with status ' + res.status + '.', 502, req);
    const type = res.headers.get('Content-Type') || '';
    if (!/text\/html|application\/xhtml/i.test(type)) return err('invalid_request_error', 'That address is not a web page.', 415, req);
    if (+(res.headers.get('Content-Length') || 0) > FETCH_MAX) return err('request_too_large', 'The page is larger than 2 MB.', 413, req);
    const reader = res.body.getReader(), chunks = []; let size = 0;
    for (;;) {
      const r = await reader.read(); if (r.done) break;
      size += r.value.length;
      if (size > FETCH_MAX) { try { reader.cancel(); } catch (e) {} return err('request_too_large', 'The page is larger than 2 MB.', 413, req); }
      chunks.push(r.value);
    }
    const all = new Uint8Array(size); let at = 0; for (const c of chunks) { all.set(c, at); at += c.length; }
    const html = stripScripts(new TextDecoder('utf-8', { fatal: false }).decode(all));
    return new Response(html, { status: 200, headers: { ...cors(req), 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch (e) {
    return err('api_error', e && e.name === 'AbortError' ? 'The page took longer than 10 seconds.' : 'The page could not be read.', 504, req);
  } finally { clearTimeout(timer); }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors(req), 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400' } });
    const origin = req.headers.get('Origin') || '';
    if ((url.pathname === '/generate' || url.pathname === '/fetch') && !ORIGINS.includes(origin)) return err('permission_error', 'Requests are accepted only from GetToolNest.', 403, req);
    if (url.pathname === '/generate') {
      if (req.method !== 'POST') return err('invalid_request_error', 'Use POST.', 405, req);
      return generate(req, env);
    }
    if (url.pathname === '/fetch') {
      if (req.method !== 'GET') return err('invalid_request_error', 'Use GET.', 405, req);
      return readPage(req, env, url);
    }
    return new Response('GetToolNest builder relay', { headers: cors(req) });
  }
};
