---
name: design-system
description: "Design UI from real references: capture a page or document as DESIGN.md, research and lock a direction, build it with craft rules, and verify the render. Use for UI design, redesigns, and themes."
---

# Design System: Research-First Design

Ground every visual decision in real product evidence before implementation—never design from generic vibe memory.

## Start With the User's Source

| User Intent | Workflow | Reference |
|---|---|---|
| **Capture** a webpage or document as `DESIGN.md` + `DESIGN.evidence.json` | Inspect on host, extract tokens, build reproducible package | [references/design-md-workflow.md](references/design-md-workflow.md) |
| **Build from a theme** (`designer:*` ref or supplied `DESIGN.md`) | `design_get` (use `design_file` for `opendesign`/`claude` files), preserve hierarchy | [references/design-md-workflow.md](references/design-md-workflow.md) |
| **Explore / design from scratch** | Research 3–5 angles → synthesize 1 dominant direction → lock target → build | [references/research-playbook.md](references/research-playbook.md) |
| **Build** the locked direction as web UI | Apply the craft rules, plan, build, critique against the lock | [frontend-design/SKILL.md](frontend-design/SKILL.md) |
| **Visual QA / Verify a build** | Render target, resample applied roles, check coverage & visual fidelity | [references/visual-workflow.md](references/visual-workflow.md) |
| **Build** a web screen that should look like iOS, iPadOS, or macOS | Hand off: that skill has the stylesheet and the rules. Any other look stays here | [../designer-apple/SKILL.md](../designer-apple/SKILL.md) |
| **Audit** an existing app, site, document, or `DESIGN.md` (HIG, accessibility, craft) | Capture first if it is a live site, then hand the package to the auditor | [../designer-apple/SKILL.md](../designer-apple/SKILL.md) |

> **Scope note:** This offline deployment covers `DESIGN.md` systems from four sources (Refero, Refero Styles deep profiles, OpenDesign, System Templates), offline **Mobile (127) & Web (65) App Screens** (`design_catalogue`, 66,846 captions + top-20 WebP previews/app), plus UI kits, presets, and library manifests. The [designer-mcp](../designer-mcp/SKILL.md) skill says which `design_*` tool to call for each. Paid Refero **Screens** and **Flows** (`refero_*`) are not included; use `design_catalogue` for real app screens/flows alongside the craft references below.

## Non-Negotiables

1. **Research before designing.** Ground open-ended work in real styles (`design_search` / `design_get`). If MCP is unavailable, use the craft references below.
2. **One dominant direction.** When references conflict, commit to one primary direction and preserve its sharp traits—never average references into a safe middle.
3. **Preserve token roles & media.** Use colors, fonts, radii, and shadows only for their stated roles. Preserve photography/illustration roles; never fake complex imagery with weak CSS boxes.
4. **Lock before building.** A brief is not a build target: lock a user source, existing system, selected mockup, or explicit reference-locked direction first. A **reference lock** is a short block stated before any code: the primary reference, the traits to preserve, what is borrowed from other references, the role rules for color, type, and media, and the **stack and styling layer** (matching an existing repo's stack, or an artifact-matched greenfield choice rather than defaulting unexamined to React + Tailwind + shadcn; see [styling-and-stack.md](references/styling-and-stack.md)). [example-workflow.md](references/example-workflow.md) shows one filled in, and the Decision Ledger in [research-playbook.md](references/research-playbook.md) traces each choice to its source.
5. **Single design authority.** Do not use generic external design skills as a parallel authority. The bundled [frontend-design](frontend-design/SKILL.md) sub-skill is the build pass, and component-library docs and code come from the [designer-mcp](../designer-mcp/SKILL.md) skill.
6. **Verify after building.** Compare the rendered output against the locked target before handoff and fix concrete defects.

## Deliverable Routing

| Deliverable | Skill |
|---|---|
| Admin dashboards, SaaS consoles, internal tools | [../designer-dashboards/SKILL.md](../designer-dashboards/SKILL.md) |
| Word documents (`.docx`, `.dotx`) | [../designer-documents/docx/SKILL.md](../designer-documents/docx/SKILL.md) |
| Slide decks (`.pptx`, `.potx`) | [../designer-documents/pptx/SKILL.md](../designer-documents/pptx/SKILL.md) |
| Spreadsheets (`.xlsx`, `.xlsm`, `.csv`) | [../designer-documents/xlsx/SKILL.md](../designer-documents/xlsx/SKILL.md) |
| PDFs (`.pdf`) | [../designer-documents/pdf/SKILL.md](../designer-documents/pdf/SKILL.md) |
| New vendored design-system template | [design-template-authoring/SKILL.md](design-template-authoring/SKILL.md) |
| Web UI craft for the locked direction | [frontend-design/SKILL.md](frontend-design/SKILL.md) |
| Tailwind v4 class lint, v3 migration, `@theme` token audit | [../designer-tailwindcss/SKILL.md](../designer-tailwindcss/SKILL.md) |
| Apple HIG / accessibility / craft audit of native, web, or document UI | [../designer-apple/SKILL.md](../designer-apple/SKILL.md) |
| Component libraries (HeroUI, Mantine, daisyUI, Base UI, shadcn, UI kits, `@ui-sdk/*`) | [../designer-mcp/SKILL.md](../designer-mcp/SKILL.md) |

Sibling skills ship together in the plugin. If a linked sibling is missing (this skill was installed alone), [../designer-mcp/references/skill-directory.md](../designer-mcp/references/skill-directory.md) has the install commands; without it, continue with the craft references below.

## Craft & Workflow References (Load On Demand)

- **Workflows:** [design-md-workflow.md](references/design-md-workflow.md) · [research-playbook.md](references/research-playbook.md) · [styling-and-stack.md](references/styling-and-stack.md) · [visual-workflow.md](references/visual-workflow.md) · [example-workflow.md](references/example-workflow.md)
- **Craft:** [anti-ai-slop.md](references/anti-ai-slop.md) · [decorative-clutter.md](references/decorative-clutter.md) · [hero-and-opening-screen.md](references/hero-and-opening-screen.md) · [typography.md](references/typography.md) · [color.md](references/color.md) · [craft-details.md](references/craft-details.md) · [motion.md](references/motion.md) · [copywriting.md](references/copywriting.md) · [icons.md](references/icons.md)

## Provenance

Adapted from Refero's MIT-licensed `refero_skill` for offline `design_*` and `refero_*` catalog workflows.
