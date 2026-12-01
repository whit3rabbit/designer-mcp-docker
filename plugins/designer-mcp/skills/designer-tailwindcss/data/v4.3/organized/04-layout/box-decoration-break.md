---
title: "box-decoration-break"
section: "Layout"
section_slug: "layout"
slug: "box-decoration-break"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling how element fragments should be rendered across multiple lines, columns, or pages."
source_url: "https://tailwindcss.com/docs/box-decoration-break"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 2
---

# box-decoration-break

> Utilities for controlling how element fragments should be rendered across multiple lines, columns, or pages.

| Class | Styles |
| --- | --- |
| `box-decoration-clone` | `box-decoration-break: clone;` |
| `box-decoration-slice` | `box-decoration-break: slice;` |

## Examples

### Basic example

Use the `box-decoration-slice` and `box-decoration-clone` utilities to control whether properties like background, border, border-image, box-shadow, clip-path, margin, and padding should be rendered as if the element were one continuous fragment, or distinct blocks:

box-decoration-slice

Hello World

box-decoration-clone

Hello World

```html
<span class="box-decoration-slice bg-linear-to-r from-indigo-600 to-pink-500 px-2 text-white ...">
  Hello<br />World
</span>
<span class="box-decoration-clone bg-linear-to-r from-indigo-600 to-pink-500 px-2 text-white ...">
  Hello<br />World
</span>
```

### Responsive design

Prefix a `box-decoration-break` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<div class="box-decoration-clone md:box-decoration-slice ...">
  <!-- ... -->
</div>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
