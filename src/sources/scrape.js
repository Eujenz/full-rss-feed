// type: "scrape" — 沒有可用 RSS / API：爬列表頁找文章連結 → 逐篇抓文章頁 → 用選擇器挖內文
import { LIST_TTL, ARTICLE_TTL } from "../config.js";
import { get } from "../lib/http.js";
import { decode, esc, innerHTML, jsonLd, meta, sanitize } from "../lib/html.js";
import { finish } from "../lib/rss.js";

// 從列表頁 HTML 挑出符合 s.link 的文章網址（去重、保持順序）
export function extractLinks(listHtml, s, n) {
  const links = [];
  for (const m of listHtml.matchAll(/href=["']([^"'#]+)["']/gi)) {
    let u;
    try {
      u = new URL(decode(m[1]), s.list);
    } catch {
      continue;
    }
    if (s.stripQuery) u.search = "";
    u = u.href;
    if (s.link.test(u) && !links.includes(u)) links.push(u);
    if (links.length >= n) break;
  }
  return links;
}

// 把一篇文章頁 HTML 轉成 item
export function parseArticle(h, link, s) {
  const ld = jsonLd(h);
  let content = "";
  for (const sel of [].concat(s.content)) if ((content = innerHTML(h, sel))) break;
  if (!content && ld.articleBody) content = `<p>${esc(ld.articleBody).replace(/\n+/g, "</p><p>")}</p>`;
  const item = {
    link,
    title: meta(h, "og:title") || decode(ld.headline || "") || decode(h.match(/<title>([^<]*)/i)?.[1] || ""),
    date:
      (s.date && s.date(h)) || meta(h, "article:published_time") || ld.datePublished || meta(h, "pubdate") || undefined,
    author: [].concat(ld.author || []).map((a) => a.name || a).join("、") || meta(h, "author"),
    image: meta(h, "og:image"),
    summary: meta(h, "og:description") || meta(h, "description"),
  };
  if (s.titleSuffix) item.title = item.title.replace(s.titleSuffix, "");
  item.title = item.title.trim();
  item.content = finish(sanitize(content, link) || `<p>${esc(item.summary)}</p>`, item);
  return item;
}

export async function fromScrape(s, n) {
  const links = extractLinks(await get(s.list, LIST_TTL), s, n);
  return Promise.all(
    links.map(async (link) => {
      try {
        return parseArticle(await get(link, ARTICLE_TTL), link, s);
      } catch (e) {
        return { link, title: `（抓取失敗）${link}`, content: `<p>${esc(e.message)}</p>` };
      }
    })
  );
}
