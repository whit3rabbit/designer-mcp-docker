#!/usr/bin/env node
/**
 * design-cache — shared cache primitives for the design-system catalog.
 *
 * ONE cache directory holds every source. The layout is a superset of the
 * upstream `fidgetcoding-refero-mcp` cache format, so the upstream server
 * can still read the Refero half with zero changes:
 *
 *   <cache>/
 *     catalog.json            { updatedAt, designs[] }   <- merged, generic
 *     styles/<uuid>.json      { updatedAt, style }       <- upstream shape
 *     systems/<slug>.json     { updatedAt, system }      <- opendesign shape
 *     systems/packages/<slug>.json   original OpenDesign package files
 *     thumbs/<id>.jpg         local thumbnail bytes
 *     index.json              { updatedAt, counts, sources }
 *
 * Why `designs` and not `styles` in the merged catalog
 * ---------------------------------------------------
 * The upstream package looks for `catalog.json` with a `styles` array. To stay
 * wire-compatible with it we keep `catalog.json` in the upstream shape and
 * merge every source into it, tagging each entry with `source`. That way the
 * upstream MCP server serves Refero entries unchanged, and our own tools can
 * read the same file and see OpenDesign entries too.
 *
 * Entry shape (merged):
 *   {
 *     id, source, siteName, url, northStar, colorScheme, colors[], fonts[],
 *     industry, createdAt, screenshotUrl, thumbnailUrl, ...
 *   }
 *
 * `source` is "refero" or "opendesign". Everything downstream filters on it.
 */

import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, stat, writeFile, rename } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";

/** Cache root. `DESIGN_CACHE_DIR` is the generic name; `REFERO_CACHE_DIR` is
 *  still honoured so existing installs and the upstream package keep working. */
export const CACHE_DIR =
  process.env.DESIGN_CACHE_DIR ||
  process.env.REFERO_CACHE_DIR ||
  join(homedir(), ".design-cache");

// ------------------------------------------------------------ remote mode
//
// Opt-in: DESIGN_REMOTE_URL / --url points the readers at a hosted static
// copy of this cache. Everything else in this file is local disk. Rule 1
// asks a runtime network feature to degrade to cached data and say so, so a
// reader never throws because the host is unreachable: it gets REMOTE_DOWN,
// falls back to disk, and `remoteStatus()` lets the caller tell the user.

const REMOTE_TIMEOUT_MS = 15_000;
// After the host fails to answer it is skipped for this long, so a dead host
// costs one timeout, not one per file a tool happens to read.
const REMOTE_RETRY_MS = 30_000;
const REMOTE_CACHE_LIMIT = 400;

/**
 * A lightweight bounded LRU cache backed by Map.
 */
export function createBoundedCache(limit = 64) {
  const map = new Map();
  return {
    get(key) {
      if (!map.has(key)) return undefined;
      const val = map.get(key);
      map.delete(key);
      map.set(key, val);
      return val;
    },
    set(key, val) {
      if (map.has(key)) {
        map.delete(key);
      } else if (map.size >= limit) {
        map.delete(map.keys().next().value);
      }
      map.set(key, val);
      return val;
    },
    has(key) {
      return map.has(key);
    },
    delete(key) {
      return map.delete(key);
    },
    clear() {
      map.clear();
    },
    get size() {
      return map.size;
    },
  };
}

/** The host could not be reached or answered badly. Distinct from a 404, which is an answer (null). */
export const REMOTE_DOWN = Symbol("remote-down");

let REMOTE_URL = "";
let remoteConfigNote = "";
let remoteDownUntil = 0;
let remoteLastError = "";
let remoteFailures = 0;
const remoteCache = new Map();

applyRemoteUrl(process.env.DESIGN_REMOTE_URL);

function applyRemoteUrl(raw) {
  remoteCache.clear();
  remoteDownUntil = 0;
  remoteLastError = "";
  remoteConfigNote = "";
  REMOTE_URL = "";
  const text = String(raw || "").trim().replace(/\/+$/, "");
  if (!text) return;
  let valid = false;
  try {
    const { protocol } = new URL(text);
    valid = protocol === "http:" || protocol === "https:";
  } catch {
    valid = false;
  }
  if (!valid) {
    // A typo here must not turn into requests to an unintended scheme, and
    // must not stop the server either: use the local cache and say so.
    remoteConfigNote = "The configured remote URL is not an http(s) URL. It was ignored; replies come from the local cache.";
    return;
  }
  REMOTE_URL = text;
}

