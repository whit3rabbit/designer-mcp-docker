---
title: "top / right / bottom / left"
section: "Layout"
section_slug: "layout"
slug: "top-right-bottom-left"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling the placement of positioned elements."
source_url: "https://tailwindcss.com/docs/top-right-bottom-left"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 121
---

# top / right / bottom / left

> Utilities for controlling the placement of positioned elements.

| Class | Styles |
| --- | --- |
| `inset-<number>` | `inset: calc(var(--spacing) * <number>);` |
| `-inset-<number>` | `inset: calc(var(--spacing) * -<number>);` |
| `inset-<fraction>` | `inset: calc(<fraction> * 100%);` |
| `-inset-<fraction>` | `inset: calc(<fraction> * -100%);` |
| `inset-px` | `inset: 1px;` |
| `-inset-px` | `inset: -1px;` |
| `inset-full` | `inset: 100%;` |
| `-inset-full` | `inset: -100%;` |
| `inset-auto` | `inset: auto;` |
| `inset-(<custom-property>)` | `inset: var(<custom-property>);` |
| `inset-[<value>]` | `inset: <value>;` |
| `inset-x-<number>` | `inset-inline: calc(var(--spacing) * <number>);` |
| `-inset-x-<number>` | `inset-inline: calc(var(--spacing) * -<number>);` |
| `inset-x-<fraction>` | `inset-inline: calc(<fraction> * 100%);` |
| `-inset-x-<fraction>` | `inset-inline: calc(<fraction> * -100%);` |
| `inset-x-px` | `inset-inline: 1px;` |
| `-inset-x-px` | `inset-inline: -1px;` |
| `inset-x-full` | `inset-inline: 100%;` |
| `-inset-x-full` | `inset-inline: -100%;` |
| `inset-x-auto` | `inset-inline: auto;` |
| `inset-x-(<custom-property>)` | `inset-inline: var(<custom-property>);` |
| `inset-x-[<value>]` | `inset-inline: <value>;` |
| `inset-y-<number>` | `inset-block: calc(var(--spacing) * <number>);` |
| `-inset-y-<number>` | `inset-block: calc(var(--spacing) * -<number>);` |
| `inset-y-<fraction>` | `inset-block: calc(<fraction> * 100%);` |
| `-inset-y-<fraction>` | `inset-block: calc(<fraction> * -100%);` |
| `inset-y-px` | `inset-block: 1px;` |
| `-inset-y-px` | `inset-block: -1px;` |
| `inset-y-full` | `inset-block: 100%;` |
| `-inset-y-full` | `inset-block: -100%;` |
| `inset-y-auto` | `inset-block: auto;` |
| `inset-y-(<custom-property>)` | `inset-block: var(<custom-property>);` |
| `inset-y-[<value>]` | `inset-block: <value>;` |
| `inset-s-<number>` | `inset-inline-start: calc(var(--spacing) * <number>);` |
| `-inset-s-<number>` | `inset-inline-start: calc(var(--spacing) * -<number>);` |
| `inset-s-<fraction>` | `inset-inline-start: calc(<fraction> * 100%);` |
| `-inset-s-<fraction>` | `inset-inline-start: calc(<fraction> * -100%);` |
| `inset-s-px` | `inset-inline-start: 1px;` |
| `-inset-s-px` | `inset-inline-start: -1px;` |
| `inset-s-full` | `inset-inline-start: 100%;` |
| `-inset-s-full` | `inset-inline-start: -100%;` |
| `inset-s-auto` | `inset-inline-start: auto;` |
| `inset-s-(<custom-property>)` | `inset-inline-start: var(<custom-property>);` |
| `inset-s-[<value>]` | `inset-inline-start: <value>;` |
| `inset-e-<number>` | `inset-inline-end: calc(var(--spacing) * <number>);` |
| `-inset-e-<number>` | `inset-inline-end: calc(var(--spacing) * -<number>);` |
| `inset-e-<fraction>` | `inset-inline-end: calc(<fraction> * 100%);` |
| `-inset-e-<fraction>` | `inset-inline-end: calc(<fraction> * -100%);` |
| `inset-e-px` | `inset-inline-end: 1px;` |
| `-inset-e-px` | `inset-inline-end: -1px;` |
| `inset-e-full` | `inset-inline-end: 100%;` |
| `-inset-e-full` | `inset-inline-end: -100%;` |
| `inset-e-auto` | `inset-inline-end: auto;` |
| `inset-e-(<custom-property>)` | `inset-inline-end: var(<custom-property>);` |
| `inset-e-[<value>]` | `inset-inline-end: <value>;` |
| `inset-bs-<number>` | `inset-block-start: calc(var(--spacing) * <number>);` |
| `-inset-bs-<number>` | `inset-block-start: calc(var(--spacing) * -<number>);` |
| `inset-bs-<fraction>` | `inset-block-start: calc(<fraction> * 100%);` |
| `-inset-bs-<fraction>` | `inset-block-start: calc(<fraction> * -100%);` |
| `inset-bs-px` | `inset-block-start: 1px;` |
| `-inset-bs-px` | `inset-block-start: -1px;` |
| `inset-bs-full` | `inset-block-start: 100%;` |
| `-inset-bs-full` | `inset-block-start: -100%;` |
| `inset-bs-auto` | `inset-block-start: auto;` |
| `inset-bs-(<custom-property>)` | `inset-block-start: var(<custom-property>);` |
| `inset-bs-[<value>]` | `inset-block-start: <value>;` |
| `inset-be-<number>` | `inset-block-end: calc(var(--spacing) * <number>);` |
| `-inset-be-<number>` | `inset-block-end: calc(var(--spacing) * -<number>);` |
| `inset-be-<fraction>` | `inset-block-end: calc(<fraction> * 100%);` |
| `-inset-be-<fraction>` | `inset-block-end: calc(<fraction> * -100%);` |
| `inset-be-px` | `inset-block-end: 1px;` |
| `-inset-be-px` | `inset-block-end: -1px;` |
| `inset-be-full` | `inset-block-end: 100%;` |
| `-inset-be-full` | `inset-block-end: -100%;` |
| `inset-be-auto` | `inset-block-end: auto;` |
| `inset-be-(<custom-property>)` | `inset-block-end: var(<custom-property>);` |
| `inset-be-[<value>]` | `inset-block-end: <value>;` |
| `top-<number>` | `top: calc(var(--spacing) * <number>);` |
| `-top-<number>` | `top: calc(var(--spacing) * -<number>);` |
| `top-<fraction>` | `top: calc(<fraction> * 100%);` |
| `-top-<fraction>` | `top: calc(<fraction> * -100%);` |
| `top-px` | `top: 1px;` |
| `-top-px` | `top: -1px;` |
| `top-full` | `top: 100%;` |
| `-top-full` | `top: -100%;` |
| `top-auto` | `top: auto;` |
| `top-(<custom-property>)` | `top: var(<custom-property>);` |
| `top-[<value>]` | `top: <value>;` |
| `right-<number>` | `right: calc(var(--spacing) * <number>);` |
| `-right-<number>` | `right: calc(var(--spacing) * -<number>);` |
| `right-<fraction>` | `right: calc(<fraction> * 100%);` |
| `-right-<fraction>` | `right: calc(<fraction> * -100%);` |
| `right-px` | `right: 1px;` |
| `-right-px` | `right: -1px;` |
| `right-full` | `right: 100%;` |
| `-right-full` | `right: -100%;` |
| `right-auto` | `right: auto;` |
| `right-(<custom-property>)` | `right: var(<custom-property>);` |
| `right-[<value>]` | `right: <value>;` |
| `bottom-<number>` | `bottom: calc(var(--spacing) * <number>);` |
| `-bottom-<number>` | `bottom: calc(var(--spacing) * -<number>);` |
| `bottom-<fraction>` | `bottom: calc(<fraction> * 100%);` |
| `-bottom-<fraction>` | `bottom: calc(<fraction> * -100%);` |
| `bottom-px` | `bottom: 1px;` |
| `-bottom-px` | `bottom: -1px;` |
| `bottom-full` | `bottom: 100%;` |
| `-bottom-full` | `bottom: -100%;` |
| `bottom-auto` | `bottom: auto;` |
| `bottom-(<custom-property>)` | `bottom: var(<custom-property>);` |
| `bottom-[<value>]` | `bottom: <value>;` |
| `left-<number>` | `left: calc(var(--spacing) * <number>);` |
| `-left-<number>` | `left: calc(var(--spacing) * -<number>);` |
| `left-<fraction>` | `left: calc(<fraction> * 100%);` |
| `-left-<fraction>` | `left: calc(<fraction> * -100%);` |
| `left-px` | `left: 1px;` |
| `-left-px` | `left: -1px;` |
| `left-full` | `left: 100%;` |
| `-left-full` | `left: -100%;` |
| `left-auto` | `left: auto;` |
| `left-(<custom-property>)` | `left: var(<custom-property>);` |
| `left-[<value>]` | `left: <value>;` |

