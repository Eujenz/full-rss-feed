// 不靠套件的 HTML 小工具（Workers 沒有 DOM）

export const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const cdata = (s = "") => "<![CDATA[" + String(s).replace(/]]>/g, "]]]]><![CDATA[>") + "]]>";

export const decode = (s = "") =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

// 選擇器只支援 "tag"、".class"、"#id"、"tag.class"、"tag#id"
export function matches(tagOpen, sel) {
  const m = sel.match(/^([a-z0-9]*)(?:([.#])([\w-]+))?$/i);
  if (!m) return false;
  const [, tag, kind, name] = m;
  const t = tagOpen.match(/^<([a-z0-9]+)/i)[1].toLowerCase();
  if (tag && t !== tag.toLowerCase()) return false;
  if (!kind) return true;
  const attr = kind === "." ? "class" : "id";
  const v = tagOpen.match(new RegExp(`\\s${attr}\\s*=\\s*["']([^"']*)["']`, "i"));
  return !!v && (kind === "#" ? v[1] === name : v[1].split(/\s+/).includes(name));
}

// 找第一個符合選擇器的元素，回傳它的內部 HTML（靠計算同名 tag 的深度找結尾）
export function innerHTML(html, sel) {
  const re = /<([a-z0-9]+)\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html))) {
    if (!matches(m[0], sel)) continue;
    const tag = m[1].toLowerCase();
    const start = re.lastIndex;
    const tok = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi");
    tok.lastIndex = start;
    let depth = 1,
      t;
    while ((t = tok.exec(html))) {
      depth += t[1] ? -1 : t[0].endsWith("/>") ? 0 : 1;
      if (depth === 0) return html.slice(start, t.index);
    }
    return html.slice(start);
  }
  return "";
}

// <meta property|name|itemprop="key" content="...">
export function meta(html, key) {
  const re = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${key}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  return tag ? decode(tag.match(/content=["']([^"']*)["']/i)?.[1] || "") : "";
}

// 找頁面裡第一個 Article 類型的 JSON-LD
export function jsonLd(html) {
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const flat = [].concat(JSON.parse(m[1].trim())).flatMap((x) => x["@graph"] || [x]);
      const a = flat.find((x) => /Article|NewsArticle|BlogPosting/.test([].concat(x["@type"]).join(",")));
      if (a) return a;
    } catch {}
  }
  return {};
}

// 清掉 script / style / iframe / 表單和 on* 事件，補上 lazy-load 圖片，相對網址轉絕對網址
export function sanitize(h, base) {
  return h
    .replace(/<(script|style|noscript|iframe|form|button|svg)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/\son\w+=("[^"]*"|'[^']*')/gi, "")
    .replace(/<img\b([^>]*?)\sdata-(?:src|original|lazy-src)=["']([^"']+)["']([^>]*)>/gi, '<img$1 src="$2"$3>')
    .replace(/(src|href)=["'](\/[^"']*)["']/gi, (_, a, p) => `${a}="${new URL(p, base)}"`)
    .trim();
}
