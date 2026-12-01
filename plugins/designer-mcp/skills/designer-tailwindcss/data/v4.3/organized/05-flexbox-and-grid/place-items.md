---
title: "place-items"
section: "Flexbox & Grid"
section_slug: "flexbox-and-grid"
slug: "place-items"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling how items are justified and aligned at the same time."
source_url: "https://tailwindcss.com/docs/place-items"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 7
---

# place-items

> Utilities for controlling how items are justified and aligned at the same time.

| Class | Styles |
| --- | --- |
| `place-items-start` | `place-items: start;` |
| `place-items-end` | `place-items: end;` |
| `place-items-end-safe` | `place-items: safe end;` |
| `place-items-center` | `place-items: center;` |
| `place-items-center-safe` | `place-items: safe center;` |
| `place-items-baseline` | `place-items: baseline;` |
| `place-items-stretch` | `place-items: stretch;` |

## Examples

### Start

Use `place-items-start` to place grid items on the start of their grid areas on both axes:

01      02      03      04      05      06

```html
<div class="grid grid-cols-3 place-items-start gap-4 ...">
  <div>01</div>
  <div>02</div>
  <div>03</div>
  <div>04</div>
  <div>05</div>
  <div>06</div>
</div>
```

### End

Use `place-items-end` to place grid items on the end of their grid areas on both axes:

01      02      03      04      05      06

```html
<div class="grid h-56 grid-cols-3 place-items-end gap-4 ...">
  <div>01</div>
  <div>02</div>
  <div>03</div>
  <div>04</div>
  <div>05</div>
  <div>06</div>
</div>
```

### Center

Use `place-items-center` to place grid items on the center of their grid areas on both axes:

01      02      03      04      05      06

```html
<div class="grid h-56 grid-cols-3 place-items-center gap-4 ...">
  <div>01</div>
  <div>02</div>
  <div>03</div>
  <div>04</div>
  <div>05</div>
  <div>06</div>
</div>
```

### Stretch

Use `place-items-stretch` to stretch items along their grid areas on both axes:

01    02    03    04    05    06

```html
<div class="grid h-56 grid-cols-3 place-items-stretch gap-4 ...">
  <div>01</div>
  <div>02</div>
  <div>03</div>
  <div>04</div>
  <div>05</div>
  <div>06</div>
</div>
```

## Responsive design

Prefix a `place-items` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<div class="grid place-items-start md:place-items-center ...">
  <!-- ... -->
</div>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
