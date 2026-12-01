---
title: "pointer-events"
section: "Interactivity"
section_slug: "interactivity"
slug: "pointer-events"
version: "v4.3"
npm_version: "4.3.5"
description: "Utilities for controlling whether an element responds to pointer events."
source_url: "https://tailwindcss.com/docs/pointer-events"
scraped_at: "2026-12-01T13:22:09.766Z"
utility_count: 2
---

# pointer-events

> Utilities for controlling whether an element responds to pointer events.

| Class | Styles |
| --- | --- |
| `pointer-events-auto` | `pointer-events: auto;` |
| `pointer-events-none` | `pointer-events: none;` |

## Examples

### Ignoring pointer events

Use the `pointer-events-none` utility to make an element ignore pointer events, like `:hover` and `click` events:

Click the search icons to see the expected behavior

pointer-events-auto

pointer-events-none

```html
<div class="relative ...">
  <div class="pointer-events-auto absolute ...">
    <svg class="absolute h-5 w-5 text-gray-400">
      <!-- ... -->
    </svg>
  </div>
  <input type="text" placeholder="Search" class="..." />
</div>

<div class="relative ...">
  <div class="pointer-events-none absolute ...">
    <svg class="absolute h-5 w-5 text-gray-400">
      <!-- ... -->
    </svg>
  </div>
  <input type="text" placeholder="Search" class="..." />
</div>
```

The pointer events will still trigger on child elements and pass-through to elements that are "beneath" the target.

### Restoring pointer events

Use the `pointer-events-auto` utility to revert to the default browser behavior for pointer events:

```html
<div class="pointer-events-none md:pointer-events-auto ...">
  <!-- ... -->
</div>
```
