#!/usr/bin/env node
/**
 * edit-svg-diagrams.mjs — review, edit and publish the SVG Diagrams layer.
 *
 * `data/svg-diagrams/` is the source of truth and ships in the image. The
 * fetch cache (`DESIGN_CACHE_DIR`, default ~/.design-cache) is only read, to
 * bootstrap a diagram that has never been reviewed. Edits happen in a staging
 * directory and reach data/ through `publish`.
 *
 * Usage
 *   node scripts/edit-svg-diagrams.mjs inventory <id>        what a diagram says, and how it measures
 *   node scripts/edit-svg-diagrams.mjs render <id> [--width 1200] [--crop x,y,w,h] [--pristine]
 *   node scripts/edit-svg-diagrams.mjs apply <id> <plan.json> | apply <id> --plan '<json>'
 *                                                          edit, place the result in a slide and a page, write review.png
 *   node scripts/edit-svg-diagrams.mjs check <id>             structure, contrast and a real slide and page, again
 *   node scripts/edit-svg-diagrams.mjs publish <id> --summary "what changed"
 *   node scripts/edit-svg-diagrams.mjs revert <id>            back to upstream: drop the staged and the published copy
 *   node scripts/edit-svg-diagrams.mjs status
 *   node scripts/edit-svg-diagrams.mjs index                  rebuild the data catalog; add designs the cache knows
 *   node scripts/edit-svg-diagrams.mjs import                copy newly fetched designs into data/, unreviewed
 *   node scripts/edit-svg-diagrams.mjs audit-all [--published]  measure every diagram and print the totals
 *
 * Each diagram embeds a subset of Inter. Upstream ships only the glyphs a
 * diagram's own text uses. A reviewed diagram also carries a common
 * repertoire (see COMMON_TEXT in the library), so a label can be reworded
 * later without characters falling to another typeface. `apply` rebuilds the
 * faces from the full fonts in data/svg-diagrams/fonts/, which needs
 * fontTools and brotli (a virtualenv is created in the staging directory).
 *
 * A plan is JSON:
 *   { "text":   { "T2": "a new subtitle", "T5": ["first line", "second line"] },
 *     "colors": { "#184099": "#1e40af", "#e2e8f0@fill": "#f4f4f5" },
 *     "set":    { "T9": { "fill": "#52525b", "font-size": "11" } },
 *     "meta":   { "title": "...", "desc": "...", "ariaLabel": "..." },
 *     "replace": [{ "find": "<path d=\\"M1 2\\"", "with": "<path d=\\"M1 3\\"" }],
 *     "notes":  "why" }
 *
 * A string for a text block is wrapped to the block's line count; an array
 * gives the lines exactly. Either is refused if a line comes out wider than
 * the block allows. A colour key with `@fill` or `@stroke` applies only in
 * that role. Unless the plan says `"zinc": false`, every grey moves onto the
 * gallery's zinc ramp first (see zincMap in the library). `apply` changes
 * nothing on disk when the plan is refused.
 *
 * A published diagram always carries an import proof: it was placed in a
 * real slide (pptxgenjs) and a real page (docx) and the files were checked.
 * `apply` makes the proof; `publish` refuses without one for the exact
 * content it is asked to publish.
 *
 * Env
 *   DESIGN_CACHE_DIR    fetch cache root (default ~/.design-cache), read only
 *   SVG_DIAGRAM_STAGE   staging directory
 *   SVG_DIAGRAM_DATA    the versioned layer (default data/svg-diagrams)
 */

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  applyPlan,
  auditText,
  budgetOf,
  canvasOf,
  chromaOf,
  colorCensus,
  contrastRatio,
  duplicateIds,
  fontEnvironment,
  hueOf,
  importTest,
  LIGHT_SLATE_FILL,
  lightnessOf,
  measureBlocks,
  metaOf,
  missingGlyphs,
  NEUTRAL_CHROMA,
  nearestZinc,
  PUBLISHED_FIELDS,
  openStore,
  parseSvg,
  renderCrop,
  renderPng,
  readableFix,
  renderThumb,
  sha256,
  SLATE_TO_ZINC,
  structureProblems,
  textBlocks,
  validId,
  widenFont,
  ZINC_RAMP,
} from "./lib/svg-diagrams-edit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");

