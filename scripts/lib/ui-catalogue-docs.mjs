/**
 * ui-catalogue-docs.mjs — offline readers for the baked UI Catalogue Mobile & Apps layer.
 *
 * Reads `<cache>/ui-catalogue/` on disk (192 real mobile & web apps with 66,846
 * searchable screen captions and local WebP screen previews) or the matching JSON
 * endpoints on a `DESIGN_REMOTE_URL` static host via `remoteOr` (honoring the
 * 404-is-the-answer rule).
 */

import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import {
  UI_CATALOGUE_DIR,
  createBoundedCache,
  getRemoteUrl,
  parseJsonCached,
  remoteJson,
  remoteOr,
  REMOTE_DOWN,
} from "./cache.mjs";

const EMPTY_APPS = {
  updatedAt: null,
  total: 0,
  totalScreens: 0,
  apps: [],
};

const EMPTY_FACETS = {
  updatedAt: null,
  platforms: {},
  topTopics: [],
  totals: {
    apps: 0,
    screens: 0,
    bakedScreens: 0,
  },
};

const SAFE_SLUG = /^[a-z0-9][a-z0-9._-]*$/i;
const contentCache = createBoundedCache(64);

async function readTextUnder(base, rel) {
  const clean = String(rel || "").replace(/^\/+/, "");
  if (!clean || clean.includes("..") || clean.includes("\\") || !/^[\w./-]+$/.test(clean)) return null;
  const root = resolve(base);
  const full = resolve(root, clean);
  if (!full.startsWith(root + sep) || !existsSync(full)) return null;
  if (contentCache.has(full)) return contentCache.get(full);
  const text = await readFile(full, "utf8");
  contentCache.set(full, text);
  return text;
}

async function readJsonLocal(rel, fallback = null) {
  const raw = await readTextUnder(UI_CATALOGUE_DIR, rel);
  if (!raw) return fallback;
  try {
    return parseJsonCached(raw);
  } catch {
    return fallback;
  }
}

function remoteFirst(kind, rel, local) {
  return remoteOr(kind, `api/catalogue/${rel}`, local);
}

/** Read the compact 192-app directory (`apps[]`). */
export async function readUiCatalogueApps() {
  if (getRemoteUrl()) {
    const remote = await remoteJson("api/catalogue/apps.json");
    if (remote === null) return EMPTY_APPS;
    if (remote !== REMOTE_DOWN && Array.isArray(remote?.apps)) return remote;
  }
  const local = await readJsonLocal("apps.json", EMPTY_APPS);
  return Array.isArray(local?.apps) ? local : EMPTY_APPS;
}

/** Read one app's full record including all screen captions (`apps/<slug>.json`). */
export async function readUiCatalogueApp(slug) {
  const clean = String(slug || "").trim().toLowerCase();
  if (!SAFE_SLUG.test(clean)) return null;
  return remoteFirst("json", `apps/${clean}.json`, () => readJsonLocal(`apps/${clean}.json`, null));
}

/** Read facets (platform counts, top topics, totals). */
export async function readUiCatalogueFacets() {
  return remoteFirst("json", "facets.json", () => readJsonLocal("facets.json", EMPTY_FACETS));
}

/** Read provenance metadata, or null when missing. */
export async function readUiCatalogueProvenance() {
  return remoteFirst("json", "provenance.json", () => readJsonLocal("provenance.json", null));
}

/** Read the compact 66,846-row screens index (`[appSlug, appName, platform, position, caption, file]`). */
export async function readUiCatalogueScreensIndex() {
  const res = await remoteFirst("json", "screens-index.json", () => readJsonLocal("screens-index.json", []));
  return Array.isArray(res) ? res : [];
}

/** Read a baked app screen WebP asset (`media/apps/<slug>/<file>`). */
export async function readUiCatalogueAppMedia(slug, file) {
  const cleanSlug = String(slug || "").trim().toLowerCase();
  const cleanFile = String(file || "").trim();
  if (!SAFE_SLUG.test(cleanSlug) || !/^[a-zA-Z0-9._-]+\.webp$/.test(cleanFile)) return null;
  const root = resolve(join(UI_CATALOGUE_DIR, "media", "apps", cleanSlug));
  const full = resolve(join(root, cleanFile));
  if (!full.startsWith(root + sep) || !existsSync(full)) return null;
  return readFile(full);
}

/** Check whether an app screen WebP file exists on local disk (for MCP path hints). */
export function resolveUiCatalogueMediaDiskPath(kind, ...parts) {
  if (kind !== "app") return null;
  const slug = String(parts[0] || "").trim().toLowerCase();
  const file = String(parts[1] || "").trim();
  if (!SAFE_SLUG.test(slug) || !/^[a-zA-Z0-9._-]+\.webp$/.test(file)) return null;
  const root = resolve(join(UI_CATALOGUE_DIR, "media", "apps", slug));
  const full = resolve(join(root, file));
  return full.startsWith(root + sep) && existsSync(full) ? full : null;
}

/** Search/filter apps in the UI Catalogue. */
export async function searchUiCatalogueApps({
  query = "",
  platform = "",
  topic = "",
  offset = 0,
  limit = 30,
} = {}) {
  const catalog = await readUiCatalogueApps();
  const q = String(query || "").trim().toLowerCase();
  const terms = q ? q.split(/\s+/) : [];
  const plat = String(platform || "").trim().toLowerCase();
  const top = String(topic || "").trim().toLowerCase();

  const filtered = catalog.apps.filter((row) => {
    if (plat && String(row.platform || "").toLowerCase() !== plat) return false;
    if (top && !(row.topics || []).some((x) => x.toLowerCase().includes(top))) return false;
    if (terms.length) {
      const hay = `${row.name} ${row.slug} ${row.platform} ${(row.topics || []).join(" ")}`.toLowerCase();
      if (!terms.every((term) => hay.includes(term))) return false;
    }
    return true;
  });

  const off = Math.max(0, Number(offset) || 0);
  const lim = Math.min(Math.max(1, Number(limit) || 30), 200);
  return {
    total: filtered.length,
    offset: off,
    limit: lim,
    results: filtered.slice(off, off + lim),
  };
}

/** Search across all 66,846 screen captions offline. */
export async function searchUiCatalogueScreens({
  query = "",
  app = "",
  platform = "",
  hasImage = false,
  offset = 0,
  limit = 30,
} = {}) {
  const rows = await readUiCatalogueScreensIndex();
  const q = String(query || "").trim().toLowerCase();
  const terms = q ? q.split(/\s+/) : [];
  const appNeedle = String(app || "").trim().toLowerCase();
  const plat = String(platform || "").trim().toLowerCase();

  const matches = [];
  for (const row of rows) {
    const [slug, name, rowPlat, position, caption, file] = row;
    if (hasImage && !file) continue;
    if (plat && String(rowPlat || "").toLowerCase() !== plat) continue;
    if (appNeedle && slug.toLowerCase() !== appNeedle && !name.toLowerCase().includes(appNeedle)) continue;
    if (terms.length) {
      const hay = `${name} ${slug} ${caption}`.toLowerCase();
      if (!terms.every((term) => hay.includes(term))) continue;
    }
    matches.push({
      app: name,
      slug,
      platform: rowPlat,
      position,
      caption,
      file,
      hasImage: Boolean(file),
    });
  }

  const off = Math.max(0, Number(offset) || 0);
  const lim = Math.min(Math.max(1, Number(limit) || 30), 100);
  return {
    total: matches.length,
    offset: off,
    limit: lim,
    results: matches.slice(off, off + lim),
  };
}
