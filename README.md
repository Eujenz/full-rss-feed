# full-rss-feed

把新聞網站變成**全文 RSS** 的 Cloudflare Worker。閱讀器裡直接看整篇文章，不用點回原站。

- 一個 Worker 服務多個網站，用網址路徑分站：`https://<你的 Worker 網址>/<站名>`
- 不需要資料庫、不需要金鑰，Cloudflare **免費方案**就夠（每天 10 萬次請求）
- 新增網站只要在 `src/sites.js` 加一筆設定
- 附 `AGENTS.md`，可以直接交給 AI 程式助理（Claude Code、Codex 等）部署或新增網站

## 目前內建的網站

| 站名（路徑） | 網站 | 做法 |
|---|---|---|
| `/blocktempo` | 動區動趨 | `feed`：原站 RSS 本來就是全文，直接轉送 |
| `/bnext` | 數位時代 最新文章 | `scrape` |
| `/moa` | 農業知識入口網 農業科技新脈動 | `scrape`（民國年日期自動轉換） |
| `/cw` | 天下雜誌 今日最新 | `scrape`（付費文只有前導段落） |
| `/gvm` | 遠見雜誌 最新文章 | `scrape` |

訂閱參數：

- `?n=20`：篇數（`scrape` 類最多 30，其他最多 100）
- `?cat=21`：`wp` 類換分類（WordPress 分類 ID）
- `/_list`：列出所有可訂閱的網址

---

## 方法一：交給 AI 程式助理部署（推薦）

在 Claude Code 或其他會讀 `AGENTS.md` 的 Agent 裡說：

> 請 clone https://github.com/Eujenz/full-rss-feed 並部署到我的 Cloudflare 帳號。

Agent 會照 `AGENTS.md` 的步驟安裝、測試、部署，最後回報每個 feed 是否正常。它需要你提供其中一種登入方式：

- **API Token（適合雲端 Agent）**：到 Cloudflare 後台 → 右上角頭像 → *My Profile* → *API Tokens* → *Create Token* → 選「Edit Cloudflare Workers」範本。把 Token 和 Account ID（Workers 首頁右側可看到）交給 Agent，設成環境變數 `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`。
- **瀏覽器登入（Agent 在你電腦上跑時）**：Agent 執行 `npx wrangler login`，你在跳出的瀏覽器頁面按允許。

要新增網站也一樣，直接說：

> 幫我把 https://example.com/news 加進全文 RSS，然後重新部署。

## 方法二：自己用指令部署

需要 Node.js 20 以上。

```bash
git clone https://github.com/Eujenz/full-rss-feed
cd full-rss-feed
npm install
npm test                  # 離線單元測試
npx wrangler login        # 第一次才需要，會開瀏覽器
npm run deploy            # 部署，最後會印出 https://full-rss-feed.<你的子網域>.workers.dev
npm run verify -- https://full-rss-feed.<你的子網域>.workers.dev   # 逐站檢查
```

把印出的網址加上站名（例如 `/cw`）貼到 RSS 閱讀器就能訂閱。

> **已經在 Cloudflare 後台手動建過 Worker 了？**
> 把 `wrangler.jsonc` 裡的 `"name"` 改成那個 Worker 的名稱再部署，就會覆蓋原本的程式，訂閱網址不變。
> 不改的話會另外建一個叫 `full-rss-feed` 的新 Worker，舊的不受影響。

### 推上 GitHub 自動部署（選用）

在 GitHub repo 的 *Settings → Secrets and variables → Actions* 新增 `CLOUDFLARE_API_TOKEN` 和 `CLOUDFLARE_ACCOUNT_ID`。之後每次推到 `main`，`.github/workflows/deploy.yml` 會自動測試並部署。沒設定時這個流程會自動略過。

### 根路徑 `/` 要顯示什麼

預設 `/` 顯示所有 feed 清單。若想讓 `/` 直接輸出某個站，把 `wrangler.jsonc` 的 `vars.DEFAULT_SITE` 填成站名。

---

## 新增一個網站

打開 `src/sites.js`，加一筆設定。依網站狀況選最省力的做法：

**1. `feed`：原站 RSS 已經是全文**
網頁原始碼（Ctrl+U）搜尋 `rss+xml` 找到 feed，打開看每篇是不是整篇內容。

```js
mysite: { type: "feed", title: "網站名稱", feed: "https://example.com/feed/" },
```

**2. `wp`：WordPress 網站**
原始碼裡有 `wp-json` 或 `WordPress` 字樣。試開 `https://網站/wp-json/wp/v2/posts?per_page=1`，有 JSON 就成功。分類 ID 用 `/wp-json/wp/v2/categories?search=分類名` 查。

```js
mysite: {
  type: "wp", title: "網站名稱",
  home: "https://example.com/category/news",
  api: "https://example.com/wp-json/wp/v2/posts",
  category: 17,
},
```

**3. `scrape`：其他網站（爬列表頁 + 文章頁）**
需要三個資訊：

| 欄位 | 怎麼找 |
|---|---|
| `list` | 列出最新文章的頁面網址 |
| `link` | 文章網址的規則（正規表示式），例如 `/^https:\/\/example\.com\/article\/\d+$/` |
| `content` | 在文章頁按 F12 →「檢查元素」點內文 → 看包住內文的元素，例如 `div.article-body`、`#content` |

```js
mysite: {
  type: "scrape", title: "網站名稱",
  list: "https://example.com/latest",
  link: /^https:\/\/example\.com\/article\/\d+$/,
  content: "div.article-body",
  titleSuffix: / \| Example$/,   // 選填：去掉標題尾巴的網站名
},
```

選擇器只支援 `tag`、`.class`、`#id`、`tag.class` 這幾種寫法。也可以給陣列，依序嘗試。其他選填欄位（`stripQuery`、`date`）的說明在 `src/sites.js` 開頭。

加完之後：

```bash
npm test                    # 檢查設定格式
npm run check -- mysite     # 從你的電腦實際抓 3 篇，看標題、日期、內文長度
npm run deploy
```

**抓不到內文？** 如果在原始碼（Ctrl+U）裡找不到文章內容，代表網站是用 JavaScript 動態載入的，`scrape` 做不到。可以在 F12 的 Network 分頁找它背後呼叫的 API，再另外寫一種 type。

---

## 專案結構

```
src/
  index.js        路由：依路徑選站、處理 ?n= 參數
  sites.js        ★ 網站設定（新增網站只改這裡）
  config.js       User-Agent、快取時間、篇數上限
  sources/        三種做法：feed.js、wp.js、scrape.js
  lib/html.js     不靠套件的 HTML 小工具（依選擇器取內文、讀 meta / JSON-LD、清理 HTML）
  lib/rss.js      組 RSS 2.0（全文放在 content:encoded）
test/             單元測試（不連網）
scripts/          check-site.mjs（本機試抓）、verify-deploy.mjs（部署後檢查）
AGENTS.md         給 AI 程式助理的部署與新增網站步驟
```

## 限制與注意事項

- **免費方案每次請求最多 50 個子請求**，`scrape` 類每篇文章算一次，所以 `?n=` 上限 30。
- 列表快取 15 分鐘、文章快取 1 天，閱讀器頻繁更新也不會一直打原站。
- 有些網站會擋資料中心 IP：本機 `npm run check` 成功不代表部署後也成功，請用 `npm run verify` 再確認。
- 付費牆內容抓不到（例如天下的部分文章只會有前導段落）。
- 全文 RSS 僅供個人閱讀，請尊重各網站的著作權與使用條款，不要公開轉載。

## 授權

[MIT](LICENSE)
