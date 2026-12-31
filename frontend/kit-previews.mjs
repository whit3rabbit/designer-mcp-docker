// UI kit live demos. Each kit spec finds its upstream demos in the baked
// checkout (bake/uikits/<kit>/), stages sanitized copies into the scratch
// tree, and names the npm packages they run against (pinned exactly in
// frontend/package.json). One module per item mounts all of that item's
// demos in order; ?demo=<id> narrows the page client side.
//
// Rule 1 applies at build time: upstream demos point at CDN images and mock
// APIs. Images become a local placeholder, a mock upload endpoint goes
// empty, and a demo that fetches data or loads a remote script is skipped and
// recorded instead of shipping a broken request. So is a demo whose imports
// do not resolve (docs-site internals, packages not installed).

import { createHash } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { mkdir, readFile, readdir, stat } from "node:fs/promises";
import { basename, dirname, join, relative } from "node:path";
import { build, transform } from "esbuild";
import {
  parse as parseVueSfc,
  compileScript as compileVueScript,
  compileTemplate as compileVueTemplate,
} from "@vue/compiler-sfc";
import { compile as compileSvelte, compileModule as compileSvelteModule } from "svelte/compiler";
import { validSlug } from "../scripts/lib/frontend-paths.mjs";
import { shadcnThemeCss } from "./shadcn-theme.mjs";

// No quote characters, so it drops into ', " and ` strings alike.
const OFFLINE_IMAGE_SVG =
  "data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 160 100%27%3E%3Crect width=%27160%27 height=%27100%27 fill=%27%23e5e7eb%27/%3E%3Cpath d=%27M20 82l34-36 24 24 16-14 46 26z%27 fill=%27%23cbd5e1%27/%3E%3Ccircle cx=%27118%27 cy=%2730%27 r=%2710%27 fill=%27%23cbd5e1%27/%3E%3C/svg%3E";
