/**
 * svg-diagrams-ui.mjs: HTML views for the SVG Diagrams pillar.
 *
 * Covers:
 *   - `/svg-diagrams`           Browse every published design, grouped by
 *                               category, with the rendered subset previewed.
 *   - `/svg-diagrams/:id`       One design: the rendered SVG, a copyable
 *                               reference for placing it in a document, and
 *                               the upstream route for drawing new content.
 *
 * Zero outbound network requests: every preview and SVG resolves locally
 * from the baked cache.
 */

import { shellHead, shellStyle, nav, subnav, mcpButton } from "./ui.mjs";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const SVG_DIAGRAMS_CSS = `
  .wrap { max-width:1540px; margin:0 auto; padding:22px clamp(14px,3vw,36px) 64px; }
  .hero { display:flex; align-items:flex-end; justify-content:space-between; flex-wrap:wrap; gap:12px; }
  .hero h1 { font-size:24px; margin:0; line-height:1.2; color:var(--strong); letter-spacing:-.02em; }
  .lead { color:var(--muted); font-size:13px; line-height:1.55; margin:6px 0 0; max-width:88ch; }

  .toolbar { margin-top:16px; display:grid; gap:10px; }
  .search-row { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
  .search-row input[type="search"] {
    font:inherit; color:var(--fg); background:var(--panel); border:1px solid var(--line);
    border-radius:8px; padding:8px 11px; min-width:0; flex:1 1 280px; max-width:460px;
  }
  .btn {
    display:inline-flex; align-items:center; gap:6px; font:inherit; font-size:12.5px; font-weight:600;
    color:var(--fg); background:var(--panel); border:1px solid var(--line); border-radius:8px;
    padding:8px 14px; cursor:pointer; text-decoration:none;
  }
  .btn:hover { border-color:var(--accent); color:var(--accent); }

  .cats { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
  .cat {
    font:inherit; font-size:12px; color:var(--muted); background:var(--panel);
    border:1px solid var(--line); border-radius:999px; padding:5px 11px;
    cursor:pointer; display:inline-flex; align-items:center; gap:6px;
    transition:border-color .12s, color .12s, background .12s;
  }
  .cat:hover { border-color:var(--line-strong); color:var(--fg); }
  .cat.on { background:var(--accent-bg); border-color:var(--accent-line); color:var(--accent); font-weight:600; }
  .cat .cnt { font-size:11px; opacity:.75; }

  .status-bar { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin:16px 0 10px; font-size:12px; color:var(--muted); }

  .cat-group { margin:0 0 26px; }
  .cat-head { display:flex; align-items:baseline; gap:10px; margin:0 0 10px; padding-bottom:6px; border-bottom:1px solid var(--line); }
  .cat-head h2 { margin:0; font-size:15px; color:var(--strong); letter-spacing:-.01em; }
  .cat-head .cnt { font-size:12px; color:var(--muted); }
  .cat-head .cat-meta { margin-left:auto; font-size:11.5px; color:var(--muted); }

  .grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 330px), 1fr)); gap:14px; }
  .card {
    display:flex; flex-direction:column; border:1px solid var(--line); border-radius:11px;
    background:var(--panel); overflow:hidden; transition:border-color .12s;
  }
  .card:hover { border-color:var(--line-strong); }
  .card-media {
    position:relative; display:flex; align-items:center; justify-content:center;
    background:var(--panel2); border-bottom:1px solid var(--line); aspect-ratio:4/3; overflow:hidden;
  }
  .card-media img { max-width:100%; max-height:100%; width:auto; height:auto; display:block; padding:10px; }
  .card-media .no-render {
    font-size:12px; color:var(--muted); text-align:center; padding:14px; line-height:1.5;
  }
  .card-body { padding:12px 13px 13px; display:flex; flex-direction:column; gap:6px; flex:1; }
  .card-body h3 { margin:0; font-size:13.5px; font-weight:650; color:var(--strong); line-height:1.35; }
  .card-body h3 a { color:inherit; text-decoration:none; }
  .card-body h3 a:hover { color:var(--accent); }
  .card-desc { margin:0; font-size:12px; line-height:1.5; color:var(--muted); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
  .card-foot { display:flex; align-items:center; gap:8px; margin-top:auto; padding-top:4px; flex-wrap:wrap; }
  .tag {
    font-size:10.5px; padding:2px 7px; border-radius:999px; border:1px solid var(--line);
    background:var(--panel2); color:var(--muted); white-space:nowrap;
  }
  .tag.solid { background:var(--accent-bg); border-color:var(--accent-line); color:var(--accent); }
  .card-foot .mcp-send-btn { margin-left:auto; }
  .ref-row { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:10px; }
  .ref-row code {
    flex:1 1 220px; min-width:0; padding:7px 10px; border-radius:8px; border:1px solid var(--line);
    background:var(--code-bg); color:var(--code-fg); font-family:var(--mono); font-size:12px; word-break:break-all;
  }
  .copy-status { min-height:1.2em; margin-top:6px; font-size:12px; color:var(--ok-fg); }

  .detail { display:grid; grid-template-columns:minmax(0,1.55fr) minmax(0,1fr); gap:20px; align-items:start; }
  @media (max-width:900px) { .detail { grid-template-columns:1fr; } }
  .detail-media {
    background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:14px;
    display:flex; align-items:center; justify-content:center; min-height:280px;
  }
  .detail-media img, .detail-media object { max-width:100%; height:auto; display:block; }
  .side { display:flex; flex-direction:column; gap:14px; }
  .panel { background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:14px 15px; }
  .panel h2 { margin:0 0 8px; font-size:13px; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); font-weight:650; }
  .panel p { margin:0 0 8px; font-size:13px; line-height:1.6; color:var(--text); }
  .panel p:last-child { margin-bottom:0; }
  .kv { display:grid; grid-template-columns:auto 1fr; gap:5px 12px; font-size:12.5px; }
  .kv dt { color:var(--muted); }
  .kv dd { margin:0; color:var(--text); font-family:var(--mono); font-size:12px; word-break:break-word; }
  pre.code {
    margin:0; padding:11px 12px; background:var(--code-bg); color:var(--code-fg);
    border:1px solid var(--line); border-radius:9px; font-family:var(--mono);
    font-size:11.5px; line-height:1.5; overflow:auto; max-height:340px; white-space:pre;
  }
  .opts { display:grid; gap:7px; }
  .opt { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.4fr); gap:10px; font-size:12.5px; align-items:start; }
  .opt .name { font-family:var(--mono); font-size:12px; color:var(--text); }
  .opt .choices { color:var(--muted); }
  .opt .choices b { color:var(--accent); font-weight:600; }
  .actions { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-top:12px; }
  .note { font-size:12px; color:var(--muted); line-height:1.6; }
  .note a { color:var(--accent); }
  .empty { padding:40px 20px; text-align:center; color:var(--muted); font-size:13px; line-height:1.7; }
  .empty code { font-family:var(--mono); font-size:12px; background:var(--code-bg); padding:2px 6px; border-radius:5px; }
`;

