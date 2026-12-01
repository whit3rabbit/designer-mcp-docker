# MCP audit: component search, categories, and library type

Method: drove `scripts/mcp-server.mjs` over stdio against `bake/` and `dist/frontend/`, calling `design_kit_list`, `design_kit_search`, `design_kit_code` and `design_resolve` with and without `kit`, `section`, `kind`, `offset` and `limit`. Every finding below comes from an observed reply. Code references are in `scripts/lib/mcp-runtime.mjs`.

## How the tools route

```mermaid
flowchart TD
  L["design_kit_list(kit?)"] -->|no kit| HUBL["hub.libraries: 26 kits"]
  L -->|heroui, mantine, daisyui, baseui| FULL["whole per-kit catalog<br/>(no paging, 16 to 26 KB)"]
  L -->|chakra, mui, ... 16 uikit ids| UIK["handleUikitList (paged)"]
  L -->|gradientdeck, shadcn, reui, hyperui| BAD1["hub.items filtered by it.library<br/>always 0 rows"]:::bug
  S["design_kit_search(query, kit?, section?, kind?)"] -->|heroui, mantine, daisyui, baseui, gradientdeck, uikit id| PER["per-kit search (each shape differs)"]
  S -->|no kit, or shadcn, reui, hyperui| UNI["unified hub search<br/>substring AND, no ranking"]
  UNI -->|kit given| BAD2["filter on it.library: 0 rows"]:::bug
  R["design_resolve(designer:compare:x)"] --> BAD3["found: true for any x,<br/>no implementations"]:::bug
  classDef bug fill:#fde2e2,stroke:#b42318,color:#7a1212
```

## P0: broken

1. **Library filter matches nothing for four libraries.** `handleKitList` and `handleKitSearch` filter hub items on `it.library`, but hub items carry `lib`.
   - `design_kit_list` for `gradientdeck`, `shadcn`, `reui` and `hyperui` returns `total: 0`.
   - `design_kit_search` with `kit: "shadcn"` or `"reui"` returns 0.
   - ReUI (87 categories, 1,264 variants), shadcn and HyperUI have no other list or search path, so they cannot be browsed by library over MCP at all.
2. **The unified search ignores most fields.** Its search text reads `it.library`, `it.concept` and `it.summary`, none of which exist. The library name and the description are therefore not searchable.
   - `"heroui button"` returns 0.
   - `"react"` returns 4, although about 1,500 items have the React stack.
3. **Kit ids do not round-trip.** `design_kit_list` with no `kit` returns ids such as `uikit:chakra`, and every kit tool rejects that id: "Unknown kit 'uikit:chakra'". Only the bare `chakra` works.
4. **`totalComponents` is always 0.** `handleKitList` reads `hub.total`, but the hub returns `totals.items` (2,035).

## P1: silent or misleading

5. **Paging is ignored for four kits.** For `heroui`, `mantine`, `daisyui` and `baseui`, `design_kit_list` returns the whole catalog (16 to 26 KB) whatever `offset` and `limit` say, although the tool description promises "default 40 rows".
6. **Filters are dropped without saying so.**
   - `kind` is ignored on the unified path.
   - `section` is ignored for `heroui` and `baseui`.
   - `kit: "uikits"` returns an empty result instead of an error or a search across all kits.

   An empty or unfiltered reply reads as an answer (AGENTS.md: "throw for a bad argument").
7. **Concepts are unreachable, and `design_resolve` fakes success.**
   - `designer:compare:<anything>` returns `found: true`, with no check that the concept exists and no implementations.
   - The hub already computes 49 cross-library concepts with their implementations (`getUnifiedComponentsHub().concepts`), but no tool returns them.
   - An agent cannot ask "which libraries have a Combobox, and which have live previews?"

## P2: search quality and library-type filtering

8. **No ranking.** Results come out in the order the hub was built (shadcn, then ReUI, HeroUI, Mantine, ...).
   - For `"button"` (56 matches) the first 20 come from 6 libraries.
   - Chakra, MUI, Ant Design, Base UI and GradientDeck never appear unless `limit` is raised.
   - Exact-name matches should rank first, then prefix matches, then one result per library before repeats.
