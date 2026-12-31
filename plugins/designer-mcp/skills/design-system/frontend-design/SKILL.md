---
name: frontend-design
description: "Apply distinctive visual design craft, intentional typography, color, and motion to web UI."
license: Apache-2.0. LICENSE.txt has complete terms. Adapted for harness-agnostic, designer-mcp-integrated use.
---

# Frontend Design

Approach this as the design lead at a design studio known for giving every client a distinct visual identity that is not mistaken for anyone else's. This client has already rejected proposals that felt cliché or templated, and is paying for a distinctive point of view: make deliberate, opinionated choices about palette, typography, and layout that are specific to this brief, and take aesthetic risk if justified.

## Where this fits

This is the build pass of the [design-system](../SKILL.md) skill. It runs after that skill's research and reference lock:

- **The locked direction wins.** The reference lock and decision ledger decide palette, type, layout, and media. This file governs execution quality inside them: the brief's real content, restraint, motion discipline, and the anti-template calibration list below. "Ground your designs in the subject matter" and the two-pass plan step fold into that research. They do not restart it.
- **Self-critique uses the visual QA pass.** "Take screenshots and critique your own work" means [../references/visual-workflow.md](../references/visual-workflow.md), not a homegrown check.

Used standalone (this file copied out without its parent), follow the grounding and process sections below as written.

## Ground your designs in the subject matter

If the brief does not identify what the product or subject matter is, identify it yourself before designing, and confirm with the client. You can come up with one concrete subject, the design's audience, and the design's primary job, as a proposal. If you have any stored context about the client's preferences or what they're building, use that as a hint. The subject's industry, subject matter, materials, and vernacular are where distinctive visual choices come from — a design for a toy for girls aged 8–11 will be very aesthetically different from a dashboard for financial analysts. Build with the brief's real content and subject matter throughout.

## Design principles

For web designs, the hero is the first thing viewers will see. Open with the most characteristic thing in the subject's world, in the form that is most appropriate: a headline, an image, an animation, a live demo, an interactive moment, or other treatments. Be deliberate with your choice: a big number with a small label, supporting stats, and a gradient accent is the default treatment, so only use it if that's truly the best option.

Match the opening screen's form to the page's job. Not every page belongs behind a full-screen hero: news front pages, blogs, dashboards, analytics consoles, documentation, search and directory indexes, utility tools, and minimalist resumes should open directly into the live content, the workspace, or a typographic document sheet — never push actual articles, controls, or data below a `100vh` marketing banner. When a page does earn a hero, abandon the two-column `left H1 + paragraph + button + rule + stat columns` beside a right-hand media box: trapping the `<h1>` in a half-width column shrinks its presence and makes every site read like the same template. Let the headline and lead visual command the full width, the center, or the depth of the viewport.

Keep hero copy razor-sharp so scale can lead: at most 1-2 short lines of supporting copy (≤25 words) and one clear primary action, and never a `3-4` column KPI/spec footer strip bolted to the bottom of the hero. Keep the desktop navigation on a single compact line, and give the brand title, masthead, or wordmark noticeably stronger visual presence than the menu links.

Typography carries the personality of the page. You don't need a different typeface for display or headline text and body content: use one family or two, and if two, make them clearly distinct. Keep at most 3 distinct font sizes across the body of a page — differentiate sub-headings, buttons, and labels with weight, family, and color rather than inventing intermediate steps. The above-the-fold hero display type and the navbar wordmark are exempt from that limit, and get bold, architectural scale instead. Do not add a third monospace family for prices, timers, or counts; use `font-variant-numeric: tabular-nums` on the body font unless the product is a code, documentation, or terminal tool. Render all body prose and lists at one consistent scale — do not split consecutive paragraphs into an oversized `.lead` above smaller paragraphs.

Choose your typefaces deliberately, not the default families you would reach for on any other project, and set a clear type scale following the default guidance of The Elements of Typographic Style with intentional weights, widths, and spacing. When type is used as a headline or visual element, use the type treatment itself as an active part of the design, not a neutral delivery vehicle for the content.