const argv = process.argv.slice(2);
const [command, id] = argv;
const argVal = (name) => {
  const i = argv.lastIndexOf(name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : null;
};
const has = (name) => argv.includes(name);

const CACHE_DIR = process.env.DESIGN_CACHE_DIR || join(homedir(), ".design-cache");
// `--data` and SVG_DIAGRAM_DATA point the store somewhere else, for a dry run.
const DATA_DIR = argVal("--data") || process.env.SVG_DIAGRAM_DATA || join(ROOT, "data", "svg-diagrams");
// The full Inter faces the embedded subsets are rebuilt from (SIL OFL 1.1).
const FONT_DIR = existsSync(join(DATA_DIR, "fonts", "Inter-Regular.ttf")) ? join(DATA_DIR, "fonts") : join(ROOT, "data", "svg-diagrams", "fonts");
// Staging is scratch: the skills' ignored tmp directory, never the cache.
const STAGE_DIR = argVal("--stage") || process.env.SVG_DIAGRAM_STAGE || join(ROOT, "plugins", "designer-mcp", "skills", "tmp", "svg-diagrams-stage");

const store = openStore({ cacheDir: CACHE_DIR, stageDir: STAGE_DIR, dataDir: DATA_DIR });

let env;
/** The font tools, set up on first use. */
const fontEnv = () => (env ??= fontEnvironment(STAGE_DIR, FONT_DIR, (message) => console.log(message)));

/** The characters a diagram's text needs that its embedded font has no glyph for. */
function uncovered(source, blocks) {
  const { missing, characters } = missingGlyphs(source, blocks, fontEnv());
  return { missing: [...missing].sort(), characters };
}

/** What makes a file unpublishable: invalid markup, an id the edit defined twice, or text the embedded font cannot draw. */
function validity(source, pristine, blocks) {
  const problems = structureProblems(source);
  const had = new Set(pristine ? duplicateIds(pristine) : []);
  const fresh = duplicateIds(source).filter((id) => !had.has(id));
  if (fresh.length) problems.push(`${fresh.length} id(s) this edit defined more than once, e.g. "${fresh[0]}"`);
  const gaps = uncovered(source, blocks);
  if (gaps.missing.length) problems.push(`${gaps.missing.length} character(s) have no glyph in the embedded font: ${gaps.missing.join(" ")}`);
  return problems;
}

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const round = (n) => (Number.isInteger(n) ? n : Math.round(n * 10) / 10);
const quote = (text, max = 70) => `"${text.length > max ? `${text.slice(0, max - 1)}…` : text}"`;

/** Parse, split into text blocks and measure every line. */
async function measure(source) {
  const doc = parseSvg(source);
  const blocks = textBlocks(doc);
  await measureBlocks(source, blocks);
  return { doc, blocks, canvas: canvasOf(doc), meta: metaOf(doc) };
}

/** The measured state of a document, in the shape `applyPlan` takes back. */
async function audit(source) {
  const doc = parseSvg(source);
  const blocks = textBlocks(doc);
  await measureBlocks(source, blocks);
  const { findings, summary } = await auditText(source, blocks);
  return { source, doc, blocks, canvas: canvasOf(doc), meta: metaOf(doc), findings, summary };
}

const auditFile = (diagram) => join(STAGE_DIR, "audit", `${diagram}.json`);

/** The audit of a diagram as it was before any edit, cached beside the staged copy. */
async function beforeAudit(diagram, pristine) {
  const file = auditFile(diagram);
  const hash = sha256(Buffer.from(pristine));
  if (existsSync(file)) {
    try {
      const saved = JSON.parse(readFileSync(file, "utf8"));
      if (saved.sha256 === hash) return saved;
    } catch {}
  }
  const state = pristine === null ? null : await audit(pristine);
  const saved = {
    sha256: hash,
    blocks: state ? state.blocks.map((b) => ({ maxWidth: b.maxWidth, lines: b.lines.map((l) => l.width) })) : [],
    summary: state?.summary ?? null,
    findings: state?.findings ?? [],
  };
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(saved));
  return saved;
}

/* ------------------------------------------------------------- formatting */

function textSection(state) {
  const { blocks, canvas } = state;
  const out = ["TEXT   (lines are measured in canvas px · \"allowed\" is the widest a new line may be)"];
  for (const block of blocks) {
    const first = block.lines[0];
    const allowed = budgetOf(block, canvas);
    const style = `${round(first.fontSize * first.sy)}px${first.weight === "700" ? " bold" : ""}${first.opacity < 0.999 ? ` opacity ${first.opacity.toFixed(2)}` : ""}`;
    const contrast = first.contrast === undefined ? "" : ` on #${first.bgHex} ${first.contrast.toFixed(1)}:1${first.contrast < first.needs ? " LOW" : ""}`;
    const anchor = first.anchor === "start" ? "x" : first.anchor === "middle" ? "mid x" : "end x";
    const head = `${block.id.padEnd(5)} ${style.padEnd(16)}#${(first.fill || "gradient").padEnd(7)}${contrast.padEnd(23)}${anchor}${Math.round(first.cx)} y${Math.round(first.cy)}`;
    if (block.lines.length === 1) {
      out.push(`${head}  ${Math.round(first.width)}/${Math.round(allowed)}  ${quote(first.text)}`);
      continue;
    }
    out.push(`${head}  ${block.lines.length} lines, allowed ${Math.round(allowed)}`);
    for (const line of block.lines) out.push(`        ${String(Math.round(line.width)).padStart(4)}  ${quote(line.text)}`);
  }
  return out;
}

