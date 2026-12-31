# Styling and Stack Selection

Choose the runtime, styling engine, and component primitives to fit the artifact instead of defaulting unexamined to React + Tailwind + shadcn/ui.

## Rule 0 — Existing Projects First

Inspect `package.json`, lockfiles, and stylesheets before proposing any technology. **Never swap an existing repo's framework, CSS engine, or component library unprompted.** Match what is already installed and layer `DESIGN.md` tokens onto that system.

---

## Artifact-to-Stack Decision Matrix (Greenfield)

| Artifact | Recommended Stack | Avoid by Default | Catalog / Tools |
|---|---|---|---|
| **Single-file tool, calculator, converter, personal utility** | Plain HTML + modern CSS (`@layer`, `@container`, `:has()`, `oklch()`, `color-mix()`, `clamp()`), native `<dialog>` & Popover API, vanilla JS or lightweight `alpine` / `picocss`. Optional zero-build tokens: Open Props. | Shipping React, Next.js, or a build pipeline for a single page. | `design_kit_search` (`kit: "openprops" \| "picocss"`), `design_library` (`picocss`, `alpine`, `openprops`) |
| **Marketing page, editorial site, docs, portfolio** | Plain CSS with `@layer` or CSS Modules + semantic CSS custom properties (`DESIGN.md` → `styles.css`). Add JS (`animejs`) or Web Components (`webawesome`) only where genuine interaction needs it. | Heavy client SPA state or copied SaaS card kits. | `design_search` / `design_get` (`DESIGN.md` tokens), `design_library` (`picocss`, `webawesome`, `animejs`, `htmx`) |
| **Stateful web app or custom design system** | Decouple **behavior** from **styling**: headless primitives (`baseui`, `react-aria`, `ark`, `reka-ui` for Vue, `bits-ui` for Svelte, `ui-sdk`) paired with CSS Modules, `vanilla-extract`, `panda`, `stylex`, `unocss`, or **Tailwind v4 with locked `@theme` tokens**. | Copying default shadcn/ui styled markup when a bespoke brand system is needed. | `design_kit_list`, `design_kit_search` (`kit: "baseui" \| "react-aria" \| "ark" \| "reka-ui" \| "bits-ui" \| "vanilla-extract" \| "panda" \| "stylex" \| "unocss"`), `design_library` |
| **Full component suite / rapid themed app** | Non-Tailwind suites (`mantine`, `chakra`, `mui`, `antd`, `primereact`), Web Components (`webawesome`), or distinct Tailwind systems (`heroui`, `daisyui`, `coss`). Use `shadcn` only when requested or already installed. | Mixing two component libraries or two styling engines in one app. | `design_kit_list`, `design_library`, `design_dashboards` (`kind: "stacks"`) |

### Modern CSS Baseline (No Framework Required)

When building a static site, marketing page, or single-file utility without a CSS framework, structure cascade order explicitly and lean on native CSS features:

```css
@layer reset, tokens, base, components, utilities;

@layer base {
  .card-grid { container-type: inline-size; }
  @container (min-width: 36rem) {
    .card-grid { grid-template-columns: repeat(2, 1fr); }
  }
  .field:has(:user-invalid) { border-color: var(--color-danger); }
}
```

---

## Tokens as Portable Source of Truth

Treat `DESIGN.md` / `theme.json` as the single source of truth so the styling layer stays swappable without redesigning the system. Map the same semantic roles (`--color-canvas`, `--color-surface`, `--color-ink`, `--color-muted`, `--color-border`, `--color-accent`, `--radius-control`) to whichever target the project uses.

### Target A — Plain CSS (`@layer tokens`)

```css
@layer tokens {
  :root {
    --color-canvas: #fafafa;
    --color-surface: #ffffff;
    --color-ink: #141416;
    --color-muted: #5b5f66;
    --color-border: #e2e4e9;
    --color-accent: oklch(0.54 0.16 196);
    --radius-control: 6px;
  }
}
```

### Target B — Tailwind CSS v4 (Anti-Slop by Construction)

Reset the default color namespace with `--color-*: initial;` when building a branded system so default `bg-indigo-500` / `text-violet-600` utilities cannot resolve, then expose semantic roles via `@theme inline`:

```css
@import "tailwindcss";

:root {
  --raw-teal-600: oklch(0.54 0.16 196);
  --surface: #ffffff;
  --ink: #141416;
  --muted: #5b5f66;
  --line: #e2e4e9;
  --accent: var(--raw-teal-600);
}

@theme {
  --color-*: initial;
  --radius-control: 6px;
}

@theme inline {
  --color-surface: var(--surface);
  --color-ink: var(--ink);
  --color-muted: var(--muted);
  --color-line: var(--line);
  --color-accent: var(--accent);
}
```

### Target C — Type-Safe Zero-Runtime (`vanilla-extract` / `panda`)

- **`vanilla-extract`**: Declare roles with `createThemeContract({ color: { canvas: null, surface: null, ink: null, accent: null }, radius: { control: null } })` and bind light/dark themes via `createTheme`.
- **`panda`**: Define `theme.semanticTokens` in `panda.config.ts` referencing the same CSS custom properties or raw palette tokens, and author component variants with `cva`.
- **Optional enterprise pipeline:** Multi-platform teams sharing tokens across web, iOS, and Android can store tokens in W3C DTCG JSON and compile CSS variables or `@theme` blocks with **Style Dictionary** (`design_library` `style-dictionary`) or **Terrazzo** (`design_library` `terrazzo`). Single-web projects do not need this build step — `DESIGN.md` + CSS custom properties are sufficient.

---

## Pin Stack & Token Rules in Project Instructions

Prompt-only stack constraints drift across sessions. When scaffolding a new project or writing `design-system/readme.md`, commit a short **Stack & Token Rules** block into the repo's `AGENTS.md` / `CLAUDE.md`:

```markdown
## Stack & Token Rules
- **Runtime:** [e.g., Vanilla HTML+JS | React 19 + Vite | Next.js 16] — do not introduce another framework.
- **Styling:** [e.g., Plain CSS @layer | Tailwind v4 (@tailwindcss/vite) | CSS Modules | vanilla-extract] — one engine only.
- **Tokens:** Semantic roles live in `[styles/theme.css | design-system/styles.css]`; use semantic tokens, never raw hexes.
- **Palette:** Default Tailwind `indigo`/`violet`/`purple` utilities are disallowed unless explicitly part of the brand.
- **Primitives:** [e.g., Native <dialog>/Popover | @base-ui/react | @ark-ui/react] — do not install shadcn/ui or extra UI kits unrequested.
- **Chrome:** No pre-heading eyebrows, decorative chips/badges, dot-separated metadata strings, or nested cards.
```
