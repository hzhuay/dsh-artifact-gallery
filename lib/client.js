/**
 * 产出库 · 浏览器半
 *
 * 以 window.__ModuleLoader__.load({...}) 形式交给 DSH Web 的模块加载器。
 * 只依赖 react，使用 React.createElement（h），不写 JSX / TS。
 * 所有样式只用 DSH 主题 CSS 变量，不出现字面量颜色。
 */

window.__ModuleLoader__.load({
  id: "dsh-artifact-gallery",

  factory: (require) => {
    const React = require("react");
    const h = React.createElement;

    // ---------------------------------------------------------------------
    // 主题样式（只引用 CSS 变量；集中定义，避免 render 内反复创建对象）
    // ---------------------------------------------------------------------
    const S = {
      root: {
        width: "100%",
        flex: "1 1 auto",
        minWidth: 0,
        minHeight: 0,
        boxSizing: "border-box",
        overflow: "auto",
        padding: "20px 24px 48px",
        font: "inherit",
        fontSize: "13px",
        lineHeight: 1.6,
        color: "var(--dsw-alias-label-primary)",
        background: "var(--dsw-alias-bg-base)",
      },
      header: {
        position: "sticky",
        top: 0,
        zIndex: 2,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 12,
        paddingBottom: 12,
        marginBottom: 16,
        background: "var(--dsw-alias-bg-base)",
        borderBottom: "0.5px solid var(--dsw-alias-border-l2)",
      },
      title: { margin: 0, fontSize: "18px", fontWeight: 600, lineHeight: 1.4 },
      subtitle: { margin: "2px 0 0", fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" },
      toolbar: {
        display: "flex",
        flexDirection: "column",
        gap: 10,
        marginBottom: 16,
      },
      toolbarRow: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 },
      rowLabel: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)", minWidth: 44 },
      search: {
        width: 260,
        maxWidth: "100%",
        padding: "7px 10px",
        font: "inherit",
        fontSize: "13px",
        color: "var(--dsw-alias-label-primary)",
        background: "var(--dsw-alias-bg-layer-1)",
        border: "0.5px solid var(--dsw-alias-border-l2)",
        borderRadius: "var(--dsw-radius-md)",
        outline: "none",
      },
      btn: {
        padding: "6px 12px",
        font: "inherit",
        fontSize: "13px",
        color: "var(--dsw-alias-label-primary)",
        background: "var(--dsw-alias-bg-layer-2)",
        border: "0.5px solid var(--dsw-alias-border-l2)",
        borderRadius: "var(--dsw-radius-md)",
        textDecoration: "none",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      },
      btnDisabled: {
        opacity: 0.6,
        cursor: "default",
      },
      filterBtn: {
        padding: "4px 12px",
        font: "inherit",
        fontSize: "12px",
        color: "var(--dsw-alias-label-secondary)",
        background: "var(--dsw-alias-bg-layer-2)",
        border: "0.5px solid var(--dsw-alias-border-l2)",
        borderRadius: "999px",
        whiteSpace: "nowrap",
      },
      grid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
        gap: 12,
      },
      card: {
        display: "flex",
        flexDirection: "column",
        width: "100%",
        padding: 14,
        font: "inherit",
        fontSize: "13px",
        textAlign: "left",
        color: "var(--dsw-alias-label-primary)",
        background: "var(--dsw-alias-bg-layer-1)",
        border: "0.5px solid var(--dsw-alias-border-l2)",
        borderRadius: "var(--dsw-radius-lg)",
      },
      cardTop: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
        marginBottom: 8,
      },
      badge: {
        display: "inline-block",
        padding: "1px 8px",
        fontSize: "12px",
        lineHeight: "18px",
        color: "var(--dsw-alias-label-secondary)",
        background: "var(--dsw-alias-bg-layer-3)",
        borderRadius: "var(--dsw-radius-md)",
      },
      date: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" },
      cardTitle: {
        fontSize: "15px",
        fontWeight: 600,
        lineHeight: 1.45,
        marginBottom: 6,
        overflowWrap: "anywhere",
      },
      cardDesc: {
        display: "-webkit-box",
        WebkitLineClamp: 2,
        WebkitBoxOrient: "vertical",
        overflow: "hidden",
        fontSize: "13px",
        color: "var(--dsw-alias-label-secondary)",
        marginBottom: 8,
      },
      cardPath: {
        fontSize: "12px",
        color: "var(--dsw-alias-label-tertiary)",
        overflowWrap: "anywhere",
      },
      metaMark: {
        marginLeft: 6,
        padding: "0 6px",
        fontSize: "11px",
        color: "var(--dsw-alias-label-tertiary)",
        border: "0.5px solid var(--dsw-alias-border-l2)",
        borderRadius: "var(--dsw-radius-md)",
      },
      challenge: { marginTop: 8, fontSize: "12px", color: "var(--dsw-alias-label-tertiary)" },
      view: { display: "flex", flexDirection: "column", gap: 12 },
      viewHead: {
        display: "flex",
        alignItems: "flex-start",
        gap: 14,
        flexWrap: "wrap",
      },
      viewTitleWrap: { flex: "1 1 320px", minWidth: 0 },
      viewTitle: { fontSize: "17px", fontWeight: 600, lineHeight: 1.4, overflowWrap: "anywhere" },
      viewMeta: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)", overflowWrap: "anywhere" },
      iframe: {
        display: "block",
        width: "100%",
        height: "calc(100vh - 230px)",
        minHeight: 360,
        border: "0.5px solid var(--dsw-alias-border-l2)",
        borderRadius: "var(--dsw-radius-lg)",
        background: "var(--dsw-alias-bg-base)",
      },
      stateBox: {
        padding: 40,
        textAlign: "center",
        color: "var(--dsw-alias-label-secondary)",
        background: "var(--dsw-alias-bg-layer-1)",
        border: "0.5px solid var(--dsw-alias-border-l2)",
        borderRadius: "var(--dsw-radius-lg)",
      },
      stateTitle: { fontSize: "15px", fontWeight: 600, marginBottom: 8, color: "var(--dsw-alias-label-primary)" },
      stateHint: { fontSize: "12px", color: "var(--dsw-alias-label-tertiary)", marginBottom: 16 },
      errorText: { fontSize: "13px", color: "var(--dsw-alias-label-secondary)", marginBottom: 16, overflowWrap: "anywhere" },
      dots: { color: "var(--dsw-alias-label-tertiary)" },
      // 卡片上的「新标签页打开」小链接（不用先点进查看态）
      cardActions: {
        display: "flex",
        justifyContent: "flex-end",
        marginTop: "auto",
        paddingTop: 10,
      },
      cardOpenLink: {
        padding: "3px 8px",
        fontSize: "12px",
        lineHeight: "18px",
        color: "var(--dsw-alias-link)",
        background: "var(--dsw-alias-bg-layer-2)",
        border: "0.5px solid var(--dsw-alias-border-l2)",
        borderRadius: "var(--dsw-radius-md)",
        textDecoration: "none",
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
      },
    };

    // 选中态的筛选按钮：用强调色填充 + 背景色文字（不使用字面量颜色）
    function filterStyle(active) {
      if (!active) return S.filterBtn;
      return {
        ...S.filterBtn,
        background: "var(--dsw-alias-button-primary-fill)",
        color: "var(--dsw-alias-bg-base)",
        borderColor: "var(--dsw-alias-button-primary-fill)",
      };
    }

    // 本插件作用域内的少量伪类样式（hover / focus / placeholder）
    const SCOPED_CSS = [
      ".artifact-gallery-root *{box-sizing:border-box;}",
      ".artifact-gallery-btn,.artifact-gallery-filter{cursor:pointer;transition:background .15s ease,border-color .15s ease;}",
      ".artifact-gallery-btn:hover,.artifact-gallery-filter:hover{background:var(--dsw-alias-interactive-bg-hover);}",
      ".artifact-gallery-card{text-align:left;cursor:pointer;transition:background .15s ease,border-color .15s ease;}",
      ".artifact-gallery-card:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3);}",
      ".artifact-gallery-card:focus-visible,.artifact-gallery-btn:focus-visible,.artifact-gallery-filter:focus-visible,.artifact-gallery-search:focus-visible{outline:1px solid var(--dsw-alias-state-business-primary);outline-offset:1px;}",
      ".artifact-gallery-search::placeholder{color:var(--dsw-alias-label-tertiary);}",
      ".artifact-gallery-card .artifact-gallery-open-link:hover{background:var(--dsw-alias-interactive-bg-hover);}",
      // 右侧边栏较窄：单列 + 更紧凑的留白
      ".artifact-gallery-root.artifact-gallery-compact{padding:12px 12px 32px;}",
      ".artifact-gallery-compact .artifact-gallery-grid{grid-template-columns:1fr;gap:8px;}",
      ".artifact-gallery-compact .artifact-gallery-card{padding:10px;}",
      ".artifact-gallery-compact .artifact-gallery-title{font-size:15px;}",
      ".artifact-gallery-compact .artifact-gallery-subtitle{font-size:11px;}",
      ".artifact-gallery-compact .artifact-gallery-search{max-width:100%;width:100%;}",
    ].join("\n");

    function fileUrl(item) {
      return (
        "/artifacts/api/file?root=" +
        encodeURIComponent(item.root) +
        "&path=" +
        encodeURIComponent(item.relPath)
      );
    }

    // ---------------------------------------------------------------------
    // 侧边栏图标（线描，stroke = currentColor）
    // ---------------------------------------------------------------------
    function PanelIcon(props) {
      const size = typeof (props && props.size) === "number" ? props.size : 16;
      return h(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.8,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          "aria-hidden": "true",
        },
        h("rect", { x: 4, y: 4, width: 12, height: 12, rx: 2 }),
        h("path", { d: "M8 2h10a2 2 0 0 1 2 2v10" })
      );
    }

    // ---------------------------------------------------------------------
    // 单张卡片
    // ---------------------------------------------------------------------
    function ArtifactCard(props) {
      const item = props.item;
      const onOpen = props.onOpen;
      return h(
        "div",
        {
          className: "artifact-gallery-card",
          role: "button",
          tabIndex: 0,
          onClick: onOpen,
          onKeyDown: function (e) {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onOpen();
            }
          },
          title: item.title,
          style: S.card,
        },
        h(
          "div",
          { style: S.cardTop },
          h("span", { style: S.badge }, item.category || "未分类"),
          h("span", { style: S.date }, item.date || "")
        ),
        h("div", { style: S.cardTitle, title: item.title }, item.title),
        item.description ? h("div", { style: S.cardDesc }, item.description) : null,
        h(
          "div",
          { style: S.cardPath },
          item.relPath,
          item.fromMeta ? h("span", { style: S.metaMark }, "来自元数据") : null
        ),
        item.challenge ? h("div", { style: S.challenge }, "疑似拦截页/无法预览") : null,
        h(
          "div",
          { style: S.cardActions },
          h(
            "a",
            {
              href: fileUrl(item),
              target: "_blank",
              rel: "noopener",
              className: "artifact-gallery-btn artifact-gallery-open-link",
              style: S.cardOpenLink,
              title: "在新标签页打开",
              onClick: function (e) {
                // 不要触发卡片的「进入查看态」
                if (e.stopPropagation) e.stopPropagation();
              },
            },
            "新标签页打开 ↗"
          )
        )
      );
    }

    // ---------------------------------------------------------------------
    // 主面板
    // ---------------------------------------------------------------------
    function ArtifactGallery(props) {
      const compact = Boolean(props && props.compact);
      const [data, setData] = React.useState(null);
      const [status, setStatus] = React.useState("loading");
      const [error, setError] = React.useState("");
      const [query, setQuery] = React.useState("");
      const [category, setCategory] = React.useState("");
      const [viewing, setViewing] = React.useState(null);
      const [refreshing, setRefreshing] = React.useState(false);

      const aliveRef = React.useRef(true);
      React.useEffect(function () {
        aliveRef.current = true;
        return function () {
          aliveRef.current = false;
        };
      }, []);

      const load = React.useCallback(async function () {
        setRefreshing(true);
        setStatus("loading");
        setError("");
        try {
          const res = await fetch("/artifacts/api/list", { cache: "no-store" });
          if (!res.ok) throw new Error("HTTP " + res.status);
          const json = await res.json();
          if (!aliveRef.current) return;
          setData(json);
          setStatus("ready");
        } catch (e) {
          if (!aliveRef.current) return;
          setError((e && e.message) ? e.message : String(e));
          setStatus("error");
        } finally {
          if (aliveRef.current) setRefreshing(false);
        }
      }, []);

      React.useEffect(function () {
        load();
      }, [load]);

      const categories = (data && Array.isArray(data.categories)) ? data.categories : [];
      const items = (data && Array.isArray(data.items)) ? data.items : [];
      const total = data && typeof data.total === "number" ? data.total : items.length;

      const filtered = React.useMemo(function () {
        const q = query.trim().toLowerCase();
        return items.filter(function (it) {
          if (category && it.category !== category) return false;
          if (q) {
            const hay = [it.title, it.relPath, it.description, it.category]
              .join(" ")
              .toLowerCase();
            if (hay.indexOf(q) === -1) return false;
          }
          return true;
        });
      }, [items, category, query]);

      function clearFilters() {
        setQuery("");
        setCategory("");
      }

      // ---- 头部 ----
      const header = h(
        "div",
        { style: S.header },
        h(
          "div",
          null,
          h("h1", { className: "artifact-gallery-title", style: S.title }, "产出库"),
          h(
            "p",
            { className: "artifact-gallery-subtitle", style: S.subtitle },
            "共 " + total + " 个产出，当前匹配 " + filtered.length + " 个"
          )
        ),
        h(
          "button",
          {
            type: "button",
            className: "artifact-gallery-btn",
            onClick: load,
            disabled: refreshing,
            style: Object.assign({}, S.btn, refreshing ? S.btnDisabled : null),
          },
          refreshing ? "刷新中…" : "刷新"
        )
      );

      // ---- 工具条 ----
      const toolbar = h(
        "div",
        { style: S.toolbar },
        h(
          "div",
          { style: S.toolbarRow },
          h(
            "input",
            {
              type: "search",
              className: "artifact-gallery-search",
              placeholder: "搜索标题、文件名…",
              "aria-label": "搜索产出",
              value: query,
              onChange: function (e) {
                setQuery(e.target.value);
              },
              style: S.search,
            }
          )
        ),
        h(
          "div",
          { style: S.toolbarRow },
          h("span", { style: S.rowLabel }, "分类"),
          h(
            "button",
            {
              type: "button",
              className: "artifact-gallery-filter",
              onClick: function () {
                setCategory("");
              },
              style: filterStyle(category === ""),
            },
            "全部"
          ),
          categories.map(function (c, i) {
            return h(
              "button",
              {
                key: i,
                type: "button",
                className: "artifact-gallery-filter",
                onClick: function () {
                  setCategory(category === c ? "" : c);
                },
                style: filterStyle(category === c),
              },
              c
            );
          })
        )
      );

      // ---- 内容区 ----
      let content;

      if (status === "error") {
        content = h(
          "div",
          { style: S.stateBox },
          h("div", { style: S.stateTitle }, "扫描失败"),
          h("div", { style: S.errorText }, String(error || "未知错误")),
          h(
            "button",
            {
              type: "button",
              className: "artifact-gallery-btn",
              onClick: load,
              style: S.btn,
            },
            "重试"
          )
        );
      } else if (!data) {
        content = h(
          "div",
          { style: S.stateBox },
          h("div", { style: S.stateTitle }, "正在扫描产出…"),
          h("div", { style: S.dots }, "· · ·")
        );
      } else if (viewing) {
        content = h(
          "div",
          { style: S.view },
          h(
            "div",
            { style: S.viewHead },
            h(
              "button",
              {
                type: "button",
                className: "artifact-gallery-btn",
                onClick: function () {
                  setViewing(null);
                },
                style: S.btn,
              },
              "← 返回列表"
            ),
            h(
              "div",
              { style: S.viewTitleWrap },
              h("div", { style: S.viewTitle, title: viewing.title }, viewing.title),
              h(
                "div",
                { style: S.viewMeta },
                [viewing.category, viewing.date, viewing.relPath]
                  .filter(Boolean)
                  .join(" · ")
              )
            ),
            h(
              "a",
              {
                href: fileUrl(viewing),
                target: "_blank",
                rel: "noopener",
                className: "artifact-gallery-btn",
                style: S.btn,
              },
              "新标签页打开 ↗"
            )
          ),
          viewing.challenge
            ? h(
                "div",
                { style: S.challenge },
                "疑似拦截页/无法预览，可能无法正常加载。"
              )
            : null,
          h("iframe", { src: fileUrl(viewing), title: viewing.title, style: S.iframe })
        );
      } else if (items.length === 0) {
        content = h(
          "div",
          { style: S.stateBox },
          h("div", { style: S.stateTitle }, "还没有找到 HTML / Markdown 产出"),
          h(
            "div",
            { style: S.stateHint },
            "可把 HTML 或 Markdown 放进插件配置的扫描根目录（默认 ~/game-guide），或在其目录写 meta.json。"
          )
        );
      } else if (filtered.length === 0) {
        content = h(
          "div",
          { style: S.stateBox },
          h("div", { style: S.stateTitle }, "没有匹配的产出"),
          h(
            "button",
            {
              type: "button",
              className: "artifact-gallery-btn",
              onClick: clearFilters,
              style: S.btn,
            },
            "清除筛选"
          )
        );
      } else {
        content = h(
          "div",
          { className: "artifact-gallery-grid", style: S.grid },
          filtered.map(function (item, i) {
            return h(ArtifactCard, {
              key: item.id || i,
              item: item,
              onOpen: function () {
                setViewing(item);
              },
            });
          })
        );
      }

      return h(
        "div",
        {
          className: "artifact-gallery-root" + (compact ? " artifact-gallery-compact" : ""),
          style: S.root,
        },
        h("style", null, SCOPED_CSS),
        header,
        viewing ? null : toolbar,
        content
      );
    }

    // ---------------------------------------------------------------------
    // 注册：左侧入口 + 主面板 + 右侧边栏标签页
    // ---------------------------------------------------------------------
    const inject = ["slots", "sidebarRightTabs"];

    // 右侧边栏标签页的身份 / 类型：页面型（不认地址，按 kind 打开）。
    const RIGHT_ID = "dsh-artifact-gallery/rightbar";
    const RIGHT_KIND = "artifactGallery";

    // 右侧边栏里用的紧凑版正文：复用同一个组件，只是布局收窄。
    function ArtifactGalleryRight() {
      return h(ArtifactGallery, { compact: true });
    }

    function artifactGalleryDefinition() {
      return {
        id: RIGHT_ID,
        kind: RIGHT_KIND,
        priority: "extension",
        title: function () {
          return "产出库";
        },
        guide: [
          {
            id: "artifact-gallery",
            order: 60,
            title: function () {
              return "产出库";
            },
            description: function () {
              return "浏览工作区里的 HTML / Markdown 产出，可直接新标签页打开";
            },
            icon: PanelIcon,
          },
        ],
      };
    }

    function apply(ctx) {
      ctx.slots.inject("sidebar.panellist", function () {
        return ctx.slots.register(
          {
            name: "sidebar.panellist",
            id: "artifact-gallery",
            order: 24,
            label: "产出库",
          },
          PanelIcon
        );
      });

      ctx.slots.inject("main", function () {
        return ctx.slots.register(
          { name: "main", key: "artifact-gallery" },
          ArtifactGallery
        );
      });

      // 右侧边栏：注册标签类型 + 正文 + 标签标题。
      // 注册用 ctx.effect 包住，插件卸载时自动撤销。
      if (ctx.sidebarRightTabs) {
        ctx.effect(function () {
          return ctx.sidebarRightTabs.register(artifactGalleryDefinition());
        }, "artifact-gallery: rightbar tab type");
        ctx.slots.inject("sidebar.right.pane.tab", function () {
          return ctx.slots.register(
            { name: "sidebar.right.pane.tab", key: RIGHT_ID },
            ArtifactGalleryRight
          );
        });
        ctx.slots.inject("sidebar.right.pane.tab.title", function () {
          return ctx.slots.register(
            { name: "sidebar.right.pane.tab.title", key: RIGHT_ID },
            function ArtifactGalleryRightTitle(props) {
              return h("span", null, "产出库");
            }
          );
        });
      }
    }

    return {
      name: "artifact-gallery-client",
      inject,
      apply,
      ArtifactGallery,
      PanelIcon,
    };
  },

  meta: () => ({ stylesheets: {} }),
});
