# Frontend audit: navigation, duplicates, previews, dead links

Method: ran `scripts/preview.mjs` on `bake/` (port 8799) and crawled every internal link from every index page. 8,917 pages returned 200 and 98 returned 404. The crawler read links from markup outside `<script>` and previews from raw HTML, because client-rendered cards live in script templates. Scripts are in the scratchpad (`crawl.mjs`, `report.json`), not in the repo.

## 1. `/assets` sends you to other pillars (highest priority)

Reported by you as the biggest problem. Confirmed:

- The `/assets` subnav and tiles link to four pages: `/components/icons`, `/components/charts`, `/components/fonts`, and `/docs`.
- Clicking Icons, Charts, or Fonts from `/assets` lands on a page whose top bar highlights **Components**. You were on "Assets & Docs" and the highlight jumps to a different pillar, with a different subnav.
- `/docs` stays under Assets & Docs, but it shows the same five-item strip as `/assets`, so the strip itself is repeated.

Fix: make Assets a page of CDN files and downloads only (manifest, importmap, starter ZIP, marketplace ZIP). Move Icons, Charts, and Fonts out of it, and let them live only under Components. Then the strip and tiles on `/assets` no longer change pillar.

## 2. Duplicate entry points (same destination, different labels)

| Destination | Entry points |
|---|---|
| `/components/icons`, `/charts`, `/fonts` | Components subnav, Assets subnav, Assets tiles (3 places) |
| `/docs` | Assets subnav, Assets tiles (2) |
| `/templates` | Starters subnav ("System Templates"), Starters hub card ("Open system templates") (2), top bar highlights Design Systems, not Starters |
| Skill ZIP | top-bar "Skill" button, mobile "Download Skill ZIP" tab (swapped by viewport), `/assets` "Marketplace ZIP" |

The mobile Skill tab is a deliberate responsive swap and is not a bug.

## 3. Missing previews (verified in static HTML)

| Section | Pages | With a preview | Notes |
|---|---|---|---|
| HeroUI components (`/heroui/component/*`) | 73 | **23** | 50 components have docs only. Only 24 have a live CSS preview (AGENTS.md). |
| HeroUI guides | 16 | 0 | Guides are docs, so this is expected. |
| UI kits: Panda, Ark, UnoCSS, StyleX, Vanilla Extract (`/uikits/*/item/*`) | ~380 items | **0** | Docs only: Ark is headless and the rest are styling engines. Ant Design, MUI, PrimeReact, Chakra, Magic UI, coss and Motion Primitives now render their upstream demos live; Open Props has token previews (see AGENTS.md). |
| Components compare (`/components/compare/:slug`) | 49 | 0 static | Previews are created by client scripts. Needs a browser run to confirm they render. |
| Base UI docs (`/baseui/doc/*`) | ~79 | 0 | Docs-only by design (AGENTS.md). |
| Mantine, daisyUI, ReUI, component detail, Tailwind, templates, dashboards, Refero Styles, designs | — | all or nearly all | No gap found. daisyUI: 1 of 68 components has no preview. |

The largest real gap is the UI kits: about 1,700 items with no preview. Whether that is wanted depends on the AGENTS.md intent (demo source only). That needs your call.

## 4. Broken links (98 × 404)

- **UI kit docs with upstream paths:** links such as `/material-ui/react-badge`, `/system/getting-started/the-sx-prop`, `/x/react-data-grid`, `/store/items/figma-react`, `/blog`, `/llms.txt`, and `/guides/...`. These are upstream site paths that were not rewritten, so they resolve to the gallery root and 404. Largest sources: `uikits/coss` (29), `uikits/antd` (19).
- **Base UI docs:** `/baseui/doc/overview/releases/v1-9-0` and similar (28 from `baseui/doc`).
- **HeroUI cross-links ending in `.md`:** `/heroui/component/surface.md`, `/heroui/guide/theming.md`, and similar (22, from `heroui/component` and `heroui/guide`). The `.md` suffix is not stripped on these links, so they miss the route.

Images and iframes: all sources returned 200 on GET. The crawler's first run flagged 94 as broken, but those were HEAD-request artifacts.

## 5. Not verified

- Compare-page and JS-rendered previews need a browser run (Playwright) to confirm they display.
- Clicking behavior: I checked link targets and highlighted tabs, not what each click does in the browser.
- The Mermaid map in [frontend-navigation-map.md](frontend-navigation-map.md) is still unrendered.

## Suggested order

1. Remove Icons, Charts, and Fonts from `/assets` and its strip (fixes the jump you reported).
2. Strip `.md` from HeroUI cross-links, and rewrite or drop upstream paths in UI kit docs (98 broken links).
3. Decide whether UI kit items should get previews, then add them or document the gap.
4. Remove the duplicate `/templates` entry, or make one of the two Starters entries the only one.
