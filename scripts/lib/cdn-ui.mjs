/**
 * cdn-ui.mjs — Visual offline browsers powered by the cached CDN assets in /assets/.
 *
 *   - /components/icons   Searchable icon browser: Lucide (local lucide.min.js) plus baked
 *                         Tabler, Phosphor, Hugeicons and Radix packs, with size/stroke/color
 *                         controls + Copy SVG / React JSX
 *   - /components/charts  Live interactive Chart.js, Apache ECharts, ApexCharts, D3.js,
 *                         and Tabulator Data Grid gallery from local vendor bundles
 *   - /components/fonts   Live type specimen tester for every baked @fontsource family (fonts.mjs)
 */

import { shellHead, shellStyle, nav } from "./ui.mjs";
import { componentsSubnav } from "./components-ui.mjs";
import { ICON_PACKS } from "./icon-packs.mjs";
import { BAKED_FONTS, fontFallback } from "./fonts.mjs";
import { CHART_LIBRARIES, CHART_CATEGORIES, CHART_EXAMPLES, buildChartSnippet } from "./chart-examples.mjs";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function assetUrl(manifest, rel) {
  if (!manifest?.version) return "";
  return `/assets/${manifest.version}/starter/${rel}`;
}

function pkgVersion(manifest, name) {
  return (manifest?.packages || []).find((p) => p.name === name)?.version || "";
}

const CDN_BASE_CSS = `
  .cdn-wrap { max-width: 1500px; margin: 0 auto; padding: 22px clamp(14px, 3vw, 32px) 72px; }
  .cdn-wrap h1 { margin: 0; font-size: clamp(22px, 3vw, 28px); font-weight: 700; letter-spacing: -.02em; color: var(--strong); }
  .cdn-lead { margin: 5px 0 18px; color: var(--muted); font-size: 13.5px; max-width: 78ch; }
  .cdn-bar {
    display: flex; flex-wrap: wrap; align-items: center; gap: 10px;
    padding: 12px 14px; background: var(--panel); border: 1px solid var(--line); border-radius: 12px; margin-bottom: 14px;
  }
  .cdn-bar input[type="search"], .cdn-bar input[type="text"], .cdn-bar select {
    padding: 7px 11px; border-radius: 8px; border: 1px solid var(--line);
    background: var(--panel2); color: var(--fg); font: inherit; font-size: 13px;
  }
  .cdn-bar input[type="search"] { flex: 1 1 240px; min-width: 180px; }
  .cdn-ctl { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); }
  .cdn-ctl input[type="range"] { width: 88px; accent-color: var(--accent); }
  .cdn-ctl input[type="color"] { width: 28px; height: 26px; border: 1px solid var(--line); border-radius: 6px; padding: 2px; background: var(--panel2); cursor: pointer; }
  .cdn-count { font-size: 12.5px; color: var(--muted); margin: 0 0 12px; }
  .cdn-pill {
    display: inline-flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 999px;
    border: 1px solid var(--line); background: var(--panel2); color: var(--fg); font: inherit; font-size: 12px; cursor: pointer;
  }
  .cdn-pill:hover { border-color: var(--accent); }
  .cdn-pill[aria-pressed="true"] { background: var(--accent-bg); border-color: var(--accent-line); color: var(--strong); font-weight: 600; }
  .cdn-btn {
    padding: 6px 12px; border-radius: 8px; border: 1px solid var(--line);
    background: var(--panel2); color: var(--strong); font: inherit; font-size: 12.5px; font-weight: 550; cursor: pointer;
  }
  .cdn-btn:hover { border-color: var(--accent); }
  .cdn-btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
  .cdn-note {
    margin-top: 22px; padding: 12px 15px; border-radius: 10px; border: 1px solid var(--line);
    background: var(--panel); color: var(--muted); font-size: 12.5px; line-height: 1.6;
  }
  .cdn-note code { font-family: var(--mono); background: var(--code-bg); color: var(--code-fg); padding: 1px 5px; border-radius: 4px; border: 1px solid var(--line); }
`;

const CDN_STYLE_LINK = shellStyle("cdn", CDN_BASE_CSS);

/**
 * /components/icons: searchable offline icon browser. Lucide renders from
 * the vendored lucide.min.js; Tabler, Phosphor, Hugeicons and Radix load
 * their baked JSON (frontend/icon-packs.mjs) only when picked.
 */
