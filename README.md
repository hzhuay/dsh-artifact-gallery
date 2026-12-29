# 产出库（Artifact gallery）

集中浏览本机工作区里的 HTML / Markdown 产出：自动扫描、搜索/分类筛选、点击后直接在内置查看器里打开，不用再翻会话列表和嵌套目录。

## 入口

装好后，DSH 左侧栏多一个「产出库」入口，点开占据主区域。首次打开自动扫描，右上角「刷新」重新扫描。
每张产出卡片右下角都有「新标签页打开 ↗」，不用先点进查看态。
右侧边栏的引导页（指南）里也有「产出库」卡片，点它可把整个产出库嵌进侧边栏（窄栏单列布局）。

## 扫描哪些文件

- 根目录由插件配置 `roots` 决定，默认只扫用户主目录下的 `game-guide`（`~/game-guide`）。
- 扫描所有 `*.html` / `*.htm` 和 `*.md` / `*.markdown`（跳过 `AGENTS.md`、`README.md`、`*.meta.md`），跳过 `node_modules`、`.git`、`dist`、`build` 等目录。
- Markdown 在打开时由宿主转成 HTML 预览（标题/表格/列表/代码块/引用/链接）。
- 默认排除抓取缓存 `data/mhw/raw`（原始网页不是交付物，想看可改配置 `exclude: []`）。

## 元数据（可选）

不写元数据也能用：标题取 HTML 的 `<title>` / `<h1>` 或 Markdown 的第一个 `#` 标题，分类按路径猜，日期取文件修改时间。

想要中文标题、描述或更准的分类，在产出同目录放 `meta.json`（对该目录下所有文件生效）或 `<文件名>.meta.json`（只对该文件生效）：

```json
{
  "title": "片手·物理格挡 毕业配装（盛世护石 / 可制造护石）",
  "description": "片手物理格挡向，含均衡/输出/容错三个方向",
  "category": "配装",
  "date": "2026-12-15"
}
```

字段都可省略；同名字段 `<文件名>.meta.json` 覆盖目录 `meta.json`，两者都覆盖自动提取值。

## 配置

在 `cordis.patch.yml` 的 `config` 里：

```yaml
- id: artifact-gallery
  name: dsh-artifact-gallery
  config:
    roots:
      - /path/to/game-guide
    exclude:
      - data/mhw/raw
    metaFile: meta.json
```

## 限制

- 只收录 HTML / Markdown；图片暂不收录。
- 内置查看用同源 `/artifacts/api/file` 返回原文；需要登录态，无凭据的外部请求拿不到内容。
- 被 Cloudflare 拦截保存下来的页面会标「疑似拦截页」，只能自己判断，插件不修内容。
