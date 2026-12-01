---
title: "font-smoothing"
section: "Typography"
section_slug: "typography"
slug: "font-smoothing"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling the font smoothing of an element."
source_url: "https://tailwindcss.com/docs/font-smoothing"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 2
---

# font-smoothing

> Utilities for controlling the font smoothing of an element.

| Class | Styles |
| --- | --- |
| `antialiased` | `-webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;` |
| `subpixel-antialiased` | `-webkit-font-smoothing: auto; -moz-osx-font-smoothing: auto;` |

## Examples

### Grayscale antialiasing

Use the `antialiased` utility to render text using grayscale antialiasing:

The quick brown fox jumps over the lazy dog.

```html
<p class="antialiased ...">The quick brown fox ...</p>
```

### Subpixel antialiasing

Use the `subpixel-antialiased` utility to render text using subpixel antialiasing:

The quick brown fox jumps over the lazy dog.

```html
<p class="subpixel-antialiased ...">The quick brown fox ...</p>
```

### Responsive design

Prefix `-webkit-font-smoothing` and `-moz-osx-font-smoothing` utilities with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<p class="antialiased md:subpixel-antialiased ...">
  Lorem ipsum dolor sit amet...
</p>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
