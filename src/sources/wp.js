// type: "wp" — WordPress REST API，一個請求拿到 n 篇全文
import { LIST_TTL } from "../config.js";
import { get } from "../lib/http.js";
import { decode } from "../lib/html.js";
import { finish } from "../lib/rss.js";

export async function fromWp(s, n, params) {
  const cat = parseInt(params.get("cat") || s.category, 10);
  const q = new URLSearchParams({ per_page: String(n), _embed: "wp:featuredmedia,wp:term,author" });
  if (cat) q.set("categories", String(cat));
  const posts = JSON.parse(await get(`${s.api}?${q}`, LIST_TTL));
  return posts.map((p) => {
    const emb = p._embedded || {};
    const item = {
      title: decode(p.title.rendered),
      link: p.link,
      guid: String(p.id),
      date: p.date_gmt + "Z",
      author: (emb.author || [{}])[0].name,
      categories: (emb["wp:term"] || []).flat().map((t) => t.name),
      image: (emb["wp:featuredmedia"] || [{}])[0].source_url,
      summary: p.excerpt.rendered,
    };
    item.content = finish(p.content.rendered, item);
    return item;
  });
}
