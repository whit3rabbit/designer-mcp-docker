---
title: "isolation"
section: "Layout"
section_slug: "layout"
slug: "isolation"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling whether an element should explicitly create a new stacking context."
source_url: "https://tailwindcss.com/docs/isolation"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 2
---

# isolation

> Utilities for controlling whether an element should explicitly create a new stacking context.

| Class | Styles |
| --- | --- |
| `isolate` | `isolation: isolate;` |
| `isolation-auto` | `isolation: auto;` |

## Examples

### Basic example

Use the `isolate` and `isolation-auto` utilities to control whether an element should explicitly create a new stacking context:

```html
<div class="isolate ...">
  <!-- ... -->
</div>
```

### Responsive design

Prefix an `isolation` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<div class="isolate md:isolation-auto ...">
  <!-- ... -->
</div>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
