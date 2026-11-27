// ─────────────────────────────────────────────────────────────
// 網站設定：一個 key = 一個 feed，訂閱網址是 https://<你的 Worker 網址>/<key>
// 新增網站只要在這裡加一筆，不必改其他檔案。詳細步驟見 AGENTS.md「新增一個網站」。
//
// 三種 type（依「省力程度」優先選前面的）：
//
//   feed    原站 RSS 本來就是全文，直接轉送
//           { type, title, feed }
//
//   wp      WordPress REST API，一個請求拿到全文
//           { type, title, home, api, category? }
//           api      = https://網站/wp-json/wp/v2/posts
//           category = 分類 ID（可省略 = 全站）；訂閱時可用 ?cat=ID 覆蓋
//
//   scrape  沒有可用 RSS / API：爬列表頁 → 逐篇抓文章頁 → 用選擇器挖內文
//           { type, title, list, link, content, stripQuery?, titleSuffix?, date? }
//           list        = 列表頁網址
//           link        = 文章網址的正規表示式（必須是絕對網址，要用 ^ 開頭）
//           content     = 內文所在元素的選擇器："tag"、".class"、"#id"、"tag.class"
//                         可給陣列，依序嘗試；都失敗時退回 JSON-LD articleBody，再退回摘要
//           stripQuery  = true 時去掉連結的 ?query（避免同一篇因追蹤參數重複）
//           titleSuffix = 要從標題尾巴拿掉的正規表示式，例如 / \| 網站名$/
//           date        = (html) => ISO 日期字串；網站沒有標準日期欄位時自訂
//
// 共用：每個站都可加 fixture 測試，見 test/sites.test.js
// ─────────────────────────────────────────────────────────────

export const SITES = {
  blocktempo: {
    type: "feed",
    title: "動區動趨 BlockTempo",
    feed: "https://www.blocktempo.com/feed/",
  },

  bnext: {
    type: "scrape",
    title: "數位時代 最新文章",
    list: "https://www.bnext.com.tw/articles",
    link: /^https:\/\/www\.bnext\.com\.tw\/article\/\d+\//,
    content: "div.article-content",
  },

  moa: {
    type: "scrape",
    title: "農業知識入口網 農業科技新脈動",
    list: "https://kmweb.moa.gov.tw/theme_list.php?theme=technology_news",
    link: /^https:\/\/kmweb\.moa\.gov\.tw\/theme_data\.php\?theme=technology_news&sub_theme=&id=\d+$/,
    content: "div.articlepara",
    titleSuffix: / - 農業知識入口網$/,
    // 這站沒有標準日期欄位，只有「刊登日：115/11/27」（民國年）
    date: (h) => {
      const m = h.match(/刊登日：(\d+)\/(\d+)\/(\d+)/);
      return m && `${+m[1] + 1911}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}T00:00:00+08:00`;
    },
  },

  cw: {
    type: "scrape",
    title: "天下雜誌 今日最新",
    list: "https://www.cw.com.tw/today",
    link: /^https:\/\/www\.cw\.com\.tw\/article\/\d+$/,
    stripQuery: true, // 連結帶 ?rec=es，去掉才不會重複
    content: ["#article-full-content", "#article-preview"], // 少數付費文只有前導段落
    titleSuffix: /｜天下雜誌$/,
  },

  gvm: {
    type: "scrape",
    title: "遠見雜誌 最新文章",
    list: "https://www.gvm.com.tw/newest",
    link: /^https:\/\/www\.gvm\.com\.tw\/article\/\d+$/,
    content: "div.article-content",
    titleSuffix: / \| 遠見雜誌$/,
  },
};
