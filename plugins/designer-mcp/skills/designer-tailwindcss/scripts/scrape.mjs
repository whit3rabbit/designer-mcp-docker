#!/usr/bin/env node
/**
 * Scrape https://tailwindcss.com/docs/ with automatic version tagging.
 *
 * Usage:
 *   node scripts/scrape.mjs [--out <dir>] [--version <tag>] [--limit <n>] [--concurrency <n>] [--delay <ms>] [--force]
 *
 * Honours robots.txt for "*" (repo AGENTS.md Rule 4). A 4xx means no rules
 * (RFC 9309); an unreachable host or 5xx aborts rather than assuming access.
 */

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanText, decodeEntities } from "./lib/html-to-md.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = resolve(HERE, "..");
const BASE_URL = "https://tailwindcss.com";
const DOCS_ENTRY = `${BASE_URL}/docs`;
// The +URL slot names the operator to contact, not the target site.
const USER_AGENT = "designer-tailwindcss-scraper/1.0 (+https://github.com/whit3rabbit/designer-mcp-docker)";

function parseArgs(argv) {
  const opts = {
    out: null,
    version: null,
    limit: 0,
    // Low by default: ~200 pages is a one-off refresh, not a race.
    concurrency: 2,
    delay: 250,
    force: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out" && argv[i + 1]) opts.out = resolve(argv[++i]);
    else if (a === "--version" && argv[i + 1]) opts.version = argv[++i];
    else if (a === "--limit" && argv[i + 1]) opts.limit = Number(argv[++i]) || 0;
    else if (a === "--concurrency" && argv[i + 1]) opts.concurrency = Math.max(1, Number(argv[++i]) || 2);
    else if (a === "--delay" && argv[i + 1]) opts.delay = Math.max(0, Number(argv[++i]) || 0);
    else if (a === "--force") opts.force = true;
  }
  return opts;
}

async function fetchWithRetry(url, retries = 3) {
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,application/xhtml+xml,text/plain",
        },
        redirect: "follow",
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      return await res.text();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 300 * attempt));
      }
    }
  }
  throw lastErr;
}

/**
 * Parse robots.txt rules for the "*" group into a path predicate.
 * Longest matching rule wins; Allow wins a length tie (RFC 9309).
 */
export function robotsAllows(robotsTxt) {
  const rules = [];
  let inStar = false;
  let lastWasAgent = false;
  for (const raw of robotsTxt.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "user-agent") {
      // Consecutive User-agent lines share one group.
      if (!lastWasAgent) inStar = false;
      if (value === "*") inStar = true;
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!inStar || (key !== "allow" && key !== "disallow") || value === "") continue;
    const re = new RegExp(
      "^" + value.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$")
    );
    rules.push({ allow: key === "allow", len: value.length, re });
  }
  return (path) => {
    let best = null;
    for (const r of rules) {
      if (!r.re.test(path)) continue;
      if (!best || r.len > best.len || (r.len === best.len && r.allow)) best = r;
    }
    return best ? best.allow : true;
  };
}

/**
 * Detect Tailwind CSS version from the docs header version button (e.g. "v<!-- -->4.3" -> "v4.3").
 */
function detectDocsVersion(html) {
  const stripped = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, "");

  const buttons = stripped.match(/<button\b[^>]*>[\s\S]*?<\/button>/gi) || [];
  for (const btn of buttons) {
    const text = cleanText(btn).replace(/\s+/g, "");
    const m = text.match(/^v(\d+\.\d+(?:\.\d+)?)$/);
    if (m) return `v${m[1]}`;
  }
  return "v4";
}