export function iconsBrowserHtml({ manifest, counts = {} }) {
  const lucideJs = assetUrl(manifest, "vendor/lucide.min.js");
  const lucideVer = pkgVersion(manifest, "lucide");
  const baked = manifest?.iconPacks || {};
  // Client-side pack config. JSX snippets are rendered once with a
  // placeholder name and filled in by the page, so the import hints come
  // from the same ICON_PACKS entry design_resolve uses.
  const packs = ICON_PACKS.filter((p) => (p.file ? baked[p.id] : lucideJs)).map((p) => ({
    id: p.id,
    name: p.name,
    pkg: p.pkg,
    license: p.license,
    viewBox: p.viewBox,
    stroke: p.stroke,
    strokeWidth: p.strokeWidth || 0,
    version: p.file ? baked[p.id].version : lucideVer,
    count: p.file ? Object.values(baked[p.id].counts || {}).reduce((a, b) => a + b, 0) : 0,
    url: p.file ? baked[p.id].url : "",
    variants: p.variants.map((v) => ({ ...v, jsx: p.jsx("zzname" + v.suffix) })),
  }));
  const pills = packs.map((p, i) => `<button type="button" class="cdn-pill" data-pack="${esc(p.id)}"${p.url ? ` data-src="${esc(p.url)}"` : ""} aria-pressed="${i === 0}">${esc(p.name)}${p.count ? ` <span class="ic-pill-n">${p.count.toLocaleString("en-US")}</span>` : ""}</button>`).join("");
  const otherPacks = packs.filter((p) => p.id !== "lucide").map((p) => `<code>${esc(p.pkg)}</code>`).join(", ");
  const configJson = JSON.stringify(packs).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${shellHead(CDN_STYLE_LINK)}
<title>Offline Icons Browser — ${packs.length} icon packs</title>
<style>
.icon-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 10px; --ic-size: 24px; --ic-stroke: 2; --ic-color: currentColor; }
.icon-grid svg { width: var(--ic-size); height: var(--ic-size); color: var(--ic-color); }
.icon-grid svg[stroke="currentColor"] { stroke-width: var(--ic-stroke); }
.icon-card {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
  padding: 14px 8px 11px; border: 1px solid var(--line); border-radius: 10px;
  background: var(--panel); color: var(--fg); cursor: pointer; font: inherit; text-align: center;
  transition: border-color .12s ease, transform .12s ease;
  content-visibility: auto; contain-intrinsic-size: auto 92px;
}
.icon-card:hover { border-color: var(--accent); transform: translateY(-1px); }
.icon-card span { font-size: 11px; color: var(--muted); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.icon-packs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
.ic-pill-n { font-size: 10.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
.icon-pager { display: flex; justify-content: center; gap: 10px; margin-top: 22px; }
.icon-pager[hidden] { display: none; }
.cdn-ctl[aria-disabled="true"] { opacity: .45; }
.icon-dlg {
  width: min(560px, calc(100% - 24px)); border: 1px solid var(--line); border-radius: 14px;
  background: var(--panel); color: var(--fg); padding: 18px;
}
.icon-dlg::backdrop { background: rgba(6, 8, 12, .68); }
.icon-dlg header { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
.icon-dlg header h2 { margin: 0; font-size: 17px; color: var(--strong); }
.icon-preview-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
.icon-tile { display: grid; place-items: center; height: 96px; border-radius: 10px; border: 1px solid var(--line); }
.icon-tile.light { background: #ffffff; color: #111827; }
.icon-tile.dark { background: #0d0f12; color: #f3f4f6; }
.icon-dlg pre { background: var(--code-bg); color: var(--code-fg); border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; font-size: 11.5px; overflow-x: auto; margin: 8px 0; font-family: var(--mono); }
.icon-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; align-items: center; }
.icon-actions [hidden] { display: none; }
.icon-status { font-size: 12px; color: var(--ok-fg); }
</style>
</head>
<body>
${nav("icons")}
${componentsSubnav("icons", counts)}
<main class="cdn-wrap">
  <h1>Icons Browser</h1>
  <p class="cdn-lead">${packs.length} icon packs rendered 100% offline: Lucide from the cached <code>lucide.min.js</code>${lucideVer ? ` (v${esc(lucideVer)})` : ""}${otherPacks ? `, plus ${otherPacks} baked to local SVG data at build time` : ""}. Click any icon to copy raw SVG or the React import.</p>

  ${packs.length ? `
  <div class="icon-packs" role="group" aria-label="Icon pack">${pills}</div>
  <div class="cdn-bar">
    <input id="ic-q" type="search" placeholder="Search icons (arrow, chart, shield, sparkle, user...)" aria-label="Search icons" autocomplete="off">
    <label class="cdn-ctl" id="ic-variant-wrap" hidden>Style <select id="ic-variant" aria-label="Icon style"></select></label>
    <label class="cdn-ctl">Size <input id="ic-size" type="range" min="16" max="44" value="24"><span id="ic-size-v">24px</span></label>
    <label class="cdn-ctl" id="ic-stroke-wrap">Stroke <input id="ic-stroke" type="range" min="1" max="3" step="0.25" value="2"><span id="ic-stroke-v">2</span></label>
    <label class="cdn-ctl">Color <input id="ic-color" type="color" value="#7c8cff"><button type="button" id="ic-color-reset" class="cdn-btn" style="padding:3px 7px;font-size:11px">Auto</button></label>
  </div>
  <p id="ic-count" class="cdn-count" role="status">Loading icons…</p>
  <div id="ic-grid" class="icon-grid">
    ${Array.from({ length: 18 }, () => '<div class="skel" style="height:86px;border-radius:10px" aria-hidden="true"></div>').join("")}
  </div>
  <div id="ic-pager" class="icon-pager" hidden>
    <button type="button" id="ic-more" class="cdn-btn">Show more icons</button>
  </div>

  <dialog id="ic-dlg" class="icon-dlg" closedby="any" aria-labelledby="ic-dlg-title">
    <header><h2 id="ic-dlg-title"></h2><button type="button" id="ic-close" class="cdn-btn">Close</button></header>
    <div class="icon-preview-row">
      <div class="icon-tile light" id="ic-tile-light"></div>
      <div class="icon-tile dark" id="ic-tile-dark"></div>
    </div>
    <pre><code id="ic-code"></code></pre>
    <div class="icon-actions">
      <button type="button" id="ic-copy-svg" class="cdn-btn primary">Copy SVG</button>
      <button type="button" id="ic-copy-jsx" class="cdn-btn">Copy React JSX</button>
      <button type="button" id="ic-copy-html" class="cdn-btn">Copy HTML</button>
      <button type="button" id="ic-send-mcp" class="mcp-send-btn" data-mcp-ref="" data-mcp-label="">+ Send to MCP</button>
      <span id="ic-status" class="icon-status" role="status"></span>
    </div>
  </dialog>

  <div class="cdn-note">
    <strong>Using these icons in code:</strong>
    Copy SVG works anywhere with no dependency. The React snippet names the upstream package for each pack; <code>lucide-react</code> and <code>@phosphor-icons/react</code> also load offline through the gallery's import map on <a href="/assets">Assets &amp; Docs</a>.
  </div>

  ${lucideJs ? `<script src="${esc(lucideJs)}"></script>` : ""}
  <script>
  (function(){
    var PACKS = ${configJson};
    var grid = document.getElementById('ic-grid');
    var qEl = document.getElementById('ic-q');
    var sizeEl = document.getElementById('ic-size');
    var sizeV = document.getElementById('ic-size-v');
    var strokeEl = document.getElementById('ic-stroke');
    var strokeV = document.getElementById('ic-stroke-v');
    var strokeWrap = document.getElementById('ic-stroke-wrap');
    var variantEl = document.getElementById('ic-variant');
    var variantWrap = document.getElementById('ic-variant-wrap');
    var colorEl = document.getElementById('ic-color');
    var colorReset = document.getElementById('ic-color-reset');
    var countEl = document.getElementById('ic-count');
    var pagerEl = document.getElementById('ic-pager');
    var moreBtn = document.getElementById('ic-more');
    var dlg = document.getElementById('ic-dlg');
    var dlgTitle = document.getElementById('ic-dlg-title');
    var tileLight = document.getElementById('ic-tile-light');
    var tileDark = document.getElementById('ic-tile-dark');
    var codeEl = document.getElementById('ic-code');
    var statusEl = document.getElementById('ic-status');
    var htmlBtn = document.getElementById('ic-copy-html');
    var pills = Array.prototype.slice.call(document.querySelectorAll('[data-pack]'));

    var customColor = '';
    var PAGE = 120;
    var shown = PAGE;
    var rendered = 0;
    var pack = PACKS[0];
    var variant = pack.variants[0];
    var data = {};      // packId -> { variantId: [{ name, inner, search }] }
    var loading = {};   // packId -> Promise
    var allIcons = [];
    var filtered = [];
    var selected = null;

    function toKebab(name) {
      return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').toLowerCase();
    }
    function toPascal(kebab) {
      return kebab.split('-').filter(Boolean).map(function(w){ return w.charAt(0).toUpperCase() + w.slice(1); }).join('');
    }
    function isStroke() { return pack.stroke && !variant.fill; }
    // Outer <svg> per pack: stroke packs draw with currentColor strokes,
    // fill packs (Phosphor, Radix, Tabler filled) with currentColor fills.
    function buildSvg(inner, size, stroke, color) {
      var c = color || 'currentColor';
      var attrs = isStroke()
        ? 'fill="none" stroke="' + c + '" stroke-width="' + stroke + '" stroke-linecap="round" stroke-linejoin="round"'
        : 'fill="' + c + '"';
      return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="' + pack.viewBox + '" ' + attrs + '>' + inner + '</svg>';
    }
    function rows(list) {
      return list.map(function(r){ return { name: r[0], inner: r[1], search: (r[0] + ' ' + r[0].replace(/-/g, ' ')).toLowerCase() }; });
    }
    function lucideRows() {
      if (!window.lucide || !window.lucide.icons) return null;
      return Object.keys(window.lucide.icons).sort().map(function(name){
        var inner = window.lucide.icons[name].map(function(node){
          var a = node[1] || {};
          return '<' + node[0] + Object.keys(a).map(function(k){ return ' ' + k + '="' + String(a[k]).replace(/"/g, '&quot;') + '"'; }).join('') + '/>';
        }).join('');
        return [toKebab(name), inner];
      });
    }
    function load(p) {
      if (data[p.id]) return Promise.resolve(data[p.id]);
      if (loading[p.id]) return loading[p.id];
      if (p.id === 'lucide') {
        var lr = lucideRows();
        if (!lr) return Promise.reject(new Error('Local lucide.min.js did not expose window.lucide.icons.'));
        data.lucide = { outline: rows(lr) };
        return Promise.resolve(data.lucide);
      }
      var pill = pills.filter(function(b){ return b.dataset.pack === p.id; })[0];
      loading[p.id] = fetch(pill.getAttribute('data-src')).then(function(r){
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function(json){
        var out = {};
        Object.keys(json.variants || {}).forEach(function(v){ out[v] = rows(json.variants[v]); });
        data[p.id] = out;
        return out;
      }).finally(function(){ delete loading[p.id]; });
      return loading[p.id];
    }

    function applyIconVars() {
      var size = Number(sizeEl.value);
      var stroke = Number(strokeEl.value);
      sizeV.textContent = size + 'px';
      strokeV.textContent = String(stroke);
      grid.style.setProperty('--ic-size', size + 'px');
      grid.style.setProperty('--ic-stroke', String(stroke));
      grid.style.setProperty('--ic-color', customColor || 'currentColor');
      strokeEl.disabled = !isStroke();
      strokeWrap.setAttribute('aria-disabled', String(!isStroke()));
    }

    function label() { return pack.name + (pack.variants.length > 1 ? ' ' + variant.label : '') + ' icons'; }
    function render(append) {
      applyIconVars();
      var target = Math.min(filtered.length, shown);
      var start = (append && rendered > 0 && rendered < target) ? rendered : 0;
      var frag = document.createDocumentFragment();
      for (var i = start; i < target; i++) {
        var ic = filtered[i];
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'icon-card';
        btn.innerHTML = buildSvg(ic.inner, 24, pack.strokeWidth || 2, '') + '<span></span>';
        btn.lastChild.textContent = ic.name;
        btn.title = ic.name;
        btn.dataset.idx = String(i);
        frag.appendChild(btn);
      }
      if (start === 0) grid.replaceChildren(frag);
      else grid.appendChild(frag);
      rendered = target;
      countEl.textContent = filtered.length === allIcons.length
        ? allIcons.length + ' ' + label()
        : filtered.length + ' of ' + allIcons.length + ' ' + label();
      pagerEl.hidden = filtered.length <= shown;
      if (filtered.length > shown) {
        moreBtn.textContent = 'Show ' + Math.min(PAGE, filtered.length - shown) + ' more (' + (filtered.length - shown) + ' left)';
      }
    }

    function filter(reset) {
      if (reset) shown = PAGE;
      var terms = qEl.value.trim().toLowerCase().split(/\\s+/).filter(Boolean);
      filtered = terms.length
        ? allIcons.filter(function(ic){ return terms.every(function(t){ return ic.search.indexOf(t) >= 0; }); })
        : allIcons;
      render();
    }

    function syncUrl() {
      var sp = new URLSearchParams(location.search);
      if (pack.id === PACKS[0].id) sp.delete('pack'); else sp.set('pack', pack.id);
      if (variant.id === pack.variants[0].id) sp.delete('style'); else sp.set('style', variant.id);
      var qs = sp.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    }

    function selectPack(id, variantId) {
      var next = PACKS.filter(function(p){ return p.id === id; })[0] || PACKS[0];
      pack = next;
      variant = pack.variants.filter(function(v){ return v.id === variantId; })[0] || pack.variants[0];
      pills.forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.pack === pack.id)); });
      variantEl.replaceChildren.apply(variantEl, pack.variants.map(function(v){
        var o = document.createElement('option'); o.value = v.id; o.textContent = v.label; o.selected = v.id === variant.id; return o;
      }));
      variantWrap.hidden = pack.variants.length < 2;
      if (pack.strokeWidth) { strokeEl.value = String(pack.strokeWidth); }
      syncUrl();
      countEl.textContent = 'Loading ' + pack.name + ' icons…';
      var want = pack;
      load(pack).then(function(d){
        if (want !== pack) return;
        allIcons = d[variant.id] || [];
        filter(true);
      }).catch(function(err){
        if (want !== pack) return;
        allIcons = []; filtered = [];
        grid.replaceChildren();
        countEl.textContent = 'Could not load ' + pack.name + ': ' + err.message;
      });
    }

    function openIcon(ic) {
      selected = ic;
      var size = Number(sizeEl.value);
      var stroke = Number(strokeEl.value);
      var refName = ic.name + variant.suffix;
      dlgTitle.textContent = pack.name + ': ' + refName;
      tileLight.innerHTML = buildSvg(ic.inner, 40, stroke, customColor);
      tileDark.innerHTML = buildSvg(ic.inner, 40, stroke, customColor);
      var comp = toPascal(ic.name);
      codeEl.textContent = (variant.jsx.import + '\\n' + variant.jsx.tag).replace(/Zzname/g, comp);
      htmlBtn.hidden = pack.id !== 'lucide';
      var mcpIc = document.getElementById('ic-send-mcp');
      if (mcpIc) {
        mcpIc.setAttribute('data-mcp-ref', 'designer:icon:' + pack.id + ':' + refName);
        mcpIc.setAttribute('data-mcp-label', pack.name + ' Icon: ' + refName);
        if (window.DesignerMCP) window.DesignerMCP.syncButtons();
      }
      statusEl.textContent = '';
      dlg.showModal();
    }

    async function copyText(text, what) {
      try {
        await navigator.clipboard.writeText(text);
        statusEl.textContent = what + ' copied';
      } catch (e) {
        statusEl.textContent = 'Clipboard unavailable';
      }
    }

    grid.addEventListener('click', function(e){
      var card = e.target.closest('.icon-card');
      if (!card) return;
      var ic = filtered[Number(card.dataset.idx)];
      if (ic) openIcon(ic);
    });
    pills.forEach(function(b){ b.addEventListener('click', function(){ selectPack(b.dataset.pack); }); });
    variantEl.addEventListener('change', function(){ selectPack(pack.id, variantEl.value); });
    document.getElementById('ic-close').addEventListener('click', function(){ dlg.close(); });
    document.getElementById('ic-copy-svg').addEventListener('click', function(){
      if (!selected) return;
      copyText(buildSvg(selected.inner, Number(sizeEl.value), Number(strokeEl.value), customColor), 'SVG');
    });
    document.getElementById('ic-copy-jsx').addEventListener('click', function(){
      if (!selected) return;
      copyText(codeEl.textContent, 'React JSX');
    });
    htmlBtn.addEventListener('click', function(){
      if (!selected) return;
      copyText('<i data-lucide="' + selected.name + '"></i>', 'HTML');
    });
    var icTimer = 0;
    qEl.addEventListener('input', function(){
      clearTimeout(icTimer);
      icTimer = setTimeout(function(){ filter(true); }, 80);
    });
    sizeEl.addEventListener('input', applyIconVars);
    strokeEl.addEventListener('input', applyIconVars);
    colorEl.addEventListener('input', function(){ customColor = colorEl.value; applyIconVars(); });
    colorReset.addEventListener('click', function(){ customColor = ''; applyIconVars(); });
    moreBtn.addEventListener('click', function(){ shown += PAGE; render(true); });

    var initial = new URLSearchParams(location.search);
    selectPack(initial.get('pack') || PACKS[0].id, initial.get('style'));
  })();
  </script>` : '<p class="cdn-lead">Frontend assets have not been built yet. Run <code>npm run frontend:build</code>.</p>'}
</main>
</body>
</html>`;
}

/**
 * /components/charts — Live interactive Charts & Data Visualization gallery from local vendor bundles.
 */
export function chartsBrowserHtml({ manifest, counts = {} }) {
  const chartJs = assetUrl(manifest, "vendor/chart.umd.min.js");
  const echartsJs = assetUrl(manifest, "vendor/echarts.min.js");
  const apexJs = assetUrl(manifest, "vendor/apexcharts.min.js");
  const apexCss = assetUrl(manifest, "css/apexcharts.css");
  const d3Js = assetUrl(manifest, "vendor/d3.min.js");
  const tabJs = assetUrl(manifest, "vendor/tabulator.min.js");
  const tabCss = assetUrl(manifest, "css/tabulator.min.css");

  const assets = { chartJs, echartsJs, apexJs, apexCss, d3Js, tabJs, tabCss };
  const libMeta = new Map(
    CHART_LIBRARIES.map((l) => [l.id, { ...l, version: pkgVersion(manifest, l.pkg) }])
  );
  const libCounts = CHART_LIBRARIES.map((l) => ({
    ...l,
    version: pkgVersion(manifest, l.pkg),
    count: CHART_EXAMPLES.filter((e) => e.lib === l.id).length,
  }));

  const cardsHtml = CHART_EXAMPLES.map((ex) => {
    const lib = libMeta.get(ex.lib);
    const cat = CHART_CATEGORIES.find((c) => c.id === ex.category);
    const badgeText = lib ? `${lib.name}${lib.version ? " " + lib.version : ""}` : ex.lib;
    const mcpRef = `designer:chart:${ex.lib}:${ex.slug}`;
    const mcpLabel = `${lib?.name || ex.lib}: ${ex.title}`;
    const stageHtml = ex.lib === "chartjs"
      ? `<div class="viz-canvas-wrap"><canvas id="${esc(ex.domId)}"></canvas></div>`
      : ex.lib === "tabulator"
      ? `<div id="${esc(ex.domId)}"></div>`
      : `<div id="${esc(ex.domId)}" style="width:100%;height:245px"></div>`;
    const snippet = buildChartSnippet(ex, assets);
    const searchBlob = `${ex.title} ${ex.chartType || ""} ${ex.description} ${ex.docNote || ""} ${lib?.name || ex.lib} ${cat?.label || ex.category}`.toLowerCase();

    return `
    <section class="viz-card${ex.fullWidth ? " viz-full" : ""}" data-lib="${esc(ex.lib)}" data-cat="${esc(ex.category)}" data-search="${esc(searchBlob)}">
      <div class="viz-head">
        <div class="viz-title-wrap">
          <strong>${esc(ex.title)}</strong>
          <span class="viz-cat">${esc(cat?.label || ex.category)}</span>
          ${ex.chartType ? `<code class="viz-type">${esc(ex.chartType)}</code>` : ""}
        </div>
        <div class="viz-head-actions">
          <span class="viz-badge">${esc(badgeText)}</span>
          <button type="button" class="mcp-send-btn compact" data-mcp-ref="${esc(mcpRef)}" data-mcp-label="${esc(mcpLabel)}">+ MCP</button>
        </div>
      </div>
      <p class="viz-desc">${esc(ex.description)}</p>
      <div class="viz-stage">${stageHtml}</div>
      <div class="viz-foot">
        <div class="viz-foot-bar">
          <details class="viz-details">
            <summary>Source code &amp; docs</summary>
            ${ex.docNote ? `<p class="viz-doc-note">${esc(ex.docNote)}</p>` : ""}
            <pre><code>${esc(snippet)}</code></pre>
          </details>
          <button type="button" class="cdn-btn viz-copy" data-copy-id="${esc(ex.id)}">Copy code</button>
        </div>
      </div>
    </section>`;
  }).join("");

  const libDocsHtml = libCounts.map((l) => `
    <article class="viz-doc-card" data-doc-lib="${esc(l.id)}">
      <div class="viz-doc-head">
        <strong>${esc(l.name)}${l.version ? ` <span class="viz-badge">v${esc(l.version)}</span>` : ""}</strong>
        <button type="button" class="mcp-send-btn compact" data-mcp-ref="designer:chart:${esc(l.id)}" data-mcp-label="${esc(l.name)} (all examples)">+ MCP Library</button>
      </div>
      <p class="viz-doc-summary">${esc(l.summary)}</p>
      <pre class="viz-doc-init"><code>${esc(l.initPattern)}</code></pre>
      <div class="viz-doc-types">
        ${l.allTypes.map((t) => `<button type="button" class="viz-type-chip" data-doc-type="${esc(t)}" data-doc-owner="${esc(l.id)}">${esc(t)}</button>`).join("")}
      </div>
      <ul class="viz-doc-tips">
        ${l.docTips.map((tip) => `<li>${esc(tip)}</li>`).join("")}
      </ul>
    </article>
  `).join("");

  const libPills = [
    `<button type="button" class="cdn-pill" data-viz-lib="" aria-pressed="true">All (${CHART_EXAMPLES.length})</button>`,
    ...libCounts.map(
      (l) => `<button type="button" class="cdn-pill" data-viz-lib="${esc(l.id)}" aria-pressed="false">${esc(l.name)} (${l.count})</button>`
    ),
  ].join("");

  const catOptions = [
    `<option value="">All chart types</option>`,
    ...CHART_CATEGORIES.map((c) => `<option value="${esc(c.id)}">${esc(c.label)}</option>`),
  ].join("");

  const runnerEntries = CHART_EXAMPLES.map((ex) => {
    const wrappedBody = ex.lib === "apexcharts"
      ? ex.initJs
          .replace(/new ApexCharts\(/, "var __apx = new ApexCharts(")
          .replace(/\)\.render\(\);?\s*$/, "); __apx.render(); return __apx;")
      : ex.lib === "tabulator"
      ? ex.initJs.replace(/new Tabulator\(/, "return new Tabulator(")
      : ex.initJs;
    return `${JSON.stringify(ex.id)}: { lib: ${JSON.stringify(ex.lib)}, domId: ${JSON.stringify(ex.domId)}, run: function(el, theme) {\n${wrappedBody}\n} }`;
  }).join(",\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${shellHead(CDN_STYLE_LINK)}
<title>Charts &amp; Data Visualization — Offline CDN Showcase</title>
${apexCss ? `<link rel="stylesheet" href="${esc(apexCss)}">` : ""}
${tabCss ? `<link rel="stylesheet" href="${esc(tabCss)}">` : ""}
<style>
.viz-filters { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.viz-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 460px), 1fr)); gap: 16px; }
.viz-card {
  display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 12px;
  background: var(--panel); overflow: hidden;
}
.viz-card[hidden] { display: none; }
.viz-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
  padding: 12px 14px; border-bottom: 1px solid var(--line); background: var(--panel2);
}
.viz-title-wrap { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
.viz-head strong { font-size: 14.5px; color: var(--strong); }
.viz-cat { font-size: 11px; padding: 2px 7px; border-radius: 999px; border: 1px solid var(--line); background: var(--panel); color: var(--muted); }
.viz-type { font-size: 11px; padding: 2px 6px; border-radius: 6px; border: 1px solid var(--line); background: var(--code-bg); color: var(--code-fg); font-family: var(--mono); }
.viz-doc-note { margin: 8px 0 0; font-size: 12px; color: var(--fg); line-height: 1.45; }
.viz-docs-wrap { margin-bottom: 16px; border: 1px solid var(--line); border-radius: 12px; background: var(--panel); padding: 10px 14px; }
.viz-docs-wrap summary { cursor: pointer; font-weight: 600; font-size: 13px; color: var(--strong); user-select: none; }
.viz-docs-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 12px; margin-top: 12px; }
.viz-doc-card { border: 1px solid var(--line); border-radius: 10px; background: var(--panel2); padding: 12px; }
.viz-doc-card[hidden] { display: none; }
.viz-doc-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.viz-doc-head strong { font-size: 13.5px; color: var(--strong); display: flex; align-items: center; gap: 6px; }
.viz-doc-summary { margin: 0 0 8px; font-size: 12px; color: var(--muted); line-height: 1.45; }
.viz-doc-init { margin: 0 0 8px; padding: 7px 9px; border-radius: 7px; border: 1px solid var(--line); background: var(--code-bg); color: var(--code-fg); font-family: var(--mono); font-size: 11px; overflow-x: auto; }
.viz-doc-types { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 8px; }
.viz-type-chip { font-size: 11px; font-family: var(--mono); padding: 2px 7px; border-radius: 999px; border: 1px solid var(--line); background: var(--panel); color: var(--fg); cursor: pointer; }
.viz-type-chip:hover { border-color: var(--accent); color: var(--strong); }
.viz-doc-tips { margin: 0; padding-left: 16px; font-size: 11.5px; color: var(--muted); line-height: 1.5; }
.viz-head-actions { display: flex; gap: 6px; align-items: center; }
.viz-badge { font-size: 11px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--accent-line); background: var(--accent-bg); color: var(--strong); font-family: var(--mono); }
.viz-desc { margin: 0; padding: 10px 14px 0; font-size: 12.5px; color: var(--muted); }
.viz-stage { padding: 12px 14px 14px; min-height: 268px; position: relative; }
.viz-canvas-wrap { position: relative; width: 100%; height: 245px; }
.viz-foot { padding: 10px 14px; border-top: 1px solid var(--line); font-size: 12px; background: var(--panel2); }
.viz-foot-bar { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.viz-details { flex: 1 1 auto; min-width: 0; }
.viz-foot summary { cursor: pointer; color: var(--muted); font-weight: 550; line-height: 28px; user-select: none; }
.viz-foot pre { background: var(--code-bg); color: var(--code-fg); border: 1px solid var(--line); border-radius: 8px; padding: 10px; overflow-x: auto; font-size: 11.5px; margin: 8px 0 0; font-family: var(--mono); max-height: 260px; }
.viz-copy { flex: 0 0 auto; }
.viz-full { grid-column: 1 / -1; }
.viz-empty { padding: 36px 20px; text-align: center; border: 1px dashed var(--line); border-radius: 12px; color: var(--muted); }
.viz-empty[hidden] { display: none; }

/* Theme-aware overrides for ApexCharts & Tabulator in light/dark mode */
.apexcharts-tooltip { background: var(--panel2) !important; color: var(--fg) !important; border-color: var(--line) !important; }
.apexcharts-tooltip-title { background: var(--panel) !important; border-bottom-color: var(--line) !important; color: var(--strong) !important; }
.apexcharts-text, .apexcharts-legend-text { color: var(--fg) !important; fill: var(--muted) !important; }
.tabulator { background: var(--panel) !important; border: 1px solid var(--line) !important; color: var(--fg) !important; border-radius: 8px; }
.tabulator .tabulator-header { background: var(--panel2) !important; border-bottom: 1px solid var(--line) !important; color: var(--strong) !important; }
.tabulator .tabulator-header .tabulator-col { background: var(--panel2) !important; border-right-color: var(--line) !important; }
.tabulator .tabulator-header .tabulator-col input { background: var(--panel) !important; color: var(--fg) !important; border: 1px solid var(--line) !important; border-radius: 4px; padding: 3px 6px; }
.tabulator .tabulator-tableholder .tabulator-table { background: var(--panel) !important; color: var(--fg) !important; }
.tabulator-row { background: var(--panel) !important; border-bottom: 1px solid var(--line) !important; color: var(--fg) !important; }
.tabulator-row.tabulator-row-even { background: var(--panel2) !important; }
.tabulator-row.tabulator-selectable:hover { background: var(--accent-bg) !important; }
.tabulator .tabulator-cell { border-right-color: var(--line) !important; }
.tabulator .tabulator-footer { background: var(--panel2) !important; border-top: 1px solid var(--line) !important; color: var(--muted) !important; }
.tabulator .tabulator-footer .tabulator-page { background: var(--panel) !important; color: var(--fg) !important; border: 1px solid var(--line) !important; }
.tabulator .tabulator-footer .tabulator-page.active { background: var(--accent-bg) !important; border-color: var(--accent-line) !important; color: var(--strong) !important; }
</style>
</head>
<body>
${nav("charts")}
${componentsSubnav("charts", counts)}
<main class="cdn-wrap">
  <h1>Charts &amp; Data Visualization</h1>
  <p class="cdn-lead">${CHART_EXAMPLES.length} live interactive charts and data tables across ${CHART_LIBRARIES.length} libraries powered directly by the cached offline vendor bundles under <code>/assets/</code>. Filter by library or chart type, copy complete source code, or send any example to MCP.</p>

  ${chartJs ? `
  <div class="cdn-bar">
    <div class="viz-filters" role="group" aria-label="Filter by chart library">
      ${libPills}
    </div>
    <select id="viz-cat" aria-label="Filter by chart type">${catOptions}</select>
    <input id="viz-q" type="search" placeholder="Search charts (e.g. bar, donut, scatter, gauge)…" aria-label="Search charts">
  </div>
  <p class="cdn-count" id="viz-count">Showing ${CHART_EXAMPLES.length} of ${CHART_EXAMPLES.length} examples</p>

  <details class="viz-docs-wrap" id="viz-docs">
    <summary>Library Documentation &amp; Supported Chart Types (${CHART_LIBRARIES.length} libraries · click any type chip to filter)</summary>
    <div class="viz-docs-grid">${libDocsHtml}</div>
  </details>

  <div class="viz-grid" id="viz-grid">
    ${cardsHtml}
  </div>
  <div class="viz-empty" id="viz-empty" hidden>No charts match the current filter. <button type="button" class="cdn-btn" id="viz-reset" style="margin-left:8px">Reset filters</button></div>

  <script src="${esc(chartJs)}" defer></script>
  <script src="${esc(echartsJs)}" defer></script>
  <script src="${esc(apexJs)}" defer></script>
  <script src="${esc(d3Js)}" defer></script>
  <script src="${esc(tabJs)}" defer></script>
  <script>
  window.addEventListener('DOMContentLoaded', function(){
    var RUNNERS = {
      ${runnerEntries}
    };
    var instances = {};

    function resolveCssColor(cssVar, fallback) {
      try {
        var probe = document.createElement('span');
        probe.style.color = 'var(' + cssVar + ')';
        probe.style.display = 'none';
        document.body.appendChild(probe);
        var val = getComputedStyle(probe).color;
        probe.remove();
        return val || fallback;
      } catch (e) {
        return fallback;
      }
    }

    function getTheme() {
      var panel = resolveCssColor('--panel', '#ffffff');
      var m = panel.match(/\\d+/g);
      var lum = m ? (0.299 * Number(m[0]) + 0.587 * Number(m[1]) + 0.114 * Number(m[2])) : 255;
      return {
        dark: lum < 128,
        fg: resolveCssColor('--fg', '#18181b'),
        strong: resolveCssColor('--strong', '#09090b'),
        muted: resolveCssColor('--muted', '#71717a'),
        line: resolveCssColor('--line', '#e4e4e7'),
        panel: panel,
        panel2: resolveCssColor('--panel2', '#f4f4f5'),
        accent: resolveCssColor('--accent', '#2563eb')
      };
    }

    function destroyAll() {
      Object.keys(instances).forEach(function(id){
        var inst = instances[id];
        if (!inst) return;
        try {
          if (inst.type === 'chartjs' && inst.ref && inst.ref.destroy) inst.ref.destroy();
          else if (inst.type === 'echarts' && inst.ref && inst.ref.dispose) inst.ref.dispose();
          else if (inst.type === 'apexcharts' && inst.ref && inst.ref.destroy) inst.ref.destroy();
          else if (inst.type === 'tabulator' && inst.ref && inst.ref.destroy) inst.ref.destroy();
        } catch (e) {}
      });
      instances = {};
    }

    function renderAll() {
      destroyAll();
      var theme = getTheme();
      Object.keys(RUNNERS).forEach(function(id){
        var spec = RUNNERS[id];
        var el = document.getElementById(spec.domId);
        if (!el) return;
        try {
          if (spec.lib === 'chartjs' && window.Chart) {
            spec.run(el, theme);
            var c = window.Chart.getChart(el);
            if (c) instances[id] = { type: 'chartjs', ref: c };
          } else if (spec.lib === 'echarts' && window.echarts) {
            el.innerHTML = '';
            spec.run(el, theme);
            var ec = window.echarts.getInstanceByDom(el);
            if (ec) instances[id] = { type: 'echarts', ref: ec };
          } else if (spec.lib === 'apexcharts' && window.ApexCharts) {
            el.innerHTML = '';
            var created = spec.run(el, theme);
            if (created) instances[id] = { type: 'apexcharts', ref: created };
          } else if (spec.lib === 'd3' && window.d3) {
            el.innerHTML = '';
            spec.run(el, theme);
          } else if (spec.lib === 'tabulator' && window.Tabulator) {
            el.innerHTML = '';
            var createdTab = spec.run(el, theme);
            if (createdTab) instances[id] = { type: 'tabulator', ref: createdTab };
          }
        } catch (err) {
          console.error('Chart init error for ' + id, err);
        }
      });
    }

    renderAll();

    // Resize ECharts on window resize
    window.addEventListener('resize', function(){
      Object.keys(instances).forEach(function(id){
        var inst = instances[id];
        if (inst && inst.type === 'echarts' && inst.ref && !inst.ref.isDisposed()) inst.ref.resize();
      });
    });

    // Live theme reactivity (Light/Dark toggle, OS preference, cross-tab storage)
    var themeMeta = document.querySelector('meta[name="color-scheme"]');
    var themeTimer = null;
    function scheduleThemeSync() {
      clearTimeout(themeTimer);
      themeTimer = setTimeout(renderAll, 30);
    }
    if (themeMeta && window.MutationObserver) {
      new MutationObserver(scheduleThemeSync).observe(themeMeta, { attributes: true, attributeFilter: ['content'] });
    }
    window.addEventListener('storage', function(ev){ if (ev.key === 'color-scheme') scheduleThemeSync(); });
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', scheduleThemeSync);
    }

    // Filtering: library pills + chart type select + search input
    var cards = [].slice.call(document.querySelectorAll('#viz-grid .viz-card'));
    var libBtns = [].slice.call(document.querySelectorAll('[data-viz-lib]'));
    var catSel = document.getElementById('viz-cat');
    var qEl = document.getElementById('viz-q');
    var countEl = document.getElementById('viz-count');
    var emptyEl = document.getElementById('viz-empty');
    var resetBtn = document.getElementById('viz-reset');
    var activeLib = '';

    // Restore filters from URL params if present
    try {
      var params = new URLSearchParams(location.search);
      if (params.get('lib')) activeLib = params.get('lib');
      if (params.get('cat')) catSel.value = params.get('cat');
      if (params.get('q')) qEl.value = params.get('q');
    } catch (e) {}

    function syncLibButtons() {
      libBtns.forEach(function(b){
        b.setAttribute('aria-pressed', String(b.getAttribute('data-viz-lib') === activeLib));
      });
    }

    function applyFilters() {
      var cat = catSel.value;
      var q = qEl.value.trim().toLowerCase();
      var shown = 0;
      cards.forEach(function(card){
        var okLib = !activeLib || card.getAttribute('data-lib') === activeLib;
        var okCat = !cat || card.getAttribute('data-cat') === cat;
        var okQ = !q || (card.getAttribute('data-search') || '').indexOf(q) !== -1;
        var visible = okLib && okCat && okQ;
        card.hidden = !visible;
        if (visible) shown++;
      });
      countEl.textContent = 'Showing ' + shown + ' of ' + cards.length + ' examples';
      emptyEl.hidden = shown > 0;
      syncLibButtons();

      // Filter documentation cards to match selected library
      document.querySelectorAll('[data-doc-lib]').forEach(function(docCard){
        docCard.hidden = Boolean(activeLib && docCard.getAttribute('data-doc-lib') !== activeLib);
      });

      // Resize any newly revealed ECharts / Chart.js instances
      setTimeout(function(){
        Object.keys(instances).forEach(function(id){
          var inst = instances[id];
          if (inst && inst.type === 'echarts' && inst.ref && !inst.ref.isDisposed()) inst.ref.resize();
          if (inst && inst.type === 'chartjs' && inst.ref) inst.ref.resize();
        });
      }, 10);

      try {
        var next = new URLSearchParams();
        if (activeLib) next.set('lib', activeLib);
        if (cat) next.set('cat', cat);
        if (q) next.set('q', q);
        var qs = next.toString();
        history.replaceState(null, '', qs ? ('?' + qs) : location.pathname);
      } catch (e) {}
    }

    libBtns.forEach(function(btn){
      btn.addEventListener('click', function(){
        activeLib = btn.getAttribute('data-viz-lib') || '';
        applyFilters();
      });
    });
    catSel.addEventListener('change', applyFilters);
    qEl.addEventListener('input', applyFilters);
    if (resetBtn) {
      resetBtn.addEventListener('click', function(){
        activeLib = '';
        catSel.value = '';
        qEl.value = '';
        applyFilters();
      });
    }

    // Clicking a type chip in the Library Docs filters by that library + type
    document.querySelectorAll('.viz-type-chip').forEach(function(chip){
      chip.addEventListener('click', function(){
        activeLib = chip.getAttribute('data-doc-owner') || '';
        catSel.value = '';
        qEl.value = chip.getAttribute('data-doc-type') || '';
        applyFilters();
      });
    });

    if (activeLib || catSel.value || qEl.value) applyFilters();

    // Copy code buttons
    document.querySelectorAll('.viz-copy').forEach(function(btn){
      btn.addEventListener('click', function(){
        var card = btn.closest('.viz-card');
        var code = card ? card.querySelector('pre code') : null;
        if (!code || !navigator.clipboard) return;
        navigator.clipboard.writeText(code.textContent || '').then(function(){
          var prev = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(function(){ btn.textContent = prev; }, 1400);
        });
      });
    });
  });
  </script>` : '<p class="cdn-lead">Frontend assets have not been built yet. Run <code>npm run frontend:build</code>.</p>'}
</main>
</body>
</html>`;
}


/**
 * /components/fonts — Live type specimen tester for all locally baked @fontsource woff2 families.
 */
export function fontsBrowserHtml({ manifest, counts = {} }) {
  const fontsCss = assetUrl(manifest, "fonts/fonts.css");
  const cards = BAKED_FONTS.map((f) => {
    const fslug = f.slug;
    const stack = `'${esc(f.family)}', ${fontFallback(f.category)}`;
    return `
    <article class="font-card" data-cat="${esc(f.category.toLowerCase())}" data-fallback="${esc(fontFallback(f.category))}" data-search="${esc(`${f.family} ${f.category} ${f.desc}`.toLowerCase())}">
      <div class="font-head">
        <div>
          <strong>${esc(f.family)}</strong>
          <span class="font-tag">${esc(f.category)}</span>
          ${f.variable ? '<span class="font-tag var">Variable</span>' : ""}
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          <button type="button" class="mcp-send-btn compact" data-mcp-ref="designer:font:${esc(fslug)}" data-mcp-label="Font: ${esc(f.family)}">+ MCP</button>
          <button type="button" class="cdn-btn font-copy" data-family="${esc(f.family)}" data-fallback="${esc(fontFallback(f.category))}">Copy CSS</button>
        </div>
      </div>
      <p class="font-desc">${esc(f.desc)}</p>
      <div class="font-sample" style="font-family:${stack}">The quick brown fox jumps over 0123456789</div>
      <div class="font-charset" style="font-family:${stack}">ABCDEFGHIJKLMNOPQRSTUVWXYZ · abcdefghijklmnopqrstuvwxyz · 0123456789</div>
    </article>`;
  }).join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${shellHead(CDN_STYLE_LINK)}
<title>Local Offline Fonts — ${BAKED_FONTS.length} Baked Families</title>
${fontsCss ? `<link rel="stylesheet" href="${esc(fontsCss)}">` : ""}
<style>
.font-list { display: grid; gap: 14px; }
.font-card { border: 1px solid var(--line); border-radius: 12px; background: var(--panel); padding: 16px 18px; }
.font-card[hidden] { display: none; }
.font-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.font-head strong { font-size: 16px; color: var(--strong); margin-right: 8px; }
.font-tag { font-size: 11px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--line); background: var(--panel2); color: var(--muted); margin-right: 4px; }
.font-tag.var { color: var(--ok-fg); border-color: color-mix(in srgb, var(--ok-fg) 40%, var(--line)); }
.font-desc { margin: 5px 0 12px; font-size: 12.5px; color: var(--muted); }
.font-sample { font-size: 32px; line-height: 1.25; color: var(--strong); margin-bottom: 10px; overflow-wrap: anywhere; }
.font-charset { font-size: 13px; color: var(--muted); letter-spacing: .02em; }
</style>
</head>
<body>
${nav("fonts")}
${componentsSubnav("fonts", counts)}
<main class="cdn-wrap">
  <h1>Local Offline Fonts</h1>
  <p class="cdn-lead">${BAKED_FONTS.length} <code>@fontsource</code> webfont families bundled directly as local <code>woff2</code> binaries — zero Google Fonts requests. Include <code>${esc(fontsCss || "/assets/.../starter/fonts/fonts.css")}</code> in any offline prototype.</p>

  <div class="cdn-bar">
    <input id="fn-q" type="search" placeholder="Filter fonts…" aria-label="Filter fonts" autocomplete="off" style="flex:0 1 160px">
    <input id="fn-text" type="text" value="The quick brown fox jumps over 0123456789" placeholder="Type custom specimen text…" aria-label="Specimen text" style="flex:1 1 280px">
    <label class="cdn-ctl">Size <input id="fn-size" type="range" min="16" max="60" value="32"><span id="fn-size-v">32px</span></label>
    <label class="cdn-ctl"><input id="fn-italic" type="checkbox"> Italic</label>
    <label class="cdn-ctl">Weight
      <select id="fn-weight" aria-label="Font weight">
        <option value="300">300 Light</option>
        <option value="400" selected>400 Regular</option>
        <option value="500">500 Medium</option>
        <option value="600">600 SemiBold</option>
        <option value="700">700 Bold</option>
        <option value="800">800 ExtraBold</option>
      </select>
    </label>
    <div style="display:flex;gap:5px" role="group" aria-label="Font category">
      <button type="button" class="cdn-pill" data-fcat="" aria-pressed="true">All</button>
      <button type="button" class="cdn-pill" data-fcat="sans-serif" aria-pressed="false">Sans-serif</button>
      <button type="button" class="cdn-pill" data-fcat="serif" aria-pressed="false">Serif</button>
      <button type="button" class="cdn-pill" data-fcat="monospace" aria-pressed="false">Monospace</button>
      <button type="button" class="cdn-pill" data-fcat="display" aria-pressed="false">Display</button>
    </div>
  </div>

  <p id="fn-count" class="cdn-count" role="status">${BAKED_FONTS.length} families</p>
  <div class="font-list">${cards}</div>
</main>
<script>
(function(){
  var FONTS_CSS = ${JSON.stringify(fontsCss)};
  var textEl = document.getElementById('fn-text');
  var sizeEl = document.getElementById('fn-size');
  var sizeV = document.getElementById('fn-size-v');
  var weightEl = document.getElementById('fn-weight');
  var italicEl = document.getElementById('fn-italic');
  var qEl = document.getElementById('fn-q');
  var countEl = document.getElementById('fn-count');
  var activeCat = '';
  var samples = [...document.querySelectorAll('.font-sample')];
  var cards = [...document.querySelectorAll('.font-card')];
  var catBtns = [...document.querySelectorAll('[data-fcat]')];

  function updateSamples() {
    var txt = textEl.value || 'The quick brown fox jumps over 0123456789';
    var sz = sizeEl.value + 'px';
    var wt = weightEl.value;
    sizeV.textContent = sz;
    samples.forEach(function(el){
      el.textContent = txt;
      el.style.fontSize = sz;
      el.style.fontWeight = wt;
      el.style.fontStyle = italicEl.checked ? 'italic' : 'normal';
    });
  }
  textEl.addEventListener('input', updateSamples);
  sizeEl.addEventListener('input', updateSamples);
  weightEl.addEventListener('change', updateSamples);
  italicEl.addEventListener('change', updateSamples);
  function applyFilter() {
    var terms = qEl.value.trim().toLowerCase().split(/\\s+/).filter(Boolean);
    var n = 0;
    cards.forEach(function(c){
      var hit = (!activeCat || c.dataset.cat === activeCat) && terms.every(function(t){ return c.dataset.search.indexOf(t) >= 0; });
      c.hidden = !hit;
      if (hit) n++;
    });
    countEl.textContent = n === cards.length ? cards.length + ' families' : n + ' of ' + cards.length + ' families';
  }
  qEl.addEventListener('input', applyFilter);
  catBtns.forEach(function(b){
    b.addEventListener('click', function(){
      activeCat = b.dataset.fcat;
      catBtns.forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
      applyFilter();
    });
  });
  document.querySelectorAll('.font-copy').forEach(function(btn){
    btn.addEventListener('click', async function(){
      var fam = btn.dataset.family;
      var css = '@import "' + FONTS_CSS + '";\\nfont-family: "' + fam + '", ' + btn.dataset.fallback + ';';
      try {
        await navigator.clipboard.writeText(css);
        var orig = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(function(){ btn.textContent = orig; }, 1400);
      } catch (e) {}
    });
  });
})();
</script>
</body>
</html>`;
}
