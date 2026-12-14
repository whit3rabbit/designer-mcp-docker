# SVG Diagrams layer

1,073 offline vector diagrams in 27 categories, authored and maintained in
this repository with a searchable index. The gallery serves them at
`/svg-diagrams`, `design_diagram` finds them for agents, and the document
skills place them in slides and pages.

## Layout

| Path | What it is |
|---|---|
| `catalog.json` | The index of every diagram with its categories and dimensions |
| `svg/<id>.svg` | The vector diagram with embedded Inter 4.0 fonts |
| `thumbs/<id>.webp` | Its gallery thumbnail, regenerated from the SVG on publish |
| `designs/<id>.json` | Its record: size, hash, import proof, and review summary |
| `fonts/` | Inter 4.0 Regular and Bold (SIL OFL 1.1, see `fonts/LICENSE-Inter.txt`) |

## Where edits happen

This directory is the source of truth. `npm run bake` copies it into
`bake/svg-diagrams/`, and that is what the image and the gallery read.
`fonts/` stays out of the bake because each SVG already embeds its own
subset.

Work on one diagram through `scripts/edit-svg-diagrams.mjs`:

```bash
node scripts/edit-svg-diagrams.mjs inventory <id>        # what it says, and how it measures
node scripts/edit-svg-diagrams.mjs apply <id> plan.json  # change it, measured, and place it in a slide and a page
node scripts/edit-svg-diagrams.mjs publish <id> --summary "what changed"
node scripts/edit-svg-diagrams.mjs status                # how many are published
```

A diagram is copied into a staging directory (the skills' ignored
`tmp/svg-diagrams-stage`, override with `SVG_DIAGRAM_STAGE`) while editing.
It reaches this directory only through `publish`.

## What a plan looks like

```json
{
  "text": { "T1": "A new heading", "T4": ["first line", "second line"] },
  "colors": { "#184099": "#1e40af", "#e2e8f0@fill": "#f4f4f5" },
  "set": { "T7": { "fill": "#52525b", "font-size": "11" } }
}
```

`T1`, `T4`, and `T7` are the text blocks the inventory lists. A string is
wrapped to the block's line count and an array gives the lines exactly. A
colour key with `@fill` or `@stroke` applies only in that role.

## What the tool holds you to

- **Greys.** Unless the plan says `"zinc": false`, every grey moves onto the
  zinc ramp the gallery uses. A light slate used as a panel goes one step
  lighter, so a panel does not become a slab. Black and white never move,
  because both do work in masks and shadow gradients.
- **Width.** Every new line is measured with the embedded font. A line wider
  than the block it replaces is refused and nothing is written.
- **Numbers.** A rewording that drops or adds a number is refused, unless
  `notes.numbers` says why.
- **Contrast.** `publish` refuses a diagram that measures worse than before
  the edit.
- **Import.** `apply` places the result in a real slide (pptxgenjs) and a real
  page (docx) and checks both files. `publish` refuses without a passing
  proof for the exact content it is given, and records it.
- **Markup.** Nothing remote, no scripts, and both font faces embedded.
- **The font.** Every published diagram carries a common Latin repertoire
  (`COMMON_TEXT` in `scripts/lib/svg-diagrams-edit.mjs`), so a label can be
  reworded later in any document tool. `apply` rebuilds both faces from
  `fonts/` using fontTools and brotli in a staging virtualenv.
