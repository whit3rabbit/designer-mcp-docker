/**
 * Shared HTML-to-Markdown and frontmatter utilities for designer-tailwindcss.
 * Zero external dependencies — runs on Node.js >= 20.
 */

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  hellip: "…",
  lsquo: "'",
  rsquo: "'",
  ldquo: '"',
  rdquo: '"',
  times: "×",
  rarr: "→",
  larr: "←",
  copy: "©",
};

/**
 * Decode named, decimal, and hex HTML entities.
 */
export function decodeEntities(str) {
  if (!str) return "";
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = Number.parseInt(hex, 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : _;
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = Number.parseInt(dec, 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : _;
    })
    .replace(/&([a-zA-Z]+);/g, (m, name) => NAMED_ENTITIES[name] ?? m);
}

/**
 * Strip all HTML tags and decode entities.
 */
export function stripTags(html) {
  return decodeEntities(String(html || "").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, ""));
}

/**
 * Collapse internal whitespace to single spaces and trim.
 */
export function cleanText(html) {
  return stripTags(html).replace(/\s+/g, " ").trim();
}

/**
 * Detect code fence language from class/data attributes or code content.
 */
function detectLang(attrs, code) {
  const m =
    attrs.match(/data-language=["']([^"']+)["']/i) ||
    attrs.match(/language-([a-z0-9_-]+)/i);
  if (m) return m[1].toLowerCase();
  const trimmed = code.trim();
  if (/^(?:npm |npx |pnpm |yarn |bun |curl |git )/.test(trimmed)) return "bash";
  if (/^@import\s+["']tailwindcss["']|^@theme\b|^@utility\b|^@custom-variant\b|^@layer\b|^\.[a-z0-9_-]+\s*\{/m.test(trimmed)) return "css";
  if (/^<[a-zA-Z!]/.test(trimmed)) return "html";
  if (/^(?:import |export |const |let |function |module\.exports)/.test(trimmed)) return "js";
  if (/^\{[\s\S]*\}$/.test(trimmed) && /"[^"]+"\s*:/.test(trimmed)) return "json";
  return "";
}

/**
 * Convert an HTML table to GFM Markdown table.
 */
function tableToMarkdown(tableHtml) {
  const rows = [];
  const trMatches = tableHtml.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || [];
  for (const tr of trMatches) {
    const cells = [];
    const cellMatches = tr.match(/<t[hd]\b[^>]*>[\s\S]*?<\/t[hd]>/gi) || [];
    for (const cell of cellMatches) {
      let inner = cell.replace(/^<t[hd]\b[^>]*>|<\/t[hd]>$/gi, "");
      const codeSpans = [];
      inner = inner.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, c) => {
        const txt = cleanText(c).replace(/`/g, "\\`");
        const idx = codeSpans.length;
        codeSpans.push(txt ? `\`${txt}\`` : "");
        return `@@CODE_${idx}@@`;
      });
      const text = cleanText(inner)
        .replace(/@@CODE_(\d+)@@/g, (_, idx) => codeSpans[Number(idx)])
        .replace(/\|/g, "\\|");
      cells.push(text);
    }
    if (cells.length > 0) rows.push(cells);
  }
  if (rows.length === 0) return "";

  const colCount = Math.max(...rows.map((r) => r.length));
  const norm = rows.map((r) => {
    const padded = [...r];
    while (padded.length < colCount) padded.push("");
    return padded;
  });

  const header = `| ${norm[0].join(" | ")} |`;
  const sep = `| ${norm[0].map(() => "---").join(" | ")} |`;
  const body = norm.slice(1).map((r) => `| ${r.join(" | ")} |`);
  return [header, sep, ...body].join("\n");
}

/**
 * Convert inline HTML fragments (inside p, li, blockquote, etc.) to Markdown.
 */
function inlineToMarkdown(html) {
  let s = String(html || "");
  s = s.replace(/<!--[\s\S]*?-->/g, "");
  s = s.replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, "");
  s = s.replace(/<br\s*\/?>/gi, "  \n");
  const codeSpans = [];
  s = s.replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, inner) => {
    const text = cleanText(inner).replace(/`/g, "\\`");
    const idx = codeSpans.length;
    codeSpans.push(text ? `\`${text}\`` : "");
    return `@@INLINE_CODE_${idx}@@`;
  });
  s = s.replace(/<strong\b[^>]*>([\s\S]*?)<\/strong>/gi, (_, inner) => `**${cleanText(inner)}**`);
  s = s.replace(/<b\b[^>]*>([\s\S]*?)<\/b>/gi, (_, inner) => `**${cleanText(inner)}**`);
  s = s.replace(/<em\b[^>]*>([\s\S]*?)<\/em>/gi, (_, inner) => `*${cleanText(inner)}*`);
  s = s.replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_, href, inner) => {
    const label = cleanText(inner);
    if (!label) return "";
    if (href.startsWith("#")) return label;
    const fullHref = href.startsWith("/") ? `https://tailwindcss.com${href}` : href;
    return `[${label}](${fullHref})`;
  });
  s = stripTags(s);
  s = s.replace(/@@INLINE_CODE_(\d+)@@/g, (_, idx) => codeSpans[Number(idx)]);
  return s.replace(/[ \t]+/g, " ").replace(/\n /g, "\n").trim();
}

/**
 * Convert a Tailwind docs HTML content block (`data-content="true"`) to clean Markdown.
 */
