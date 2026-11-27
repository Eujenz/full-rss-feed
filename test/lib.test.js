import { test } from "node:test";
import assert from "node:assert/strict";
import { innerHTML, meta, jsonLd, sanitize, decode } from "../src/lib/html.js";
import { rss } from "../src/lib/rss.js";

test("innerHTML 處理巢狀同名 tag", () => {
  const h = `<div class="x"><div class="article-content a"><p>1</p><div>2</div></div><div>after</div></div>`;
  assert.equal(innerHTML(h, "div.article-content"), "<p>1</p><div>2</div>");
  assert.equal(innerHTML(h, ".nope"), "");
});

test("innerHTML 支援 #id", () => {
  assert.equal(innerHTML(`<section id="main"><b>hi</b></section>`, "#main"), "<b>hi</b>");
});

test("meta / jsonLd", () => {
  const h = `<meta property="og:title" content="A &amp; B">
<script type="application/ld+json">{"@graph":[{"@type":"WebPage"},{"@type":"NewsArticle","headline":"H"}]}</script>`;
  assert.equal(meta(h, "og:title"), "A & B");
  assert.equal(jsonLd(h).headline, "H");
});

test("sanitize 移除 script / on*，轉絕對網址，補 lazy 圖", () => {
  const out = sanitize(
    `<p onclick="x()">t</p><script>bad()</script><img class="a" data-src="/i.jpg"><a href="/p">l</a>`,
    "https://ex.com/a/1"
  );
  assert.ok(!out.includes("script") && !out.includes("onclick"));
  assert.ok(out.includes('src="https://ex.com/i.jpg"'));
  assert.ok(out.includes('href="https://ex.com/p"'));
});

test("decode", () => assert.equal(decode("&#x4e2d;&#25991;&quot;"), '中文"'));

test("rss 產生合法結構與 CDATA 跳脫", () => {
  const xml = rss("T", "https://ex.com", [{ title: "a<b", link: "https://ex.com/1", content: "x]]>y", date: "2026-01-01T00:00:00Z" }]);
  assert.match(xml, /<title>a&lt;b<\/title>/);
  assert.match(xml, /<content:encoded><!\[CDATA\[x\]\]\]\]><!\[CDATA\[>y\]\]><\/content:encoded>/);
  assert.match(xml, /<pubDate>Thu, 01 Jan 2026 00:00:00 GMT<\/pubDate>/);
});
