---
title: "transition-timing-function"
section: "Transitions & Animation"
section_slug: "transitions-and-animation"
slug: "transition-timing-function"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling the easing of CSS transitions."
source_url: "https://tailwindcss.com/docs/transition-timing-function"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 7
---

# transition-timing-function

> Utilities for controlling the easing of CSS transitions.

| Class | Styles |
| --- | --- |
| `ease-linear` | `transition-timing-function: linear;` |
| `ease-in` | `transition-timing-function: var(--ease-in); /* cubic-bezier(0.4, 0, 1, 1) */` |
| `ease-out` | `transition-timing-function: var(--ease-out); /* cubic-bezier(0, 0, 0.2, 1) */` |
| `ease-in-out` | `transition-timing-function: var(--ease-in-out); /* cubic-bezier(0.4, 0, 0.2, 1) */` |
| `ease-initial` | `transition-timing-function: initial;` |
| `ease-(<custom-property>)` | `transition-timing-function: var(<custom-property>);` |
| `ease-[<value>]` | `transition-timing-function: <value>;` |

## Examples

### Basic example

Use utilities like `ease-in` and `ease-out` to control the easing curve of an element's transition:

Hover each button to see the expected behavior

ease-in

ease-out

ease-in-out

```html
<button class="duration-300 ease-in ...">Button A</button>
<button class="duration-300 ease-out ...">Button B</button>
<button class="duration-300 ease-in-out ...">Button C</button>
```

### Using a custom value

Use the `ease-[<value>]` syntax to set the transition timing function based on a completely custom value:

```html
<button class="ease-[cubic-bezier(0.95,0.05,0.795,0.035)] ...">
  <!-- ... -->
</button>
```

For CSS variables, you can also use the `ease-(<custom-property>)` syntax:

```html
<button class="ease-(--my-ease) ...">
  <!-- ... -->
</button>
```

This is just a shorthand for `ease-[var(<custom-property>)]` that adds the `var()` function for you automatically.

### Responsive design

Prefix a `transition-timing-function` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<button class="ease-out md:ease-in ...">
  <!-- ... -->
</button>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).

## Customizing your theme

Use the `--ease-*` theme variables to customize the transition timing function utilities in your project:

```css
@theme {
  --ease-in-expo: cubic-bezier(0.95, 0.05, 0.795, 0.035);
}
```

Now the `ease-in-expo` utility can be used in your markup:

```html
<button class="ease-in-expo">
  <!-- ... -->
</button>
```

Learn more about customizing your theme in the [theme documentation](https://tailwindcss.com/docs/theme#customizing-your-theme).
