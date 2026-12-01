// shadcn/ui live previews: every component in the pinned radix-vega registry
// snapshot (frontend/vendor/shadcn/, refreshed by scripts/fetch-shadcn.mjs),
// rendered from the same docs example ui.shadcn.com/docs/components shows.
//
// Each group carries one variant per docs example (sidebar has four) plus a
// `component` variant whose source is the ui file itself. An example whose
// imports do not resolve offline (the AI SDK, docs-site internals) or that
// fetches at runtime ships source-only with a notice page, never a broken
// frame. Rule 1: remote images become a local placeholder at build time.

import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { build } from "esbuild";
import { previewHtml } from "../scripts/lib/frontend.mjs";
import { sha256, validSlug } from "../scripts/lib/frontend-paths.mjs";
import { sanitizeDemoCode } from "./kit-previews.mjs";
import { shadcnThemeCss } from "./shadcn-theme.mjs";

const NEEDS_NETWORK = /\bfetch\(|XMLHttpRequest|new WebSocket|<iframe\b/;
// Upstream names that a slug cannot spell.
const NAMES = { "input-otp": "Input OTP", "alert-dialog": "Alert Dialog", "hover-card": "Hover Card" };
const humanize = (slug) => NAMES[slug] ?? slug.split("-").map((part) => part[0].toUpperCase() + part.slice(1)).join(" ");
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function resolveCandidate(base) {
  for (const ext of ["", ".tsx", ".ts"]) if (existsSync(base + ext)) return base + ext;
  return null;
}

function aliasPlugin(stage, here, modules) {
  return {
    name: "shadcn-registry-alias",
    setup(build) {
      build.onResolve({ filter: /^@\/app\/\(create\)\/components\/icon-placeholder$/ }, () => ({
        path: join(here, "reui-icon-placeholder.tsx"),
      }));
      // chart-example reads the docs site's style picker; the default style is vega.
      build.onResolve({ filter: /^@\/app\/\(create\)\/lib\/search-params$/ }, () => ({
        path: "search-params", namespace: "shadcn-shim",
      }));
      build.onLoad({ filter: /^search-params$/, namespace: "shadcn-shim" }, () => ({
        contents: 'export function useDesignSystemSearchParams() { return [{ style: "vega" }, () => {}]; }',
        loader: "js",
      }));
      // The docs examples use Next's Link and Image; plain elements render the same offline.
      build.onResolve({ filter: /^next\/(?:link|image)$/ }, (args) => ({ path: args.path, namespace: "shadcn-shim" }));
      build.onLoad({ filter: /^next\/link$/, namespace: "shadcn-shim" }, () => ({ loader: "js", resolveDir: modules,
        contents: 'import { createElement } from "react"; export default function Link({ href, prefetch, replace, scroll, ...props }) { return createElement("a", { href: typeof href === "string" ? href : "#", ...props }); }' }));
      build.onLoad({ filter: /^next\/image$/, namespace: "shadcn-shim" }, () => ({ loader: "js", resolveDir: modules,
        contents: 'import { createElement } from "react"; export default function Image({ fill, priority, quality, placeholder, blurDataURL, loader, unoptimized, style, ...props }) { return createElement("img", { ...props, style: fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style }); }' }));
      build.onResolve({ filter: /^next-themes$/ }, () => ({ path: join(here, "reui-next-themes.mjs") }));
      build.onResolve({ filter: /^@\/registry\/radix-vega\// }, (args) => {
        const path = resolveCandidate(join(stage, args.path.slice(2)));
        return path ? { path } : { errors: [{ text: `Unresolved registry import ${args.path}` }] };
      });
      build.onResolve({ filter: /^@\// }, (args) => ({ errors: [{ text: `Docs-site import ${args.path}` }] }));
    },
  };
}

function unavailableHtml(title, reason) {
  return `<!doctype html>
<html lang="en" data-preview="ready">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>html{color-scheme:light}body{margin:0;font:14px/1.5 system-ui,sans-serif;color:#3f3f46;background:#fafafa}
#preview-root{display:grid;place-items:center;min-height:240px;padding:24px;text-align:center}
strong{display:block;color:#18181b;font-size:15px;margin-bottom:4px}</style></head>
<body><div id="preview-root"><p><strong>${esc(title)}</strong>Live preview unavailable offline: ${esc(reason)}.<br>The React source is below.</p></div></body>
</html>
`;
}

export async function buildShadcnRegistry({ scratch, out, here, modules, vendor, bundle, write, readJson, tailwind }) {
  const dir = join(vendor, "shadcn");
  if (!existsSync(join(dir, "checksums.json"))) {
    console.log("shadcn registry snapshot missing; run `npm run shadcn`");
    return { groups: [], packages: new Set() };
  }
  for (const { file, sha256: expected } of await readJson(join(dir, "checksums.json"))) {
    if (!/^[a-z0-9-]+\.json$/.test(file) || sha256(await readFile(join(dir, file))) !== expected) {
      throw new Error(`shadcn registry checksum mismatch: ${file}`);
    }
  }
  const index = await readJson(join(dir, "index.json"));
  const stage = join(scratch, "shadcn-registry");
  const sources = new Map();
  for (const { name } of index.items) {
    if (!validSlug(name)) throw new Error(`Invalid shadcn registry item: ${name}`);
    const item = await readJson(join(dir, `${name}.json`));
    for (const { path, content } of item.files ?? []) {
      await write(join(stage, path), sanitizeDemoCode(content));
      sources.set(name, { path, content });
    }
  }

  // One module per example. Probe each alone so one unresolvable example
  // does not take the shared bundle down with it.
  const plugin = aliasPlugin(stage, here, modules);
  const entries = {};
  const unavailable = new Map();
  for (const name of index.examples) {
    const { path, content } = sources.get(name);
    const entry = join(scratch, "shadcn-entries", `${name}.mjs`);
    await write(entry, `import Demo from ${JSON.stringify(join(stage, path))};
import { mount } from ${JSON.stringify(join(here, "shadcn-preview-root.mjs"))};
mount(Demo);
`);
    if (NEEDS_NETWORK.test(content)) {
      unavailable.set(name, "the example loads remote data");
      continue;
    }
    try {
      await build({ absWorkingDir: scratch, entryPoints: [entry], nodePaths: [modules], bundle: true, write: false,
        format: "esm", platform: "browser", jsx: "automatic", logLevel: "silent", plugins: [plugin] });
      entries[name] = entry;
    } catch (error) {
      const text = error.errors?.[0]?.text ?? error.message;
      const pkg = /Could not resolve "([^"]+)"/.exec(text)?.[1];
      unavailable.set(name, pkg ? `it needs the ${pkg} package` : /Docs-site import/.test(text) ? "it depends on ui.shadcn.com site internals" : text);
    }
  }
  const root = join(out, "tailwind", "shadcn");
  const packages = Object.keys(entries).length
    ? await bundle(scratch, entries, join(root, "modules"), { plugins: [plugin], jsxImportSource: "react" })
    : new Set();

  const css = join(scratch, "shadcn-registry.css");
  await write(css, `@import "${join(modules, "tailwindcss", "index.css")}" source(none);
@import "${join(modules, "tw-animate-css", "dist", "tw-animate.css")}";
@import "${join(vendor, "shadcn-tailwind.css")}";
@source "${stage}";
@source "${join(here, "reui-icon-placeholder.tsx")}";
@source "${join(here, "shadcn-preview-root.mjs")}";
${await shadcnThemeCss(vendor)}${await readFile(join(here, "preview.css"), "utf8")}
`);
  tailwind(css, join(root, "shadcn.css"));

  const groups = [];
  for (const slug of index.components) {
    // `form` is listed in the registry with no files (the docs moved it to Field).
    if (!sources.has(slug)) continue;
    const examples = index.examples.filter((name) => name === `${slug}-example` ||
      (slug === "sidebar" && /^sidebar-[a-z]+-example$/.test(name)));
    const variants = [];
    for (const name of examples) {
      const id = name === `${slug}-example` ? "example" : name.slice(slug.length + 1, -"-example".length);
      const base = `tailwind/shadcn/${slug}/${id}`;
      const html = entries[name]
        ? previewHtml(`../modules/${name}.mjs`, "../shadcn.css")
        : unavailableHtml(`${humanize(slug)} ${id}`, unavailable.get(name));
      await write(join(out, `${base}.html`), html);
      await write(join(out, `${base}.tsx`), sources.get(name).content);
      variants.push({ id, preview: `${base}.html`, source: `${base}.tsx`, live: Boolean(entries[name]) });
    }
    // The component's own source, framed with its first example (or a notice).
    const preview = variants[0]?.preview ?? `tailwind/shadcn/${slug}/component.html`;
    if (!variants.length) await write(join(out, preview), unavailableHtml(humanize(slug), "the shadcn registry ships no docs example for it"));
    await write(join(out, `tailwind/shadcn/${slug}/component.tsx`), sources.get(slug).content);
    variants.push({ id: "component", preview, source: `tailwind/shadcn/${slug}/component.tsx`, live: variants[0]?.live ?? false });
    groups.push({ slug, name: humanize(slug), variants });
  }
  groups.sort((a, b) => a.name.localeCompare(b.name));
  const skipped = [...unavailable].map(([name, reason]) => `${name} (${reason})`);
  console.log(`Compiled ${Object.keys(entries).length} shadcn/ui example previews for ${groups.length} components` +
    (skipped.length ? `; source-only: ${skipped.join(", ")}` : ""));
  return { groups, packages };
}
