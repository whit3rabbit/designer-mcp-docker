import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";

const root = fileURLToPath(new URL("../", import.meta.url));
const scratch = await mkdtemp(join(tmpdir(), "designer-preview-test-"));
const errors = new Set();
let gallery;
let staticServer;
let browser;

async function startGallery() {
  gallery = spawn(process.execPath, ["scripts/preview.mjs"], {
    cwd: root,
    env: {
      ...process.env,
      PORT: "0",
      HOST: "127.0.0.1",
      DESIGN_CACHE_DIR: join(root, "bake"),
      DESIGN_PICKS_FILE: join(scratch, "picks.json"),
      DESIGN_CATALOG_WAIT_MS: "5000",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  return new Promise((resolve, reject) => {
    gallery.once("error", reject);
    gallery.once("exit", (code) => reject(new Error(`Gallery exited with status ${code}`)));
    gallery.stdout.on("data", (chunk) => {
      const url = chunk.toString().match(/design-preview on (http:\/\/127\.0\.0\.1:\d+)/)?.[1];
      if (url) resolve(url);
    });
  });
}

async function monitor(origin, options = {}) {
  const context = await browser.newContext({ serviceWorkers: "block", ...options });
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (!["http:", "https:", "ws:", "wss:"].includes(url.protocol) || url.origin === origin) return route.continue();
    errors.add(`Off-origin request: ${url.href}`);
    return route.abort();
  });
  await context.addInitScript(() => {
    addEventListener("securitypolicyviolation", (event) => {
      console.error("Offline policy blocked", event.violatedDirective, event.blockedURI);
    });
  });
  context.on("page", (page) => {
    page.on("pageerror", (error) => errors.add(`${page.url()}: ${error.message}`));
    page.on("requestfailed", (request) => {
      // Replacing an iframe or navigating a page can cancel pending local work.
      if (request.failure()?.errorText !== "net::ERR_ABORTED") errors.add(`Request failed: ${request.url()}`);
    });
    page.on("response", (response) => {
      if (response.status() >= 400) errors.add(`HTTP ${response.status()}: ${response.url()}`);
    });
    page.on("console", (message) => {
      if (message.text().startsWith("Offline policy blocked")) errors.add(`${page.url()}: ${message.text()}`);
    });
  });
  return context;
}

async function localStarter(origin, archive) {
  const response = await fetch(new URL(archive.url, origin));
  assert.equal(response.status, 200);
  const file = join(scratch, "starter.zip");
  const directory = join(scratch, "starter");
  await writeFile(file, Buffer.from(await response.arrayBuffer()));
  execFileSync("unzip", ["-q", file, "-d", directory]);
  const mime = { ".html": "text/html", ".mjs": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
  staticServer = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    const file = resolve(directory, pathname === "/" ? "index.html" : `.${pathname}`);
    if (!file.startsWith(directory + "/")) return res.writeHead(404).end();
    try {
      const bytes = await readFile(file);
      res.writeHead(200, { "content-type": mime[extname(file)] ?? "application/octet-stream" })
        .end(bytes);
    } catch {
      if (!res.headersSent) res.writeHead(404);
      res.end();
    }
  });
  staticServer.listen(0, "127.0.0.1");
  await once(staticServer, "listening");
  return `http://127.0.0.1:${staticServer.address().port}`;
}

async function checkFonts(frame, fonts) {
  await expect.poll(() => frame.locator("html").evaluate(async (_, families) => {
    // Only families the preview registers a face for can be verified. A
    // system-stack family ships no webfont, loads nothing, and renders from
    // the OS; the off-origin request guard already polices that boundary.
    const shipped = families.filter((family) => [...document.fonts].some((face) => face.family === family));
    const faces = await Promise.all(shipped.map((family) => document.fonts.load(`16px "${family}"`)));
    return shipped.filter((name) => !faces.flat().some((face) => face.family === name));
  }, fonts), { message: "Wait for the local heading and body font faces" }).toEqual([]);
}

