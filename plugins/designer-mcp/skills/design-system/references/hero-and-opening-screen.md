# Hero and Opening Screen

The first screen decides whether the rest of the page gets read. Its form must match the
page's job. Some formats must open straight into the work, and a marketing banner in
front of them destroys both hierarchy and trust.

## Contents

- [Match the Format First](#match-the-format-first)
- [When a Hero Is Earned](#when-a-hero-is-earned)
- [Compose the Hero](#compose-the-hero)
- [Copy Budget](#copy-budget)
- [Navigation and the Masthead](#navigation-and-the-masthead)
- [Type on the Opening Screen](#type-on-the-opening-screen)
- [Below the Fold](#below-the-fold)
- [Pre-Ship Checklist](#pre-ship-checklist)


## Match the Format First

Not every website belongs behind a full-screen hero. When the page's job is to deliver
information or operate a tool, a hero banner pushes the actual content below the fold —
the thing the user came for.

**Open directly into the live content** — no marketing banner, no `100vh` spacer:

| Format | Open With |
|---|---|
| News front pages, blogs | Masthead + story grid |
| Dashboards, analytics consoles | The workspace itself |
| Documentation | The typographic document sheet |
| Search results, directory indexes | The result list |
| Utility tools | The tool surface |
| Minimalist resumes, CVs | The document itself |

Let bold masthead proportion, crisp grid tension, and lead imagery carry the opening
viewport instead. For operational surfaces, see the "Product UI Copy" and "Avoid on
Operational Surfaces" rules in [copywriting.md](copywriting.md) — a hero number or
executive-summary banner on a dashboard is the same mistake wearing a different shirt.

**Use a hero** for brands, products, storefronts, events, portfolios, and long-form
stories — surfaces where the page has to establish a voice before it shows its work.


## When a Hero Is Earned

A hero is not a default section. It is a claim that the page has something worth
looking at before the content starts.

Skip the hero when the content is the product: a tool, a feed, a table, a directory, a
document. Push real content below the fold and the user has to scroll to find what
they came for.

---

## Compose the Hero

**Abandon the two-column split.** The familiar `left-aligned H1 + long paragraph +
button + underlined link + horizontal rule + 3-4 stat columns` beside a right-hand
media box is the single most templated hero on the web. Trapping the `<h1>` in a
half-width column shrinks its presence and makes every site read like the same
template.

Let the headline and lead visual command the **full width, the center, or the depth**
of the viewport. Directions worth adapting — not a menu to assign mechanically by
business type:

- **Centered monumental headline over a wide stage.** A display `<h1>` spanning
  70–92% of the viewport, one or two centered lines and a single button, rising above
  a wide interactive workbench, live preview, or full-bleed lower stage that stays
  visible above the fold.
- **Full-bleed takeover.** Edge-to-edge photography, portrait, or a live
  canvas/shader stage running from `top: 0` behind a borderless header, with display
  type and the CTA placed in a high-contrast clearing — the lower third or dead center.
- **Layered depth.** Ultra-wide display lettering spanning edge-to-edge *behind* a
  central cutout subject or sculptural object, with the title and primary action
  anchored along the lower horizon.
- **Wall-to-wall poster.** Oversized, tightly stacked poster type over bold
  chromatic color-blocking, top-edge painterly gradients, graphic shapes bleeding off
  the viewport edges, or a diagonal headline across open space.

If the reference lock calls for real imagery, stage it with clean negative space or
crisp figure-ground separation so overlaid type hits WCAG AA contrast without a
muddy full-screen scrim.

---

## Copy Budget

Scale leads, copy supports. On hero-led pages:

- **At most 1–2 short lines of supporting copy** (≤25 words total).
- **One clear primary action** — or an immediate interactive canvas. Do not pair every
  primary button with a second underlined link or ghost button unless the workflow
  genuinely needs two distinct actions.
- **No KPI/spec strip at the bottom of the hero.** No 3-4 column stat or metadata bar,
  no horizontal divider row. A stat strip under the hero reads as a template because
  it is one. If numbers carry the argument, give them a section of their own, tied to
  a real claim. (An evidence strip placed mid-page to support a specific decision is
  different from a decorative one bolted to the hero — see
  [example-workflow.md](example-workflow.md).)
- **Headlines stay whole.** No `<br><em>` italic splits.
- **Lead with the benefit, not the spec.** "Lightweight shell," not "2.6 kg Cabin Mass."

---

## Navigation and the Masthead

- **Keep desktop navigation on a single compact line.** The brand title, masthead, or
  wordmark must read as clearly stronger than the menu links — larger, or bolder, or
  both. Menu links that compete with the wordmark flatten the hierarchy.
- **Let the hero bleed to the top edge** (`y = 0`) behind a borderless header bar on
  hero-led pages.
- **Separate cleanly once scrolled.** A fixed header needs clear surface separation
  after the scroll, so content never collides awkwardly behind the nav links.

---

## Type on the Opening Screen

- **The hero `<h1>` and the navbar wordmark are exempt from body size limits.** Give
  them bold, architectural scale — that is what the oversized treatment is for.
- **Never place text below 13px (`0.8125rem`) above the fold.** Fine print that
  requires a pinch-zoom is a defect, not a density choice.
- **Differentiate sub-headings, buttons, and labels with weight, family, and color**
  rather than inventing intermediate `20px–24px` steps.
- **Keep body prose and lists at one consistent scale.** Do not split consecutive
  paragraphs into an oversized `.lead` above smaller paragraphs, and do not shrink
  body bullet lists to caption size.
- **Sentence case** for UI labels and table headers. Avoid tracked-out `ALL CAPS`
  micro-labels.

See [typography.md](typography.md) for the scale, pairing, and tracking rules.

---

## Below the Fold

Sustain the opening screen's ambition all the way to the footer. Vary the pacing
across full-bleed stages, interactive tools, asymmetric editorial splits, and focused
reading moments.

**The tell that the hero was rented:** a bold, specific first screen that gives way to
generic three-column card rows on screen two. If the page cannot sustain its own
visual language, the hero was decoration and the page should have opened on content.

---

## Pre-Ship Checklist

- [ ] **Format fit:** Content and workspace formats open directly into live content
      with no marketing banner; hero-led pages use a bold non-split composition.
- [ ] **Composition:** The `<h1>` spans the full width, the center, or the depth of
      the viewport — not a half-width column.
- [ ] **Copy:** ≤25 words of supporting copy, one primary action, no bottom KPI or
      spec strip.
- [ ] **Headline:** Whole, no `<br><em>` split; leads with the benefit, not the spec.
- [ ] **Navigation:** Single compact desktop line; the wordmark reads stronger than
      the menu links.
- [ ] **Type:** Nothing below 13px above the fold; hero `<h1>` and wordmark carry
      display scale.
- [ ] **Contrast:** Overlaid type on imagery hits WCAG AA without a full-screen
      scrim.
- [ ] **Continuity:** The visual language holds to the footer — no generic card rows
      on screen two.

---

## Provenance

Craft guidance adapted from Google's Apache-2.0 `gemini-frontend-design` skill
(`google-gemini/demolab`), rewritten for this deployment's research-first workflow.

*Typography carries the personality of the page. Structure carries the job.*
