---
title: "filter: grayscale()"
section: "Filters"
section_slug: "filters"
slug: "filter-grayscale"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for applying grayscale filters to an element."
source_url: "https://tailwindcss.com/docs/filter-grayscale"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 4
---

# filter: grayscale()

> Utilities for applying grayscale filters to an element.

| Class | Styles |
| --- | --- |
| `grayscale` | `filter: grayscale(100%);` |
| `grayscale-<number>` | `filter: grayscale(<number>%);` |
| `grayscale-(<custom-property>)` | `filter: grayscale(var(<custom-property>));` |
| `grayscale-[<value>]` | `filter: grayscale(<value>);` |

## Examples

### Basic example

Use utilities like `grayscale` and `grayscale-75` to control the amount of grayscale effect applied to an element:

grayscale-0

grayscale-25

grayscale-50

grayscale

```html
<img class="grayscale-0 ..." src="/img/mountains.jpg" />
<img class="grayscale-25 ..." src="/img/mountains.jpg" />
<img class="grayscale-50 ..." src="/img/mountains.jpg" />
<img class="grayscale ..." src="/img/mountains.jpg" />
```

### Using a custom value

Use the `grayscale-[<value>]` syntax to set the grayscale based on a completely custom value:

```html
<img class="grayscale-[0.5] ..." src="/img/mountains.jpg" />
```

For CSS variables, you can also use the `grayscale-(<custom-property>)` syntax:

```html
<img class="grayscale-(--my-grayscale) ..." src="/img/mountains.jpg" />
```

This is just a shorthand for `grayscale-[var(<custom-property>)]` that adds the `var()` function for you automatically.

### Responsive design

Prefix a `filter: grayscale()` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<img class="grayscale md:grayscale-0 ..." src="/img/mountains.jpg" />
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