async function fetchNpmVersion() {
  try {
    const res = await fetch("https://registry.npmjs.org/tailwindcss/latest", {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.version || null;
  } catch {
    return null;
  }
}

/**
 * Extract ordered sections and /docs/... links from the sidebar <nav>.
 */
function extractNavPages(html) {
  const navMatch = html.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/i);
  if (!navMatch) {
    throw new Error("Could not find sidebar <nav> on /docs");
  }
  const navHtml = navMatch[1].replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, "");

  // Split by <h3> section headings inside <nav>
  const parts = navHtml.split(/<h3\b[^>]*>/i);
  const sections = [];
  const pages = [];
  const seen = new Set();

  for (let i = 1; i < parts.length; i++) {
    const part = parts[i];
    const endH3 = part.indexOf("</h3>");
    if (endH3 < 0) continue;
    const sectionName = cleanText(part.slice(0, endH3));
    const sectionBody = part.slice(endH3 + 5);
    const sectionSlug = sectionName
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const sectionIndex = sections.length + 1;
    sections.push({
      index: sectionIndex,
      name: sectionName,
      slug: sectionSlug,
    });

    const linkRegex = /<a\b[^>]*href=["'](\/docs\/[^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = linkRegex.exec(sectionBody)) !== null) {
      const path = m[1].replace(/\/+$/, "");
      if (seen.has(path)) continue;
      seen.add(path);
      const navTitle = cleanText(m[2]);
      const slug = path.replace(/^\/docs\//, "");
      const file = `${slug.replace(/\//g, "__")}.html`;
      pages.push({
        slug,
        path,
        url: `${BASE_URL}${path}`,
        navTitle: decodeEntities(navTitle),
        section: sectionName,
        sectionSlug,
        sectionIndex,
        file,
      });
    }
  }

  return { sections, pages };
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const results = new Array(items.length);
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await worker(items[current], current);
    }
  });
  await Promise.all(runners);
  return results;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const robotsUrl = `${BASE_URL}/robots.txt`;
  console.log(`Fetching ${robotsUrl}...`);
  // RFC 9309: a 4xx robots.txt means no restrictions; a 5xx or network
  // failure means "unreachable", so stop rather than assume full access.
  let allowed;
  let res;
  try {
    res = await fetch(robotsUrl, { headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(10000) });
  } catch (err) {
    throw new Error(`Cannot reach ${robotsUrl} (${err.message}); refusing to scrape without it.`);
  }
  if (res.ok) allowed = robotsAllows(await res.text());
  else if (res.status >= 400 && res.status < 500) {
    console.log(`robots.txt returned HTTP ${res.status}: no restrictions (RFC 9309).`);
    allowed = () => true;
  } else throw new Error(`robots.txt returned HTTP ${res.status}; refusing to scrape without it.`);
  if (!allowed("/docs")) throw new Error("robots.txt disallows /docs for *; nothing scraped.");
  console.log(`Fetching ${DOCS_ENTRY}...`);
  const entryHtml = await fetchWithRetry(DOCS_ENTRY);

  const detectedVersion = detectDocsVersion(entryHtml);
  const version = opts.version || detectedVersion;
  const npmVersion = await fetchNpmVersion();
  const { sections, pages: navPages } = extractNavPages(entryHtml);
  const allPages = navPages.filter((p) => allowed(p.path));
  if (allPages.length < navPages.length) {
    console.log(`Skipping ${navPages.length - allPages.length} page(s) disallowed by robots.txt.`);
  }
  const pages = opts.limit > 0 ? allPages.slice(0, opts.limit) : allPages;

  const outDir = opts.out || join(SKILL_ROOT, "data", version, "raw");
  const pagesDir = join(outDir, "pages");
  mkdirSync(pagesDir, { recursive: true });

  console.log(`Tailwind CSS version: ${version}${npmVersion ? ` (npm latest: ${npmVersion})` : ""}`);
  console.log(`Discovered ${allPages.length} pages across ${sections.length} sections (scraping ${pages.length}).`);
  console.log(`Output directory: ${outDir}`);

  let fetched = 0;
  let cached = 0;
  let failed = 0;

  const results = await runPool(pages, opts.concurrency, async (page, i) => {
    const dest = join(pagesDir, page.file);
    if (!opts.force && existsSync(dest)) {
      cached++;
      return { ...page, status: "cached" };
    }
    try {
      const html = await fetchWithRetry(page.url);
      writeFileSync(dest, html, "utf8");
      if (opts.delay > 0) await new Promise((r) => setTimeout(r, opts.delay));
      fetched++;
      if ((fetched + cached) % 25 === 0 || i === pages.length - 1) {
        console.log(`  Progress: ${fetched + cached}/${pages.length} (fetched=${fetched}, cached=${cached}, failed=${failed})`);
      }
      return { ...page, status: "ok" };
    } catch (err) {
      failed++;
      console.error(`  [ERROR] ${page.url}: ${err.message}`);
      return { ...page, status: "error", error: err.message };
    }
  });

  const meta = {
    version,
    detectedDocsVersion: detectedVersion,
    npmVersion,
    scrapedAt: new Date().toISOString(),
    baseUrl: DOCS_ENTRY,
    totalDiscovered: allPages.length,
    totalScraped: pages.length,
    fetched,
    cached,
    failed,
    sections,
    pages: results,
  };

  writeFileSync(join(outDir, "_meta.json"), JSON.stringify(meta, null, 2), "utf8");
  console.log(`Done. Wrote ${join(outDir, "_meta.json")} (fetched=${fetched}, cached=${cached}, failed=${failed}).`);
  if (failed > 0) process.exitCode = 1;
}

// Run only as a CLI, so tests can import robotsAllows without scraping.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}