const SVG_DIAGRAMS_JS = `
  (function () {
    // The script is emitted in the document head, so it runs before the gallery
    // markup exists. Wait for the DOM, or the filters never bind.
    function boot() {
    // "Copy reference" puts a designer:diagram:<id> URI on the clipboard. The
    // detail page has no gallery root, so this binds before that check.
    Array.prototype.forEach.call(document.querySelectorAll("[data-copy-ref]"), function (button) {
      button.addEventListener("click", async function () {
        var status = document.querySelector("[data-copy-status]");
        var copied = false;
        try { await navigator.clipboard.writeText(button.getAttribute("data-copy-ref")); copied = true; } catch (error) {}
        if (status) status.textContent = copied ? "Copied" : "Select the reference and copy it with your keyboard.";
      });
    });
    var root = document.getElementById("svg-diagrams-root");
    if (!root) return;
    var input = document.getElementById("svg-diagrams-q");
    // The filter chips sit above the card grid, outside the root element, so
    // they are found by their own attribute rather than by scoping to root.
    var chips = Array.prototype.slice.call(document.querySelectorAll("[data-filter-cat]"));
    var cards = Array.prototype.slice.call(root.querySelectorAll("[data-card]"));
    var count = document.getElementById("svg-diagrams-count");
    var empty = document.getElementById("svg-diagrams-empty");
    var groups = Array.prototype.slice.call(root.querySelectorAll("[data-group]"));

    function apply() {
      var q = (input && input.value || "").trim().toLowerCase();
      var cat = root.getAttribute("data-active-category") || "";
      var shown = 0;
      cards.forEach(function (card) {
        var text = (card.getAttribute("data-search") || "").toLowerCase();
        var cardCat = card.getAttribute("data-cat") || "";
        var okQ = !q || text.indexOf(q) !== -1;
        var okC = !cat || cardCat.split(" ").indexOf(cat) !== -1;
        var visible = okQ && okC;
        card.hidden = !visible;
        if (visible) shown++;
      });
      groups.forEach(function (group) {
        var any = group.querySelector("[data-card]:not([hidden])");
        group.hidden = !any;
      });
      if (count) count.textContent = shown + " of " + cards.length + " rendered diagrams";
      if (empty) empty.hidden = shown !== 0;
    }

    // One page serves every category. A category in the address bar, as in
    // /svg-diagrams?category=chart, starts the page on that chip, and a click
    // writes the category back, so a filtered view can be linked and reloaded.
    function select(chip, sync) {
      chips.forEach(function (c) { c.classList.remove("on"); c.setAttribute("aria-pressed", "false"); });
      chip.classList.add("on");
      chip.setAttribute("aria-pressed", "true");
      var cat = chip.getAttribute("data-filter-cat") || "";
      root.setAttribute("data-active-category", cat);
      if (sync && window.history && window.history.replaceState) {
        window.history.replaceState(null, "", cat ? "?category=" + encodeURIComponent(cat) : window.location.pathname);
      }
      apply();
    }

    if (input) {
      input.addEventListener("input", apply);
      input.addEventListener("search", apply);
    }
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () { select(chip, true); });
    });
    var wanted = new URLSearchParams(window.location.search).get("category");
    var start = chips.filter(function (chip) { return chip.getAttribute("data-filter-cat") === wanted; })[0];
    if (start) select(start, false);
    else apply();
    }
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
  })();
`;

