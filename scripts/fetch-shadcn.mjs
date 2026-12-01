#!/usr/bin/env node
// Pins every shadcn/ui component from the public radix-vega registry (the
// same registry the shadcn CLI and scripts/fetch-frontend.mjs read), with the
// docs example that ui.shadcn.com/docs/components renders for it, into
// frontend/vendor/shadcn/. The Docker build reads only this snapshot, so the
// image build stays offline. Re-run to refresh; checksums.json records it.
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";

const registry = "https://ui.shadcn.com/r/styles/radix-vega/";
const out = new URL("../frontend/vendor/shadcn/", import.meta.url);
const packages = JSON.parse(await readFile(new URL("../frontend/package.json", import.meta.url), "utf8")).dependencies;
const validName = (name) => /^[a-z0-9][a-z0-9-]*$/.test(name);

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const index = JSON.parse(await download(`${registry}registry.json`));
const byName = new Map(index.items.map((item) => [item.name, item]));
const components = index.items.filter(({ type }) => type === "registry:ui").map(({ name }) => name);
// Docs examples: one `<name>-example` per component, plus sidebar's layout variants.
const examples = index.items.filter(({ type, name }) => type === "registry:example" &&
  (components.some((ui) => name === `${ui}-example`) || /^sidebar-[a-z]+-example$/.test(name))).map(({ name }) => name);

const wanted = new Set();
const queue = [...components, ...examples];
while (queue.length) {
  const name = queue.shift();
  if (wanted.has(name)) continue;
  if (!validName(name) || !byName.has(name)) throw new Error(`Unknown or invalid registry item: ${name}`);
  wanted.add(name);
  queue.push(...(byName.get(name).registryDependencies ?? []));
}

const files = [];
const items = [];
await Promise.all([...wanted].map(async (name) => {
  const bytes = await download(`${registry}${name}.json`);
  const item = JSON.parse(bytes);
  if (item.name !== name) throw new Error(`${name}.json names ${item.name}`);
  for (const { path } of item.files ?? []) {
    if (!/^registry\/radix-vega\/(?:ui|examples|hooks|lib|components)\/[a-z0-9-]+\.tsx?$/.test(path)) {
      throw new Error(`${name} ships an unexpected file path: ${path}`);
    }
  }
  // A dependency the frontend does not pin cannot bundle offline; the build
  // ships that item source-only. Record it rather than failing the fetch.
  const missing = (item.dependencies ?? []).map((dep) => dep.replace(/(.)@[^/]*$/, "$1"))
    .filter((dep) => !Object.hasOwn(packages, dep));
  files.push({ file: `${name}.json`, url: `${registry}${name}.json`, bytes,
    sha256: createHash("sha256").update(bytes).digest("hex") });
  items.push({ name, type: item.type, title: item.title ?? null, description: item.description ?? null,
    registryDependencies: item.registryDependencies ?? [], missingPackages: missing });
}));
items.sort((a, b) => a.name.localeCompare(b.name));
files.sort((a, b) => a.file.localeCompare(b.file));

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const { file, bytes } of files) await writeFile(new URL(file, out), bytes);
const indexBytes = Buffer.from(JSON.stringify({ registry, components, examples, items }, null, 2) + "\n");
await writeFile(new URL("index.json", out), indexBytes);
files.push({ file: "index.json", url: `${registry}registry.json`, bytes: indexBytes,
  sha256: createHash("sha256").update(indexBytes).digest("hex") });
await writeFile(new URL("checksums.json", out),
  JSON.stringify(files.map(({ bytes, ...rest }) => rest), null, 2) + "\n");
const unbundled = items.filter(({ missingPackages }) => missingPackages.length);
console.log(`Pinned ${components.length} shadcn/ui components and ${examples.length} examples (${files.length} files)` +
  (unbundled.length ? `; source-only: ${unbundled.map(({ name, missingPackages }) => `${name} (${missingPackages.join(", ")})`).join(", ")}` : ""));
