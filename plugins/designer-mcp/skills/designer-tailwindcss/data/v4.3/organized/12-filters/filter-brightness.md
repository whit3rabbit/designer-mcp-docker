---
title: "filter: brightness()"
section: "Filters"
section_slug: "filters"
slug: "filter-brightness"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for applying brightness filters to an element."
source_url: "https://tailwindcss.com/docs/filter-brightness"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 3
---

# filter: brightness()

> Utilities for applying brightness filters to an element.

| Class | Styles |
| --- | --- |
| `brightness-<number>` | `filter: brightness(<number>%);` |
| `brightness-(<custom-property>)` | `filter: brightness(var(<custom-property>));` |
| `brightness-[<value>]` | `filter: brightness(<value>);` |

## Examples

### Basic example

Use utilities like `brightness-50` and `brightness-100` to control an element's brightness:

brightness-50

brightness-100

brightness-125

brightness-200

```html
<img class="brightness-50 ..." src="/img/mountains.jpg" />
<img class="brightness-100 ..." src="/img/mountains.jpg" />
<img class="brightness-125 ..." src="/img/mountains.jpg" />
<img class="brightness-200 ..." src="/img/mountains.jpg" />
```

### Using a custom value

Use the `brightness-[<value>]` syntax to set the brightness based on a completely custom value:

```html
<img class="brightness-[1.75] ..." src="/img/mountains.jpg" />
```

For CSS variables, you can also use the `brightness-(<custom-property>)` syntax:

```html
<img class="brightness-(--my-brightness) ..." src="/img/mountains.jpg" />
```

This is just a shorthand for `brightness-[var(<custom-property>)]` that adds the `var()` function for you automatically.

### Responsive design

Prefix a `filter: brightness()` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<img class="brightness-110 md:brightness-150 ..." src="/img/mountains.jpg" />
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