Default to line lengths of less than 80 characters. Serif typefaces can have slightly longer line lengths; give serif body text slightly more line-height than a sans-serif.

Avoid these default typographic treatments; they are the commonest tells of a generated page:
- Accenting just a single word or phrase in a headline, like putting one word in italic/bold or a different color.
- Using all caps for labels by default. Where the locked reference calls for caps, track them `0.06em` to `0.10em` as [../references/typography.md](../references/typography.md) requires.
- Adding unnecessary typographic labels above content.

Visual structure is information. Structural devices like outlines, borders, numbering, eyebrows, dividers, labels, etc., encode useful information about the content rather than decorate it. Many generic designs use numbered markers (01 / 02 / 03), but that's only appropriate if the content actually is a sequence — like a stepped process or a timeline. Before adding numbered markers, check the content really is a sequence.

Do not perch an eyebrow or kicker label above a heading, and do not attach decorative non-interactive chips, badges, or category tags of any shape — rounded capsule or square bordered box — above headings, over images, or inside cards. Start sections directly with the heading. Convey card and section metadata with plain typographic hierarchy instead, reserving bordered or capsule shapes for interactive controls or genuine semantic status cells. Do not prefix headings with `01`, `02`, or Roman numerals unless the steps are a genuine sequence, and omit synthetic `"LIVE"` dots, `"SCROLL"` cues, and rotated edge text. When visitors choose between modes, sizes, filters, or settings, use a connected segmented toggle, tabs, radios, switches, or `<select>` rather than a cluster of separate bordered buttons. Give a content section at most one primary CTA, and group content with whitespace, `1px` dividers, or surface tint rather than bordered cards nested inside cards.

Use non-user-triggered motion sparingly and deliberately, only to draw attention. A single orchestrated moment — one page-load sequence or one reveal — lands better than scattered effects; fade-and-slide-up entrances on each section and hover transitions on every card are the generic default and read as AI-generated. Motion that answers a person's action (opening, expanding, confirming) is welcome when it shows what changed.

Consider written content carefully. Often a design brief may not contain real content, and it's up to you to come up with copy and placeholder content. Copy can make a design feel as templated as the design itself. See the below section on writing for more guidance.

## Process: plan, review against the brief, build, critique