const ON_ZINC_RAMP = new Set(ZINC_RAMP);

const hueDistance = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

/**
 * The colours of one hue that span several lightness steps. Where they shade
 * by value they are the data, and recolouring them by hand merges steps the
 * reader tells apart. So the scale is named in the inventory, and left alone.
 */
function valueRamp(rows) {
  // Slate greys lean blue, but they are greys: they harmonise like the rest.
  const chromatic = rows.filter((c) => c.hex !== "#ffffff" && !SLATE_TO_ZINC[c.hex] && chromaOf(c.hex) > 0.05).map((c) => ({ ...c, hue: hueOf(c.hex), l: lightnessOf(c.hex) }));
  let best = null;
  for (const c of chromatic) {
    const near = chromatic.filter((o) => hueDistance(o.hue, c.hue) <= 12);
    const steps = new Set(near.map((o) => Math.round(o.l * 10)));
    const span = Math.max(...near.map((o) => o.l)) - Math.min(...near.map((o) => o.l));
    if (near.length >= 4 && steps.size >= 4 && span >= 0.3 && (!best || near.length > best.length)) best = near;
  }
  if (!best) return null;
  const ordered = [...best].sort((p, q) => q.l - p.l);
  return { count: ordered.length, lightest: ordered[0].hex, darkest: ordered[ordered.length - 1].hex, members: new Set(ordered.map((o) => o.hex)) };
}

function colorSection(source, blocks) {
  const census = colorCensus(source);
  const textUses = new Map();
  for (const block of blocks) for (const line of block.lines) if (line.text && line.fill) textUses.set(`#${line.fill}`, (textUses.get(`#${line.fill}`) || 0) + 1);
  const rows = [...census.values()].sort((a, b) => b.uses - a.uses);
  const ramp = valueRamp(rows);
  const out = [
    `COLOURS (${rows.length} flat colours)   uses · where they appear · contrast against white · what apply does by default`,
    `  (every grey marked -> zinc moves onto the gallery's neutral ramp, and a light slate goes one step lighter as a fill · a text colour short of contrast gets a readable one)`,
  ];
  if (ramp) out.push(`  SCALE ${ramp.count} steps of one hue, from ${ramp.lightest} to ${ramp.darkest}. Keep every step, and keep their order: where they shade by value, the steps are the data.`);
  // The first line drawn in each failing colour, for a contrast suggestion.
  const firstLine = new Map();
  for (const block of blocks) for (const line of block.lines) if (line.text && line.fill && line.contrast < line.needs && !firstLine.has(line.fill)) firstLine.set(line.fill, line);
  for (const c of rows.slice(0, 45)) {
    const roles = ["fill", "stroke", "stop", "color", "other"].filter((r) => c[r]).map((r) => `${r} ${c[r]}`).join(" ");
    const text = textUses.get(c.hex) ? `text ${textUses.get(c.hex)}` : "";
    // Slate greys and near-neutral greys move to zinc. A tinted panel keeps
    // its tint: it belongs to the diagram's accent, not to its neutrals.
    const grey = SLATE_TO_ZINC[c.hex] ?? (c.hex !== "#ffffff" && !ON_ZINC_RAMP.has(c.hex) && chromaOf(c.hex) < NEUTRAL_CHROMA ? nearestZinc(c.hex) : null);
    const asFill = grey && c.fill ? LIGHT_SLATE_FILL[c.hex] : null;
    const line = firstLine.get(c.hex.slice(1));
    const readable = line ? readableFix(line.fill, line.bgHex, line.needs) : null;
    const parts = [];
    if (asFill) parts.push(`-> zinc ${grey}, as a fill ${asFill}`);
    else if (grey) parts.push(`-> zinc ${grey}`);
    if (readable && readable !== (asFill ?? grey)) parts.push(`${readable} for text`);
    if (ramp?.members.has(c.hex)) parts.push("part of a scale, keep");
    out.push(`  ${c.hex.padEnd(8)} ${String(c.uses).padStart(4)}   ${roles.padEnd(28)}${text.padEnd(8)} ${contrastRatio(c.hex, "ffffff").toFixed(1)}:1  ${parts.join(" · ")}`);
  }
  if (rows.length > 45) out.push(`  … and ${rows.length - 45} more, each used a few times`);
  return out;
}

function findingsSection(state, { limit = 30 } = {}) {
  const { findings, summary } = state;
  const out = [
    `AUDIT   ${summary.lines} lines · ${summary.contrast} low contrast · ${summary.offcanvas} past the canvas edge · ${summary.overlap} overlapping pairs · smallest text ${summary.minTextPx}px` +
      (summary.unmeasured ? ` · ${summary.unmeasured} not measurable` : ""),
  ];
  const ordered = findings.filter((f) => f.kind === "contrast").concat(findings.filter((f) => f.kind === "offcanvas"), findings.filter((f) => f.kind === "overlap"));
  for (const f of ordered.slice(0, limit)) out.push(`  ${f.kind.padEnd(10)} ${f.id.padEnd(10)} ${f.message}`);
  if (ordered.length > limit) out.push(`  … and ${ordered.length - limit} more`);
  return out;
}

