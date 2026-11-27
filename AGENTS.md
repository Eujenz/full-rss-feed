# AGENTS.md — instructions for coding agents

This repo is a single Cloudflare Worker that turns news sites into **full-text RSS** feeds.
One path = one feed: `https://<worker-url>/<site-key>`. All site definitions live in `src/sites.js`.
No runtime dependencies, no bindings (KV/D1/R2), no secrets — the free Workers plan is enough.

The repo owner writes in Traditional Chinese. Reply to them in Traditional Chinese; keep code comments in the existing style (Chinese).

## Layout

```
src/index.js          router: "/" → env.DEFAULT_SITE (or list), "/_list", "/<key>", ?n= ?cat=
src/sites.js          ★ site config — the only file you edit to add/fix a site
src/config.js         User-Agent, cache TTLs, n limits
src/sources/          one module per site type: feed.js, wp.js, scrape.js (+ index.js dispatcher)
src/lib/html.js       dependency-free HTML helpers (innerHTML by selector, meta, JSON-LD, sanitize)
src/lib/rss.js        RSS 2.0 builder (content:encoded = full text)
test/                 node:test unit tests, no network
scripts/check-site.mjs   live-fetch one site from this machine: npm run check -- <key>
scripts/verify-deploy.mjs check every feed on the deployed Worker: npm run verify -- <url>
```

## Commands

| Task | Command |
|---|---|
| Install | `npm ci` (or `npm install`) |
| Unit tests (offline) | `npm test` |
| Local server | `npm run dev` → http://localhost:8787/_list |
| Live check one site | `npm run check -- <key> [n]` / `npm run check -- --all` |
| Deploy | `npm run deploy` |
| Verify deployed feeds | `npm run verify -- https://<name>.<subdomain>.workers.dev` |

Always run `npm test` before deploying or committing.

## Deploy (no dashboard steps)

1. `npm ci`
2. Authenticate wrangler, one of:
   - Non-interactive (preferred for agents): export `CLOUDFLARE_API_TOKEN` (template "Edit Cloudflare Workers", or at minimum *Account › Workers Scripts › Edit*) and `CLOUDFLARE_ACCOUNT_ID`. Ask the user for these if they are not in the environment; never commit them.
   - Interactive: `npx wrangler login` (opens a browser; only if a human is present).
   - Check with `npm run whoami`.
3. Decide the Worker name in `wrangler.jsonc` → `name`.
   - Default is `full-rss-feed`.
   - **If the user already has a deployed Worker whose URL is subscribed in their reader, set `name` to that Worker's name** so the URL stays the same. Ask if unsure. Deploying under a new name creates a second Worker; it does not touch the old one.
4. `npm run deploy`. Wrangler prints the URL (`https://<name>.<account-subdomain>.workers.dev`). If the account has no workers.dev subdomain yet, wrangler will prompt to create one — relay that to the user.
5. `npm run verify -- <printed URL>` and report the per-site OK/FAIL table to the user.

Do not hardcode anyone's workers.dev subdomain in code or docs; always use the URL wrangler prints.

Optional CI deploy: `.github/workflows/deploy.yml` deploys on push to `main` once the repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` exist (it skips silently otherwise).

### Root path behaviour

By default `/` lists all feeds. Set `wrangler.jsonc` → `vars.DEFAULT_SITE` to a site key to make `/` serve that feed instead. `/_list` always lists.

## Add a site

Pick the cheapest type that works, in this order:

1. **`feed`** — the site's own RSS already has full text (`<content:encoded>` with the whole article).
   Find it: view-source, search `rss+xml`.
   ```js
   mysite: { type: "feed", title: "…", feed: "https://example.com/feed/" },
   ```
2. **`wp`** — WordPress (view-source shows `wp-json` or `generator" content="WordPress`). Test `https://<site>/wp-json/wp/v2/posts?per_page=1` returns JSON with `content.rendered`. Category id: `/wp-json/wp/v2/categories?search=<name>`.
   ```js
   mysite: { type: "wp", title: "…", home: "https://example.com/category/news",
             api: "https://example.com/wp-json/wp/v2/posts", category: 17 },
   ```
3. **`scrape`** — anything else.
   - `list`: a page that links to the newest articles.
   - `link`: RegExp matching absolute article URLs, anchored with `^https://`. Make it strict enough to skip tag/category/author links. Use `stripQuery: true` if article links carry tracking query strings.
   - `content`: selector of the element wrapping the article body. Supported forms only: `tag`, `.class`, `#id`, `tag.class`, `tag#id` (no descendant/attribute selectors). An array is tried in order. Fallbacks: JSON-LD `articleBody`, then `og:description`.
   - Optional `titleSuffix` (RegExp to strip " | Site name"), `date` (`(html) => ISO string`) when the page has no `article:published_time` / JSON-LD `datePublished`.
   ```js
   mysite: { type: "scrape", title: "…", list: "https://example.com/latest",
             link: /^https:\/\/example\.com\/article\/\d+$/, content: "div.article-body",
             titleSuffix: / \| Example$/ },
   ```

Procedure:

1. Fetch the list page and one article page (curl with a browser User-Agent, or a browser if the site needs JS/blocks curl). Confirm the article body is present in the raw HTML — if it only appears after JavaScript runs, `scrape` will not work; look in the browser's Network tab for a JSON API instead and tell the user.
2. Add the entry to `SITES` in `src/sites.js`. Key: lowercase letters/digits/`-`; it becomes the URL path.
3. `npm test` (validates every entry's shape).
4. `npm run check -- <key> 3` — expect real titles, dates, and body length in the hundreds/thousands of characters. Note: success here proves *this machine* can reach the site; some sites block datacenter IPs, so also verify after deploy.
5. Deploy and `npm run verify -- <url>`.
6. Add a row to the site table in `README.md`.

## Constraints to respect

- Free plan: max 50 subrequests per request. `scrape` uses 1 + n, so `MAX_N.scrape` is 30. Don't raise it on the free plan.
- Caching uses `fetch(..., { cf: { cacheTtl } })` (list 15 min, article 1 day). No KV needed.
- Output HTML is passed through `sanitize()` (removes script/style/iframe/forms/on* handlers). Keep that for any new source type.
- To add a new source *type*: create `src/sources/<type>.js` returning items `{ title, link, guid?, date?, author?, categories?, image?, summary?, content }`, register it in `src/sources/index.js`, add required fields to `test/sites.test.js` `REQUIRED`, and document it at the top of `src/sites.js`.
- Respect sites: keep the cache TTLs, don't add parallel fan-out beyond n articles, keep the "閱讀原文" link back to the source.
