# Designer Tailwind CSS Reference

## Directory Layout

Each scraped version is isolated under `data/<version>/`. Only `organized/` ships (git, image, skill zip); `raw/` and `parsed/` are local scrape intermediates, ignored everywhere and rebuilt by the maintainer refresh below.

```
data/
└── v4.3/
    ├── raw/
    │   ├── _meta.json          # Version, npmVersion, scrapedAt, sections, page statuses
    │   └── pages/*.html        # Raw HTML pages
    ├── parsed/
    │   ├── _parsed_meta.json   # Extracted titles, descriptions, utility tables
    │   └── *.md                # Markdown files with YAML frontmatter
    └── organized/
        ├── INDEX.md            # Full table of contents with relative links
        ├── catalog.json        # Machine-readable index + utility mappings
        ├── 01-getting-started/
        ├── 02-core-concepts/
        └── ...
```

## Script CLI Options

### `scripts/scrape.mjs`
- `--out <dir>`: Custom output directory (defaults to `data/<version>/raw`).
- `--version <tag>`: Override auto-detected version tag (e.g. `v4.3`).
- `--limit <n>`: Scrape only the first `n` discovered pages.
- `--concurrency <n>`: Parallel requests (default `2`).
- `--delay <ms>`: Pause after each request per worker (default `250`).
- Reads `https://tailwindcss.com/robots.txt` first and skips any page it disallows for `*`. A 4xx robots.txt means no rules (RFC 9309); a 5xx or unreachable host aborts.
- `--force`: Re-fetch pages even if cached locally.

### `scripts/parse.mjs`
- `--version <tag>`: Target version under `data/`.
- `--raw <dir>` / `--out <dir>`: Explicit input/output directories.

### `scripts/organize.mjs`
- `--version <tag>`: Target version under `data/`.
- `--parsed <dir>` / `--out <dir>`: Explicit input/output directories.

### `scripts/lint.mjs`
- `--docs` (default): Validate YAML frontmatter, balanced code fences, unique slugs, `INDEX.md` links, and raw HTML leakage.
- `--code <file-or-dir>`: Scan `.html`, `.jsx`, `.tsx`, `.vue`, `.svelte`, `.astro` for:
  - Removed v3 classes (`bg-opacity-*`, `flex-grow*`, `flex-shrink*`, `overflow-ellipsis`, `decoration-slice`)
  - Duplicate exact classes and conflicting base `display` / `text-align` utilities
  - Arbitrary hex values (`bg-[#...]`) instead of semantic `@theme` tokens
  - Arbitrary font sizes (`text-[13px]`) instead of `@theme` type-scale tokens (`arbitrary-font-size` warning)
  - Default `indigo`/`violet`/`purple` palette utilities (`default-indigo-palette` warning)
  - `backdrop-blur-*` outside a full-cover overlay (`glass-panel` warning)
  - Decorative gradients and gradient text: `bg-linear-to-*`, `bg-radial`, `bg-conic`, `bg-clip-text` (`decorative-gradient` warning)
  - Hover transforms: `hover:scale-*`, `hover:translate-*`, `hover:rotate-*` (`hover-transform` warning)
  - Colored shadows: `shadow-primary/40`, `shadow-sky-500/50` (`colored-glow` warning)
  - Long utility chains of 18+ classes on one attribute (`utility-soup` warning)
  - `outline-none` (v4 meaning changed; v3 behavior is `outline-hidden`)
  - `outline-none` / `outline-hidden` without a `focus-visible:` (or `focus:`) ring or outline
- `--strict`: Exit non-zero on warnings as well as errors.
- `--json`: Output machine-readable JSON findings.

### `scripts/design-helper.mjs`
- `search <query> [--limit 10] [--version <tag>]`
- `lookup <slug-or-utility> [--version <tag>]`
- `sections [--version <tag>]`
- `tokens [--version <tag>]`
- `patterns [card|button|input|badge|glass|modal|dashboard-grid]`

## Frontmatter Schema

Every organized Markdown file includes:

```yaml
---
title: "Padding"
section: "Spacing"
section_slug: "spacing"
slug: "padding"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling an element's padding."
source_url: "https://tailwindcss.com/docs/padding"
scraped_at: "2026-12-01T13:20:00.000Z"
utility_count: 44
---
```

## Tailwind v4 Design & Migration Checklist

When reviewing pages or auditing design systems against `data/v4.3/organized/`:
- **Theme configuration**: Tailwind v4 uses CSS-first `@theme { --color-*: ...; --font-*: ...; }` instead of `tailwind.config.js` (`02-core-concepts/theme.md`). Use `@tailwindcss/vite` on Vite instead of PostCSS where possible.
- **Anti-slop token lock**: Reset default palettes with `--color-*: initial;` inside `@theme` on branded systems, and expose semantic roles via `@theme inline` (`--color-surface`, `--color-ink`, `--color-accent`) so default `indigo-*` utilities cannot resolve.
- **Opacity modifiers**: Use `bg-black/50`, `text-sky-600/80` instead of removed `bg-opacity-*` / `text-opacity-*`.
- **Scale shifts**: `shadow-sm` -> `shadow-xs`, `rounded-sm` -> `rounded-xs`, `blur-sm` -> `blur-xs` for the smallest step.
- **Flex & text renames**: `flex-grow` -> `grow`, `flex-shrink` -> `shrink`, `overflow-ellipsis` -> `text-ellipsis`, `decoration-slice` -> `box-decoration-slice`.
- **Accessibility**: v3 `outline-none` became `outline-hidden`; v4 `outline-none` also removes the outline in forced-colors mode. Never hide the outline on interactive elements without `focus-visible:outline-*` or `focus-visible:ring-*`.

## `designer-mcp` Integration Matrix

| Goal | `designer-mcp` Tool(s) | `designer-tailwindcss` Follow-up |
|---|---|---|
| Find Tailwind UI components | `design_kit_search` (`styling: "Tailwind"`), `design_kit_list` | `design-helper.mjs lookup` to verify v4 utilities |
| Pull & adapt component code | `design_kit_code`, `design_kit_docs` | `lint.mjs --code` to catch v3 deprecations, conflicts, & a11y rings |
| Audit a picked design system | `design_picks`, `design_resolve`, `design_get`, `design_markdown_check` | Map tokens to `@theme` via `02-core-concepts/theme.md` & `colors.md` |
| Install & presets | `design_library` (`tailwind`, `shadcn`), `design_preset`, `design_assets` | `design-helper.mjs patterns` & `tokens` for consistent spacing/dark mode |

## Maintainers: Refresh the Docs (needs network)

Not a user workflow: the shipped image is offline, and only `organized/` ships. Run from the skill directory on a networked machine:

```bash
node scripts/scrape.mjs          # Scrape tailwindcss.com/docs (honours robots.txt) with version tag
node scripts/parse.mjs           # Convert HTML -> Markdown + YAML frontmatter
node scripts/organize.mjs        # Organize into sections + INDEX.md + catalog.json
node scripts/lint.mjs --docs --strict
```
