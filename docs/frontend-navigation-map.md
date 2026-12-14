# Frontend navigation map

Source of truth: `scripts/lib/ui.mjs` (`nav()`, `subnav()`, `PILLAR_FOR`), `scripts/lib/components-ui.mjs` (`componentsSubnav()`), route table in `scripts/preview.mjs`. The static build (`scripts/build-static.mjs`) reuses the same HTML, so the map applies to Pages too.

Update (2026-12-14): the diagram below is an audit snapshot and predates two pillars. `Inspiration` (`/catalogue`, `/catalogue/mobile`, `/catalogue/web`, `/catalogue/app/:slug`) and `SVG Diagrams` (`/svg-diagrams`, `/svg-diagrams/:id`) are both top-bar tabs now, so the bar has seven. The palette indexes the diagrams and carries a `Diagrams` scope.

Legend: solid arrow = top-bar tab or in-page link, dashed arrow = subnav strip or cross-link, red = orphan or no visible path, amber = duplicated entry point, blue = page with no sibling strip (dead end except via the top bar).

```mermaid
flowchart LR
  %% ---------- global chrome (every page) ----------
  subgraph TOPBAR["Top bar: nav() in ui.mjs, on every page"]
    T1["Tab: Design Systems"]
    T2["Tab: Components"]
    T3["Tab: Starters"]
    T4["Tab: Effects and Presets"]
    T5["Tab: Assets and Docs"]
    CMD["Cmd-K palette (lists every route, including /refero-styles)"]
    SKILL["Skill button /skill"]
  end

  %% ---------- Design Systems pillar ----------
  subgraph DS["Design Systems pillar"]
    GAL["/ gallery (no subnav)"]
    DET["/design/:id"]
    RSI["/refero-styles index"]
    RSD["/refero-styles/style/:uuid"]
    TPL["/templates"]
    TPLD["/template/:slug"]
  end

  %% ---------- Components pillar ----------
  subgraph CP["Components pillar"]
    HUB["/components hub (subnav)"]
    CMPR["/components/compare (subnav)"]
    CMPRS["/components/compare/:slug (subnav)"]
    CMPD["/component/:slug (no subnav)"]
    LIBS["Library indexes: /reui, /heroui, /mantine, /daisyui, /baseui, /uikits, /tailwind (no subnav)"]
    ICO["/components/icons"]
    CHA["/components/charts"]
    FON["/components/fonts"]
  end

  %% ---------- Starters pillar ----------
  subgraph SP["Starters pillar"]
    STA["/starters hub (subnav)"]
    DASH["/dashboards (no subnav)"]
    DASHD["/dashboard/:slug"]
    SLOP["/slopstrap (no subnav)"]
  end

  %% ---------- Effects and Presets ----------
  subgraph PP["Effects and Presets pillar"]
    PRE["/presets (no subnav)"]
    PREK["/presets/:kind"]
  end

  %% ---------- Assets and Docs ----------
  subgraph AP["Assets and Docs pillar"]
    AST["/assets (subnav + tiles)"]
    DOCS["/docs (subnav)"]
    ZIP["/skill/marketplace.zip"]
  end

  %% top bar entry points
  T1 --> GAL
  T2 --> HUB
  T3 --> STA
  T4 --> PRE
  T5 --> AST
  CMD -.-> RSI
  SKILL --> ZIP

  %% Design Systems edges
  GAL --> DET
  DET -. "Deep Style banner" .-> RSD
  RSD -. "back to design" .-> DET
  RSI --> RSD
  TPL --> TPLD
  STA -. "subnav: System Templates" .-> TPL

  %% Components edges
  HUB -. "subnav" .-> CMPR
  CMPR --> CMPRS
  HUB -. "subnav" .-> LIBS
  HUB -. "subnav" .-> ICO
  HUB -. "subnav" .-> CHA
  HUB -. "subnav" .-> FON
  HUB --> CMPD

  %% Starters edges
  STA -. "subnav" .-> DASH
  DASH --> DASHD
  STA -. "subnav" .-> SLOP
  STA -. "card link" .-> TPL

  %% Presets
  PRE --> PREK

  %% Assets edges
  AST -. "subnav" .-> DOCS
  AST -. "subnav" .-> ICO
  AST -. "subnav" .-> CHA
  AST -. "subnav" .-> FON
  AST -. "tile" .-> ICO
  AST -. "tile" .-> CHA
  AST -. "tile" .-> FON
  AST -. "tile" .-> DOCS
  AST --> ZIP
  DOCS -. "subnav" .-> AST

  %% ---------- issue highlighting ----------
  classDef orphan fill:#fde2e2,stroke:#b42318,color:#7a1212
  classDef dup fill:#fef0c7,stroke:#b54708,color:#5c3a05
  classDef deadend fill:#e0eaff,stroke:#2b5fd9,color:#14306e

  class RSI orphan
  class TPL,STA dup
  class ICO,CHA,FON dup
  class DOCS,AST dup
  class LIBS,CMPD,DASH,SLOP,PRE,TPLD,DASHD,PREK,DET deadend
```

