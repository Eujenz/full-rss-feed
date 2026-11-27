import { esc, cdata } from "./html.js";

// 每個 source 回傳的 item 格式：
// { title, link, guid?, date?, author?, categories?, image?, summary?, content }

// 首圖補在最前面、拿掉 loading="lazy"、最後加「閱讀原文」
export function finish(content, item) {
  if (item.image && !content.includes(item.image)) content = `<p><img src="${esc(item.image)}" /></p>\n` + content;
  return content.replace(/ loading="lazy"/g, "") + `\n<p><a href="${esc(item.link)}">閱讀原文</a></p>`;
}

export function rss(title, link, items) {
  const body = items
    .map(
      (i) => `<item>
  <title>${esc(i.title)}</title>
  <link>${esc(i.link)}</link>
  <guid isPermaLink="false">${esc(i.guid || i.link)}</guid>
  ${i.date ? `<pubDate>${new Date(i.date).toUTCString()}</pubDate>` : ""}
  ${i.author ? `<dc:creator>${esc(i.author)}</dc:creator>` : ""}${(i.categories || []).map((c) => `<category>${esc(c)}</category>`).join("")}
  ${i.summary ? `<description>${cdata(i.summary)}</description>` : ""}
  <content:encoded>${cdata(i.content)}</content:encoded>
  ${i.image ? `<enclosure url="${esc(i.image)}" type="image/jpeg" length="0"/>` : ""}
</item>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
<title>${esc(title)}</title>
<link>${esc(link)}</link>
<description>${esc(title)}（全文 RSS，Cloudflare Worker 產生）</description>
<language>zh-TW</language>
<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${body}
</channel>
</rss>`;
}
