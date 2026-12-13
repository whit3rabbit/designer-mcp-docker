#!/usr/bin/env node
/**
 * fetch-svg-diagrams.mjs — bake the SVG Diagrams layer.
 *
 * Source: the documented public REST API of svgdiagram.ai (see
 * docs.svgdiagram.ai/templates). Three endpoints are read:
 *
 *   GET  /rest/v1/designs/summaries    every published design's id/title/categories
 *   GET  /rest/v1/designs/:id          one design's contentSchema, example, options
 *   POST /rest/v1/designs/:id/render   draws the design with its example content
 *
 * Compliance (docs/DATA-SOURCE.md, "The SVG Diagrams layer"):
 *   - robots.txt allows every path except /settings, /billing and /admin.
 *   - No account, no API key, no paywall: the same calls back the public
 *     template gallery and the hosted MCP server the service documents for
 *     agents.
 *   - The Terms grant free personal and commercial use of *rendered diagrams*
 *     with no attribution (§8), and forbid redistributing the *template
 *     library as a collection* (§9). So this fetcher bakes the rendered
 *     output and an index of every published design, and it never keeps
 *     template internals: the per-design contentSchema, example and options
 *     are read to draw a render, and neither the cache nor data/ holds them.
 *
 * Usage
 *   node scripts/fetch-svg-diagrams.mjs                 # curated default set
 *   node scripts/fetch-svg-diagrams.mjs --all           # every published design
 *   node scripts/fetch-svg-diagrams.mjs --limit 200     # cap the curated set
 *   node scripts/fetch-svg-diagrams.mjs --category funnel
 *   node scripts/fetch-svg-diagrams.mjs --force         # refetch everything
 *   node scripts/fetch-svg-diagrams.mjs --no-thumbs     # skip thumbnail raster
 *
 * The cache is a download target and nothing else. The layer that ships is
 * `data/svg-diagrams/`, where every diagram is reviewed and edited, and
 * `npm run bake` reads only that. New renders reach it through
 * `node scripts/edit-svg-diagrams.mjs import`. Never edit a file in the cache.
 *
 * Env
 *   DESIGN_CACHE_DIR   cache root (default ~/.design-cache)
 *   SVGDIAGRAM_API     API origin (default https://svgdiagram.ai)
 */

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");

const argv = process.argv.slice(2);
const has = (name) => argv.includes(name);
const argVal = (name) => {
  const i = argv.lastIndexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : null;
};

const CACHE_DIR = process.env.DESIGN_CACHE_DIR || join(process.env.HOME || "/tmp", ".design-cache");
const OUT_DIR = join(CACHE_DIR, "svg-diagrams");
const API = (process.env.SVGDIAGRAM_API || "https://svgdiagram.ai").replace(/\/+$/, "");
const USER_AGENT = "designer-mcp-docker/2.5.1 (+https://github.com/whit3rabbit/designer-mcp-docker)";

/** The service allows 60 renders a minute per IP; stay under it. */
const RENDER_DELAY_MS = 1100;
const READ_DELAY_MS = 120;

const CATEGORIES = [
  "comparison", "table", "pricing", "timeline", "roadmap", "process", "funnel",
  "cycle", "flowchart", "architecture", "org-chart", "tree", "mind-map", "pyramid",
  "layers", "matrix", "swot", "venn", "hub-and-spoke", "stats", "chart", "map",
  "list", "cards", "journey", "anatomy", "framework",
];

/**
 * The curated default: a few dependable designs per category, so the gallery
 * covers every kind of diagram without shipping the whole library. The
 * service's own MCP `list_diagram_designs` returns the same kind of
 * "reliable starting layouts" list when called without a query.
 */
const CURATED_PER_CATEGORY = 3;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let tmpCounter = 0;
let lastRender = 0;

/**
 * One API call, with backoff.
 *
 * The service answers 429 past 60 renders a minute per IP, so a long run
 * must wait rather than drop a design: a 429 is retried after the window
 * the service suggests, and a 5xx is retried with a longer pause.
 */
