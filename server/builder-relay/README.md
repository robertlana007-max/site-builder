# Builder relay (Claude) – setup

Lets visitors of the **AI Website Generator** use AI mode without their own Anthropic key, and lets the "Reference website" box read a web address that the browser itself is not allowed to read (CORS).

**Not tested and not deployed.** The code was written without a Cloudflare account to run it on. After deploying, try the generator with AI mode and no key, then check usage in the Anthropic Console before relying on it.

Without this relay the tool still works: the free built-in engine runs in the browser, and visitors can paste their own key in "AI mode".

## What it does

- `POST /generate` forwards the request to `https://api.anthropic.com/v1/messages` with the secret key, a fixed model (`claude-opus-5-5`), streaming on, `max_tokens` capped at 64,000, the body capped at 1.5 MB and only `system`, `messages`, `max_tokens` and `output_config.effort` passed through. The answer streams back unchanged.
- `GET /fetch?url=…` reads one public page: GET only, http/https only, ports 80/443, no private, local or numeric-trick addresses (every redirect is checked again), at most 2 MB, 10 second timeout, HTML only. Scripts, iframes and `on…=` handlers are stripped. Sign-in, bank and payment addresses are refused.
- Only requests from `https://gettoolnest.xyz` and `https://www.gettoolnest.xyz` are accepted.
- Per-IP rate limits: 2 builds and 6 page reads a minute through the Workers Rate Limiting bindings in `wrangler.toml`; without those bindings, 12 builds and 40 reads an hour, counted per isolate (best effort).

## Deploy (about 5 minutes, on a computer with Node.js)

```
cd server/builder-relay
npx wrangler login
npx wrangler deploy
npx wrangler secret put ANTHROPIC_API_KEY     # paste the Anthropic API key when asked
```

`wrangler deploy` prints the address, for example `https://gettoolnest-builder.<your-name>.workers.dev`.
Set a monthly spend limit for that key in the Anthropic Console: every AI build is billed to it.

## Turn it on in the website

The tool page reads `window.GTN_BUILDER_API`. Set it to the worker address (https, no trailing slash) on the tool page, for example with a `builderApi` entry in `config.json` that `build.js` prints as
`<script>window.GTN_BUILDER_API = "https://gettoolnest-builder.<your-name>.workers.dev";</script>`
(this wiring is not in `build.js` yet). While it is empty, AI mode needs the visitor's own key and web addresses are read directly when the site allows it.
