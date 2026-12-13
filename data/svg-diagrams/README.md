# SVG Diagrams layer

1,073 vector diagrams from the svgdiagram.ai template library, reviewed and
edited in this repository, plus the index of every published design. The
gallery serves them at `/svg-diagrams`, `design_diagram` finds them for agents,
and the document skills place them in slides and pages.

## Layout

| Path | What it is |
|---|---|
| `catalog.json` | The index: every published design, with the reviewed subset carrying its render |
| `svg/<id>.svg` | A reviewed diagram |
| `thumbs/<id>.webp` | Its gallery thumbnail, regenerated from the SVG on publish |
| `designs/<id>.json` | Its record: size, hashes, the import proof, and what the review changed |
| `provenance.json`, `NOTICE.md` | What was read from where, and the licence position |
| `fonts/` | Inter 4.0 Regular and Bold (SIL OFL 1.1), which the embedded subsets are rebuilt from |

## Where edits happen

This directory is the source of truth. `npm run bake` copies it into
`bake/svg-diagrams/`, and that is what the image and the gallery read.

The fetch cache (`~/.design-cache/svg-diagrams`) is only a download target.
`scripts/fetch-svg-diagrams.mjs` writes new renders there and nothing else
reads them for serving. Do not edit anything in it.

Work on one diagram through `scripts/edit-svg-diagrams.mjs`:

```bash
node scripts/edit-svg-diagrams.mjs inventory <id>        # what it says, and how it measures
node scripts/edit-svg-diagrams.mjs apply <id> plan.json  # change it, measured, and place it in a slide and a page
node scripts/edit-svg-diagrams.mjs publish <id> --summary "what changed"
node scripts/edit-svg-diagrams.mjs revert <id>           # back to upstream: staged and published copies gone
```

A diagram is first copied into a staging directory (the skills' ignored
`tmp/svg-diagrams-stage`, override with `SVG_DIAGRAM_STAGE`). It reaches this
directory only through `publish`.

## What a plan looks like

```json
{
  "text": { "T1": "A new heading", "T4": ["first line", "second line"] },
  "colors": { "#184099": "#1e40af", "#e2e8f0@fill": "#f4f4f5" },
  "set": { "T7": { "fill": "#52525b", "font-size": "11" } }
}
```

`T1`, `T4` and `T7` are the text blocks the inventory lists. A string is
wrapped to the block's line count and an array gives the lines exactly. A
colour key with `@fill` or `@stroke` applies only in that role.

## What the tool holds you to

- **Greys.** Unless the plan says `"zinc": false`, every grey moves onto the
  zinc ramp the gallery uses. A light slate used as a panel goes one step
  lighter, so a panel does not become a slab. Black and white never move:
  both do work in masks and shadow gradients.
- **Width.** Every new line is measured with the embedded font. A line wider
  than the block it replaces is refused and nothing is written.
- **Numbers.** A rewording that drops or adds a number is refused, unless
  `notes.numbers` says why.
- **Contrast.** `publish` refuses a diagram that measures worse than it did
  before the edit.
- **Import.** `apply` places the result in a real slide (pptxgenjs) and a real
  page (docx) and checks both files. `publish` refuses without a passing
  proof for the exact content it is given, and records it.
- **Markup.** Nothing remote, no scripts, and both font faces embedded.
- **The font.** Upstream embeds only the glyphs a diagram's own text uses. A
  reviewed diagram also carries a common repertoire (see `COMMON_TEXT` in
  `scripts/lib/svg-diagrams-edit.mjs`), so a label can be reworded later in
  any document tool. `apply` rebuilds both faces from `fonts/`. That needs
  fontTools and brotli, which the tool installs into a virtualenv in the
  staging directory the first time.

## After a fetch

```bash
npm run svg-diagrams                         # new designs land in the fetch cache
node scripts/edit-svg-diagrams.mjs import    # and here, marked unreviewed
node scripts/edit-svg-diagrams.mjs status    # how many are reviewed
npm run bake
```

`index` rebuilds `catalog.json` from the records. Designs that are only in
the cache index stay searchable as index entries until they are reviewed.