async function api(path, { method = "GET", body, render = false, attempts = 5 } = {}) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (render) {
      const wait = RENDER_DELAY_MS - (Date.now() - lastRender);
      if (wait > 0) await sleep(wait);
      lastRender = Date.now();
    } else {
      await sleep(READ_DELAY_MS);
    }
    const headers = { Accept: "application/json", "User-Agent": USER_AGENT };
    if (body) headers["Content-Type"] = "application/json";
    let res;
    try {
      res = await fetch(`${API}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(90_000),
      });
    } catch (error) {
      lastError = error;
      await sleep(1500 * (attempt + 1));
      continue;
    }
    const text = await res.text();
    if (res.ok) {
      try {
        return JSON.parse(text);
      } catch {
        throw new Error(`non-JSON reply from ${method} ${path}`);
      }
    }
    if (res.status === 429 || res.status >= 500) {
      lastError = new Error(`HTTP ${res.status} ${method} ${path}`);
      const retryAfter = Number(res.headers.get("retry-after")) || 0;
      await sleep(retryAfter > 0 ? retryAfter * 1000 : 5000 * (attempt + 1));
      continue;
    }
    const err = new Error(`HTTP ${res.status} ${method} ${path}: ${text.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  throw lastError || new Error(`request failed: ${method} ${path}`);
}

/** Every published design: id, title, categories. */
async function fetchSummaries() {
  const data = await api("/rest/v1/designs/summaries");
  const items = data.items || data.designs || [];
  if (!Array.isArray(items) || !items.length) {
    throw new Error("summaries endpoint returned no items");
  }
  const categories = (data.categories || []).map((c) => ({ id: c.id, title: c.title }));
  return {
    designs: items.map((d) => ({
      id: d.id,
      title: d.title,
      categories: Array.isArray(d.categories) ? d.categories : [],
    })),
    categories,
  };
}

/** One design in full, including its content schema and example content. */
async function fetchDesign(id) {
  const data = await api(`/rest/v1/designs/${encodeURIComponent(id)}`);
  const design = data.item || data.design || data;
  return {
    id: design.id || id,
    title: design.title || id,
    description: design.description || "",
    usageNote: design.usageNote || "",
    categories: Array.isArray(design.categories) ? design.categories : [],
    options: design.options || {},
    contentSchema: design.contentSchema || null,
    example: design.example || null,
  };
}

/** Draw the design with its own example content and return the SVG. */
async function renderDesign(id, example) {
  if (!example) throw new Error("design has no example content to render");
  const data = await api(`/rest/v1/designs/${encodeURIComponent(id)}/render`, {
    method: "POST",
    body: { parameters: example, caption: false },
    render: true,
  });
  const svg = data.svg || data.output?.svg || "";
  if (!svg || !svg.includes("<svg")) {
    throw new Error("render returned no svg");
  }
  return { svg, width: data.width || null, height: data.height || null };
}

/**
 * Rasterise the SVG to a WebP thumbnail.
 *
 * The SVG embeds its font as a base64 woff2, so the rasteriser must be told
 * to honour @font-face: librsvg (via sharp) reads the embedded face and the
 * text renders. `density` sets the raster scale before the width resize.
 */
async function writeThumb(svgPath, thumbPath) {
  let sharp;
  try {
    ({ default: sharp } = await import("sharp"));
  } catch {
    return null;
  }
  const svg = await readFile(svgPath);
  const meta = await sharp(svg, { density: 192 }).metadata();
  const width = Math.min(meta.width || 1200, 1200);
  await sharp(svg, { density: 192 })
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 82, effort: 5 })
    .toFile(thumbPath);
  return width;
}

function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

/**
 * Pick the designs to bake. Every category contributes its first N ids in
 * publication order, so the gallery covers all 27 kinds.
 */
