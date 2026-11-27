// full-rss-feed：一個 Cloudflare Worker，用網址路徑分站，把新聞網站轉成全文 RSS
//
//   GET /            DEFAULT_SITE 有設定時輸出該站 feed；沒設定時列出所有 feed
//   GET /<key>       src/sites.js 裡的某個站
//   GET /_list       永遠列出所有 feed
//   參數 ?n=20       篇數（scrape 類最多 30，其他最多 100）
//   參數 ?cat=ID     wp 類換分類
import { SITES } from "./sites.js";
import { DEFAULT_N, LIST_TTL, MAX_N } from "./config.js";
import { buildFeed } from "./sources/index.js";

const text = (body, status = 200) =>
  new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

const listing = (origin) =>
  "可用的 feed：\n" + Object.entries(SITES).map(([k, s]) => `${origin}/${k}\t${s.title}`).join("\n") + "\n";

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/+|\/+$/g, "");
    const key = path || env.DEFAULT_SITE || "";
    if (!key || key === "_list") return text(listing(url.origin));
    if (key === "favicon.ico") return new Response(null, { status: 404 });

    const s = Object.hasOwn(SITES, key) ? SITES[key] : null;
    if (!s) return text(listing(url.origin), 404);

    const max = MAX_N[s.type] || MAX_N.default;
    const n = Math.min(parseInt(url.searchParams.get("n") || "", 10) || DEFAULT_N, max);
    try {
      const xml = await buildFeed(s, n, url.searchParams);
      return new Response(xml, {
        headers: {
          "content-type": "application/rss+xml; charset=utf-8",
          "cache-control": `public, max-age=${LIST_TTL}`,
        },
      });
    } catch (e) {
      return text(`upstream error: ${e.message}`, 502);
    }
  },
};
