/**
 * svg-diagrams-edit.mjs — review, edit and publish tools for the SVG Diagrams
 * layer.
 *
 * The source of truth for the layer is `data/svg-diagrams/` in the checkout:
 *
 *   data/svg-diagrams/svg/<id>.svg        the diagram, as reviewed
 *   data/svg-diagrams/thumbs/<id>.webp    its gallery thumbnail
 *   data/svg-diagrams/designs/<id>.json   its record: sizes, hashes, review notes
 *   data/svg-diagrams/catalog.json        the index of every published design
 *
 * `scripts/fetch-svg-diagrams.mjs` only writes the fetch cache
 * (~/.design-cache/svg-diagrams). Nothing here writes to that cache. A diagram
 * is copied out of it into a staging directory the first time it is opened,
 * edited there, and copied into data/ by `publish`.
 *
 * A diagram is not edited as raw markup. It is read as an inventory of text
 * blocks and colours, changed through a plan, and measured again:
 *
 *   { "text":   { "T2": "new subtitle", "T5": ["first line", "second line"] },
 *     "colors": { "#475569": "#52525b" },
 *     "set":    { "T9": { "font-size": "11" } },
 *     "replace": [{ "find": "<path d=\"M1 2\"", "with": "<path d=\"M1 3\"" }] }
 *
 * Every new line is measured with the embedded font and refused when it is
 * wider than the block it replaces, so a reworded label cannot spill out of
 * the shape it sits in.
 *
 * Each diagram embeds its own subset of Inter, holding only the glyphs its
 * text uses. A reworded label that needs a character outside that subset
 * would render in a fallback font on a machine without Inter, so `applyPlan`
 * rebuilds the two faces from the full fonts in data/svg-diagrams/fonts/
 * whenever the new text needs more. That is the one step that needs a tool
 * the checkout does not carry: fontTools and brotli, in a virtualenv inside
 * the staging directory (`fontEnvironment`).
 *
 * Everything else reads and writes local files only. The one other exception
 * is `ensureDocDeps`, which installs pptxgenjs and docx into the staging
 * directory the first time an import test runs.
 */

import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

/** Design ids are slugs: lowercase, digits and dashes. */
const SAFE_ID = /^[a-z0-9][a-z0-9-]*$/;

/* ------------------------------------------------------------------ markup */

// An opening tag, a closing tag, a comment, a CDATA section or a processing
// instruction. Attribute values must be quoted.
const TAG_RE =
  /<([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<\/([A-Za-z][\w:.-]*)\s*>|<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>/g;
const ATTR_RE = /([\w:.-]+)\s*=\s*("([^"]*)"|'([^']*)')/g;

const NAMED_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };

/** Attribute value or text content, with entities resolved. */
export function xmlDecode(raw) {
  return String(raw).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, entity) => {
    if (entity[0] === "#") {
      const hex = entity[1] === "x" || entity[1] === "X";
      return String.fromCodePoint(parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10));
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? whole;
  });
}

/** Text content, escaped for an XML text node. */
export function xmlText(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** A value, escaped for an attribute delimited by `quote`. */
function xmlAttr(value, quote = '"') {
  const escaped = xmlText(value);
  return quote === "'" ? escaped.replace(/'/g, "&apos;") : escaped.replace(/"/g, "&quot;");
}

/** Text as SVG lays it out: runs of space collapsed, ends trimmed. */
function layoutText(raw) {
  return xmlDecode(raw).replace(/[ \t\r\n]+/g, " ").trim();
}

/**
 * Parse an SVG document into a tree that remembers where every tag, attribute
 * value and text node sits in the source, so an edit is a replacement over a
 * known range and everything else stays byte for byte.
 *
 * Throws a SyntaxError on markup the tokenizer does not recognise (an
 * unquoted attribute, an unclosed tag) rather than guessing.
 */
export function parseSvg(source) {
  const root = { name: "#root", attrs: new Map(), children: [], textNodes: [], start: 0, end: source.length, parent: null };
  const stack = [root];
  const els = [];
  TAG_RE.lastIndex = 0;
  let cursor = 0;
  let match = TAG_RE.exec(source);
  while (match) {
    if (match.index > cursor) {
      if (source.slice(cursor, match.index).includes("<")) {
        throw new SyntaxError(`markup the parser does not recognise at offset ${cursor}`);
      }
      stack[stack.length - 1].textNodes.push({ start: cursor, end: match.index });
    }
    cursor = TAG_RE.lastIndex;
    if (match[0].startsWith("<!")) {
      match = TAG_RE.exec(source);
      continue;
    }
    if (match[4]) {
      const top = stack.pop();
      if (!top || top === root || top.name !== match[4]) {
        throw new SyntaxError(`unexpected </${match[4]}> at offset ${match.index}`);
      }
      top.end = cursor;
      match = TAG_RE.exec(source);
      continue;
    }
    const el = {
      name: match[1],
      attrs: new Map(),
      selfClosing: match[3] === "/",
      start: match.index,
      openEnd: cursor,
      end: cursor,
      parent: stack[stack.length - 1],
      children: [],
      textNodes: [],
    };
    const base = match.index + 1 + match[1].length;
    ATTR_RE.lastIndex = 0;
    let attr = ATTR_RE.exec(match[2]);
    while (attr) {
      const quote = attr[2][0];
      const value = attr[3] ?? attr[4];
      const valueStart = base + attr.index + attr[0].indexOf(quote) + 1;
      el.attrs.set(attr[1], { value, quote, valueStart, valueEnd: valueStart + value.length });
      attr = ATTR_RE.exec(match[2]);
    }
    el.parent.children.push(el);
    els.push(el);
    if (!el.selfClosing) stack.push(el);
    match = TAG_RE.exec(source);
  }
  TAG_RE.lastIndex = 0;
  if (cursor < source.length) {
    if (source.slice(cursor).includes("<")) {
      throw new SyntaxError(`markup the parser does not recognise at offset ${cursor}`);
    }
    root.textNodes.push({ start: cursor, end: source.length });
  }
  if (stack.length !== 1) throw new SyntaxError(`unclosed <${stack[stack.length - 1].name}>`);
  return { root, els, source };
}

function styleOf(el) {
  if (el._style !== undefined) return el._style;
  const out = {};
  const attr = el.attrs.get("style");
  if (attr) {
    for (const decl of attr.value.split(";")) {
      const i = decl.indexOf(":");
      if (i > 0) out[decl.slice(0, i).trim()] = decl.slice(i + 1).trim();
    }
  }
  el._style = out;
  return out;
}

/** The nearest value of a presentation property, walking up to the root. */
function inherit(el, prop) {
  for (let e = el; e && e.name !== "#root"; e = e.parent) {
    const fromStyle = styleOf(e)[prop];
    if (fromStyle !== undefined) return fromStyle;
    const attr = e.attrs.get(prop);
    if (attr) return attr.value.trim();
  }
  return null;
}

/** A product of `opacity` and `fill-opacity` from the element up. */
function opacityTo(el) {
  let value = 1;
  for (let e = el; e && e.name !== "#root"; e = e.parent) {
    for (const prop of ["opacity", "fill-opacity"]) {
      const raw = styleOf(e)[prop] ?? e.attrs.get(prop)?.value;
      const n = Number(raw);
      if (raw !== undefined && raw !== "" && Number.isFinite(n)) value *= Math.max(0, Math.min(1, n));
    }
  }
  return value;
}

const multiply = (a, b) => [
  a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
];

function parseTransform(text) {
  let m = [1, 0, 0, 1, 0, 0];
  const re = /(translate|scale|rotate|matrix|skewX|skewY)\s*\(([^)]*)\)/g;
  let t = re.exec(text || "");
  while (t) {
    const a = t[2].split(/[\s,]+/).filter(Boolean).map(Number);
    let n = [1, 0, 0, 1, 0, 0];
    if (t[1] === "translate") n = [1, 0, 0, 1, a[0] || 0, a[1] || 0];
    else if (t[1] === "scale") n = [a[0] || 1, 0, 0, a.length > 1 ? a[1] : a[0] || 1, 0, 0];
    else if (t[1] === "matrix" && a.length === 6) n = a;
    else if (t[1] === "rotate") {
      const r = ((a[0] || 0) * Math.PI) / 180;
      const c = Math.cos(r);
      const s = Math.sin(r);
      const cx = a[1] || 0;
      const cy = a[2] || 0;
      n = multiply(multiply([1, 0, 0, 1, cx, cy], [c, s, -s, c, 0, 0]), [1, 0, 0, 1, -cx, -cy]);
    } else if (t[1] === "skewX") n = [1, 0, Math.tan(((a[0] || 0) * Math.PI) / 180), 1, 0, 0];
    else n = [1, Math.tan(((a[0] || 0) * Math.PI) / 180), 0, 1, 0, 0];
    m = multiply(m, n);
    t = re.exec(text || "");
  }
  return m;
}

/** The canvas of a document: its pixel size, its viewBox, and the matrix from one to the other. */
export function canvasOf(doc) {
  const svg = doc.root.children.find((c) => c.name === "svg");
  if (!svg) throw new SyntaxError("no <svg> root element");
  const width = Number(svg.attrs.get("width")?.value.replace(/px$/, ""));
  const height = Number(svg.attrs.get("height")?.value.replace(/px$/, ""));
  const vb = (svg.attrs.get("viewBox")?.value || "").split(/[\s,]+/).filter(Boolean).map(Number);
  const viewBox = vb.length === 4 && vb.every(Number.isFinite) ? vb : [0, 0, width, height];
  return {
    svg,
    width,
    height,
    viewBox,
    frame: [width / viewBox[2], 0, 0, height / viewBox[3], (-viewBox[0] * width) / viewBox[2], (-viewBox[1] * height) / viewBox[3]],
  };
}

function matrixTo(el, frame) {
  if (el._matrix) return el._matrix;
  const own = parseTransform(styleOf(el).transform ?? el.attrs.get("transform")?.value);
  let m = own;
  if (el.name === "svg") m = multiply(frame, own);
  else if (el.parent && el.parent.name !== "#root") m = multiply(matrixTo(el.parent, frame), own);
  el._matrix = m;
  return m;
}

const NAMED_COLORS = {
  black: "000000", white: "ffffff", red: "ff0000", green: "008000", blue: "0000ff", yellow: "ffff00",
  orange: "ffa500", purple: "800080", gray: "808080", grey: "808080", silver: "c0c0c0",
};

/**
 * A colour as `rrggbb`, or null when it is not a flat colour (`none`,
 * `currentColor` without a `color`, a gradient, a pattern).
 */
export function hexColor(value) {
  if (value == null) return null;
  const v = String(value).trim().toLowerCase();
  if (v === "none" || v === "transparent") return null;
  if (NAMED_COLORS[v]) return NAMED_COLORS[v];
  let m = v.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    return h.length === 6 || h.length === 8 ? h.slice(0, 6) : null;
  }
  m = v.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
  if (m) return [1, 2, 3].map((i) => Math.round(Number(m[i])).toString(16).padStart(2, "0")).join("");
  return null;
}