function curate(summaries, { all, limit, category }) {
  let picked;
  if (all) {
    picked = summaries;
  } else {
    const byCategory = new Map();
    for (const design of summaries) {
      for (const cat of design.categories) {
        if (!byCategory.has(cat)) byCategory.set(cat, []);
        byCategory.get(cat).push(design);
      }
    }
    picked = [];
    const seen = new Set();
    for (const cat of CATEGORIES) {
      for (const design of (byCategory.get(cat) || []).slice(0, CURATED_PER_CATEGORY)) {
        if (!seen.has(design.id)) {
          seen.add(design.id);
          picked.push(design);
        }
      }
    }
    // Designs that carry no category would otherwise be unreachable.
    for (const design of summaries) {
      if (!design.categories.length && !seen.has(design.id)) {
        seen.add(design.id);
        picked.push(design);
      }
    }
  }
  if (category) picked = picked.filter((d) => d.categories.includes(category));
  if (limit) picked = picked.slice(0, limit);
  return picked;
}

async function writeJsonAtomic(path, value) {
  await mkdir(dirname(path), { recursive: true });
  // A unique temp name, so two overlapping fetchers cannot collide on it and
  // rename each other's half-written file away.
  const tmp = `${path}.${process.pid}.${tmpCounter++}.tmp`;
  await writeFile(tmp, `${JSON.stringify(value, null, 1)}\n`);
  await rename(tmp, path);
}

