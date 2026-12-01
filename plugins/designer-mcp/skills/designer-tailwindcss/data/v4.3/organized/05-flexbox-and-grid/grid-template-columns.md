---
title: "grid-template-columns"
section: "Flexbox & Grid"
section_slug: "flexbox-and-grid"
slug: "grid-template-columns"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for specifying the columns in a grid layout."
source_url: "https://tailwindcss.com/docs/grid-template-columns"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 5
---

# grid-template-columns

> Utilities for specifying the columns in a grid layout.

| Class | Styles |
| --- | --- |
| `grid-cols-<number>` | `grid-template-columns: repeat(<number>, minmax(0, 1fr));` |
| `grid-cols-none` | `grid-template-columns: none;` |
| `grid-cols-subgrid` | `grid-template-columns: subgrid;` |
| `grid-cols-[<value>]` | `grid-template-columns: <value>;` |
| `grid-cols-(<custom-property>)` | `grid-template-columns: var(<custom-property>);` |

## Examples

### Specifying the grid columns

Use `grid-cols-<number>` utilities like `grid-cols-2` and `grid-cols-4` to create grids with *n* equally sized columns:

01  02  03  04  05  06  07  08  09

```html
<div class="grid grid-cols-4 gap-4">
  <div>01</div>
  <!-- ... -->
  <div>09</div>
</div>
```

### Implementing a subgrid

Use the `grid-cols-subgrid` utility to adopt the column tracks defined by the item's parent:

01  02  03  04  05     06

```html
<div class="grid grid-cols-4 gap-4">
  <div>01</div>
  <!-- ... -->
  <div>05</div>
  <div class="col-span-3 grid grid-cols-subgrid gap-4">
    <div class="col-start-2">06</div>
  </div>
</div>
```

### Using a custom value

Use the `grid-cols-[<value>]` syntax to set the columns based on a completely custom value:

```html
<div class="grid-cols-[200px_minmax(900px,_1fr)_100px] ...">
  <!-- ... -->
</div>
```

For CSS variables, you can also use the `grid-cols-(<custom-property>)` syntax:

```html
<div class="grid-cols-(--my-grid-cols) ...">
  <!-- ... -->
</div>
```

This is just a shorthand for `grid-cols-[var(<custom-property>)]` that adds the `var()` function for you automatically.

### Responsive design

Prefix a `grid-template-columns` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<div class="grid grid-cols-1 md:grid-cols-6 ...">
  <!-- ... -->
</div>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