const reviewDir = (diagram) => join(STAGE_DIR, "review", diagram);

async function writeReview(diagram, name, source, options = {}) {
  const dir = reviewDir(diagram);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, name);
  const rendered = options.crop ? await renderCrop(source, options.crop, { width: options.width || 1100 }) : await renderPng(source, { width: options.width || 1200 });
  writeFileSync(file, rendered.data);
  return { file, ...rendered.info };
}

/** How many text lines and colours differ between two versions of a diagram. */
function diffCounts(pristine, edited) {
  const a = textBlocks(parseSvg(pristine)).flatMap((b, i) => b.lines.map((l, j) => `${i}:${j}:${l.text}`));
  const b = textBlocks(parseSvg(edited)).flatMap((bl, i) => bl.lines.map((l, j) => `${i}:${j}:${l.text}`));
  const textLines = Math.max(a.length, b.length) - a.filter((x) => b.includes(x)).length;
  const before = new Set(colorCensus(pristine).keys());
  const after = new Set(colorCensus(edited).keys());
  const colors = [...before].filter((c) => !after.has(c)).length;
  return { textLines, colors };
}

const proofFile = (diagram) => join(reviewDir(diagram), "import", "proof.json");
const reviewSheetFile = "review.png";

/**
 * Place a diagram in a real slide and a real page and check the files, unless
 * that was already done for exactly this content. The proof is kept beside the
 * documents, with one image of all three.
 */
async function importProof(diagram, source, { force = false } = {}) {
  const hash = sha256(Buffer.from(source));
  const sheetFile = join(reviewDir(diagram), reviewSheetFile);
  if (!force && existsSync(sheetFile)) {
    try {
      const saved = JSON.parse(readFileSync(proofFile(diagram), "utf8"));
      if (saved.sha256 === hash) return saved;
    } catch {}
  }
  const canvas = canvasOf(parseSvg(source));
  const target = Math.round(Math.min(3000, Math.max(1800, canvas.width * 3)));
  const png = await renderPng(source, { width: target, opaque: true });
  const outDir = join(reviewDir(diagram), "import");
  const test = await importTest({ png: png.data, title: "Import check", alt: metaOf(parseSvg(source)).title || diagram, outDir, stageDir: STAGE_DIR, log: (message) => console.log(message) });
  const rendered = test.renders.length ? await reviewSheet(png, test.renders, sheetFile) : await labelled(png, reviewSheetFile, "after");
  const proof = {
    sha256: hash,
    ok: test.problems.length === 0,
    problems: test.problems,
    rendered: Boolean(rendered),
    pptxBytes: statSync(test.pptxPath).size,
    docxBytes: statSync(test.docxPath).size,
    at: new Date().toISOString(),
  };
  writeFileSync(proofFile(diagram), JSON.stringify(proof));
  return proof;
}

const proofLines = (diagram, proof) =>
  proof.rendered
    ? [`${reviewSheetFile}: ${join(reviewDir(diagram), reviewSheetFile)}  (the edited diagram, and under it the slide and the page it was placed in)`]
    : ["import: no Quick Look render on this platform, so the slide and the page were checked structurally only"];

/* ---------------------------------------------------------------- commands */

