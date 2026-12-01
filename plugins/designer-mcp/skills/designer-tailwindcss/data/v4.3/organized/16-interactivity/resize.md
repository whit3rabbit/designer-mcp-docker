---
title: "resize"
section: "Interactivity"
section_slug: "interactivity"
slug: "resize"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling how an element can be resized."
source_url: "https://tailwindcss.com/docs/resize"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 4
---

# resize

> Utilities for controlling how an element can be resized.

| Class | Styles |
| --- | --- |
| `resize-none` | `resize: none;` |
| `resize` | `resize: both;` |
| `resize-y` | `resize: vertical;` |
| `resize-x` | `resize: horizontal;` |

## Examples

### Resizing in all directions

Use `resize` to make an element horizontally and vertically resizable:

Drag the textarea handle in the demo to see the expected behavior

```html
<textarea class="resize rounded-md ..."></textarea>
```

### Resizing vertically

Use `resize-y` to make an element vertically resizable:

Drag the textarea handle in the demo to see the expected behavior

```html
<textarea class="resize-y rounded-md ..."></textarea>
```

### Resizing horizontally

Use `resize-x` to make an element horizontally resizable:

Drag the textarea handle in the demo to see the expected behavior

```html
<textarea class="resize-x rounded-md ..."></textarea>
```

### Prevent resizing

Use `resize-none` to prevent an element from being resizable:

Notice that the textarea handle is gone

```html
<textarea class="resize-none rounded-md"></textarea>
```

### Responsive design

Prefix a `resize` utility with a breakpoint variant like `md:` to only apply the utility at medium screen sizes and above:

```html
<div class="resize-none md:resize ...">
  <!-- ... -->
</div>
```

Learn more about using variants in the [variants documentation](https://tailwindcss.com/docs/hover-focus-and-other-states).
