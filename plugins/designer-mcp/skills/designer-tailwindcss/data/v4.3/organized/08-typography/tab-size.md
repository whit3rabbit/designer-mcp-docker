---
title: "tab-size"
section: "Typography"
section_slug: "typography"
slug: "tab-size"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling the size of tab characters."
source_url: "https://tailwindcss.com/docs/tab-size"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 3
---

# tab-size

> Utilities for controlling the size of tab characters.

| Class | Styles |
| --- | --- |
| `tab-<number>` | `tab-size: <number>;` |
| `tab-(<custom-property>)` | `tab-size: var(<custom-property>);` |
| `tab-[<value>]` | `tab-size: <value>;` |

## Examples

### Basic example

Use `tab-<number>` utilities like `tab-2` and `tab-8` to control the size of tab characters:

tab-2

```js
function indent() {
	return 'tabbed';
}
```

tab-8

```js
function indent() {
	return 'tabbed';
}
```

```html
<pre class="tab-2 ...">function indent() {
	return 'tabbed'
}</pre>
<pre class="tab-8 ...">function indent() {
	return 'tabbed'
}</pre>
```

### Using a custom value

Use the `tab-[<value>]` syntax to set the tab size based on a completely custom value:

```html
<pre class="tab-[12px] ...">
  <!-- ... -->
</pre>
```

For CSS variables, you can also use the `tab-(<custom-property>)` syntax:

```html
<pre class="tab-(--my-tab-size) ...">
  <!-- ... -->
</pre>
```

This is just a shorthand for `tab-[var(<custom-property>)]` that adds the `var()` function for you automatically.

### Responsive design

Prefix a `tab-size` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<pre class="tab-4 md:tab-8 ...">
  <!-- ... -->
</pre>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
