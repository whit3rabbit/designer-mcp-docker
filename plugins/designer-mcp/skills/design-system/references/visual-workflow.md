# Visual Workflow

Use this reference only when the task needs visual exploration, generated mockups,
bitmap assets, or post-build visual QA. Keep the main workflow research-first:
styles for taste, the craft references and user material for product patterns,
interaction reasoning for journeys.

## Contents

- [Image Generation Capability](#image-generation-capability)
- [Three Visual Directions](#three-visual-directions)
- [Visual Target Gate](#visual-target-gate)
- [Generated Assets](#generated-assets)
- [Visual QA](#visual-qa)


## Image Generation Capability

Image generation is optional. Use it only when the current environment exposes an image
tool, or when the user has approved a CLI/API image workflow. The workflow must still
complete in any MCP-compatible agent when no image tool exists.

If your runtime provides a native image-generation tool, use it when it is available.
Generate each visual direction or bitmap asset as its own image result. Do not use
browser screenshots, CSS drawings, inline SVG, or placeholder shapes as a substitute for
generated bitmap assets when the reference lock calls for real imagery.

If image generation is unavailable, present written reference-locked directions and
implementation-ready prompts instead. Do not assume an image tool exists just because
an agent is installed locally; verify the tool is exposed and user-approved first.

## Three Visual Directions

Use this only when exploration is useful: variants, a new visual language, major
redesigns, landing pages, or other high-visibility surfaces with several plausible
directions. Do not run it for small edits, obvious component work, or production fixes
with a clear source.

1. Research styles first; add craft references and user material when structure or journey matters.
2. Create three distinct reference-locked directions with a primary source, traits to
   preserve, borrowed details, media strategy, and rejects, unless the user asks for a
   different count.
3. If image generation is available and worth the latency, generate one independent
   image per direction. Otherwise provide written directions with implementation-ready
   prompts.
4. Stop and ask the user to choose. The selected option becomes the visual target for
   build and QA.

Example format only. Replace these names and directions for every task based on the
current brief and Refero research:

```text
1. [Direction name] - [specific layout, style, product framing, and primary reference].
2. [Direction name] - [specific layout, style, product framing, and primary reference].
3. [Direction name] - [specific layout, style, product framing, and primary reference].
```

## Visual Target Gate

Before coding substantial visual work, identify the build target and what must not drift:

```text
Build target: [existing UI / user screenshot / Figma frame / URL capture / selected generated mockup / approved reference lock]
What must not drift: [canvas, typography, accent roles, layout, media, density]
```

If no target exists and the visual direction is material, explore options or ask the
user to approve one reference-locked direction first.

## Generated Assets

Generate assets only when the reference lock needs bitmap media: hero/product imagery,
illustrations, textures, thumbnails, cutouts, or required replacement assets. Do not use
image generation for standard icons, editable SVG systems, code-native UI, or fake
product evidence.

Before generating, write a short asset lock:

```text
Asset role: [hero image / texture / illustration / thumbnail / cutout]
Slot: [dimensions/aspect ratio/location]
Art direction: [source, palette, subject, rendering, crop, density]
Avoid: [wrong palette, extra text, brand drift, generic placeholders]
```

Generated assets must be placed into the implementation before handoff or documented as
blocked.

## Visual QA

After implementation, run a visual QA pass for substantial UI/design work:

```text
Source truth: [reference lock / selected mockup / screenshot / Figma / URL capture]
Implementation evidence: [local screenshot, deployed URL screenshot, or captured app state]
Viewport/state: [desktop/mobile, route, theme, interaction state]
Slop gate: [anti-ai-slop.md detector checklist + decorative-clutter.md pre-ship checklist: misses found, fixed, or kept with a reason]
Final result: [passed / blocked]
```

Check typography, spacing/layout, colors/tokens, imagery/assets, relevant component
states, and product copy. Use the relevant craft references during QA when judging
typography, color, motion, icons, accessibility, images, copy, and generic-design drift.

Then run the detector checklist in [anti-ai-slop.md](anti-ai-slop.md) and the pre-ship checklist in [decorative-clutter.md](decorative-clutter.md), and record the misses under `Slop gate`. A check that conflicts with the reference lock or with accessibility is an exception. Keep the higher priority and note the tradeoff.

### What to Capture

When browser or screenshot tools are available, run the local dev or HTTP server so
web fonts and project assets actually load, then capture and inspect the rendered
screenshots directly:

- **Desktop, opening viewport** — the first screen at true desktop viewport height.
- **Desktop, below the fold** — scroll down and capture at least one further section.
  A page that only looks right on screen one is not verified.
- **Mobile, `390x844`** — the standard iPhone viewport.
- **Empty, loading, and error states**: each working view with no data, while data loads, and after a failed request.
- **Real-length content**: a long name, a zero, a four-digit count, and a translated label in place of short placeholder strings.

Inspect for:

- Single-line desktop navigation, and clean separation once a fixed header is scrolled.
- No text or visual collisions.
- Stable box sizes across loading, empty, and error states. Nothing moves when data arrives.
- No invented filler. Every metric, chart, and badge answers a user question.
- The visual ambition and body-type hierarchy sustained all the way to the footer —
  not collapsing into generic three-column card rows on screen two.
- **Zero horizontal overflow** and no clipped display words, on desktop and mobile.
- Motion that renders visibly at rest (never stuck at `opacity: 0`) and honors
  `prefers-reduced-motion`.

Apply the fixes in a single focused pass rather than one edit per screenshot.

### Classify Findings

Classify issues by severity:

- `P0`: broken task, unreadable/overlapping UI, or severe accessibility issue
- `P1`: major design drift or likely user-facing usability regression
- `P2`: moderate visual mismatch, missing state, responsive issue, or asset drift
- `P3`: polish that can follow after handoff

Do not hand off visual work with unresolved P0/P1/P2 findings unless clearly blocked by
missing source access, missing assets, or an unavailable tool. If blocked, say what
evidence is missing and what should be checked next.