const firstNumber = (attr) => Number.parseFloat(String(attr?.value || "0").split(/[\s,]+/)[0]) || 0;

/** Style and canvas position of one `<text>` element. */
function lineInfo(el, frame) {
  const m = matrixTo(el, frame);
  const x = firstNumber(el.attrs.get("x"));
  const y = firstNumber(el.attrs.get("y"));
  const inherited = inherit(el, "fill") ?? "#000000";
  const rawFill = inherited.toLowerCase() === "currentcolor" ? inherit(el, "color") || "#000000" : inherited;
  return {
    el,
    x,
    y,
    fontSize: Number(inherit(el, "font-size")) || 16,
    weight: inherit(el, "font-weight") || "400",
    letterSpacing: Number(inherit(el, "letter-spacing")) || 0,
    anchor: (inherit(el, "text-anchor") || "start").trim(),
    fill: hexColor(rawFill),
    opacity: opacityTo(el),
    // Text is rarely stretched, so the scale along each axis stands in for
    // the matrix. A rotated label is measured where its box lands, not along
    // its baseline, and is reported as unmeasured when no glyph is found there.
    sx: Math.hypot(m[0], m[1]),
    sy: Math.hypot(m[2], m[3]),
    cx: m[0] * x + m[2] * y + m[4],
    cy: m[1] * x + m[3] * y + m[5],
  };
}

function inDefs(el) {
  for (let e = el; e && e.name !== "#root"; e = e.parent) if (e.name === "defs") return true;
  return false;
}

const classOf = (el) => el?.attrs.get("class")?.value || "";

/** The first text node inside an element. */
function firstTextNode(el) {
  if (el.textNodes.length) return el.textNodes[0];
  for (const child of el.children) {
    const found = firstTextNode(child);
    if (found) return found;
  }
  return null;
}

/**
 * The text of a document as blocks: one label, or one hard-wrapped paragraph.
 * Consecutive `<text>` siblings belong to the same block while they share a
 * style, a left edge and a plausible line step, so a title and its subtitle
 * in one group come out as two blocks and a three-line note as one.
 */
export function textBlocks(doc) {
  const { frame } = canvasOf(doc);
  const blocks = [];
  for (const parent of doc.els) {
    let block = null;
    let prev = null;
    for (const el of parent.children) {
      if (el.name !== "text" || inDefs(el)) {
        block = null;
        prev = null;
        continue;
      }
      const info = lineInfo(el, frame);
      const gap = prev ? info.cy - prev.cy : NaN;
      const joins =
        !!prev &&
        info.fontSize === prev.fontSize &&
        info.weight === prev.weight &&
        info.fill === prev.fill &&
        info.opacity === prev.opacity &&
        Math.abs(info.cx - prev.cx) < 0.5 &&
        gap > 0 &&
        gap <= 1.6 * prev.fontSize * prev.sy;
      if (!joins) {
        block = { id: `T${blocks.length + 1}`, parent, lines: [], parentClass: classOf(parent) };
        blocks.push(block);
      }
      const node = firstTextNode(el);
      block.lines.push({ ...info, text: node ? layoutText(doc.source.slice(node.start, node.end)) : "", width: 0 });
      prev = info;
    }
  }
  return blocks;
}

/** The root `<title>`, `<desc>` and aria-label. */
export function metaOf(doc) {
  // The text of an element is its text nodes, not everything up to its end:
  // that range would take the closing tag too.
  const find = (name) => {
    const el = doc.els.find((e) => e.name === name && !inDefs(e));
    return el ? layoutText(el.textNodes.map((n) => doc.source.slice(n.start, n.end)).join("")) : "";
  };
  return { title: find("title"), desc: find("desc"), ariaLabel: layoutText(doc.root.children.find((c) => c.name === "svg")?.attrs.get("aria-label")?.value || "") };
}

/* ----------------------------------------------------------------- colours */

