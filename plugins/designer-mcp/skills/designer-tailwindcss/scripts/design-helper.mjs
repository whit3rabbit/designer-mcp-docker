#!/usr/bin/env node
/**
 * Offline Tailwind CSS v4 design helper powered by the organized docs catalog.
 *
 * Usage:
 *   node scripts/design-helper.mjs search <query> [--limit 10] [--version <tag>]
 *   node scripts/design-helper.mjs lookup <slug-or-utility> [--version <tag>]
 *   node scripts/design-helper.mjs sections [--version <tag>]
 *   node scripts/design-helper.mjs tokens [--version <tag>]
 *   node scripts/design-helper.mjs patterns [name]
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = resolve(HERE, "..");

function findLatestCatalog() {
  const dataDir = join(SKILL_ROOT, "data");
  if (!existsSync(dataDir)) return null;
  const dirs = readdirSync(dataDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(dataDir, d.name, "organized", "catalog.json")))
    .map((d) => d.name)
    .sort()
    .reverse();
  return dirs[0] ? join(dataDir, dirs[0], "organized", "catalog.json") : null;
}

function loadCatalog(version) {
  const path = version
    ? join(SKILL_ROOT, "data", version, "organized", "catalog.json")
    : findLatestCatalog();
  if (!path || !existsSync(path)) {
    console.error("No organized catalog.json found. Run scrape.mjs -> parse.mjs -> organize.mjs first.");
    process.exit(1);
  }
  return { path, catalog: JSON.parse(readFileSync(path, "utf8")) };
}

const PATTERNS = {
  card: {
    description: "Elevated surface card with dark-mode support and subtle border",
    classes: "rounded-xl border border-gray-200 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-gray-900",
    notes: "Use p-6 (24px) for balanced breathing room; shadow-xs in v4 replaces v3 shadow-sm.",
  },
  button: {
    description: "Primary interactive button with accessible focus-visible ring",
    classes: "inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-sky-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:pointer-events-none disabled:opacity-50",
    notes: "Always pair interactive controls with focus-visible:outline-* or focus-visible:ring-*.",
  },
  input: {
    description: "Form text input with crisp border, placeholder, and focus ring",
    classes: "block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-hidden dark:border-white/15 dark:bg-white/5 dark:text-white",
    notes: "Uses v4 color/opacity modifier (ring-sky-500/20) instead of deprecated ring-opacity-*. outline-hidden (not outline-none) keeps the outline in forced-colors mode.",
  },
  badge: {
    description: "Compact status pill with inset ring",
    classes: "inline-flex items-center rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 inset-ring inset-ring-sky-700/10 dark:bg-sky-500/10 dark:text-sky-300 dark:inset-ring-sky-400/20",
    notes: "v4 inset-ring-* renders crisp inner hairlines without shifting layout.",
  },
  glass: {
    description: "Frosted glass panel (opt-in): backdrop blur over a translucent surface",
    classes: "rounded-2xl border border-white/20 bg-white/70 p-6 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-gray-950/70",
    notes: "Use only when the locked design system calls for glass. The default surface is a solid panel with a 1px border (see card). Pair bg-*/70 with backdrop-blur-md and a subtle 1px translucent border. lint.mjs flags backdrop-blur as a glass-panel warning.",
  },
  modal: {
    description: "Centered dialog overlay and surface",
    classes: "fixed inset-0 z-50 grid place-items-center bg-gray-950/60 p-4 backdrop-blur-xs",
    notes: "Dialog panel inside: w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-white/10 dark:bg-gray-900",
  },
  "dashboard-grid": {
    description: "Responsive 12-column grid for a monitoring page (KPI row, chart, table)",
    classes: "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-12",
    notes: "The grid is a utility, not a default page layout. Start from the page's job: a task page (queue, list, editor, settings) leads with its table, canvas, or form. Add KPI cards (lg:col-span-3) only where a decision depends on the number, and the chart + feed split (lg:col-span-8 + lg:col-span-4) only when both answer a user question.",
  },
};

