---
name: designer-mcp
description: "Use the offline Designer catalog: gallery picks and designer:* refs, design-system lookup, mobile & web app screens, component docs and code (HeroUI, Mantine, daisyUI, Base UI, shadcn, UI kits), presets, icons, fonts. Also installs and fixes the MCP server."
---

# Designer MCP: Use the Catalog

The `designer` MCP server serves the whole catalog offline through `design_*` tools: design systems, component libraries, presets, templates, and whatever the user picked in the gallery. This skill says which tool to call for which ask. Parameters for every tool are in [references/mcp-tools.md](references/mcp-tools.md).

## Start from what the user said

| The user | Call, in order |
|---|---|
| Says "use what I sent from Designer" or "use my picks" | `design_picks` (`action: "list"`, `resolve: true`). For each pick that carries code, `design_resolve` (`ref`, `include: "code"`). Honor each pick's `note`. |
| Pastes a `designer:<kind>:<id>` ref | `design_resolve` (`ref`). Run the `nextCall` it returns, or choose from `nextTools`. |
| Wants a look, a theme, or "make it like Linear" | `design_facets` when you need valid filter values, then `design_search`, then `design_get` (`include: "style"` for the deep profile, `"markdown"` for `DESIGN.md`). Building from the result is the [design-system](../design-system/SKILL.md) skill's job. |
| Wants mobile or web app screen inspiration or real user flows (e.g. "onboarding flow", "checkout screens", "web SaaS screens") | `design_catalogue` (`mode: "facets"` for platform/topic counts, `mode: "apps"` with `platform: "mobile" \| "web"`, `mode: "screens"` with `query` and optional `hasImage: true`, or `mode: "app"` with `app`). |
| Wants a component from a library | `design_kit_search` (`query`, `kit`), then `design_kit_docs` for usage and `design_kit_code` for source. See the kit table below. |
| Says "install shadcn", "set up Tailwind", "add fonts" | `design_library` (`query`, then `id`), and `design_assets` for the offline CDN. Follow [references/library-setup.md](references/library-setup.md). |
| Wants a background, gradient, or glass effect | `design_preset` (`query`, `kind`), then `design_preset` with `kind` + `ids` for the CSS. |
| Wants to start from a vendored template | `design_template` (no `slug` lists, `slug` reads one), then `design_file` (`kind: "template"`) per file. |
| Has a `DESIGN.md` to check or draft | `design_markdown_check` (`mode`: `parse`, `manifest`, or `validate`), `design_markdown_render`. |
| Wants files from an OpenDesign or Claude Design package | `design_get` lists `files[]` / `claudeFiles[]`, then `design_file` (`kind: "opendesign"` or `"claude"`). |
| Is building an admin dashboard | `design_dashboards`, and the [designer-dashboards](../designer-dashboards/SKILL.md) skill. |

Icons, fonts, and charts have no list tool. The user picks them in the gallery and they arrive as refs (`designer:icon:<set>:<name>`, `designer:font:<slug>`, `designer:chart:<lib>`) for `design_resolve`.

## Rules

- Never guess a slug or id. List or search first, then pass the exact identifier back.
- Large docs: `outline: true`, then `section: "<heading>"`. Files page by `offset` and `maxBytes`; follow `nextOffset` until it is absent.
- An empty picks queue is normal when the user picked on the hosted static gallery, which cannot write to the queue. Ask them to paste the copied prompt or the refs.
- No `design_*` tools in the client means the server is not registered or the image is older than this skill. Say so and go to setup below. Do not fabricate tool output.

## Component libraries

Use the library the project already depends on. For greenfield work, match the stack to the artifact instead of defaulting unexamined to React + Tailwind + shadcn: plain HTML + modern CSS (`openprops`, `picocss`) or Web Components (`webawesome`) for tools and static pages; headless primitives (`baseui`, `react-aria`, `ark`, `reka-ui` for Vue, `bits-ui` for Svelte, `ui-sdk`) + CSS Modules, `vanilla-extract`, `panda`, `stylex`, `unocss`, or token-locked Tailwind v4 for apps; or a full suite (`mantine`, `chakra`, `mui`, `antd`, `heroui`, `daisyui`) when requested — see [styling-and-stack.md](../design-system/references/styling-and-stack.md).

