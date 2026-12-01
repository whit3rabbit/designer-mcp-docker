/**
 * heroui-preview.mjs — Native offline HTML/CSS live previews for HeroUI v3 components.
 *
 * Uses the baked `@heroui/styles` stylesheet (`bake/heroui/styles/heroui.min.css`),
 * served locally at `/heroui/css/heroui.min.css`, with zero external network requests.
 * Supports `?theme=light` and `?theme=dark` via HeroUI's native `data-theme` tokens.
 */

// Inline icons copied from the baked @heroui/react icons.tsx (16x16, currentColor).
// Inline so the previews stay offline; no icon font or CDN.
function icon(d, attrs = "") {
  return `<svg aria-hidden="true" fill="none" width="16" height="16" viewBox="0 0 16 16" ${attrs}><path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="${d}"/></svg>`;
}
const D = {
  chevronDown: "M2.97 5.47a.75.75 0 0 1 1.06 0L8 9.44l3.97-3.97a.75.75 0 1 1 1.06 1.06l-4.5 4.5a.75.75 0 0 1-1.06 0l-4.5-4.5a.75.75 0 0 1 0-1.06",
  chevronLeft: "M10.53 2.97a.75.75 0 0 1 0 1.06L6.56 8l3.97 3.97a.75.75 0 1 1-1.06 1.06l-4.5-4.5a.75.75 0 0 1 0-1.06l4.5-4.5a.75.75 0 0 1 1.06 0",
  chevronRight: "M5.47 2.97a.75.75 0 0 1 1.06 0l4.5 4.5a.75.75 0 0 1 0 1.06l-4.5 4.5a.75.75 0 1 1-1.06-1.06L9.44 8 5.47 4.03a.75.75 0 0 1 0-1.06Z",
  close: "M3.47 3.47a.75.75 0 0 1 1.06 0L8 6.94l3.47-3.47a.75.75 0 1 1 1.06 1.06L9.06 8l3.47 3.47a.75.75 0 1 1-1.06 1.06L8 9.06l-3.47 3.47a.75.75 0 0 1-1.06-1.06L6.94 8 3.47 4.53a.75.75 0 0 1 0-1.06Z",
  info: "M8 13.5a5.5 5.5 0 1 0 0-11a5.5 5.5 0 0 0 0 11M8 15A7 7 0 1 0 8 1a7 7 0 0 0 0 14m1-9.5a1 1 0 1 1-2 0a1 1 0 0 1 2 0m-.25 3a.75.75 0 0 0-1.5 0V11a.75.75 0 0 0 1.5 0z",
  warning: "M7.134 2.994L2.217 11.5a1 1 0 0 0 .866 1.5h9.834a1 1 0 0 0 .866-1.5L8.866 2.993a1 1 0 0 0-1.732 0m3.03-.75c-.962-1.665-3.366-1.665-4.329 0L.918 10.749c-.963 1.666.24 3.751 2.165 3.751h9.834c1.925 0 3.128-2.085 2.164-3.751zM8 5a.75.75 0 0 1 .75.75v2a.75.75 0 0 1-1.5 0v-2A.75.75 0 0 1 8 5m1 5.75a1 1 0 1 1-2 0a1 1 0 0 1 2 0",
  danger: "M8 13.5a5.5 5.5 0 1 0 0-11a5.5 5.5 0 0 0 0 11M8 15A7 7 0 1 0 8 1a7 7 0 0 0 0 14m1-4.5a1 1 0 1 1-2 0a1 1 0 0 1 2 0M8.75 5a.75.75 0 0 0-1.5 0v2.5a.75.75 0 0 0 1.5 0z",
  success: "M13.5 8a5.5 5.5 0 1 1-11 0a5.5 5.5 0 0 1 11 0M15 8A7 7 0 1 1 1 8a7 7 0 0 1 14 0m-3.9-1.55a.75.75 0 1 0-1.2-.9L7.419 8.858L6.03 7.47a.75.75 0 0 0-1.06 1.06l2 2a.75.75 0 0 0 1.13-.08z",
  minus: "M1.75 8a.75.75 0 0 1 .75-.75h11a.75.75 0 0 1 0 1.5h-11A.75.75 0 0 1 1.75 8",
  plus: "M8 1.75a.75.75 0 0 1 .75.75v4.75h4.75a.75.75 0 0 1 0 1.5H8.75v4.75a.75.75 0 0 1-1.5 0V8.75H2.5a.75.75 0 0 1 0-1.5h4.75V2.5A.75.75 0 0 1 8 1.75",
  search: "M11.5 7a4.5 4.5 0 1 1-9 0a4.5 4.5 0 0 1 9 0m-.82 4.74a6 6 0 1 1 1.06-1.06l2.79 2.79a.75.75 0 1 1-1.06 1.06z",
  calendar: "M3.75 4.5A.75.75 0 0 1 3 3.75v-.748a1.5 1.5 0 0 0-1.5 1.5v1h10v-1a1.5 1.5 0 0 0-1.5-1.5v.75a.75.75 0 1 1-1.5 0v-.75h-4v.747a.75.75 0 0 1-.75.75ZM8.5 1.501h-4V.75a.75.75 0 0 0-1.5 0v.752a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h7a3 3 0 0 0 3-3v-6a3 3 0 0 0-3-3v-.75a.75.75 0 0 0-1.5 0v.75Zm-7 5.5v3.5a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5v-3.5h-10Z",
};
const CLOSE_ICON = icon(D.close, 'data-slot="close-button-icon"');
// ListBox / Menu checkmark: same polyline and dash trick as list-box-item.tsx
// (dashoffset 44 = drawn, 66 = hidden).
const CHECK = (slot) => `<svg aria-hidden="true" data-slot="${slot}" fill="none" stroke="currentColor" stroke-dasharray="22" stroke-dashoffset="44" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 17 18"><polyline points="1 9 7 14 15 4"/></svg>`;
const LB_INDICATOR = `<span class="list-box-item__indicator" data-slot="list-box-item-indicator" data-visible="true">${CHECK("list-box-item-indicator--checkmark")}</span>`;

/** One list-box option. `opts.selected` adds the checkmark indicator. */
function lbItem(label, { selected = false, danger = false, description = "" } = {}) {
  const sel = selected ? ' aria-selected="true" data-selected="true"' : ' aria-selected="false"';
  const body = description
    ? `<div style="display:flex;flex-direction:column"><span class="label" data-slot="label">${label}</span><span class="description" data-slot="description">${description}</span></div>`
    : `<span class="label" data-slot="label">${label}</span>`;
  return `<div class="list-box-item list-box-item--${danger ? "danger" : "default"}" data-slot="list-box-item" role="option"${sel}>${body}${selected ? LB_INDICATOR : ""}</div>`;
}

/**
 * April 2026 month grid (starts on a Wednesday) for Calendar and RangeCalendar.
 * Cells are divs inside tds, matching the React Aria markup the CSS targets
 * (`td:first-child > *`, `tbody > tr > td`).
 */
function monthGrid(kind, { today = 9, selected = [], rangeStart = 0, rangeEnd = 0 } = {}) {
  const days = [29, 30, 31].map((d) => ({ d, out: true }));
  for (let d = 1; d <= 30; d++) days.push({ d, out: false });
  days.push({ d: 1, out: true }, { d: 2, out: true });
  const cls = kind === "range" ? "range-calendar" : "calendar";
  const head = ["S", "M", "T", "W", "T", "F", "S"].map((h) => `<th class="${cls}__header-cell">${h}</th>`).join("");
  let rows = "";
  for (let r = 0; r < days.length / 7; r++) {
    rows += "<tr>";
    for (const { d, out } of days.slice(r * 7, r * 7 + 7)) {
      const attrs = [];
      if (out) attrs.push('data-outside-month="true"');
      if (!out && d === today) attrs.push('data-today="true"');
      if (!out && (selected.includes(d) || (rangeStart && d >= rangeStart && d <= rangeEnd))) attrs.push('data-selected="true"');
      if (!out && d === rangeStart) attrs.push('data-selection-start="true"');
      if (!out && d === rangeEnd) attrs.push('data-selection-end="true"');
      const a = attrs.length ? " " + attrs.join(" ") : "";
      rows += kind === "range"
        ? `<td><div class="range-calendar__cell" role="button"${a}><span class="range-calendar__cell-button">${d}</span></div></td>`
        : `<td><div class="calendar__cell" role="button"${a}>${d}</div></td>`;
    }
    rows += "</tr>";
  }
  return `<div class="${cls}" role="application" aria-label="April 2026">
      <header class="${cls}__header">
        <h2 class="${cls}__heading">April 2026</h2>
        <button type="button" class="${cls}__nav-button" aria-label="Previous">${icon(D.chevronLeft, `class="${cls}__nav-button-icon"`)}</button>
        <button type="button" class="${cls}__nav-button" aria-label="Next">${icon(D.chevronRight, `class="${cls}__nav-button-icon"`)}</button>
      </header>
      <table class="${cls}__grid" role="grid"><thead class="${cls}__grid-header"><tr>${head}</tr></thead><tbody class="${cls}__grid-body">${rows}</tbody></table>
    </div>`;
}

/** Date segments for DateField / DatePicker groups. */
function segments(parts, focusIdx = -1) {
  return parts.map((p, i) => p === "/" || p === ":" || p === " "
    ? `<span class="date-input-group__segment" data-type="literal">${p === " " ? "&nbsp;" : p}</span>`
    : `<span class="date-input-group__segment" role="spinbutton" tabindex="-1"${i === focusIdx ? ' data-focused="true"' : ""}>${p}</span>`).join("");
}

