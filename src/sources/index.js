import { fromFeed } from "./feed.js";
import { fromWp } from "./wp.js";
import { fromScrape } from "./scrape.js";
import { rss } from "../lib/rss.js";

// 依 site.type 產生 RSS XML 字串。新增 type 時在這裡加一個 case。
export async function buildFeed(s, n, params) {
  switch (s.type) {
    case "feed":
      return fromFeed(s);
    case "wp":
      return rss(s.title, s.home || s.api, await fromWp(s, n, params));
    case "scrape":
      return rss(s.title, s.list, await fromScrape(s, n));
    default:
      throw new Error(`unknown site type: ${s.type}`);
  }
}
