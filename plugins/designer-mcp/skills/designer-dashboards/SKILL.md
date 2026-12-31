---
name: designer-dashboards
description: "Scaffold, style, and audit multi-framework admin dashboards, SaaS consoles, and internal tools."
---

# Designer Dashboards (`designer-dashboards`)

`designer-dashboards` encodes battle-tested patterns from 17 commercial dashboard templates and 20 modern UI/CSS frameworks into a lean, OpenDesign-governed workflow that eliminates template bloat (multiple icon/chart/toast libraries, cosmetic localStorage auth, zero a11y, copy-paste variants).

## Subskill Routing

Read [rules/AGENTS.md](rules/AGENTS.md) before generating any dashboard code. Activate the subskill that matches what the user needs right now. For a dashboard built from scratch, run all six in the order listed:

| Need | Subskill | Path |
|---|---|---|
| Start a new dashboard project, pick tech stack profile/libraries/package manager/hosting/backend | `designer-dashboards:init` | [init/SKILL.md](init/SKILL.md) |
| Create or customize `DESIGN.md`, `theme.json`, `DESIGN.evidence.json`, `styles.css` (OKLCH + `color-mix()`, `--chart-*`, `--chart-seq-*`, `@layer vendor` ApexCharts skin), `user-overrides.css`, and `_adherence.oxlintrc.json` | `designer-dashboards:design` | [design/SKILL.md](design/SKILL.md) |
| Build dashboard UI primitives: sizing, icons, `chartPresets` + `<ChartWrapper>` + `<LiveChart>`, `<RegionMap>`, TanStack server-mode `<DataGrid>`, `<FilterBar>`, `<KpiCard>`, `<WidgetCard>`, `<EmptyState>`, `<Skeleton>`, forms, Sonner + native Top-Layer/headless overlays | `designer-dashboards:ui` | [ui/SKILL.md](ui/SKILL.md) |
| Build auth pages (login, register, forgot, reset, 2FA/OTP, verify-email, 401/403), shell variants, RBAC guards, JWT/OAuth/session & backend-aware security | `designer-dashboards:login` | [login/SKILL.md](login/SKILL.md) |
| Define unified Nav IR, derived page chrome, vertical dashboards, 11 app shells, `data-layer`, `fake-db`/API routes, print invoices, multi-framework layouts, AI slot | `designer-dashboards:pages` | [pages/SKILL.md](pages/SKILL.md) |
| Verify product fit (every widget answers a user question), token parity, Nav IR & modern web lint rules (`lint-nav.mjs`), ESLint (`typescript-eslint` + `jsx-a11y`), WCAG 2.1 AA 18-point spec, RTL logical properties, state/data hygiene, dependency hygiene, and secret safety | `designer-dashboards:audit` | [audit/SKILL.md](audit/SKILL.md) |

## MCP Tools & Authority

- **Offline MCP lookup:** Use `design_dashboards` (with `kind`/`query` to list, or `kind` + `id` to read) to browse or read tech stacks, starters, OpenDesign presets, industry verticals, framework component kits (`mantine`, `heroui`, `chakra`, `mui`, `antd`, `primereact`, `daisyui`, `base-ui`, `coss-ui`, `ark-ui`, `react-bits`, `magic-ui`, `aceternity-ui`, `21st-dev`, `motion-primitives`, `unocss`, `panda-css`, `vanilla-extract`, `stylex`, `open-props`), references, and subskills without needing to locate the skill directory first.
- **Kit ID mapping (`design_dashboards` -> catalog MCP tools):** All kits use the `design_kit_list`, `design_kit_search`, `design_kit_docs`, and `design_kit_code` tools. Ten framework directory ids match the `kit` argument directly (`mantine`, `heroui`, `daisyui`, `chakra`, `mui`, `antd`, `primereact`, `unocss`, `vanilla-extract`, `stylex`), and ten hyphenated ids map to canonical `kit` values (aliases are also accepted):

  | Framework directory | Tools | `kit` argument / notes |
  |---|---|---|
  | `coss-ui` | `design_kit_*` | `coss` |
  | `magic-ui` | `design_kit_*` | `magicui` |
  | `motion-primitives` | `design_kit_*` | `motion` |
  | `panda-css` | `design_kit_*` | `panda` |
  | `open-props` | `design_kit_*` | `openprops` |
  | `ark-ui` | `design_kit_*` | `ark` |
  | `react-bits` | `design_kit_*` | `reactbits` (index only, licence-restricted) |
  | `aceternity-ui` | `design_kit_*` | `aceternity` (index only, licence-restricted) |
  | `21st-dev` | `design_kit_*` | `twentyfirst` (index only, licence-restricted) |
  | `base-ui` | `design_kit_*` | `baseui` (docs only, headless) |

- **Design authority:** The [design-system](../design-system/SKILL.md) skill owns the research workflow, reference lock, and `DESIGN.md` contract. Use [designer-mcp](../designer-mcp/SKILL.md) for component-library docs and code (`design_kit_list`, `design_kit_search`, `design_kit_docs`, `design_kit_code`) and catalog setup, and [designer-documents](../designer-documents/SKILL.md) for file deliverables.

Sibling skills ship together in the plugin. If one linked here is missing (this skill was installed alone), [designer-mcp's skill directory](../designer-mcp/references/skill-directory.md) has the install commands.

## Audit Command

`<designer-dashboards-root>` is the directory holding this `SKILL.md`. The last step of every build is `node <designer-dashboards-root>/scripts/verify-dashboard.mjs <project>`, then the product-fit, WCAG 2.1 AA, RTL, and security gate in [audit/SKILL.md](audit/SKILL.md).

## Security & Auth Baseline

A frontend-only scaffold still ships production security defaults. Three rules hold everywhere:

- **Real auth in production.** Demo auth stays behind `AUTH_MODE=demo`.
- **Enforce on the server.** Guard layouts and every `/api/*` route or Server Action, and fail closed on empty roles.
- **No secrets in client env.** Never put one behind `NEXT_PUBLIC_` or `VITE_`.

The providers, cookie flags, token lifetimes, password policy, sanitizing, redirect validation, and headers are in [05-auth-and-security.md](references/05-auth-and-security.md) and [login/SKILL.md](login/SKILL.md). Read both before any auth work.

## Progressive-Disclosure References

Load only the reference needed for the current task:
- [01-design-tokens.md](references/01-design-tokens.md)
- [02-navigation-and-layout.md](references/02-navigation-and-layout.md)
- [03-icons-and-typography.md](references/03-icons-and-typography.md)
- [04-data-display-and-charts.md](references/04-data-display-and-charts.md)
- [05-auth-and-security.md](references/05-auth-and-security.md)
- [06-forms-feedback-chrome.md](references/06-forms-feedback-chrome.md)
- [07-state-data-ai.md](references/07-state-data-ai.md)
- [08-a11y-i18n-motion.md](references/08-a11y-i18n-motion.md)
- [09-tech-stacks.md](references/09-tech-stacks.md)
- [10-navigation-examples-and-patterns.md](references/10-navigation-examples-and-patterns.md)

For the full end-to-end overview, see [GUIDE.md](GUIDE.md). For the full layout and script quick start, see [README.md](README.md).