/** Base URL when reading from a hosted static site (e.g. GitLab Pages), or "". */
export function getRemoteUrl() {
  return REMOTE_URL;
}

/** Point cache reads at a hosted static site (or "" for local disk). */
export function setRemoteUrl(url) {
  applyRemoteUrl(url);
}

/**
 * What a caller needs to tell the user about remote mode.
 *
 * `failures` counts requests that fell back to disk since start; compare it
 * before and after a piece of work to know whether that work was affected.
 */
export function remoteStatus() {
  return {
    configured: Boolean(REMOTE_URL),
    down: Date.now() < remoteDownUntil,
    failures: remoteFailures,
    lastError: remoteLastError,
    configNote: remoteConfigNote,
  };
}

/**
 * A path under the remote host that is safe to request.
 *
 * Parts of these paths come from tool arguments. The URL parser resolves dot
 * segments (written plainly or as %2e), so without this check "../x" would
 * leave the api/ tree and "?" or "#" would rewrite the request.
 */
function isSafeRemotePath(rel) {
  if (typeof rel !== "string" || !/^[\w.%/-]+$/.test(rel) || rel.startsWith("/")) return false;
  return !rel.split("/").some((segment) => /^(?:\.|%2e){1,2}$/i.test(segment));
}

function describeRemoteError(err) {
  if (err?.name === "TimeoutError") return "timed out";
  // Node reports a refused or unresolvable host on `cause`, and wraps it in an
  // AggregateError when it tried more than one address.
  const code = err?.cause?.code || err?.cause?.errors?.[0]?.code || err?.code;
  if (typeof code === "string") return code;
  return err instanceof Error && /^HTTP \d+$/.test(err.message) ? err.message : "request failed";
}

/**
 * One GET against the remote host. Never throws.
 *
 * Returns the parsed body, null for a 404 or an unsafe path (which is never
 * sent), or REMOTE_DOWN when the host could not be reached or sent an
 * unusable reply.
 */
async function remoteGet(rel, kind) {
  if (!REMOTE_URL || !isSafeRemotePath(rel)) return null;
  const key = `${kind}:${rel}`;
  if (remoteCache.has(key)) return remoteCache.get(key);
  if (Date.now() < remoteDownUntil) {
    remoteFailures++;
    return REMOTE_DOWN;
  }
  let value;
  try {
    const res = await fetch(`${REMOTE_URL}/${rel}`, { signal: AbortSignal.timeout(REMOTE_TIMEOUT_MS) });
    if (res.status === 404) value = null;
    else if (!res.ok) throw new Error(`HTTP ${res.status}`);
    else value = kind === "json" ? await res.json() : await res.text();
  } catch (err) {
    remoteFailures++;
    remoteLastError = describeRemoteError(err);
    // Only a host that did not answer at all is skipped for a while. One bad
    // file (a 500, a truncated body) says nothing about the next request.
    if (!/^HTTP \d+$/.test(remoteLastError) && !(err instanceof SyntaxError)) {
      remoteDownUntil = Date.now() + REMOTE_RETRY_MS;
    }
    return REMOTE_DOWN;
  }
  if (remoteCache.size >= REMOTE_CACHE_LIMIT) remoteCache.delete(remoteCache.keys().next().value);
  remoteCache.set(key, value);
  return value;
}

/** Remote JSON at `rel`: the value, null (404), or REMOTE_DOWN. */
export function remoteJson(rel) {
  return remoteGet(rel, "json");
}

/** Remote text at `rel`: the text, null (404), or REMOTE_DOWN. */
export function remoteText(rel) {
  return remoteGet(rel, "text");
}

/**
 * Remote first when a host is configured; the local reader when none is, or
 * when the host cannot be reached. A 404 is the host's answer and is kept
 * (null), so one session never mixes a remote catalog with items from disk.
 * An unparseable JSON body counts as unreachable, which `remoteStatus`
 * reports. `kind` is "json" or "text".
 */
