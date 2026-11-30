# Decorative Clutter Patterns

Layout chrome that carries no information. Each pattern below is a default that appears
regardless of subject, so each is a tell. They are banned in the same spirit as
[anti-ai-slop.md](anti-ai-slop.md)'s nine tells: default is no, and a brief has to earn
the exception.

## Contents

- [Pre-Heading Eyebrows](#pre-heading-eyebrows)
- [Decorative Chips and Badges](#decorative-chips-and-badges)
- [Button Walls](#button-walls)
- [Decorative Numbering](#decorative-numbering)
- [Fake Telemetry](#fake-telemetry)
- [Nested Card Cages](#nested-card-cages)
- [The Body Copy Pass](#the-body-copy-pass)
- [Pre-Ship Checklist](#pre-ship-checklist)


## Pre-Heading Eyebrows

A `.eyebrow` or `.kicker` label perched above a heading, an `ALL CAPS` micro-label
doing the same job, or a `"Location · Batch · Status"` line above a section.

**RULE: Start sections directly with the `<h1>` or `<h2>`.** The heading carries its own
weight; the label above it is decoration pretending to be hierarchy.

Do not use an eyebrow for a category, a section tag, or a marketing tag. If the
information is genuinely part of the content — a status, a filter value, a document
type that the user reads as data — it belongs in the content, in plain typographic
hierarchy, or in the control that owns it.

> This is a ban, not a default. No brief earns it back.

---

## Decorative Chips and Badges

Non-interactive badges, chips, pills, and category tags of any shape — rounded capsule
or square bordered box — above headings, over images, or inside cards.

**RULE: A border or capsule shape is reserved for interactive controls and for
genuine semantic status cells** (a status pill in a data table, a severity tag in an
API reference). It is not a way to make a label look designed.

A tag that carries no state the user can act on or read as data is decoration. Use
plain typographic hierarchy instead — the label, set in the hierarchy's own weight and
color, communicates the same thing without a box around it.

---

## Button Walls

Two or more bordered buttons presented as parallel options where the user is really
choosing one of several modes.

**RULE: Use a non-button selection control** — a connected segmented toggle, tabs,
radios, a switch, a `<select>`, or direct interaction with the canvas — not a cluster
of separate bordered buttons.

Separately, each marketing or content section gets **at most one primary CTA**. Do not
automatically pair a primary button with a second underlined link or ghost button
unless the workflow genuinely requires two distinct actions. A section with three
equally-weighted buttons has no hierarchy; it has a menu.

---

## Decorative Numbering

`01`, `02`, `[ 01 / 04 ]`, or Roman numerals prefixed onto headings.

**RULE: Number only a genuine sequence.** Steps in a process, a timeline, an
ordered list of stages — places where the number tells you where you are. If the
sections are not in order, the numbers are a costume.

---

## Fake Telemetry

Synthetic `"LIVE"` dots, `"SCROLL"` cues, rotated edge text, blinking status
indicators, and anything else that signals activity the page does not have.

**RULE: Only show state that is real.** If nothing is live, nothing pulses. If there
is no scrollable region worth cueing, do not tell people to scroll.

---

## Nested Card Cages

A card inside a card inside a card, each layer adding a border, a shadow, and
padding.

**RULE: Group content with whitespace, a `1px` divider, or a surface tint** — not
another bordered box. Depth comes from the surface stack and spacing, not from
nesting containers.

This is the same failure as [anti-ai-slop.md](anti-ai-slop.md)'s cards-everywhere
tell: if removing the border, shadow, background, and radius does not hurt
interaction or understanding, it was never a card.

---

## The Body Copy Pass

**RULE: Generated copy contains no em-dashes or spaced en-dashes.** Use a sentence
boundary, a colon, or a comma instead.

Also in generated copy:

- **No filler** — "seamless," "elevate," "reimagined," and stacked adjectives before
  every noun.
- **No fourth-wall comments** about the design itself.
- **No philosophical manifestos.** State what the product does and how it helps.
- **Preserve user-supplied text verbatim.** This rule applies to copy the agent
  generates, never to copy the user wrote.

See [copywriting.md](copywriting.md) for the full voice, structure, and banned-word
rules.

---

## Pre-Ship Checklist

- [ ] No eyebrow or kicker above any heading
- [ ] No decorative chip, badge, or category tag outside a real status cell
- [ ] No cluster of bordered buttons where a segmented toggle, tabs, or radios belong
- [ ] At most one primary CTA per content section
- [ ] No `01` / `02` / Roman prefixes on headings unless the content is a sequence
- [ ] No fake `"LIVE"` dots, `"SCROLL"` cues, or rotated edge text
- [ ] No card nested inside a card
- [ ] No em-dashes or spaced en-dashes in generated copy

---

*Every one of these is a default that shows up whether or not the subject calls for
it. The brief has to earn each one back.*