| Project uses | `kit` | Start with |
|---|---|---|
| HeroUI v3 (`@heroui/react`) | `heroui` | [heroui/heroui-react/SKILL.md](heroui/heroui-react/SKILL.md). Restyling and custom themes: [heroui-theming](heroui/heroui-theming/SKILL.md). React Native: [heroui-native](heroui/heroui-native/SKILL.md). v2 to v3: [heroui-migration](heroui/heroui-migration/SKILL.md). |
| `@ui-sdk/*` | `ui-sdk` | [ui-sdk/SKILL.md](ui-sdk/SKILL.md) |
| Mantine (`@mantine/core`) | `mantine` | `design_kit_search`, then `design_kit_code` for the full TSX and CSS module |
| daisyUI 5 (plain HTML classes) | `daisyui` | `design_kit_search`, then `design_kit_code` for classes and example HTML |
| Base UI (`@base-ui/react`, headless) | `baseui` | `design_kit_docs` for a component, `design_kit_docs` (`kind: "guide"`) for the handbook |
| React Aria, Web Awesome, Reka UI (Vue), Bits UI (Svelte), Pico CSS | `react-aria`, `webawesome`, `reka-ui`, `bits-ui`, `picocss` | `design_kit_search`, then `design_kit_docs` / `design_kit_code` |
| shadcn/ui, HyperUI (Tailwind) | `shadcn`, `hyperui` | `design_kit_search`, then `design_kit_code` |
| Chakra, MUI, Ant Design, PrimeReact, Magic UI, and 11 more kits | id from `design_kit_list` | `design_kit_search`, then `design_kit_docs` for usage and `design_kit_code` for code |

`@ui-sdk/*` is a headless behavior library (keyboard navigation, focus, ARIA; React, Vue, Svelte, Solid, web components) that ships no styles. Reach for it when the project already depends on it, or when you must build an accessible component that no installed library provides.

To compare one primitive across libraries, `design_kit_list` (`kit: "concepts"`) names the kits that implement it.

## Server setup and troubleshooting

The server is a stdio process over a baked local cache (or a hosted static site through `DESIGN_REMOTE_URL` / `--url`). It never listens on a port.

- **Plugin install:** `.mcp.json` registers the `designer` server automatically, pinned to the matching image tag.
- **Manual install:** copy-paste snippets for 24 agent harnesses (Docker and local checkout) are in [install/README.md](install/README.md).
- **A tool this skill names is missing:** the image is old. A hand-pinned `:latest` tag does not update itself: run `docker pull ghcr.io/whit3rabbit/designer-mcp:latest` and restart the client.
- **Smaller tool list:** `--toolsets core,kits` (or `DESIGN_TOOLSETS`) exposes a subset. `--legacy-tools` re-exposes the 50 pre-v2 names for an old workflow.

## Other plugin skills

| Task | Skill |
|---|---|
| Decide and build a look: `DESIGN.md` capture, research, craft rules, visual QA | [design-system](../design-system/SKILL.md) |
| Admin dashboard, SaaS console, internal tool | [designer-dashboards](../designer-dashboards/SKILL.md) |
| Word, PowerPoint, Excel, or PDF deliverable | [designer-documents](../designer-documents/SKILL.md) |
| Lint, fix, or migrate Tailwind v4 classes; audit `@theme` tokens | [designer-tailwindcss](../designer-tailwindcss/SKILL.md) |
| Audit UI, a site, a document, or a `DESIGN.md` against Apple HIG and design craft, or build a web screen that looks like iOS or macOS | [designer-apple](../designer-apple/SKILL.md) |

A sibling skill is missing: [references/skill-directory.md](references/skill-directory.md) has the installed-check and install commands.

## References

- [references/mcp-tools.md](references/mcp-tools.md): every tool, its arguments, toolsets, and paging
- [references/library-setup.md](references/library-setup.md): installing libraries, fonts, and offline CDN assets
- [references/refero-legacy.md](references/refero-legacy.md): the legacy `refero_*` server
- [references/skill-directory.md](references/skill-directory.md): the plugin's skills and how to install them
