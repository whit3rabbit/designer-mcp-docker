#!/usr/bin/env node
/**
 * Write `.br` and `.gz` siblings next to the text files of a static build.
 *
 *   node scripts/precompress-static.mjs <dir> [--dry-run] [--brotli-quality N]
 *
 * GitLab Pages serves `<file>.br` / `<file>.gz` in place of `<file>` when the
 * browser accepts that encoding; it does not compress on the fly. GitHub Pages
 * compresses at its CDN and would just publish the extra files, so only the
 * GitLab job runs this.
 *
 * Node's zlib only: the image is Alpine with busybox gzip and no brotli
 * binary, and the Pages jobs run with no network, so nothing is installed.
 * A sibling is written only when it saves at least 10%, so already-dense
 * files do not grow the artifact for nothing.
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { extname, join } from "node:path";
import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";

const TEXT_EXT = new Set([
  ".html", ".htm", ".json", ".js", ".mjs", ".css", ".svg", ".md", ".txt", ".xml", ".ts", ".tsx",
]);
const MIN_BYTES = 1024;
const MAX_RATIO = 0.9;

const gzipAsync = promisify(gzip);
const brotliAsync = promisify(brotliCompress);

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--"));
const dryRun = args.includes("--dry-run");
const qIndex = args.indexOf("--brotli-quality");
const brotliQuality = qIndex >= 0 ? Number(args[qIndex + 1]) : 11;
if (!dir || !Number.isInteger(brotliQuality) || brotliQuality < 0 || brotliQuality > 11) {
  console.error("usage: precompress-static.mjs <dir> [--dry-run] [--brotli-quality 0-11]");
  process.exit(2);
}

async function* walk(root) {
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.isFile() && TEXT_EXT.has(extname(entry.name).toLowerCase())) yield path;
  }
}

const totals = { files: 0, raw: 0, gz: 0, br: 0, gzWritten: 0, brWritten: 0 };

async function compressOne(path) {
  const raw = await readFile(path);
  if (raw.length < MIN_BYTES) return;
  const [gz, br] = await Promise.all([
    gzipAsync(raw, { level: 9 }),
    brotliAsync(raw, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: brotliQuality,
        [constants.BROTLI_PARAM_SIZE_HINT]: raw.length,
      },
    }),
  ]);
  totals.files++;
  totals.raw += raw.length;
  for (const [suffix, out] of [["gz", gz], ["br", br]]) {
    if (out.length > raw.length * MAX_RATIO) continue;
    totals[suffix] += out.length;
    totals[`${suffix}Written`]++;
    if (!dryRun) await writeFile(`${path}.${suffix}`, out);
  }
}

// zlib runs on the libuv threadpool; size it to the machine before the first
// call, and keep that many files in flight.
const workers = Math.max(1, availableParallelism());
process.env.UV_THREADPOOL_SIZE ||= String(workers);

const started = Date.now();
const queue = walk(dir);
await Promise.all(Array.from({ length: workers }, async () => {
  for (;;) {
    const next = await queue.next();
    if (next.done) return;
    await compressOne(next.value);
  }
}));

const mb = (n) => `${(n / 1e6).toFixed(1)} MB`;
console.log(
  `precompress${dryRun ? " (dry run)" : ""}: ${totals.files} text files, ${mb(totals.raw)} raw; ` +
    `+${mb(totals.gz)} gzip (${totals.gzWritten} files), +${mb(totals.br)} brotli q${brotliQuality} ` +
    `(${totals.brWritten} files) in ${((Date.now() - started) / 1000).toFixed(1)}s`,
);