const commands = {
  async inventory(diagram) {
    const { source, pristine, staged } = store.open(diagram);
    const state = await audit(source);
    await beforeAudit(diagram, pristine);
    const row = store.rowOf(diagram);
    const { width, height } = state.canvas;
    const font = uncovered(source, state.blocks);
    const image = await writeReview(diagram, "before.png", source);
    console.log(
      [
        `${diagram}`,
        `  ${row?.title || "(no catalog title)"}`,
        `  categories: ${(row?.categories || []).join(", ") || "-"} · canvas ${width}×${height} · ${state.summary.lines} text lines in ${state.blocks.length} blocks`,
        `  <title> ${state.meta.title || "-"}`,
        `  <desc>  ${state.meta.desc || "-"}`,
        row?.description ? `  about:  ${row.description}` : null,
        row?.usageNote ? `  use:    ${row.usageNote}` : null,
        staged ? `  (first open: copied from ${existsSync(join(DATA_DIR, "svg", `${diagram}.svg`)) ? "data/svg-diagrams" : "the fetch cache"} into staging)` : null,
        ``,
        `FONT   Inter 4.0 embedded, ${font.characters} characters of this diagram's own. apply widens it to a common repertoire, so new text in Latin script is always covered.`,
        ``,
        ...textSection(state),
        ``,
        ...colorSection(source, state.blocks),
        ``,
        ...findingsSection(state),
        ``,
        `before.png: ${image.file}`,
      ]
        .filter((l) => l !== null)
        .join("\n"),
    );
  },

  async render(diagram) {
    const { source, pristine } = store.open(diagram);
    const crop = argVal("--crop")?.split(",").map(Number);
    const target = has("--pristine") ? pristine : source;
    if (!target) fail("no pristine copy to render");
    const image = await writeReview(diagram, crop ? `crop-${crop.join("-")}.png` : has("--pristine") ? "pristine.png" : "render.png", target, {
      crop: crop && crop.length === 4 && crop.every(Number.isFinite) ? crop : null,
      width: Number(argVal("--width")) || undefined,
    });
    console.log(`${image.file}  ${image.width}×${image.height}`);
  },

  async apply(diagram) {
    // The plan is a file, or JSON given inline with --plan. An inline plan is
    // kept with the others, so every review leaves the plan it applied behind.
    const inline = argVal("--plan");
    const planPath = inline ? join(STAGE_DIR, "plans", `${diagram}.json`) : argv[2];
    if (!planPath || (!inline && !existsSync(planPath))) fail("usage: apply <id> <plan.json>, or apply <id> --plan '<json>'");
    let plan;
    try {
      plan = JSON.parse(inline ?? readFileSync(planPath, "utf8"));
    } catch (error) {
      fail(`plan is not valid JSON: ${error.message}`);
    }
    if (!plan || typeof plan !== "object" || Array.isArray(plan)) fail("a plan is a JSON object");
    if (inline) {
      mkdirSync(dirname(planPath), { recursive: true });
      writeFileSync(planPath, `${JSON.stringify(plan, null, 2)}\n`);
    }
    const { source, pristine } = store.open(diagram);
    const before = await beforeAudit(diagram, pristine);
    const result = await applyPlan(source, plan, { widths: before.blocks, fontEnv: fontEnv(), log: (message) => console.log(message) });
    if (result.refused) {
      console.log(`REFUSED, nothing changed:`);
      for (const problem of result.problems) console.log(`  - ${problem}`);
      process.exit(1);
    }
    // The font alone can be the change: a diagram with nothing else to edit
    // still gains the common repertoire.
    const changed = result.report.text.length + result.report.colors.length + result.report.replaced + result.report.set.length + (result.report.font ? 1 : 0);
    if (!changed) {
      console.log("NOTHING TO APPLY: the plan changes no text, colour or attribute.");
      process.exit(1);
    }
    const problems = validity(result.source, pristine, result.blocks);
    if (problems.length) {
      console.log(`REFUSED, nothing changed. The edit would leave the file invalid:`);
      for (const problem of problems) console.log(`  - ${problem}`);
      process.exit(1);
    }
    store.save(diagram, result.source);
    const state = await audit(result.source);
    const image = await writeReview(diagram, "after.png", result.source);
    const proof = await importProof(diagram, result.source);
    const lines = [`APPLIED to the staged copy (not yet in data/).`];
    for (const t of result.report.text) {
      const block = result.blocks.find((b) => b.id === t.id.split(".")[0]);
      const line = block?.lines.find((l) => l.text === t.to);
      const allowed = result.budgets.get(t.id.split(".")[0]) ?? 0;
      lines.push(`  ${t.id.padEnd(7)} ${quote(t.from, 60)} -> ${quote(t.to, 60)}${line ? `  ${Math.round(line.width)} wide, allowed ${Math.round(allowed)}` : ""}`);
    }
    const zinc = result.report.colors.filter((c) => c.zinc);
    const own = result.report.colors.filter((c) => !c.zinc);
    if (zinc.length) lines.push(`  greys onto zinc (automatic): ${zinc.map((c) => `${c.from} -> ${c.to}`).join(" · ")}`);
    if (own.length) lines.push(`  colours: ${own.map((c) => `${c.from} -> ${c.to} (${c.count})`).join(" · ")}`);
    for (const s of result.report.set) lines.push(`  ${s.id}: ${Object.entries(s.attrs).map(([k, v]) => `${k}="${v}"`).join(", ")}`);
    if (result.report.replaced) lines.push(`  ${result.report.replaced} exact source replacement(s)`);
    if (result.report.font) lines.push(`  embedded font widened to ${result.report.font.characters} characters (${result.report.font.regularBytes + result.report.font.boldBytes} bytes)`);
    if (result.report.synced.length) {
      const what = result.report.synced.map((key) => (key === "title" ? "<title> and the aria-label" : "<desc>"));
      lines.push(`  ${what.join(" and ")} follow the new ${result.report.synced.includes("title") ? "heading" : "subtitle"}`);
    }
    lines.push(``, `AUDIT before: ${before.summary ? `${before.summary.contrast} low contrast · ${before.summary.offcanvas} past the canvas · ${before.summary.overlap} overlapping` : "not measured"}`);
    lines.push(...findingsSection(state));
    lines.push("", `after.png: ${image.file}`, ...proofLines(diagram, proof));
    if (!proof.ok) lines.push(`IMPORT PROBLEM: ${proof.problems.join("; ")}`);
    console.log(lines.join("\n"));
    if (!proof.ok) process.exit(1);
  },

  async check(diagram) {
    const { source, pristine } = store.open(diagram);
    const state = await audit(source);
    const structure = validity(source, pristine, state.blocks);
    const proof = await importProof(diagram, source, { force: true });
    const lines = [
      `structure   ${structure.length ? structure.join("; ") : "ok: well-formed, fonts embedded, nothing remote"}`,
      `import      pptx ${join(reviewDir(diagram), "import", "deck.pptx")} · docx ${join(reviewDir(diagram), "import", "page.docx")}`,
      `            ${proof.problems.length ? proof.problems.join("; ") : "both open, hold the rendered diagram unaltered at the right aspect ratio, and carry alt text"}`,
      ...findingsSection(state),
      "",
      ...proofLines(diagram, proof),
    ];
    console.log(lines.join("\n"));
    if (structure.length || proof.problems.length) process.exit(1);
  },

  async publish(diagram) {
    const summary = argVal("--summary") || "Reviewed.";
    let { source, pristine } = store.open(diagram);
    // Every published diagram carries the common repertoire, even one that
    // was reviewed and left as it is.
    const widened = widenFont(source, fontEnv());
    if (widened) {
      source = widened;
      store.save(diagram, source);
    }
    const structure = validity(source, pristine, textBlocks(parseSvg(source)));
    if (structure.length) fail(`not published. The file is invalid:\n  ${structure.join("\n  ")}`);
    const proof = await importProof(diagram, source);
    if (!proof.ok) fail(`not published. The diagram does not import cleanly: ${proof.problems.join("; ")}`);
    const before = await beforeAudit(diagram, pristine);
    const after = await audit(source);
    if (before.summary) {
      const worse = [];
      for (const kind of ["contrast", "offcanvas"]) {
        if (after.summary[kind] > before.summary[kind]) worse.push(`${after.summary[kind] - before.summary[kind]} new "${kind}" finding(s)`);
      }
      if (worse.length) {
        const fresh = after.findings.filter((f) => !before.findings.some((b) => b.kind === f.kind && b.id === f.id && b.message === f.message));
        fail(
          `not published. The diagram measures worse than before it was edited: ${worse.join(", ")}.\n` +
            fresh.slice(0, 12).map((f) => `  ${f.kind.padEnd(10)} ${f.id.padEnd(10)} ${f.message}`).join("\n") +
            "\nFix these with another apply, or revert.",
        );
      }
    }
    const thumb = await renderThumb(source);
    const changes = pristine ? diffCounts(pristine, source) : {};
    const record = store.publish(diagram, {
      source,
      thumb,
      summary,
      changes,
      proof: { ok: proof.ok, rendered: proof.rendered, pptxBytes: proof.pptxBytes, docxBytes: proof.docxBytes, at: proof.at },
    });
    console.log(
      `PUBLISHED ${diagram} -> data/svg-diagrams/ (${record.review.status}; ${changes.textLines ?? 0} text lines and ${changes.colors ?? 0} colours differ from upstream; ${record.width}×${record.height}, ${(record.bytes / 1024).toFixed(0)} KB)`,
    );
  },

  async revert(diagram) {
    store.revert(diagram);
    console.log(`REVERTED ${diagram}: the staged copy and the published copy are gone. The next open starts from the fetch cache.`);
  },

  async status() {
    const ids = store.ids();
    const published = new Set(store.publishedIds());
    const records = [...published].map((diagram) => {
      try {
        return JSON.parse(readFileSync(join(DATA_DIR, "designs", `${diagram}.json`), "utf8")).review?.status || "imported";
      } catch {
        return "imported";
      }
    });
    const staged = ids.filter((diagram) => store.isStaged(diagram));
    const count = (status) => records.filter((r) => r === status).length;
    console.log(
      [
        `known diagrams      ${ids.length}`,
        `published to data/  ${published.size}  (edited ${count("reviewed")}, reviewed unchanged ${count("unchanged")}, imported unreviewed ${count("imported")})`,
        `staged, unpublished ${staged.filter((diagram) => !published.has(diagram)).length}`,
        `never opened        ${ids.filter((diagram) => !published.has(diagram) && !store.isStaged(diagram)).length}`,
        `staging directory   ${STAGE_DIR}`,
        `data directory      ${DATA_DIR}`,
      ].join("\n"),
    );
  },

  /** Rebuild the data catalog from its records, and add rows for designs only the cache knows. */
  async index() {
    const cache = store.readCatalog(store.cacheLayer);
    let catalog = store.readCatalog(DATA_DIR);
    if (!catalog) {
      catalog = { updatedAt: null, source: cache?.source || null, categories: cache?.categories || [], total: 0, baked: 0, designs: [] };
    }
    if (cache) {
      if (!catalog.source) catalog.source = cache.source;
      const known = new Set(catalog.categories.map((c) => c.id));
      for (const c of cache.categories || []) if (!known.has(c.id)) catalog.categories.push({ id: c.id, title: c.title });
    }
    // A row whose files are gone from data/ is an index entry again.
    for (const row of catalog.designs) {
      if (!existsSync(join(DATA_DIR, "designs", `${row.id}.json`))) for (const field of PUBLISHED_FIELDS) delete row[field];
    }
    for (const diagram of store.publishedIds()) {
      let record;
      try {
        record = JSON.parse(readFileSync(join(DATA_DIR, "designs", `${diagram}.json`), "utf8"));
      } catch {
        console.error(`  no record for ${diagram}; skipped`);
        continue;
      }
      let row = catalog.designs.find((d) => d.id === diagram);
      if (!row) catalog.designs.push((row = { id: diagram }));
      Object.assign(row, store.rowFromRecord(record));
    }
    // Designs in the cache index that data/ does not know stay searchable.
    let added = 0;
    for (const row of cache?.designs || []) {
      if (!validId(row.id) || catalog.designs.some((d) => d.id === row.id)) continue;
      catalog.designs.push({ id: row.id, title: row.title, categories: row.categories || [], description: row.description || "", usageNote: row.usageNote || "" });
      added++;
    }
    catalog.designs.sort((a, b) => a.id.localeCompare(b.id));
    store.recount(catalog);
    store.writeCatalog(DATA_DIR, catalog);
    console.log(`data catalog: ${catalog.baked} published of ${catalog.total} designs, ${added} index-only row(s) added, ${catalog.categories.length} categories`);
  },

  /** Copy designs the fetcher has produced that data/ does not hold yet. They arrive unreviewed. */
  async import() {
    const fresh = store.cachedIds().filter((diagram) => !existsSync(join(DATA_DIR, "svg", `${diagram}.svg`)));
    const cache = store.readCatalog(store.cacheLayer);
    for (const diagram of fresh) {
      for (const kind of ["svg", "thumbs", "designs"]) mkdirSync(join(DATA_DIR, kind), { recursive: true });
      copyFileSync(join(store.cacheLayer, "svg", `${diagram}.svg`), join(DATA_DIR, "svg", `${diagram}.svg`));
      const thumb = join(store.cacheLayer, "thumbs", `${diagram}.webp`);
      if (existsSync(thumb)) copyFileSync(thumb, join(DATA_DIR, "thumbs", `${diagram}.webp`));
      const row = cache?.designs?.find((d) => d.id === diagram) || {};
      const source = readFileSync(join(DATA_DIR, "svg", `${diagram}.svg`));
      const { width, height } = canvasOf(parseSvg(source.toString("utf8")));
      writeFileSync(
        join(DATA_DIR, "designs", `${diagram}.json`),
        `${JSON.stringify(
          {
            id: diagram,
            title: row.title || diagram,
            description: row.description || "",
            usageNote: row.usageNote || "",
            categories: row.categories || [],
            width,
            height,
            bytes: source.length,
            sha256: sha256(source),
            review: { status: "imported", at: new Date().toISOString(), summary: "Copied from the fetch cache. Not reviewed yet." },
          },
          null,
          1,
        )}\n`,
      );
    }
    await commands.index();
    console.log(`imported ${fresh.length} newly fetched design(s) into data/svg-diagrams, unreviewed.`);
  },

  /** Measure every diagram and report the totals, to calibrate what the audit flags. */
  async auditAll() {
    const only = has("--published") ? store.publishedIds() : store.cachedIds();
    const ids = only.length ? only : store.ids();
    const dir = has("--published") ? join(DATA_DIR, "svg") : join(store.cacheLayer, "svg");
    const totals = { diagrams: 0, lines: 0, contrast: 0, offcanvas: 0, overlap: 0, unmeasured: 0, structure: 0, withContrast: 0, withOverlap: 0 };
    const worst = [];
    const minSizes = [];
    let next = 0;
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        for (;;) {
          const diagram = ids[next++];
          if (!diagram) return;
          const source = readFileSync(join(dir, `${diagram}.svg`), "utf8");
          const doc = parseSvg(source);
          const blocks = textBlocks(doc);
          await measureBlocks(source, blocks);
          const { summary } = await auditText(source, blocks);
          totals.diagrams++;
          totals.lines += summary.lines;
          totals.contrast += summary.contrast;
          totals.offcanvas += summary.offcanvas;
          totals.overlap += summary.overlap;
          totals.unmeasured += summary.unmeasured;
          totals.structure += structureProblems(source).length;
          if (summary.contrast) totals.withContrast++;
          if (summary.overlap) totals.withOverlap++;
          if (summary.minTextPx) minSizes.push(summary.minTextPx);
          worst.push({ diagram, contrast: summary.contrast, overlap: summary.overlap, lines: summary.lines });
        }
      }),
    );
    minSizes.sort((a, b) => a - b);
    const at = (p) => minSizes[Math.floor((minSizes.length - 1) * p)];
    worst.sort((a, b) => b.contrast - a.contrast);
    console.log(JSON.stringify({ ...totals, smallestTextPx: { p10: at(0.1), p50: at(0.5), p90: at(0.9) }, mostContrast: worst.slice(0, 8).map((w) => `${w.diagram}:${w.contrast}/${w.lines}`) }, null, 1));
  },
};

