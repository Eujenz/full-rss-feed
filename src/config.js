// 全域設定：所有站共用
export const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
export const LIST_TTL = 900; // 列表頁 / API / 原站 feed 的快取秒數（15 分鐘）
export const ARTICLE_TTL = 86400; // 單篇文章的快取秒數（1 天，文章發佈後很少改）
export const DEFAULT_N = 20; // ?n= 沒給時的篇數
// Workers 免費方案每次請求最多 50 個子請求；scrape 類 1 個列表 + n 篇文章，所以上限 30
export const MAX_N = { scrape: 30, default: 100 };