/** The SVG Diagrams pillar strip. */
export function svgDiagramsSubnav(active, counts = {}) {
  return subnav(
    [
      { href: "/svg-diagrams", label: "All Diagrams", key: "svg-diagrams", count: counts.total },
    ],
    active,
  );
}

function tagList(categories) {
  return (categories || [])
    .map((c) => `<span class="tag">${esc(c.replace(/-/g, " "))}</span>`)
    .join("");
}

function cardHtml(design, { showCategory = false } = {}) {
  const href = `/svg-diagrams/${encodeURIComponent(design.id)}`;
  const search = [design.title, design.description, design.usageNote, (design.categories || []).join(" ")]
    .filter(Boolean)
    .join(" ");
  const media = design.thumb
    ? `<img src="/svg-diagrams/${encodeURIComponent(design.id)}.webp" alt="${esc(design.title)} preview" loading="lazy" decoding="async" width="${design.thumbWidth || 1200}" height="${design.thumbHeight || 900}">`
    : `<div class="no-render">Index entry<br>render on demand</div>`;
  return `<article class="card" data-card data-cat="${esc((design.categories || []).join(" "))}" data-search="${esc(search)}">
  <div class="card-media">${media}</div>
  <div class="card-body">
    <h3><a href="${href}">${esc(design.title)}</a></h3>
    ${design.description ? `<p class="card-desc">${esc(design.description)}</p>` : ""}
    <div class="card-foot">
      ${showCategory ? tagList(design.categories) : ""}
      ${design.svg ? "" : `<span class="tag">index only</span>`}
      ${mcpButton(`designer:diagram:${design.id}`, design.title, { compact: true })}
    </div>
  </div>
</article>`;
}

/**
 * The gallery page. `catalog` is the index written by the fetcher;
 * `facets` carries the per-category counts.
 */