function cmdSearch(catalog, query, limit) {
  const q = query.toLowerCase();
  const scored = [];
  for (const page of catalog.pages) {
    let score = 0;
    if (page.slug.toLowerCase() === q) score += 100;
    if (page.title.toLowerCase().includes(q)) score += 40;
    if (page.slug.toLowerCase().includes(q)) score += 30;
    if (page.description?.toLowerCase().includes(q)) score += 15;
    if (page.section?.toLowerCase().includes(q)) score += 10;

    const matchingUtils = page.utilities.filter(
      (u) => u.class.toLowerCase().includes(q) || u.css.toLowerCase().includes(q)
    );
    if (matchingUtils.length > 0) score += 20 + Math.min(15, matchingUtils.length);

    if (score > 0) {
      scored.push({ page, score, matchingUtils: matchingUtils.slice(0, 4) });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, limit);
  console.log(`Search "${query}" in Tailwind CSS ${catalog.version} (${scored.length} matches, showing ${top.length}):\n`);
  for (const { page, matchingUtils } of top) {
    console.log(`- ${page.title} [${page.section}] -> ${page.path}`);
    if (page.description) console.log(`  ${page.description}`);
    for (const u of matchingUtils) {
      console.log(`    ${u.class}  =>  ${u.css}`);
    }
  }
}

function cmdLookup(catalog, term) {
  const q = term.toLowerCase();
  const page =
    catalog.pages.find((p) => p.slug.toLowerCase() === q) ||
    catalog.pages.find((p) => p.title.toLowerCase() === q) ||
    catalog.pages.find((p) => p.utilities.some((u) => u.class.toLowerCase() === q)) ||
    catalog.pages.find((p) => p.slug.toLowerCase().includes(q) || p.title.toLowerCase().includes(q));

  if (!page) {
    console.error(`No page or utility matching "${term}" found.`);
    process.exit(1);
  }

  console.log(`# ${page.title} (${catalog.version})`);
  console.log(`Section: ${page.section}`);
  console.log(`File:    ${page.path}`);
  console.log(`URL:     ${page.url}`);
  if (page.description) console.log(`\n${page.description}`);
  if (page.utilities.length > 0) {
    console.log(`\nQuick Reference (${page.utilities.length} utilities, showing up to 30):`);
    for (const u of page.utilities.slice(0, 30)) {
      console.log(`  ${u.class.padEnd(28)} ${u.css}`);
    }
  }
}

function cmdSections(catalog) {
  console.log(`Tailwind CSS ${catalog.version} — ${catalog.stats.sections} sections, ${catalog.stats.pages} pages, ${catalog.stats.utilities} utilities:\n`);
  for (const s of catalog.sections) {
    console.log(`  ${String(s.index).padStart(2, "0")}. ${s.name.padEnd(28)} (${s.pageCount} pages)  [${s.folder}/]`);
  }
}

function cmdTokens(catalog) {
  const tokenSlugs = ["theme", "colors", "font-family", "font-size", "padding", "border-radius", "box-shadow", "responsive-design"];
  console.log(`Tailwind CSS ${catalog.version} Core Design Token References:\n`);
  for (const slug of tokenSlugs) {
    const p = catalog.pages.find((x) => x.slug === slug);
    if (p) {
      console.log(`- ${p.title} (${p.path}): ${p.description}`);
    }
  }
  console.log(`\nTip: In Tailwind v4, reset defaults and map semantic roles:\n  @theme { --color-*: initial; --radius-control: 6px; --font-sans: ...; }\n  @theme inline { --color-surface: var(--surface); --color-accent: var(--accent); }`);
}

function cmdPatterns(name) {
  if (name && PATTERNS[name]) {
    const p = PATTERNS[name];
    console.log(`Pattern: ${name}\nDescription: ${p.description}\n\nClasses:\n  ${p.classes}\n\nNotes:\n  ${p.notes}`);
    return;
  }
  console.log("Available Tailwind v4 UI patterns:\n");
  for (const [k, v] of Object.entries(PATTERNS)) {
    console.log(`- ${k}: ${v.description}`);
    console.log(`  ${v.classes}\n`);
  }
}

function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];
  let version = null;
  let limit = 10;
  const positional = [];

  for (let i = 1; i < args.length; i++) {
    if (args[i] === "--version" && args[i + 1]) version = args[++i];
    else if (args[i] === "--limit" && args[i + 1]) limit = Number(args[++i]) || 10;
    else positional.push(args[i]);
  }

  if (cmd === "patterns") {
    cmdPatterns(positional[0]);
    return;
  }

  const { catalog } = loadCatalog(version);
  if (cmd === "search" && positional[0]) cmdSearch(catalog, positional.join(" "), limit);
  else if (cmd === "lookup" && positional[0]) cmdLookup(catalog, positional.join(" "));
  else if (cmd === "sections") cmdSections(catalog);
  else if (cmd === "tokens") cmdTokens(catalog);
  else {
    console.log("Usage: node scripts/design-helper.mjs <search|lookup|sections|tokens|patterns> [args]");
    process.exit(cmd ? 1 : 0);
  }
}

main();