// Progress circle geometry from progress-circle.tsx: viewBox 36, r 16, stroke 4.
const CIRC = 2 * Math.PI * 16;
function progressCircle(value, mod = "progress-circle--accent progress-circle--md") {
  const off = (CIRC * (1 - value / 100)).toFixed(2);
  return `<div class="progress-circle ${mod}" role="progressbar" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="100" aria-label="${value}%"><svg class="progress-circle__track" data-slot="progress-circle-track" fill="none" viewBox="0 0 36 36"><circle class="progress-circle__track-circle" cx="18" cy="18" r="16" stroke-width="4"/><circle class="progress-circle__fill-circle" cx="18" cy="18" r="16" stroke-width="4" stroke-dasharray="${CIRC.toFixed(2)}" stroke-dashoffset="${off}" stroke-linecap="round" transform="rotate(-90 18 18)"/></svg></div>`;
}

/** HeroUI Checkbox markup (control + indicator with the checkmark/indeterminate svgs). */
function checkbox(label, { selected = false, indeterminate = false, description = "" } = {}) {
  const st = selected ? ' data-selected="true" aria-checked="true"' : indeterminate ? ' data-indeterminate="true"' : "";
  return `<div class="checkbox checkbox--primary" data-slot="checkbox"${st}>
        <label class="checkbox__content" data-slot="checkbox-content">
          <span class="checkbox__control"><span class="checkbox__indicator"><svg aria-hidden="true" data-slot="checkbox-default-indicator--checkmark" fill="none" stroke="currentColor" stroke-dasharray="22" stroke-dashoffset="${selected ? 44 : 66}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 17 18"><polyline points="1 9 7 14 15 4"/></svg><svg aria-hidden="true" data-slot="checkbox-default-indicator--indeterminate" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3" viewBox="0 0 24 24"><line x1="21" x2="3" y1="12" y2="12"/></svg></span></span>
          <span class="label" data-slot="label">${label}</span>
        </label>${description ? `\n        <span class="description" data-slot="description">${description}</span>` : ""}
      </div>`;
}

// Overlay previews: the real backdrop/container classes are position:fixed over
// the viewport. Inline position:absolute pins them inside this box instead, so
// the open state renders without covering the whole preview frame.
const STAGE = 'style="position:relative;isolation:isolate;overflow:hidden;height:380px;border-radius:16px;border:1px solid var(--border)"';
const STAGE_PAGE = `<div style="padding:20px;display:grid;gap:10px;opacity:.9">
      <div class="skeleton" style="height:14px;width:40%;border-radius:6px"></div>
      <div class="skeleton" style="height:12px;width:85%;border-radius:6px"></div>
      <div class="skeleton" style="height:12px;width:70%;border-radius:6px"></div>
      <div class="skeleton" style="height:90px;width:100%;border-radius:12px"></div>
    </div>`;

