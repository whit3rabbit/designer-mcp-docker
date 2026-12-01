# designer-mcp — design-system catalog: MCP server + live preview gallery.
#
# The upstream package (fidgetcoding-refero-mcp) is vendored UNMODIFIED and
# runs against a prebuilt cache. The cache is baked into the image so a
# plain `docker run` works offline with data already present:
#
#   scripts/refero-public-fetch.js  Refero styles (public pages only)
#   scripts/fetch-opendesign.mjs    OpenDesign design systems (sparse clone)
#   scripts/fetch-agentkit.mjs      the Agent Kit layer: 46 more systems,
#                                   the Claude Design packages, the previews
#   scripts/fetch-thumbs.mjs        screenshots, cached locally for offline use
#   scripts/fetch-gradientdeck.mjs  AI components (shadcn registry exports)
#   scripts/fetch-presets.mjs       gradient / pattern / glass preset catalogs
#   scripts/bake-cache.mjs          assembles the cache that goes in the image
#
# The baked cache is produced OUTSIDE the container by `npm run bake`, from a
# cache that was populated by the fetchers above. A mounted /cache still
# overrides it at runtime, so a deployment can refresh without rebuilding.
FROM --platform=$BUILDPLATFORM node:22-alpine AS frontend-build

WORKDIR /build
RUN apk add --no-cache zip chromium font-liberation
ENV DESIGN_CHROMIUM_PATH=/usr/bin/chromium
COPY frontend/package.json frontend/package-lock.json ./frontend/
COPY frontend/deck/package.json frontend/deck/package-lock.json ./frontend/deck/
RUN npm ci --prefix frontend --ignore-scripts && \
    npm ci --prefix frontend/deck --ignore-scripts
COPY frontend/ ./frontend/
COPY scripts/lib/frontend-paths.mjs scripts/lib/frontend.mjs scripts/lib/slopstrap.mjs scripts/lib/icon-packs.mjs ./scripts/lib/
COPY scripts/fetch-tailwind.mjs ./scripts/
RUN node scripts/fetch-tailwind.mjs
COPY bake/components.json bake/design-systems.json ./bake/
COPY bake/components/ ./bake/components/
COPY bake/reui/ ./bake/reui/
COPY bake/mantine/ ./bake/mantine/
COPY bake/daisyui/ ./bake/daisyui/
COPY bake/design-systems/ ./bake/design-systems/
COPY bake/slopstrap/ ./bake/slopstrap/
# UI kit live demos (frontend/kit-previews.mjs) bundle the kits' baked
# upstream demos; without this the build skips every kit silently.
COPY bake/uikits/ ./bake/uikits/
RUN --network=none node frontend/build.mjs --out /frontend-cache

# Lightweight export target so CI can extract `/frontend-cache` to the host for
# Playwright verification without rebuilding the frontend a second time.
FROM scratch AS frontend-export
COPY --from=frontend-build /frontend-cache/ /

FROM node:22-alpine

WORKDIR /app

# `zip` builds the distributable skill archive at image build time.
# `git` lets fetch-opendesign.mjs sparse-clone the design-systems subtree.
RUN apk add --no-cache zip git

# Upstream package, unmodified.
# `sharp` is optional: it is only needed by the thumbnail compressor. It
# ships prebuilt binaries for linux-x64, linux-arm64 and darwin, so the
# same script runs on the host and in this multi-arch image.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# The two large layers (bake ~570 MB, frontend ~120 MB) sit before
# `COPY scripts/` so a script edit does not re-copy them. Nothing above
# reads them; the RUNs below that do (warmup) still come after.
# The baked catalog: designs, AI components and preset catalogs.
# Produced by `npm run bake`.
COPY bake/ /cache/

# A catalog volume can hide /cache, so keep immutable browser assets alongside the skill.
COPY --from=frontend-build /frontend-cache/ /app/frontend-cache/

# Fetchers, preview server, MCP entrypoints.
COPY scripts/ ./scripts/

# The plugin (manifests, four top-level skills, and bundled sub-skills) ships
# inside the image so a container-only deployment can serve it for download,
# and so `docker run ... cat /app/plugins/...` works offline.
COPY plugins/designer-mcp/ ./plugins/designer-mcp/
# Marketplace manifests, so package-skill.mjs can build the offline
# local-marketplace zip (claude plugin marketplace add <dir>).
COPY .claude-plugin/marketplace.json ./.claude-plugin/
COPY .cursor-plugin/marketplace.json ./.cursor-plugin/
COPY .agents/plugins/marketplace.json ./.agents/plugins/

