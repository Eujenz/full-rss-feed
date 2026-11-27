#!/usr/bin/env node
// 部署後從 Worker 網址逐一檢查每個 feed（狀態碼、篇數、抓取失敗數）。
// 用法：npm run verify -- https://full-rss-feed.<子網域>.workers.dev
import { SITES } from "../src/sites.js";

const base = (process.argv[2] || process.env.WORKER_URL || "").replace(/\/+$/, "");
if (!base) {
  console.error("用法：npm run verify -- <Worker 網址>（wrangler deploy 輸出的 https://...workers.dev）");
  process.exit(2);
}
let failed = 0;
for (const key of Object.keys(SITES)) {
  const url = `${base}/${key}?n=3`;
  try {
    const r = await fetch(url);
    const xml = await r.text();
    const items = (xml.match(/<item[\s>]/g) || []).length;
    const bad = (xml.match(/（抓取失敗）/g) || []).length;
    const ok = r.ok && items > 0 && bad < items;
    if (!ok) failed++;
    console.log(`${ok ? "OK  " : "FAIL"} ${key.padEnd(12)} HTTP ${r.status} · ${items} 篇${bad ? ` · ${bad} 篇抓取失敗` : ""}`);
    if (!r.ok) console.log(`     ${xml.slice(0, 200)}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${key.padEnd(12)} ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