For calibration, AI-generated design right now clusters around some traits:
1. a warm cream background (near #F4F1EA) with a high-contrast serif display and a terracotta or warm-clay accent (often near #D97757 — a well-known AI-assistant brand accent, so on a user's brief it reads as a tell);
2. a near-black background with a single bright acid-green or vermilion accent;
3. a broadsheet-style layout with hairline rules, zero border-radius, and dense newspaper-like columns;
4. the SaaS-card kit: content chopped into identical rounded cards, one border-radius on everything regardless of hierarchy, the same soft grey shadow (rgba(0,0,0,.1)) under each, and gradient washes as decoration;
5. template chrome that appears whatever the subject: a tracked-out ALL-CAPS eyebrow label above every heading; meta strings joined with middle dots ('A · B · C'); labels built as 'WORD — fragment' with a spaced em dash; tinted near-black (#0B0B0B, #111) standing in for black; a monospace face for small data labels; a '→' appended to link and button text.

All traits are legitimate for some briefs, but they are defaults rather than choices, and they appear regardless of subject. Where the brief pins down a visual direction, follow it exactly — the brief's own words always win, including when it asks for one of these looks. Where it leaves an axis free, don't spend that freedom on one of these defaults. As with a hired human designer, there's often a careful balance between doing what you're good at and taking each project as a chance to experiment and learn.

Work in two passes. First, brainstorm a short design plan based on the client's design brief: create a compact token system with stack, color, type, layout, and principles.
- Stack: match the runtime and styling layer to the existing repo or artifact (plain HTML + modern CSS for single-file tools and static pages; headless primitives + chosen styling engine for apps — see [../references/styling-and-stack.md](../references/styling-and-stack.md)).
- Color: describe the core base palette as 4–6 named hex values.
- Type: the typefaces and their roles.
- Layout: a layout concept, using one-sentence prose descriptions and ASCII wireframes to ideate and compare. Include alignment guidance; should the content be left aligned, center aligned, justified?
- Principles: the high-level guidance for what makes this page unique.

Then review that plan against the brief before building: if any part of it reads like the generic default you would produce for any similar page (work through a similar prompt to see if you arrive somewhere similar) rather than a choice made for this specific brief — revise that part, say what you changed and why. Only after you've confirmed the relative uniqueness of your design plan should you start to write the code, following the revised plan.

When writing the code, be careful of structuring your CSS selector specificities. It's easy to generate CSS classes that cancel each other out (especially with a type-based selector like .section and an element-based selector like .cta). This can happen often with padding/margin between sections.

## Restraint and self-critique

Spend your boldness in one place. Let one element be the memorable thing, keep everything around it quiet and disciplined, and cut any decoration that does not serve the brief. Build to a quality floor without announcing it: responsive down to mobile, visible keyboard focus, reduced motion respected, visually accessible, harmonious color palettes. Critique your own work as you build, taking screenshots to review if your environment supports it — a picture is worth 1000 tokens. Consider Chanel's advice: before leaving the house, take a look in the mirror and remove one accessory. Human creatives have memory and always try to do something new, so if you have a space to quickly jot down notes about what you've tried, it can help you in future passes.

Fix what the critique names, rebuild, and re-inspect before handing off. Stop when a fresh pass surfaces nothing new.

### Final gate

Before handoff, run two checklists and report the result. The detector checklist is in [../references/anti-ai-slop.md](../references/anti-ai-slop.md), and the pre-ship checklist is in [../references/decorative-clutter.md](../references/decorative-clutter.md). For each miss, say whether you fixed it or kept it, and why. On a Tailwind v4 stack, also run the [designer-tailwindcss](../../designer-tailwindcss/SKILL.md) linter on the changed files and fix its errors.

The gate has three outcomes:

- **Pass:** no misses.
- **Revise:** misses you can fix. Fix them and run the gate again.
- **Exception:** a check conflicts with the locked design system, the brief, or accessibility. Keep the higher priority and name the tradeoff.

An anti-slop rule is the lowest priority of the three. It never overrides a locked reference, a user requirement, or an accessibility need.

## More on writing in design

Words appear in a design for one reason: to make it easier to understand and use. They are design content, not decoration. Bring the same intentionality and minimalism to copywriting that you would bring to spacing and color. Before writing anything, ask what the design needs to say, and how it can best be said to help the person navigate the experience.

Write from the end user's perspective. Name things by what users will understand in simple language, not by how the system is built. A user manages notifications, not webhook config. Describe what something is or does in plain terms rather than selling it. Being specific and legible to new users is always better than being clever.

Use active voice as default. A CTA says exactly what happens when it is used: "Save changes," not "Submit." An action keeps the same name through the whole flow, so the button that says "Publish" produces a toast that says "Published." The vocabulary of an interface is the signposting for someone navigating the product. Cohesion and consistency are how people learn their way around.

Treat failure and emptiness as moments for direction, not mood. Explain what went wrong and how to fix it, in the interface's voice rather than a person's. Errors don't apologize, and they are never vague about what happened. An empty screen is an invitation to act.

Keep the tone conversational: plain verbs, sentence case, no filler, with tone matched to the brand and the audience. Let each written element do exactly one job.

## Provenance

Adapted from Anthropic's Apache-2.0 `frontend-design` skill (see LICENSE.txt). Changes for this deployment: made agent/harness-agnostic (no runtime-specific assumptions about tools, memory, or artifact types), added the designer-mcp relationship section, and generalized one example that referenced a specific assistant's brand accent.