async function main() {
  const force = has("--force");
  const all = has("--all");
  const limit = Number(argVal("--limit") || 0) || 0;
  const category = argVal("--category") || "";
  const wantThumbs = !has("--no-thumbs");

  console.log(`api            : ${API}`);
  console.log(`cache          : ${OUT_DIR}`);
  console.log(`mode           : ${all ? "all published designs" : `curated (${CURATED_PER_CATEGORY}/category)`}`);
  if (category) console.log(`category       : ${category}`);
  if (limit) console.log(`limit          : ${limit}`);
  console.log("");

  const { designs: summaries, categories } = await fetchSummaries();
  console.log(`published designs: ${summaries.length}`);

  const targets = curate(summaries, { all, limit, category });
  console.log(`selected        : ${targets.length}`);

  const svgDir = join(OUT_DIR, "svg");
  const thumbDir = join(OUT_DIR, "thumbs");
  const designDir = join(OUT_DIR, "designs");
  await mkdir(svgDir, { recursive: true });
  await mkdir(thumbDir, { recursive: true });
  await mkdir(designDir, { recursive: true });

  const records = [];
  const failures = [];
  for (const [index, target] of targets.entries()) {
    const svgPath = join(svgDir, `${target.id}.svg`);
    const thumbPath = join(thumbDir, `${target.id}.webp`);
    const metaPath = join(designDir, `${target.id}.json`);
    try {
      if (!force && existsSync(svgPath) && existsSync(metaPath)) {
        const record = JSON.parse(await readFile(metaPath, "utf8"));
        records.push(record);
        process.stdout.write(`\r[${index + 1}/${targets.length}] cached ${target.id}          `);
        continue;
      }
      const design = await fetchDesign(target.id);
      const rendered = await renderDesign(target.id, design.example);
      await writeFile(svgPath, rendered.svg);
      let thumbWidth = null;
      if (wantThumbs) {
        try {
          thumbWidth = await writeThumb(svgPath, thumbPath);
        } catch (error) {
          process.stdout.write(`\n  thumb failed for ${target.id}: ${error.message}\n`);
        }
      }
      const record = {
        id: design.id,
        title: design.title,
        description: design.description,
        usageNote: design.usageNote,
        categories: design.categories,
        width: rendered.width,
        height: rendered.height,
        bytes: Buffer.byteLength(rendered.svg),
        sha256: sha256(rendered.svg),
        thumbWidth,
        renderedAt: new Date().toISOString(),
      };
      await writeJsonAtomic(metaPath, record);
      records.push(record);
      process.stdout.write(`\r[${index + 1}/${targets.length}] rendered ${target.id} (${(record.bytes / 1024).toFixed(0)} KB)   `);
    } catch (error) {
      failures.push({ id: target.id, error: error.message });
      process.stdout.write(`\r[${index + 1}/${targets.length}] FAILED ${target.id}: ${error.message.slice(0, 60)}\n`);
    }
  }
  process.stdout.write("\n\n");

  // The index carries the metadata the gallery needs to browse and filter,
  // and lists every published design so the catalogue is complete even
  // though only a curated subset has a baked render.
  const bakedIds = new Set(records.map((r) => r.id));
  const bakedById = new Map(records.map((r) => [r.id, r]));
  const index = {
    updatedAt: new Date().toISOString(),
    source: `${API}/rest/v1/designs/summaries`,
    categories: (categories.length ? categories : CATEGORIES.map((id) => ({ id, title: id }))).map((c) => ({
      ...c,
      total: summaries.filter((d) => d.categories.includes(c.id)).length,
      baked: summaries.filter((d) => d.categories.includes(c.id) && bakedIds.has(d.id)).length,
    })),
    total: summaries.length,
    baked: records.length,
    designs: summaries.map((d) => {
      const baked = bakedById.get(d.id);
      return {
        id: d.id,
        title: d.title,
        categories: d.categories,
        ...(baked
          ? {
              description: baked.description,
              usageNote: baked.usageNote,
              width: baked.width,
              height: baked.height,
              bytes: baked.bytes,
              svg: `svg/${d.id}.svg`,
              thumb: `thumbs/${d.id}.webp`,
            }
          : {}),
      };
    }),
  };
  await writeJsonAtomic(join(OUT_DIR, "catalog.json"), index);

  const provenance = {
    updatedAt: new Date().toISOString(),
    source: `${API}/rest/v1/designs`,
    endpoints: [
      "GET /rest/v1/designs/summaries",
      "GET /rest/v1/designs/:id",
      "POST /rest/v1/designs/:id/render",
    ],
    publishedDesigns: summaries.length,
    bakedDesigns: records.length,
    failures,
    terms: "https://svgdiagram.ai/terms",
    docs: "https://docs.svgdiagram.ai/templates",
  };
  await writeJsonAtomic(join(OUT_DIR, "provenance.json"), provenance);

  const notice = `# SVG Diagrams layer

Rendered diagrams from the svgdiagram.ai public template library.

- Source: ${API}/rest/v1/designs (documented public API, no account, no key)
- Docs: https://docs.svgdiagram.ai/templates
- Terms: https://svgdiagram.ai/terms
- Published designs indexed: ${summaries.length}
- Rendered diagrams baked: ${records.length}

## Licence

Diagrams drawn from the templates are free for personal and commercial use,
with no attribution required (Terms §8). The default "Made with svgdiagram.ai"
caption is not drawn here. The template library itself is not redistributed as
a collection (Terms §9): this layer caches rendered output and an index, and
serves design schemas on demand rather than shipping the library's internals.
Third-party logos inside a rendered diagram remain the user's responsibility.

## Attribution

svgdiagram.ai — diagram templates by Tony Zedginidze (Boring Dystopia
Development, Esmoreitstraat 28-2, 1055 CE Amsterdam, Netherlands).
`;
  await writeFile(join(OUT_DIR, "NOTICE.md"), notice);

  console.log(`baked   : ${records.length} designs`);
  console.log(`failed  : ${failures.length}`);
  for (const f of failures.slice(0, 10)) console.log(`  - ${f.id}: ${f.error}`);

  // What is in the cache but not yet in the versioned layer.
  const layerDir = join(ROOT, "data", "svg-diagrams", "svg");
  const unimported = records.filter((r) => !existsSync(join(layerDir, `${r.id}.svg`))).length;
  if (unimported) {
    console.log(`\n${unimported} design(s) are in the cache and not in data/svg-diagrams yet.`);
    console.log("Run: node scripts/edit-svg-diagrams.mjs import   then   npm run bake");
  }
}

await main();