/** An image with a dark label bar above it, fitted into a box on white. */
async function labelled(input, file, label, width, height) {
  const { default: sharp } = await import("sharp");
  const bar = 26;
  const meta = await sharp(input).metadata();
  width = width || meta.width;
  height = height || meta.height;
  const tag = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${bar}"><rect width="100%" height="100%" fill="#18181b"/><text x="10" y="18" font-family="Helvetica" font-size="15" fill="#ffffff">${label}</text></svg>`);
  return sharp(input).resize(width, height, { fit: "contain", background: "#ffffff" }).extend({ top: bar, background: "#18181b" }).composite([{ input: tag, left: 0, top: 0 }]).png().toFile(file);
}

/**
 * The one image a reviewer reads after an edit: the diagram full width, so
 * its text can be judged, and under it the slide and the page it was placed
 * in. Sized to stay under the downscale an image viewer applies.
 */
async function reviewSheet(diagram, renders, file) {
  const { default: sharp } = await import("sharp");
  const width = 1200;
  const gap = 16;
  const bar = 26;
  const topHeight = bar + Math.round((width * diagram.info.height) / diagram.info.width);
  const bottom = 440;
  const slideWidth = Math.round((width - 3 * gap) * 0.64);
  const pageWidth = width - 3 * gap - slideWidth;
  // Panels are written out to be composed, then removed: only the one image stays.
  const panel = async (input, label, w, h) => {
    const out = join(dirname(file), `.panel-${label}.png`);
    await labelled(input, out, label, w, h);
    const data = readFileSync(out);
    rmSync(out, { force: true });
    return data;
  };
  const top = await panel(diagram.data, "after", width, topHeight - bar);
  const slide = await panel(readFileSync(renders[0]), "slide", slideWidth, bottom);
  const page = await panel(readFileSync(renders[1]), "page", pageWidth, bottom);
  await sharp({ create: { width, height: topHeight + gap + bar + bottom + gap, channels: 3, background: "#a1a1aa" } })
    .composite([
      { input: top, left: 0, top: 0 },
      { input: slide, left: gap, top: topHeight + gap },
      { input: page, left: 2 * gap + slideWidth, top: topHeight + gap },
    ])
    .png()
    .toFile(file);
  return file;
}