9. **No synonyms or concept matching.**
   - `"modal"` finds 5 and `"dialog"` finds 18 for the same idea.
   - `"date picker"` finds 6 and `"datepicker"` finds 1.
   - `resolveConcept()` in `components-index.mjs` already maps these. Search should expand the query through it.
10. **No filter for library type.** Hub items carry `stack` (React, HTML + CSS), `styling` (Tailwind, CSS Modules, Headless, ...) and `previewable`, but no argument filters on them. "Show me headless React dialogs" or "Tailwind HTML cards with live previews" cannot be asked.
11. **No category browsing.**
    - There is no way to list a kit's categories or the counts in each.
    - Only `gradientdeck` returns `categories`. Mantine returns `groups`, Base UI `sections`, and the UI kits put a `group` on each row.
    - `section` filters by substring with no list of valid values.
12. **Each kit replies in a different shape.**
    - The list of rows is called `components`, `items` or `results`, depending on the kit.
    - The name field is `name` in some kits and `title` in others.
    - The count is `total`, `count` or `totals`.
    - An agent has to learn each kit's shape separately.
13. **Rows are bloated.** Unified rows carry gallery-only fields (`previewUrl`, `thumb`, `variantCount`), and daisyUI rows also carry all 35 theme names (696 bytes per row). A summary row needs id, ref, lib, name, category, stack, styling and previewable; the rest belongs behind `detail: "full"`.

## Suggested fix order

1. Fix the P0 field names (`lib`, the search text fields, `totals.items`) and accept both `uikit:chakra` and `chakra`. These are small and unblock ReUI, shadcn and HyperUI.
2. Honour `offset`/`limit` for every kit, and throw on filters a kit does not support.
3. Add `stack`, `styling` and `previewable` filters plus a `concept` lookup to `design_kit_search`. Make `designer:compare:<slug>` resolve against real concepts and return their implementations with refs.
4. Rank results, expand the query through `resolveConcept`, and return one shared summary row shape.
5. Add a `categories` view per kit (or a `design_facets`-style reply) so `section` has a list of valid values.

All new arguments must fit the `tools/list` byte budget (selftest section 6) and be named in `mcp-tools.md` (section 11).

## Not covered

- The legacy tools (`DESIGN_MCP_LEGACY_TOOLS`) were not probed.
- Remote mode (`DESIGN_REMOTE_URL`) was not probed. The hub is built from the same readers, so P0 items 1 to 4 likely apply there too, but that is not verified.
- The selftest has no checks for `design_kit_list` on reui, shadcn, hyperui or gradientdeck, which is why item 1 went unnoticed.

## Status (2026-11-30)

Fixed: all 13 items.

- `design_kit_list` builds every kit page from the hub, with one shape: paged `items`, `categories` with counts, refs, and concept per row. `kit: "concepts"` lists the 49 concepts, and `kit: "uikits"` lists the 16 UI kits. HeroUI and Base UI keep `guides`, daisyUI keeps `themes` (once per reply, not per row).
- `design_kit_search` uses a kit's own searcher only when it supports every argument given. Otherwise it uses the hub, which ranks results (exact, prefix, name, concept), interleaves libraries, expands concept synonyms, and filters on `section`, `kind`, `stack`, `styling`, `previewable` and `concept`, with `offset` paging. An unknown kit or concept is an error.
- `design_resolve designer:compare:<x>` checks the concept exists and returns its implementations with refs.
- Builder fix found on the way: UI-kit hub items read `name` and `description`, but the catalogs carry `title` and `summary`, so about 1,500 gallery cards showed slugs and no description.
- Selftest section 6 sweeps every kit and every concept. Breaking the `lib` filter fails 4 checks.

Still open: per-kit native search replies (HeroUI, Base UI, Mantine, daisyUI, GradientDeck, UI kits) keep their own row shapes, because they also return guides and docs the hub does not index.
