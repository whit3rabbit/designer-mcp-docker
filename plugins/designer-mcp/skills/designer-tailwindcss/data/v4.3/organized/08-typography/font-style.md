---
title: "font-style"
section: "Typography"
section_slug: "typography"
slug: "font-style"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling the style of text."
source_url: "https://tailwindcss.com/docs/font-style"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 2
---

# font-style

> Utilities for controlling the style of text.

| Class | Styles |
| --- | --- |
| `italic` | `font-style: italic;` |
| `not-italic` | `font-style: normal;` |

## Examples

### Italicizing text

Use the `italic` utility to make text italic:

The quick brown fox jumps over the lazy dog.

```html
<p class="italic ...">The quick brown fox ...</p>
```

### Displaying text normally

Use the `not-italic` utility to display text normally:

The quick brown fox jumps over the lazy dog.

```html
<p class="not-italic ...">The quick brown fox ...</p>
```

### Responsive design

Prefix a `font-style` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<p class="italic md:not-italic ...">
  Lorem ipsum dolor sit amet...
</p>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