## Examples

### Basic example

Use `top-<number>`, `right-<number>`, `bottom-<number>`, `left-<number>`, and `inset-<number>` utilities like `top-0` and `bottom-4` to set the horizontal or vertical position of a [positioned element](https://tailwindcss.com/docs/position):

01        02        03        04        05        06        07        08        09

```html
<!-- Pin to top left corner -->
<div class="relative size-32 ...">
  <div class="absolute top-0 left-0 size-16 ...">01</div>
</div>

<!-- Span top edge -->
<div class="relative size-32 ...">
  <div class="absolute inset-x-0 top-0 h-16 ...">02</div>
</div>

<!-- Pin to top right corner -->
<div class="relative size-32 ...">
  <div class="absolute top-0 right-0 size-16 ...">03</div>
</div>

<!-- Span left edge -->
<div class="relative size-32 ...">
  <div class="absolute inset-y-0 left-0 w-16 ...">04</div>
</div>

<!-- Fill entire parent -->
<div class="relative size-32 ...">
  <div class="absolute inset-0 ...">05</div>
</div>

<!-- Span right edge -->
<div class="relative size-32 ...">
  <div class="absolute inset-y-0 right-0 w-16 ...">06</div>
</div>

<!-- Pin to bottom left corner -->
<div class="relative size-32 ...">
  <div class="absolute bottom-0 left-0 size-16 ...">07</div>
</div>

<!-- Span bottom edge -->
<div class="relative size-32 ...">
  <div class="absolute inset-x-0 bottom-0 h-16 ...">08</div>
</div>

<!-- Pin to bottom right corner -->
<div class="relative size-32 ...">
  <div class="absolute right-0 bottom-0 size-16 ...">09</div>
</div>
```

### Using negative values

To use a negative top/right/bottom/left value, prefix the class name with a dash to convert it to a negative value:

```html
<div class="relative size-32 ...">
  <div class="absolute -top-4 -left-4 size-14 ..."></div>
</div>
```

### Using logical properties

Use `inset-s-<number>` or `inset-e-<number>` utilities like `inset-s-0` and `inset-e-4` to set the `inset-inline-start` and `inset-inline-end` [logical properties](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_Logical_Properties/Basic_concepts), which map to either the left or right side based on the text direction:

Left-to-right

Right-to-left

```html
<div dir="ltr">
  <div class="relative size-32 ...">
    <div class="absolute inset-s-0 top-0 size-14 ..."></div>
  </div>
  <div>
    <div dir="rtl">
      <div class="relative size-32 ...">
        <div class="absolute inset-s-0 top-0 size-14 ..."></div>
      </div>
      <div></div>
    </div>
  </div>
</div>
```

For more control, you can also use the [LTR and RTL modifiers](https://tailwindcss.com/docs/hover-focus-and-other-states#rtl-support) to conditionally apply specific styles depending on the current text direction.

### Using a custom value

Use utilities like `inset-[<value>]` and `top-[<value>]` to set the position based on a completely custom value:

```html
<div class="inset-[3px] ...">
  <!-- ... -->
</div>
```

For CSS variables, you can also use the `inset-(<custom-property>)` syntax:

```html
<div class="inset-(--my-position) ...">
  <!-- ... -->
</div>
```

This is just a shorthand for `inset-[var(<custom-property>)]` that adds the `var()` function for you automatically.

### Responsive design

Prefix `inset`,`inset-x`,`inset-y`,`inset-s`,`inset-e`,`inset-bs`,`inset-be`,`top`,`left`,`bottom`, and `right` utilities with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<div class="top-4 md:top-6 ...">
  <!-- ... -->
</div>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).

## Customizing your theme

The `inset-<number>`,`inset-x-<number>`,`inset-y-<number>`,`inset-s-<number>`,`inset-e-<number>`,`inset-bs-<number>`,`inset-be-<number>`,`top-<number>`,`left-<number>`,`bottom-<number>`, and `right-<number>` utilities are driven by the `--spacing` theme variable, which can be customized in your own theme:

```css
@theme {
  --spacing: 1px;
}
```

Learn more about customizing the spacing scale in the [theme variable documentation](https://tailwindcss.com/docs/theme).
