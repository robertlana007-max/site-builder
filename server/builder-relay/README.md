# Builder relay – setup

A small Cloudflare Worker for the **AI Website Generator**. It does two separate jobs, and you can turn on only the first:

1. **Reads reference websites** (free, no AI key needed). Browsers are not allowed to read most other websites (CORS), so the "Reference website → Web address" box needs this relay to read one page (`/fetch`) or a whole site (`/crawl`).
2. **AI building without a visitor key** (optional, billed to your Anthropic key). Only when the `ANTHROPIC_API_KEY` secret is set.

Without the relay the tool still works: the free built-in engine runs in the browser, references can be given as screenshots or pasted HTML, and visitors can paste their own key in "AI mode".

## Endpoints

- `GET /` returns what this relay can do, for example `{"generate": false, "fetch": true, "crawl": true, "maxPages": 12}`. The tool reads it to decide whether to offer AI building through the relay.
- `GET /fetch?url=…` reads one public page: GET only, http/https, ports 80/443, no private, local or numeric-trick addresses (every redirect is checked again), at most 2 MB, 10 second timeout, HTML only. Scripts, iframes, `<noscript>` and `on…=` handlers are stripped. Sign-in, bank and payment addresses are refused.
- `GET /crawl?url=…[&max=12]` reads a whole site, with the same per-page rules:
  - the home page first, then same-site links from its `<nav>`, `<header>` and `<footer>` (and those pages' menus), breadth-first, up to 12 pages, 4 at a time, 25 seconds in total;
  - pages are picked for variety (one about, products, contact, product, services, pricing, blog, FAQ, gallery, policy… page before a second of any kind), so a big shop menu does not fill all 12 slots with collections;
  - skipped: other sites, files (PDF, images, ZIP…), query-string variants, and login, account, cart, checkout, search, admin and password pages;
  - colours and fonts also come from up to 4 linked same-site stylesheets (512 KB each) and Google Fonts links.
  The answer streams as newline-separated JSON so the tool can show "Reading 5 of 12 pages…":
  ```
  {"type":"progress","done":5,"total":12,"url":"https://…"}
  {"type":"result","site":{url,title,nav:[{label,url}],footer:[{label,url}],colors,fonts,vars,ms,timedOut},
   "pages":[{url,path,title,description,kind,label,nav,outline:[{level,text}],sections:[{kind,heading}],colors,fonts,vars,words}],
   "skipped":[…], "homeHtml":"<home page, scripts removed, max 400 KB>"}
  ```
  `kind` is one of `home, about, products, product, contact, blog, blog-post, policy, faq, services, pricing, gallery, careers, reviews, page`. Only structure and style are returned per page (titles, headings, section order, colours, fonts), not the page text, except the home page HTML for the existing one-page reader. On failure the last line is `{"type":"error","status":…,"error":{"type","message"}}`.
- `POST /generate` (only with the secret) forwards `system`, `messages`, `max_tokens` and `output_config.effort` to `https://api.anthropic.com/v1/messages` with a fixed model (`claude-opus-5-5`), streaming on, `max_tokens` capped at 64,000 and the body at 1.5 MB. **Without the `ANTHROPIC_API_KEY` secret it answers `501`** and the other endpoints keep working.
- Only requests from `https://gettoolnest.xyz` and `https://www.gettoolnest.xyz` are accepted (`/fetch`, `/crawl`, `/generate`).
- Per-IP rate limits through the Workers Rate Limiting bindings in `wrangler.toml`: 2 builds, 6 page reads and 2 site reads a minute. Without those bindings: 12 builds, 40 page reads and 10 site reads an hour, counted per isolate (best effort).

## Deploy (about 5 minutes, on a computer with Node.js)

Fetch-only relay (free, no AI key):
```
cd server/builder-relay
npx wrangler login
npx wrangler deploy
```
To also allow AI building without a visitor key, add the secret (any time later):
```
npx wrangler secret put ANTHROPIC_API_KEY     # paste the Anthropic API key when asked
```
Set a monthly spend limit for that key in the Anthropic Console: every AI build is billed to it. Remove the secret (`npx wrangler secret delete ANTHROPIC_API_KEY`) to go back to fetch-only.

`wrangler deploy` prints the address, for example `https://gettoolnest-builder.<your-name>.workers.dev`. Check it with `curl https://gettoolnest-builder.<your-name>.workers.dev/`; it should print `"fetch":true,"crawl":true`.

If your Cloudflare plan does not accept the `[[unsafe.bindings]]` rate-limit entries, delete those blocks from `wrangler.toml`; the worker falls back to its own per-isolate counts.

## Turn it on in the website

The tool page reads `window.GTN_BUILDER_API` (line 1 of the tool page, filled from the `{{BUILDERAPI}}` token). Set it to the worker address (https, no trailing slash). While it is empty, the "Web address" tab says that reading addresses is not switched on yet and offers Screenshot or Paste HTML instead, and AI mode needs the visitor's own key.

## How it was tested

- In Node 22 with a `fetch` mock and fixture pages (20 checks: origin check, 501 without a key, private and redirect-to-private addresses, login/cart/search/query/file/external links skipped, pages over 2 MB skipped, the 25 s limit, page kinds, section order, colours, fonts, script stripping, progress lines).
- In `wrangler dev` (workerd) and in Node against the real https://rubberco.co.uk (12 pages in about 1.6–2.5 s: home, 3 collections, 2 products, contact, 3 policies, about, one info page).
- Not yet run on Cloudflare itself: after deploying, try one address in the tool and watch `npx wrangler tail` for errors.