# Prebuilt zip so /skill serves a proper .zip rather than a tarball.
# It lands beside the skills root, where the /skill route looks for it.
RUN node scripts/package-skill.mjs --out /app/dist && \
    cp /app/dist/designer-mcp-skill.zip /app/dist/designer-mcp-marketplace.zip /app/plugins/designer-mcp/ && \
    rm -rf /app/dist

# Pre-warm Node's V8 bytecode compile cache so cold starts skip parsing and
# compiling. Each server only compiles the modules it actually loads, so the
# warmup drives the lazy paths too: catalog, kit and markdown tools for the
# MCP servers, and `/` + `/components` for the gallery (the image CMD).
# --network=none: loopback only, the warmup must not depend on the network.
# Node writes the cache at exit, and preview.mjs has no SIGTERM handler, so
# the gallery runs with a preloaded handler that exits cleanly.
RUN --network=none mkdir -p /app/.compile-cache && \
    export NODE_COMPILE_CACHE=/app/.compile-cache DESIGN_CACHE_DIR=/cache REFERO_CACHE_DIR=/cache \
      DESIGN_FRONTEND_DIR=/app/frontend-cache REFERO_CACHE_TTL_MS=315360000000 NODE_ENV=production && \
    node --input-type=module -e ' \
      await Promise.all([ \
        import("./scripts/lib/mcp-runtime.mjs"), \
        import("./scripts/lib/mcp-legacy-tools.mjs"), \
      ]); \
    ' && \
    printf '%s\n' \
      '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"warmup","version":"1"}}}' \
      '{"jsonrpc":"2.0","method":"notifications/initialized"}' \
      '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}' \
      '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"design_search","arguments":{"query":"dark fintech"}}}' \
      '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"design_facets","arguments":{}}}' \
      '{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"design_kit_search","arguments":{"query":"dialog"}}}' \
      '{"jsonrpc":"2.0","id":6,"method":"tools/call","params":{"name":"design_get","arguments":{"identifier":"stripe","include":"markdown"}}}' \
      | node scripts/mcp-server.mjs > /tmp/warm-mcp.out && \
    test "$(grep -c '"id":[3-6]' /tmp/warm-mcp.out)" = 4 && rm /tmp/warm-mcp.out && \
    printf '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"warmup","version":"1"}}}\n' \
      | node scripts/mcp-entry.mjs > /dev/null && \
    node --input-type=module -e ' \
      import { spawn } from "node:child_process"; \
      const port = "18787"; \
      const child = spawn(process.execPath, ["--import", "data:text/javascript,process.on(\"SIGTERM\",()=>process.exit(0))", "scripts/preview.mjs"], \
        { env: { ...process.env, PORT: port, HOST: "127.0.0.1" }, stdio: ["ignore", "ignore", "inherit"] }); \
      const exited = new Promise((r) => child.on("exit", r)); \
      const base = `http://127.0.0.1:${port}`; \
      let up = false; \
      for (let i = 0; i < 200 && !up; i++) { \
        up = await fetch(`${base}/healthz`).then((r) => r.ok, () => false); \
        if (!up) await new Promise((r) => setTimeout(r, 50)); \
      } \
      if (!up) { child.kill("SIGKILL"); throw new Error("gallery warmup: /healthz never answered"); } \
      for (const p of ["/", "/components"]) { \
        const r = await fetch(base + p); await r.arrayBuffer(); \
        if (!r.ok) throw new Error(`gallery warmup: ${p} -> ${r.status}`); \
      } \
      child.kill("SIGTERM"); \
      const code = await exited; \
      if (code !== 0) throw new Error(`gallery warmup: exit ${code}`); \
    '

ENV DESIGN_CACHE_DIR=/cache \
    DESIGN_FRONTEND_DIR=/app/frontend-cache \
    REFERO_CACHE_DIR=/cache \
    REFERO_CACHE_TTL_MS=315360000000 \
    NODE_COMPILE_CACHE=/app/.compile-cache \
    PORT=8787 \
    HOST=0.0.0.0 \
    NODE_ENV=production

VOLUME ["/cache"]
EXPOSE 8787

# Default: the preview gallery on 8787.
#   node scripts/mcp-entry.mjs     the upstream Refero MCP server (7 tools)
#   node scripts/mcp-server.mjs    the generic design MCP server (design_* tools)
CMD ["node", "scripts/preview.mjs"]