try {
  const origin = new URL(process.env.GALLERY_URL || await startGallery()).origin;
  browser = await chromium.launch();
  const context = await monitor(origin, { permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  const json = async (path) => {
    const response = await context.request.get(origin + path);
    assert.equal(response.status(), 200, path);
    return response.json();
  };

  for (const path of ["/", "/components", "/components/compare", "/components/icons", "/components/charts", "/components/fonts", "/starters", "/presets", "/presets/patterns", "/templates", "/assets"]) {
    await page.goto(origin + path);
  }
  await expect(page.getByRole("link", { name: "Download starter ZIP" })).toBeVisible();
  await expect(page.getByText("Library install manifests")).toBeVisible();

  // Unified Design Systems gallery: multi-facet filtering, color swatches, hex matcher & theme toggle
  await page.goto(origin + "/");
  await expect(page.locator("#ds-grid .ds-card").first()).toBeVisible();
  // The catalog grows as upstream sources are fetched, so assert against the
  // live index total rather than a hardcoded count that goes stale.
  const { total: designTotal } = await json("/api/designs-index.json");
  assert.ok(designTotal > 0, "the gallery index reports a non-zero design system count");
  await expect(page.locator("#ds-count")).toContainText(new RegExp(`${designTotal} design systems`));
  // Toggle light/dark scheme via header button
  const metaBefore = await page.locator('meta[name="color-scheme"]').getAttribute("content");
  await page.locator("#theme-toggle").click();
  const metaAfter = await page.locator('meta[name="color-scheme"]').getAttribute("content");
  assert.notEqual(metaBefore, metaAfter, "theme toggle should update meta color-scheme");
  await page.locator("#theme-toggle").click(); // revert back to system default
  // Filter by theme + accent color + source + advanced drawer
  await page.locator('[data-theme="dark"]').click();
  await expect(page.locator("#ds-count")).toContainText(new RegExp(`of ${designTotal} design systems`));
  await page.locator('[data-hue="blue"]').click();
  await expect(page.locator("#ds-active .active-chip")).toHaveCount(2);
  await page.locator("#ds-more-btn").click();
  await expect(page.locator("#ds-drawer")).toBeVisible();
  await page.locator(".clear-all").click();
  await page.locator('[data-source="template"]').click();
  await expect(page.locator("#ds-grid .ds-card")).toHaveCount(7);
  await page.locator(".clear-all").click();
  // Custom brand hex matcher
  await page.locator("#ds-hex-text").fill("#3b82f6");
  await expect(page.locator("#ds-sort")).toHaveValue("color");
  await expect(page.locator("#ds-grid .ds-card").first()).toBeVisible();
  // Send a Design System to MCP from card footer + verify Live MCP Sync tray
  await page.locator("#ds-grid .ds-card .mcp-send-btn").first().click();
  await expect(page.locator("#mcp-tray-cnt")).toHaveText("1");
  // The tray count updates before the POST resolves, so wait for the save.
  await expect.poll(async () => (await json("/api/picks")).total, { message: "Send to MCP should persist to /api/picks" }).toBe(1);

  // Unified Components Hub: library filter bar, explicit badges & Cross-Library Comparator
  await page.goto(origin + "/components");
  const card = page.getByRole("link", { name: /^Agent card/ });
  await expect(card).toBeVisible();
  await expect(card.locator(".cbadge.lib")).toContainText("GradientDeck AI");
  await expect.poll(() => card.locator("img").evaluate((image) => image.naturalWidth)).toBe(640);
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: /^Voice \d+$/ }).click();
  await page.getByRole("searchbox").fill("voice orb");
  await expect(page.locator(".browse-card:visible")).toHaveCount(1);
  await expect(page.getByRole("link", { name: /^Voice orb/ })).toBeVisible();
  // Switch library filter to HeroUI v3 and verify live-badged components
  await page.getByRole("searchbox").fill("");
  await page.locator('[data-lib="heroui"]').click();
  await expect(page.locator("#hub-lib-banner")).toContainText("HeroUI v3");
  await expect(page.locator("#browse-grid .browse-card").first()).toBeVisible();
  await expect(page.locator("#browse-grid .browse-card .cbadge.lib").first()).toContainText("HeroUI v3");
  // + MCP on a hub card queues the item without navigating or resetting the library filter, and toggles off.
  const heroCardMcp = page.locator("#browse-grid .browse-card .mcp-send-btn").first();
  await expect(heroCardMcp).toHaveAttribute("data-mcp-ref", /^designer:heroui:/);
  await heroCardMcp.click();
  await expect(page.locator("#mcp-tray-cnt")).toHaveText("2");
  await expect(heroCardMcp).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/\/components\?lib=heroui/);
  await expect(page.locator("#hub-lib-banner")).toContainText("HeroUI v3");
  await heroCardMcp.click();
  await expect(page.locator("#mcp-tray-cnt")).toHaveText("1");
  // Switch library filter to shadcn/ui
  await page.locator('[data-lib="shadcn"]').click();
  await expect(page.locator("#hub-lib-banner")).toContainText("shadcn/ui");
  // Every registry component with source (63 at the current pin).
  await expect.poll(() => page.locator("#browse-grid .browse-card").count()).toBeGreaterThanOrEqual(60);

  // Cross-Library Comparator (/components/compare/button): live library switcher + HeroUI live CSS preview
  await page.goto(origin + "/components/compare/button");
  await expect(page.locator(".cmp-tab").first()).toBeVisible();
  assert.ok((await page.locator(".cmp-tab").count()) >= 10, "button comparator should list 10+ libraries");
  await expect(page.locator("#cmp-stage-body iframe")).toBeVisible();
  await page.locator(".cmp-tab", { hasText: "HeroUI v3" }).click();
  await expect(page.locator("#cmp-stage-body iframe")).toHaveAttribute("src", /\/heroui\/preview\/button/);
  await expect(page.locator("#cmp-stage-body iframe").contentFrame().locator("html")).toHaveAttribute("data-preview", "ready");
  // Send HeroUI Button from comparator to MCP tray and copy prompt
  await page.locator("#cmp-mcp-btn").click();
  await expect(page.locator("#mcp-tray-cnt")).toHaveText("2");
  await page.locator("#mcp-tray-btn").click();
  await expect(page.locator("#mcp-tray")).toBeVisible();
  await expect(page.locator("#mcp-tray-mode")).toHaveText("Live MCP Sync");
  await page.locator("#mcp-copy-prompt").click();
  const copiedPrompt = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(copiedPrompt, /designer:heroui:button/);
  assert.match(copiedPrompt, /design_picks/);
  await page.locator("#mcp-clear-all").click();
  await expect(page.locator("#mcp-tray-cnt")).toBeHidden();
  await page.locator("#mcp-tray-close").click();
  await page.locator(".cmp-tab", { hasText: "daisyUI 5" }).click();
  await expect(page.locator("#cmp-daisy-theme")).toBeVisible();
  await expect(page.locator("#cmp-stage-body iframe")).toHaveAttribute("src", /\/daisyui\/preview\/button/);

  // daisyUI detail: the + MCP ref follows the theme picker.
  await page.goto(origin + "/daisyui/component/button");
  const daisyMcp = page.locator(".dai-mcp-send");
  await expect(daisyMcp).toHaveAttribute("data-mcp-ref", "designer:daisyui:button");
  await page.locator("#dai-theme").selectOption("dracula");
  await expect(daisyMcp).toHaveAttribute("data-mcp-ref", "designer:daisyui:button?theme=dracula");

  // Ant Design item page: live demos render offline; a demo chip narrows the
  // frame and the + MCP ref follows it.
  await page.goto(origin + "/uikits/antd/item/button");
  const antdFrame = page.locator("#uik-frame").contentFrame();
  await expect(antdFrame.locator("html")).toHaveAttribute("data-preview", "ready");
  await expect(antdFrame.locator(".ant-btn").first()).toBeVisible();
  await page.locator('.uik-demos button[data-demo="loading"]').click();
  await expect(page.locator(".uik-demo-mcp")).toHaveAttribute("data-mcp-ref", "designer:uikit:antd:button:loading");
  await expect(antdFrame.locator("#demo-loading")).toBeVisible();
  await expect(antdFrame.locator(".kit-demo")).toHaveCount(1);

  // Provider kit (Chakra) and Tailwind kit (coss): demos mount, and the
  // compiled sheet styles them (a primary button is not transparent).
  for (const kit of ["chakra", "coss"]) {
    await page.goto(origin + `/uikits/${kit}/item/button`);
    const kitFrame = page.locator("#uik-frame").contentFrame();
    await expect(kitFrame.locator("html")).toHaveAttribute("data-preview", "ready");
    const firstButton = kitFrame.locator(".kit-demo button").first();
    await expect(firstButton).toBeVisible();
    const bg = await firstButton.evaluate((el) => getComputedStyle(el).backgroundColor);
    assert.notEqual(bg, "rgba(0, 0, 0, 0)", `${kit} button should be styled, got ${bg}`);
  }

  // GradientDeck detail: each variant panel sends its own example.
  await page.goto(origin + "/component/agent-card");
  await expect(page.locator('.panel.on [data-mcp-ref^="designer:component:agent-card:"]')).toHaveCount(1);

  // HeroUI dedicated component page embeds live CSS preview
  await page.goto(origin + "/heroui/component/button");
  await expect(page.locator("#heroui-frame")).toBeVisible();
  await expect(page.locator("#heroui-frame").contentFrame().locator("button.button--primary").first()).toBeVisible();

  // Offline CDN Icons Browser (lucide.min.js)
  await page.goto(origin + "/components/icons");
  await expect(page.locator("#ic-count")).toContainText(/\d{3,4} Lucide icons/);
  await page.locator("#ic-q").fill("rocket");
  await expect(page.locator("#ic-grid .icon-card").first()).toBeVisible();
  await page.locator("#ic-grid .icon-card").first().click();
  await expect(page.locator("#ic-dlg")).toBeVisible();
  await page.locator("#ic-copy-svg").click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /<svg /);
  await page.keyboard.press("Escape");

  // Baked icon packs load lazily from /assets/<v>/icons/<pack>.json.
  await page.locator('[data-pack="tabler"]').click();
  await expect(page.locator("#ic-count")).toContainText(/of 5\d{3} Tabler Outline icons/);
  await page.locator("#ic-variant").selectOption("filled");
  await expect(page.locator("#ic-count")).toContainText(/Tabler Filled icons/);
  await page.locator('[data-pack="phosphor"]').click();
  await page.locator("#ic-q").fill("house");
  await expect(page.locator("#ic-count")).toContainText(/Phosphor Regular icons/);
  await page.locator("#ic-grid .icon-card").first().click();
  await expect(page.locator("#ic-code")).toContainText("@phosphor-icons/react");
  await page.locator("#ic-copy-svg").click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /viewBox="0 0 256 256" fill=/);
  await page.keyboard.press("Escape");
  for (const id of ["hugeicons", "radix"]) {
    await page.locator(`[data-pack="${id}"]`).click();
    await expect(page.locator("#ic-grid .icon-card svg").first()).toBeVisible();
  }

  // Offline CDN Charts & Data Viz
  await page.goto(origin + "/components/charts");
  await expect.poll(() => page.locator("#viz-chartjs").evaluate((c) => Boolean(window.Chart?.getChart(c)))).toBe(true);
  await expect(page.locator("#viz-d3 svg rect").first()).toBeVisible();
  await expect(page.locator("#viz-tabulator .tabulator-row").first()).toBeVisible();
  await expect(page.locator("#viz-grid .viz-card")).toHaveCount(50);

  // Filter by Chart.js and verify all 9 Chart.js types remain visible
  await page.locator('[data-viz-lib="chartjs"]').click();
  await expect(page.locator("#viz-grid .viz-card:visible")).toHaveCount(9);
  await expect(page.locator("#viz-count")).toContainText("Showing 9 of 50");

  // Open Library Docs and click a type chip (polarArea)
  await page.locator("#viz-docs summary").click();
  await page.locator('.viz-type-chip[data-doc-owner="chartjs"][data-doc-type="polarArea"]').click();
  await expect(page.locator("#viz-grid .viz-card:visible")).toHaveCount(1);

  await page.locator('[data-viz-lib=""]').click();
  await page.locator("#viz-q").fill("");
  await page.locator("#viz-q").dispatchEvent("input");
  await expect(page.locator("#viz-grid .viz-card:visible")).toHaveCount(50);

  // Verify dark mode axis/tick color is light (not dark/black)
  await page.evaluate(() => {
    document.querySelector('meta[name="color-scheme"]').content = "dark";
  });
  await expect.poll(async () => {
    return page.locator("#viz-d3 svg text").first().evaluate((t) => t.getAttribute("fill") || "");
  }).toMatch(/rgb\(\s*1[5-9]\d|rgb\(\s*2\d\d/);
  await expect.poll(async () => {
    return page.locator("#viz-chartjs").evaluate((c) => window.Chart?.getChart(c)?.options?.scales?.x?.ticks?.color || "");
  }).toMatch(/rgb\(\s*1[5-9]\d|rgb\(\s*2\d\d/);
  await page.evaluate(() => {
    document.querySelector('meta[name="color-scheme"]').content = "light dark";
  });

  // Copy code button on first chart card
  await page.locator("#viz-grid .viz-card .viz-copy").first().click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /new Chart\(/);

  // Offline Local Fonts Specimen Tester
  await page.goto(origin + "/components/fonts");
  await expect(page.locator(".font-card")).toHaveCount(23);
  await checkFonts(page, ["Inter", "Archivo", "Lora", "Geist", "Fraunces", "Instrument Serif", "JetBrains Mono", "IBM Plex Mono", "Bricolage Grotesque"]);
  // checkFonts skips unregistered families; here every card must ship a face.
  await expect.poll(() => page.evaluate(() => {
    const names = [...document.querySelectorAll(".font-card .font-copy")].map((b) => b.dataset.family);
    return names.filter((name) => ![...document.fonts].some((face) => face.family.replace(/^["']|["']$/g, "") === name));
  }), { message: "Every listed font family registers a local @font-face" }).toEqual([]);
  await page.locator('[data-fcat="monospace"]').click();
  await expect(page.locator(".font-card:visible")).toHaveCount(3);
  await page.locator("#fn-q").fill("plex");
  await expect(page.locator(".font-card:visible")).toHaveCount(1);
  await expect(page.locator("#fn-count")).toContainText("1 of 23 families");

  // Starters Hub & Refero Styles cross-link fix
  await page.goto(origin + "/starters");
  await expect(page.getByRole("heading", { name: /Offline Dashboard Starters/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Design System Starter Kits/ })).toBeVisible();
  console.log("Verified unified Design Systems filters, Components hub, Comparator, HeroUI live previews, Icons, Charts, Fonts & Starters");

  await page.goto(origin + "/presets/patterns");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("searchbox").fill("radial teal glow");
  const preset = page.getByRole("button", { name: /^Teal Glow/i });
  await expect(preset).toBeVisible();
  assert.equal(await preset.locator(".swatch").evaluate((swatch) => getComputedStyle(swatch).backgroundSize), "100% 100%");
  await preset.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Copy code" }).click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /radial-gradient/);
  await page.keyboard.press("Escape");
  await expect(preset).toBeFocused();

  await page.goto(origin + "/presets/liquid-glass");
  const glass = page.getByRole("button", { name: /^iOS Clear/ });
  const cardFilter = await glass.locator(".liquid-glass").evaluate((sample) => getComputedStyle(sample).backdropFilter);
  assert.equal(cardFilter, "blur(18px) saturate(1.88) contrast(1.08)");
  await glass.click();
  const glassDialog = page.getByRole("dialog", { name: "iOS Clear" });
  const scene = glassDialog.locator(".glass-scene");
  const withGlass = await scene.screenshot({ animations: "disabled" });
  await glassDialog.getByRole("checkbox", { name: "Show effect" }).uncheck();
  await expect(scene.locator(".liquid-glass")).toBeHidden();
  assert.notDeepEqual(await scene.screenshot({ animations: "disabled" }), withGlass);
  await glassDialog.getByRole("button", { name: "Copy CSS" }).click();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /--glass-backdrop: blur\(18px\) saturate\(188%\) contrast\(108%\)/);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Dark \d+$/ }).click();
  await expect(glass).toBeHidden();
  await expect(page.getByRole("button", { name: /^Graphite/ })).toBeVisible();

  await page.goto(origin + "/tailwind");
  await page.getByRole("link", { name: /^Accordions Application/ }).click();
  const hyperui = page.locator("iframe").contentFrame();
  await hyperui.getByText("What are the basic features?", { exact: true }).click();
  await expect(hyperui.locator("details[open]")).toHaveCount(1);
  await page.getByRole("link", { name: "1 dark", exact: true }).click();
  await expect(page.locator("iframe")).toHaveAttribute("src", /1-dark\.html$/);
  await page.goto(origin + "/tailwind/hyperui/application-charts");
  await expect.poll(() => page.locator("iframe").contentFrame().locator("canvas").first().evaluate(
    (canvas) => Boolean(window.Chart?.getChart(canvas)), { timeout: 3000 },
  )).toBe(true);

  await page.goto(origin + "/tailwind/shadcn");
  await page.getByRole("link", { name: /^Dialog / }).click();
  const shadcn = page.locator("iframe").contentFrame();
  await shadcn.getByRole("button", { name: "Edit Profile" }).click();
  await expect(shadcn.getByRole("dialog", { name: "Edit profile" })).toBeVisible();
  console.log("Verified thumbnail grids, pattern filtering and copy, and both Tailwind catalogs");

  const { components } = await json("/api/components");
  const batches = components.flatMap(({ slug, variants }) => variants.map(({ id }) => ({ slug, id })));
  assert.ok(batches.length > 0);
  let index = 0;
  const failures = [];
  await Promise.all(Array.from({ length: 4 }, async () => {
    const worker = await context.newPage();
    try {
      while (index < batches.length) {
        const { slug, id } = batches[index++];
        try {
          const response = await worker.goto(`${origin}/component/${slug}/preview/${id}`, { waitUntil: "domcontentloaded" });
          assert.equal(response.status(), 200);
          await expect(worker.locator("html")).toHaveAttribute("data-preview", "ready", { timeout: 5000 });
          assert.ok(await worker.locator("#preview-root").evaluate((root) => root.childNodes.length));
        } catch (error) {
          failures.push(`${slug}/${id}: ${error.message.split("\n")[0]}`);
        }
      }
    } finally {
      await worker.close();
    }
  }));
  assert.deepEqual(failures, []);
  console.log(`Mounted all ${batches.length} component demos`);

  await page.goto(origin + "/component/voice-orb");
  const preview = page.locator("#preview-slot iframe");
  await expect(preview).toHaveAttribute("sandbox", "allow-scripts");
  await expect(preview.contentFrame().locator("html")).toHaveAttribute("data-preview", "ready");
  const canvas = preview.contentFrame().locator("canvas").first();
  await expect(canvas).toBeVisible();
  const initialPixels = await canvas.evaluate((canvas) => canvas.toDataURL());
  await expect.poll(() => canvas.evaluate((canvas) => canvas.toDataURL())).not.toBe(initialPixels);
  await page.getByRole("button", { name: "Waves", exact: true }).click();
  await expect(preview).toHaveAttribute("src", /voice-orb-wave$/);
  await expect(preview.contentFrame().locator("html")).toHaveAttribute("data-preview", "ready");
  await expect(preview).toHaveCount(1);
  await page.locator(".panel.on").getByRole("button", { name: "Copy" }).click();
  await expect(page.locator(".panel.on").getByRole("button", { name: "Copied" })).toBeVisible();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /export default function Demo/);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(origin + "/component/mic-picker");
  const microphone = page.locator("#preview-slot iframe").contentFrame();
  await expect(microphone.getByText("Sample devices and simulated levels")).toBeVisible();
  await microphone.getByRole("button", { name: /Shure MV7/ }).click();
  await microphone.getByRole("option", { name: /AirPods Pro/ }).click();
  await expect(microphone.getByRole("button", { name: /AirPods Pro/ })).toBeVisible();
  assert.ok(await microphone.locator("html").evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
  assert.equal(await microphone.locator("html").evaluate(() => getComputedStyle(document.body).animationDuration), "1e-05s");
  await page.emulateMedia({ reducedMotion: "no-preference" });

  const { systems } = await json("/api/templates");
  assert.ok(systems.length > 0);
  for (const { slug } of systems) {
    const { manifest } = await json(`/api/template/${slug}`);
    const { heading, body } = manifest.typography;
    const fonts = [...new Set([heading.family, body.family])];
    await page.goto(`${origin}/template/${slug}`);
    await page.getByRole("button", { name: "Preview Landing" }).click();
    const frame = page.locator("#template-frame iframe");
    await expect(frame.contentFrame().locator("h1").first()).toBeVisible();
    await checkFonts(frame.contentFrame(), fonts);
    await page.getByRole("button", { name: "Preview Deck" }).click();
    const deck = frame.contentFrame().locator("deck-stage");
    await expect(deck.locator("[data-deck-active]")).toBeVisible();
    await checkFonts(frame.contentFrame(), fonts);
    const active = deck.locator("[data-deck-active]");
    const first = await active.evaluate((slide) => [...slide.parentElement.children].indexOf(slide));
    await frame.click({ position: { x: 180, y: 120 } });
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => active.evaluate((slide) => [...slide.parentElement.children].indexOf(slide))).toBe(first + 1);
  }
  console.log(`Loaded local fonts and navigated decks in all ${systems.length} templates`);

  const manifest = await json("/assets/manifest.json");
  const starterOrigin = await localStarter(origin, manifest.archive);
  const starterContext = await monitor(starterOrigin);
  const starter = await starterContext.newPage();
  await starter.goto(starterOrigin);
  await starter.getByRole("button", { name: "Open example" }).click();
  await expect(starter.getByRole("dialog", { name: "Local dialog" })).toBeVisible();
  const gsap = await starter.evaluate(async () => {
    const { gsap } = await import("gsap");
    const { ScrollTrigger } = await import("gsap/ScrollTrigger");
    gsap.registerPlugin(ScrollTrigger);
    return gsap.version;
  });
  assert.equal(gsap, manifest.packages.find(({ name }) => name === "gsap").version);

  // Verify Inspiration (/catalogue, /catalogue/mobile, /catalogue/web, and /catalogue/app/:slug) renders offline with zero off-origin requests.
  await page.goto(origin + "/catalogue");
  await expect(page.locator("#apps-grid .app-card").first()).toBeVisible();
  await expect.poll(() => page.locator("#apps-grid .app-card img").first().evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
  await page.goto(origin + "/catalogue/mobile");
  await expect(page.locator('#apps-grid .app-card[data-platform="mobile"]').first()).toBeVisible();
  await expect(page.locator('#apps-grid .app-card[data-platform="web"]')).toHaveCount(0);
  await page.goto(origin + "/catalogue/web");
  await expect(page.locator('#apps-grid .app-card[data-platform="web"]').first()).toBeVisible();
  await expect(page.locator('#apps-grid .app-card[data-platform="mobile"]')).toHaveCount(0);
  await expect.poll(() => page.locator("#apps-grid .app-card img").first().evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
  await page.locator("#apps-grid .app-card .app-link").first().click();
  await expect(page.locator("#app-screen-grid .screen-card").first()).toBeVisible();
  await expect.poll(() => page.locator("#app-screen-grid .screen-card img").first().evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);

  assert.deepEqual([...errors], []);
  console.log("Variant switching, source copy, canvas animation, reduced motion, and the extracted starter passed with zero off-origin requests");
} finally {
  await browser?.close();
  staticServer?.close();
  gallery?.kill();
  await rm(scratch, { recursive: true, force: true });
}