// A hex colour token. `url(#id)` references are not colours, and the ids in
// these files often contain hex-looking runs.
const COLOR_RE = /(?<!url\()#([0-9a-fA-F]{3,8})(?![0-9a-fA-F])/g;
const COLOR_ATTRS = new Set(["fill", "stroke", "stop-color", "color", "flood-color", "lighting-color"]);

/** A colour as `#rrggbb`: short forms are expanded, and alpha digits dropped. */
const normalizeColor = (hex) => {
  let h = hex.toLowerCase();
  if (h.length === 4 || h.length === 5) h = `#${[...h.slice(1)].map((c) => c + c).join("")}`;
  return h.slice(0, 7);
};

/** Every flat colour in a document: how often it appears, and in what role. */
export function colorCensus(source) {
  const parsed = parseSvg(source);
  const colors = new Map();
  const add = (hex, role) => {
    if (!colors.has(hex)) colors.set(hex, { hex, fill: 0, stroke: 0, stop: 0, color: 0, other: 0, text: 0, uses: 0 });
    const entry = colors.get(hex);
    entry[role]++;
    entry.uses++;
  };
  for (const el of parsed.els) {
    for (const [name, attr] of el.attrs) {
      const value = name === "style" ? attr.value : COLOR_ATTRS.has(name) ? attr.value : null;
      if (value === null) continue;
      const m = value.match(COLOR_RE);
      if (!m) continue;
      add(normalizeColor(m[0]), name === "style" ? "other" : name === "stop-color" ? "stop" : name);
    }
  }
  return colors;
}

/**
 * A plan key for a colour, with its optional role: `#e2e8f0` is the colour
 * everywhere, `#e2e8f0@fill` only where it is a fill.
 */
const colorKey = (from) => {
  const [hex, role] = String(from).split("@");
  return normalizeColor(hex) + (role ? `@${role}` : "");
};

// What a colour token sits in, in the text just before it: a presentation
// attribute (`fill="#..."`) or a CSS declaration (`fill:#...`).
const ROLE_RE = /\b(fill|stroke|stop-color|flood-color|lighting-color)\s*[=:]\s*["']?\s*$/;

/** The alpha digits of a colour token that carries them (`#rrggbbaa`, `#rgba`). */
const alphaTail = (token) => {
  if (token.length === 5) return token[4] + token[4];
  return token.length > 7 ? token.slice(7) : "";
};

/**
 * Replace colour tokens. A key with a role (`#hex@fill`) applies only to a
 * token in that role, and wins over the plain key. Returns the new source and
 * a hit count per key.
 */
function replaceColors(source, map) {
  const wanted = new Map(Object.entries(map).map(([from, to]) => [colorKey(from), to]));
  const hits = Object.fromEntries([...wanted.keys()].map((k) => [k, 0]));
  const out = source.replace(COLOR_RE, (whole, _hex, at) => {
    const key = normalizeColor(whole);
    const role = source.slice(Math.max(0, at - 32), at).match(ROLE_RE)?.[1];
    const hit = role && wanted.has(`${key}@${role}`) ? `${key}@${role}` : wanted.has(key) ? key : null;
    if (!hit) return whole;
    hits[hit]++;
    return wanted.get(hit) + alphaTail(whole);
  });
  return { source: out, hits };
}

/* -------------------------------------------------------------------- font */

// The two faces every diagram embeds, and where their base64 payloads sit.
const FACE_RE = /@font-face\{font-family:Inter;src:url\(data:font\/woff2;base64,([A-Za-z0-9+/=]+)\) format\('woff2'\);font-style:normal;font-weight:(\d+)\}/g;

/** The embedded faces: weight, base64 payload, and the range it occupies in the source. */
export function embeddedFaces(source) {
  return [...source.matchAll(FACE_RE)].map((m) => {
    const start = m.index + m[0].indexOf(m[1]);
    return { weight: m[2], payload: m[1], start, end: start + m[1].length };
  });
}

/** The characters a diagram's text uses, with the text about to be written added. Space is never counted: every face has it. */
export function textCharacters(blocks, more = []) {
  const chars = new Set();
  const add = (text) => {
    for (const ch of text) if (ch.trim()) chars.add(ch);
  };
  for (const block of blocks) for (const line of block.lines) add(line.text);
  for (const text of more) add(String(text));
  return chars;
}

const codePoints = (...parts) =>
  parts
    .flatMap((part) => (Array.isArray(part) ? Array.from({ length: part[1] - part[0] + 1 }, (_, i) => part[0] + i) : [part]))
    .map((c) => String.fromCodePoint(c))
    .join("");

/**
 * Characters every reviewed diagram's embedded font carries besides its own
 * text. An upstream diagram embeds only the glyphs its text uses, so a label
 * reworded later, in any document tool, drops its new characters into another
 * typeface. This is printable ASCII, Latin-1, the letters that French, Dutch,
 * German and Nordic orthographies add, typographic quotes and dashes, bullets,
 * currency, arrows, comparison and arithmetic signs, check marks and simple
 * markers. Inter has a glyph for each of them.
 */
export const COMMON_TEXT = codePoints(
  [0x20, 0x7e],
  [0xa0, 0xac],
  [0xae, 0xff],
  0x0131, 0x0152, 0x0153, 0x0160, 0x0161, 0x0178, 0x0192,
  [0x2010, 0x2015],
  [0x2018, 0x201e],
  0x2020, 0x2021, 0x2022, 0x2026, 0x2030, 0x2039, 0x203a,
  0x20ac,
  0x2122,
  [0x2190, 0x2195],
  0x2212, 0x221e, 0x2248, 0x2260, 0x2264, 0x2265,
  0x2713, 0x2717,
  0x25a0, 0x25a1, 0x25aa, 0x25b2, 0x25bc, 0x25c6, 0x25c7, 0x25cb, 0x25cf,
  0x2605, 0x2606,
);

/**
 * A Python that can read and subset fonts: fontTools and brotli in a
 * virtualenv inside the staging directory. It is created the first time it is
 * asked for, with uv where it is installed and with venv and pip otherwise.
 */
export function fontEnvironment(stageDir, baseDir, log = () => {}) {
  const venv = join(stageDir, "venv");
  const python = join(venv, "bin", "python");
  const ready = () => existsSync(python) && spawnSync(python, ["-I", "-c", "import fontTools, brotli"], { stdio: "ignore" }).status === 0;
  if (ready()) return { python, baseDir, cacheDir: join(stageDir, "fonts"), helper: join(dirname(fileURLToPath(import.meta.url)), "svg-diagrams-font.py") };
  for (const name of ["Inter-Regular.ttf", "Inter-Bold.ttf"]) {
    if (!existsSync(join(baseDir, name))) throw new Error(`the base font ${name} is missing from ${baseDir}`);
  }
  withLock(join(stageDir, ".venv.lock"), () => {
    if (ready()) return;
    log("setting up fontTools and brotli in a virtualenv inside the staging directory (first time only)");
    rmSync(venv, { recursive: true, force: true });
    let run = spawnSync("uv", ["--version"], { stdio: "ignore" });
    if (run.status === 0) {
      run = spawnSync("uv", ["venv", "--quiet", venv], { encoding: "utf8" });
      if (run.status === 0) run = spawnSync("uv", ["pip", "install", "--quiet", "--python", python, "fonttools", "brotli"], { encoding: "utf8" });
    } else {
      run = spawnSync("python3", ["-m", "venv", venv], { encoding: "utf8" });
      if (run.status === 0) run = spawnSync(python, ["-m", "pip", "install", "--quiet", "fonttools", "brotli"], { encoding: "utf8" });
    }
    if (run.error || run.status !== 0 || !ready()) {
      rmSync(venv, { recursive: true, force: true });
      throw new Error(`could not set up the font tools: ${String(run.stderr || run.error?.message || "unknown error").trim().slice(0, 300)}`);
    }
  });
  return { python, baseDir, cacheDir: join(stageDir, "fonts"), helper: join(dirname(fileURLToPath(import.meta.url)), "svg-diagrams-font.py") };
}

/** The code points an embedded face has glyphs for, cached by the face's bytes. */
export function faceRepertoire(env, face) {
  const file = join(env.cacheDir, "repertoire", `${createHash("sha1").update(face.payload).digest("hex")}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  mkdirSync(join(env.cacheDir, "repertoire"), { recursive: true });
  const work = mkdtempSync(join(env.cacheDir, "read-"));
  try {
    const path = join(work, "face.woff2");
    writeFileSync(path, Buffer.from(face.payload, "base64"));
    const run = spawnSync(env.python, ["-I", env.helper, "repertoire", path], { encoding: "utf8" });
    if (run.status !== 0) throw new Error(`could not read an embedded font: ${String(run.stderr).trim().slice(0, 200)}`);
    const codepoints = Object.values(JSON.parse(run.stdout))[0];
    // Several reviewers share this cache, so a reader must never see half a file.
    writeFileSync(`${file}.${process.pid}.tmp`, JSON.stringify(codepoints));
    renameSync(`${file}.${process.pid}.tmp`, file);
    return codepoints;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

/**
 * The characters a diagram's text needs that its embedded faces have no
 * glyph for. Faces are read, never changed, here.
 */
export function missingGlyphs(source, blocks, env, more = []) {
  const faces = embeddedFaces(source);
  if (faces.length < 2) return { missing: new Set(), characters: 0 };
  const have = new Set(faces.flatMap((face) => faceRepertoire(env, face)));
  const needed = textCharacters(blocks, more);
  return { missing: new Set([...needed].filter((ch) => !have.has(ch.codePointAt(0)))), characters: have.size };
}

/**
 * Rebuild both faces to cover exactly `chars`, as the upstream generator does,
 * and return their payloads. A pair of faces is kept for each character set:
 * most diagrams end up on the common repertoire, so they share one build.
 */
function rebuildFaces(env, chars) {
  mkdirSync(env.cacheDir, { recursive: true });
  const key = createHash("sha1").update([...chars].sort().join("")).digest("hex");
  const kept = join(env.cacheDir, "built", key);
  const read = (dir, name) => {
    const file = join(dir, name);
    return { payload: readFileSync(file).toString("base64"), bytes: statSync(file).size };
  };
  const facesOf = (dir) => ({ 400: read(dir, "regular.woff2"), 700: read(dir, "bold.woff2") });
  if (existsSync(join(kept, "regular.woff2")) && existsSync(join(kept, "bold.woff2"))) return facesOf(kept);
  const work = mkdtempSync(join(env.cacheDir, "build-"));
  try {
    const text = [...chars].sort().join("");
    writeFileSync(join(work, "regular.txt"), text);
    writeFileSync(join(work, "bold.txt"), text);
    const run = spawnSync(env.python, ["-I", env.helper, "build", "--base", env.baseDir, "--text", work, "--out", work], { encoding: "utf8" });
    if (run.status !== 0) throw new Error(`could not rebuild the embedded font: ${String(run.stderr).trim().slice(0, 300)}`);
    const faces = facesOf(work);
    mkdirSync(kept, { recursive: true });
    // Reviewers share this cache and may want the same build at once. A reader
    // must never see half a face, so each one lands by rename.
    for (const name of ["regular.woff2", "bold.woff2"]) {
      const part = join(kept, `${name}.${process.pid}.tmp`);
      copyFileSync(join(work, name), part);
      renameSync(part, join(kept, name));
    }
    return faces;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

const spliceFaces = (source, faces) => source.replace(FACE_RE, (whole, payload, weight) => (faces[weight] ? whole.replace(payload, faces[weight].payload) : whole));

/**
 * The diagram with its embedded font widened to the common repertoire, or
 * null when it already covers it. Nothing visible changes.
 */
export function widenFont(source, env) {
  const blocks = textBlocks(parseSvg(source));
  if (!missingGlyphs(source, blocks, env, [COMMON_TEXT]).missing.size) return null;
  return spliceFaces(source, rebuildFaces(env, textCharacters(blocks, [COMMON_TEXT])));
}

/* ------------------------------------------------------------------ raster */

let sharpModule;
async function sharp() {
  if (!sharpModule) {
    try {
      sharpModule = (await import("sharp")).default;
    } catch {
      throw new Error("the `sharp` package is required to measure and render diagrams. Run `npm install` in the checkout.");
    }
  }
  return sharpModule;
}

/** The layer's embedded font faces, as the `<style>` text that declares them. */
const fontCssOf = (source) => source.match(/<style>([\s\S]*?)<\/style>/)?.[1] || "";

const measureCache = new Map();
const measureKey = (line, text) => `${line.weight}|${line.fontSize}|${line.letterSpacing}|${text}`;

/**
 * Advance widths of strings, in user units, measured by the same renderer
 * that produces the review PNG. The strings go into one image, one per row,
 * at four pixels per unit, drawn white on nothing: where the alpha channel is
 * set, there is ink.
 */
export async function measureWidths(fontCss, items) {
  const lib = await sharp();
  const todo = items.filter((item) => !measureCache.has(item.key));
  for (let i = 0; i < todo.length; i += 160) {
    const batch = todo.slice(i, i + 160);
    const S = 4;
    const rowHeight = Math.ceil(Math.max(...batch.map((b) => b.fontSize)) * S * 1.7) + 6;
    const pad = 8;
    const width = Math.min(9000, Math.ceil(Math.max(...batch.map((b) => b.text.length * b.fontSize * S)) + pad * 2));
    const rows = batch.map((b, n) => {
      const size = b.fontSize * S;
      const spacing = b.letterSpacing ? ` letter-spacing="${(b.letterSpacing * S).toFixed(3)}"` : "";
      return `<text x="${pad}" y="${n * rowHeight + size * 1.15}" font-size="${size}" font-weight="${b.weight}"${spacing} fill="#fff">${xmlText(b.text)}</text>`;
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${rowHeight * batch.length}"><defs><style>${fontCss}</style></defs><g font-family="Inter">${rows.join("")}</g></svg>`;
    const { data, info } = await lib(Buffer.from(svg), { density: 72 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    batch.forEach((b, n) => {
      let first = -1;
      let last = -1;
      for (let y = n * rowHeight; y < (n + 1) * rowHeight; y++) {
        for (let x = 0; x < info.width; x++) {
          // The left edge is the leftmost ink anywhere in the row, not the
          // first ink the scan meets: a round letter starts narrow at its top.
          if (data[(y * info.width + x) * info.channels + 3] > 40) {
            if (x < first || first < 0) first = x;
            if (x > last) last = x;
          }
        }
      }
      measureCache.set(b.key, first < 0 ? 0 : (last - first + 1) / S);
    });
  }
  return items.map((item) => measureCache.get(item.key));
}

const asItems = (fontCss, line, texts) => ({
  fontCss,
  items: texts.map((text) => ({ key: measureKey(line, text), text, fontSize: line.fontSize, weight: line.weight, letterSpacing: line.letterSpacing })),
});

/** Measure one string. */
const measureOne = async (fontCss, line, text) => (await measureWidths(fontCss, asItems(fontCss, line, [text]).items))[0];

/** Measure every line of every block, and store the width on the line. */
export async function measureBlocks(source, blocks) {
  const fontCss = fontCssOf(source);
  const items = [];
  for (const block of blocks) {
    for (const line of block.lines) {
      if (!line.text) continue;
      items.push({ line, ...asItems(fontCss, line, [line.text]).items[0] });
    }
  }
  const widths = await measureWidths(fontCss, items);
  items.forEach((item, i) => {
    item.line.width = widths[i];
  });
  for (const block of blocks) block.maxWidth = Math.max(0, ...block.lines.map((l) => l.width));
}

/**
 * Render a document to PNG. `width` is the output width in pixels. With
 * `opaque`, the canvas is flattened to white, the alpha channel is dropped and
 * the file declares 72 dpi: the plain pixel image documents expect, with no
 * resolution metadata for an importer to second-guess the size it is given.
 */
export async function renderPng(source, { width = 1200, opaque = false } = {}) {
  const lib = await sharp();
  const { width: cw } = canvasOf(parseSvg(source));
  const target = Math.round(Math.min(width, cw * 6));
  let image = lib(Buffer.from(source), { density: (72 * target) / cw }).resize({ width: target });
  if (opaque) image = image.flatten({ background: "#ffffff" }).removeAlpha().withMetadata({ density: 72 });
  return image.png({ compressionLevel: 6 }).toBuffer({ resolveWithObject: true });
}

/** One region of a document in canvas pixels, enlarged to `width` pixels across. */
export async function renderCrop(source, [x, y, w, h], { width = 1100 } = {}) {
  const lib = await sharp();
  const { width: cw, height: ch } = canvasOf(parseSvg(source));
  const left = Math.max(0, Math.floor(x));
  const top = Math.max(0, Math.floor(y));
  const box = { w: Math.min(Math.ceil(w), cw - left), h: Math.min(Math.ceil(h), ch - top) };
  const scale = Math.min(width / box.w, 6);
  const extract = {
    left: Math.round(left * scale),
    top: Math.round(top * scale),
    width: Math.min(Math.round(cw * scale), Math.round(box.w * scale)),
    height: Math.min(Math.round(ch * scale), Math.round(box.h * scale)),
  };
  return lib(Buffer.from(source), { density: 72 * scale })
    .extract(extract)
    .png({ compressionLevel: 6 })
    .toBuffer({ resolveWithObject: true });
}

/** The gallery thumbnail, made exactly as the fetcher makes it. */
export async function renderThumb(source) {
  const lib = await sharp();
  const input = Buffer.from(source);
  const meta = await lib(input, { density: 192 }).metadata();
  const width = Math.min(meta.width || 1200, 1200);
  return lib(input, { density: 192 })
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 82, effort: 5 })
    .toBuffer({ resolveWithObject: true });
}

/* ------------------------------------------------------------------- audit */

export const luminance = (r, g, b) => {
  const f = (c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

const hexBytes = (hex) => [0, 2, 4].map((i) => parseInt(hex.replace("#", "").slice(i, i + 2), 16));

/* ----------------------------------------------------------------- palette */

// The gallery's own neutrals (zinc), keyed by the slate greys the upstream
// diagrams are drawn with, so a diagram reads as part of the interface.
// Black and white are not here: both do work in masks and shadow gradients,
// where the value is the meaning.
export const SLATE_TO_ZINC = {
  "#0f172a": "#18181b",
  "#1e293b": "#27272a",
  "#334155": "#3f3f46",
  "#475569": "#52525b",
  "#64748b": "#71717a",
  "#94a3b8": "#a1a1aa",
  "#cbd5e1": "#d4d4d8",
  "#e2e8f0": "#e4e4e7",
  "#f1f5f9": "#f4f4f5",
  "#f8fafc": "#fafafa",
};

const toLinear = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** The gallery's zinc ramp, light to dark. */
export const ZINC_RAMP = ["#fafafa", "#f4f4f5", "#e4e4e7", "#d4d4d8", "#a1a1aa", "#71717a", "#52525b", "#3f3f46", "#27272a", "#18181b", "#09090b"];

/** The zinc step whose lightness is nearest: what a grey that is off the ramp becomes. */
export function nearestZinc(hex) {
  const l = luminance(...hexBytes(hex));
  return ZINC_RAMP.reduce((best, z) => (Math.abs(luminance(...hexBytes(z)) - l) < Math.abs(luminance(...hexBytes(best)) - l) ? z : best), ZINC_RAMP[0]);
}

/**
 * The light slates, and what each becomes where it is a fill. A tinted fill
 * reads lighter than a neutral one of the same lightness, so a slab that
 * lands on the line colour looks heavy. As a fill it goes one step lighter.
 */
export const LIGHT_SLATE_FILL = { "#f1f5f9": "#fafafa", "#e2e8f0": "#f4f4f5", "#cbd5e1": "#e4e4e7" };

/** A grey: far enough from neutral that its tint is the point. */
export const NEUTRAL_CHROMA = 0.01;

/**
 * The harmonisation every plan applies unless it says `"zinc": false`: every
 * slate grey and every near-neutral grey off the ramp becomes the nearest
 * zinc, and a light slate goes one step lighter where it is a fill. Tinted
 * colours are left alone, as are white and black.
 */
export function zincMap(source) {
  const map = {};
  for (const { hex } of colorCensus(source).values()) {
    if (SLATE_TO_ZINC[hex]) map[hex] = SLATE_TO_ZINC[hex];
    else if (hex !== "#ffffff" && !ZINC_RAMP.includes(hex) && chromaOf(hex) < NEUTRAL_CHROMA) map[hex] = nearestZinc(hex);
  }
  for (const [from, to] of Object.entries(LIGHT_SLATE_FILL)) map[`${from}@fill`] = to;
  return map;
}

/** A colour as OKLab, where lightness is one perceptual axis. */
function toOklab(hex) {
  const [r, g, b] = hexBytes(hex).map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return rgb
    .map((c) => Math.round(Math.max(0, Math.min(1, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)) * 255))
    .map((c) => c.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * The same colour made readable on `bgHex`: darkened, or lightened when it
 * is already lighter than the background. Null when it already meets the
 * ratio, or when no lightness does.
 */
export function readableOn(hex, bgHex, needs) {
  if (contrastRatio(hex, bgHex) >= needs) return null;
  const [L, a, b] = toOklab(hex);
  const lighter = L > toOklab(bgHex)[0];
  for (let step = 1; step <= 60; step++) {
    const next = L + (lighter ? 0.02 : -0.02) * step;
    if (next <= 0 || next >= 1) break;
    const candidate = fromOklab([next, a, b]);
    if (contrastRatio(candidate, bgHex) >= needs) return candidate;
  }
  return null;
}

/**
 * The colour to use instead of `hex` for text that falls short of contrast on
 * `bgHex`. A grey, slate or off the ramp, moves to the zinc step nearest its
 * own lightness that reads, on whichever side of it the background asks for.
 * Anything else is darkened (or lightened) in place.
 */
export function readableFix(hex, bgHex, needs) {
  if (contrastRatio(hex, bgHex) >= needs) return null;
  const bare = hex.replace("#", "");
  if (SLATE_TO_ZINC[`#${bare}`] || chromaOf(`#${bare}`) < 0.02) {
    const target = SLATE_TO_ZINC[`#${bare}`] ?? nearestZinc(`#${bare}`);
    const l = luminance(...hexBytes(target));
    const darkOnLight = l < luminance(...hexBytes(bgHex));
    const step = ZINC_RAMP.filter((z) => (darkOnLight ? luminance(...hexBytes(z)) <= l : luminance(...hexBytes(z)) >= l))
      .sort((p, q) => Math.abs(luminance(...hexBytes(p)) - l) - Math.abs(luminance(...hexBytes(q)) - l))
      .find((z) => contrastRatio(z, bgHex) >= needs);
    if (step) return step;
  }
  return readableOn(hex, bgHex, needs);
}

/** Chroma in OKLab: how far a colour sits from neutral grey. */
export function chromaOf(hex) {
  const [, a, b] = toOklab(hex);
  return Math.hypot(a, b);
}

/** Lightness in OKLab, 0 to 1. */
export const lightnessOf = (hex) => toOklab(hex)[0];

/** Hue in OKLab, in degrees around the colour wheel. */
export const hueOf = (hex) => ((Math.atan2(toOklab(hex)[2], toOklab(hex)[1]) * 180) / Math.PI + 360) % 360;

/** WCAG contrast ratio of two `rrggbb` colours. */
export function contrastRatio(a, b) {
  const la = luminance(...hexBytes(a));
  const lb = luminance(...hexBytes(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const cutRanges = (source, ranges) => {
  let out = source;
  for (const [start, end] of [...ranges].sort((a, b) => b[0] - a[0])) out = out.slice(0, start) + out.slice(end);
  return out;
};

// Elements that paint without text.
const SHAPES = new Set(["rect", "path", "circle", "ellipse", "line", "polyline", "polygon", "image", "use"]);

async function raster(source, scale) {
  const lib = await sharp();
  return lib(Buffer.from(source), { density: 72 * scale }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

/**
 * Measure what each line of text actually sits on.
 *
 * Three renders of the document answer it without guessing at geometry: one
 * with the text removed (the background), one with everything but the text
 * removed and the text forced to magenta (where the glyphs are), and the
 * document itself (the glyph colour when the fill is a gradient).
 */
async function contrastAudit(source, blocks) {
  const parsed = parseSvg(source);
  const { width: cw, height: ch } = canvasOf(parsed);
  const scale = Math.min(3, Math.max(1, 1100 / cw));
  const textEls = blocks.flatMap((b) => b.lines.map((l) => l.el)).filter((el) => el.textNodes.length);
  const shapes = parsed.els.filter((el) => SHAPES.has(el.name) && !inDefs(el));
  const background = cutRanges(source, textEls.map((el) => [el.start, el.end]));
  const glyphs = cutRanges(source, shapes.map((el) => [el.start, el.end])).replace(/<text\b([^>]*?)(\/?)>/g, (_, attrs, slash) => {
    const cleaned = attrs
      .replace(/\sfill="[^"]*"/, "")
      .replace(/\sfill-opacity="[^"]*"/, "")
      .replace(/\sstyle="([^"]*)"/, (whole, css) => {
        // A fill declared inline would win over the forced attribute.
        const kept = css.split(";").map((d) => d.trim()).filter((d) => d && !/^fill(-opacity)?\s*:/.test(d));
        return kept.length ? ` style="${kept.join(";")}"` : "";
      });
    return `<text${cleaned} fill="#ff00ff"${slash}>`;
  });
  const [bg, fg, full] = await Promise.all([raster(background, scale), raster(glyphs, scale), raster(source, scale)]);
  const H = Math.min(bg.info.height, fg.info.height, full.info.height);
  const W = Math.min(bg.info.width, fg.info.width, full.info.width);
  const pixel = (img, x, y) => {
    const i = (y * img.info.width + x) * img.info.channels;
    return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]];
  };
  const boxes = blocks.flatMap((b) => b.lines).map((line) => {
    const w = (line.width || 0) * line.sx;
    const left = line.anchor === "middle" ? line.cx - w / 2 : line.anchor === "end" ? line.cx - w : line.cx;
    const ascent = 0.8 * line.fontSize * line.sy;
    return {
      line,
      x0: Math.max(0, Math.round(left * scale)),
      x1: Math.min(W - 1, Math.round((left + w) * scale)),
      y0: Math.max(0, Math.round((line.cy - ascent) * scale)),
      y1: Math.min(H - 1, Math.round((line.cy + 0.22 * line.fontSize * line.sy) * scale)),
    };
  });
  for (const box of boxes) {
    const { line } = box;
    // Glyph pixels that fall inside a neighbouring label are left out, unless
    // the neighbour is the same string in the same place (an outline or halo).
    const rivals = boxes.filter((o) => {
      if (o === box || o.x0 > box.x1 || o.x1 < box.x0 || o.y0 > box.y1 || o.y1 < box.y0) return false;
      return !(o.line.text === line.text && Math.abs(o.line.cx - line.cx) < 0.5 && Math.abs(o.line.cy - line.cy) < 0.5);
    });
    const samples = [];
    const inks = [];
    for (let y = box.y0; y <= box.y1; y++) {
      for (let x = box.x0; x <= box.x1; x++) {
        const [r, g, b, a] = pixel(fg, x, y);
        if (a < 16 || r < 200 || b < 200 || g > 60) continue;
        if (rivals.some((o) => x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1)) continue;
        const back = pixel(bg, x, y);
        samples.push(back[3] < 16 ? [255, 255, 255] : back.slice(0, 3));
        inks.push(pixel(full, x, y).slice(0, 3));
      }
    }
    line.sampled = samples.length;
    if (samples.length < 3) continue;
    const bgMean = [0, 1, 2].map((i) => samples.reduce((s, c) => s + c[i], 0) / samples.length);
    let ink = hexBytes(line.fill || "000000");
    if (!line.fill) {
      // A gradient or pattern fill: take the ink furthest from the background.
      const distance = (p) => Math.hypot(...p.map((c, i) => c - bgMean[i]));
      inks.sort((p, q) => distance(p) - distance(q));
      const top = inks.slice(-Math.max(1, Math.floor(inks.length * 0.2)));
      ink = [0, 1, 2].map((i) => top.reduce((s, c) => s + c[i], 0) / top.length);
    }
    line.bg = bgMean;
    line.bgHex = bgMean.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("");
    line.ink = ink.map((c, i) => c * line.opacity + bgMean[i] * (1 - line.opacity));
    line.contrast = (Math.max(luminance(...line.ink), luminance(...bgMean)) + 0.05) / (Math.min(luminance(...line.ink), luminance(...bgMean)) + 0.05);
    const px = line.fontSize * line.sy;
    line.needs = px >= 24 || (line.weight === "700" && px >= 18.66) ? 3 : 4.5;
  }
}

/** The box a line of text occupies, in canvas pixels. */
function lineBox(line) {
  const w = (line.width || 0) * line.sx;
  const left = line.anchor === "middle" ? line.cx - w / 2 : line.anchor === "end" ? line.cx - w : line.cx;
  return { left, top: line.cy - 0.8 * line.fontSize * line.sy, w, h: line.fontSize * line.sy * 1.02 };
}

/** Everything measurable about a document's text. Fills the contrast fields on the lines. */
export async function auditText(source, blocks) {
  const { width: cw, height: ch } = canvasOf(parseSvg(source));
  await contrastAudit(source, blocks);
  const findings = [];
  const lines = [];
  blocks.forEach((block) =>
    block.lines.forEach((line, i) => {
      line.id = `${block.id}.${block.lines.length > 1 ? i + 1 : ""}`.replace(/\.$/, "");
      lines.push(line);
    }),
  );
  // Low contrast is reported once per colour, with the fix that colour
  // needs, since a dozen labels in one grey share one correction.
  const unreadable = new Map();
  for (const line of lines) {
    if (!line.text) continue;
    const label = `"${line.text.length > 48 ? `${line.text.slice(0, 45)}…` : line.text}"`;
    if (line.contrast !== undefined && line.contrast < line.needs && line.opacity >= 0.35) {
      const key = `${line.fill}|${line.bgHex}|${line.needs}`;
      if (!unreadable.has(key)) {
        const fix = line.fill ? readableFix(line.fill, line.bgHex, line.needs) : null;
        unreadable.set(key, {
          kind: "contrast",
          id: line.id,
          text: line.text,
          lines: 0,
          message: `${line.fill ? `#${line.fill}` : "a gradient"} on #${line.bgHex}: ${line.contrast.toFixed(1)}:1, needs ${line.needs}${fix ? `, fix with ${fix}` : ""}`,
        });
      }
      unreadable.get(key).lines++;
    }
    const box = lineBox(line);
    if (box.left < -0.5 || box.left + box.w > cw + 0.5 || box.top < -0.5 || line.cy > ch + 0.5) {
      findings.push({ kind: "offcanvas", id: line.id, text: line.text, message: `${label} runs past the canvas edge` });
    }
  }
  for (let i = 0; i < lines.length; i++) {
    const a = lines[i];
    const ab = lineBox(a);
    for (let j = i + 1; j < lines.length; j++) {
      const b = lines[j];
      const bb = lineBox(b);
      const overlapW = Math.min(ab.left + ab.w, bb.left + bb.w) - Math.max(ab.left, bb.left);
      const overlapH = Math.min(ab.top + ab.h, bb.top + bb.h) - Math.max(ab.top, bb.top);
      const smaller = Math.max(1, Math.min(ab.w * ab.h, bb.w * bb.h));
      if (overlapW > 0 && overlapH > 0 && (overlapW * overlapH) / smaller > 0.25) {
        findings.push({
          kind: "overlap",
          id: `${a.id}~${b.id}`,
          text: "",
          message: `"${a.text.slice(0, 28)}" (${a.id}) and "${b.text.slice(0, 28)}" (${b.id}) overlap`,
        });
      }
    }
  }
  const sized = lines.filter((l) => l.text);
  return {
    findings: [...unreadable.values(), ...findings],
    // `contrast` counts lines, so one more unreadable label is a regression
    // even where its colour was already failing.
    summary: {
      lines: sized.length,
      contrast: [...unreadable.values()].reduce((sum, f) => sum + f.lines, 0),
      offcanvas: findings.filter((f) => f.kind === "offcanvas").length,
      overlap: findings.filter((f) => f.kind === "overlap").length,
      minTextPx: sized.length ? Math.round(Math.min(...sized.map((l) => l.fontSize * l.sy)) * 10) / 10 : 0,
      unmeasured: sized.filter((l) => l.contrast === undefined).length,
    },
    lines,
  };
}

// Markup a static diagram must never carry: it would break the offline rule,
// or the document it is pasted into.
const FORBIDDEN = [
  [/<script\b/i, "a <script> element"],
  [/\son[a-z]+\s*=/i, "an inline event handler"],
  [/javascript:/i, "a javascript: URL"],
  [/(?:href|src)\s*=\s*["'](?:https?:)?\/\//i, "a remote href"],
  [/url\(\s*['"]?(?:https?:)?\/\//i, "a remote url() reference"],
  [/@import\b/i, "a CSS @import"],
  [/<(?:foreignObject|iframe|image)\b/i, "an embedded foreignObject, iframe or image"],
];

/** Structural checks on the markup itself: what would break the offline rule or the document. Returns a list of problems. */
export function structureProblems(source) {
  let parsed;
  try {
    parsed = parseSvg(source);
  } catch (error) {
    return [`not well-formed: ${error.message}`];
  }
  const problems = [];
  for (const [re, what] of FORBIDDEN) if (re.test(source)) problems.push(`contains ${what}`);
  const faces = source.match(/@font-face\{font-family:Inter;src:url\(data:font\/woff2;base64,[A-Za-z0-9+/=]{400,}/g) || [];
  if (faces.length < 2) problems.push(`only ${faces.length} embedded Inter font face(s), so text will not rasterise elsewhere`);
  const { width, height } = canvasOf(parsed);
  if (!(width > 0 && height > 0)) problems.push("the root <svg> has no pixel width and height");
  return problems;
}

/**
 * Ids defined more than once. The upstream generator repeats a gradient id
 * whenever it repeats the same gradient, so most of these were always there;
 * what matters is whether an edit added one.
 */
export function duplicateIds(source) {
  let parsed;
  try {
    parsed = parseSvg(source);
  } catch {
    return [];
  }
  const seen = new Set();
  const duplicates = new Set();
  for (const el of parsed.els) {
    const id = el.attrs.get("id")?.value;
    if (!id) continue;
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return [...duplicates];
}

/* -------------------------------------------------------------------- edit */

/** The width a block's lines may take: what the widest line took before, or for a heading the canvas past its margin. */
export function budgetOf(block, canvas) {
  let budget = block.maxWidth;
  const group = block.parent;
  const heading = block.parentClass === "composition-text" && group.children.every((c) => c.name === "text") && group.children.length <= 2;
  if (heading) {
    for (const line of block.lines) {
      const left = Math.min(line.cx, 20 / line.sx);
      const right = canvas.width / line.sx - line.cx;
      const reach = line.anchor === "start" ? right - Math.min(line.cx, 20 / line.sx) : line.anchor === "end" ? left : 2 * Math.min(line.cx, right);
      budget = Math.max(budget, reach);
    }
  }
  return budget;
}

/** The numbers in a piece of text, as a sorted list: what has to survive a rewording. */
const numbersIn = (text) => (text.match(/[-−]?\d[\d,]*(?:\.\d+)?%?/g) || []).map((n) => n.replace(/,/g, "")).sort();

/**
 * Greedy line breaks under a maximum line width. The limit carries a
 * sliver of tolerance: a running sum and a sum taken in another order can
 * differ in the last digit, which must not push a word to a new line.
 */
const greedy = (words, widths, space, max) => {
  const out = [];
  let current = [];
  let w = 0;
  words.forEach((word, i) => {
    const next = current.length ? w + space + widths[i] : widths[i];
    if (current.length && next > max + 1e-6) {
      out.push({ words: current, width: w });
      current = [word];
      w = widths[i];
    } else {
      current.push(word);
      w = next;
    }
  });
  out.push({ words: current, width: w });
  return out;
};

/**
 * Wrap `text` into the `count` lines a block already has, as evenly as the
 * words allow, so its lines stay where the layout centred them. Returns null
 * when it does not fit. Each finished line is measured as it will be drawn: a
 * width estimated from a line's words is a little off, because every word
 * carries its own side bearings.
 */
export async function wrapText(fontCss, line, text, count, budget) {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return { lines: [""] };
  // The tolerance the overflow check after the edit allows.
  const limit = budget + 0.75;
  const fits = async (lines) => (await measureWidths(fontCss, asItems(fontCss, line, lines).items)).every((w) => w <= limit);
  // One line to fill, or fewer words than lines: one line, when it fits.
  if (count < 2 || words.length < count) return (await fits([text])) ? { lines: [text] } : null;
  const widths = await measureWidths(fontCss, asItems(fontCss, line, words).items);
  const [pair, single] = await measureWidths(fontCss, asItems(fontCss, line, ["n n", "n"]).items);
  // The gap between the ink of two neighbouring words: the bearings of "n" on
  // both sides, and the advance of the space between them.
  const space = pair - 2 * single;
  const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1);
  // The smallest maximum line width that still breaks into `count` lines.
  // Staying a hair under the whole width keeps it from collapsing to one.
  let lo = Math.max(...widths);
  let hi = total - 1e-3;
  for (let pass = 0; pass < 30; pass++) {
    const mid = (lo + hi) / 2;
    if (greedy(words, widths, space, mid).length <= count) hi = mid;
    else lo = mid;
  }
  const wrapped = greedy(words, widths, space, hi);
  if (wrapped.length !== count) return null;
  const lines = wrapped.map((l) => l.words.join(" "));
  return (await fits(lines)) ? { lines } : null;
}

function applyEdits(source, edits) {
  const sorted = [...edits].sort((a, b) => a.start - b.start || a.end - b.end);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].start < sorted[i - 1].end) throw new Error("overlapping edits");
  }
  let out = source;
  for (const e of sorted.reverse()) out = out.slice(0, e.start) + e.text + out.slice(e.end);
  return out;
}

/**
 * Apply a plan to a document. `widths` is the measured state of the document
 * before the edit, when the caller already has it. Returns the new source with
 * its measured blocks and a report; `problems` lists everything refused, and
 * `refused` is set when nothing was changed.
 */
export async function applyPlan(original, plan, { widths, fontEnv, log = () => {} } = {}) {
  const before = parseSvg(original);
  const oldBlocks = textBlocks(before);
  const canvas = canvasOf(before);
  const report = { text: [], colors: [], set: [], replaced: 0, synced: [], font: null };
  const problems = [];

  // The faces are rebuilt before anything is measured, so a new line is
  // measured in Inter and not in whatever the renderer falls back to. They end
  // up covering the common repertoire as well (see COMMON_TEXT).
  const newText = Object.values(plan.text || {}).flatMap((value) => (Array.isArray(value) ? value : [value]));
  const wanted = [COMMON_TEXT, ...newText];
  let faces = null;
  let fontCss = fontCssOf(original);
  if (fontEnv) {
    const { missing } = missingGlyphs(original, oldBlocks, fontEnv, wanted);
    if (missing.size) {
      faces = rebuildFaces(fontEnv, textCharacters(oldBlocks, wanted));
      fontCss = fontCssOf(spliceFaces(original, faces));
      // What the diagram gained beyond the repertoire, for the log.
      const extra = [...missing].filter((ch) => !COMMON_TEXT.includes(ch)).sort().join("");
      report.font = { characters: textCharacters(oldBlocks, wanted).size, extra, regularBytes: faces[400].bytes, boldBytes: faces[700].bytes };
      log(`embedded font rebuilt for ${report.font.characters} characters${extra ? `, adding ${JSON.stringify(extra)}` : ""}`);
    }
  }
  if (widths) {
    oldBlocks.forEach((block, i) => {
      block.maxWidth = widths[i]?.maxWidth ?? 0;
      block.lines.forEach((line, j) => (line.width = widths[i]?.lines[j] ?? 0));
    });
  } else {
    await measureBlocks(original, oldBlocks);
  }
  const byId = new Map(oldBlocks.map((b) => [b.id, b]));
  const budgets = new Map(oldBlocks.map((b) => [b.id, budgetOf(b, canvas)]));
  const edits = [];

  for (const [id, value] of Object.entries(plan.text || {})) {
    const block = byId.get(id);
    if (!block) {
      problems.push(`text ${id}: no such text block`);
      continue;
    }
    const style = block.lines[0];
    const budget = budgets.get(id);
    let lines = Array.isArray(value) ? value.map((v) => String(v)) : null;
    if (!lines) {
      const text = String(value).replace(/\s+/g, " ").trim();
      const wrapped = await wrapText(fontCss, style, text, block.lines.length, budget);
      if (!wrapped) {
        const one = await measureOne(fontCss, style, text);
        problems.push(`text ${id}: "${text}" does not fit ${block.lines.length} line(s) of ${budget.toFixed(0)} (one line is ${one.toFixed(0)} wide)`);
        continue;
      }
      lines = wrapped.lines;
    }
    if (lines.length > block.lines.length) {
      problems.push(`text ${id}: ${lines.length} lines, where the block has ${block.lines.length}`);
      continue;
    }
    // A rewording keeps every number. One that does not is a changed fact,
    // and has to say so in `notes.numbers`.
    const was = numbersIn(block.lines.map((line) => line.text).join(" "));
    const now = numbersIn(lines.join(" "));
    if (!plan.notes?.numbers && was.join("|") !== now.join("|")) {
      const lost = was.filter((n) => !now.includes(n));
      const gained = now.filter((n) => !was.includes(n));
      problems.push(`text ${id}: the numbers changed${lost.length ? `, ${lost.join(", ")} dropped` : ""}${gained.length ? `, ${gained.join(", ")} added` : ""}. Keep every number as it is, or set notes.numbers to say why they change`);
      continue;
    }
    block.lines.forEach((line, i) => {
      const node = firstTextNode(line.el);
      if (i < lines.length) {
        if (line.text === lines[i] || !node) return;
        edits.push({ start: node.start, end: node.end, text: xmlText(lines[i]) });
        report.text.push({ id: line.id || `${id}.${i + 1}`, from: line.text, to: lines[i] });
      } else if (line.text) {
        // Fewer lines than before: a spare line goes away with the whitespace
        // in front of it.
        let start = line.el.start;
        while (start > 0 && /\s/.test(original[start - 1])) start--;
        edits.push({ start, end: line.el.end, text: "" });
        report.text.push({ id: `${id}.${i + 1}`, from: line.text, to: "(removed)" });
      }
    });
  }

  for (const [id, attrs] of Object.entries(plan.set || {})) {
    const block = byId.get(id);
    if (!block) {
      problems.push(`set ${id}: no such text block`);
      continue;
    }
    for (const line of block.lines) {
      for (const [name, value] of Object.entries(attrs)) {
        const attr = line.el.attrs.get(name);
        if (attr) edits.push({ start: attr.valueStart, end: attr.valueEnd, text: xmlAttr(value, attr.quote) });
        else {
          const at = line.el.openEnd - (line.el.selfClosing ? 2 : 1);
          edits.push({ start: at, end: at, text: ` ${name}="${xmlAttr(value)}"` });
        }
      }
    }
    report.set.push({ id, attrs });
  }

  // The accessible name follows the visible heading when the heading was
  // reworded and nothing set the name explicitly.
  const metaBefore = metaOf(before);
  const headings = oldBlocks.filter((b) => b.parentClass === "composition-text");
  for (const [key, index] of [["title", 0], ["desc", 1]]) {
    const block = headings[index];
    const value = plan.text?.[block?.id];
    if (!block || value === undefined || plan.meta?.[key]) continue;
    const now = Array.isArray(value) ? String(value[0]) : String(value).split(/\s+/).slice(0, 40).join(" ");
    const was = block.lines[0]?.text;
    if (!was || metaBefore[key] !== was) continue;
    edits.push(...metaEdits(before, key, now));
    report.synced.push(key);
  }
  for (const [key, value] of Object.entries(plan.meta || {})) {
    try {
      edits.push(...metaEdits(before, key, String(value)));
    } catch (error) {
      problems.push(`meta ${key}: ${error.message}`);
    }
  }

  let source = applyEdits(original, edits);

  for (const { find, with: replacement } of plan.replace || []) {
    const count = source.split(find).length - 1;
    if (count !== 1) {
      problems.push(`replace: ${count === 0 ? "not found" : `found ${count} times`}: ${find.slice(0, 70)}`);
      continue;
    }
    source = source.replace(find, () => replacement);
    report.replaced++;
  }

  // The harmonisation is on unless the plan turns it off (`"zinc": false`);
  // `colors` adds to it and wins where both name a colour.
  const auto = plan.zinc === false ? {} : zincMap(source);
  const explicit = plan.colors || {};
  const colors = { ...auto, ...explicit };
  if (Object.keys(colors).length) {
    const replaced = replaceColors(source, colors);
    source = replaced.source;
    for (const [from, to] of Object.entries(colors)) {
      const key = colorKey(from);
      if (!replaced.hits[key]) {
        // A harmonisation key may have nothing to change. A key someone wrote has to hit.
        if (!(from in auto) || from in explicit) problems.push(`color ${key}: not used in this diagram`);
        continue;
      }
      report.colors.push({ from: key, to, count: replaced.hits[key], ...(from in auto && !(from in explicit) ? { zinc: true } : {}) });
    }
  }

  const refuse = (messages) => ({ source: original, blocks: oldBlocks, report, problems: messages, refused: true });
  if (problems.length) return refuse(problems);

  if (faces) source = spliceFaces(source, faces);
  let after;
  try {
    after = parseSvg(source);
  } catch (error) {
    return refuse([`the edit left the file malformed: ${error.message}`]);
  }
  const blocks = textBlocks(after);
  await measureBlocks(source, blocks);
  const overflow = [];
  for (const block of blocks) {
    if (plan.text?.[block.id] === undefined) continue;
    const budget = budgets.get(block.id);
    for (const line of block.lines) {
      if (line.width > budget + 0.75) overflow.push(`${block.id} "${line.text}": ${line.width.toFixed(0)} wide, the block allows ${budget.toFixed(0)}`);
    }
  }
  if (overflow.length) return refuse([...overflow, "shorten the line or break it differently"]);
  // What each block allowed before the edit, for a report that shows it.
  return { source, blocks, report, problems, refused: false, budgets };
}

/** Edits that set the root title, description or aria-label. */
function metaEdits(doc, key, value) {
  if (key === "ariaLabel") {
    const attr = canvasOf(doc).svg.attrs.get("aria-label");
    return attr ? [{ start: attr.valueStart, end: attr.valueEnd, text: xmlAttr(value, attr.quote) }] : [];
  }
  const el = key === "title" ? doc.els.find((e) => e.name === "title" && !inDefs(e)) : doc.els.find((e) => e.name === "desc" && !inDefs(e));
  const node = el?.textNodes[0];
  if (!node) throw new Error(`the document has no <${key === "title" ? "title" : "desc"}>`);
  const edits = [{ start: node.start, end: node.end, text: xmlText(value) }];
  // The accessible name mirrors the title.
  const aria = canvasOf(doc).svg.attrs.get("aria-label");
  if (key === "title" && aria && layoutText(aria.value) === layoutText(doc.source.slice(node.start, node.end))) {
    edits.push({ start: aria.valueStart, end: aria.valueEnd, text: xmlAttr(value, aria.quote) });
  }
  return edits;
}

/* ------------------------------------------------------------ import test */

/** The members of a zip archive, by name. */
export function readZip(buffer) {
  const files = new Map();
  let eocd = -1;
  for (let i = buffer.length - 22; i >= 0; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("not a zip archive");
  const count = buffer.readUInt16LE(eocd + 10);
  let at = buffer.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n++) {
    const method = buffer.readUInt16LE(at + 10);
    const compressed = buffer.readUInt32LE(at + 20);
    const size = buffer.readUInt32LE(at + 24);
    const len = buffer.readUInt16LE(at + 28);
    const extra = buffer.readUInt16LE(at + 30);
    const comment = buffer.readUInt16LE(at + 32);
    const local = buffer.readUInt32LE(at + 42);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const raw = buffer.subarray(start, start + compressed);
    files.set(buffer.toString("utf8", at + 46, at + 46 + len), method === 0 ? raw : inflateRawSync(raw, { finishFlush: 1 }));
    at += 46 + len + extra + comment;
  }
  return files;
}

export const pngSize = (buffer) => ({ width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) });

/** Fit `width`×`height` inside a box, keeping the aspect ratio. */
export function fitBox(width, height, box) {
  const scale = Math.min(box.w / width, box.h / height);
  const w = width * scale;
  const h = height * scale;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

/** Install the two document libraries into the staging directory, once. */
export function ensureDocDeps(stageDir, log = () => {}) {
  const req = createRequire(join(stageDir, "package.json"));
  const installed = () => {
    try {
      req.resolve("pptxgenjs");
      req.resolve("docx");
      return true;
    } catch {
      return false;
    }
  };
  if (installed()) return req;
  mkdirSync(stageDir, { recursive: true });
  log("installing pptxgenjs and docx into the staging directory (first import test only)");
  const run = spawnSync("npm", ["install", "--prefix", stageDir, "--no-audit", "--no-fund", "--ignore-scripts", "--no-package-lock", "--no-save", "pptxgenjs", "docx"], {
    stdio: ["ignore", "ignore", "pipe"],
  });
  if (run.status !== 0 || !installed()) throw new Error(`could not install the document libraries: ${run.stderr?.toString().slice(0, 200)}`);
  return req;
}

/**
 * Place a rendered diagram in a real slide and a real page, the way the
 * document skills do, then check the files that came out. `title` heads the
 * slide and the page, `alt` describes the picture (the title when omitted).
 */
export async function importTest({ png, title, alt, outDir, stageDir, log = () => {} }) {
  const req = ensureDocDeps(stageDir, log);
  const { width, height } = pngSize(png);
  const description = alt || title;
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const pngPath = join(outDir, "diagram.png");
  const pptxPath = join(outDir, "deck.pptx");
  const docxPath = join(outDir, "page.docx");
  writeFileSync(pngPath, png);

  const pptxgen = req("pptxgenjs");
  const presentation = new pptxgen();
  // 13.333 by 7.5 inches. (pptxgenjs' LAYOUT_16x9 is only 10 inches wide.)
  presentation.layout = "LAYOUT_WIDE";
  const slide = presentation.addSlide();
  slide.addText(title, { x: 0.6, y: 0.5, w: 12.13, h: 0.8, fontSize: 24, bold: true, color: "09090B" });
  slide.addImage({ path: pngPath, ...fitBox(width, height, { x: 0.6, y: 1.5, w: 12.13, h: 5.23 }), altText: description });
  await presentation.writeFile({ fileName: pptxPath });

  const { Document, Packer, Paragraph, HeadingLevel, ImageRun } = req("docx");
  const onPage = fitBox(width, height, { x: 0, y: 0, w: 624, h: 780 });
  const document = new Document({
    sections: [
      {
        children: [
          new Paragraph({ text: title, heading: HeadingLevel.TITLE }),
          new Paragraph({
            children: [
              new ImageRun({
                type: "png",
                data: png,
                transformation: { width: Math.round(onPage.w), height: Math.round(onPage.h) },
                altText: { name: "diagram", title, description },
              }),
            ],
          }),
        ],
      },
    ],
  });
  writeFileSync(docxPath, await Packer.toBuffer(document));

  const problems = [];
  // A relationship's target is relative to the part that owns it, so
  // `../media/x.png` from `ppt/slides/_rels/slide1.xml.rels` is `ppt/media/x.png`.
  const ownerDir = (relsPath) => dirname(relsPath.replace(/\/_rels\//, "/").replace(/\.rels$/, ""));
  const inspect = (file, xmlPath, relsPath, label) => {
    const zip = readZip(readFileSync(file));
    const xml = zip.get(xmlPath)?.toString("utf8") || "";
    const rels = zip.get(relsPath)?.toString("utf8") || "";
    const blip = xml.match(/<a:blip[^>]*r:embed="([^"]+)"/);
    const rel = blip && rels.match(new RegExp(`<Relationship\\b[^>]*\\bId="${blip[1]}"[^>]*>`));
    const target = rel && rel[0].match(/\bTarget="([^"]+)"/)?.[1];
    const media = target ? zip.get(join(ownerDir(relsPath), target).replace(/^\.\//, "")) : null;
    if (!media) problems.push(`${label}: no picture is linked into the document`);
    else if (!media.equals(png)) problems.push(`${label}: the embedded picture is not the rendered diagram`);
    const extent = xml.match(/(?:<a:ext|<wp:extent) cx="(\d+)" cy="(\d+)"/);
    if (!extent) problems.push(`${label}: the picture has no size`);
    else if (Math.abs(Number(extent[1]) / Number(extent[2]) / (width / height) - 1) > 0.01) problems.push(`${label}: the picture is stretched`);
    if (!/descr="[^"]+"/.test(xml)) problems.push(`${label}: the picture has no alt text`);
    const types = zip.get("[Content_Types].xml")?.toString("utf8") || "";
    if (!/<Default\b(?=[^>]*\bExtension="png")(?=[^>]*image\/png)[^>]*>/.test(types)) problems.push(`${label}: png is not declared in [Content_Types].xml`);
  };
  inspect(pptxPath, "ppt/slides/slide1.xml", "ppt/slides/_rels/slide1.xml.rels", "pptx");
  inspect(docxPath, "word/document.xml", "word/_rels/document.xml.rels", "docx");

  // Quick Look (macOS) draws the first slide and the first page, which is the
  // only way to see the document without opening PowerPoint or Word.
  const renders = [];
  if (process.platform === "darwin") {
    const run = spawnSync("qlmanage", ["-t", "-s", "1600", "-o", outDir, pptxPath, docxPath], { timeout: 60_000, stdio: "ignore" });
    if (run.status === 0) {
      for (const name of ["deck.pptx.png", "page.docx.png"]) if (existsSync(join(outDir, name))) renders.push(join(outDir, name));
    }
  }
  return { pptxPath, docxPath, problems, renders };
}

/* --------------------------------------------------------------- data store */

export const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");

export function writeJsonAtomic(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(value, null, 1)}\n`);
  renameSync(tmp, path);
}

const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** Run `fn` while holding a lock directory, so parallel publishes cannot lose each other's catalog row. */
function withLock(lockDir, fn) {
  const started = Date.now();
  for (;;) {
    try {
      mkdirSync(lockDir);
      break;
    } catch {
      try {
        // A lock older than a minute belongs to a process that died.
        if (Date.now() - statSync(lockDir).mtimeMs > 60_000) {
          rmSync(lockDir, { recursive: true, force: true });
          continue;
        }
      } catch {}
      if (Date.now() - started > 30_000) throw new Error(`could not take the lock at ${lockDir}`);
      pause(100);
    }
  }
  try {
    return fn();
  } finally {
    rmSync(lockDir, { recursive: true, force: true });
  }
}

export const validId = (id) => SAFE_ID.test(String(id || ""));

/** The three files a published diagram has under data/, by kind and extension. */
const PUBLISHED_FILES = [
  ["svg", "svg"],
  ["thumbs", "webp"],
  ["designs", "json"],
];

/** What a catalog row gains from a published record, and loses when it is reverted. */
export const PUBLISHED_FIELDS = ["width", "height", "bytes", "sha256", "thumbWidth", "thumbHeight", "renderedAt", "svg", "thumb", "reviewed"];

/**
 * The store: the fetch cache (read only), the staging directory and the
 * versioned layer under data/.
 */
export function openStore({ cacheDir, stageDir, dataDir }) {
  const cacheLayer = join(cacheDir, "svg-diagrams");
  const readCatalog = (dir) => {
    const path = join(dir, "catalog.json");
    if (!existsSync(path)) return null;
    try {
      return JSON.parse(readFileSync(path, "utf8"));
    } catch {
      return null;
    }
  };
  const idsIn = (dir) => {
    const svgDir = join(dir, "svg");
    return existsSync(svgDir) ? readdirSync(svgDir).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)) : [];
  };
  const stagePath = (id) => join(stageDir, "svg", `${id}.svg`);
  const pristinePath = (id) => join(stageDir, "pristine", `${id}.svg`);
  const dataPath = (id, kind, ext) => join(dataDir, kind, `${id}.${ext}`);

  const store = {
    cacheLayer,
    stageDir,
    dataDir,
    /** Every known id: the data catalog, the cache catalog, and both svg directories. */
    ids() {
      const names = new Set();
      for (const dir of [dataDir, cacheLayer]) {
        for (const row of readCatalog(dir)?.designs || []) if (validId(row.id)) names.add(row.id);
        for (const id of idsIn(dir)) names.add(id);
      }
      return [...names].sort();
    },
    publishedIds: () => idsIn(dataDir),
    cachedIds: () => idsIn(cacheLayer),
    isStaged: (id) => existsSync(stagePath(id)),
    rowOf(id) {
      for (const dir of [dataDir, cacheLayer]) {
        const row = readCatalog(dir)?.designs?.find((d) => d.id === id);
        if (row) return row;
      }
      return null;
    },
    /**
     * Open a diagram for work. The first open copies it into the staging
     * directory from data/, or from the fetch cache when it has never been
     * reviewed, and keeps that first copy as the pristine reference.
     */
    open(id) {
      if (!validId(id)) throw new Error(`"${id}" is not a diagram id`);
      const staged = existsSync(stagePath(id));
      if (!staged) {
        const origin = existsSync(dataPath(id, "svg", "svg")) ? dataPath(id, "svg", "svg") : join(cacheLayer, "svg", `${id}.svg`);
        if (!existsSync(origin)) throw new Error(`no diagram named "${id}" in data/svg-diagrams or the fetch cache`);
        mkdirSync(dirname(stagePath(id)), { recursive: true });
        mkdirSync(dirname(pristinePath(id)), { recursive: true });
        copyFileSync(origin, stagePath(id));
        copyFileSync(origin, pristinePath(id));
        // The fetcher's own record travels with it: when it was rendered, and
        // what it hashed at the time.
        const upstream = join(cacheLayer, "designs", `${id}.json`);
        if (existsSync(upstream)) copyFileSync(upstream, join(stageDir, "pristine", `${id}.json`));
      }
      return {
        source: readFileSync(stagePath(id), "utf8"),
        pristine: existsSync(pristinePath(id)) ? readFileSync(pristinePath(id), "utf8") : null,
        staged,
      };
    },
    save(id, source) {
      mkdirSync(dirname(stagePath(id)), { recursive: true });
      writeFileSync(stagePath(id), source);
    },
    revert(id) {
      rmSync(stagePath(id), { force: true });
      rmSync(pristinePath(id), { force: true });
      rmSync(join(stageDir, "pristine", `${id}.json`), { force: true });
      rmSync(join(stageDir, "review", id), { recursive: true, force: true });
      rmSync(join(stageDir, "audit", `${id}.json`), { force: true });
      // The published copy goes too, so the next open starts from the fetch
      // cache and the catalog row is an index entry again.
      for (const [kind, ext] of PUBLISHED_FILES) rmSync(dataPath(id, kind, ext), { force: true });
      withLock(join(dataDir, ".catalog.lock"), () => {
        const catalog = readCatalog(dataDir);
        const row = catalog?.designs?.find((d) => d.id === id);
        if (!row) return;
        for (const field of PUBLISHED_FIELDS) delete row[field];
        store.recount(catalog);
        writeJsonAtomic(join(dataDir, "catalog.json"), catalog);
      });
    },

    /** Copy a reviewed diagram, its thumbnail and its record into data/, and update the catalog row. */
    publish(id, { source, thumb, summary, changes, proof }) {
      const buffer = Buffer.from(source);
      const row = store.rowOf(id);
      const pristine = existsSync(pristinePath(id)) ? readFileSync(pristinePath(id)) : null;
      const edited = !!pristine && !pristine.equals(buffer);
      const upstreamRecord = join(stageDir, "pristine", `${id}.json`);
      const upstream = existsSync(upstreamRecord) ? JSON.parse(readFileSync(upstreamRecord, "utf8")) : {};
      const { width, height } = canvasOf(parseSvg(source));
      for (const kind of ["svg", "thumbs", "designs"]) mkdirSync(join(dataDir, kind), { recursive: true });
      writeFileSync(dataPath(id, "svg", "svg"), buffer);
      writeFileSync(dataPath(id, "thumbs", "webp"), thumb.data);
      const record = {
        id,
        title: row?.title || id,
        description: row?.description || "",
        usageNote: row?.usageNote || "",
        categories: row?.categories || [],
        width,
        height,
        bytes: buffer.length,
        sha256: sha256(buffer),
        thumbWidth: thumb.info.width,
        thumbHeight: thumb.info.height,
        // What the fetcher rendered, before any edit here.
        upstream: pristine ? { sha256: sha256(pristine), bytes: pristine.length, renderedAt: upstream.renderedAt ?? null } : null,
        review: {
          status: edited || !pristine ? "reviewed" : "unchanged",
          at: new Date().toISOString(),
          summary: summary || "",
          changes: changes || {},
          // That the diagram was placed in a real slide and a real page.
          import: proof || null,
        },
      };
      writeJsonAtomic(dataPath(id, "designs", "json"), record);
      withLock(join(dataDir, ".catalog.lock"), () => {
        const catalog = readCatalog(dataDir) || { updatedAt: null, source: null, categories: [], total: 0, baked: 0, designs: [] };
        let target = catalog.designs.find((d) => d.id === id);
        if (!target) catalog.designs.push((target = { id }));
        Object.assign(target, store.rowFromRecord(record));
        store.recount(catalog);
        writeJsonAtomic(join(dataDir, "catalog.json"), catalog);
      });
      return record;
    },
    /** The catalog row a record adds up to, without its review notes. */
    rowFromRecord(record) {
      const { review, upstream, ...flat } = record;
      return { ...flat, svg: `svg/${record.id}.svg`, thumb: `thumbs/${record.id}.webp`, reviewed: review.status !== "imported" };
    },
    /** Recompute the totals of a catalog from its rows. */
    recount(catalog) {
      const baked = catalog.designs.filter((d) => d.svg);
      catalog.baked = baked.length;
      catalog.total = catalog.designs.length;
      for (const c of catalog.categories || []) {
        c.total = catalog.designs.filter((d) => (d.categories || []).includes(c.id)).length;
        c.baked = baked.filter((d) => (d.categories || []).includes(c.id)).length;
      }
    },
    readCatalog: (dir) => readCatalog(dir),
    writeCatalog: (dir, catalog) => writeJsonAtomic(join(dir, "catalog.json"), catalog),
  };
  return store;
}
