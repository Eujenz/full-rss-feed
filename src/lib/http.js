import { UA } from "../config.js";

// 下載文字內容。cf.cacheTtl 讓 Cloudflare 邊緣快取上游回應（在 Node 裡會被忽略）。
export async function get(url, ttl) {
  const r = await fetch(url, {
    headers: { "User-Agent": UA, "Accept-Language": "zh-TW,zh;q=0.9" },
    cf: { cacheTtl: ttl, cacheEverything: true },
  });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}