## Issues found

Ranked by how much they confuse someone trying to find things.

1. **`/refero-styles` has no visible path in.** The Design Systems gallery (`/`) offers "Refero Deep Styles" only as a source filter, not a link to the index. The index is reachable from the Cmd-K palette (`ui.mjs:654`) and by typing the URL. Deep Style pages link back to `/design/:id`, not to the index. Fix: add a subnav strip to `/` (All Systems | Deep Styles | Templates) or a link on the gallery header.

2. **System Templates lives in two pillars with different highlights.** On `/templates` the top bar highlights Design Systems (`PILLAR_FOR.templates = "designs"`). On `/starters` it highlights Starters and the subnav says "System Templates". The Starters hub calls the same records "Design System Starter Kits". Three labels, two homes. Fix: pick one home (the Starters pillar fits "starter kits") and make the other entry a link, not a second destination.

3. **Icons, Charts and Fonts are listed in three places.** They appear in the Components subnav, the Assets subnav, and as tiles on `/assets`. Their pillar is Components, yet `/assets` lists them as if they were CDN assets. Fix: keep them in one place. The `/assets` tiles can stay as a pointer if the subnav goes.

4. **`/docs` and `/assets` share the same subnav.** The two pages render an identical strip, and `/docs` sits under "Assets and Docs" next to CDN tooling. The pillar label mixes two unrelated jobs (CDN delivery and reference docs). Fix: rename the pillar, or move UI SDK docs under Components.

5. **Subnav coverage is inconsistent, so deep pages strand the user.** Only the Components hub family and the Starters/Assets hubs render a strip. Library indexes (`/reui`, `/heroui`, `/mantine`, `/daisyui`, `/baseui`, `/uikits`, `/tailwind`), `/component/:slug`, `/dashboards`, `/templates`, `/slopstrap`, `/presets` and `/design/:id` have none. A user on `/heroui` cannot see or reach Mantine without going to `/components` first. Fix: render one strip (the same Components list) on every page of the pillar, or a consistent breadcrumb.

6. **The Components subnav mixes two taxonomies.** It holds task views ("All Components", "Compare Across Libraries"), a tool group (Icons, Charts, Fonts), and 7 vendor libraries in one row of 12 items. Fix: split into two rows, one for tasks and one for libraries, or move the tool group out.

7. **Starters subnav is missing on its own children.** `/dashboards`, `/templates`, `/slopstrap` and `/dashboard/:slug` do not show the Starters strip, so moving between them means going back to `/starters`. Same root cause as item 5.

