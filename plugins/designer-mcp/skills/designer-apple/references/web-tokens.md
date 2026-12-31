# Web tokens

Every color in `assets/apple-web.css`, with where it comes from. Read this before you call a number
Apple's. `contrast.py --css assets/apple-web.css --tokens references/web-tokens.md` fails if this
table and the stylesheet disagree.

## Source classes

| Class | Meaning | How to state it |
| --- | --- | --- |
| **Apple text** | Published in a page under `references/hig/` | As Apple's value, cited by page and heading |
| **Computed** | Adjusted until `contrast.py` passes | As this skill's value, with the ratio |
| **Suggestion** | Chosen by this skill, because Apple gives no number | As a suggestion |
| **Not in the HIG** | Apple names the color but publishes no value | As an approximation of the named system color |

## Colors

The system colors come from `color.md › System colors` and `color.md › iOS, iPadOS system gray colors`.
Those tables also have the increased-contrast values. Apple changed several of them in June 2025, so
older code and libraries may still carry `#007aff` for blue and `#ff3b30` for red.

In a native app, never copy these values: use the semantic color and let the system resolve it.

| Token | Light | Dark | Source | Use |
| --- | --- | --- | --- | --- |
| `--accent` | `#0088ff` | `#0091ff` | Apple text | Apple's `blue`. Focus rings and icons only: 3.52:1 on white, so never text |
| `--accent-fill` | `#0071ec` | `#0974df` | Computed | Behind white text on the prominent button |
| `--accent-text` | `#0062ce` | `#3f9eff` | Computed | Blue text on pages, cells, and tinted fills |
| `--red` | `#ff383c` | `#ff4245` | Apple text | Apple's `red`, for icons |
| `--red-fill` | `#de332a` | `#d83b31` | Computed | Behind white text on the destructive button |
| `--green` | `#34c759` | `#30d158` | Apple text | Apple's `green`. A switch that is on |
| `--orange` | `#ff8d28` | `#ff9230` | Apple text | Apple's `orange`, for icons |
| `--gray` | `#8e8e93` | `#8e8e93` | Apple text | Apple's `systemGray`, for icons |
| `--label` | `#000000` | `#ffffff` | Not in the HIG | `label` |
| `--label-2` | `rgba(60, 60, 67, 0.73)` | `rgba(235, 235, 245, 0.6)` | Computed | `secondaryLabel`, with light opacity raised to 73% to reach 4.5:1 |
| `--label-3` | `rgba(60, 60, 67, 0.3)` | `rgba(235, 235, 245, 0.3)` | Not in the HIG | `tertiaryLabel`. Chevrons and decoration, never text |
| `--label-4` | `rgba(60, 60, 67, 0.18)` | `rgba(235, 235, 245, 0.16)` | Not in the HIG | `quaternaryLabel`. The sheet grabber |
| `--placeholder` | `rgba(60, 60, 67, 0.76)` | `rgba(235, 235, 245, 0.6)` | Computed | `placeholderText`, with light opacity raised to 76% to reach 4.5:1 |
| `--separator` | `rgba(60, 60, 67, 0.29)` | `rgba(84, 84, 88, 0.6)` | Not in the HIG | `separator` |
| `--bg` | `#ffffff` | `#000000` | Not in the HIG | `systemBackground`. A page without grouped lists |
| `--bg-2` | `#f2f2f7` | `#1c1c1e` | Not in the HIG | `secondarySystemBackground` |
| `--bg-grouped` | `#f2f2f7` | `#000000` | Not in the HIG | `systemGroupedBackground`. The default page |
| `--bg-cell` | `#ffffff` | `#1c1c1e` | Not in the HIG | `secondarySystemGroupedBackground`. Lists, cards, sheets |
| `--bg-elevated` | `#f2f2f7` | `#1c1c1e` | Suggestion | Replaces glass when people reduce transparency |
| `--fill` | `rgba(120, 120, 128, 0.2)` | `rgba(120, 120, 128, 0.36)` | Suggestion | A stronger neutral fill |
| `--fill-2` | `rgba(120, 120, 128, 0.12)` | `rgba(120, 120, 128, 0.24)` | Suggestion | Tinted controls and fields |
| `--segment-track` | `rgba(118, 118, 128, 0.12)` | `rgba(118, 118, 128, 0.24)` | Suggestion | Segmented control track |
| `--segment-selected` | `#ffffff` | `#636366` | Suggestion | Selected segment |
| `--switch-off` | `#e9e9eb` | `#39393d` | Suggestion | A switch that is off |
| `--glass-bg` | `rgba(255, 255, 255, 0.55)` | `rgba(30, 30, 32, 0.55)` | Suggestion | Glass fill |
| `--glass-border` | `rgba(255, 255, 255, 0.6)` | `rgba(255, 255, 255, 0.12)` | Suggestion | Glass hairline |
| `--glass-highlight` | `rgba(255, 255, 255, 0.7)` | `rgba(255, 255, 255, 0.12)` | Suggestion | Glass top edge |

## Type, spacing, shape, and motion

| Value | Source |
| --- | --- |
| Text sizes and line heights (17/22 pt body, 34/41 pt large title, and the rest) | Apple text: `typography.md › iOS, iPadOS Dynamic Type sizes`, "Large (default)". The stylesheet converts 1 pt to 1/16 rem |
| Letter spacing on titles and captions | Suggestion |
| 44 pt hit area | Apple text: `buttons.md › Best practices` |
| Spacing scale of 4, 8, 12, 16, 20, 24, 32 px | Suggestion. Apple publishes no spacing scale |
| Radii of 10, 14, 22 px, and pills | Suggestion |
| Every other component size, such as the 51 by 31 px switch or 260 px sidebar | Suggestion |
| Sidebar from 900 px | Suggestion. Apple adapts by size class: `layout.md › Size classes` |
| 0.15 to 0.35 s motion and the sheet easing curve | Suggestion |
