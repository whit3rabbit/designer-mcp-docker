# Designer MCP Tools Reference

`scripts/mcp-server.mjs` exposes **19 `design_*` tools** over the offline local cache (or a hosted static site via `DESIGN_REMOTE_URL` / `--url`).

For the upstream `refero_*` server (`scripts/mcp-entry.mjs`), see [refero-legacy.md](refero-legacy.md).

## Runtime Options

- **Toolset filtering (`--toolsets` / `DESIGN_TOOLSETS`):** Enable only specific toolsets to shrink `tools/list`:
  - `core` (`design_search`, `design_facets`, `design_get`, `design_file`, `design_template`, `design_markdown_check`, `design_markdown_render`)
  - `kits` (`design_kit_list`, `design_kit_search`, `design_kit_docs`, `design_kit_code`)
  - `extras` (`design_preset`, `design_library`, `design_assets`)
  - `dashboards` (`design_dashboards`)
  - `catalogue` (`design_catalogue`)
  - `diagrams` (`design_diagram`)
  - `picks` (`design_picks`, `design_resolve`)
- **Legacy compatibility (`--legacy-tools` / `DESIGN_LEGACY_TOOLS=1`):** Re-exposes the 50 pre-v2 granular `design_*` tool names alongside the 18 consolidated tools.
- **Heading-based doc navigation (`outline` & `section`):** On `design_get` (`include: "markdown"`) and `design_kit_docs`, pass `outline: true` to list headings with byte offsets, then `section: "<heading>"` to read a single section instead of paging a 100–380 KB doc.
- **Reply size limit:** Default 120,000 bytes (`DESIGN_MCP_MAX_RESPONSE_BYTES`). Large text/file replies page via `offset` and `maxBytes` (default 40,000, max 100,000).

---

## Design Systems & Refero Styles (7 tools)

### `design_search`
Search or browse design systems across Refero (1,342), Refero Styles (788), OpenDesign (198), and System Templates (7). Omit `query` to list/filter.
- `query?`, `source?` (`all` | `refero` | `opendesign` | `style` | `template`), `theme?` (`light` | `dark` | `mixed`), `hue?`, `ground?`, `industry?`, `mood?`, `surface?`, `offset?`, `limit?` (1–100), `detail?` (`summary` | `full`).
- Summary rows omit external `thumbnailUrl`/`screenshotUrl` unless `detail: "full"`.

### `design_facets`
Return distributions for `themes`, `sources`, `hues`, `grounds`, `industries`, `moods`, `surfaces`, and `fonts`.

### `design_get`
Resolve one design system or Refero Style by `identifier` (`designer:<source>:<id>`, UUID, slug, hostname, or site name).
- `identifier` (required), `source?` (`refero` | `opendesign` | `style`), `include?` (`summary` | `style` | `markdown` | `full`), `detail?`, `outline?`, `section?`, `offset?`, `maxBytes?`.
- `include: "style"` attaches the domain-matched Refero Style deep profile (named tokens, component CSS recipes, dos/donts). `include: "markdown"` returns `DESIGN.md` with `outline`/`section` support.

### `design_file`
Read one file from an OpenDesign package, Claude Design export, or vendored template.
- `kind` (`opendesign` | `claude` | `template`), `identifier` (required), `path` (required), `offset?`, `maxBytes?`.

### `design_template`
List the 7 vendored design-system templates, get one by `slug` (omits duplicate `manifest` unless `detail: "full"`), or generate a blank/preset-filled manifest (`manifest: true`, `name?`, `preset?`).
- `slug?`, `query?`, `limit?`, `detail?`, `manifest?`, `name?`, `preset?`.

### `design_markdown_check`
Parse, extract a normalized manifest from, or validate a `DESIGN.md` document. Pass **either** `identifier` or `content` (plus optional `css` or `tokens`).
- `mode?` (`parse` | `manifest` | `validate`, default `parse`), `identifier?`, `content?`, `source?`, `css?`, `tokens?`, `slug?`, `name?`, `observed?`, `required?`.

### `design_markdown_render`
Render a `DESIGN.md` draft from `name` (required), `tokens?`, and `body?`.

