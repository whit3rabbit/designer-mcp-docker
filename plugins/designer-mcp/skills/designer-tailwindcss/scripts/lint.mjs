#!/usr/bin/env node
/**
 * Linter for Tailwind CSS scraped Markdown docs AND Tailwind v4 HTML/JSX/TSX/CSS code.
 *
 * Usage:
 *   node scripts/lint.mjs [--docs] [--version <tag>] [--dir <path>] [--strict] [--json]
 *   node scripts/lint.mjs --code <file-or-dir> [--strict] [--json]
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseFrontmatter } from "./lib/html-to-md.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = resolve(HERE, "..");

function findLatestOrganizedDir() {
  const dataDir = join(SKILL_ROOT, "data");
  if (!existsSync(dataDir)) return null;
  const dirs = readdirSync(dataDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(dataDir, d.name, "organized")))
    .map((d) => d.name)
    .sort()
    .reverse();
  return dirs[0] ? join(dataDir, dirs[0], "organized") : null;
}

function parseArgs(argv) {
  const opts = {
    mode: "docs",
    target: null,
    version: null,
    strict: false,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--code" && argv[i + 1]) {
      opts.mode = "code";
      opts.target = resolve(argv[++i]);
    } else if (a === "--docs") {
      opts.mode = "docs";
    } else if (a === "--dir" && argv[i + 1]) {
      opts.target = resolve(argv[++i]);
    } else if (a === "--version" && argv[i + 1]) {
      opts.version = argv[++i];
    } else if (a === "--strict") {
      opts.strict = true;
    } else if (a === "--json") {
      opts.json = true;
    }
  }
  return opts;
}

function walkFiles(dir, exts) {
  const out = [];
  if (!existsSync(dir)) return out;
  const st = statSync(dir);
  if (st.isFile()) return [dir];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, exts));
    else if (exts.has(extname(entry.name).toLowerCase())) out.push(full);
  }
  return out;
}

function lintDocs(dir) {
  const files = walkFiles(dir, new Set([".md"]));
  const findings = [];
  const seenSlugs = new Map();

  for (const file of files) {
    const rel = relative(dir, file);
    const content = readFileSync(file, "utf8");

    if (rel === "INDEX.md") {
      const linkRe = /\]\(([^)]+\.md)\)/g;
      let m;
      while ((m = linkRe.exec(content)) !== null) {
        if (!existsSync(join(dir, m[1]))) {
          findings.push({ level: "error", file: rel, rule: "broken-index-link", message: `Missing target ${m[1]}` });
        }
      }
      continue;
    }

    const { meta, body } = parseFrontmatter(content);
    for (const req of ["title", "section", "slug", "version", "source_url"]) {
      if (!meta[req]) {
        findings.push({ level: "error", file: rel, rule: "missing-frontmatter", message: `Missing frontmatter field '${req}'` });
      }
    }

    if (meta.slug) {
      if (seenSlugs.has(meta.slug)) {
        findings.push({
          level: "error",
          file: rel,
          rule: "duplicate-slug",
          message: `Duplicate slug '${meta.slug}' (also in ${seenSlugs.get(meta.slug)})`,
        });
      } else {
        seenSlugs.set(meta.slug, rel);
      }
    }

    if (!body || body.trim().length < 20) {
      findings.push({ level: "warning", file: rel, rule: "thin-body", message: "Document body is empty or very short" });
    }

    // Check balanced code fences
    const lines = body.split("\n");
    let inFence = false;
    let fenceChar = "";
    const outsideCode = [];
    for (const line of lines) {
      const trimmed = line.trim();
      const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
      if (fenceMatch) {
        if (!inFence) {
          inFence = true;
          fenceChar = fenceMatch[1][0];
        } else if (fenceMatch[1][0] === fenceChar && trimmed === fenceMatch[1]) {
          inFence = false;
          fenceChar = "";
        }
        continue;
      }
      if (!inFence) outsideCode.push(line);
    }

    if (inFence) {
      findings.push({ level: "error", file: rel, rule: "unclosed-fence", message: "Unclosed fenced code block" });
    }

    // Check for leftover raw HTML tags outside inline code
    const prose = outsideCode.join("\n").replace(/`[^`]*`/g, "");
    if (/<(?:div|span|table|tr|td|th|script|style|svg)\b/i.test(prose)) {
      findings.push({ level: "warning", file: rel, rule: "raw-html-leak", message: "Raw HTML tag found outside code block" });
    }
  }

  return { filesChecked: files.length, findings };
}

const V3_DEPRECATED = [
  { re: /\b(?:bg|text|border|ring|divide|placeholder)-opacity-\d+\b/, msg: "v3 *-opacity-* is removed in v4; use color/opacity modifier (e.g. bg-black/50)" },
  { re: /\bflex-grow(?:-\d+)?\b/, msg: "Use 'grow' / 'grow-0' instead of 'flex-grow*'" },
  { re: /\bflex-shrink(?:-\d+)?\b/, msg: "Use 'shrink' / 'shrink-0' instead of 'flex-shrink*'" },
  { re: /\boverflow-ellipsis\b/, msg: "Use 'text-ellipsis' instead of 'overflow-ellipsis'" },
  { re: /\bdecoration-(?:slice|clone)\b/, msg: "Use 'box-decoration-slice' / 'box-decoration-clone'" },
];

const DISPLAY_CONFLICTS = new Set(["block", "inline-block", "inline", "flex", "inline-flex", "grid", "inline-grid", "hidden", "table"]);
const ALIGN_CONFLICTS = new Set(["text-left", "text-center", "text-right", "text-justify", "text-start", "text-end"]);

function lintCode(target) {
  const exts = new Set([".html", ".htm", ".jsx", ".tsx", ".vue", ".svelte", ".astro"]);
  const files = walkFiles(target, exts);
  const findings = [];

  for (const file of files) {
    const rel = relative(process.cwd(), file);
    const src = readFileSync(file, "utf8");
    const classAttrRe = /\bclass(?:Name)?\s*=\s*["']([^"']+)["']/g;

    let m;
    while ((m = classAttrRe.exec(src)) !== null) {
      const line = src.slice(0, m.index).split("\n").length;
      const tokens = m[1].trim().split(/\s+/).filter(Boolean);

      for (const rule of V3_DEPRECATED) {
        const hit = tokens.find((t) => rule.re.test(t));
        if (hit) {
          findings.push({ level: "error", file: rel, line, rule: "v4-deprecated-class", message: `'${hit}': ${rule.msg}` });
        }
      }

      // Duplicate exact classes
      const seen = new Set();
      for (const t of tokens) {
        if (seen.has(t)) {
          findings.push({ level: "warning", file: rel, line, rule: "duplicate-class", message: `Duplicate utility '${t}'` });
        }
        seen.add(t);
      }

      // Base (unprefixed) display & text-align conflicts
      const baseDisplays = tokens.filter((t) => DISPLAY_CONFLICTS.has(t));
      if (baseDisplays.length > 1) {
        findings.push({ level: "error", file: rel, line, rule: "conflicting-display", message: `Conflicting display utilities: ${baseDisplays.join(", ")}` });
      }
      const baseAligns = tokens.filter((t) => ALIGN_CONFLICTS.has(t));
      if (baseAligns.length > 1) {
        findings.push({ level: "warning", file: rel, line, rule: "conflicting-text-align", message: `Conflicting text-align utilities: ${baseAligns.join(", ")}` });
      }

      // Arbitrary hex colors
      const hexHits = tokens.filter((t) => /\[#[0-9a-fA-F]{3,8}\]/.test(t));
      if (hexHits.length > 0) {
        findings.push({
          level: "warning",
          file: rel,
          line,
          rule: "arbitrary-hex-color",
          message: `Arbitrary hex color (${hexHits.join(", ")}) — consider @theme tokens or palette utilities`,
        });
      }

      // v4 changed outline-none: it now sets outline-style: none, which also
      // hides focus in forced-colors mode. v3's behavior is outline-hidden.
      const outlineNone = tokens.find((t) => /(^|:)outline-none$/.test(t));
      if (outlineNone) {
        findings.push({
          level: "warning",
          file: rel,
          line,
          rule: "v4-outline-none",
          message: `'${outlineNone}' removes the outline in forced-colors mode too in v4; use '${outlineNone.replace(/outline-none$/, "outline-hidden")}'`,
        });
      }

      // Outline removed without a visible focus replacement. focus: counts as
      // well as focus-visible:, since text inputs show focus either way.
      const removesOutline = tokens.some((t) => /(^|:)outline-(?:none|hidden)$/.test(t));
      if (removesOutline) {
        const hasFocusReplacement = tokens.some(
          (t) => /^focus(?:-visible)?:(?:ring|outline)/.test(t) && !/outline-(?:none|hidden)$/.test(t)
        );
        if (!hasFocusReplacement) {
          findings.push({
            level: "warning",
            file: rel,
            line,
            rule: "a11y-focus-ring",
            message: "Removes outline without a 'focus-visible:ring-*' / 'focus-visible:outline-*' (or focus:) replacement",
          });
        }
      }
    }
  }

  return { filesChecked: files.length, findings };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  let result;

  if (opts.mode === "code") {
    if (!opts.target || !existsSync(opts.target)) {
      console.error(`Target not found: ${opts.target}`);
      process.exit(1);
    }
    result = lintCode(opts.target);
  } else {
    const dir = opts.version
      ? join(SKILL_ROOT, "data", opts.version, "organized")
      : opts.target || findLatestOrganizedDir();
    if (!dir || !existsSync(dir)) {
      console.error("No organized docs directory found. Run scrape.mjs -> parse.mjs -> organize.mjs first.");
      process.exit(1);
    }
    result = lintDocs(dir);
  }

  const errors = result.findings.filter((f) => f.level === "error");
  const warnings = result.findings.filter((f) => f.level === "warning");

  if (opts.json) {
    console.log(JSON.stringify({ ...result, errors: errors.length, warnings: warnings.length }, null, 2));
  } else {
    console.log(`Linted ${result.filesChecked} file(s): ${errors.length} error(s), ${warnings.length} warning(s).`);
    for (const f of result.findings.slice(0, 50)) {
      const loc = f.line ? `${f.file}:${f.line}` : f.file;
      console.log(`  [${f.level.toUpperCase()}] ${loc} (${f.rule}): ${f.message}`);
    }
    if (result.findings.length > 50) {
      console.log(`  ... and ${result.findings.length - 50} more.`);
    }
  }

  if (errors.length > 0 || (opts.strict && warnings.length > 0)) {
    process.exit(1);
  }
}

main();
