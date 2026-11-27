#!/usr/bin/env node
// 在本機（Node 18+）實際抓一個站，印出前幾篇的標題、日期、內文長度。
// 用法：npm run check -- <站名> [篇數]
//       npm run check -- --all            逐一檢查所有站（每站 3 篇）
// 注意：結果代表「你的電腦」連得到；部署後仍要從 Worker 網址再驗一次（有些站會擋資料中心 IP）。
import { SITES } from "../src/sites.js";
import { buildFeed } from "../src/sources/index.js";

const [arg, nArg] = process.argv.slice(2);
if (!arg) {
  console.error(`用法：npm run check -- <站名|--all> [篇數]\n可用站名：${Object.keys(SITES).join(", ")}`);
  process.exit(2);
}
const keys = arg === "--all" ? Object.keys(SITES) : [arg];
const n = parseInt(nArg || "3", 10);
let failed = 0;

for (const key of keys) {
  const s = SITES[key];
  if (!s) {
    console.error(`找不到站名 ${key}`);
    failed++;
    continue;
  }
  try {
    const xml = await buildFeed(s, n, new URLSearchParams());
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]).slice(0, n);
    const bad = items.filter((i) => /（抓取失敗）/.test(i));
    console.log(`\n[${key}] ${s.title} — ${items.length} 篇${bad.length ? `，${bad.length} 篇失敗` : ""}`);
    for (const i of items) {
      const title = i.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "";
      const date = i.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? "（無日期）";
      const body = i.match(/<content:encoded>([\s\S]*?)<\/content:encoded>/)?.[1] ?? "";
      const len = body.replace(/<[^>]+>/g, "").length;
      console.log(`  - ${title}\n    ${date} · 內文 ${len} 字元`);
    }
    if (!items.length || bad.length === items.length) failed++;
  } catch (e) {
    console.log(`\n[${key}] 失敗：${e.message}`);
    failed++;
  }
}
process.exit(failed ? 1 : 0);
