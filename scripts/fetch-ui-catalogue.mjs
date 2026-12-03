#!/usr/bin/env node
/**
 * fetch-ui-catalogue.mjs — bake Danil0v3s/ui-catalogue Mobile & App Screens into
 * the local cache (build-time network; the runtime surfaces never run this script).
 *
 * Source: https://github.com/Danil0v3s/ui-catalogue (GPL-3.0 repo aggregating
 * 192 real mobile & web apps with 66,846 searchable screen captions).
 *
 * Default baked scope (keeps Docker lean and static Pages < 1 GB):
 *   - All metadata: 192 apps and all 66,846 screen captions
 *   - Compressed WebP previews (400px, q62, effort=6) for the top 20 screens/app
 *
 * Optional flags for full local/volume offline caches:
 *   --max-screens N     screens per app to bake (default 20, 0 = captions only)
 *   --with-all-screens  bake all 66,846 app screen WebPs
 *   --source <dir>      use an existing local clone instead of cloning
 *   --if-missing        skip if cache already has matching provenance
 *   --force             re-encode and overwrite existing cached files
 *   --no-compress       copy WebPs without sharp recompression
 *   --conc N            parallel image worker count (default 8)
 */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { UI_CATALOGUE_DIR, writeJsonAtomic } from "./lib/cache.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const PIN_PATH = join(ROOT, "data", "ui-catalogue", "pin.json");

const argv = process.argv.slice(2);
const argVal = (name) => {
  const i = argv.lastIndexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : null;
};
const has = (name) => argv.includes(name);

const PIN = JSON.parse(await readFile(PIN_PATH, "utf8"));
const REPO = process.env.UI_CATALOGUE_REPO || PIN.source.repo;
const BRANCH = PIN.source.branch || "main";

const LOCAL_SOURCE = argVal("--source");
const IF_MISSING = has("--if-missing");
const FORCE = has("--force");
const WITH_ALL_SCREENS = has("--with-all-screens");
const NO_COMPRESS = has("--no-compress");
const CONC = Math.max(1, Number(argVal("--conc") ?? 8) || 8);
const MAX_SCREENS = WITH_ALL_SCREENS
  ? Number.MAX_SAFE_INTEGER
  : Math.max(0, Number(argVal("--max-screens") ?? PIN.defaults.maxScreens ?? 20));

const SCREEN_WIDTH = PIN.defaults.screenMaxWidth || 400;
const SCREEN_QUALITY = PIN.defaults.screenWebpQuality || 62;
const WEBP_EFFORT = PIN.defaults.webpEffort ?? 6;

let sharp = null;
if (!NO_COMPRESS) {
  try {
    ({ default: sharp } = await import("sharp"));
  } catch {
    console.warn("ui-catalogue: sharp not installed — copying WebPs without recompression");
  }
}

function run(cmd, args, { cwd, input } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd,
      stdio: [input !== undefined ? "pipe" : "ignore", "pipe", "pipe"],
    });
    let out = "";
    let err = "";
    child.stdout?.on("data", (d) => (out += d.toString()));
    child.stderr?.on("data", (d) => (err += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(out);
      else reject(new Error(`${cmd} ${args.join(" ")} failed (${code}): ${err.trim()}`));
    });
    if (input !== undefined) {
      child.stdin.write(input);
      child.stdin.end();
    }
  });
}

