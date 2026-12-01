// Bakes the non-Lucide icon packs into plain JSON at build time so the
// /components/icons browser renders them offline without shipping React or
// each package's module graph. Output lives at <out>/icons/<pack>.json,
// outside starter/, so the starter ZIP does not grow by the icon payload.
//
// File shape: { id, version, viewBox, variants: { <variantId>: [[kebabName, innerSvg], ...] } }
// innerSvg is the markup inside <svg>; the page supplies the outer element
// (viewBox, fill/stroke defaults) from scripts/lib/icon-packs.mjs.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ICON_PACKS } from "../scripts/lib/icon-packs.mjs";

const kebab = (name) =>
  name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z])([A-Z][a-z])/g, "$1-$2").toLowerCase();
const attrName = (k) => k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const attrValue = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;");

// Serialise [tag, attrs] node arrays (Tabler, Hugeicons). `drop` removes
// attributes the outer <svg> already sets, so the page's stroke-width slider
// is not overridden by a per-path value.
function nodesToSvg(nodes, drop = {}) {
  return nodes.map(([tag, attrs = {}]) => {
    const parts = [];
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "key") continue;
      const name = attrName(k);
      if (drop[name] !== undefined && String(drop[name]) === String(v)) continue;
      parts.push(`${name}="${attrValue(v)}"`);
    }
    return `<${tag}${parts.length ? " " + parts.join(" ") : ""}/>`;
  }).join("");
}

// Inner markup of a server-rendered React icon.
function innerOf(markup) {
  return markup
    .replace(/^<svg[^>]*>/, "")
    .replace(/<\/svg>$/, "")
    // Phosphor draws a transparent 256x256 hit box first; it adds nothing offline.
    .replace(/<rect width="256" height="256" fill="none"><\/rect>/, "")
    .replace(/><\/(path|circle|rect|line|polyline|polygon|ellipse)>/g, "/>");
}

const sorted = (rows) => rows.sort((a, b) => a[0].localeCompare(b[0], "en"));

async function tabler(modules) {
  const dir = join(modules, "@tabler", "icons");
  const outline = JSON.parse(await readFile(join(dir, "tabler-nodes-outline.json"), "utf8"));
  const filled = JSON.parse(await readFile(join(dir, "tabler-nodes-filled.json"), "utf8"));
  return {
    outline: sorted(Object.entries(outline).map(([name, nodes]) => [name, nodesToSvg(nodes)])),
    filled: sorted(Object.entries(filled).map(([name, nodes]) => [name, nodesToSvg(nodes)])),
  };
}

async function hugeicons() {
  const mod = await import("@hugeicons/core-free-icons");
  // Every icon is exported under several aliases; keep one canonical
  // `<Name>Icon` export per distinct array.
  const seen = new Set();
  const rows = [];
  const drop = { stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round" };
  for (const name of Object.keys(mod).sort()) {
    const nodes = mod[name];
    if (!name.endsWith("Icon") || !Array.isArray(nodes) || seen.has(nodes)) continue;
    seen.add(nodes);
    rows.push([kebab(name.slice(0, -4)), nodesToSvg(nodes, drop)]);
  }
  return { stroke: sorted(rows) };
}

// React packages: render each forwardRef component once per variant.
function renderComponents(mod, { pickName, props }) {
  const byComponent = new Map();
  for (const name of Object.keys(mod)) {
    const value = mod[name];
    if (!value || typeof value !== "object" || !value.$$typeof) continue;
    const canonical = pickName(name);
    if (!canonical) continue;
    const prev = byComponent.get(value);
    // Prefer the shortest alias (Phosphor exports both `House` and `HouseIcon`).
    if (!prev || canonical.length < prev.length) byComponent.set(value, canonical);
  }
  const out = {};
  for (const [variant, extra] of Object.entries(props)) {
    const rows = [];
    for (const [component, name] of byComponent) {
      let markup;
      try {
        markup = renderToStaticMarkup(createElement(component, extra));
      } catch {
        continue;
      }
      if (!markup.startsWith("<svg")) continue;
      rows.push([kebab(name), innerOf(markup)]);
    }
    out[variant] = sorted(rows);
  }
  return out;
}

async function phosphor() {
  const mod = await import("@phosphor-icons/react");
  return renderComponents(mod, {
    pickName: (name) => (/^[A-Z]/.test(name) && !/^(Icon|IconBase|IconContext|SSRBase)$/.test(name) ? name.replace(/Icon$/, "") || null : null),
    props: { regular: { weight: "regular" }, fill: { weight: "fill" } },
  });
}

async function radix() {
  const mod = await import("@radix-ui/react-icons");
  return renderComponents(mod, {
    pickName: (name) => (name.endsWith("Icon") ? name.slice(0, -4) : null),
    props: { default: {} },
  });
}

const BUILDERS = { tabler, hugeicons, phosphor, radix };

export async function stageIconPacks(out, modules, write) {
  const summary = {};
  for (const pack of ICON_PACKS) {
    if (!pack.file) continue;
    const variants = await BUILDERS[pack.id](modules);
    for (const v of pack.variants) {
      if (!variants[v.id]?.length) throw new Error(`Icon pack ${pack.id} produced no ${v.id} icons`);
    }
    const version = JSON.parse(await readFile(join(modules, pack.pkg, "package.json"), "utf8")).version;
    await write(join(out, pack.file), JSON.stringify({ id: pack.id, version, viewBox: pack.viewBox, variants }));
    summary[pack.id] = { file: pack.file, version, counts: Object.fromEntries(Object.entries(variants).map(([k, rows]) => [k, rows.length])) };
  }
  console.log(`Baked icon packs: ${Object.entries(summary).map(([id, s]) => `${id} ${Object.values(s.counts).join("+")}`).join(", ")}`);
  return summary;
}
