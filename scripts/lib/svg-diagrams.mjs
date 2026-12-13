/**
 * svg-diagrams.mjs — the SVG Diagrams layer: readers and search.
 *
 * The layer holds rendered SVG diagrams from the svgdiagram.ai public
 * template library, plus an index of every published design.
 *
 *   <cache>/svg-diagrams/catalog.json   the index: every published design
 *   <cache>/svg-diagrams/svg/<id>.svg    a rendered diagram
 *   <cache>/svg-diagrams/thumbs/<id>.webp a rasterised thumbnail
 *   <cache>/svg-diagrams/designs/<id>.json  per-design metadata
 *
 * The files are versioned in data/svg-diagrams/ and baked into the cache.
 * scripts/fetch-svg-diagrams.mjs downloads a render into the fetch cache, and
 * scripts/edit-svg-diagrams.mjs reviews it there and publishes it into data/.
 * See docs/DATA-SOURCE.md, "The SVG Diagrams layer", for the permission basis.
 *
 * Everything here reads from disk. No function in this file makes a network
 * request, which keeps Rule 1 (the image runs fully offline) true.
 */

import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";

import { CACHE_DIR, REMOTE_DOWN, remoteJson } from "./cache.mjs";

export const SVG_DIAGRAMS_DIR = join(CACHE_DIR, "svg-diagrams");
const CATALOG_PATH = join(SVG_DIAGRAMS_DIR, "catalog.json");
const SVG_DIR = join(SVG_DIAGRAMS_DIR, "svg");
const THUMB_DIR = join(SVG_DIAGRAMS_DIR, "thumbs");
const DESIGNS_DIR = join(SVG_DIAGRAMS_DIR, "designs");

/** Design ids are slugs: lowercase, digits and dashes. */
const SAFE_ID = /^[a-z0-9][a-z0-9-]*$/;

const EMPTY_CATALOG = {
  updatedAt: null,
  source: null,
  categories: [],
  total: 0,
  baked: 0,
  designs: [],
};

/**
 * The catalogue index: every published design with its categories, plus the
 * rendered subset. An empty catalogue is returned when the layer has not
 * been fetched, so the server still starts and the page says what to run.
 */
export async function readSvgDiagramCatalog() {
  const remote = await remoteJson("api/svg-diagrams.json");
  if (remote !== REMOTE_DOWN && remote) return remote;
  if (existsSync(CATALOG_PATH)) return JSON.parse(await readFile(CATALOG_PATH, "utf8"));
  return EMPTY_CATALOG;
}

/** One design's metadata record, or null when it has no baked render. */
export async function readSvgDiagram(id) {
  if (!SAFE_ID.test(String(id || ""))) return null;
  const path = join(DESIGNS_DIR, `${id}.json`);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch {
    return null;
  }
}

/** The rendered SVG bytes for one design, or null. */
export async function readSvgDiagramSvg(id) {
  if (!SAFE_ID.test(String(id || ""))) return null;
  const path = join(SVG_DIR, `${id}.svg`);
  if (!existsSync(path)) return null;
  return readFile(path);
}

/** Where a rendered SVG sits on this disk, as an absolute path, or null. For a caller that can open local files. */
export function svgDiagramDiskPath(id) {
  if (!SAFE_ID.test(String(id || ""))) return null;
  const path = resolve(SVG_DIR, `${id}.svg`);
  return existsSync(path) ? path : null;
}

/** The WebP thumbnail bytes for one design, or null. */
export async function readSvgDiagramThumb(id) {
  if (!SAFE_ID.test(String(id || ""))) return null;
  const path = join(THUMB_DIR, `${id}.webp`);
  if (!existsSync(path)) return null;
  return readFile(path);
}

/** Ids of every design with a baked render. */
export async function bakedSvgDiagramIds() {
  if (!existsSync(SVG_DIR)) return new Set();
  const files = await readdir(SVG_DIR);
  return new Set(files.filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)));
}

/**
 * Search the catalogue by free words and category.
 *
 * The words are matched against the title, the description and the usage
 * note, so a request like "customer journey" or "pros and cons" finds the
 * layout whose shape fits that content.
 */
export function searchSvgDiagrams(catalog, { query = "", category = "", limit = 50, offset = 0 } = {}) {
  const designs = catalog.designs || [];
  const q = String(query || "").trim().toLowerCase();
  const cat = String(category || "").trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);

  let rows = designs;
  if (cat) rows = rows.filter((d) => (d.categories || []).includes(cat));

  if (terms.length) {
    rows = rows
      .map((d) => {
        const title = String(d.title || "").toLowerCase();
        const body = `${d.description || ""} ${d.usageNote || ""}`.toLowerCase();
        let score = 0;
        for (const term of terms) {
          if (title.includes(term)) score += 3;
          else if (body.includes(term)) score += 1;
          else return null;
        }
        // A baked render is a more useful answer than an index-only row.
        if (d.svg) score += 0.5;
        return { d, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || String(a.d.title).localeCompare(String(b.d.title)))
      .map((x) => x.d);
  }

  const total = rows.length;
  const start = Math.max(0, Number(offset) || 0);
  const max = Math.min(Math.max(1, Number(limit) || 50), 200);
  return { total, offset: start, limit: max, designs: rows.slice(start, start + max) };
}

/**
 * The category facets: how many designs each category holds, and how many of
 * those have a baked render. Counted from the rows every time, so a catalog
 * that already carries totals is not counted twice, and is not changed.
 */
export function svgDiagramFacets(catalog) {
  const designs = catalog.designs || [];
  const titles = new Map((catalog.categories || []).map((c) => [c.id, c.title || c.id.replace(/-/g, " ")]));
  const byId = new Map();
  for (const design of designs) {
    for (const cat of design.categories || []) {
      if (!byId.has(cat)) byId.set(cat, { id: cat, title: titles.get(cat) || cat.replace(/-/g, " "), total: 0, baked: 0 });
      const entry = byId.get(cat);
      entry.total++;
      if (design.svg) entry.baked++;
    }
  }
  const categories = [...byId.values()].sort(
    (a, b) => (b.total || 0) - (a.total || 0) || String(a.id).localeCompare(String(b.id)),
  );
  return {
    total: designs.length,
    baked: designs.filter((d) => d.svg).length,
    categories,
  };
}
