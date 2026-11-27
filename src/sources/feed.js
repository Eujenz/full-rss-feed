// type: "feed" — 原站 RSS 已經是全文，直接轉送（仍經過 Cloudflare 快取）
import { LIST_TTL } from "../config.js";
import { get } from "../lib/http.js";

export const fromFeed = (s) => get(s.feed, LIST_TTL);