export async function remoteOr(kind, rel, local) {
  if (REMOTE_URL) {
    const remote = await remoteGet(rel, kind);
    if (remote !== REMOTE_DOWN) return remote;
  }
  return local();
}

function remoteJsonOr(rel, local) {
  return remoteOr("json", rel, local);
}

export const CATALOG_PATH = join(CACHE_DIR, "catalog.json");
export const INDEX_PATH = join(CACHE_DIR, "index.json");
export const THUMBS_DIR = join(CACHE_DIR, "thumbs");
export const STYLES_DIR = join(CACHE_DIR, "styles");
export const SYSTEMS_DIR = join(CACHE_DIR, "systems");
export const REUI_DIR = join(CACHE_DIR, "reui");
export const DASHBOARDS_DIR = join(CACHE_DIR, "dashboards");
export const HEROUI_DIR = join(CACHE_DIR, "heroui");
export const MANTINE_DIR = join(CACHE_DIR, "mantine");
export const DAISYUI_DIR = join(CACHE_DIR, "daisyui");
export const BASEUI_DIR = join(CACHE_DIR, "baseui");
export const UIKITS_DIR = join(CACHE_DIR, "uikits");
export const REFERO_STYLES_DIR = join(CACHE_DIR, "refero-styles");
export const UI_CATALOGUE_DIR = join(CACHE_DIR, "ui-catalogue");

/**
 * The Claude Design layer, one directory per system.
 *
 * The Agent Kit ships Claude's own file format for every design system —
 * tokens.json, design-system.json, README.md and a cover preview. These are
 * what Claude builds a Design System artifact from, so they are kept apart
 * from the OpenDesign package files they accompany.
 */
export const CLAUDE_DIR = join(CACHE_DIR, "claude");

/**
 * The gallery artifacts the Agent Kit publishes for every system:
 * the rendered preview, the Claude Design view, its cover, and a thumbnail.
 *
 * These are built by the kit's own gallery pipeline and fetched once, so the
 * server serves them from disk and never reaches the network.
 */
export const GALLERY_DIR = join(CACHE_DIR, "gallery");

export const SOURCE = {
  REFERO: "refero",
  OPENDESIGN: "opendesign",
};

const localJsonCache = createBoundedCache(128);

// Cached JSON is shared by every caller (gallery, static build, MCP), so a
// caller that mutates a result corrupts the next one. The test suite sets
// DESIGN_FREEZE_CACHE=1 so such a mutation throws instead of passing silently.
// Off by default: freezing walks the whole object once per parse. Read per
// call so a process that sets the flag after import still gets it.

function deepFreeze(value) {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const key of Object.keys(value)) deepFreeze(value[key]);
  return value;
}

function sealCached(value) {
  return process.env.DESIGN_FREEZE_CACHE === "1" ? deepFreeze(value) : value;
}

// Parsed objects keyed by the raw text they came from. The kit readers keep
// raw text in their own LRU, which hands back the same string for the same
// file, so a hit here follows exactly that cache's key and invalidation.
const parsedTextCache = createBoundedCache(64);

/** JSON.parse with a shared cache keyed by the text. Throws on bad JSON, like JSON.parse. */
export function parseJsonCached(raw) {
  const hit = parsedTextCache.get(raw);
  if (hit !== undefined) return hit;
  return parsedTextCache.set(raw, sealCached(JSON.parse(raw)));
}

/** Cached `readJson` with a fallback for a missing or unparseable file. */
async function readJsonOr(path, fallback) {
  return (await readJson(path)) ?? fallback;
}

