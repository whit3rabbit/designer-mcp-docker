---
title: "list-style-image"
section: "Typography"
section_slug: "typography"
slug: "list-style-image"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling the marker images for list items."
source_url: "https://tailwindcss.com/docs/list-style-image"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 3
---

# list-style-image

> Utilities for controlling the marker images for list items.

| Class | Styles |
| --- | --- |
| `list-image-[<value>]` | `list-style-image: <value>;` |
| `list-image-(<custom-property>)` | `list-style-image: var(<custom-property>);` |
| `list-image-none` | `list-style-image: none;` |

## Examples

### Basic example

Use the `list-image-[<value>]` syntax to control the marker image for list items:

- 5 cups chopped Porcini mushrooms
- 1/2 cup of olive oil
- 3lb of celery

```html
<ul class="list-image-[url(/img/checkmark.png)]">
  <li>5 cups chopped Porcini mushrooms</li>
  <!-- ... -->
</ul>
```

### Using a CSS variable

Use the `list-image-(<custom-property>)` syntax to control the marker image for list items using a CSS variable:

```html
<ul class="list-image-(--my-list-image)">
  <!-- ... -->
</ul>
```

This is just a shorthand for `list-image-[var(<custom-property>)]` that adds the `var()` function for you automatically.

### Removing a marker image

Use the `list-image-none` utility to remove an existing marker image from list items:

```html
<ul class="list-image-none">
  <!-- ... -->
</ul>
```

### Responsive design

Prefix a `list-style-image` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<ul class="list-image-none md:list-image-[url(/img/checkmark.png)] ...">
  <!-- ... -->
</ul>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