export function svgDiagramsHtml(catalog, facets) {
  const designs = catalog.designs || [];
  const rendered = designs.filter((d) => d.svg);
  const css = shellStyle("svg-diagrams", SVG_DIAGRAMS_CSS);
  const js = `<script>${SVG_DIAGRAMS_JS}</script>`;

  if (!designs.length) {
    return `<!DOCTYPE html><html lang="en">${shellHead(`<title>SVG Diagrams · Designer</title>\n${css + js}`)}
${nav("svg-diagrams")}
<main id="main-content" class="wrap">
  <div class="hero"><h1>SVG Diagrams</h1></div>
  <p class="lead">Rendered vector diagrams from the svgdiagram.ai template library, baked offline and searchable by shape of content.</p>
  <div class="empty">
    The SVG Diagrams layer is not baked yet.<br>
    Run <code>npm run svg-diagrams</code> to fetch it, then <code>npm run bake</code>.
  </div>
</main>
</body></html>`;
  }

  const chips = [
    `<button type="button" class="cat on" data-filter-cat="" aria-pressed="true">All <span class="cnt">${facets.total}</span></button>`,
    ...facets.categories.map(
      (c) =>
        `<button type="button" class="cat" data-filter-cat="${esc(c.id)}" aria-pressed="false">${esc(c.title)} <span class="cnt">${c.total}</span></button>`,
    ),
  ].join("");

  // Group the rendered subset by category so the page reads as a library.
  const byCategory = new Map();
  for (const design of rendered) {
    const primary = (design.categories || [])[0] || "other";
    if (!byCategory.has(primary)) byCategory.set(primary, []);
    byCategory.get(primary).push(design);
  }
  const titleFor = new Map(facets.categories.map((c) => [c.id, c.title]));
  const groups = [...byCategory.entries()]
    .sort((a, b) => (titleFor.get(a[0]) || a[0]).localeCompare(titleFor.get(b[0]) || b[0]))
    .map(([cat, list]) => {
      const title = titleFor.get(cat) || cat.replace(/-/g, " ");
      const total = facets.categories.find((c) => c.id === cat)?.total ?? list.length;
      return `<section class="cat-group" data-group>
  <div class="cat-head">
    <h2>${esc(title)}</h2>
    <span class="cnt">${list.length} rendered${total > list.length ? ` of ${total}` : ""}</span>
    <span class="cat-meta"><a href="/svg-diagrams?category=${encodeURIComponent(cat)}">${esc(cat)}</a></span>
  </div>
  <div class="grid">${list.map((d) => cardHtml(d)).join("")}</div>
</section>`;
    })
    .join("");

  return `<!DOCTYPE html><html lang="en">${shellHead(`<title>SVG Diagrams · ${designs.length} diagrams</title>\n${css + js}`)}
${nav("svg-diagrams")}
${svgDiagramsSubnav("svg-diagrams", { total: facets.total })}
<main id="main-content" class="wrap">
  <div class="hero">
    <h1>SVG Diagrams</h1>
    <span class="btn" aria-hidden="true">${rendered.length === designs.length ? `${rendered.length} rendered diagrams` : `${rendered.length} of ${designs.length} rendered`}</span>
  </div>
  <p class="lead">Vector diagrams for timelines, flowcharts, architecture, org charts, SWOT, funnels and more. Pick a layout by the shape of your content, then fill it. Rendered output is free for commercial use with no credit line. The templates belong to svgdiagram.ai and are not redistributed here.</p>

  <div class="toolbar">
    <div class="search-row">
      <input id="svg-diagrams-q" type="search" placeholder="Search by shape of content: customer journey, pros and cons, team structure…" aria-label="Search diagrams">
      <a class="btn" href="/api/svg-diagrams">JSON index</a>
    </div>
    <div class="cats" role="group" aria-label="Filter by category">${chips}</div>
  </div>

  <div class="status-bar">
    <span id="svg-diagrams-count">${rendered.length} rendered diagrams</span>
    <span>Diagrams drawn from templates are free for commercial use &middot; <a href="https://svgdiagram.ai/terms">Licence</a></span>
  </div>

  <div id="svg-diagrams-root" data-active-category="">
    <div id="svg-diagrams-empty" class="empty" hidden>No rendered diagram matches that search.</div>
    ${groups}
  </div>
</main>
</body></html>`;
}

/**
 * The detail page for one design: the rendered SVG, how to place it in a
 * document, and how svgdiagram.ai draws new content into the layout.
 */
