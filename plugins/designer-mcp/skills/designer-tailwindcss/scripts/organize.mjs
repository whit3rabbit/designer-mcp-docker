#!/usr/bin/env node
/**
 * Organize parsed Tailwind CSS Markdown docs into categorized folders, INDEX.md, and catalog.json.
 *
 * Usage:
 *   node scripts/organize.mjs [--version <tag>] [--parsed <dir>] [--out <dir>]
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = resolve(HERE, "..");

function findLatestVersionDir() {
  const dataDir = join(SKILL_ROOT, "data");
  if (!existsSync(dataDir)) return null;
  const dirs = readdirSync(dataDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(dataDir, d.name, "parsed", "_parsed_meta.json")))
    .map((d) => d.name)
    .sort()
    .reverse();
  return dirs[0] || null;
}

function parseArgs(argv) {
  const opts = { version: null, parsed: null, out: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--version" && argv[i + 1]) opts.version = argv[++i];
    else if (a === "--parsed" && argv[i + 1]) opts.parsed = resolve(argv[++i]);
    else if (a === "--out" && argv[i + 1]) opts.out = resolve(argv[++i]);
  }
  return opts;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const version = opts.version || findLatestVersionDir();
  if (!version && !opts.parsed) {
    console.error("No parsed data found. Run scripts/parse.mjs first.");
    process.exit(1);
  }

  const parsedDir = opts.parsed || join(SKILL_ROOT, "data", version, "parsed");
  const outDir = opts.out || join(SKILL_ROOT, "data", version, "organized");
  const metaPath = join(parsedDir, "_parsed_meta.json");

  if (!existsSync(metaPath)) {
    console.error(`Missing ${metaPath}. Run scripts/parse.mjs first.`);
    process.exit(1);
  }

  const meta = JSON.parse(readFileSync(metaPath, "utf8"));

  // Clean previous organized output so removed/renamed sections don't linger
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  const sectionBuckets = new Map();
  for (const s of meta.sections) {
    const folder = `${pad2(s.index)}-${s.slug}`;
    sectionBuckets.set(s.slug, { ...s, folder, pages: [] });
  }

  const catalogPages = [];
  let totalUtilities = 0;

  for (const page of meta.pages) {
    const src = join(parsedDir, page.mdFile);
    if (!existsSync(src)) continue;

    let bucket = sectionBuckets.get(page.sectionSlug);
    if (!bucket) {
      const idx = sectionBuckets.size + 1;
      const folder = `${pad2(idx)}-${page.sectionSlug || "misc"}`;
      bucket = { index: idx, name: page.section || "Misc", slug: page.sectionSlug || "misc", folder, pages: [] };
      sectionBuckets.set(bucket.slug, bucket);
    }

    const secDir = join(outDir, bucket.folder);
    mkdirSync(secDir, { recursive: true });

    const destFile = `${page.slug.replace(/\//g, "__")}.md`;
    copyFileSync(src, join(secDir, destFile));

    const relPath = `${bucket.folder}/${destFile}`;
    totalUtilities += page.utilities.length;

    const entry = {
      title: page.title,
      slug: page.slug,
      section: page.section,
      sectionSlug: bucket.slug,
      sectionFolder: bucket.folder,
      path: relPath,
      url: page.url,
      description: page.description,
      utilityCount: page.utilities.length,
      utilities: page.utilities,
    };
    bucket.pages.push(entry);
    catalogPages.push(entry);
  }

  // Generate INDEX.md
  const indexLines = [
    `# Tailwind CSS ${meta.version} Documentation Index`,
    "",
    `- **Docs Version**: \`${meta.version}\`${meta.npmVersion ? ` (npm \`tailwindcss@${meta.npmVersion}\`)` : ""}`,
    `- **Pages**: ${catalogPages.length}`,
    `- **Sections**: ${sectionBuckets.size}`,
    `- **Extracted Utilities**: ${totalUtilities}`,
    `- **Scraped At**: ${meta.scrapedAt}`,
    "",
  ];

  for (const bucket of sectionBuckets.values()) {
    if (bucket.pages.length === 0) continue;
    indexLines.push(`## ${pad2(bucket.index)}. ${bucket.name} (\`${bucket.folder}/\`)`, "");
    for (const p of bucket.pages) {
      const utilBadge = p.utilityCount > 0 ? ` — *${p.utilityCount} utilities*` : "";
      const desc = p.description ? `: ${p.description}` : "";
      indexLines.push(`- [${p.title}](${p.path})${utilBadge}${desc}`);
    }
    indexLines.push("");
  }

  writeFileSync(join(outDir, "INDEX.md"), indexLines.join("\n"), "utf8");

  // Generate catalog.json
  const catalog = {
    version: meta.version,
    npmVersion: meta.npmVersion,
    scrapedAt: meta.scrapedAt,
    organizedAt: new Date().toISOString(),
    stats: {
      sections: sectionBuckets.size,
      pages: catalogPages.length,
      utilities: totalUtilities,
    },
    sections: [...sectionBuckets.values()].map((b) => ({
      index: b.index,
      name: b.name,
      slug: b.slug,
      folder: b.folder,
      pageCount: b.pages.length,
    })),
    pages: catalogPages,
  };

  writeFileSync(join(outDir, "catalog.json"), JSON.stringify(catalog, null, 2), "utf8");
  console.log(`Organized ${catalogPages.length} pages into ${sectionBuckets.size} sections at ${outDir}`);
  console.log(`Generated INDEX.md and catalog.json (${totalUtilities} utilities indexed).`);
}

main();
