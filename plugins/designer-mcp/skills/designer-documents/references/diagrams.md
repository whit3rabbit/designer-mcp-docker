# Diagrams in a document

The Designer catalog carries an **SVG Diagrams** layer: 1,073 reviewed
diagrams in 27 categories (timelines, flowcharts, architecture, org charts,
SWOT, funnels, cycles, roadmaps, charts). Each one was reviewed before it was
published. The wording is tightened, the colours are the gallery's (zinc
neutrals and a `#2563eb` accent), every label meets text contrast, and the
diagram was placed in a real slide and a real page.

Use it when a document needs a diagram rather than a list.

## 1. Pick

Call the `design_diagram` MCP tool. Search by the shape of the content, not
its topic: `"customer journey"`, `"pros and cons"`, `"team structure"`. Narrow
by category when that is faster (`timeline`, `flowchart`, `architecture`,
`swot`, `funnel`, `cycle`, `chart`, `roadmap`, `org-chart`). Read each
result's `usageNote`. It says what the layout is for, and what it is not for.

Without MCP, browse `/svg-diagrams` in the Designer gallery, press
**+ Send to MCP**, and download the SVG from the diagram's page.

## 2. Get the file

`design_diagram` with `mode: "get"` and the design id says where the reviewed
SVG is:

| Field | When it is there |
|---|---|
| `localSvgPath` | The file is on the disk the server reads |
| `remoteSvgUrl` | The server reads a hosted static site (`DESIGN_REMOTE_URL`) |

- **The path exists on your disk** (a server in a local checkout). Use it.
- **The server runs in Docker.** The path is inside the image. Stream the file
  out with the image your MCP config names. This needs no network:

  ```bash
  docker run --rm --network none --entrypoint cat <image> <localSvgPath> > diagram.svg
  ```

## 3. The labels are an example

A render carries the template's example content: a made-up company, invented
figures, and a subtitle that begins with "Example". Never present it as the
reader's own facts. Two uses are honest:

- **As a shape.** Reword the labels with the reader's content.
- **As an illustration of the layout itself**, in a deck about diagrams.

To draw new content into a layout instead of rewording a render, the
svgdiagram.ai render API does it over the network
(https://docs.svgdiagram.ai/templates).

### Rewording the labels

The labels are plain `<text>` elements, one per visual line. The embedded font
covers Latin script: ASCII, Latin-1, typographic quotes and dashes, currency,
and arrows. Other scripts fall back to the reader's system font.

- Replace the text inside a `<text>` element. Keep each new line no wider than
  the line it replaces. A chart's geometry encodes its numbers, so leave those
  numbers alone.
- Keep the block's line count. Split a long label across the lines the block
  already has.
- Escape `&` as `&amp;`, `<` as `&lt;`, and `>` as `&gt;`.
- Set a label's colour with `fill`, on the element or on its group.
- Update `<title>`, `<desc>`, and the root `aria-label` to match the new
  heading. They sit at the top of the file.
- Stay on the palette. Greys are the zinc ramp (`#18181b`, `#52525b`,
  `#71717a`, `#a1a1aa`, `#d4d4d8`, `#e4e4e7`, `#f4f4f5`). The accent is
  `#2563eb`.

Then render the edited SVG to PNG and look at it before it goes in.

## 4. Rasterise

The SVG embeds its font as base64 `woff2`, so the rasteriser must honour
`@font-face` or the text disappears. `sharp` does, `rsvg-convert` does, and
Quick Look on macOS does.

```js
// node render-diagram.cjs diagram.svg diagram.png 2400
const sharp = require("sharp");
const [src, out, width] = process.argv.slice(2);
// density is DPI, and 72 is the file's own size. 216 draws at three times.
sharp(src, { density: 216 })
  .resize({ width: Number(width), withoutEnlargement: true })
  // An opaque white canvas, which older Office expects.
  .flatten({ background: "#ffffff" })
  .png()
  .toFile(out)
  .then((info) => console.log(`${info.width}x${info.height}`));
```

If `require("sharp")` fails, run `npm install sharp`. Or use the librsvg CLI:
`rsvg-convert -w 2400 diagram.svg -o diagram.png`. On macOS with neither,
`qlmanage -t -s 2400 -o . diagram.svg` writes `diagram.svg.png` on a square
transparent canvas, so trim it.

**Width.** A 16:9 slide is 13.333 inches wide. For a diagram that fills the
content area, render at about 2400 pixels wide (180 DPI). Never upscale a PNG
beyond its rendered size.

## 5. Place

Keep the aspect ratio the render reports. The examples assume a PNG of
2400×1641. Put in your own numbers.

### PowerPoint (pptxgenjs)

pptxgenjs cannot place an SVG from a file path, so give it the PNG.

```js
const pptxgen = require("pptxgenjs");
const pres = new pptxgen();
// 13.333 by 7.5 inches. LAYOUT_16x9 is only 10 inches wide.
pres.layout = "LAYOUT_WIDE";

const slide = pres.addSlide();
// Fit a picture inside a box without stretching it.
const fit = (w, h, box) => {
  const s = Math.min(box.w / w, box.h / h);
  return { x: box.x + (box.w - w * s) / 2, y: box.y + (box.h - h * s) / 2, w: w * s, h: h * s };
};
slide.addImage({
  path: "diagram.png",
  ...fit(2400, 1641, { x: 0.6, y: 1.5, w: 12.13, h: 5.23 }),
  altText: "Claim, reasons, and support for one offer",
});

await pres.writeFile({ fileName: "deck.pptx" });
```

### Word (docx)

docx-js places the SVG itself and keeps a PNG beside it for older readers.
It stays sharp at any zoom.

```js
const { Document, Packer, Paragraph, ImageRun } = require("docx");
const fs = require("fs");

// Sizes are pixels at 96 DPI. 6.5 inches of text width is 624.
const size = { width: 624, height: 427 };
const doc = new Document({
  sections: [
    {
      children: [
        new Paragraph({
          children: [
            new ImageRun({
              type: "svg",
              data: fs.readFileSync("diagram.svg"),
              transformation: size,
              fallback: { type: "png", data: fs.readFileSync("diagram.png") },
              altText: { name: "diagram", title: "Offer story", description: "Claim, reasons, and support for one offer" },
            }),
          ],
        }),
      ],
    },
  ],
});

fs.writeFileSync("page.docx", await Packer.toBuffer(doc));
```

### PDF

From HTML, inline the `<svg>` and print the page to PDF. From Python
(reportlab), place the PNG.

### Excel (openpyxl)

Place the PNG. `openpyxl.drawing.image.Image` accepts no other picture type.

## Craft

- **A diagram carries its own heading.** Give the slide a different title, or
  none.
- **One visual per slide.** Do not stack a bullet list beside it.
- **It sits on white.** On a dark slide it reads as a white card. Keep the
  slide light around it.
- **Look before delivery.** Render the page or slide and check the diagram, as
  the sub-skill's QA step asks.

## Licence

Diagrams drawn from the templates are free for personal and commercial use,
with no attribution. The default "Made with svgdiagram.ai" caption is not
drawn. Third-party logos inside a render are the user's responsibility.
