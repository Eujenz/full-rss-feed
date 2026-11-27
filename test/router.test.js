import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

test("/ 沒設 DEFAULT_SITE 時列出所有 feed", async () => {
  const r = await worker.fetch(new Request("https://w.example/"), {});
  assert.equal(r.status, 200);
  assert.match(await r.text(), /https:\/\/w\.example\/bnext/);
});

test("未知站名回 404 並列出 feed", async () => {
  const r = await worker.fetch(new Request("https://w.example/nope"), {});
  assert.equal(r.status, 404);
});

test("不允許原型鏈上的 key", async () => {
  const r = await worker.fetch(new Request("https://w.example/constructor"), {});
  assert.equal(r.status, 404);
});