/** Atomic write — a crash mid-write must not leave a truncated JSON file. */
export async function writeJsonAtomic(path, value) {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.tmp.${process.pid}.${Date.now()}`;
  await writeFile(tmp, JSON.stringify(value), "utf8");
  await rename(tmp, path);
  localJsonCache.delete(path);
}

export async function readJson(path) {
  let info;
  try {
    info = await stat(path);
  } catch {
    localJsonCache.delete(path);
    return null;
  }
  const hit = localJsonCache.get(path);
  if (hit && hit.mtimeMs === info.mtimeMs && hit.size === info.size) {
    return hit.data;
  }
  try {
    const data = sealCached(JSON.parse(await readFile(path, "utf8")));
    localJsonCache.set(path, { mtimeMs: info.mtimeMs, size: info.size, data });
    return data;
  } catch {
    return null;
  }
}

/**
 * Read the merged catalog. Returns `{ updatedAt, designs[] }` with a
 * `styles` alias so upstream-compatible code can read either key.
 *
 * Entries with no `source` tag predate the multi-source catalog and are
 * Refero styles, so they are tagged here — otherwise every consumer would
 * have to guess.
 */
export async function readCatalog() {
  const raw = await remoteJsonOr("api/catalog.json", () => readJson(CATALOG_PATH));
  if (!raw) return { updatedAt: 0, designs: [] };
  const list = raw.designs || raw.styles || [];
  const designs = list.map((d) =>
    d.source ? d : { ...d, source: SOURCE.REFERO },
  );
  return { updatedAt: raw.updatedAt || 0, designs };
}

/**
 * Write the merged catalog in the upstream-compatible shape:
 *   { updatedAt, styles: [...] }
 * plus a `designs` alias and per-entry `source` tags.
 */
export async function writeCatalog(designs) {
  const payload = {
    updatedAt: Date.now(),
    styles: designs,
    designs,
  };
  await writeJsonAtomic(CATALOG_PATH, payload);
  return payload;
}

/** Full detail for one design, across sources. */
export async function readDesign(id, source) {
  if (REMOTE_URL) {
    const remote = await remoteJson(`api/designs/${encodeURIComponent(id)}.json`);
    if (remote !== REMOTE_DOWN) return remote;
  }
  if (source === SOURCE.OPENDESIGN) {
    const raw = await readJson(join(SYSTEMS_DIR, `${id}.json`));
    return raw?.system ?? null;
  }
  const raw = await readJson(join(STYLES_DIR, `${id}.json`));
  return raw?.style ?? null;
}

/**
 * Merge a catalog entry with its detail payload into one record.
 *
 * The two sources store different things:
 *   - Refero: the detail file holds the full style record (with fullResult).
 *   - OpenDesign: the detail file holds the package payload (design prose,
 *     tokens, manifest) while the catalog entry holds the normalised
 *     `fullResult` shape the renderer expects.
 *
 * Both end up with the same keys so callers never branch on source.
 */
export function mergeDesign(entry, payload) {
  if (!payload) return null;
  if ((entry?.source || SOURCE.REFERO) !== SOURCE.OPENDESIGN) return payload;
  return {
    ...entry,
    ...payload,
    // The renderer reads `fullResult`; OpenDesign keeps it in the catalog.
    fullResult: entry.fullResult ?? payload.fullResult,
    // The upstream renderer reads `fullResult.designSystem`; for OpenDesign
    // the prose is the original document, which is richer than anything we
    // could synthesise — so it is carried under `designMd`.
    designMd: payload.designMd ?? payload.design ?? "",
    usage: payload.usage ?? "",
    manifest: payload.manifest ?? null,
    tokensCss: payload.tokensCss ?? "",
    tokens: payload.tokens ?? null,
  };
}

export async function writeDesign(id, source, payload) {
  const path =
    source === SOURCE.OPENDESIGN
      ? join(SYSTEMS_DIR, `${id}.json`)
      : join(STYLES_DIR, `${id}.json`);
  const key = source === SOURCE.OPENDESIGN ? "system" : "style";
  await writeJsonAtomic(path, { updatedAt: Date.now(), [key]: payload });
}

export async function readOpenDesignPackage(id) {
  if (REMOTE_URL) {
    const remote = await remoteJson(`api/packages/${encodeURIComponent(id)}.json`);
    if (remote !== REMOTE_DOWN) return remote;
  }
  return readJson(join(SYSTEMS_DIR, "packages", `${id}.json`));
}

/** Write the OpenDesign package file inventory for one system. */
export async function writeOpenDesignPackageFiles(id, files) {
  await writeJsonAtomic(join(SYSTEMS_DIR, "packages", `${id}.json`), { files });
}

export async function writeOpenDesignPackage(id, files) {
  await writeJsonAtomic(join(SYSTEMS_DIR, "packages", `${id}.json`), { files });
}

/**
 * The Claude Design package for one system, or null.
 *
 * Files are stored as `{ path, content }` pairs under
 * `<cache>/claude/<slug>.json`.
 */
export async function readClaudePackage(id) {
  if (!/^[a-z0-9-]+$/i.test(id)) return null;
  if (REMOTE_URL) {
    const remote = await remoteJson(`api/claude/${encodeURIComponent(id)}.json`);
    if (remote !== REMOTE_DOWN) return remote;
  }
  return readJson(join(CLAUDE_DIR, `${id}.json`));
}

/** Write the Claude Design package for one system. */
export async function writeClaudePackage(id, files) {
  await writeJsonAtomic(join(CLAUDE_DIR, `${id}.json`), { updatedAt: Date.now(), files });
}

/**
 * The Agent Kit's curated descriptors.
 *
 * Tokens give theme, accent, type and shape; these give what tokens cannot:
 * the mood, the industry and the surface each system is for. The gallery
 * filters on them, which is how a reader thinks about a design system.
 *
 * Stored as `{ <slug>: { kind, moods[], industries[], surfaces[] } }`.
 */
export const DESCRIPTORS_PATH = join(CACHE_DIR, "descriptors.json");

/** The descriptors for every catalogued design system, or an empty map. */
export async function readDescriptors() {
  const raw = await remoteJsonOr("api/descriptors.json", () => readJson(DESCRIPTORS_PATH));
  return raw?.systems ?? {};
}

/** Write the descriptors for every design system. */
export async function writeDescriptors(systems) {
  await writeJsonAtomic(DESCRIPTORS_PATH, { updatedAt: Date.now(), systems });
}

/**
 * A cached gallery artifact for one system, as raw bytes.
 *
 * `rel` is a path inside the system's gallery directory, e.g.
 * "preview.html" or "claude/view.html". Returns null when the artifact was
 * never fetched, so the caller can fall back to its own rendering.
 */
export async function readGalleryArtifact(id, rel) {
  if (!/^[a-z0-9-]+$/i.test(id)) return null;
  if (!/^[a-z0-9._/-]+$/i.test(rel) || rel.includes("..")) return null;
  const path = join(GALLERY_DIR, id, rel);
  if (!existsSync(path)) return null;
  return readFile(path);
}

/** The cached thumbnail for one system, or null. */
export async function readGalleryThumb(id) {
  if (!/^[a-z0-9-]+$/i.test(id)) return null;
  const path = join(GALLERY_DIR, "thumbs", `${id}.webp`);
  if (!existsSync(path)) return null;
  return readFile(path);
}

/** Local thumbnail path for a design id, if one has been cached. */
export function thumbPath(id) {
  for (const ext of [".jpg", ".jpeg", ".png", ".webp"]) {
    const p = join(THUMBS_DIR, `${id}${ext}`);
    if (existsSync(p)) return p;
  }
  return null;
}

/** Ids of every design that already has a local thumbnail. */
export async function cachedThumbIds() {
  if (!existsSync(THUMBS_DIR)) return new Set();
  const files = await readdir(THUMBS_DIR);
  return new Set(
    files
      .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
      .map((f) => f.replace(/\.(jpe?g|png|webp)$/i, "")),
  );
}

/**
 * The GradientDeck component index.
 *
 * Written by scripts/fetch-gradientdeck.mjs. Returns an empty index when
 * the cache has no components, so the server still starts and the page
 * explains what to run.
 */
export async function readComponentsIndex() {
  if (REMOTE_URL) {
    const remote = await remoteJson("api/components.json");
    if (remote !== REMOTE_DOWN) return remote ?? { updatedAt: null, total: 0, variants: 0, components: [] };
  }
  return readJsonOr(join(CACHE_DIR, "components.json"), { updatedAt: null, total: 0, variants: 0, components: [] });
}

/** One component's full record, including every variant's source code. */
export async function readComponent(slug) {
  if (!/^[a-z0-9-]+$/i.test(slug)) return null;
  if (REMOTE_URL) {
    const remote = await remoteJson(`api/component/${encodeURIComponent(slug)}.json`);
    if (remote !== REMOTE_DOWN) return remote;
  }
  return readJson(join(CACHE_DIR, "components", `${slug}.json`));
}

/** The preset catalog index (which catalogs exist). */
export async function readPresetsIndex() {
  if (REMOTE_URL) {
    const remote = await remoteJson("api/presets.json");
    if (remote !== REMOTE_DOWN) return remote ?? { updatedAt: null, total: 0, catalogs: [] };
  }
  return readJsonOr(join(CACHE_DIR, "presets.json"), { updatedAt: null, total: 0, catalogs: [] });
}

/** One preset catalog, with every preset record. */
export async function readPresetCatalog(kind) {
  if (!/^[a-z0-9-]+$/i.test(kind)) return null;
  if (REMOTE_URL) {
    const remote = await remoteJson(`api/presets/${encodeURIComponent(kind)}.json`);
    if (remote !== REMOTE_DOWN) return remote;
  }
  return readJson(join(CACHE_DIR, "presets", `${kind}.json`));
}

/**
 * The vendored library catalog index (which libraries exist).
 *
 * Hand-authored in `data/libraries/` and copied into the cache by `npm run
 * bake`. Returns an empty index when the cache has none, so the server
 * still starts.
 */
export async function readLibrariesIndex() {
  const empty = { updatedAt: null, total: 0, libraries: [] };
  if (REMOTE_URL) {
    const remote = await remoteJson("api/libraries.json");
    if (remote !== REMOTE_DOWN) return remote ?? empty;
  }
  return readJsonOr(join(CACHE_DIR, "libraries.json"), empty);
}

/** One library entry, including the setup files it carries. */
export async function readLibraryEntry(id) {
  if (!/^[a-z0-9-]+$/i.test(id)) return null;
  if (REMOTE_URL) {
    const remote = await remoteJson(`api/library/${encodeURIComponent(id)}.json`);
    if (remote !== REMOTE_DOWN) return remote;
  }
  return readJson(join(CACHE_DIR, "libraries", `${id}.json`));
}

/**
 * The vendored design-system template index.
 *
 * Written by scripts/stage-design-systems.mjs (live cache) and by
 * `npm run bake` (baked cache). Returns an empty index when the cache has
 * no templates, so the server still starts.
 */
export async function readDesignSystemsIndex() {
  const empty = { updatedAt: null, total: 0, systems: [] };
  if (REMOTE_URL) {
    const remote = await remoteJson("api/templates.json");
    if (remote !== REMOTE_DOWN) return remote ?? empty;
  }
  return readJsonOr(join(CACHE_DIR, "design-systems.json"), empty);
}

/**
 * One design-system template's full record: theme knobs, the token list,
 * the filled manifest, and the file listing. The system's actual files sit
 * under <cache>/design-systems/<slug>/.
 */
export async function readDesignSystem(slug) {
  if (!/^[a-z0-9-]+$/i.test(slug)) return null;
  if (REMOTE_URL) {
    const remote = await remoteJson(`api/template/${encodeURIComponent(slug)}.json`);
    if (remote !== REMOTE_DOWN) return remote;
  }
  return readJson(join(CACHE_DIR, "design-systems", `${slug}.json`));
}

/**
 * Safe text file read inside a design-system template's directory, with
 * DESIGN_REMOTE_URL fallback to `api/template/<slug>/<path>`.
 */
export async function readDesignSystemFile(slug, relPath) {
  if (!/^[a-z0-9-]+$/i.test(slug)) return null;
  const clean = String(relPath || "").replace(/^\/+/, "");
  if (!clean || clean.includes("..") || clean.includes("\\")) return null;
  if (REMOTE_URL) {
    const remote = await remoteText(`api/template/${encodeURIComponent(slug)}/${clean}`);
    if (remote !== REMOTE_DOWN) return remote;
  }
  const base = resolve(join(CACHE_DIR, "design-systems", slug));
  const full = resolve(join(base, clean));
  if (!full.startsWith(base + sep) || !existsSync(full)) return null;
  return readFile(full, "utf8");
}

/** Aggregate counts for the health endpoint and the index file. */
export async function writeIndex() {
  const { designs } = await readCatalog();
  const counts = {};
  for (const d of designs) {
    const s = d.source || SOURCE.REFERO;
    counts[s] = (counts[s] || 0) + 1;
  }
  const index = {
    updatedAt: Date.now(),
    total: designs.length,
    counts,
    sources: Object.keys(counts),
  };
  await writeJsonAtomic(INDEX_PATH, index);
  return index;
}

export async function readIndex() {
  return (await readJson(INDEX_PATH)) ?? { updatedAt: 0, total: 0, counts: {} };
}

/** ReUI component library index: { updatedAt, total, categories[] }. */
export async function readReuiIndex() {
  const empty = { updatedAt: null, total: 0, categories: [] };
  if (REMOTE_URL) {
    const remote = await remoteJson("api/reui.json");
    if (remote !== REMOTE_DOWN) return remote ?? empty;
  }
  return (await readJson(join(REUI_DIR, "index.json"))) ?? empty;
}

/** One ReUI category with all its component items (Radix UI & Base UI TSX). */
export async function readReuiCategory(slug) {
  if (!/^[a-z0-9-]+$/i.test(slug)) return null;
  if (REMOTE_URL) {
    const remote = await remoteJson(`api/reui/${encodeURIComponent(slug)}.json`);
    if (remote !== REMOTE_DOWN) return remote;
  }
  return readJson(join(REUI_DIR, "categories", `${slug}.json`));
}

/** Raw bytes for a ReUI category screenshot PNG. */
export async function readReuiScreenshot(filename) {
  if (!/^[a-z0-9-]+-(?:light|dark)\.png$/i.test(filename)) return null;
  const path = join(REUI_DIR, "screenshots", filename);
  if (!existsSync(path)) return null;
  return readFile(path);
}

/** Dashboard starter templates index: { updatedAt, total, dashboards[] }. */
export async function readDashboardsIndex() {
  const empty = { updatedAt: null, total: 0, dashboards: [] };
  if (REMOTE_URL) {
    const remote = await remoteJson("api/dashboards.json");
    if (remote !== REMOTE_DOWN) return remote ?? empty;
  }
  return (await readJson(join(DASHBOARDS_DIR, "index.json"))) ?? empty;
}

/** Full dashboard template record, including files[], dependencies[], pages[]. */
export async function readDashboard(slug) {
  if (!/^[a-z0-9-]+$/i.test(slug)) return null;
  if (REMOTE_URL) {
    const remote = await remoteJson(`api/dashboard/${encodeURIComponent(slug)}.json`);
    if (remote !== REMOTE_DOWN) return remote;
  }
  return readJson(join(DASHBOARDS_DIR, slug, "dashboard.json"));
}

/** Safe file read inside a dashboard template's source/ directory. */
export async function readDashboardFile(slug, relPath) {
  if (!/^[a-z0-9-]+$/i.test(slug)) return null;
  const clean = String(relPath || "").replace(/^\/+/, "");
  if (!clean || clean.includes("..") || clean.includes("\\")) return null;
  const base = join(DASHBOARDS_DIR, slug, "source");
  const full = join(base, clean);
  if (!full.startsWith(base + "/") || !existsSync(full)) return null;
  return readFile(full);
}

/** Cover PNG bytes for a dashboard template. */
export async function readDashboardCover(slug) {
  if (!/^[a-z0-9-]+$/i.test(slug)) return null;
  const path = join(DASHBOARDS_DIR, slug, "cover.png");
  if (!existsSync(path)) return null;
  return readFile(path);
}

/** Downloadable ZIP archive bytes ("template" or "fonts") for a dashboard template. */
export async function readDashboardArchive(slug, kind = "template") {
  if (!/^[a-z0-9-]+$/i.test(slug)) return null;
  const file = kind === "fonts" ? "fonts.zip" : "template.zip";
  const path = join(DASHBOARDS_DIR, slug, file);
  if (!existsSync(path)) return null;
  return readFile(path);
}