export function htmlToMarkdown(rawHtml) {
  let html = String(rawHtml || "");

  // Remove non-content / decorative elements
  html = html.replace(/<!--[\s\S]*?-->/g, "");
  html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  html = html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
  html = html.replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, "");
  html = html.replace(/<button\b[^>]*>[\s\S]*?<\/button>/gi, "");

  const blocks = [];
  const stash = (md) => {
    const idx = blocks.length;
    blocks.push(md);
    return `\n\n@@BLOCK_${idx}@@\n\n`;
  };

  // 1. Code blocks (<pre>...</pre>)
  html = html.replace(/<pre\b([^>]*)>([\s\S]*?)<\/pre>/gi, (_, attrs, inner) => {
    // Shiki wraps every line in <span class="line">...</span>
    let codeHtml = inner.replace(/<span\b[^>]*class=["'][^"']*\bline\b[^"']*["'][^>]*>/gi, "\n");
    codeHtml = codeHtml.replace(/<br\s*\/?>/gi, "\n");
    const code = decodeEntities(codeHtml.replace(/<[^>]+>/g, ""))
      .replace(/\r\n/g, "\n")
      .replace(/^\n+|\n+$/g, "");
    if (!code) return "";
    const lang = detectLang(attrs, code);
    const fence = code.includes("```") ? "````" : "```";
    return stash(`${fence}${lang}\n${code}\n${fence}`);
  });

  // 2. Tables
  html = html.replace(/<table\b[^>]*>[\s\S]*?<\/table>/gi, (tbl) => {
    const md = tableToMarkdown(tbl);
    return md ? stash(md) : "";
  });

  // 3. Headings
  html = html.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level, inner) => {
    const hashes = "#".repeat(Number(level));
    const text = cleanText(inner);
    return text ? stash(`${hashes} ${text}`) : "";
  });

  // 4. Blockquotes
  html = html.replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, inner) => {
    const text = inlineToMarkdown(inner);
    if (!text) return "";
    const quoted = text
      .split("\n")
      .map((l) => `> ${l}`)
      .join("\n");
    return stash(quoted);
  });

  // 5. Lists (ul / ol)
  html = html.replace(/<(ul|ol)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, tag, inner) => {
    const items = inner.match(/<li\b[^>]*>[\s\S]*?<\/li>/gi) || [];
    const lines = items
      .map((li, i) => {
        const body = inlineToMarkdown(li.replace(/^<li\b[^>]*>|<\/li>$/gi, ""));
        if (!body) return null;
        const prefix = tag.toLowerCase() === "ol" ? `${i + 1}. ` : "- ";
        return `${prefix}${body.replace(/\n+/g, " ")}`;
      })
      .filter(Boolean);
    return lines.length ? stash(lines.join("\n")) : "";
  });

  // 6. Paragraphs
  html = html.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (_, inner) => {
    const text = inlineToMarkdown(inner);
    return text ? stash(text) : "";
  });

  // Fallback for any remaining loose text outside tags
  let out = html.replace(/<[^>]+>/g, " ");
  out = decodeEntities(out);
  // Trim accidental leading indentation on loose text before restoring fenced blocks
  out = out
    .split("\n")
    .map((line) => line.trim())
    .join("\n");
  out = out.replace(/@@BLOCK_(\d+)@@/g, (_, idx) => `\n\n${blocks[Number(idx)]}\n\n`);
  out = out
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return out;
}

/**
 * Extract quick-reference utility class -> CSS mappings from the #quick-reference table.
 */
export function extractUtilities(html) {
  const qrMatch = html.match(/<div\b[^>]*id=["']quick-reference["'][^>]*>([\s\S]*?)<\/table>/i);
  if (!qrMatch) return [];
  const rows = [];
  const trMatches = qrMatch[1].match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || [];
  for (const tr of trMatches) {
    const tds = tr.match(/<td\b[^>]*>[\s\S]*?<\/td>/gi);
    if (!tds || tds.length < 2) continue;
    const cls = cleanText(tds[0]);
    const css = cleanText(tds[1]);
    if (cls && css) rows.push({ class: cls, css });
  }
  return rows;
}

/**
 * Serialize simple key-value metadata into YAML frontmatter.
 */
export function formatFrontmatter(meta) {
  const lines = ["---"];
  for (const [key, val] of Object.entries(meta)) {
    if (val === undefined || val === null) continue;
    if (Array.isArray(val)) {
      lines.push(`${key}: ${JSON.stringify(val)}`);
    } else if (typeof val === "number" || typeof val === "boolean") {
      lines.push(`${key}: ${val}`);
    } else {
      const str = String(val).replace(/"/g, '\\"').replace(/\n/g, " ");
      lines.push(`${key}: "${str}"`);
    }
  }
  lines.push("---");
  return lines.join("\n");
}

/**
 * Parse YAML frontmatter from a Markdown string.
 */
export function parseFrontmatter(md) {
  const m = String(md || "").match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: md };
  const meta = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    const [, key, raw] = kv;
    const v = raw.trim();
    if (v.startsWith('"') && v.endsWith('"')) {
      meta[key] = v.slice(1, -1).replace(/\\"/g, '"');
    } else if (v.startsWith("[") || v.startsWith("{")) {
      try {
        meta[key] = JSON.parse(v);
      } catch {
        meta[key] = v;
      }
    } else if (v === "true" || v === "false") {
      meta[key] = v === "true";
    } else if (/^\d+$/.test(v)) {
      meta[key] = Number(v);
    } else {
      meta[key] = v;
    }
  }
  return { meta, body: m[2] };
}
