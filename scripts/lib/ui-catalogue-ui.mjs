/**
 * ui-catalogue-ui.mjs — HTML views for the Mobile & App Screens pillar (`/catalogue`).
 *
 * Covers:
 *   - `/catalogue` (and `/catalogue/apps` alias)  192 real mobile & web apps with multi-screen preview strips.
 *   - `/catalogue/app/:slug`                      Full app screen flow + 66k searchable screen captions.
 *
 * Zero outbound network requests: all screen WebP previews resolve locally via `mediaBase`.
 */

import { shellHead, shellStyle, nav, mcpButton } from "./ui.mjs";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const CATALOGUE_CSS = `
  .wrap { max-width:1540px; margin:0 auto; padding:22px clamp(14px,3vw,36px) 64px; }
  .hero { display:flex; align-items:flex-end; justify-content:space-between; flex-wrap:wrap; gap:12px; }
  .hero h1 { font-size:24px; margin:0; line-height:1.2; color:var(--strong); letter-spacing:-.02em; }
  .lead { color:var(--muted); font-size:13px; line-height:1.55; margin:6px 0 0; max-width:84ch; }

  .toolbar { margin-top:16px; display:grid; gap:10px; }
  .search-row { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
  .search-row input[type="search"] {
    font:inherit; color:var(--fg); background:var(--panel); border:1px solid var(--line);
    border-radius:8px; padding:8px 11px; min-width:0; flex:1 1 280px; max-width:440px;
  }

  .pills { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
  .pill {
    font:inherit; font-size:12px; color:var(--muted); background:var(--panel);
    border:1px solid var(--line); border-radius:999px; padding:5px 11px;
    cursor:pointer; display:inline-flex; align-items:center; gap:6px;
    transition:border-color .12s, color .12s, background .12s;
  }
  .pill:hover { border-color:var(--line-strong); color:var(--fg); }
  .pill.on { background:var(--accent-bg); border-color:var(--accent-line); color:var(--accent); font-weight:600; }
  .pill .cnt { font-size:11px; opacity:.75; }

  .status-bar { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin:14px 0 10px; font-size:12px; color:var(--muted); }
  .btn {
    display:inline-flex; align-items:center; gap:6px; font:inherit; font-size:12.5px; font-weight:600;
    color:var(--fg); background:var(--panel); border:1px solid var(--line); border-radius:8px;
    padding:8px 14px; cursor:pointer; text-decoration:none;
  }
  .btn:hover { border-color:var(--accent); color:var(--accent); }

  dialog.cat-dlg {
    width:min(96vw, 980px); max-height:92vh; border:1px solid var(--line); border-radius:14px;
    background:var(--panel); color:var(--fg); padding:0; box-shadow:var(--shadow-lg);
  }
  dialog.cat-dlg::backdrop { background:rgba(0,0,0,.68); backdrop-filter:blur(3px); }
  .dlg-head {
    display:flex; align-items:center; justify-content:space-between; gap:12px;
    padding:12px 16px; border-bottom:1px solid var(--line);
  }
  .dlg-head h2 { margin:0; font-size:16px; color:var(--strong); }
  .dlg-nav { display:flex; align-items:center; gap:6px; }
  .dlg-body { padding:16px; display:grid; gap:14px; overflow:auto; max-height:calc(92vh - 60px); }
  .dlg-media {
    background:var(--panel2); border:1px solid var(--line); border-radius:10px;
    overflow:hidden; display:grid; place-items:center; max-height:62vh;
  }
  .dlg-media img { max-width:100%; max-height:62vh; width:auto; height:auto; display:block; }
  .dlg-desc { margin:0; font-size:13.5px; line-height:1.6; color:var(--text); }
  .dlg-row { display:flex; flex-wrap:wrap; gap:8px; align-items:center; font-size:12.5px; color:var(--muted); }
  .badge {
    font-size:11px; padding:2px 8px; border-radius:999px; border:1px solid var(--line);
    background:var(--panel2); color:var(--muted);
  }

  .app-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 310px), 1fr)); gap:14px; }
  .app-card {
    display:flex; flex-direction:column; border:1px solid var(--line); border-radius:11px;
    background:var(--panel); overflow:clip; color:var(--fg);
    content-visibility:auto; contain-intrinsic-size:auto 250px;
  }
  .app-card:hover, .app-card:focus-within { border-color:var(--accent); }
  .app-link { text-decoration:none; color:inherit; display:flex; flex-direction:column; flex:1 1 auto; }
  .app-strip {
    display:grid; grid-template-columns:repeat(4, 1fr); gap:4px; padding:8px;
    background:var(--panel2); border-bottom:1px solid var(--line); aspect-ratio:16/9;
  }
  .app-strip img { width:100%; height:100%; object-fit:cover; border-radius:5px; border:1px solid var(--line); background:var(--panel); }
  .app-meta { padding:10px 12px 6px; display:grid; gap:4px; }
  .app-meta strong { font-size:14.5px; color:var(--strong); }
  .app-meta small { color:var(--muted); font-size:12px; }
  .app-foot { padding:4px 12px 10px; display:flex; align-items:center; justify-content:space-between; gap:8px; }

  .screen-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 210px), 1fr)); gap:12px; }
  .screen-card {
    display:flex; flex-direction:column; border:1px solid var(--line); border-radius:10px;
    background:var(--panel); overflow:clip;
    content-visibility:auto; contain-intrinsic-size:auto 360px;
  }
  .screen-card:hover { border-color:var(--accent); }
  .screen-shot { aspect-ratio:9/16; background:var(--panel2); border-bottom:1px solid var(--line); overflow:hidden; cursor:pointer; padding:0; border-left:0; border-right:0; border-top:0; width:100%; }
  .screen-shot img { width:100%; height:100%; object-fit:cover; object-position:top; display:block; }
  .screen-cap { padding:8px 10px; font-size:11.5px; line-height:1.45; color:var(--muted); flex:1 1 auto; }
  .screen-foot { padding:0 10px 9px; display:flex; align-items:center; justify-content:space-between; font-size:11px; color:var(--muted); }

  .caption-list { display:grid; gap:6px; margin-top:14px; }
  .caption-row {
    display:flex; align-items:center; justify-content:space-between; gap:10px;
    padding:8px 11px; border:1px solid var(--line); border-radius:8px; background:var(--panel); font-size:12.5px;
  }
  .caption-pos { font-family:var(--mono); font-size:11.5px; color:var(--muted); min-width:44px; }
  .caption-txt { flex:1 1 auto; color:var(--text); }

  .back { display:inline-block; margin-bottom:12px; color:var(--muted); text-decoration:none; font-size:13px; }
  .back:hover { color:var(--accent); }
`;