const IMAGE_HOSTS = [
  "(?:gw|zos|os|mdn)\\.alipayobjects\\.com", "(?:images|plus)\\.unsplash\\.com", "cdn\\.simpleicons\\.org", "placehold\\.co", "api\\.dicebear\\.com",
  "user-images\\.githubusercontent\\.com", "xsgames\\.co", "randomuser\\.me", "primefaces\\.org",
  "mui\\.com/static", "pbs\\.twimg\\.com", "(?:www\\.)?gravatar\\.com", "avatars\\.githubusercontent\\.com", "picsum\\.photos",
  "i\\.ytimg\\.com", "pi\\.tedcdn\\.com", "avatar\\.vercel\\.sh",
  "(?:[a-z0-9-]+\\.)*cosmos\\.so", "i\\.scdn\\.co", "bit\\.ly", "i\\.pravatar\\.cc", "uploads-ssl\\.webflow\\.com",
].join("|");
const IMAGE_TEMPLATE = new RegExp(`\`https?://(?:${IMAGE_HOSTS})[^\`]*\``, "g");
const IMAGE_URL = new RegExp(`https?://(?:${IMAGE_HOSTS})[^"'\\s\`)]*`, "g");
// Remote video files go empty: media-src would block them anyway.
const VIDEO_URL = /https?:\/\/[^"'`\s)]+\.(?:mp4|webm|mov)(?:\?[^"'`\s)]*)?/g;
// Any remote URL that names an image file, whatever the host.
const IMAGE_EXT_URL = /https?:\/\/[^"'`\s)]+\.(?:png|jpe?g|gif|webp|avif|svg)(?:\?[^"'`\s)]*)?/g;
// Site-root image paths (MUI demos use /static/images/...), plain or as a
// template, which would hit this origin and 404.
const ROOT_IMAGE = /(["'`])\/[^"'`\s]*\.(?:png|jpe?g|gif|webp|svg|avif)\1/g;
const ROOT_IMAGE_TEMPLATE = /`\/[^`]*?\.(?:png|jpe?g|gif|webp|svg|avif)[^`]*`/g;
// createFromIconfontCN injects a script from at.alicdn.com at runtime.
// A remote embed (YouTube, maps) is a remote frame (frame-src 'none').
const NEEDS_NETWORK = /\bfetch\(|XMLHttpRequest|https?:\/\/[^"'`\s]*\/api\/|createFromIconfontCN|alicdn\.com|youtube\.com\/embed|<iframe[\s\S]{0,200}?src=\{?["'`]https?:/;

export function sanitizeDemoCode(code) {
  return String(code)
    .replace(IMAGE_TEMPLATE, JSON.stringify(OFFLINE_IMAGE_SVG))
    .replace(IMAGE_URL, OFFLINE_IMAGE_SVG)
    .replace(IMAGE_EXT_URL, OFFLINE_IMAGE_SVG)
    .replace(VIDEO_URL, "")
    .replace(ROOT_IMAGE_TEMPLATE, JSON.stringify(OFFLINE_IMAGE_SVG))
    .replace(ROOT_IMAGE, (_, q) => `${q}${OFFLINE_IMAGE_SVG}${q}`)
    .replace(/https:\/\/[a-z0-9]+\.mockapi\.io\/[^"'\s`)]*/g, "");
}

/** Bare specifier -> package name ("@scope/pkg/sub" -> "@scope/pkg"). */
const packageOf = (spec) => spec.split("/").slice(0, spec.startsWith("@") ? 2 : 1).join("/");

const SHELL_CSS = `html { color-scheme: light; -webkit-text-size-adjust: 100%; }
body { margin: 0; background: #fff; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
#preview-root { display: flow-root; }
.kit-demos { display: grid; gap: 14px; padding: 16px; }
.kit-demo { border: 1px solid #ececec; border-radius: 8px; padding: 14px 16px 18px; }
.kit-demo > h2 { margin: 0 0 12px; font-size: 13px; font-weight: 600; color: rgba(0, 0, 0, .65); }
.kit-demo-error { margin: 0; font-size: 13px; color: rgba(0, 0, 0, .55); }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
`;

/** Copy a demo folder into the scratch tree, sanitizing script files. */
async function stageDir(from, to, write, copy) {
  for (const name of await readdir(from).catch(() => [])) {
    const src = join(from, name);
    const info = await stat(src);
    if (info.isDirectory()) await stageDir(src, join(to, name), write, copy);
    else if (/\.(tsx?|jsx?|mjs|vue|svelte)$/.test(name)) await write(join(to, name), sanitizeDemoCode(await readFile(src, "utf8")));
    else await copy(src, join(to, name));
  }
}

// ---------------------------------------------------------------- kit specs
// collect(ctx, item) returns [{ id, title, file, source }] for one catalog
// item: file is the staged copy that gets bundled, source the baked path
// (relative to the kit dir) an agent reads over MCP. Order is the docs' order.

const antd = {
  kit: "antd",
  requires: ["antd"],
  root: "antd-preview-root.mjs",
  async collect({ kitDir, stage, write, copy }, item) {
    const doc = (item.docs || []).find((path) => path.endsWith("index.en-US.md"));
    if (!doc) return [];
    const componentDir = dirname(join(kitDir, doc));
    const markdown = await readFile(join(kitDir, doc), "utf8").catch(() => "");
    const staged = join(stage, item.slug, "demo");
    await stageDir(join(componentDir, "demo"), staged, write, copy);
    const demos = [];
    for (const [, id, attrs, rawTitle] of markdown.matchAll(/<code src="\.\/demo\/([a-z0-9-]+)(?:\.tsx)?"([^>]*)>([^<]*)<\/code>/g)) {
      const title = rawTitle.trim();
      // debug demos and _semantic helpers are docs-site internals, not examples.
      if (/\bdebug\b/.test(attrs) || id.startsWith("_") || !title) continue;
      const file = join(staged, `${id}.tsx`);
      if (existsSync(file) && !demos.some((d) => d.id === id)) {
        demos.push({ id, title, file, source: relative(kitDir, join(componentDir, "demo", `${id}.tsx`)) });
      }
    }
    return demos;
  },
};

const mui = {
  kit: "mui",
  requires: ["@mui/material", "@emotion/react", "@emotion/styled"],
  root: "mui-preview-root.mjs",
  async collect({ kitDir, stage, write, copy }, item) {
    const doc = (item.docs || []).find((path) => path.endsWith(".md"));
    if (!doc) return [];
    const componentDir = dirname(join(kitDir, doc));
    if (!existsSync(join(componentDir, "demos"))) return [];
    const staged = join(stage, item.slug, "demos");
    await stageDir(join(componentDir, "demos"), staged, write, copy);
    const markdown = await readFile(join(kitDir, doc), "utf8").catch(() => "");
    const demos = [];
    let heading = "";
    for (const line of markdown.split("\n")) {
      const h = line.match(/^#{2,4}\s+(.+)$/);
      if (h) heading = h[1].replace(/[`*]/g, "").trim();
      const m = line.match(/\{\{"(?:component|demo)":\s*"file:\/\/\.\/demos\/([a-z0-9-]+)\/index\.ts"/);
      if (!m || demos.some((d) => d.id === m[1])) continue;
      // index.ts wraps the demo in docs-site helpers; import the component itself.
      const index = await readFile(join(staged, m[1], "index.ts"), "utf8").catch(() => "");
      const name = index.match(/import\s+(\w+)\s+from\s+'\.\/(\w+)'/)?.[2];
      const file = name && [".tsx", ".jsx", ".js"].map((ext) => join(staged, m[1], name + ext)).find(existsSync);
      if (file) demos.push({ id: m[1], title: heading || m[1], file, source: relative(kitDir, join(componentDir, "demos", relative(staged, file))) });
    }
    return demos;
  },
};

// The showcase doc files hold each section's complete demo as a template
// string (code.javascript). Extract it, undoing the template escapes.
function primeDemoSource(docSource) {
  const start = docSource.search(/\bjavascript:\s*`/);
  if (start === -1) return null;
  let i = docSource.indexOf("`", start) + 1;
  let out = "";
  for (; i < docSource.length; i++) {
    const ch = docSource[i];
    if (ch === "\\" && i + 1 < docSource.length) {
      out += docSource[i + 1];
      i++;
      continue;
    }
    if (ch === "`") return out.trim() + "\n";
    out += ch;
  }
  return null;
}

const PRIME_SKIP = /^(import|style|accessibility|theming|pt|unstyled|tailwind|wireframe|props|api|events|methods|templates?)doc$/;

const primereact = {
  kit: "primereact",
  requires: ["primereact", "primeicons", "primeflex"],
  // primereact/editor wraps quill, an optional peer this build does not
  // install. Two service methods fetch from the showcase site's own API.
  skipImports: [/["']primereact\/editor["']/, /CustomerService\.getCustomers\(|IconService\.getIcons\(/],
  root: "primereact-preview-root.mjs",
  cssImports: [
    "primereact/resources/themes/lara-light-indigo/theme.css",
    "primeicons/primeicons.css",
    "primeflex/primeflex.css",
  ],
  extraCss: ".card { background: #fff; padding: 1.5rem; border-radius: 10px; }\n",
  async collect({ kitDir, stage, write }, item) {
    const docs = (item.docs || []).filter((path) => /^docs\/[^/]+\/[a-z0-9]+doc\.js$/.test(path));
    const name = (path) => basename(path, ".js");
    docs.sort((a, b) => (name(a) === "basicdoc" ? -1 : name(b) === "basicdoc" ? 1 : a.localeCompare(b)));
    // Data services ship beside the showcase (PhotoService lists CDN images),
    // so they are staged sanitized like the demos.
    const services = join(stage, "service");
    if (!existsSync(services)) await stageDir(join(kitDir, "service"), services, write, async () => {});
    const demos = [];
    for (const path of docs) {
      const id = name(path).replace(/doc$/, "");
      if (PRIME_SKIP.test(name(path))) continue;
      const code = primeDemoSource(await readFile(join(kitDir, path), "utf8"));
      if (!code || !/export default/.test(code)) continue;
      const resolved = code.replace(/(["'])(?:\.\/|(?:\.\.\/)+)service\/(\w+)\1/g, (all, q, svc) =>
        existsSync(join(services, `${svc}.js`)) ? `${q}${join(services, svc)}${q}` : all);
      const file = join(stage, item.slug, `${id}.jsx`);
      await write(file, sanitizeDemoCode(resolved));
      const title = id.replace(/^./, (c) => c.toUpperCase()).replace(/([a-z])([A-Z])/g, "$1 $2");
      demos.push({ id, title, file, source: path });
    }
    return demos;
  },
};

// ------------------------------------------------- Tailwind (shadcn) kits
// These registries ship components plus example files that import them
// through "@/..." aliases, styled by Tailwind against the shadcn theme. The
// shadcn ui primitives they pull in ("@/components/ui/button") come from the
// baked ReUI runtime, which the ReUI previews already compile.

function resolveCandidate(base) {
  for (const ext of ["", ".tsx", ".ts", ".jsx", ".js", ".svelte", "/index.tsx", "/index.ts", "/index.js"]) {
    if (existsSync(base + ext) && statSync(base + ext).isFile()) return base + ext;
  }
  if (/\.js$/.test(base)) {
    const ts = base.replace(/\.js$/, ".ts");
    if (existsSync(ts) && statSync(ts).isFile()) return ts;
  }
  return null;
}

/**
 * "@/..." resolution: ReUI runtime files resolve against the runtime (as the
 * ReUI build does); everything else goes through the kit's own map
 * [[prefix, dir], ...], longest prefix first.
 */
function aliasPlugin({ cache, here }, map, bare = []) {
  const runtime = join(cache, "reui", "runtime");
  return {
    name: "kit-alias",
    setup(b) {
      b.onResolve({ filter: /^next-themes$/ }, () => ({ path: join(here, "reui-next-themes.mjs") }));
      b.onResolve({ filter: /^@\/app\/\(create\)\/components\/icon-placeholder$/ }, () => ({ path: join(here, "reui-icon-placeholder.tsx") }));
      // Workspace packages the kit's tsconfig maps to source ("@coss/ui/*").
      for (const [prefix, dir] of bare) {
        const filter = new RegExp(`^${prefix.replace(/[/.]/g, "\\$&")}/`);
        b.onResolve({ filter }, (args) => {
          const hit = resolveCandidate(join(dir, args.path.slice(prefix.length + 1)));
          return hit ? { path: hit } : { errors: [{ text: `alias not found: ${args.path}` }] };
        });
      }
      b.onResolve({ filter: /^@\// }, (args) => {
        const rel = args.path.slice(2);
        if (args.importer.startsWith(runtime)) {
          const hit = resolveCandidate(join(runtime, rel));
          if (hit) return { path: hit };
        }
        for (const [prefix, dir] of map) {
          if (prefix === "" || rel === prefix || rel.startsWith(prefix + "/")) {
            const hit = resolveCandidate(join(dir, rel.slice(prefix.length)));
            if (hit) return { path: hit };
          }
        }
        return { errors: [{ text: `alias not found: ${args.path}` }] };
      });
    },
  };
}

/** A shadcn registry's css object ({ "@keyframes x": { from: {...} } }) as css text. */
function registryCss(node, indent = "") {
  return Object.entries(node || {}).map(([key, value]) => typeof value === "object"
    ? `${indent}${key} {\n${registryCss(value, indent + "  ")}${indent}}\n`
    : `${indent}${key}: ${value};\n`).join("");
}

/** Tailwind input for a shadcn-style kit: theme, ReUI ui styles, kit sources. */
async function shadcnKitCss({ cache, modules, vendor }, sources, extra = "") {
  const runtime = join(cache, "reui", "runtime");
  return [
    `@import ${JSON.stringify(join(modules, "tailwindcss", "index.css"))} source(none);`,
    `@import ${JSON.stringify(join(modules, "tw-animate-css", "dist", "tw-animate.css"))};`,
    `@import ${JSON.stringify(join(vendor, "shadcn-tailwind.css"))};`,
    `@import ${JSON.stringify(join(runtime, "styles", "style-nova.css"))};`,
    ...sources.map((dir) => `@source ${JSON.stringify(dir)};`),
    `@source ${JSON.stringify(join(runtime, "registry", "bases", "radix", "ui"))};`,
    await shadcnThemeCss(vendor),
    extra,
    SHELL_CSS.replace("background: #fff;", ""),
  ].join("\n");
}

/** Read <ComponentPreview name="x" /> (or another tag) in docs order, titled by the heading above. */
function previewNames(mdx, tag = "ComponentPreview") {
  const found = [];
  let heading = "";
  for (const line of mdx.split("\n")) {
    const h = line.match(/^#{2,4}\s+(.+)$/);
    if (h) heading = h[1].replace(/[`*]/g, "").trim();
    for (const [, name] of line.matchAll(new RegExp(`<${tag}[^>]*\\bname="([a-z0-9-]+)"`, "g"))) {
      if (!found.some((f) => f.name === name)) found.push({ name, title: found.length === 0 || /^(Installation|Usage|Props)$/i.test(heading) ? "Demo" : heading });
    }
  }
  return found;
}

const magicui = {
  kit: "magicui",
  requires: ["motion", "tailwindcss"],
  root: "plain-preview-root.mjs",
  plugins: (ctx) => [aliasPlugin(ctx, [
    ["registry/magicui", join(ctx.stage, "src")],
    ["registry/example", join(ctx.stage, "src", "example")],
    ["lib", join(ctx.stage, "src", "lib")],
    ["components/ui", join(ctx.cache, "reui", "runtime", "registry", "bases", "radix", "ui")],
  ])],
  async prepare({ kitDir, stage, write, copy }) {
    await stageDir(join(kitDir, "source"), join(stage, "src"), write, copy);
  },
  async collect({ kitDir, stage }, item) {
    const doc = (item.docs || []).find((path) => path.endsWith(".mdx"));
    if (!doc) return [];
    const mdx = await readFile(join(kitDir, doc), "utf8").catch(() => "");
    return previewNames(mdx).flatMap(({ name, title }) => {
      const file = join(stage, "src", "example", `${name}.tsx`);
      return existsSync(file) ? [{ id: name, title, file, source: `source/example/${name}.tsx` }] : [];
    });
  },
  async css(ctx) {
    const registry = JSON.parse(await readFile(join(ctx.kitDir, "registry.json"), "utf8"));
    const theme = registry.items.flatMap((it) => Object.entries(it.cssVars?.theme || {}))
      .map(([name, value]) => `  --${name}: ${value};`);
    const keyframes = registry.items.map((it) => registryCss(it.css)).join("");
    return shadcnKitCss(ctx, [join(ctx.stage, "src")], `@theme inline {\n${[...new Set(theme)].join("\n")}\n}\n${keyframes}`);
  },
};

// coss ui: the docs show "particles" (registry/default/particles/p-*.tsx),
// which import the registry ui ("@/registry/default/ui/*") built on the
// @coss/ui package (packages/ui/src, baked as source/). The kit's own
// globals.css carries its theme, so it replaces the shadcn defaults.
const coss = {
  kit: "coss",
  requires: ["@base-ui/react", "tailwindcss"],
  root: "plain-preview-root.mjs",
  plugins: (ctx) => [aliasPlugin(ctx, [
    ["registry/default", join(ctx.stage, "examples")],
    ["lib", join(ctx.stage, "src", "lib")],
  ], [["@coss/ui", join(ctx.stage, "src")]])],
  async prepare({ kitDir, stage, write, copy }) {
    await stageDir(join(kitDir, "source"), join(stage, "src"), write, copy);
    await stageDir(join(kitDir, "examples"), join(stage, "examples"), write, copy);
  },
  async collect({ kitDir, stage }, item) {
    const doc = (item.docs || []).find((path) => path.endsWith(".mdx"));
    if (!doc) return [];
    const mdx = await readFile(join(kitDir, doc), "utf8").catch(() => "");
    return previewNames(mdx).flatMap(({ name, title }) => {
      const file = join(stage, "examples", "particles", `${name}.tsx`);
      return existsSync(file) ? [{ id: name, title, file, source: `examples/particles/${name}.tsx` }] : [];
    });
  },
  async css({ kitDir, stage, modules }) {
    const globals = (await readFile(join(kitDir, "source", "styles", "globals.css"), "utf8"))
      .replace(/^@import "tailwindcss";/m, `@import ${JSON.stringify(join(modules, "tailwindcss", "index.css"))} source(none);`)
      .replace(/^@source .*$/gm, "");
    return [globals, `@source ${JSON.stringify(stage)};`, SHELL_CSS.replace("background: #fff;", "")].join("\n");
  },
};

// Motion Primitives: each component's docs page (app/docs/<slug>/page.mdx,
// baked as examples/) lists its demos as filePath='app/docs/<slug>/<x>.tsx'
// under a ### heading. Components live in components/core (source/core).
const motion = {
  kit: "motion",
  requires: ["motion", "tailwindcss"],
  root: "plain-preview-root.mjs",
  // Staged in the repo's own layout, so "@/x" and the demos' relative
  // "../../../components/core/x" imports both resolve.
  plugins: (ctx) => [aliasPlugin(ctx, [["", ctx.stage]])],
  async prepare({ kitDir, stage, write, copy }) {
    await stageDir(join(kitDir, "source"), join(stage, "components"), write, copy);
    await stageDir(join(kitDir, "support", "lib"), join(stage, "lib"), write, copy);
    await stageDir(join(kitDir, "support", "hooks"), join(stage, "hooks"), write, copy);
    await stageDir(join(kitDir, "examples"), join(stage, "app", "docs"), write, copy);
  },
  async collect({ kitDir, stage }, item) {
    const mdx = await readFile(join(kitDir, "examples", item.slug, "page.mdx"), "utf8").catch(() => "");
    const demos = [];
    let heading = "";
    for (const line of mdx.split("\n")) {
      const h = line.match(/^#{2,4}\s+(.+)$/);
      if (h) heading = h[1].trim();
      const m = line.match(/filePath=['"]app\/docs\/([a-z0-9-]+)\/([a-z0-9-]+)\.tsx['"]/);
      if (!m || demos.some((d) => d.id === m[2])) continue;
      const file = join(stage, "app", "docs", m[1], `${m[2]}.tsx`);
      if (existsSync(file)) demos.push({ id: m[2], title: heading || m[2], file, source: `examples/${m[1]}/${m[2]}.tsx` });
    }
    return demos;
  },
  css: (ctx) => shadcnKitCss(ctx, [ctx.stage]),
};

// Chakra UI v3: docs list examples as <ExampleTabs name="x" />, which live in
// apps/compositions/src/examples (baked as compositions/), importing
// "compositions/ui/*" snippets and "compositions/lib/*" helpers.
const chakra = {
  kit: "chakra",
  requires: ["@chakra-ui/react", "@emotion/react"],
  // Shiki highlights through WebAssembly, which the demo CSP does not allow.
  skipImports: [/from ["']shiki/],
  root: "chakra-preview-root.mjs",
  plugins: (ctx) => [aliasPlugin(ctx, [], [["compositions", join(ctx.stage, "compositions")]])],
  async prepare({ kitDir, stage, write, copy }) {
    await stageDir(join(kitDir, "compositions"), join(stage, "compositions"), write, copy);
  },
  async collect({ kitDir, stage }, item) {
    const doc = (item.docs || []).find((path) => path.endsWith(".mdx"));
    if (!doc) return [];
    const mdx = await readFile(join(kitDir, doc), "utf8").catch(() => "");
    return previewNames(mdx, "ExampleTabs").flatMap(({ name, title }) => {
      const file = join(stage, "compositions", "examples", `${name}.tsx`);
      return existsSync(file) ? [{ id: name, title, file, source: `compositions/examples/${name}.tsx` }] : [];
    });
  },
};

function vueSfcPlugin() {
  return {
    name: "vue-sfc",
    setup(b) {
      b.onLoad({ filter: /\.vue$/ }, async (args) => {
        const source = await readFile(args.path, "utf8");
        const { descriptor, errors } = parseVueSfc(source, { filename: args.path });
        if (errors.length) {
          return { errors: errors.map((e) => ({ text: e.message || String(e) })) };
        }
        const id = createHash("sha256").update(args.path).digest("hex").slice(0, 8);
        if (descriptor.script || descriptor.scriptSetup) {
          const compiled = compileVueScript(descriptor, {
            id,
            isProd: true,
            inlineTemplate: true,
            templateOptions: { filename: args.path, id },
          });
          return { contents: compiled.content, loader: "ts", resolveDir: dirname(args.path) };
        }
        const tpl = compileVueTemplate({
          source: descriptor.template?.content || "",
          filename: args.path,
          id,
        });
        return { contents: `${tpl.code}\nexport default { render };`, loader: "ts", resolveDir: dirname(args.path) };
      });
    },
  };
}

/**
 * Scope bare element resets (button, input, h3, etc.) inside Reka UI's demo
 * styles.css to `.kit-demo-body :where(...)` so they cannot clobber the shell
 * headings, while leaving `.ClassName` and `@keyframes` rules global for portals.
 */
function scopeRekaCss(raw) {
  let depth = 0;
  let out = "";
  let i = 0;
  while (i < raw.length) {
    if (raw[i] === "/" && raw[i + 1] === "*") {
      const end = raw.indexOf("*/", i + 2);
      const chunk = end === -1 ? raw.slice(i) : raw.slice(i, end + 2);
      out += chunk;
      i = end === -1 ? raw.length : end + 2;
      continue;
    }
    if (depth === 0) {
      const brace = raw.indexOf("{", i);
      if (brace === -1) {
        out += raw.slice(i);
        break;
      }
      const header = raw.slice(i, brace);
      const trimmed = header.trim();
      if (!trimmed || trimmed.startsWith("@")) {
        out += header + "{";
      } else {
        const scoped = header
          .split(",")
          .map((sel) => {
            const s = sel.trim();
            if (!s) return sel;
            if (/^[a-zA-Z][a-zA-Z0-9_-]*(?:\s*,\s*|\s|$|:|\[)/.test(s) && !s.startsWith("from") && !s.startsWith("to")) {
              return `.kit-demo-body :where(${s})`;
            }
            return s;
          })
          .join(", ");
        out += scoped + " {";
      }
      depth = 1;
      i = brace + 1;
    } else {
      const ch = raw[i];
      if (ch === "{") depth++;
      else if (ch === "}") depth--;
      out += ch;
      i++;
    }
  }
  return out;
}

async function rekaStylesCss({ stage, modules }) {
  const demosRoot = join(stage, "demos");
  const colorImports = new Set();
  const bodies = [];
  for (const name of (await readdir(demosRoot).catch(() => [])).sort()) {
    const cssPath = join(demosRoot, name, "css", "styles.css");
    if (!existsSync(cssPath)) continue;
    const raw = await readFile(cssPath, "utf8");
    const lines = [];
    for (const line of raw.split(/\r?\n/)) {
      const m = /^\s*@import\s+['"](@radix-ui\/colors\/[^'"]+)['"]\s*;?\s*$/.exec(line);
      if (m) colorImports.add(m[1]);
      else lines.push(line);
    }
    bodies.push(`/* ${name} */\n` + scopeRekaCss(lines.join("\n")));
  }
  const importsCss = [...colorImports]
    .sort()
    .map((p) => `@import ${JSON.stringify(join(modules, p))};`)
    .join("\n");
  const canvasCss = `.kit-demo-body { padding: 20px; min-height: 110px; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; background: linear-gradient(135deg, #f8fafc 0%, #eef2f6 100%); border-radius: 6px; position: relative; }`;
  return [importsCss, canvasCss, ...bodies].join("\n\n");
}

const camelToTitle = (s) => String(s).replace(/([a-z0-9])([A-Z])/g, "$1 $2");
const camelToKebab = (s) =>
  String(s)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");

const rekaUi = {
  kit: "reka-ui",
  requires: ["vue", "reka-ui", "@radix-ui/colors"],
  root: "reka-preview-root.mjs",
  define: {
    __VUE_OPTIONS_API__: "true",
    __VUE_PROD_DEVTOOLS__: "false",
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
  },
  plugins: (ctx) => [
    vueSfcPlugin(),
    {
      name: "reka-iconify-offline",
      setup(b) {
        b.onResolve({ filter: /^@iconify\/vue$/ }, () => ({ path: join(ctx.here, "reka-iconify-shim.mjs") }));
      },
    },
  ],
  async prepare({ kitDir, stage, write, copy }) {
    await stageDir(join(kitDir, "source", "demos"), join(stage, "demos"), write, copy);
  },
  async collect({ kitDir, stage }, item) {
    if (item.group !== "components") return [];
    const doc = (item.docs || [])[0];
    if (!doc) return [];
    const md = await readFile(join(kitDir, doc), "utf8").catch(() => "");
    const names = [...md.matchAll(/<ComponentPreview\b[^>]*name=["']([^"']+)["']/g)].map((m) => m[1]);
    if (!names.length) {
      names.push(item.slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(""));
    }
    const demos = [];
    for (const name of names) {
      const id = camelToKebab(name);
      if (demos.some((d) => d.id === id)) continue;
      const file = join(stage, "demos", name, "css", "index.vue");
      if (existsSync(file)) {
        demos.push({ id, title: camelToTitle(name), file, source: `source/demos/${name}/css/index.vue` });
      }
    }
    return demos;
  },
  extraCss: (ctx) => rekaStylesCss(ctx),
};

function sveltePlugin() {
  return {
    name: "bits-svelte-sfc",
    setup(b) {
      b.onLoad({ filter: /\.svelte$/ }, async (args) => {
        const source = await readFile(args.path, "utf8");
        const { js } = compileSvelte(source, {
          filename: args.path,
          generate: "client",
          css: "injected",
          dev: false,
        });
        return { contents: js.code, loader: "js" };
      });
      b.onLoad({ filter: /\.svelte\.(?:js|ts)$/ }, async (args) => {
        let source = await readFile(args.path, "utf8");
        if (args.path.endsWith(".ts")) {
          const stripped = await transform(source, { loader: "ts", format: "esm" });
          source = stripped.code;
        }
        const { js } = compileSvelteModule(source, {
          filename: args.path,
          generate: "client",
          dev: false,
        });
        return { contents: js.code, loader: "js" };
      });
    },
  };
}

function bitsPreviewTitle(name, slug) {
  const prefix = `${slug}-demo`;
  const trimmed = name === prefix ? "Default" : name.startsWith(`${prefix}-`) ? name.slice(prefix.length + 1) : name;
  return trimmed
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

async function bitsStylesCss({ kitDir, stage, modules }) {
  const raw = await readFile(join(kitDir, "source", "styles", "app.css"), "utf8").catch(() => "");
  const cleaned = raw
    .replace(/@import\s+url\([^)]+\)\s*;?\s*/g, "")
    .replace(/@font-face\s*\{[^}]*CalSans-SemiBold[^}]*\}\s*/g, "")
    .replace(/@import\s+["']tailwindcss["'];?/, [
      `@import ${JSON.stringify(join(modules, "tailwindcss", "index.css"))} source(none);`,
      `@source ${JSON.stringify(join(stage, "components"))};`,
    ].join("\n"))
    .replace(
      /@import\s+["']tw-animate-css["'];?/,
      `@import ${JSON.stringify(join(modules, "tw-animate-css", "dist", "tw-animate.css"))};`,
    );
  const canvasCss = `.kit-demo-body { padding: 20px; min-height: 110px; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; background: var(--background, #fff); color: var(--foreground, #171717); border-radius: 6px; position: relative; }`;
  return [cleaned, canvasCss, SHELL_CSS.replace("background: #fff;", "")].join("\n\n");
}

const bitsUi = {
  kit: "bits-ui",
  requires: ["svelte", "bits-ui", "phosphor-svelte", "tailwindcss"],
  root: "svelte-preview-root.mjs",
  conditions: ["svelte", "browser"],
  plugins: (ctx) => [
    sveltePlugin(),
    aliasPlugin(ctx, [], [["#lib", ctx.stage]]),
  ],
  async prepare({ kitDir, stage, write, copy }) {
    await stageDir(join(kitDir, "source", "demos"), join(stage, "components", "demos"), write, copy);
    if (existsSync(join(kitDir, "source", "ui"))) {
      await stageDir(join(kitDir, "source", "ui"), join(stage, "components", "ui"), write, copy);
    }
    await write(
      join(stage, "utils", "styles.js"),
      `import { clsx } from "clsx";\nimport { twMerge } from "tailwind-merge";\nexport function cn(...inputs) {\n  return twMerge(clsx(inputs));\n}\n`,
    );
    await write(
      join(stage, "utils", "index.js"),
      `export * from "./styles.js";\nexport class UseClipboard {\n  copied = false;\n  copy() { this.copied = true; }\n}\n`,
    );
    await write(
      join(stage, "components", "demo-container.svelte"),
      `<script lang="ts">\n  let { children, class: className = "" } = $props();\n</script>\n<div class={className}>{@render children?.()}</div>\n`,
    );
  },
  async collect({ kitDir, stage }, item) {
    if (item.group !== "components") return [];
    const doc = (item.docs || [])[0];
    if (!doc) return [];
    const md = await readFile(join(kitDir, doc), "utf8").catch(() => "");
    const names = [...md.matchAll(/<ComponentPreview\b[^>]*name=["']([^"']+)["']/g)].map((m) => m[1]);
    if (!names.length) names.push(`${item.slug}-demo`);
    const demos = [];
    for (const name of names) {
      const id = camelToKebab(name);
      if (demos.some((d) => d.id === id)) continue;
      const file = join(stage, "components", "demos", `${name}.svelte`);
      if (existsSync(file)) {
        demos.push({ id, title: bitsPreviewTitle(name, item.slug), file, source: `source/demos/${name}.svelte` });
      }
    }
    return demos;
  },
  css: (ctx) => bitsStylesCss(ctx),
};

export const KIT_SPECS = [antd, mui, primereact, magicui, coss, motion, chakra, rekaUi, bitsUi];

// ------------------------------------------------------------------ builder

/**
 * A resolve-only pass for one demo: bare imports must name an installed
 * package (they are then left external, so this stays fast), and relative
 * imports must resolve. Returns null when the demo can be bundled.
 */
async function demoProblem(scratch, modules, file, skipImports = [], plugins = [], define = {}, conditions = undefined) {
  const code = await readFile(file, "utf8");
  if (NEEDS_NETWORK.test(code)) return "loads remote data or scripts";
  const blocked = skipImports.find((re) => re.test(code));
  if (blocked) return `matches a kit skip rule (${blocked.source})`;
  try {
    await build({
      absWorkingDir: scratch, entryPoints: [file], bundle: true, write: false, format: "esm",
      platform: "browser", jsx: "automatic", logLevel: "silent", define,
      ...(conditions ? { conditions } : {}),
      loader: { ".md": "empty", ".css": "empty", ".svg": "dataurl", ".png": "dataurl", ".jpg": "dataurl" },
      nodePaths: [modules],
      plugins: [...plugins, {
        name: "installed-only",
        setup(b) {
          // Resolve the full specifier (subpath included) through the
          // installed tree, then leave it external so this pass stays fast.
          b.onResolve({ filter: /^[^./]/ }, async (args) => {
            if (args.pluginData?.probe) return null;
            if (!existsSync(join(modules, packageOf(args.path), "package.json"))) {
              return { errors: [{ text: `package not installed: ${packageOf(args.path)}` }] };
            }
            const hit = await b.resolve(args.path, { kind: args.kind, resolveDir: args.resolveDir, pluginData: { probe: true } });
            return hit.errors.length
              ? { errors: [{ text: `module not found: ${args.path}` }] }
              : { path: args.path, external: true };
          });
        },
      }],
    });
    return null;
  } catch (error) {
    return String(error.errors?.[0]?.text || error.message).split("\n")[0];
  }
}

export async function buildKitPreviews({ scratch, out, cache, modules, here, vendor, bundle, write, copy, readJson, tailwind }) {
  const kitPreviews = {};
  const packages = new Set();
  for (const spec of KIT_SPECS) {
    const kitDir = join(cache, "uikits", spec.kit);
    const catalogPath = join(kitDir, "catalog.json");
    if (!existsSync(catalogPath)) {
      console.log(`${spec.kit}: uikit layer not in the cache; live demos skipped`);
      continue;
    }
    const missing = spec.requires.filter((pkg) => !existsSync(join(modules, pkg, "package.json")));
    if (missing.length) {
      console.log(`${spec.kit}: ${missing.join(", ")} not installed in frontend/node_modules; live demos skipped`);
      continue;
    }
    const catalog = await readJson(catalogPath);
    const stage = join(scratch, "kit-src", spec.kit);
    const ctx = { kitDir, stage, write, copy, cache, modules, vendor, here };
    if (spec.prepare) await spec.prepare(ctx);
    const plugins = spec.plugins ? spec.plugins(ctx) : [];
    const entriesDir = join(scratch, "kit-entries", spec.kit);
    const entries = {};
    const previews = {};
    const skipped = [];
    const itemDemos = {};
    const writeEntry = async (slug, demos) => {
      const entry = join(entriesDir, `${slug}.mjs`);
      await write(entry, [
        `import { mount } from ${JSON.stringify(join(here, spec.root))};`,
        // Demos export default (antd, mui, prime, registries) or one named
        // component (Motion Primitives): take the default, else the first function.
        ...demos.map((d, i) => `import * as M${i} from ${JSON.stringify(d.file)};`),
        "const pick = (m) => m.default ?? Object.values(m).find((v) => typeof v === \"function\");",
        `mount([${demos.map((d, i) => `{ id: ${JSON.stringify(d.id)}, title: ${JSON.stringify(d.title)}, Demo: pick(M${i}) }`).join(", ")}]);`,
      ].join("\n") + "\n");
      entries[slug] = entry;
      itemDemos[slug] = demos;
      previews[slug] = {
        module: `previews/kits/${spec.kit}/${slug}.mjs`,
        demos: demos.map(({ id, title, source }) => ({ id, title, source })),
      };
    };
    for (const item of catalog.items || []) {
      if (!validSlug(item.slug)) continue;
      const found = await spec.collect(ctx, item);
      const demos = [];
      for (const demo of found) {
        const problem = await demoProblem(scratch, modules, demo.file, spec.skipImports, plugins, spec.define || {}, spec.conditions);
        if (problem) skipped.push(`${item.slug}/${demo.id}: ${problem}`);
        else demos.push(demo);
      }
      if (!demos.length) continue;
      await writeEntry(item.slug, demos);
    }
    if (!Object.keys(entries).length) continue;

    const outDir = join(out, "previews", "kits", spec.kit);
    const bundleOptions = {
      jsxImportSource: "react",
      plugins,
      define: { "process.env.NODE_ENV": '"production"', ...(spec.define || {}) },
      ...(spec.conditions ? { conditions: spec.conditions } : {}),
      // A failed batch is reported below (first three errors) and retried.
      logLevel: "silent",
      loader: { ".md": "empty", ".css": "empty", ".svg": "dataurl", ".png": "dataurl", ".jpg": "dataurl" },
    };
    let bundled;
    try {
      bundled = await bundle(scratch, entries, outDir, bundleOptions);
    } catch (error) {
      // A transitive import the probe cannot see broke the batch. Find the
      // items that fail alone, drop them, and bundle the rest.
      console.log(`${spec.kit}: batch bundle failed (${String(error.message).split("\n")[0]}); isolating items`);
      for (const e of (error.errors || []).slice(0, 3)) console.log(`  - ${e.text} (${e.location?.file || "?"})`);
      const fullBuild = (entryPoint) => build({ absWorkingDir: scratch, entryPoints: [entryPoint], bundle: true, write: false,
        format: "esm", platform: "browser", jsx: "automatic", jsxImportSource: "react", nodePaths: [modules],
        ...(spec.conditions ? { conditions: spec.conditions } : {}),
        logLevel: "silent", loader: bundleOptions.loader, plugins });
      const firstError = (e) => String(e.errors?.[0]?.text || e.message).split("\n")[0];
      for (const [slug, entry] of Object.entries(entries)) {
        try {
          await fullBuild(entry);
        } catch {
          // Keep the item's demos that bundle on their own; drop the rest.
          const good = [];
          for (const demo of itemDemos[slug]) {
            try {
              await fullBuild(demo.file);
              good.push(demo);
            } catch (demoError) {
              skipped.push(`${slug}/${demo.id}: ${firstError(demoError)}`);
            }
          }
          if (good.length) await writeEntry(slug, good);
          else {
            delete entries[slug];
            delete previews[slug];
          }
        }
      }
      if (!Object.keys(entries).length) continue;
      bundled = await bundle(scratch, entries, outDir, bundleOptions);
    }
    for (const pkg of bundled) packages.add(pkg);

    // The stylesheet: the shell plus any kit theme css, bundled with its
    // fonts so nothing resolves off this origin.
    const cssEntry = join(scratch, "kit-css", `${spec.kit}.css`);
    if (spec.css) {
      // Tailwind kits compile their utilities from the staged sources.
      await write(cssEntry, await spec.css(ctx));
      await mkdir(outDir, { recursive: true });
      tailwind(cssEntry, join(outDir, "preview.css"));
    } else {
    const extraCss = typeof spec.extraCss === "function" ? await spec.extraCss(ctx) : (spec.extraCss || "");
    await write(cssEntry, [
      ...(spec.cssImports || []).map((path) => `@import ${JSON.stringify(join(modules, path))};`),
      SHELL_CSS,
      extraCss,
    ].join("\n"));
    await build({
      absWorkingDir: scratch, entryPoints: [cssEntry], outdir: outDir, bundle: true, minify: true,
      entryNames: "preview", assetNames: "assets/[name]-[hash]", logLevel: "silent",
      loader: { ".woff": "file", ".woff2": "file", ".ttf": "file", ".eot": "file", ".svg": "file", ".png": "file" },
    });
    }
    const demoCount = Object.values(previews).reduce((n, p) => n + p.demos.length, 0);
    console.log(`${spec.kit}: compiled ${Object.keys(previews).length} item previews (${demoCount} demos), ${skipped.length} demos skipped`);
    kitPreviews[spec.kit] = { css: `previews/kits/${spec.kit}/preview.css`, previews, skipped };
  }
  return { kitPreviews, packages };
}
