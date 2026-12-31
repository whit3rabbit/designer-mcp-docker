---
name: designer-tailwindcss
description: "Fix, review, and lint Tailwind CSS v4 classes offline: migrate v3 utilities, repair buttons/cards/forms, and audit @theme tokens. Use for Tailwind v4 questions, broken or deprecated classes, or design-system token audits."
---

# Designer Tailwind CSS

Offline Tailwind CSS v4 docs (`data/v4.3/organized/`) plus a class linter and design helper. Zero external dependencies (Node.js >= 20).

Run every script by path from this skill's directory, where `<skill-dir>` is the folder holding this `SKILL.md`. Example: `node <skill-dir>/scripts/lint.mjs --code src/`. The scripts find their own data, so the current directory can be the user's project.

## Token-First v4 Discipline (Anti-Slop by Construction)

- **CSS-first config:** Keep tokens in `@theme` inside your CSS entry (`@tailwindcss/vite` on Vite; avoid leftover `tailwind.config.js` files).
- **Split primitives from semantic roles:** Store raw palette values in CSS custom properties and expose semantic utilities via `@theme inline` (`--color-surface`, `--color-ink`, `--color-muted`, `--color-line`, `--color-accent` → `bg-surface`, `text-muted`).
- **Delete default palettes in branded systems:** Put `--color-*: initial;` inside `@theme` when building a branded design system so default `bg-indigo-500` / `text-violet-600` utilities cannot resolve.
- **Avoid utility soup & ad-hoc sizes:** Extract repeated 18+ class chains into components, `@utility`, `@variant`, or `@layer components` classes, and define type-scale tokens instead of arbitrary sizes (`text-[13px]`).

## Core Workflows

### 1. Fix a Component (e.g., "fix this button / card / input")
1. Inspect the component's classes with `node <skill-dir>/scripts/lint.mjs --code <file>`.
2. Check idiomatic v4 recipes with `node <skill-dir>/scripts/design-helper.mjs patterns <button|card|input|badge|glass|modal|dashboard-grid>`.
3. Verify any specific utility (e.g., `box-shadow`, `inset-ring`, `outline-offset`) via `node <skill-dir>/scripts/design-helper.mjs lookup <slug>`.
4. Fix issues: replace removed v3 utilities, add `focus-visible:outline-*` or `focus-visible:ring-*`, ensure `dark:` pairs, and re-run `lint.mjs --code <file>` until 0 errors.

### 2. Review a Page for Incorrect Tailwind & Fix
1. Run `node <skill-dir>/scripts/lint.mjs --code <page-or-dir> --strict`.
2. Fix every reported issue:
   - `v4-deprecated-class`: `bg-opacity-50` -> `bg-black/50`, `flex-grow` -> `grow`, `flex-shrink` -> `shrink`, `overflow-ellipsis` -> `text-ellipsis`, `decoration-slice` -> `box-decoration-slice`.
   - `v4-outline-none`: v3 `outline-none` is `outline-hidden` in v4; v4 `outline-none` also hides focus in forced-colors mode.
   - `conflicting-display` / `conflicting-text-align` / `duplicate-class`: remove redundant or competing base utilities.
   - `arbitrary-hex-color`: replace `bg-[#...]` with semantic `@theme` tokens (not ad-hoc default palette colors).
   - `arbitrary-font-size`: replace `text-[13px]` with `@theme` type-scale tokens.
   - `default-indigo-palette`: replace default `indigo`/`violet`/`purple` utilities with semantic `@theme` tokens unless the brand explicitly owns those hues.
   - `glass-panel`: `backdrop-blur-*` reads as a generated glass panel. Default to a solid surface with a 1px border unless the design system calls for glass.
   - `decorative-gradient`: `bg-linear-to-*`, `bg-radial`, `bg-conic`, or `bg-clip-text` used as decoration. Use a solid token fill unless the brand system calls for a gradient.
   - `hover-transform`: `hover:scale-*`, `hover:translate-*`, or `hover:rotate-*`. Change background, border, or shadow instead.
   - `colored-glow`: `shadow-primary/40` or `shadow-sky-500/50`. Use a neutral `shadow-*` token unless the design system defines the glow.
   - `utility-soup`: extract long 18+ class attributes into reusable components, `@utility`, or `@layer components` rules.
   - `a11y-focus-ring`: pair `outline-hidden` with `focus-visible:ring-*` or `focus-visible:outline-*`.
3. For any unfamiliar utility, verify against `node <skill-dir>/scripts/design-helper.mjs search "<query>"` before editing.

### 3. Analyze a Design System
1. Run `node <skill-dir>/scripts/design-helper.mjs tokens` and read `<skill-dir>/data/v4.3/organized/02-core-concepts/theme.md` + `colors.md`.
2. Audit the project's CSS (`@theme`, `@theme inline`, `--color-*: initial`, `--color-*`, `--font-*`, `--spacing*`, `--radius-*`, `--shadow-*`) and UI files (`lint.mjs --code <src>`).
3. Report: missing `@theme inline` role mappings, default `indigo-*`/`violet-*` palette leakage, arbitrary magic values (`[#...]`, `[13px]`), long utility chains, v3 `tailwind.config.js` remnants, dark-mode gaps, and scale inconsistencies, with concrete v4 `@theme` fixes.

See [REFERENCE.md](REFERENCE.md) for full CLI flags, frontmatter schema, v3-to-v4 migration notes, and the maintainer docs refresh (needs network).