const CATALOGUE_STYLE_LINK = shellStyle("ui-catalogue", CATALOGUE_CSS);

function page({ active = "catalogue", title, body }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${shellHead(CATALOGUE_STYLE_LINK)}
<title>${esc(title)}</title>
</head>
<body>
${nav(active)}
<main id="main-content">
${body}
</main>
</body>
</html>`;
}

/**
 * `/catalogue` (and `/catalogue/apps`) — 192 real mobile & web apps with multi-screen preview strips.
 */
export function uiCatalogueAppsHtml({
  apps = [],
  totalScreens = 66846,
  mediaBase = "/catalogue/media",
} = {}) {
  const mobileCount = apps.filter((a) => a.platform === "mobile").length;
  const webCount = apps.filter((a) => a.platform === "web").length;

  const cards = apps
    .map((app) => {
      const ref = `designer:catalogue:app:${app.slug}`;
      const strip = (app.previewScreens || [])
        .slice(0, 4)
        .map(
          (f, i) =>
            `<img loading="lazy" src="${esc(`${mediaBase}/apps/${app.slug}/${f}`)}" alt="${esc(`${app.name} screen ${i + 1}`)}">`,
        )
        .join("");
      const hay = `${app.name} ${app.slug} ${app.platform} ${(app.topics || []).join(" ")}`.toLowerCase();
      return `<article class="app-card" data-platform="${esc(app.platform)}" data-hay="${esc(hay)}">
        <a class="app-link" href="/catalogue/app/${esc(app.slug)}">
          <div class="app-strip">${strip || "<span>No previews</span>"}</div>
          <div class="app-meta">
            <strong>${esc(app.name)}</strong>
            <small>${esc(app.platform)} · ${esc(app.screenCount)} screens (${esc(app.bakedScreens)} previews)</small>
          </div>
        </a>
        <div class="app-foot">
          <span class="badge">${esc(app.platform)}</span>
          ${mcpButton(ref, app.name, { compact: true })}
        </div>
      </article>`;
    })
    .join("");

  const body = `
<div class="wrap">
  <div class="hero">
    <div>
      <h1>Mobile &amp; App Screens</h1>
      <p class="lead">${esc(apps.length)} production mobile &amp; web apps with ${esc(totalScreens.toLocaleString())} searchable screen captions and offline preview strips.</p>
    </div>
  </div>

  <div class="toolbar">
    <div class="search-row">
      <input id="apps-q" type="search" placeholder="Search app name or flow topic (checkout, onboarding, pricing)…" aria-label="Search apps">
      <div class="pills" id="apps-plat" role="group" aria-label="Platform filter">
        <button type="button" class="pill on" data-plat="">All <span class="cnt">${esc(apps.length)}</span></button>
        <button type="button" class="pill" data-plat="mobile">Mobile <span class="cnt">${esc(mobileCount)}</span></button>
        <button type="button" class="pill" data-plat="web">Web <span class="cnt">${esc(webCount)}</span></button>
      </div>
    </div>
  </div>

  <div class="status-bar"><span id="apps-status">Showing ${esc(apps.length)} of ${esc(apps.length)} apps</span></div>
  <div class="app-grid" id="apps-grid">${cards}</div>
</div>
<script>
(function(){
  var qEl = document.getElementById('apps-q');
  var platWrap = document.getElementById('apps-plat');
  var statusEl = document.getElementById('apps-status');
  var cards = Array.prototype.slice.call(document.querySelectorAll('#apps-grid .app-card'));
  var plat = '';
  function apply() {
    var terms = (qEl.value || '').trim().toLowerCase().split(/\\s+/).filter(Boolean);
    var shown = 0;
    cards.forEach(function(c) {
      var ok = (!plat || c.getAttribute('data-platform') === plat);
      if (ok && terms.length) {
        var hay = c.getAttribute('data-hay') || '';
        for (var i = 0; i < terms.length; i++) {
          if (hay.indexOf(terms[i]) === -1) { ok = false; break; }
        }
      }
      c.hidden = !ok;
      if (ok) shown++;
    });
    statusEl.textContent = 'Showing ' + shown + ' of ' + cards.length + ' apps';
  }
  qEl.addEventListener('input', apply);
  platWrap.addEventListener('click', function(e){
    var b = e.target.closest('.pill[data-plat]');
    if (!b) return;
    plat = b.getAttribute('data-plat');
    platWrap.querySelectorAll('.pill').forEach(function(x){ x.classList.toggle('on', x === b); });
    apply();
  });
})();
</script>`;

  return page({
    active: "catalogue",
    title: "Mobile & App Screens — Designer",
    body,
  });
}

/**
 * `/catalogue/app/:slug` — single app flow with visual screen grid + searchable captions.
 */
export function uiCatalogueAppDetailHtml({
  app,
  mediaBase = "/catalogue/media",
} = {}) {
  const ref = `designer:catalogue:app:${app.slug}`;
  const screens = app.screens || [];
  const withImg = screens.filter((s) => s.file);
  const withoutImg = screens.filter((s) => !s.file);

  const screenCards = withImg
    .map((s, idx) => {
      const sRef = `designer:catalogue:app:${app.slug}:${s.position}`;
      const src = `${mediaBase}/apps/${app.slug}/${s.file}`;
      return `<article class="screen-card" data-hay="${esc(String(s.caption || "").toLowerCase())}">
        <button type="button" class="screen-shot" data-idx="${idx}" data-src="${esc(src)}" data-pos="${esc(s.position)}" data-cap="${esc(s.caption)}" data-ref="${esc(sRef)}">
          <img loading="lazy" src="${esc(src)}" alt="${esc(`${app.name} screen ${s.position}`)}">
        </button>
        <div class="screen-cap">${esc(s.caption || `Screen #${s.position}`)}</div>
        <div class="screen-foot">
          <span>#${esc(s.position)}</span>
          ${mcpButton(sRef, `${app.name} #${s.position}`, { compact: true })}
        </div>
      </article>`;
    })
    .join("");

  const extraRows = withoutImg
    .map(
      (s) =>
        `<div class="caption-row" data-hay="${esc(String(s.caption || "").toLowerCase())}">
          <span class="caption-pos">#${esc(s.position)}</span>
          <span class="caption-txt">${esc(s.caption)}</span>
          ${mcpButton(`designer:catalogue:app:${app.slug}:${s.position}`, `${app.name} #${s.position}`, { compact: true })}
        </div>`,
    )
    .join("");

  const topicsHtml = (app.topics || [])
    .slice(0, 16)
    .map((t) => `<span class="badge">${esc(t)}</span>`)
    .join("");

  const body = `
<div class="wrap">
  <a class="back" href="/catalogue">← All Mobile &amp; App Screens</a>
  <div class="hero">
    <div>
      <h1>${esc(app.name)}</h1>
      <p class="lead">${esc(app.platform)} · ${esc(app.screenCount)} total screens (${esc(withImg.length)} offline visual previews baked${withoutImg.length ? `; run <code>npm run ui-catalogue -- --with-all-screens</code> to bake all ${esc(app.screenCount)} screenshots` : ""}).</p>
      <div class="dlg-row" style="margin-top:10px;">
        ${mcpButton(ref, `${app.name} (${app.screenCount} screens)`)}
        ${topicsHtml}
      </div>
    </div>
  </div>

  <div class="toolbar">
    <div class="search-row">
      <input id="app-screen-q" type="search" placeholder="Filter ${esc(app.screenCount)} screen captions (login, checkout, modal, chart)…" aria-label="Filter app screens">
    </div>
  </div>
  <div class="status-bar"><span id="app-screen-status">Showing ${esc(withImg.length)} previewed screens${withoutImg.length ? ` + ${esc(withoutImg.length)} indexed captions` : ""}</span></div>

  <div class="screen-grid" id="app-screen-grid">${screenCards}</div>

  ${
    withoutImg.length
      ? `<details style="margin-top:22px;">
          <summary style="cursor:pointer;font-weight:600;">Additional ${esc(withoutImg.length)} searchable screen captions (no image baked)</summary>
          <div class="caption-list" id="app-caption-list">${extraRows}</div>
        </details>`
      : ""
  }
</div>

<dialog id="scr-dlg" class="cat-dlg" aria-labelledby="scr-dlg-title">
  <div class="dlg-head">
    <h2 id="scr-dlg-title">${esc(app.name)}</h2>
    <div class="dlg-nav">
      <button type="button" id="scr-prev" class="btn">← Prev</button>
      <button type="button" id="scr-next" class="btn">Next →</button>
      <button type="button" id="scr-close" class="btn" aria-label="Close">✕</button>
    </div>
  </div>
  <div class="dlg-body" id="scr-dlg-body"></div>
</dialog>

<script>
(function(){
  var qEl = document.getElementById('app-screen-q');
  var statusEl = document.getElementById('app-screen-status');
  var shots = Array.prototype.slice.call(document.querySelectorAll('#app-screen-grid .screen-card'));
  var rows = Array.prototype.slice.call(document.querySelectorAll('#app-caption-list .caption-row'));
  var dlg = document.getElementById('scr-dlg');
  var dlgTitle = document.getElementById('scr-dlg-title');
  var dlgBody = document.getElementById('scr-dlg-body');
  var prevBtn = document.getElementById('scr-prev');
  var nextBtn = document.getElementById('scr-next');
  var closeBtn = document.getElementById('scr-close');
  var shotButtons = Array.prototype.slice.call(document.querySelectorAll('#app-screen-grid .screen-shot'));
  var activeIdx = -1;

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function openShot(idx) {
    if (idx < 0 || idx >= shotButtons.length) return;
    activeIdx = idx;
    var b = shotButtons[idx];
    var pos = b.getAttribute('data-pos');
    var src = b.getAttribute('data-src');
    var cap = b.getAttribute('data-cap');
    var ref = b.getAttribute('data-ref');
    dlgTitle.textContent = ${JSON.stringify(app.name)} + ' — Screen #' + pos;
    dlgBody.innerHTML =
      '<div class="dlg-media"><img src="' + escHtml(src) + '" alt="Screen #' + escHtml(pos) + '"></div>' +
      '<p class="dlg-desc">' + escHtml(cap) + '</p>' +
      '<div class="dlg-row"><button type="button" class="mcp-send-btn" data-mcp-ref="' + escHtml(ref) + '" data-mcp-label="' + escHtml(${JSON.stringify(app.name)} + ' #' + pos) + '" aria-pressed="false">+ Send to MCP</button></div>';
    prevBtn.disabled = idx <= 0;
    nextBtn.disabled = idx >= shotButtons.length - 1;
    if (!dlg.open) dlg.showModal();
    if (window.__DESIGNER_SYNC_MCP_BUTTONS) window.__DESIGNER_SYNC_MCP_BUTTONS();
  }
  document.getElementById('app-screen-grid').addEventListener('click', function(e){
    var b = e.target.closest('.screen-shot[data-idx]');
    if (b) openShot(Number(b.getAttribute('data-idx')));
  });
  prevBtn.addEventListener('click', function(){ if (activeIdx > 0) openShot(activeIdx - 1); });
  nextBtn.addEventListener('click', function(){ if (activeIdx < shotButtons.length - 1) openShot(activeIdx + 1); });
  closeBtn.addEventListener('click', function(){ dlg.close(); });
  dlg.addEventListener('click', function(e){ if (e.target === dlg) dlg.close(); });
  document.addEventListener('keydown', function(e){
    if (!dlg.open) return;
    if (e.key === 'ArrowLeft' && activeIdx > 0) { e.preventDefault(); openShot(activeIdx - 1); }
    else if (e.key === 'ArrowRight' && activeIdx < shotButtons.length - 1) { e.preventDefault(); openShot(activeIdx + 1); }
  });

  qEl.addEventListener('input', function(){
    var terms = (qEl.value || '').trim().toLowerCase().split(/\\s+/).filter(Boolean);
    var sShown = 0, rShown = 0;
    shots.forEach(function(el){
      var hay = el.getAttribute('data-hay') || '';
      var ok = terms.every(function(t){ return hay.indexOf(t) !== -1; });
      el.hidden = !ok;
      if (ok) sShown++;
    });
    rows.forEach(function(el){
      var hay = el.getAttribute('data-hay') || '';
      var ok = terms.every(function(t){ return hay.indexOf(t) !== -1; });
      el.hidden = !ok;
      if (ok) rShown++;
    });
    statusEl.textContent = 'Showing ' + sShown + ' previewed screens' + (rows.length ? ' + ' + rShown + ' indexed captions' : '');
  });
})();
</script>`;

  return page({
    active: "catalogue",
    title: `${app.name} (${app.screenCount} screens) — Mobile & App Screens`,
    body,
  });
}
