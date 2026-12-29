/**
 * 产出库 · 宿主半
 *
 * 做三件事：
 * 1. 扫描配置里的工作区根目录，找出所有 HTML / Markdown 产出，生成元数据索引（每次请求现算，不手工维护索引文件）。
 * 2. 在 DSH WebServer 上注册 /artifacts 前缀路由，给浏览器半提供 JSON 列表与单个文件访问。
 * 3. 路由沿用宿主鉴权（auth: required），与 /finance 插件相同做法。
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";

export const name = "artifact-gallery";
export const inject = ["webServer"];

// 配置（不给 Config schema，避免引入额外依赖；apply 内做默认值）：
//   roots:   扫描根目录列表，默认 [~/game-guide]
//   exclude: 相对根目录要跳过的目录，默认 ["data/mhw/raw"]
//   metaFile: 展示元数据文件名，默认 "meta.json"

const DEFAULT_ROOTS = [path.join(os.homedir(), "game-guide")];
const PREFIX = "/artifacts";
const MAX_DEPTH = 12;
const MAX_HTML_BYTES = 256 * 1024 * 1024;
const SKIP_DIRS = new Set([
  "node_modules", ".git", ".svn", ".hg", ".pnpm-store",
  "__pycache__", ".venv", "venv", "dist", "build", ".next", ".cache",
]);

/** 粗略从 HTML 里取 <title>、<h1> 和 meta description。 */
function extractTitle(html) {
  const pick = (re) => {
    const m = html.match(re);
    return m ? decodeEntities(m[1]).replace(/\s+/g, " ").trim() : "";
  };
  const title = pick(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const h1 = pick(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const desc = pick(/<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["']/i);
  return { title: title || h1 || "", h1: h1 || "", description: desc };
}

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function isChallengePage(html, title) {
  return /Just a moment\.\.\.|cloudflare/i.test(title) ||
    /__cf_chl_opt|challenge-platform/.test(html.slice(0, 20000));
}

const MD_FILE_RE = /\.(md|markdown)$/i;

function extractMarkdownTitle(md) {
  const m = md.match(/^#\s+(.+)$/m);
  if (!m) return "";
  return stripMdInline(m[1]).trim();
}

function stripMdInline(s) {
  return String(s)
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .trim();
}

function extractMarkdownDescription(md) {
  const lines = String(md).replace(/\r\n?/g, "\n").split("\n");
  let seenTitle = false;
  for (const raw of lines) {
    const t = raw.trim();
    if (!t) continue;
    if (/^#\s+/.test(t) && !seenTitle) { seenTitle = true; continue; }
    if (/^#{1,6}\s+/.test(t)) continue;
    if (t.startsWith(">") || t.startsWith("|") || t.startsWith("```")) continue;
    if (/^[-*+]\s+/.test(t) || /^\d+\.\s+/.test(t)) continue;
    if (/^([-*_])(\s*\1){2,}\s*$/.test(t)) continue;
    return stripMdInline(t).slice(0, 200);
  }
  return "";
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderInlineMd(s) {
  const codes = [];
  let text = String(s).replace(/`([^`\n]+)`/g, (m, c) => {
    codes.push(c);
    return `\u0000${codes.length - 1}\u0000`;
  });
  text = escapeHtml(text);
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g,
    (m, label, url) => `<a href="${url}" target="_blank" rel="noopener">${label}</a>`);
  text = text.replace(/&lt;(https?:\/\/[^\s&]+(?:&amp;[^\s&]+)*)&gt;/g,
    (m, url) => `<a href="${url}" target="_blank" rel="noopener">${url}</a>`);
  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  text = text.replace(/\u0000(\d+)\u0000/g,
    (m, i) => `<code>${escapeHtml(codes[Number(i)] || "")}</code>`);
  return text;
}

function splitMdRow(line) {
  let t = line.trim();
  if (t.startsWith("|")) t = t.slice(1);
  if (t.endsWith("|")) t = t.slice(0, -1);
  return t.split("|").map((c) => c.trim());
}

const MD_TABLE_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/;

function markdownToHtml(md) {
  const lines = String(md).replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let i = 0;
  let inList = null;

  function closeList() {
    if (inList) {
      out.push(`</${inList}>`);
      inList = null;
    }
  }

  while (i < lines.length) {
    const line = lines[i];

    if (/^\s*```/.test(line)) {
      closeList();
      const buf = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      out.push(`<pre><code>${escapeHtml(buf.join("\n"))}</code></pre>`);
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && MD_TABLE_SEP_RE.test(lines[i + 1])) {
      closeList();
      const header = splitMdRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() !== "" && lines[i].includes("|")) {
        rows.push(splitMdRow(lines[i]));
        i++;
      }
      let table = "<table><thead><tr>" +
        header.map((c) => `<th>${renderInlineMd(c)}</th>`).join("") +
        "</tr></thead><tbody>";
      for (const r of rows) {
        table += "<tr>" +
          header.map((_, idx) => `<td>${renderInlineMd(r[idx] || "")}</td>`).join("") +
          "</tr>";
      }
      table += "</tbody></table>";
      out.push(table);
      continue;
    }

    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      closeList();
      const n = h[1].length;
      out.push(`<h${n}>${renderInlineMd(h[2])}</h${n}>`);
      i++;
      continue;
    }

    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      closeList();
      out.push("<hr>");
      i++;
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      closeList();
      const buf = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${markdownToHtml(buf.join("\n"))}</blockquote>`);
      continue;
    }

    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    const ol = line.match(/^\s*\d+\.\s+(.*)$/);
    if (ul || ol) {
      const type = ul ? "ul" : "ol";
      if (inList !== type) {
        closeList();
        out.push(`<${type}>`);
        inList = type;
      }
      out.push(`<li>${renderInlineMd((ul || ol)[1])}</li>`);
      i++;
      continue;
    }

    if (line.trim() === "") {
      closeList();
      i++;
      continue;
    }

    closeList();
    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() !== "" &&
      !/^\s*```/.test(lines[i]) &&
      !/^(#{1,6})\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*+]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*([-*_])(\s*\1){2,}\s*$/.test(lines[i]) &&
      !(lines[i].includes("|") && i + 1 < lines.length && MD_TABLE_SEP_RE.test(lines[i + 1]))) {
      buf.push(lines[i]);
      i++;
    }
    out.push(`<p>${renderInlineMd(buf.join("\n")).replace(/\n/g, "<br>\n")}</p>`);
  }
  closeList();
  return out.join("\n");
}

export function renderMarkdownPage(md, title) {
  const body = markdownToHtml(md);
  const safeTitle = escapeHtml(title || "Markdown 产出");
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${safeTitle}</title>
<style>
  :root{--bg:#0f1115;--fg:#e8e6e1;--muted:#9aa0aa;--line:#2b303b;--panel:#171a21;--panel2:#1d212a;--code:#1e242e;--link:#6fb3e0}
  @media (prefers-color-scheme: light){:root{--bg:#fff;--fg:#1f2328;--muted:#59636e;--line:#d5d9df;--panel:#f6f8fa;--panel2:#eef1f4;--code:#eef1f4;--link:#0550ae}}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.7 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
  article{max-width:960px;margin:0 auto;padding:24px 20px 48px}
  h1{font-size:26px;line-height:1.35;margin:0 0 12px}
  h2{font-size:20px;margin:26px 0 10px;padding-bottom:5px;border-bottom:1px solid var(--line)}
  h3{font-size:16px;margin:18px 0 8px}
  p{margin:9px 0}
  a{color:var(--link);text-decoration:none}
  a:hover{text-decoration:underline}
  blockquote{margin:12px 0;padding:8px 14px;border-left:3px solid var(--line);color:var(--muted);background:var(--panel)}
  code{padding:1px 5px;border-radius:4px;background:var(--code);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.92em}
  pre{padding:12px 14px;border-radius:8px;background:var(--code);overflow:auto}
  pre code{padding:0;background:transparent}
  table{width:100%;border-collapse:collapse;margin:12px 0;font-size:13.5px}
  th,td{border:1px solid var(--line);padding:7px 9px;text-align:left;vertical-align:top}
  th{background:var(--panel2)}
  tr:nth-child(even) td{background:var(--panel)}
  hr{border:none;border-top:1px solid var(--line);margin:20px 0}
  ul,ol{padding-left:22px}
  li{margin:4px 0}
  @media (max-width:640px){article{padding:16px 12px 36px}table{font-size:12px}th,td{padding:5px 6px}}
</style>
</head>
<body><article>
${body}
</article></body>
</html>`;
}

async function readJson(file) {
  try {
    const text = await fs.readFile(file, "utf8");
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * 扫描一个根目录。
 * 输出条目：
 *  {
 *   id, root, relPath, absPath, name, ext, size, mtimeMs,
 *   title, description, tags, category, date,
 *   fromMeta, isIndex
 * }
 * 约定（可选，不强制）：
 *   - 同目录 meta.json 或 <name>.meta.json：{ title, tags, category, date, description }
 *   - 父级 <dir>/meta.json 提供默认 title/tags（如整个归档目录）
 *   - 归档目录 index.html 优先，其余 HTML 也收录
 */
async function scanRoot(root, metaFileName, exclude = []) {
  const excluded = new Set((exclude || []).map((e) => String(e).replace(/\\/g, "/").replace(/\/+$/, "")));
  const entries = [];
  async function walk(dir, depth, inherited) {
    if (depth > MAX_DEPTH) return;
    let dirents;
    try {
      dirents = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    // 目录级 meta.json
    let local = inherited;
    for (const d of dirents) {
      if (d.isFile() && d.name === metaFileName) {
        const m = await readJson(path.join(dir, d.name));
        if (m && typeof m === "object") {
          local = {
            title: typeof m.title === "string" ? m.title : inherited?.title,
            tags: Array.isArray(m.tags) ? m.tags : inherited?.tags,
            category: typeof m.category === "string" ? m.category : inherited?.category,
            date: typeof m.date === "string" ? m.date : inherited?.date,
            description: typeof m.description === "string" ? m.description : inherited?.description,
          };
        }
      }
    }
    for (const d of dirents) {
      const full = path.join(dir, d.name);
      if (d.isDirectory()) {
        if (SKIP_DIRS.has(d.name) || d.name.startsWith(".")) continue;
        const relDir = path.relative(root, full).split(path.sep).join("/");
        if (excluded.has(relDir)) continue;
        await walk(full, depth + 1, local);
        continue;
      }
      if (!d.isFile()) continue;
      const isHtml = /\.html?$/i.test(d.name);
      const isMd = !isHtml && MD_FILE_RE.test(d.name);
      if (!isHtml && !isMd) continue;
      if (isMd && /^(agents|readme)\.md$/i.test(d.name)) continue;
      if (isMd && /\.meta\.md$/i.test(d.name)) continue;
      let st;
      try {
        st = await fs.stat(full);
      } catch {
        continue;
      }
      if (st.size > MAX_HTML_BYTES) continue;
      let html = "";
      try {
        const fh = await fs.open(full, "r");
        const buf = Buffer.alloc(Math.min(st.size, 256 * 1024));
        await fh.read(buf, 0, buf.length, 0);
        await fh.close();
        html = buf.toString("utf8");
      } catch {
        /* 仍可收录，只是没标题 */
      }
      const meta = inherited?.tags || inherited?.title ? local : local;
      const mdTitle = isMd ? extractMarkdownTitle(html) : "";
      const mdDesc = isMd ? extractMarkdownDescription(html) : "";
      const extracted = isMd
        ? { title: mdTitle, h1: mdTitle, description: mdDesc }
        : extractTitle(html);
      const { title, h1, description } = extracted;
      const challenge = isHtml ? isChallengePage(html, title) : false;
      const relPath = path.relative(root, full).split(path.sep).join("/");
      const baseName = d.name.replace(/\.(html?|md|markdown)$/i, "");
      // 同名 .meta.json 优先于目录 meta.json
      let fileMeta = null;
      const candidates = [
        path.join(dir, `${baseName}.meta.json`),
        path.join(dir, `${d.name}.meta.json`),
      ];
      for (const c of candidates) {
        const m = await readJson(c);
        if (m && typeof m === "object") { fileMeta = m; break; }
      }
      const m = { ...(meta || {}), ...(fileMeta || {}) };
      const tagList = Array.isArray(m.tags) ? m.tags.filter((x) => typeof x === "string") : [];
      const category = typeof m.category === "string" && m.category
        ? m.category
        : guessCategory(relPath);
      const date = typeof m.date === "string" && m.date
        ? m.date
        : new Date(st.mtimeMs).toISOString().slice(0, 10);
      entries.push({
        id: `${root}#${relPath}`,
        root,
        relPath,
        name: d.name,
        absPath: full,
        size: st.size,
        mtimeMs: st.mtimeMs,
        title: (typeof m.title === "string" && m.title) || title || h1 || baseName,
        rawTitle: title,
        description: (typeof m.description === "string" && m.description) || description || "",
        tags: tagList,
        category,
        date,
        fromMeta: Boolean(fileMeta || (inherited && (inherited.title || inherited.tags))),
        challenge,
        format: isMd ? "md" : "html",
        isIndex: isHtml && /^index\.html?$/i.test(d.name),
        group: path.dirname(relPath) === "." ? "" : path.dirname(relPath),
      });
    }
  }
  await walk(root, 0, null);
  return entries;
}

function guessCategory(relPath) {
  const p = relPath.toLowerCase();
  if (p.includes("builds/") || p.includes("build") || p.includes("配装")) return "配装";
  if (p.includes("hollow") || p.includes("knight") || p.includes("route")) return "路线";
  if (p.startsWith("drafts/")) return "草稿";
  if (p.includes("weapon") || p.includes("raw/")) return "武器资料";
  return "其他";
}

async function collect(ctx, config) {
  const roots = Array.isArray(config?.roots) && config.roots.length
    ? config.roots
    : DEFAULT_ROOTS;
  const metaFileName = config?.metaFile || "meta.json";
  const exclude = Array.isArray(config?.exclude) ? config.exclude : ["data/mhw/raw"];
  const all = [];
  for (const root of roots) {
    if (typeof root !== "string" || !path.isAbsolute(root)) continue;
    all.push(...await scanRoot(root, metaFileName, exclude));
  }
  // 排序：日期倒序，其次 mtime
  all.sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.mtimeMs - a.mtimeMs);
  return all;
}

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": String(Buffer.byteLength(body)),
    "cache-control": "no-store",
  });
  res.end(body);
}