---

## UI Kits & Components (4 tools)

### `design_kit_list`
List all 24+ UI kits and component libraries, page items inside one `kit` (`offset`, `limit` default 40, max 500, `detail`), or pass `kit: "concepts"` for the 49 cross-library concepts (Button, Dialog, Tabs...) with the kits that implement each.
- Kits: `heroui`, `mantine`, `daisyui`, `baseui`, `ui-sdk`, `gradientdeck`, `reui`, `hyperui`, `shadcn`, `slopstrap`, plus 16 `uikits` (`chakra`, `mui`, `antd`, `primereact`, `coss`, `magicui`, `motion`, `unocss`, `panda`, `vanilla-extract`, `stylex`, `openprops`, `ark`, `reactbits`, `aceternity`, `twentyfirst`). `kit: "uikits"` lists only those 16. `uikit:chakra` and `chakra` are both accepted.
- A kit page has one shape for every kit: `total`, `offset`, `returned`, `nextOffset`, `categories` (`name`, `count`: the valid `section` values), and `items` (`slug`, `ref`, `name`, `category`, `previewable`, `concept`, `desc`). HeroUI and Base UI add `guides`, daisyUI adds `themes`, UI kits add `license`.

### `design_kit_search`
Ranked component search across all kits or within one `kit` (accepts aliases like `magic-ui`, `21st-dev`, `open-props`, `ui-sdk`, and `uikits`). Exact name matches rank first, then prefix matches, and libraries are interleaved before repeats. A term that names a concept also matches it: `modal` finds dialogs, `date picker` finds calendars (`expandedConcepts` says so).
- `query?`, `kit?`, `kind?` (`component` | `guide` | `topic` | `tokens` | `index`), `section?` (a category from `design_kit_list`), `stack?` (`React`, `HTML`, `CSS`), `styling?` (`Tailwind`, `Headless`, ...), `previewable?`, `concept?` (`dialog`, `modal`, `date picker`), `offset?`, `limit?`, `detail?`.
- With only `query`, `kind` and the kit's own filter, `heroui`, `baseui`, `mantine`, `daisyui`, `gradientdeck`, and the UI kits use their own searchers (which also match guides and docs). Any other filter uses the cross-library index, whose rows carry `kit`, `stack`, `styling`, and `previewable`. An unknown `kit` or `concept` is an error.

### `design_kit_docs`
Read offline component docs, guides, or migration guides for `ui-sdk`, `heroui`, `baseui`, or any `uikit`. Supports `outline: true` and `section: "<heading>"`.
- `kit` (required), `item` (required), `kind?` (`component` | `guide` | `migration`), `outline?`, `section?`, `offset?`, `maxBytes?`.

### `design_kit_code`
Read component source, CSS, or theme variables for `gradientdeck`, `heroui`, `mantine`, `daisyui`, `reui`, `hyperui`, `shadcn`, or any `uikit`.
- `kit` (required), `item` (required), `variant?`, `path?`, `kind?` (`source` | `styles` | `theme`), `theme?`, `detail?`, `offset?`, `maxBytes?`.
- `reui`: `item: "<category>"` lists the category's examples and their refs; `item: "<category>:<example>"` with `variant: "radix"` or `"base"` returns that example's code (pageable). Without `variant` both flavors return, which can exceed the reply limit.
- `heroui` source also returns `example.html`: the gallery's live preview markup, which renders against `@heroui/styles` alone.
- `daisyui` with `detail: "full"` adds `previewHtml`, a complete themed page (`theme?` picks one of the 35 baked themes).
- `hyperui`/`shadcn` without `variant` return full example pages while they fit and name the rest in `moreVariants`.
- UI kit items with live demos (`antd`, `mui`, `primereact`, `chakra`, `magicui`, `coss`, `motion`) list `liveDemos` (`id`, `title`, `path`, `ref`): demos the gallery renders offline. Read one with `path`. Refs take an optional demo: `designer:uikit:<kit>:<item>:<demo>`.

---

## Presets, Libraries, Assets, Dashboards, UI Catalogue & Picks (7 tools)

