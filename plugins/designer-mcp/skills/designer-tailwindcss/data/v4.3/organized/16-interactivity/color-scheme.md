---
title: "color-scheme"
section: "Interactivity"
section_slug: "interactivity"
slug: "color-scheme"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling the color scheme of an element."
source_url: "https://tailwindcss.com/docs/color-scheme"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 6
---

# color-scheme

> Utilities for controlling the color scheme of an element.

| Class | Styles |
| --- | --- |
| `scheme-normal` | `color-scheme: normal;` |
| `scheme-dark` | `color-scheme: dark;` |
| `scheme-light` | `color-scheme: light;` |
| `scheme-light-dark` | `color-scheme: light dark;` |
| `scheme-only-dark` | `color-scheme: only dark;` |
| `scheme-only-light` | `color-scheme: only light;` |

## Examples

### Basic example

Use utilities like `scheme-light` and `scheme-light-dark` to control how element should be rendered:

Try switching your system color scheme to see the difference

scheme-light

scheme-dark

scheme-light-dark

```html
<div class="scheme-light ...">
  <input type="date" />
</div>

<div class="scheme-dark ...">
  <input type="date" />
</div>

<div class="scheme-light-dark ...">
  <input type="date" />
</div>
```

### Applying in dark mode

Prefix a `color-scheme` utility with a variant like `dark:*` to only apply the utility in that state:

```html
<html class="scheme-light dark:scheme-dark ...">
  <!-- ... -->
</html>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
