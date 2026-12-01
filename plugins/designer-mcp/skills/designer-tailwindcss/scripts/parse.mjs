#!/usr/bin/env node
/**
 * Parse scraped Tailwind CSS HTML docs into clean Markdown with YAML frontmatter.
 *
 * Usage:
 *   node scripts/parse.mjs [--version <tag>] [--raw <dir>] [--out <dir>]
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  cleanText,
  extractUtilities,
  formatFrontmatter,
  htmlToMarkdown,
} from "./lib/html-to-md.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = resolve(HERE, "..");

function findLatestVersionDir() {
  const dataDir = join(SKILL_ROOT, "data");
  if (!existsSync(dataDir)) return null;
  const dirs = readdirSync(dataDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(dataDir, d.name, "raw", "_meta.json")))
    .map((d) => d.name)
    .sort()
    .reverse();
  return dirs[0] || null;
}

function parseArgs(argv) {
  const opts = { version: null, raw: null, out: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--version" && argv[i + 1]) opts.version = argv[++i];
    else if (a === "--raw" && argv[i + 1]) opts.raw = resolve(argv[++i]);
    else if (a === "--out" && argv[i + 1]) opts.out = resolve(argv[++i]);
  }
  return opts;
}

/**
 * Extract the full balanced innerHTML of `<div ... data-content="true">`.
 */
function extractBalancedDiv(html, attrMarker) {
  const idx = html.indexOf(attrMarker);
  if (idx < 0) return "";
  const openStart = html.lastIndexOf("<div", idx);
  const openEnd = html.indexOf(">", idx);
  if (openStart < 0 || openEnd < 0) return "";

  let depth = 1;
  let pos = openEnd + 1;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = pos;

  let m;
  while ((m = tagRe.exec(html)) !== null) {
    if (m[0].startsWith("</div")) {
      depth--;
      if (depth === 0) {
        return html.slice(openEnd + 1, m.index);
      }
    } else if (!m[0].endsWith("/>")) {
      depth++;
    }
  }
  return html.slice(openEnd + 1);
}

function parsePage(html, pageMeta, globalMeta) {
  // Strip scripts, styles, SVGs first for reliable extraction
  const cleanHtml = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");

  const sectionMatch = cleanHtml.match(/<p\b[^>]*data-section=["']true["'][^>]*>([\s\S]*?)<\/p>/i);
  const h1Match = cleanHtml.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  const descMatch = cleanHtml.match(/<p\b[^>]*data-description=["']true["'][^>]*>([\s\S]*?)<\/p>/i);

  const title = h1Match ? cleanText(h1Match[1]) : pageMeta.navTitle;
  const section = sectionMatch ? cleanText(sectionMatch[1]) : pageMeta.section;
  const description = descMatch ? cleanText(descMatch[1]) : "";

  const contentHtml = extractBalancedDiv(cleanHtml, 'data-content="true"') ||
    extractBalancedDiv(cleanHtml, "data-content='true'");

  const utilities = extractUtilities(contentHtml);
  const bodyMd = htmlToMarkdown(contentHtml);

  const frontmatter = formatFrontmatter({
    title,
    section,
    section_slug: pageMeta.sectionSlug,
    slug: pageMeta.slug,
    version: globalMeta.version,
    npm_version: globalMeta.npmVersion || undefined,
    description,
    source_url: pageMeta.url,
    scraped_at: globalMeta.scrapedAt,
    utility_count: utilities.length,
  });

  const parts = [frontmatter, "", `# ${title}`];
  if (description) {
    parts.push("", `> ${description}`);
  }
  if (bodyMd) {
    parts.push("", bodyMd);
  }
  const markdown = `${parts.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;

  return {
    title,
    section,
    sectionSlug: pageMeta.sectionSlug,
    sectionIndex: pageMeta.sectionIndex,
    slug: pageMeta.slug,
    url: pageMeta.url,
    description,
    utilities,
    markdown,
  };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const version = opts.version || findLatestVersionDir();
  if (!version && !opts.raw) {
    console.error("No scraped data found. Run scripts/scrape.mjs first.");
    process.exit(1);
  }

  const rawDir = opts.raw || join(SKILL_ROOT, "data", version, "raw");
  const outDir = opts.out || join(SKILL_ROOT, "data", version, "parsed");
  const metaPath = join(rawDir, "_meta.json");

  if (!existsSync(metaPath)) {
    console.error(`Missing ${metaPath}. Run scripts/scrape.mjs first.`);
    process.exit(1);
  }

  const meta = JSON.parse(readFileSync(metaPath, "utf8"));
  mkdirSync(outDir, { recursive: true });

  const parsedPages = [];
  let count = 0;
  let skipped = 0;

  for (const page of meta.pages) {
    const htmlPath = join(rawDir, "pages", page.file);
    if (!existsSync(htmlPath)) {
      skipped++;
      continue;
    }
    const html = readFileSync(htmlPath, "utf8");
    const parsed = parsePage(html, page, meta);
    const mdFile = `${page.slug.replace(/\//g, "__")}.md`;
    writeFileSync(join(outDir, mdFile), parsed.markdown, "utf8");
    parsedPages.push({
      title: parsed.title,
      section: parsed.section,
      sectionSlug: parsed.sectionSlug,
      sectionIndex: parsed.sectionIndex,
      slug: parsed.slug,
      url: parsed.url,
      description: parsed.description,
      mdFile,
      utilityCount: parsed.utilities.length,
      utilities: parsed.utilities,
    });
    count++;
  }

  const outMeta = {
    version: meta.version,
    npmVersion: meta.npmVersion,
    scrapedAt: meta.scrapedAt,
    parsedAt: new Date().toISOString(),
    totalParsed: count,
    skipped,
    sections: meta.sections,
    pages: parsedPages,
  };

  writeFileSync(join(outDir, "_parsed_meta.json"), JSON.stringify(outMeta, null, 2), "utf8");
  console.log(`Parsed ${count} pages into ${outDir} (skipped=${skipped}).`);
}

main();