### `design_preset`
Search background patterns, gradients, and liquid-glass presets (`query?`, `kind?`, `limit?`), or fetch their CSS by `kind` + `ids`.

### `design_library`
Search vendored library install manifests (`query?`, `limit?`), or fetch one by `id` (`react`, `tailwind`, `shadcn`, `radix-ui`, `lucide`, `heroicons`, `motion`, etc.) for install steps and setup files.

### `design_assets`
Inspect built offline frontend CDN assets: `view: "summary"` (default, omits 200+ transitive packages), `"packages"` (full list), or `"importmap"`.

### `design_dashboards`
List/search offline `designer-dashboards` artifacts (`kind`: `all` | `stacks` | `starters` | `presets` | `verticals` | `frameworks` | `references` | `subskills`, `query?`, `limit?`) or read one (`kind` + `id` + optional `path`, `offset?`, `maxBytes?`).

### `design_catalogue`
Search or inspect 192 real mobile & web apps (127 mobile, 65 web; 66,846 searchable screen captions and top-20 offline WebP screen previews per app). Gallery routes: `/catalogue`, `/catalogue/mobile`, `/catalogue/web`, `/catalogue/app/<slug>`.
- `mode?` (`apps` | `screens` | `app` | `facets`, default `apps`).
- `apps` / `screens` filters: `query?`, `app?`, `platform?` (`mobile` | `web`), `topic?`, `hasImage?` (only screens with baked WebP previews), `offset?`, `limit?`.
- `mode: "app"` with `app` (and optional `query`, `hasImage`, `offset`, `limit` for screens). Returns `platformRoute` and `localMediaPath` when the screen WebP is baked on disk.
- Canonical refs: `designer:catalogue:app:<slug>` and `designer:catalogue:app:<slug>:<position>`.

### `design_diagram`
Find an SVG diagram by the shape of the content. The catalogue is the svgdiagram.ai library (1,073 designs in 27 categories: timelines, flowcharts, architecture, org charts, SWOT, funnels, cycles, roadmaps, charts). Gallery route: `/svg-diagrams`.
- `mode?` (`search` | `get` | `facets`, default `search`).
- `mode: "search"`: `query?` (words describing the shape of the content, not the topic, such as "customer journey" or "pros and cons"), `category?` (`timeline`, `flowchart`, `architecture`, `swot`, `funnel`, `cycle`, `chart`, `roadmap`, `org-chart`, …), `offset?`, `limit?` (1–100, default 20).
- `mode: "get"`: `design` (required, exact design id) returns the description and usage note, then where the reviewed render is: `svgPath` inside the layer, `thumbPath`, `localSvgPath` on the server's disk, `galleryRoute`, and `remoteSvgUrl` in remote mode.
- Read each result's `usageNote`: it says what the diagram is for and what it is not for.
- A render is ready to place in a document, and its labels are an example. To use your own words, reword the `<text>` elements. The designer-documents skill's `references/diagrams.md` has the steps for a deck, a page, and a PDF.
- Free for commercial use, no attribution. To draw new content into a layout instead of rewording a render, the svgdiagram.ai render endpoint does it over the network.
- Canonical refs: `designer:diagram:<id>`.

### `design_picks`
Read or manage the user's queued gallery picks (`action`: `list` | `add` | `remove` | `clear`, `ref?`, `label?`, `note?`, `resolve?`). Reads from `DESIGN_GALLERY_URL/api/picks` or `DESIGN_PICKS_FILE`. Also exposed as MCP resource `designer://picks`.

### `design_resolve`
Resolve any canonical `designer:<kind>:<id>` URI into a compact structured summary + `nextTools` hints.
- Code-bearing kinds (`component`, `heroui`, `mantine`, `daisyui`, `uikit`, `tailwind`, `reui`) also return `nextCall`: the exact `design_kit_code` call for that pick, including the variant, example, or theme in the ref.
- `include: "code"` runs `nextCall` and returns its result as `code`, so a pick sent from the gallery becomes working code in one call. If that reply is too large, drop `include` and run `nextCall` with `maxBytes`/`offset`.
