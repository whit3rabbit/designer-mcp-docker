# designer-mcp-docker

**Offline design for local LLMs and coding agents, and usable online as well.** A self-contained design system and UI catalog for both **humans** (a browsable web gallery) and **AI agents** (MCP server + skills).

**[Browse the live gallery → whit3rabbit.github.io/designer-mcp-docker](https://whit3rabbit.github.io/designer-mcp-docker/)**. Explore design systems, live component previews, UI kit docs, presets, and templates in your browser with zero setup.

[![image: ghcr.io](assets/badges/image.svg)](https://github.com/whit3rabbit/designer-mcp-docker/pkgs/container/designer-mcp)
[![publish: GitHub Actions](assets/badges/publish.svg)](https://github.com/whit3rabbit/designer-mcp-docker/actions/workflows/publish.yml)
[![license: MIT](assets/badges/license.svg)](LICENSE)

## What's inside

- **Design Systems (`DESIGN.md` & tokens)**: 1,540+ real product design systems with color tokens, typography scales, screenshots, and ready-to-use `DESIGN.md` specs, plus 788 deep Refero Styles profiles (named tokens, component recipes, dos/donts).
- **UI Components & Kits**: AI components with live previews, the full shadcn/ui registry, ReUI, HeroUI v3, Mantine UI, daisyUI 5, Base UI, and 16 UI kit catalogs (Chakra, MUI, Ant Design, Magic UI, Motion Primitives, Open Props, and more), plus a cross-library comparator for common primitives.
- **Icons, Fonts & Charts**: five icon packs (Lucide, Tabler, Phosphor, Hugeicons, Radix) with copyable SVG and React imports, 23 self-hosted `@fontsource` families, and live Chart.js, ECharts, ApexCharts, D3, and Tabulator examples.
- **Presets, Templates & Starters**: CSS gradients, patterns, glass effects, 7 design-system templates, and offline dashboard starters.
- **Offline-first, online-capable**: everything is baked into the Docker image for air-gapped local LLM workflows (`--network none`), or you can browse and query the hosted GitHub Pages gallery online.

---

## Quick Start

### 1. Install the Plugin (Claude Code & ZCode)

Installing the plugin sets up all five agent skills and registers the Docker MCP server automatically.

**Claude Code:**

```bash
claude plugin marketplace add whit3rabbit/designer-mcp-docker
claude plugin install designer-mcp@designer-mcp-docker
```

**ZCode:** Open **Plugin Marketplace → Add → Add Plugin Marketplace**, paste `https://github.com/whit3rabbit/designer-mcp-docker`, and install **Designer MCP**.

### 2. Install for Any Other Agent (Codex, Cursor, Copilot, Gemini CLI, etc.)

Install the skills with the skills CLI:

```bash
npx -y skills add whit3rabbit/designer-mcp-docker
```

Then ask your agent to configure the MCP server (24 harnesses supported):

> Install the designer MCP server for \<your agent\>

For manual MCP configuration, remote URL mode, and developer options, see [the MCP setup guide](docs/MCP.md).

**Updating:** plugin installs update in place. Skills CLI installs need `npx -y skills update -g` (or without `-g` for a project install). If you installed before v2.3.0, also run `npx -y skills remove designer-ui` once: that skill was merged into `design-system` and `designer-mcp`.

### 3. Run the Gallery Locally in Docker

Run the container and open `http://127.0.0.1:8787` to browse offline or download the offline skill/marketplace bundles:

```bash
docker run -d --name designer-mcp-gallery \
  -p 127.0.0.1:8787:8787 \
  ghcr.io/whit3rabbit/designer-mcp:latest
```

The image is multi-arch (`linux/amd64` and `linux/arm64`), so Docker pulls the right one for your machine. For an air-gapped host, `docker save` the exact tag the plugin pins (see `plugins/designer-mcp/.mcp.json`) on a connected machine and `docker load` it on the target: Docker cannot pull offline.

---

## Using It With Your Agent

**Pick in the gallery, build with your agent.** Every theme, component, preset, icon, and font in the gallery has a `+ Send to MCP` button. Picks collect in the MCP tray (top right), where you can add a note to each one. Then:

1. Click **Copy MCP Prompt** in the tray and paste it into your agent. This works everywhere, including the hosted GitHub Pages gallery.
2. The agent resolves each `designer:*` reference (for example `designer:refero:<id>`, `designer:heroui:button`, `designer:icon:tabler:home`) with `design_resolve`, which returns a summary plus the exact follow-up call for its tokens, docs, or code.

You can also paste a reference by hand, or just describe what you want. Example asks:

> Use what I sent from Designer to restyle the settings page.
>
> Find a dark fintech design system with a teal accent and write its DESIGN.md into this repo.
>
> Show me the HeroUI v3 Tabs docs and an example, then build a tabbed profile page.
>
> Capture https://example.com as a DESIGN.md, then build our landing page in that style.

**Live sync (optional):** the gallery can also hand picks to the MCP server directly, so you say "use what I sent" without pasting. Both processes must see the same picks file. Run the gallery with a shared folder mounted, then add the same `-v ~/.designer-mcp:/state -e DESIGN_PICKS_FILE=/state/picks.json` arguments to the MCP server's `docker run` in your agent's MCP config:

```bash
docker run -d --name designer-mcp-gallery \
  -p 127.0.0.1:8787:8787 \
  -v ~/.designer-mcp:/state -e DESIGN_PICKS_FILE=/state/picks.json \
  ghcr.io/whit3rabbit/designer-mcp:latest
```

---

## Bundled Skills

Skills load on their own when a request matches; you do not need to name them.

- **`design-system`**: Design UI from real references: capture a page or document as `DESIGN.md`, research and lock a direction, build it with craft rules (bundled `frontend-design`), and verify the render. Also authors new design-system templates.
- **`designer-mcp`**: Use the offline catalog through the 19-tool MCP server: gallery picks and `designer:*` refs, design-system lookup, Mobile & App Screens (192 apps / 66k screen captions), 1,073 reviewed SVG diagrams, component docs and code (HeroUI, Mantine, daisyUI, Base UI, shadcn, UI kits, with bundled HeroUI v3 and `@ui-sdk/*` guides), presets, icons, and fonts. Also installs and fixes the MCP server for 24 agent harnesses.
- **`designer-dashboards`**: Scaffold, style, and audit multi-framework admin dashboards, SaaS consoles, and internal tools (`init`, `design`, `ui`, `login`, `pages`, `audit`).
- **`designer-documents`**: Create, edit, validate, and convert Word, PowerPoint, Excel, and PDF deliverables.

---

## Documentation & License

- [The MCP setup guide](docs/MCP.md): manual MCP configuration, remote URL mode (`DESIGN_REMOTE_URL`), `refero_*` server, and tool reference.
- [The architecture guide](docs/ARCHITECTURE.md): internals, fetchers, cache layout, static site builds, and local development.
- [The data source guide](docs/DATA-SOURCE.md): data sources, `robots.txt` / Terms of Use compliance, and attribution.

**License:** MIT for this project. Vendored packages and upstream design data retain their respective licenses. Cached data is for local use and not redistributed.