8. **Skill download has three entry points.** The top-bar "Skill" button (`ui.mjs:183`), the mobile-only "Download Skill ZIP" tab (`ui.mjs:168`), and the "Marketplace ZIP" tile on `/assets`. The mobile tab is a deliberate swap (the Skill button is hidden under 860px), so it is not a bug. The `/assets` tile and the `/skill` vs `/skill/marketplace.zip` split are worth a single clear label.

9. **Effects and Presets is a one-family pillar.** `/presets` and `/presets/:kind` are the only pages, with no subnav and only a "back" link. It works, but it earns a top-bar slot on thin content. Option: fold it into Components or Starters, or keep it and say so in the pillar's own page.

10. **Palette and top bar disagree.** The Cmd-K palette (`ui.mjs:645-660`) lists 18 routes, including `/refero-styles` (the only in-app path to it). It omits `/templates`, `/dashboards`, `/slopstrap`, and `/design/:id`, so those pages have no palette entry either. The palette is not a complete map of the site, and keeping it in sync with the nav is a fix in itself.

## Status (2026-11-30)

Fixed: 1 (Design Systems strip `designsSubnav()` on `/`, `/design/:id`, `/refero-styles`, `/templates`), 3 and 4 (Assets strip and tiles hold only Assets and Docs), 5 and 7 for the Components pillar (`componentsSubnav()` now lives in `ui.mjs` and renders on every library, detail, and Tailwind page), 10 (palette gains Templates, Dashboards, Slopstrap).

Also fixed, not in the list above: Components hub cards carry `+ MCP` (refs come from `hubItemRef()` in `components-index.mjs`, shared with the comparator). Tailwind groups (shadcn, HyperUI) use the new `designer:tailwind:<source>:<group>` kind, which `design_resolve` resolves and `design_kit_code` serves.

Open: 2 (Templates still linked from Starters), 6 (subnav is still one row), 7 for the Starters pillar, 8, 9.

## Suggested minimum fix set

- Add a Design Systems subnav (fixes 1, and gives templates a clear home in item 2).
- Make `nav()` and `subnav()` the single source of each pillar's list, and render that list on every page of the pillar (fixes 5 and 7).
- Remove Icons, Charts and Fonts from the Assets subnav and tiles, keep them in Components (fixes 3).
- Rename or split "Assets and Docs" (fixes 4).

## Verified against a running gallery

Ran `scripts/preview.mjs` on `bake/` (port 8799, because 8787 was already in use) and fetched the pages with curl. Results:

- **Confirmed:** `/`, `/reui`, `/heroui`, `/mantine`, `/daisyui`, `/baseui`, `/uikits`, `/tailwind`, `/dashboards`, `/templates`, `/slopstrap`, `/presets`, `/refero-styles` have no subnav strip. `/components`, `/components/compare`, `/components/icons`, `/starters`, `/assets`, `/docs` do.
- **Confirmed (issue 1):** no page links to `/refero-styles` with an exact `href`. The only in-app route is the palette entry.
- **Confirmed (issue 2):** `/templates` highlights Design Systems. `/starters` highlights Starters. `/dashboards` and `/slopstrap` highlight Starters.
- **Confirmed (issue 3):** `/assets` links Icons, Charts, and Fonts from both its subnav and its tiles. `/components` links them from its subnav.
- **Confirmed (issue 4):** `/docs` and `/assets` show the same five-item subnav.
- **Confirmed (issue 7):** `/dashboards`, `/templates`, `/slopstrap` have no Starters strip.
- **Corrected (issue 10):** the palette lists 18 routes, not every route. It omits `/templates`, `/dashboards`, `/slopstrap`, and `/design/:id`.
- **Not verified:** the Mermaid block itself (I did not render it), and the Playwright click-through. The map's edges come from the source and the HTML served by the running gallery.

**Still running:** the preview server on port 8799. I tried to stop it with `pkill` and the permission was denied, so it is still up. Stop it with `kill` on its PID, or Ctrl-C if you started it in a terminal.
