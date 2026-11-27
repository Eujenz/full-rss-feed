// 檢查 src/sites.js 每一筆設定的格式是否正確（不連網）
import { test } from "node:test";
import assert from "node:assert/strict";
import { SITES } from "../src/sites.js";
import { extractLinks, parseArticle } from "../src/sources/scrape.js";

const REQUIRED = {
  feed: ["title", "feed"],
  wp: ["title", "api"],
  scrape: ["title", "list", "link", "content"],
};

for (const [key, s] of Object.entries(SITES)) {
  test(`site "${key}" 設定格式`, () => {
    assert.match(key, /^[a-z0-9-]+$/, "key 只能用小寫英數與 -");
    assert.ok(REQUIRED[s.type], `未知的 type: ${s.type}`);
    for (const f of REQUIRED[s.type]) assert.ok(s[f], `缺少欄位 ${f}`);
    for (const f of ["feed", "api", "list", "home"]) if (s[f]) new URL(s[f]);
    if (s.type === "scrape") {
      assert.ok(s.link instanceof RegExp, "link 必須是 RegExp");
      assert.ok(s.link.source.startsWith("^https?:") || s.link.source.startsWith("^https:"), "link 要以 ^https: 開頭");
      for (const sel of [].concat(s.content)) assert.match(sel, /^[a-z0-9]*(?:[.#][\w-]+)?$/i, `不支援的選擇器 ${sel}`);
    }
  });
}

test("scrape 流程（假資料）", () => {
  const s = {
    list: "https://ex.com/news",
    link: /^https:\/\/ex\.com\/article\/\d+$/,
    stripQuery: true,
    content: ["#full", "div.body"],
    titleSuffix: / \| Ex$/,
  };
  const list = `<a href="/article/1?rec=x">a</a><a href="/article/1">dup</a><a href="/tag/9">t</a><a href="https://ex.com/article/2">b</a>`;
  assert.deepEqual(extractLinks(list, s, 10), ["https://ex.com/article/1", "https://ex.com/article/2"]);
  const page = `<title>Hi | Ex</title><meta property="og:image" content="https://ex.com/c.jpg">
<meta property="article:published_time" content="2026-11-27T08:00:00+08:00"><div class="body"><p>全文</p></div>`;
  const item = parseArticle(page, "https://ex.com/article/1", s);
  assert.equal(item.title, "Hi");
  assert.ok(item.content.includes("<p>全文</p>"));
  assert.ok(item.content.includes("閱讀原文"));
  assert.equal(item.date, "2026-11-27T08:00:00+08:00");
});
