---
title: "filter: blur()"
section: "Filters"
section_slug: "filters"
slug: "filter-blur"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for applying blur filters to an element."
source_url: "https://tailwindcss.com/docs/filter-blur"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 10
---

# filter: blur()

> Utilities for applying blur filters to an element.

| Class | Styles |
| --- | --- |
| `blur-xs` | `filter: blur(var(--blur-xs)); /* 4px */` |
| `blur-sm` | `filter: blur(var(--blur-sm)); /* 8px */` |
| `blur-md` | `filter: blur(var(--blur-md)); /* 12px */` |
| `blur-lg` | `filter: blur(var(--blur-lg)); /* 16px */` |
| `blur-xl` | `filter: blur(var(--blur-xl)); /* 24px */` |
| `blur-2xl` | `filter: blur(var(--blur-2xl)); /* 40px */` |
| `blur-3xl` | `filter: blur(var(--blur-3xl)); /* 64px */` |
| `blur-none` | `filter: ;` |
| `blur-(<custom-property>)` | `filter: blur(var(<custom-property>));` |
| `blur-[<value>]` | `filter: blur(<value>);` |

## Examples

### Basic example

Use utilities like `blur-sm` and `blur-lg` to blur an element:

blur-none

blur-sm

blur-lg

blur-2xl

```html
<img class="blur-none" src="/img/mountains.jpg" />
<img class="blur-sm" src="/img/mountains.jpg" />
<img class="blur-lg" src="/img/mountains.jpg" />
<img class="blur-2xl" src="/img/mountains.jpg" />
```

### Using a custom value

Use the `blur-[<value>]` syntax to set the blur based on a completely custom value:

```html
<img class="blur-[2px] ..." src="/img/mountains.jpg" />
```

For CSS variables, you can also use the `blur-(<custom-property>)` syntax:

```html
<img class="blur-(--my-blur) ..." src="/img/mountains.jpg" />
```

This is just a shorthand for `blur-[var(<custom-property>)]` that adds the `var()` function for you automatically.

### Responsive design

Prefix a `filter: blur()` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<img class="blur-none md:blur-lg ..." src="/img/mountains.jpg" />
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).

## Customizing your theme

Use the `--blur-*` theme variables to customize the blur utilities in your project:

```css
@theme {
  --blur-2xs: 2px;
}
```

Now the `blur-2xs` utility can be used in your markup:

```html
<img class="blur-2xs" src="/img/mountains.jpg" />
```

Learn more about customizing your theme in the [theme documentation](https://tailwindcss.com/docs/theme#customizing-your-theme).