export function svgDiagramDetailHtml(design, detail, { catalog = null } = {}) {
  const css = shellStyle("svg-diagrams", SVG_DIAGRAMS_CSS);
  const js = `<script>${SVG_DIAGRAMS_JS}</script>`;
  const href = `/svg-diagrams/${encodeURIComponent(design.id)}`;
  const media = design.svg
    ? `<img src="/svg-diagrams/${encodeURIComponent(design.id)}.webp" alt="${esc(design.title)}" width="1200" height="900">`
    : `<div class="no-render">This design is indexed but has no baked render.<br>Render it live with the svgdiagram.ai MCP server.</div>`;

  const options = detail?.options || {};
  const optionRows = Object.entries(options)
    .map(([name, spec]) => {
      const label = spec?.label ? `${spec.label}` : name;
      const choices = spec?.choices
        ? `${spec.choices.join(" · ")} <b>(default: ${esc(spec.default ?? "none")})</b>`
        : spec?.type === "boolean"
          ? `boolean <b>(default: ${spec.default === false ? "false" : "true"})</b>`
          : esc(spec?.type || "value");
      return `<div class="opt"><span class="name">${esc(name)}</span><span class="choices">${esc(label)}: ${choices}</span></div>`;
    })
    .join("");

  const schema = detail?.contentSchema
    ? `<pre class="code">${esc(JSON.stringify(detail.contentSchema, null, 2))}</pre>`
    : "";
  const example = detail?.example
    ? `<pre class="code">${esc(JSON.stringify(detail.example, null, 2))}</pre>`
    : "";

  const related = (catalog?.designs || [])
    .filter((d) => d.id !== design.id && d.svg && (d.categories || []).some((c) => (design.categories || []).includes(c)))
    .slice(0, 6);

  return `<!DOCTYPE html><html lang="en">${shellHead(`<title>${esc(design.title)} · SVG Diagrams</title>\n${css + js}`)}
${nav("svg-diagrams")}
${svgDiagramsSubnav("svg-diagrams")}
<main id="main-content" class="wrap">
  <div class="hero">
    <h1>${esc(design.title)}</h1>
    <a class="btn" href="/svg-diagrams">&larr; All diagrams</a>
  </div>
  <p class="lead">${esc(design.description || "")}</p>

  <div class="detail" style="margin-top:18px">
    <div class="detail-media">${media}</div>
    <div class="side">
      <div class="panel">
        <h2>Design</h2>
        <dl class="kv">
          <dt>id</dt><dd>${esc(design.id)}</dd>
          <dt>categories</dt><dd>${esc((design.categories || []).join(", "))}</dd>
          ${design.width ? `<dt>size</dt><dd>${design.width} &times; ${design.height}</dd>` : ""}
          ${design.bytes ? `<dt>svg</dt><dd>${(design.bytes / 1024).toFixed(0)} KB</dd>` : ""}
        </dl>
        ${design.usageNote ? `<p class="note" style="margin-top:10px">${esc(design.usageNote)}</p>` : ""}
        <div class="actions">
          ${design.svg ? `<a class="btn" href="/svg-diagrams/${encodeURIComponent(design.id)}.svg" download>Download SVG</a>` : ""}
          ${mcpButton(`designer:diagram:${design.id}`, design.title)}
        </div>
      </div>

      ${design.svg ? `<div class="panel">
        <h2>Use it in a document</h2>
        <p class="note">This is a finished vector file, checked in a real slide and a real page. Its labels are an example. To use your own words, edit the <code>&lt;text&gt;</code> elements.</p>
        <div class="ref-row"><code>designer:diagram:${esc(design.id)}</code><button type="button" class="btn" data-copy-ref="designer:diagram:${esc(design.id)}">Copy reference</button></div>
        <p class="copy-status" data-copy-status role="status"></p>
        <p class="note">Give the reference to an agent that runs the designer MCP server. It answers with the file and the steps for a deck, a page, or a PDF.</p>
      </div>` : ""}

      <div class="panel">
        <h2>Draw new content into this layout</h2>
        <p class="note">This layout belongs to svgdiagram.ai, which draws new content into it over the network. Call its MCP server (<code>list_diagram_designs</code>, <code>get_diagram_design</code>, <code>render_diagram</code>), or post ${schema ? "the schema below" : "its schema"} to <code>POST /rest/v1/designs/${esc(design.id)}/render</code>. Nothing in this gallery does that for you.</p>
        ${detail?.guidance ? `<p class="note" style="margin-top:8px">${esc(detail.guidance)}</p>` : ""}
      </div>

      ${optionRows ? `<div class="panel"><h2>Style options</h2><div class="opts">${optionRows}</div></div>` : ""}
      ${schema ? `<div class="panel"><h2>Content schema</h2>${schema}</div>` : ""}
      ${example ? `<div class="panel"><h2>Example content</h2>${example}</div>` : ""}
    </div>
  </div>

  ${related.length ? `<section class="cat-group" style="margin-top:28px">
  <div class="cat-head"><h2>Related layouts</h2></div>
  <div class="grid">${related.map((d) => cardHtml(d)).join("")}</div>
</section>` : ""}
</main>
</body></html>`;
}
