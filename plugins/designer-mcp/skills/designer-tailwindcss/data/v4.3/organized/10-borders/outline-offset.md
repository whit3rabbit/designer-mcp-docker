---
title: "outline-offset"
section: "Borders"
section_slug: "borders"
slug: "outline-offset"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling the offset of an element's outline."
source_url: "https://tailwindcss.com/docs/outline-offset"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 4
---

# outline-offset

> Utilities for controlling the offset of an element's outline.

| Class | Styles |
| --- | --- |
| `outline-offset-<number>` | `outline-offset: <number>px;` |
| `-outline-offset-<number>` | `outline-offset: calc(<number>px * -1);` |
| `outline-offset-(<custom-property>)` | `outline-offset: var(<custom-property>);` |
| `outline-offset-[<value>]` | `outline-offset: <value>;` |

## Examples

### Basic example

Use utilities like `outline-offset-2` and `outline-offset-4` to change the offset of an element's outline:

outline-offset-0

outline-offset-2

outline-offset-4

```html
<button class="outline-2 outline-offset-0 ...">Button A</button>
<button class="outline-2 outline-offset-2 ...">Button B</button>
<button class="outline-2 outline-offset-4 ...">Button C</button>
```

### Using a custom value

Use the `outline-offset-[<value>]` syntax to set the outline offset based on a completely custom value:

```html
<div class="outline-offset-[2vw] ...">
  <!-- ... -->
</div>
```

For CSS variables, you can also use the `outline-offset-(<custom-property>)` syntax:

```html
<div class="outline-offset-(--my-outline-offset) ...">
  <!-- ... -->
</div>
```

This is just a shorthand for `outline-offset-[var(<custom-property>)]` that adds the `var()` function for you automatically.

### Responsive design

Prefix an `outline-offset` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<div class="outline md:outline-offset-2 ...">
  <!-- ... -->
</div>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