const EXAMPLES = {
  button: `<div class="h-row">
    <button type="button" class="button button--primary">Primary</button>
    <button type="button" class="button button--secondary">Secondary</button>
    <button type="button" class="button button--tertiary">Tertiary</button>
    <button type="button" class="button button--outline">Outline</button>
    <button type="button" class="button button--ghost">Ghost</button>
    <button type="button" class="button button--danger">Danger</button>
    <button type="button" class="button button--danger-soft">Danger Soft</button>
  </div>
  <div class="h-row" style="margin-top:12px">
    <button type="button" class="button button--primary button--sm">Small</button>
    <button type="button" class="button button--primary">Medium</button>
    <button type="button" class="button button--primary button--lg">Large</button>
    <button type="button" class="button button--secondary" disabled>Disabled</button>
  </div>`,

  "button-group": `<div class="button-group" role="group" aria-label="View mode">
    <button type="button" class="button button--secondary">Day</button>
    <button type="button" class="button button--primary">Week</button>
    <button type="button" class="button button--secondary">Month</button>
  </div>`,

  card: `<div class="h-grid">
    <article class="card card--default" style="max-width:340px">
      <div class="card__header">
        <h3 class="card__title">HeroUI v3 Card</h3>
        <p class="card__description">Rendered offline with @heroui/styles oklch tokens.</p>
      </div>
      <div class="card__content">
        <p style="margin:0;font-size:13px;opacity:.85">Supports default, secondary, tertiary, and transparent surface elevations.</p>
      </div>
      <div class="card__footer" style="display:flex;gap:8px;justify-content:flex-end">
        <button type="button" class="button button--ghost button--sm">Cancel</button>
        <button type="button" class="button button--primary button--sm">Deploy</button>
      </div>
    </article>
    <article class="card card--secondary" style="max-width:340px">
      <div class="card__header">
        <h3 class="card__title">Secondary Surface</h3>
        <p class="card__description">Subtle layered background contrast.</p>
      </div>
      <div class="card__content">
        <div class="h-row"><span class="chip chip--accent chip--soft">v3 Beta</span><span class="chip chip--success chip--soft">Offline</span></div>
      </div>
    </article>
  </div>`,

  chip: `<div class="h-row">
    <span class="chip chip--default">Default</span>
    <span class="chip chip--accent">Accent</span>
    <span class="chip chip--success">Success</span>
    <span class="chip chip--warning">Warning</span>
    <span class="chip chip--danger">Danger</span>
  </div>
  <div class="h-row" style="margin-top:10px">
    <span class="chip chip--accent chip--soft chip--sm">Soft SM</span>
    <span class="chip chip--success chip--soft chip--md">Soft MD</span>
    <span class="chip chip--danger chip--soft chip--lg">Soft LG</span>
  </div>`,

  badge: `<div class="h-row" style="gap:18px">
    <span class="badge badge--default">Default</span>
    <span class="badge badge--accent">Accent</span>
    <span class="badge badge--primary">Primary</span>
    <span class="badge badge--secondary">Secondary</span>
    <span class="badge badge--danger">99+</span>
    <span class="badge badge--accent badge--soft">Soft</span>
  </div>`,

  alert: `<div class="h-col">
    <div class="alert alert--accent">
      <div class="alert__content">
        <div class="alert__title">Offline cache ready</div>
        <div class="alert__description">All HeroUI v3 stylesheets and docs are served locally with zero outbound network calls.</div>
      </div>
    </div>
    <div class="alert alert--success">
      <div class="alert__content">
        <div class="alert__title">Build verified</div>
        <div class="alert__description">Theme variables compiled with oklch color spaces.</div>
      </div>
    </div>
    <div class="alert alert--warning">
      <div class="alert__content">
        <div class="alert__title">Check peer dependencies</div>
        <div class="alert__description">HeroUI v3 requires React 19 and Tailwind CSS v4.</div>
      </div>
    </div>
    <div class="alert alert--danger">
      <div class="alert__content">
        <div class="alert__title">Connection refused</div>
        <div class="alert__description">Unable to reach remote endpoint in offline mode.</div>
      </div>
    </div>
  </div>`,

  avatar: `<div class="h-row">
    <span class="avatar avatar--sm"><span class="avatar__fallback avatar__fallback--default">AL</span></span>
    <span class="avatar avatar--md"><span class="avatar__fallback avatar__fallback--accent">JD</span></span>
    <span class="avatar avatar--lg"><span class="avatar__fallback avatar__fallback--success">MK</span></span>
    <span class="avatar avatar--md"><span class="avatar__fallback avatar__fallback--warning">SR</span></span>
    <span class="avatar avatar--md"><span class="avatar__fallback avatar__fallback--danger">WR</span></span>
  </div>`,

  input: `<div class="h-col" style="max-width:360px">
    <div>
      <label class="label label--required" for="hi-email">Email address</label>
      <input id="hi-email" class="input input--primary input--full-width" type="email" placeholder="alex@example.com">
    </div>
    <div>
      <label class="label" for="hi-sec">Secondary variant</label>
      <input id="hi-sec" class="input input--secondary input--full-width" type="text" value="HeroUI v3">
    </div>
  </div>`,

  "text-area": `<div class="h-col" style="max-width:420px">
    <label class="label" for="hi-ta">Project notes</label>
    <textarea id="hi-ta" class="textarea input input--primary input--full-width" rows="3" placeholder="Describe your design tokens..."></textarea>
  </div>`,

  checkbox: `<div class="h-row">
    <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
      <input type="checkbox" class="checkbox" checked><span>Enable offline cache</span>
    </label>
    <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
      <input type="checkbox" class="checkbox"><span>Include dark theme tokens</span>
    </label>
  </div>`,

  switch: `<div class="h-row">
    <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
      <input type="checkbox" role="switch" class="switch" checked><span>Auto-sync tokens</span>
    </label>
    <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
      <input type="checkbox" role="switch" class="switch"><span>Compact density</span>
    </label>
  </div>`,

  tabs: `<div class="tabs" style="max-width:480px">
    <div class="tabs__list-container">
      <div class="tabs__list" role="tablist">
        <button type="button" class="tabs__tab" role="tab" aria-selected="true" data-selected="true">Overview</button>
        <button type="button" class="tabs__tab" role="tab" aria-selected="false">Tokens</button>
        <button type="button" class="tabs__tab" role="tab" aria-selected="false">CSS</button>
      </div>
    </div>
    <div class="tabs__panel" role="tabpanel" style="padding:12px 4px;font-size:13px">
      HeroUI v3 tabs styled with semantic BEM classes and oklch surface tokens.
    </div>
  </div>`,

  accordion: `<div class="accordion accordion--surface" style="max-width:480px">
    <details class="accordion__item" open>
      <summary class="accordion__trigger" style="cursor:pointer;list-style:none">What is HeroUI v3?</summary>
      <div class="accordion__panel" style="padding:8px 0 12px;font-size:13px;opacity:.85">
        An accessible React + Tailwind v4 component system built on React Aria and @heroui/styles.
      </div>
    </details>
    <details class="accordion__item">
      <summary class="accordion__trigger" style="cursor:pointer;list-style:none">Does this preview run offline?</summary>
      <div class="accordion__panel" style="padding:8px 0 12px;font-size:13px;opacity:.85">
        Yes — styled directly by the baked local heroui.min.css stylesheet.
      </div>
    </details>
  </div>`,

  breadcrumbs: `<nav aria-label="Breadcrumb">
    <ol class="breadcrumbs">
      <li class="breadcrumbs__item"><a class="breadcrumbs__link" href="#home">Home</a><span class="breadcrumbs__separator">/</span></li>
      <li class="breadcrumbs__item"><a class="breadcrumbs__link" href="#components">Components</a><span class="breadcrumbs__separator">/</span></li>
      <li class="breadcrumbs__item"><span class="breadcrumbs__link" aria-current="page">Breadcrumbs</span></li>
    </ol>
  </nav>`,

  kbd: `<div class="h-row">
    <kbd class="kbd"><span class="kbd__abbr">⌘</span><span class="kbd__content">K</span></kbd>
    <kbd class="kbd"><span class="kbd__abbr">⇧</span><span class="kbd__abbr">⌘</span><span class="kbd__content">P</span></kbd>
    <kbd class="kbd"><span class="kbd__content">Esc</span></kbd>
  </div>`,

  link: `<div class="h-row">
    <a class="link" href="#docs">Default HeroUI Link</a>
    <a class="link" href="#docs" style="text-decoration:underline">Underlined Link</a>
  </div>`,

  separator: `<div class="h-col" style="max-width:420px">
    <div style="font-size:13px">Section above divider</div>
    <hr class="separator separator--horizontal" style="width:100%;margin:6px 0">
    <div class="h-row" style="font-size:13px">
      <span>Docs</span>
      <span class="separator separator--vertical" style="height:16px"></span>
      <span>Styles</span>
      <span class="separator separator--vertical" style="height:16px"></span>
      <span>Theme</span>
    </div>
  </div>`,

  skeleton: `<div style="display:flex;gap:12px;align-items:center;max-width:360px">
    <div class="skeleton skeleton--shimmer" style="width:44px;height:44px;border-radius:999px;flex:none"></div>
    <div style="flex:1;display:grid;gap:8px">
      <div class="skeleton skeleton--shimmer" style="height:14px;width:72%;border-radius:6px"></div>
      <div class="skeleton skeleton--shimmer" style="height:12px;width:95%;border-radius:6px"></div>
    </div>
  </div>`,

  spinner: `<div class="h-row">
    <span class="spinner spinner--sm spinner--accent" role="status" aria-label="Loading"></span>
    <span class="spinner spinner--md spinner--accent" role="status" aria-label="Loading"></span>
    <span class="spinner spinner--lg spinner--success" role="status" aria-label="Loading"></span>
    <span class="spinner spinner--xl spinner--warning" role="status" aria-label="Loading"></span>
  </div>`,

  surface: `<div class="h-row">
    <div class="surface surface--default" style="padding:14px 18px;border-radius:12px">Default surface</div>
    <div class="surface surface--secondary" style="padding:14px 18px;border-radius:12px">Secondary surface</div>
    <div class="surface surface--tertiary" style="padding:14px 18px;border-radius:12px">Tertiary surface</div>
  </div>`,

  label: `<div class="h-row">
    <label class="label">Standard label</label>
    <label class="label label--required">Required field</label>
    <label class="label label--disabled">Disabled field</label>
    <label class="label label--invalid">Invalid field</label>
  </div>`,

  "close-button": `<div class="h-row">
    <button type="button" class="close-button" aria-label="Close">×</button>
    <button type="button" class="button button--secondary button--sm">Dismiss</button>
  </div>`,

  "progress-bar": `<div class="h-col" style="max-width:380px">
    <div style="display:flex;justify-content:space-between;font-size:12px"><span>Baking offline cache</span><span>76%</span></div>
    <div class="progress-bar" style="height:8px;border-radius:999px;background:var(--surface-secondary, #e5e7eb);overflow:hidden">
      <div style="width:76%;height:100%;background:var(--accent, #006fee);border-radius:999px"></div>
    </div>
  </div>`,

  table: `<table class="table" style="width:100%;max-width:540px;border-collapse:collapse;font-size:13px">
    <thead>
      <tr style="border-bottom:1px solid var(--border, #e4e4e7);text-align:left">
        <th style="padding:8px 10px">Component</th>
        <th style="padding:8px 10px">Category</th>
        <th style="padding:8px 10px">Status</th>
      </tr>
    </thead>
    <tbody>
      <tr style="border-bottom:1px solid var(--border, #e4e4e7)">
        <td style="padding:8px 10px">Button</td><td style="padding:8px 10px">Actions</td>
        <td style="padding:8px 10px"><span class="chip chip--success chip--soft chip--sm">Live</span></td>
      </tr>
      <tr>
        <td style="padding:8px 10px">Card</td><td style="padding:8px 10px">Surfaces</td>
        <td style="padding:8px 10px"><span class="chip chip--accent chip--soft chip--sm">Styled</span></td>
      </tr>
    </tbody>
  </table>`,

  modal: `<div ${STAGE}>
    ${STAGE_PAGE}
    <div class="modal__backdrop modal__backdrop--opaque" style="position:absolute;height:100%">
      <div class="modal__container" data-placement="center" style="height:100%">
        <section class="modal__dialog modal__dialog--sm" data-placement="center" role="dialog" aria-modal="true" aria-labelledby="hm-title">
          <button type="button" class="close-button modal__close-trigger" aria-label="Close">${CLOSE_ICON}</button>
          <div class="modal__header"><h2 class="modal__heading" id="hm-title">Publish design tokens</h2></div>
          <div class="modal__body"><p>Your oklch theme variables will be written to the shared package and picked up by every app on next build.</p></div>
          <div class="modal__footer">
            <button type="button" class="button button--tertiary">Cancel</button>
            <button type="button" class="button button--primary">Publish</button>
          </div>
        </section>
      </div>
    </div>
  </div>`,

  "alert-dialog": `<div ${STAGE}>
    ${STAGE_PAGE}
    <div class="alert-dialog__backdrop alert-dialog__backdrop--opaque" style="position:absolute;height:100%">
      <div class="alert-dialog__container" data-placement="center" style="height:100%">
        <section class="alert-dialog__dialog alert-dialog__dialog--sm" data-placement="center" role="alertdialog" aria-modal="true" aria-labelledby="had-title">
          <div class="alert-dialog__header">
            <div class="alert-dialog__icon alert-dialog__icon--danger">${icon(D.danger, 'data-slot="alert-dialog-default-icon"')}</div>
            <h2 class="alert-dialog__heading" id="had-title">Delete this project?</h2>
          </div>
          <div class="alert-dialog__body"><p>This permanently removes the project, its tokens and every published version. This cannot be undone.</p></div>
          <div class="alert-dialog__footer">
            <button type="button" class="button button--tertiary">Cancel</button>
            <button type="button" class="button button--danger">Delete project</button>
          </div>
        </section>
      </div>
    </div>
  </div>`,

  drawer: `<div ${STAGE}>
    ${STAGE_PAGE}
    <div class="drawer__backdrop drawer__backdrop--opaque" style="position:absolute;height:100%"></div>
    <div class="drawer__content drawer__content--right" style="position:absolute;height:100%">
      <section class="drawer__dialog" data-placement="right" role="dialog" aria-modal="true" aria-labelledby="hd-title" style="max-width:85%">
        <button type="button" class="close-button drawer__close-trigger" aria-label="Close">${CLOSE_ICON}</button>
        <div class="drawer__header"><h2 class="drawer__heading" id="hd-title">Filters</h2></div>
        <div class="drawer__body">
          <p>Narrow the component list by library, stack and preview availability.</p>
          <div class="h-col" style="margin-top:12px">
            ${checkbox("Live previews only", { selected: true })}
            ${checkbox("Include docs-only kits")}
          </div>
        </div>
        <div class="drawer__footer">
          <button type="button" class="button button--tertiary">Reset</button>
          <button type="button" class="button button--primary">Apply</button>
        </div>
      </section>
    </div>
  </div>`,

  sheet: `<div ${STAGE}>
    ${STAGE_PAGE}
    <div class="sheet__backdrop sheet__backdrop--opaque" data-stack-index="0" style="position:absolute;inset:0"></div>
    <div class="sheet__content sheet__content--bottom" style="position:absolute;left:0;right:0;bottom:0">
      <section class="sheet__dialog sheet__dialog--bottom" role="dialog" aria-modal="true" aria-labelledby="hs-title">
        <div class="sheet__handle"><span class="sheet__handle-bar"></span></div>
        <button type="button" class="close-button sheet__close-trigger" aria-label="Close">${CLOSE_ICON}</button>
        <div class="sheet__header"><h2 class="sheet__heading" id="hs-title">Share preview</h2></div>
        <div class="sheet__body"><p style="font-size:14px">Anyone with the link can view this offline build. Links expire after 7 days.</p></div>
        <div class="sheet__footer">
          <button type="button" class="button button--tertiary">Cancel</button>
          <button type="button" class="button button--primary">Copy link</button>
        </div>
      </section>
    </div>
  </div>`,

  popover: `<div class="h-col" style="align-items:flex-start;gap:8px">
    <button type="button" class="button button--secondary popover__trigger" aria-expanded="true">Project details</button>
    <section class="popover" data-placement="bottom" style="max-width:280px">
      <div class="popover__dialog" role="dialog">
        <h3 class="popover__heading">designer-mcp</h3>
        <p style="margin-top:4px;color:var(--muted)">Offline design catalog served from a baked cache. Last synced 2 hours ago.</p>
      </div>
    </section>
  </div>`,

  tooltip: `<div class="h-row" style="gap:28px;align-items:flex-end">
    <div class="h-col" style="align-items:center;gap:6px">
      <div class="tooltip" data-placement="top" role="tooltip">Copy to clipboard</div>
      <button type="button" class="button button--secondary button--sm tooltip__trigger">Copy</button>
    </div>
    <div class="h-col" style="align-items:center;gap:6px">
      <div class="tooltip" data-placement="top" role="tooltip">Delete permanently</div>
      <button type="button" class="button button--danger-soft button--sm tooltip__trigger">Delete</button>
    </div>
  </div>`,

  toast: `<div class="h-col" style="max-width:400px">
    <div class="toast toast--default" data-frontmost="true" role="alert" style="position:relative">
      <div class="toast__indicator">${icon(D.info, 'data-slot="toast-default-icon"')}</div>
      <div class="toast__content"><div class="toast__title">Sync started</div><div class="toast__description">Rebuilding the static gallery.</div></div>
    </div>
    <div class="toast toast--success" data-frontmost="true" role="alert" style="position:relative">
      <div class="toast__indicator">${icon(D.success, 'data-slot="toast-default-icon"')}</div>
      <div class="toast__content"><div class="toast__title">Tokens published</div><div class="toast__description">v2.1.3 is live on every surface.</div></div>
      <button type="button" class="button button--secondary button--sm toast__action">View</button>
    </div>
    <div class="toast toast--warning" data-frontmost="true" role="alert" style="position:relative">
      <div class="toast__indicator">${icon(D.warning, 'data-slot="toast-default-icon"')}</div>
      <div class="toast__content"><div class="toast__title">Cache is stale</div><div class="toast__description">Run the fetchers to refresh.</div></div>
    </div>
    <div class="toast toast--danger" data-frontmost="true" role="alert" style="position:relative">
      <div class="toast__indicator">${icon(D.danger, 'data-slot="toast-default-icon"')}</div>
      <div class="toast__content"><div class="toast__title">Upload failed</div><div class="toast__description">The remote host did not answer.</div></div>
      <button type="button" class="button button--danger-soft button--sm toast__action">Retry</button>
    </div>
  </div>`,

  select: `<div class="h-row" style="align-items:flex-start;gap:24px">
    <div class="select select--primary" style="width:240px">
      <span class="label" data-slot="label">Framework</span>
      <button type="button" class="select__trigger" aria-haspopup="listbox">
        <span class="select__value" data-placeholder="true">Select one</span>
        ${icon(D.chevronDown, 'class="select__indicator" data-slot="select-default-indicator"')}
      </button>
    </div>
    <div class="select select--primary" style="width:240px">
      <span class="label" data-slot="label">State</span>
      <button type="button" class="select__trigger" aria-haspopup="listbox" aria-expanded="true">
        <span class="select__value">California</span>
        ${icon(D.chevronDown, 'class="select__indicator" data-slot="select-default-indicator" data-open="true"')}
      </button>
      <div class="select__popover" data-placement="bottom" style="margin-top:4px">
        <div class="list-box" data-slot="list-box" role="listbox">
          ${lbItem("Florida")}
          ${lbItem("Delaware")}
          ${lbItem("California", { selected: true })}
          ${lbItem("Texas")}
          ${lbItem("New York")}
        </div>
      </div>
    </div>
  </div>`,

  "combo-box": `<div class="combo-box" style="width:260px">
    <span class="label" data-slot="label">Favorite animal</span>
    <div class="combo-box__input-group">
      <input class="input input--primary" data-slot="input" type="text" value="ca" aria-expanded="true">
      <button type="button" class="combo-box__trigger" data-open="true" aria-label="Show suggestions">${icon(D.chevronDown, 'data-slot="combo-box-trigger-default-icon"')}</button>
    </div>
    <div class="combo-box__popover" data-placement="bottom" style="margin-top:4px">
      <div class="list-box" data-slot="list-box" role="listbox">
        ${lbItem("Cat", { selected: true })}
        ${lbItem("Caracal")}
        ${lbItem("Capybara")}
        ${lbItem("Cassowary")}
      </div>
    </div>
  </div>`,

  autocomplete: `<div class="autocomplete autocomplete--primary" style="width:280px">
    <span class="label" data-slot="label">Assignee</span>
    <button type="button" class="autocomplete__trigger" aria-expanded="true">
      <span class="autocomplete__value">Jane Doe</span>
      ${icon(D.chevronDown, 'class="autocomplete__indicator" data-slot="autocomplete-default-indicator" data-open="true"')}
    </button>
    <div class="autocomplete__popover" data-placement="bottom" style="margin-top:4px">
      <div class="search-field search-field--secondary" data-slot="search-field">
        <div class="search-field__group">
          ${icon(D.search, 'class="search-field__search-icon" data-slot="search-field-search-icon"')}
          <input class="search-field__input" data-slot="search-field-input" type="search" value="ja" aria-label="Search people">
        </div>
      </div>
      <div class="list-box" data-slot="list-box" role="listbox">
        ${lbItem("Jane Doe", { selected: true, description: "Design systems" })}
        ${lbItem("Jamal Reyes", { description: "Frontend" })}
        ${lbItem("Jakob Lund", { description: "Platform" })}
      </div>
    </div>
  </div>`,

  "list-box": `<div class="surface surface--default" style="max-width:300px;border-radius:20px;border:1px solid var(--border)">
    <div class="list-box" data-slot="list-box" role="listbox" aria-multiselectable="true">
      <section class="list-box-section" role="group">
        <header class="header">Workspace</header>
        ${lbItem("New file", { description: "Create a blank document" })}
        ${lbItem("Copy link", { selected: true, description: "Share with your team" })}
        ${lbItem("Edit file", { selected: true, description: "Open in the editor" })}
      </section>
      <hr class="separator separator--horizontal" data-slot="separator" data-orientation="horizontal">
      <section class="list-box-section" role="group">
        <header class="header">Danger zone</header>
        ${lbItem("Delete file", { danger: true, description: "Move to trash" })}
      </section>
    </div>
  </div>`,

  dropdown: `<div class="h-col" style="align-items:flex-start;gap:6px">
    <span class="dropdown__trigger"><button type="button" class="button button--secondary" aria-haspopup="menu" aria-expanded="true">Actions ${icon(D.chevronDown)}</button></span>
    <div class="dropdown__popover" data-placement="bottom">
      <div class="menu dropdown__menu" data-slot="dropdown-menu" role="menu">
        <section class="menu-section" role="group">
          <header class="header">File</header>
          <div class="menu-item menu-item--default" data-slot="menu-item" role="menuitem"><span class="label" data-slot="label">New file</span><kbd class="kbd" style="margin-inline-start:auto"><span class="kbd__abbr">⌘</span><span class="kbd__content">N</span></kbd></div>
          <div class="menu-item menu-item--default" data-slot="menu-item" role="menuitem"><span class="label" data-slot="label">Duplicate</span><kbd class="kbd" style="margin-inline-start:auto"><span class="kbd__abbr">⌘</span><span class="kbd__content">D</span></kbd></div>
          <div class="menu-item menu-item--default" data-slot="menu-item" role="menuitemcheckbox" aria-checked="true" data-selection-mode="multiple"><span class="menu-item__indicator" data-slot="menu-item-indicator">${CHECK("menu-item-indicator--checkmark")}</span><span class="label" data-slot="label">Autosave</span></div>
        </section>
        <hr class="separator separator--horizontal" data-slot="separator" data-orientation="horizontal">
        <div class="menu-item menu-item--danger" data-slot="menu-item" role="menuitem"><span class="label" data-slot="label">Delete file</span></div>
      </div>
    </div>
  </div>`,

  slider: `<div class="h-col" style="max-width:360px;gap:24px">
    <div class="slider" data-orientation="horizontal" role="group">
      <span class="label" data-slot="label">Volume</span>
      <output class="slider__output">60</output>
      <div class="slider__track" data-fill-start="true">
        <div class="slider__fill" style="left:0;width:60%"></div>
        <div class="slider__thumb" role="slider" aria-valuenow="60" style="left:60%;transform:translate(-50%,-50%)"></div>
      </div>
    </div>
    <div class="slider" data-orientation="horizontal" role="group">
      <span class="label" data-slot="label">Price range</span>
      <output class="slider__output">$200 – $750</output>
      <div class="slider__track">
        <div class="slider__fill" style="left:20%;width:55%"></div>
        <div class="slider__thumb" role="slider" aria-valuenow="200" style="left:20%;transform:translate(-50%,-50%)"></div>
        <div class="slider__thumb" role="slider" aria-valuenow="750" style="left:75%;transform:translate(-50%,-50%)"></div>
      </div>
    </div>
  </div>`,

  "radio-group": `<div class="h-row" style="align-items:flex-start;gap:40px">
    <div class="radio-group radio-group--primary" data-orientation="vertical" role="radiogroup" aria-label="Plan">
      <span class="label" data-slot="label">Plan</span>
      <div class="radio" data-slot="radio">
        <label class="radio__content" data-slot="radio-content"><span class="radio__control"><span class="radio__indicator"></span></span><span class="label" data-slot="label">Free</span></label>
        <span class="description" data-slot="description">Up to 3 projects</span>
      </div>
      <div class="radio" data-slot="radio" data-selected="true">
        <label class="radio__content" data-slot="radio-content" aria-checked="true"><span class="radio__control"><span class="radio__indicator"></span></span><span class="label" data-slot="label">Pro</span></label>
        <span class="description" data-slot="description">Unlimited projects and themes</span>
      </div>
      <div class="radio" data-slot="radio">
        <label class="radio__content" data-slot="radio-content"><span class="radio__control"><span class="radio__indicator"></span></span><span class="label" data-slot="label">Team</span></label>
        <span class="description" data-slot="description">Shared tokens and review</span>
      </div>
    </div>
    <div class="radio-group radio-group--secondary" data-orientation="horizontal" role="radiogroup" aria-label="Size">
      <div class="radio" data-slot="radio"><label class="radio__content" data-slot="radio-content"><span class="radio__control"><span class="radio__indicator"></span></span><span class="label" data-slot="label">S</span></label></div>
      <div class="radio" data-slot="radio" data-selected="true"><label class="radio__content" data-slot="radio-content"><span class="radio__control"><span class="radio__indicator"></span></span><span class="label" data-slot="label">M</span></label></div>
      <div class="radio" data-slot="radio"><label class="radio__content" data-slot="radio-content"><span class="radio__control"><span class="radio__indicator"></span></span><span class="label" data-slot="label">L</span></label></div>
    </div>
  </div>`,

  "text-field": `<div class="h-col" style="max-width:320px;gap:18px">
    <div class="textfield textfield--full-width">
      <label class="label label--required" for="htf-name">Display name</label>
      <input id="htf-name" class="input input--primary" data-slot="input" type="text" value="Ada Lovelace">
      <span class="description" data-slot="description">Shown on your public profile.</span>
    </div>
    <div class="textfield textfield--full-width" data-invalid="true">
      <label class="label label--invalid" for="htf-mail">Email</label>
      <input id="htf-mail" class="input input--primary" data-slot="input" data-invalid="true" aria-invalid="true" type="email" value="ada@">
      <span class="field-error" data-slot="field-error" data-visible="true">Enter a valid email address.</span>
    </div>
  </div>`,

  description: `<div class="h-col" style="max-width:320px;gap:4px">
    <label class="label" for="hdesc">Username</label>
    <input id="hdesc" class="input input--primary input--full-width" type="text" value="whit3rabbit">
    <span class="description" data-slot="description">Lowercase letters, numbers and dashes. 3 to 24 characters.</span>
  </div>`,

  "error-message": `<div class="h-col" style="max-width:320px;gap:4px">
    <span class="label label--invalid" data-slot="label">Tags</span>
    <div class="tag-group__list"><span class="tag tag--default">design</span><span class="tag tag--default">tokens</span></div>
    <span class="error-message" data-slot="error-message">Select at least three tags.</span>
  </div>`,

  "field-error": `<div class="h-col" style="max-width:320px;gap:4px">
    <label class="label label--invalid" for="hfe">Password</label>
    <input id="hfe" class="input input--primary input--full-width" data-invalid="true" aria-invalid="true" type="password" value="abc">
    <span class="field-error" data-slot="field-error" data-visible="true">Must be at least 12 characters.</span>
  </div>`,

  pagination: `<div class="h-col" style="gap:18px">
    <nav class="pagination pagination--md" aria-label="Pagination">
      <span class="pagination__summary">Showing 21–30 of 120</span>
      <ul class="pagination__content">
        <li class="pagination__item"><button type="button" class="pagination__link pagination__link--nav">${icon(D.chevronLeft, 'data-slot="pagination-previous-icon"')}Previous</button></li>
        <li class="pagination__item"><button type="button" class="pagination__link">1</button></li>
        <li class="pagination__item"><span class="pagination__ellipsis">…</span></li>
        <li class="pagination__item"><button type="button" class="pagination__link">2</button></li>
        <li class="pagination__item"><button type="button" class="pagination__link" data-active="true" aria-current="page">3</button></li>
        <li class="pagination__item"><button type="button" class="pagination__link">4</button></li>
        <li class="pagination__item"><span class="pagination__ellipsis">…</span></li>
        <li class="pagination__item"><button type="button" class="pagination__link">12</button></li>
        <li class="pagination__item"><button type="button" class="pagination__link pagination__link--nav">Next${icon(D.chevronRight, 'data-slot="pagination-next-icon"')}</button></li>
      </ul>
    </nav>
    <nav class="pagination pagination--sm" aria-label="Pagination small">
      <span class="pagination__summary">Page 1 of 5</span>
      <ul class="pagination__content">
        <li class="pagination__item"><button type="button" class="pagination__link pagination__link--nav" disabled>${icon(D.chevronLeft)}</button></li>
        <li class="pagination__item"><button type="button" class="pagination__link" data-active="true">1</button></li>
        <li class="pagination__item"><button type="button" class="pagination__link">2</button></li>
        <li class="pagination__item"><button type="button" class="pagination__link">3</button></li>
        <li class="pagination__item"><button type="button" class="pagination__link pagination__link--nav">${icon(D.chevronRight)}</button></li>
      </ul>
    </nav>
  </div>`,

  "input-otp": `<div class="h-col" style="max-width:340px;gap:16px">
    <div class="input-otp input-otp--primary">
      <div class="input-otp__group">
        <div class="input-otp__slot" data-filled="true"><span class="input-otp__slot-value">4</span></div>
        <div class="input-otp__slot" data-filled="true"><span class="input-otp__slot-value">8</span></div>
        <div class="input-otp__slot" data-filled="true"><span class="input-otp__slot-value">1</span></div>
      </div>
      <div class="input-otp__separator" role="separator"></div>
      <div class="input-otp__group">
        <div class="input-otp__slot" data-active="true"><span class="input-otp__caret"></span></div>
        <div class="input-otp__slot"></div>
        <div class="input-otp__slot"></div>
      </div>
    </div>
    <div class="input-otp input-otp--secondary">
      <div class="input-otp__group">
        <div class="input-otp__slot" data-filled="true"><span class="input-otp__slot-value">2</span></div>
        <div class="input-otp__slot" data-filled="true"><span class="input-otp__slot-value">0</span></div>
        <div class="input-otp__slot" data-invalid="true"><span class="input-otp__slot-value">x</span></div>
        <div class="input-otp__slot"></div>
      </div>
    </div>
  </div>`,

  calendar: monthGrid("calendar", { today: 9, selected: [15] }),

  "range-calendar": monthGrid("range", { today: 9, rangeStart: 14, rangeEnd: 18 }),

  "date-field": `<div class="h-col" style="gap:18px">
    <div class="date-field">
      <span class="label" data-slot="label">Event date</span>
      <div class="date-input-group date-input-group--primary" style="width:240px">
        <div class="date-input-group__input" data-slot="date-input-group-input">${segments(["04", "/", "15", "/", "2026"], 2)}</div>
      </div>
      <span class="description" data-slot="description">Format: mm/dd/yyyy</span>
    </div>
    <div class="date-field">
      <span class="label" data-slot="label">Birthday</span>
      <div class="date-input-group date-input-group--secondary" style="width:240px">
        <span class="date-input-group__prefix" data-slot="date-input-group-prefix">${icon(D.calendar)}</span>
        <div class="date-input-group__input" data-slot="date-input-group-input"><span class="date-input-group__segment" data-placeholder="true">mm</span><span class="date-input-group__segment" data-type="literal">/</span><span class="date-input-group__segment" data-placeholder="true">dd</span><span class="date-input-group__segment" data-type="literal">/</span><span class="date-input-group__segment" data-placeholder="true">yyyy</span></div>
      </div>
    </div>
  </div>`,

  "time-field": `<div class="h-col" style="gap:18px">
    <div class="time-field">
      <span class="label" data-slot="label">Meeting time</span>
      <div class="date-input-group date-input-group--primary" style="width:200px">
        <div class="date-input-group__input" data-slot="date-input-group-input">${segments(["09", ":", "30", " ", "AM"], 0)}</div>
      </div>
    </div>
    <div class="time-field" data-invalid="true">
      <span class="label label--invalid" data-slot="label">Reminder</span>
      <div class="date-input-group date-input-group--primary" data-invalid="true" style="width:200px">
        <div class="date-input-group__input" data-slot="date-input-group-input"><span class="date-input-group__segment" data-invalid="true">11</span><span class="date-input-group__segment" data-type="literal">:</span><span class="date-input-group__segment" data-invalid="true">45</span><span class="date-input-group__segment" data-type="literal">&nbsp;</span><span class="date-input-group__segment" data-invalid="true">PM</span></div>
      </div>
      <span class="field-error" data-slot="field-error" data-visible="true">Must be during business hours.</span>
    </div>
  </div>`,

  "date-picker": `<div class="date-picker">
    <span class="label" data-slot="label">Check-in</span>
    <div class="date-input-group date-input-group--primary" style="width:256px">
      <div class="date-input-group__input" data-slot="date-input-group-input">${segments(["04", "/", "15", "/", "2026"])}</div>
      <span class="date-input-group__suffix" data-slot="date-input-group-suffix"><button type="button" class="date-picker__trigger" data-slot="date-picker-trigger" aria-label="Open calendar" aria-expanded="true"><span class="date-picker__trigger-indicator">${icon(D.calendar)}</span></button></span>
    </div>
    <div class="date-picker__popover" data-placement="bottom" style="margin-top:4px">
      ${monthGrid("calendar", { today: 9, selected: [15] })}
    </div>
  </div>`,

  "date-range-picker": `<div class="date-range-picker">
    <span class="label" data-slot="label">Trip dates</span>
    <div class="date-input-group date-input-group--primary" style="width:300px">
      <div class="date-input-group__input-container">
        <div class="date-input-group__input" slot="start" data-slot="date-input-group-input">${segments(["04", "/", "14", "/", "2026"])}</div>
        <span class="date-range-picker__range-separator" aria-hidden="true">–</span>
        <div class="date-input-group__input" slot="end" data-slot="date-input-group-input">${segments(["04", "/", "18", "/", "2026"])}</div>
      </div>
      <span class="date-input-group__suffix" data-slot="date-input-group-suffix"><button type="button" class="date-range-picker__trigger" data-slot="date-range-picker-trigger" aria-label="Open calendar" aria-expanded="true"><span class="date-range-picker__trigger-indicator">${icon(D.calendar)}</span></button></span>
    </div>
    <div class="date-range-picker__popover" data-placement="bottom" style="margin-top:4px">
      ${monthGrid("range", { today: 9, rangeStart: 14, rangeEnd: 18 })}
    </div>
  </div>`,

  "tag-group": `<div class="h-col" style="gap:18px">
    <div class="tag-group" role="group">
      <span class="label" data-slot="label">Amenities</span>
      <div class="tag-group__list" role="grid">
        <div class="tag tag--default tag--md" role="row" data-selected="true" aria-selected="true">Laundry</div>
        <div class="tag tag--default tag--md" role="row">Fitness center</div>
        <div class="tag tag--default tag--md" role="row" data-selected="true" aria-selected="true">Parking</div>
        <div class="tag tag--default tag--md" role="row">Pool</div>
      </div>
      <span class="description" data-slot="description">Select all that apply.</span>
    </div>
    <div class="tag-group" role="group">
      <span class="label" data-slot="label">Removable</span>
      <div class="tag-group__list" role="grid">
        <div class="tag tag--surface tag--lg" role="row">React<button type="button" class="tag__remove-button" aria-label="Remove">${icon(D.close)}</button></div>
        <div class="tag tag--surface tag--lg" role="row">Tailwind v4<button type="button" class="tag__remove-button" aria-label="Remove">${icon(D.close)}</button></div>
        <div class="tag tag--surface tag--sm" role="row">sm</div>
      </div>
    </div>
  </div>`,

  "toggle-button": `<div class="h-col">
    <div class="h-row">
      <button type="button" class="toggle-button toggle-button--default toggle-button--md" aria-pressed="false">Bold</button>
      <button type="button" class="toggle-button toggle-button--default toggle-button--md" aria-pressed="true" data-selected="true">Italic</button>
      <button type="button" class="toggle-button toggle-button--ghost toggle-button--md" aria-pressed="false">Ghost</button>
      <button type="button" class="toggle-button toggle-button--ghost toggle-button--md" aria-pressed="true" data-selected="true">Ghost on</button>
      <button type="button" class="toggle-button toggle-button--default toggle-button--md" disabled>Disabled</button>
    </div>
    <div class="h-row">
      <button type="button" class="toggle-button toggle-button--default toggle-button--sm" data-selected="true" aria-pressed="true">Small</button>
      <button type="button" class="toggle-button toggle-button--default toggle-button--lg">Large</button>
      <button type="button" class="toggle-button toggle-button--default toggle-button--icon-only" aria-label="Search" data-selected="true" aria-pressed="true">${icon(D.search)}</button>
      <button type="button" class="toggle-button toggle-button--default toggle-button--icon-only" aria-label="Add">${icon(D.plus)}</button>
    </div>
  </div>`,

  "toggle-button-group": `<div class="h-col" style="align-items:flex-start;gap:16px">
    <div class="toggle-button-group toggle-button-group--horizontal" role="group" aria-label="Alignment">
      <button type="button" class="toggle-button toggle-button--default toggle-button--md" data-selected="true" aria-pressed="true">Left</button>
      <button type="button" class="toggle-button toggle-button--default toggle-button--md"><span class="toggle-button-group__separator"></span>Center</button>
      <button type="button" class="toggle-button toggle-button--default toggle-button--md"><span class="toggle-button-group__separator"></span>Right</button>
    </div>
    <div class="toggle-button-group toggle-button-group--horizontal toggle-button-group--detached" role="group" aria-label="View">
      <button type="button" class="toggle-button toggle-button--ghost toggle-button--sm">Day</button>
      <button type="button" class="toggle-button toggle-button--ghost toggle-button--sm" data-selected="true" aria-pressed="true">Week</button>
      <button type="button" class="toggle-button toggle-button--ghost toggle-button--sm">Month</button>
    </div>
    <div class="toggle-button-group toggle-button-group--vertical" role="group" aria-label="Stack" style="width:120px">
      <button type="button" class="toggle-button toggle-button--default toggle-button--sm" style="width:100%">Top</button>
      <button type="button" class="toggle-button toggle-button--default toggle-button--sm" style="width:100%" data-selected="true" aria-pressed="true"><span class="toggle-button-group__separator"></span>Middle</button>
      <button type="button" class="toggle-button toggle-button--default toggle-button--sm" style="width:100%"><span class="toggle-button-group__separator"></span>Bottom</button>
    </div>
  </div>`,

  meter: `<div class="h-col" style="max-width:380px;gap:16px">
    <div class="meter meter--accent meter--md" role="meter" aria-valuenow="42"><span class="label" data-slot="label">Storage</span><span class="meter__output">42%</span><div class="meter__track"><div class="meter__fill" style="width:42%"></div></div></div>
    <div class="meter meter--success meter--sm" role="meter" aria-valuenow="78"><span class="label" data-slot="label">Battery</span><span class="meter__output">78%</span><div class="meter__track"><div class="meter__fill" style="width:78%"></div></div></div>
    <div class="meter meter--warning meter--lg" role="meter" aria-valuenow="64"><span class="label" data-slot="label">CPU</span><span class="meter__output">64%</span><div class="meter__track"><div class="meter__fill" style="width:64%"></div></div></div>
    <div class="meter meter--danger meter--md" role="meter" aria-valuenow="93"><span class="label" data-slot="label">Quota</span><span class="meter__output">93%</span><div class="meter__track"><div class="meter__fill" style="width:93%"></div></div></div>
  </div>`,

  "progress-circle": `<div class="h-row" style="gap:18px">
    ${progressCircle(25, "progress-circle--default progress-circle--sm")}
    ${progressCircle(50, "progress-circle--accent progress-circle--md")}
    ${progressCircle(70, "progress-circle--success progress-circle--lg")}
    ${progressCircle(85, "progress-circle--warning progress-circle--lg")}
    ${progressCircle(95, "progress-circle--danger progress-circle--lg")}
  </div>`,

  "avatar-group": `<div class="h-col" style="gap:16px">
    <div class="avatar-group avatar-group--ring" role="group" aria-label="Team">
      <span class="avatar avatar--md"><span class="avatar__fallback avatar__fallback--accent">AL</span></span>
      <span class="avatar avatar--md"><span class="avatar__fallback avatar__fallback--success">JD</span></span>
      <span class="avatar avatar--md"><span class="avatar__fallback avatar__fallback--warning">MK</span></span>
      <span class="avatar avatar--md"><span class="avatar__fallback avatar__fallback--danger">SR</span></span>
      <span class="avatar avatar--md avatar-group__count"><span class="avatar__fallback avatar__fallback--default">+5</span></span>
    </div>
    <div class="avatar-group avatar-group--clip" role="group" aria-label="Reviewers">
      <span class="avatar avatar--lg"><span class="avatar__fallback avatar__fallback--accent">AL</span></span>
      <span class="avatar avatar--lg"><span class="avatar__fallback avatar__fallback--success">JD</span></span>
      <span class="avatar avatar--lg"><span class="avatar__fallback avatar__fallback--default">MK</span></span>
    </div>
    <div class="avatar-group avatar-group--grid" role="group" aria-label="Grid">
      <span class="avatar avatar--sm"><span class="avatar__fallback avatar__fallback--accent">A</span></span>
      <span class="avatar avatar--sm"><span class="avatar__fallback avatar__fallback--success">B</span></span>
      <span class="avatar avatar--sm"><span class="avatar__fallback avatar__fallback--warning">C</span></span>
    </div>
  </div>`,

  "checkbox-group": `<div class="checkbox-group" role="group" aria-label="Notifications">
    <span class="label" data-slot="label">Notifications</span>
    ${checkbox("Email", { selected: true, description: "Weekly digest and mentions" })}
    ${checkbox("Push", { selected: true })}
    ${checkbox("SMS")}
    ${checkbox("Select all", { indeterminate: true })}
  </div>`,

  fieldset: `<fieldset class="fieldset" style="max-width:380px">
    <legend class="fieldset__legend">Shipping address</legend>
    <p class="description fieldset__description" data-slot="description">Where should we send the starter kit?</p>
    <div class="fieldset__field-group">
      <div class="textfield textfield--full-width"><label class="label" for="hfs-1">Street</label><input id="hfs-1" class="input input--primary" data-slot="input" type="text" value="221B Baker Street"></div>
      <div class="textfield textfield--full-width"><label class="label" for="hfs-2">City</label><input id="hfs-2" class="input input--primary" data-slot="input" type="text" value="London"></div>
    </div>
    <div class="fieldset__actions">
      <button type="button" class="button button--primary button--sm">Save</button>
      <button type="button" class="button button--tertiary button--sm">Cancel</button>
    </div>
  </fieldset>`,

  form: `<form class="h-col" style="max-width:360px;gap:16px" aria-label="Sign up">
    <div class="textfield textfield--full-width"><label class="label label--required" for="hf-1">Email</label><input id="hf-1" class="input input--primary" data-slot="input" type="email" placeholder="you@example.com"></div>
    <div class="textfield textfield--full-width" data-invalid="true"><label class="label label--required label--invalid" for="hf-2">Password</label><input id="hf-2" class="input input--primary" data-slot="input" data-invalid="true" aria-invalid="true" type="password" value="abc"><span class="field-error" data-slot="field-error" data-visible="true">Use 12 or more characters.</span></div>
    ${checkbox("I agree to the terms", { selected: true })}
    <div class="h-row"><button type="button" class="button button--primary">Create account</button><button type="button" class="button button--tertiary">Reset</button></div>
  </form>`,

  "input-group": `<div class="h-col" style="max-width:340px;gap:16px">
    <div class="input-group input-group--primary input-group--full-width">
      <span class="input-group__prefix" data-slot="input-group-prefix">$</span>
      <input class="input-group__input" data-slot="input-group-input" type="text" value="1,250.00" aria-label="Amount">
      <span class="input-group__suffix" data-slot="input-group-suffix">USD</span>
    </div>
    <div class="input-group input-group--secondary input-group--full-width">
      <span class="input-group__prefix" data-slot="input-group-prefix">https://</span>
      <input class="input-group__input" data-slot="input-group-input" type="text" placeholder="example.com" aria-label="Website">
    </div>
    <div class="input-group input-group--primary input-group--full-width" data-invalid="true">
      <input class="input-group__input" data-slot="input-group-input" type="text" value="taken-name" aria-label="Username">
      <span class="input-group__suffix" data-slot="input-group-suffix">${icon(D.danger)}</span>
    </div>
  </div>`,

  "number-field": `<div class="h-col" style="gap:16px">
    <div class="number-field number-field--primary" style="width:200px">
      <span class="label" data-slot="label">Quantity</span>
      <div class="number-field__group" role="group">
        <button type="button" slot="decrement" class="number-field__decrement-button" aria-label="Decrease">${icon(D.minus, 'data-slot="number-field-decrement-button-icon"')}</button>
        <input class="number-field__input" data-slot="number-field-input" type="text" inputmode="numeric" value="4" aria-label="Quantity">
        <button type="button" slot="increment" class="number-field__increment-button" aria-label="Increase">${icon(D.plus, 'data-slot="number-field-increment-button-icon"')}</button>
      </div>
    </div>
    <div class="number-field number-field--secondary" style="width:200px">
      <span class="label" data-slot="label">Width (px)</span>
      <div class="number-field__group" role="group">
        <input class="number-field__input" data-slot="number-field-input" type="text" inputmode="numeric" value="1280" aria-label="Width">
        <button type="button" slot="increment" class="number-field__increment-button" aria-label="Increase">${icon(D.plus, 'data-slot="number-field-increment-button-icon"')}</button>
      </div>
    </div>
  </div>`,

  "search-field": `<div class="h-col" style="gap:16px">
    <div class="search-field search-field--primary" style="width:280px">
      <span class="label" data-slot="label">Search components</span>
      <div class="search-field__group">
        ${icon(D.search, 'class="search-field__search-icon" data-slot="search-field-search-icon"')}
        <input class="search-field__input" data-slot="search-field-input" type="search" value="dialog" aria-label="Search components">
        <button type="button" slot="clear" class="close-button search-field__clear-button" data-slot="search-field-clear-button" aria-label="Clear">${CLOSE_ICON}</button>
      </div>
    </div>
    <div class="search-field search-field--secondary" data-empty="true" style="width:280px">
      <div class="search-field__group">
        ${icon(D.search, 'class="search-field__search-icon" data-slot="search-field-search-icon"')}
        <input class="search-field__input" data-slot="search-field-input" type="search" placeholder="Search…" aria-label="Search">
      </div>
    </div>
  </div>`,

  toolbar: `<div class="h-col" style="align-items:flex-start;gap:16px">
    <div class="toolbar toolbar--horizontal toolbar--attached" role="toolbar" aria-label="Formatting">
      <button type="button" class="toggle-button toggle-button--ghost toggle-button--sm" data-selected="true" aria-pressed="true"><b>B</b></button>
      <button type="button" class="toggle-button toggle-button--ghost toggle-button--sm"><i>I</i></button>
      <button type="button" class="toggle-button toggle-button--ghost toggle-button--sm"><u>U</u></button>
      <span class="separator separator--vertical" role="separator"></span>
      <button type="button" class="button button--ghost button--sm">Link</button>
      <button type="button" class="button button--primary button--sm">Save</button>
    </div>
    <div class="toolbar toolbar--horizontal" role="toolbar" aria-label="Actions">
      <button type="button" class="button button--secondary button--sm">Copy</button>
      <button type="button" class="button button--secondary button--sm">Paste</button>
      <span class="separator separator--vertical" role="separator"></span>
      <button type="button" class="button button--danger-soft button--sm">Delete</button>
    </div>
  </div>`,

  disclosure: `<div class="disclosure" style="max-width:420px" data-expanded="true">
    <h3 class="disclosure__heading">
      <button type="button" class="button button--secondary disclosure__trigger" aria-expanded="true" style="display:inline-flex;align-items:center;gap:8px">Preview HeroUI v3 ${icon(D.chevronDown, 'class="disclosure__indicator" data-expanded="true"')}</button>
    </h3>
    <div class="disclosure__content" data-expanded="true" style="--disclosure-panel-height:auto">
      <div class="disclosure__body"><p style="font-size:14px;color:var(--muted)">Rendered from the baked @heroui/styles stylesheet. No React, no network.</p></div>
    </div>
  </div>`,

  "disclosure-group": `<div class="disclosure-group" style="max-width:460px">
    <div class="disclosure" data-expanded="true">
      <h3 class="disclosure__heading"><button type="button" class="disclosure__trigger" aria-expanded="true" style="display:flex;width:100%;align-items:center;padding:10px 8px;font-weight:500">Getting started ${icon(D.chevronDown, 'class="disclosure__indicator" data-expanded="true"')}</button></h3>
      <div class="disclosure__content" data-expanded="true" style="--disclosure-panel-height:auto"><div class="disclosure__body" style="font-size:14px;color:var(--muted)">Install @heroui/react and @heroui/styles, then import the stylesheet once.</div></div>
    </div>
    <hr class="separator separator--horizontal">
    <div class="disclosure">
      <h3 class="disclosure__heading"><button type="button" class="disclosure__trigger" aria-expanded="false" style="display:flex;width:100%;align-items:center;padding:10px 8px;font-weight:500">Theming ${icon(D.chevronDown, 'class="disclosure__indicator"')}</button></h3>
      <div class="disclosure__content" style="--disclosure-panel-height:0px"><div class="disclosure__body">Hidden</div></div>
    </div>
    <hr class="separator separator--horizontal">
    <div class="disclosure">
      <h3 class="disclosure__heading"><button type="button" class="disclosure__trigger" aria-expanded="false" style="display:flex;width:100%;align-items:center;padding:10px 8px;font-weight:500">Accessibility ${icon(D.chevronDown, 'class="disclosure__indicator"')}</button></h3>
      <div class="disclosure__content" style="--disclosure-panel-height:0px"><div class="disclosure__body">Hidden</div></div>
    </div>
  </div>`,

  "scroll-shadow": `<div class="h-row" style="align-items:flex-start;gap:24px">
    <div class="scroll-shadow scroll-shadow--vertical scroll-shadow--fade" data-bottom-scroll="true" style="height:160px;width:260px;font-size:14px">
      <p style="margin-bottom:10px">Scroll shadows fade content at the edges that can still scroll.</p>
      <p style="margin-bottom:10px">This panel is at the top, so only the bottom edge fades.</p>
      <p style="margin-bottom:10px">The mask is pure CSS: a linear-gradient driven by data attributes.</p>
      <p style="margin-bottom:10px">In React the attributes update as you scroll.</p>
      <p>End of content.</p>
    </div>
    <div class="scroll-shadow scroll-shadow--horizontal scroll-shadow--fade" data-left-right-scroll="true" style="width:280px">
      <div style="display:flex;gap:8px;width:max-content;padding-bottom:12px">
        ${["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot", "Golf"].map((t) => `<span class="chip chip--accent chip--soft">${t}</span>`).join("")}
      </div>
    </div>
  </div>`,

  typography: `<div class="h-col" style="max-width:560px;gap:6px">
    <h1 class="typography typography--h1">Heading 1</h1>
    <h2 class="typography typography--h2">Heading 2</h2>
    <h3 class="typography typography--h3">Heading 3</h3>
    <h4 class="typography typography--h4">Heading 4</h4>
    <p class="typography typography--body">Body text sets the default reading size with a relaxed line height.</p>
    <p class="typography typography--body-sm typography--color-muted">Small muted body text for secondary information.</p>
    <p class="typography typography--body-xs typography--weight-semibold">Extra small semibold caption</p>
    <p class="typography typography--body">Inline <code class="typography typography--code">npm i @heroui/styles</code> code.</p>
    <div class="typography-prose" style="margin-top:10px">
      <blockquote>Prose styles apply to raw HTML from markdown.</blockquote>
      <ul><li>Lists get bullets and spacing</li><li>Links get the <a href="#prose">link color</a></li></ul>
    </div>
  </div>`,

  "color-swatch": `<div class="h-col">
    <div class="h-row">
      <span class="color-swatch color-swatch--circle color-swatch--xs" role="img" aria-label="#0485F7" style="--color-swatch-current:#0485F7"></span>
      <span class="color-swatch color-swatch--circle color-swatch--sm" role="img" aria-label="#22C55E" style="--color-swatch-current:#22C55E"></span>
      <span class="color-swatch color-swatch--circle color-swatch--md" role="img" aria-label="#F97316" style="--color-swatch-current:#F97316"></span>
      <span class="color-swatch color-swatch--circle color-swatch--lg" role="img" aria-label="#EC4899" style="--color-swatch-current:#EC4899"></span>
      <span class="color-swatch color-swatch--circle color-swatch--xl" role="img" aria-label="#8B5CF6" style="--color-swatch-current:#8B5CF6"></span>
    </div>
    <div class="h-row">
      <span class="color-swatch color-swatch--square color-swatch--md" role="img" aria-label="#0485F7" style="--color-swatch-current:#0485F7"></span>
      <span class="color-swatch color-swatch--square color-swatch--md" role="img" aria-label="50% red" style="--color-swatch-current:rgba(239,68,68,.5)"></span>
      <span class="color-swatch color-swatch--square color-swatch--md" role="img" aria-label="transparent" style="--color-swatch-current:transparent"></span>
    </div>
  </div>`,

  "color-swatch-picker": `<div class="h-col" style="gap:16px">
    <div class="color-swatch-picker color-swatch-picker--grid color-swatch-picker--md color-swatch-picker--circle" role="listbox" aria-label="Accent color">
      ${["#EF4444", "#F97316", "#EAB308", "#22C55E", "#06B6D4", "#3B82F6", "#8B5CF6", "#EC4899"].map((c, i) => `<div class="color-swatch-picker__item" role="option" style="--color-swatch-current:${c}"${i === 5 ? ' data-selected="true" aria-selected="true"' : ""}><span class="color-swatch color-swatch--circle color-swatch-picker__swatch" data-slot="color-swatch-picker-swatch"></span><span class="color-swatch-picker__indicator"><svg aria-hidden="true" data-slot="color-swatch-picker-checkmark" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" viewBox="0 0 12 12"><polyline points="2.5 6 5 8.5 9.5 3"/></svg></span></div>`).join("")}
    </div>
    <div class="color-swatch-picker color-swatch-picker--grid color-swatch-picker--sm color-swatch-picker--square" role="listbox" aria-label="Neutral">
      ${["#0F172A", "#334155", "#64748B", "#CBD5E1", "#F1F5F9"].map((c, i) => `<div class="color-swatch-picker__item" role="option" style="--color-swatch-current:${c}"${i === 1 ? ' data-selected="true" aria-selected="true"' : ""}><span class="color-swatch color-swatch--square color-swatch-picker__swatch" data-slot="color-swatch-picker-swatch"></span></div>`).join("")}
    </div>
  </div>`,

  "color-slider": `<div class="h-col" style="max-width:320px;gap:18px">
    <div class="color-slider" data-orientation="horizontal" role="group">
      <span class="label" data-slot="label">Hue</span>
      <output class="color-slider__output">210°</output>
      <div class="color-slider__track" style="--track-start-color:hsl(0,100%,50%);--track-end-color:hsl(360,100%,50%);background:linear-gradient(to right,hsl(0,100%,50%),hsl(60,100%,50%),hsl(120,100%,50%),hsl(180,100%,50%),hsl(240,100%,50%),hsl(300,100%,50%),hsl(360,100%,50%))">
        <div class="color-slider__thumb" role="slider" aria-valuenow="210" style="left:58.3%;transform:translate(-50%,-50%);background:hsl(210,100%,50%)"></div>
      </div>
    </div>
    <div class="color-slider" data-orientation="horizontal" role="group">
      <span class="label" data-slot="label">Alpha</span>
      <output class="color-slider__output">70%</output>
      <div class="color-slider__track" style="--track-start-color:rgba(4,133,247,0);--track-end-color:#0485F7;background:linear-gradient(to right,rgba(4,133,247,0),#0485F7),repeating-conic-gradient(#efefef 0% 25%,#f7f7f7 0% 50%) 50% / 16px 16px">
        <div class="color-slider__thumb" role="slider" aria-valuenow="70" style="left:70%;transform:translate(-50%,-50%);background:rgba(4,133,247,.7)"></div>
      </div>
    </div>
  </div>`,

  "color-area": `<div class="color-area color-area--show-dots" role="group" aria-label="Saturation and brightness" style="--color-area-background:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(210,100%,50%))">
    <div class="color-area__thumb" role="slider" style="position:absolute;left:72%;top:22%;transform:translate(-50%,-50%);--color-area-thumb-color:hsl(210,72%,62%)"></div>
  </div>`,

  "color-field": `<div class="h-col" style="gap:16px">
    <div class="color-field" style="width:240px">
      <span class="label" data-slot="label">Brand color</span>
      <div class="color-input-group color-input-group--primary">
        <span class="color-input-group__prefix" data-slot="color-input-group-prefix"><span class="color-swatch color-swatch--circle color-swatch--xs" style="--color-swatch-current:#0485F7"></span></span>
        <input class="color-input-group__input" data-slot="color-input-group-input" type="text" value="#0485F7" aria-label="Brand color">
      </div>
      <span class="description" data-slot="description">Hex, rgb() or hsl().</span>
    </div>
    <div class="color-field" style="width:240px">
      <span class="label" data-slot="label">Secondary</span>
      <div class="color-input-group color-input-group--secondary">
        <input class="color-input-group__input" data-slot="color-input-group-input" type="text" value="#F43F5E" aria-label="Secondary color">
      </div>
    </div>
  </div>`,

  "color-picker": `<div class="color-picker" style="flex-direction:column;align-items:flex-start;gap:8px">
    <button type="button" class="color-picker__trigger" aria-expanded="true">
      <span class="color-swatch color-swatch--circle color-swatch--md" style="--color-swatch-current:hsl(210,72%,62%)"></span>
      <span class="label" data-slot="label">Pick a color</span>
    </button>
    <div class="color-picker__popover" data-placement="bottom" role="dialog" style="width:248px">
      <div class="color-area" style="max-width:none;--color-area-background:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(210,100%,50%))">
        <div class="color-area__thumb" style="position:absolute;left:72%;top:22%;transform:translate(-50%,-50%);--color-area-thumb-color:hsl(210,72%,62%)"></div>
      </div>
      <div class="color-slider" data-orientation="horizontal">
        <div class="color-slider__track" style="--track-start-color:hsl(0,100%,50%);--track-end-color:hsl(360,100%,50%);background:linear-gradient(to right,hsl(0,100%,50%),hsl(60,100%,50%),hsl(120,100%,50%),hsl(180,100%,50%),hsl(240,100%,50%),hsl(300,100%,50%),hsl(360,100%,50%))">
          <div class="color-slider__thumb" style="left:58.3%;transform:translate(-50%,-50%);background:hsl(210,100%,50%)"></div>
        </div>
      </div>
      <div class="color-input-group color-input-group--secondary" style="width:100%">
        <input class="color-input-group__input" type="text" value="#5D9FE0" aria-label="Hex">
      </div>
    </div>
  </div>`,
};

export function hasHeroUiPreview(slug) {
  return Object.prototype.hasOwnProperty.call(EXAMPLES, slug);
}

/** The bare example markup, for agents that paste it into their own page. */
export function heroUiPreviewExample(slug) {
  return hasHeroUiPreview(slug) ? EXAMPLES[slug] : null;
}

export function listHeroUiPreviewSlugs() {
  return Object.keys(EXAMPLES);
}

export function heroUiPreviewDocument(slug, { cssHref = "/heroui/css/heroui.min.css", theme = "light" } = {}) {
  const snippet = EXAMPLES[slug];
  if (!snippet) return null;
  const safeTheme = theme === "dark" ? "dark" : "light";
  return `<!doctype html>
<html lang="en" data-preview="loading" data-theme="${safeTheme}" class="${safeTheme === "dark" ? "dark" : ""}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>HeroUI v3 ${slug} preview</title>
<script>
try {
  var t = new URLSearchParams(location.search).get("theme");
  if (t === "dark" || t === "light") {
    document.documentElement.setAttribute("data-theme", t);
    document.documentElement.classList.toggle("dark", t === "dark");
  }
} catch (e) {}
</script>
<link rel="stylesheet" href="${cssHref}">
<style>
  html, body { margin: 0; font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  body { background: var(--background, #ffffff); color: var(--foreground, #11181c); }
  html.dark body, html[data-theme="dark"] body { background: var(--background, #0d0f12); color: var(--foreground, #ecedee); }
  #preview-root { padding: 20px; display: flow-root; }
  .h-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .h-col { display: flex; flex-direction: column; gap: 10px; }
  .h-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
</style>
</head>
<body>
<div id="preview-root">${snippet}</div>
<script>
(function(){
  var root = document.documentElement;
  function send() {
    var el = document.getElementById("preview-root");
    var h = el ? Math.ceil(el.getBoundingClientRect().height) : 140;
    try { parent.postMessage({ source: "design-preview", type: "height", height: Math.max(84, h) }, "*"); } catch (e) {}
  }
  root.setAttribute("data-preview", "ready");
  send();
  if (window.ResizeObserver) new ResizeObserver(send).observe(document.getElementById("preview-root"));
  // Interactive tabs demo support
  document.querySelectorAll('.tabs__tab').forEach(function(tab){
    tab.addEventListener('click', function(){
      var list = tab.closest('.tabs__list');
      if (!list) return;
      list.querySelectorAll('.tabs__tab').forEach(function(o){
        var on = o === tab;
        o.setAttribute('aria-selected', String(on));
        if (on) o.setAttribute('data-selected', 'true'); else o.removeAttribute('data-selected');
      });
    });
  });
})();
</script>
</body>
</html>`;
}