function parseJsonl(raw) {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

async function mapLimit(items, conc, fn) {
  let idx = 0;
  const results = new Array(items.length);
  await Promise.all(
    Array.from({ length: Math.min(conc, Math.max(1, items.length)) }, async () => {
      while (idx < items.length) {
        const i = idx++;
        results[i] = await fn(items[i], i);
      }
    }),
  );
  return results;
}

async function processWebp(srcPath, destPath) {
  if (!existsSync(srcPath)) return false;
  if (!FORCE && existsSync(destPath)) {
    const st = await stat(destPath).catch(() => null);
    if (st && st.size > 0) return true;
  }
  await mkdir(dirname(destPath), { recursive: true });
  if (sharp) {
    try {
      const buf = await sharp(srcPath)
        .resize({ width: SCREEN_WIDTH, withoutEnlargement: true })
        .webp({ quality: SCREEN_QUALITY, effort: WEBP_EFFORT })
        .toBuffer();
      await writeFile(destPath, buf);
      return true;
    } catch {
      // Fall back to verbatim copy if sharp fails on an individual asset.
    }
  }
  await copyFile(srcPath, destPath);
  return true;
}

async function main() {
  const t0 = Date.now();
  const appsPath = join(UI_CATALOGUE_DIR, "apps.json");
  const provPath = join(UI_CATALOGUE_DIR, "provenance.json");

  if (IF_MISSING && !FORCE && !LOCAL_SOURCE && existsSync(appsPath) && existsSync(provPath)) {
    try {
      const prev = JSON.parse(await readFile(provPath, "utf8"));
      if (
        prev?.counts?.apps >= 190 &&
        prev?.scope === "apps-only" &&
        (prev?.options?.maxScreens ?? 0) >= MAX_SCREENS
      ) {
        console.log(
          `ui-catalogue: ${prev.counts.apps} apps & ${prev.counts.appScreensOk} screen WebPs already cached; skipping (--if-missing)`,
        );
        return;
      }
    } catch {}
  }

  let srcRoot = LOCAL_SOURCE;
  let tempDir = null;
  let commitSha = null;

  try {
    if (!srcRoot) {
      tempDir = join(tmpdir(), `ui-catalogue-sparse-${Date.now()}`);
      console.log(`cloning  : ${REPO} (${BRANCH}, blobless sparse)`);
      await run("git", [
        "clone",
        "--filter=blob:none",
        "--no-checkout",
        "--depth",
        "1",
        "--branch",
        BRANCH,
        REPO,
        tempDir,
      ]);
      commitSha = (await run("git", ["rev-parse", "HEAD"], { cwd: tempDir })).trim();
      await run("git", ["sparse-checkout", "set", "--cone", "data"], { cwd: tempDir });
      await run("git", ["checkout"], { cwd: tempDir });
      srcRoot = tempDir;
    } else {
      console.log(`source   : ${srcRoot} (local)`);
      try {
        commitSha = (await run("git", ["rev-parse", "HEAD"], { cwd: srcRoot })).trim();
      } catch {}
    }

    const apps = parseJsonl(await readFile(join(srcRoot, "data", "apps.jsonl"), "utf8"));

    // Collect only the app screen media paths needed from the repo.
    const neededPaths = new Set();
    const appSelectedScreens = new Map();
    for (const a of apps) {
      const screens = Array.isArray(a.screens) ? a.screens : [];
      const take = MAX_SCREENS === Number.MAX_SAFE_INTEGER ? screens : screens.slice(0, MAX_SCREENS);
      appSelectedScreens.set(a.slug, take);
      for (const s of take) {
        if (s.file) neededPaths.add(s.file);
      }
    }

    if (tempDir) {
      const patterns = ["/data/apps.jsonl", ...Array.from(neededPaths).map((p) => `/${p}`)].join("\n") + "\n";
      console.log(`checkout : ${neededPaths.size} app screen WebPs via sparse-checkout`);
      await run("git", ["sparse-checkout", "set", "--no-cone", "--stdin"], {
        cwd: tempDir,
        input: patterns,
      });
      await run("git", ["checkout"], { cwd: tempDir });
    }

    // Remove legacy designs files if upgrading an existing cache directory.
    await rm(join(UI_CATALOGUE_DIR, "catalog.json"), { force: true }).catch(() => {});
    await rm(join(UI_CATALOGUE_DIR, "media", "designs"), { recursive: true, force: true }).catch(() => {});

    await mkdir(join(UI_CATALOGUE_DIR, "media", "apps"), { recursive: true });
    await mkdir(join(UI_CATALOGUE_DIR, "apps"), { recursive: true });

    console.log(
      `baking   : ${apps.length} apps (up to ${WITH_ALL_SCREENS ? "all" : MAX_SCREENS} screens/app, maxWidth=${SCREEN_WIDTH}px, q=${SCREEN_QUALITY}, effort=${WEBP_EFFORT})...`,
    );
    let appImgOk = 0;
    let appImgMissing = 0;
    const screensIndex = [];
    const appSummaries = [];
    const topicCounts = {};

    for (const a of apps) {
      const screens = Array.isArray(a.screens) ? a.screens : [];
      const selectedSet = new Set((appSelectedScreens.get(a.slug) || []).map((s) => s.position));
      const appMediaDir = join(UI_CATALOGUE_DIR, "media", "apps", a.slug);
      await mkdir(appMediaDir, { recursive: true });

      const screenRows = await mapLimit(screens, CONC, async (s) => {
        const pos = Number(s.position) || 0;
        const posName = `${String(pos).padStart(4, "0")}.webp`;
        let bakedFile = null;
        if (selectedSet.has(s.position) && s.file) {
          const ok = await processWebp(join(srcRoot, s.file), join(appMediaDir, posName));
          if (ok) {
            bakedFile = posName;
            appImgOk++;
          } else {
            appImgMissing++;
          }
        }
        screensIndex.push([a.slug, a.name, a.platform || "mobile", pos, s.caption || "", bakedFile]);
        return {
          position: pos,
          caption: s.caption || "",
          file: bakedFile,
        };
      });

      const topics = Array.isArray(a.screen_topics) ? a.screen_topics : [];
      for (const t of topics) {
        topicCounts[t] = (topicCounts[t] || 0) + 1;
      }

      const bakedList = screenRows.filter((s) => s.file).map((s) => s.file);
      const appRecord = {
        id: a.id,
        slug: a.slug,
        name: a.name,
        platform: a.platform || "mobile",
        screenCount: a.screen_count ?? screens.length,
        bakedScreens: bakedList.length,
        topics,
        pixlpinUrl: a.pixlpin_url || null,
        screens: screenRows,
      };
      await writeJsonAtomic(join(UI_CATALOGUE_DIR, "apps", `${a.slug}.json`), appRecord);

      appSummaries.push({
        id: a.id,
        slug: a.slug,
        name: a.name,
        platform: a.platform || "mobile",
        screenCount: appRecord.screenCount,
        bakedScreens: appRecord.bakedScreens,
        topics,
        cover: bakedList[0] || null,
        previewScreens: bakedList.slice(0, 4),
      });
    }

    const platformCounts = {};
    for (const a of appSummaries) {
      platformCounts[a.platform] = (platformCounts[a.platform] || 0) + 1;
    }
    const topTopics = Object.entries(topicCounts)
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 50);

    const updatedAt = new Date().toISOString();
    await writeJsonAtomic(appsPath, {
      updatedAt,
      total: appSummaries.length,
      totalScreens: screensIndex.length,
      apps: appSummaries,
    });
    await writeJsonAtomic(join(UI_CATALOGUE_DIR, "screens-index.json"), screensIndex);
    await writeJsonAtomic(join(UI_CATALOGUE_DIR, "facets.json"), {
      updatedAt,
      platforms: platformCounts,
      topTopics,
      totals: {
        apps: appSummaries.length,
        screens: screensIndex.length,
        bakedScreens: appImgOk,
      },
    });

    const notice = [
      "# UI Catalogue Attribution Notice",
      "",
      `Cached locally from ${PIN.source.homepage} (${PIN.source.license}).`,
      "",
      "Every app screen belongs to the company that makes the app.",
      "",
      `Baked commit: ${commitSha || "local"}`,
      `Baked at: ${updatedAt}`,
      "",
    ].join("\n");
    await writeFile(join(UI_CATALOGUE_DIR, "NOTICE.md"), notice);

    const prov = {
      fetchedAt: updatedAt,
      scope: "apps-only",
      source: PIN.source,
      commit: commitSha,
      options: {
        maxScreens: WITH_ALL_SCREENS ? "all" : MAX_SCREENS,
        withAllScreens: WITH_ALL_SCREENS,
        compress: Boolean(sharp),
        screenMaxWidth: SCREEN_WIDTH,
        screenWebpQuality: SCREEN_QUALITY,
        webpEffort: WEBP_EFFORT,
      },
      counts: {
        apps: appSummaries.length,
        screensTotal: screensIndex.length,
        appScreensOk: appImgOk,
        appScreensMissing: appImgMissing,
      },
      elapsedSec: Number(((Date.now() - t0) / 1000).toFixed(1)),
    };
    await writeJsonAtomic(provPath, prov);

    console.log(
      `\ndone (${prov.elapsedSec}s): ${appSummaries.length} apps (${appImgOk} screen WebPs, ${screensIndex.length} captions)`,
    );
  } finally {
    if (tempDir && existsSync(tempDir)) {
      await rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}

main().catch((err) => {
  console.error("fetch-ui-catalogue failed:", err);
  process.exit(1);
});