export async function apply(ctx, config) {
  const cfg = config || {};
  // 路由：
  //   GET  /artifacts/api/list?q=&category=&tag=&root=
  //   GET  /artifacts/api/file?path=<relPath>&root=<root>
  //   GET  /artifacts/file/...   (直接按根目录+相对路径)
  ctx.effect(
    () => ctx.webServer.register({
      kind: "prefix",
      path: PREFIX,
      auth: "required",
      handler: async (req, res) => {
        try {
          const u = new URL(req.url, "http://127.0.0.1");
          const sub = u.pathname.slice(PREFIX.length) || "/";
          if (sub === "/api/list") {
            const all = await collect(ctx, cfg);
            const q = (u.searchParams.get("q") || "").trim().toLowerCase();
            const category = u.searchParams.get("category") || "";
            const tag = u.searchParams.get("tag") || "";
            const root = u.searchParams.get("root") || "";
            let items = all;
            if (q) {
              items = items.filter((it) =>
                [it.title, it.relPath, it.description, ...it.tags, it.category]
                  .join(" ").toLowerCase().includes(q));
            }
            if (category) items = items.filter((it) => it.category === category);
            if (tag) items = items.filter((it) => it.tags.includes(tag));
            if (root) items = items.filter((it) => it.root === root);
            const categories = [...new Set(all.map((it) => it.category))].sort();
            const tags = [...new Set(all.flatMap((it) => it.tags))].sort();
            json(res, 200, {
              items,
              total: all.length,
              matched: items.length,
              categories,
              tags,
              roots: [...new Set(all.map((it) => it.root))],
            });
            return;
          }
          if (sub === "/api/file") {
            const root = u.searchParams.get("root") || "";
            const rel = u.searchParams.get("path") || "";
            const roots = Array.isArray(cfg.roots) && cfg.roots.length ? cfg.roots : DEFAULT_ROOTS;
            if (!roots.includes(root)) {
              json(res, 403, { error: "根目录不允许访问" });
              return;
            }
            const resolved = path.resolve(root, rel);
            const rootResolved = path.resolve(root);
            if (resolved !== rootResolved && !resolved.startsWith(rootResolved + path.sep)) {
              json(res, 403, { error: "路径越界" });
              return;
            }
            if (!/\.(html?|md|markdown)$/i.test(resolved)) {
              json(res, 403, { error: "仅支持 HTML / Markdown 文件" });
              return;
            }
            let buf;
            try {
              buf = await fs.readFile(resolved);
            } catch {
              json(res, 404, { error: "文件不存在" });
              return;
            }
            if (MD_FILE_RE.test(resolved)) {
              const mdName = path.basename(resolved).replace(/\.(md|markdown)$/i, "");
              buf = Buffer.from(renderMarkdownPage(buf.toString("utf8"), mdName), "utf8");
            }
            res.writeHead(200, {
              "content-type": "text/html; charset=utf-8",
              "content-length": String(buf.length),
              "cache-control": "no-store",
              "x-content-type-options": "nosniff",
            });
            res.end(buf);
            return;
          }
          json(res, 404, { error: "未知接口" });
        } catch (error) {
          ctx.logger?.warn?.(`[artifact-gallery] ${String(error?.stack || error)}`);
          json(res, 500, { error: "内部错误", detail: String(error?.message || error) });
        }
      },
    }),
    "artifact-gallery: /artifacts route",
  );

  ctx.logger?.info?.(
    `[artifact-gallery] 路由 ${PREFIX}/ 已注册，根目录：${(cfg.roots || DEFAULT_ROOTS).join(", ")}`,
  );
}