/** One review image out of several, each labelled, left to right. */
async function contactSheet(entries, file) {
  const { default: sharp } = await import("sharp");
  const panels = [];
  for (const [i, entry] of entries.entries()) {
    const input = entry.file ? readFileSync(entry.file) : entry.data;
    const meta = await sharp(input).metadata();
    const label = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${meta.width}" height="${Math.round(meta.height * 0.045)}"><rect width="100%" height="100%" fill="#18181b"/><text x="${meta.width * 0.015}" y="${meta.height * 0.032}" font-family="Helvetica" font-size="${Math.max(14, meta.height * 0.026)}" fill="#ffffff">${entry.label || i + 1}</text></svg>`,
    );
    panels.push({ input: await sharp(input).extend({ top: Math.round(meta.height * 0.045), background: "#18181b" }).composite([{ input: label, left: 0, top: 0 }]).png().toBuffer(), meta });
  }
  const height = 760;
  const tiles = [];
  for (const panel of panels) {
    const resized = await sharp(panel.input).resize({ height, withoutEnlargement: true }).png().toBuffer({ resolveWithObject: true });
    tiles.push(resized);
  }
  const width = tiles.reduce((sum, t) => sum + t.info.width + 16, 16);
  let left = 16;
  const composite = tiles.map((t) => {
    const at = { input: t.data, left, top: 16 };
    left += t.info.width + 16;
    return at;
  });
  await sharp({ create: { width, height: height + 32, channels: 3, background: "#52525b" } }).composite(composite).png().toFile(file);
  return file;
}

const runner = command === "audit-all" ? commands.auditAll : commands[command];
if (!runner) {
  console.error(
    "usage: edit-svg-diagrams.mjs <inventory|render|apply|check|publish|revert|status|index|import|audit-all> [id] [plan.json] [--summary \"...\"] [--crop x,y,w,h] [--width n] [--pristine]",
  );
  process.exit(2);
}
if (command !== "status" && command !== "index" && command !== "import" && command !== "audit-all" && !validId(id)) {
  fail(`"${id || ""}" is not a diagram id`);
}
runner(id).catch((error) => {
  fail(`${command} failed: ${error.message}`);
});
