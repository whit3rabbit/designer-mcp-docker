# Craft Details Guide

Implementation details that separate polished products from rough ones. Most AI models miss these.

Snippets lead with standard HTML, CSS, and DOM APIs; React/JSX notes apply only when the project already uses React.

## Contents

- [1. Focus States](#1-focus-states)
  - [The Rule: `:focus-visible`, Not `:focus`](#the-rule-focus-visible-not-focus)
  - [Never Remove Focus Without Replacement](#never-remove-focus-without-replacement)
  - [Compound Controls: `:focus-within`](#compound-controls-focus-within)
- [2. Forms](#2-forms)
  - [Input Types and Attributes](#input-types-and-attributes)
  - [Autocomplete Matters](#autocomplete-matters)
  - [Never Block Paste](#never-block-paste)
  - [Disable Spellcheck Where Appropriate](#disable-spellcheck-where-appropriate)
  - [Labels and Hit Targets](#labels-and-hit-targets)
  - [Placeholder Formatting](#placeholder-formatting)
  - [Submit Button States](#submit-button-states)
  - [Error Handling](#error-handling)
  - [Unsaved Changes Warning](#unsaved-changes-warning)
- [3. Images](#3-images)
  - [Always Set Dimensions](#always-set-dimensions)
  - [Loading Strategy](#loading-strategy)
  - [In React/Next.js](#in-reactnextjs)
- [4. Touch & Mobile](#4-touch--mobile)
  - [Tap Delay Removal](#tap-delay-removal)
  - [Tap Highlight](#tap-highlight)
  - [Modal Scroll Lock](#modal-scroll-lock)
  - [AutoFocus Rules](#autofocus-rules)
- [5. Performance Patterns](#5-performance-patterns)
  - [Virtualize Large Lists](#virtualize-large-lists)
  - [Avoid Layout Reads in Render](#avoid-layout-reads-in-render)
  - [Uncontrolled Inputs When Possible](#uncontrolled-inputs-when-possible)
  - [Preconnect to CDNs](#preconnect-to-cdns)
- [6. Accessibility Quick Wins](#6-accessibility-quick-wins)
  - [Semantic Elements](#semantic-elements)
  - [Keyboard Handlers](#keyboard-handlers)
  - [Heading Hierarchy](#heading-hierarchy)
  - [Scroll Margin for Anchors](#scroll-margin-for-anchors)
  - [Async Updates Need Announcements](#async-updates-need-announcements)
- [7. Navigation & State](#7-navigation--state)
  - [URL Reflects State](#url-reflects-state)
  - [Links Support Browser Features](#links-support-browser-features)
  - [Destructive Actions Need Confirmation](#destructive-actions-need-confirmation)
- [8. Content Copy Rules](#8-content-copy-rules)
- [9. Anti-Patterns Checklist](#9-anti-patterns-checklist)
- [Pre-Ship Checklist](#pre-ship-checklist)


---

## 1. Focus States

Focus states are for keyboard navigation. Get them wrong and your app feels broken.

### The Rule: `:focus-visible`, Not `:focus`

```css
/* ❌ Shows focus ring on mouse click — annoying */
.button:focus {
  outline: 2px solid var(--primary);
}

/* ✅ Shows focus ring only on keyboard navigation */
.button:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
```

**Why:** `:focus` triggers on any focus (including mouse click). `:focus-visible` only triggers when user is navigating with keyboard.

### Never Remove Focus Without Replacement

```css
/* ❌ NEVER — breaks keyboard navigation */
.button:focus {
  outline: none;
}

/* ✅ Replace default with custom visible focus */
.button:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--primary);
}
```

### Compound Controls: `:focus-within`

For groups where focus on any child should highlight the parent:

```css
/* Search input with icon */
.search-wrapper:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-tint);
}
```

---

## 2. Forms

Forms are where users struggle most. These details reduce friction.

### Input Types and Attributes

```html
<!-- ✅ Correct types trigger right keyboard on mobile -->
<input type="email" inputmode="email" autocomplete="email">
<input type="tel" inputmode="tel" autocomplete="tel">
<input type="url" inputmode="url">
<input type="number" inputmode="numeric">

<!-- ✅ Meaningful names help password managers -->
<input name="email" type="email" autocomplete="email">
<input name="password" type="password" autocomplete="current-password">
<input name="new-password" type="password" autocomplete="new-password">
```

### Autocomplete Matters

| Field | `autocomplete` value |
|-------|---------------------|
| Email | `email` |
| Password (login) | `current-password` |
| Password (signup) | `new-password` |
| Name | `name` |
| Phone | `tel` |
| Address | `street-address` |
| Credit card | `cc-number`, `cc-exp`, `cc-csc` |
| Non-auth fields | `off` (prevents password manager triggers) |

### Never Block Paste

```html
<!-- ❌ NEVER — blocking paste via listener is user-hostile and breaks accessibility -->
<input type="text" onpaste="return false">

<!-- ✅ Let users paste -->
<input type="text">
```

### Disable Spellcheck Where Appropriate

```html
<!-- Spellcheck off for: emails, codes, usernames, URLs -->
<input type="email" spellcheck="false">
<input name="username" spellcheck="false">
<input name="verification-code" spellcheck="false">
```

### Labels and Hit Targets

```html
<!-- ✅ Clickable label (explicit) -->
<label for="email">Email</label>
<input id="email" type="email">

<!-- ✅ Clickable label (implicit) -->
<label>
  Email
  <input type="email">
</label>

<!-- ✅ Checkbox: label + control share single hit target -->
<label class="checkbox-wrapper">
  <input type="checkbox">
  <span>Accept terms</span>
</label>
```

```css
/* No dead zones between checkbox and label */
.checkbox-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
```

### Placeholder Formatting

```html
<!-- ✅ Placeholders end with … and show format -->
<input placeholder="name@company.com…">
<input placeholder="(555) 123-4567…">
<input placeholder="Search products…">
```

### Submit Button States

```html
<!-- ✅ Button stays enabled until submit starts, then marks busy/disabled -->
<button type="submit" aria-busy="false">Save changes</button>
```

In JS/framework code, set `disabled = true` and `aria-busy="true"` while the request is in flight, and restore on completion.

### Error Handling

```jsx
/* ✅ Errors inline, focus first error on submit */
<form onSubmit={handleSubmit}>
  <input 
    ref={emailRef}
    aria-invalid={errors.email ? 'true' : 'false'}
    aria-describedby={errors.email ? 'email-error' : undefined}
  />
  {errors.email && (
    <span id="email-error" role="alert">
      {errors.email}
    </span>
  )}
</form>
```

### Unsaved Changes Warning

```js
// Warn before leaving with unsaved changes
useEffect(() => {
  const handleBeforeUnload = (e) => {
    if (hasUnsavedChanges) {
      e.preventDefault();
      e.returnValue = '';
    }
  };
  window.addEventListener('beforeunload', handleBeforeUnload);
  return () => window.removeEventListener('beforeunload', handleBeforeUnload);
}, [hasUnsavedChanges]);
```

---

## 3. Images

Images are the #1 cause of layout shift (CLS). Fix them.

### Always Set Dimensions

```html
<!-- ❌ Causes layout shift as image loads -->
<img src="photo.jpg" alt="Product">

<!-- ✅ Reserves space, no layout shift -->
<img src="photo.jpg" alt="Product" width="400" height="300">
```

### Loading Strategy

```html
<!-- Above the fold: load immediately -->
<img src="hero.jpg" fetchpriority="high" alt="Hero">

<!-- Below the fold: lazy load -->
<img src="feature.jpg" loading="lazy" alt="Feature">
```

### In React/Next.js

```jsx
// Critical hero image
<Image src="/hero.jpg" priority alt="Hero" />

// Below fold
<Image src="/feature.jpg" loading="lazy" alt="Feature" />
```

---

## 4. Touch & Mobile

Details that make mobile feel native.

### Tap Delay Removal

```css
/* Remove 300ms tap delay on mobile */
* {
  touch-action: manipulation;
}
```

### Tap Highlight

```css
/* Set intentionally, don't just disable */
button, a {
  -webkit-tap-highlight-color: rgba(0, 0, 0, 0.1);
}
```

### Modal Scroll Lock

```css
/* Prevent scroll chaining in modals/drawers */
.modal, .drawer, .sheet {
  overscroll-behavior: contain;
}
```

### AutoFocus Rules

- Desktop only — avoid on mobile (opens keyboard unexpectedly)
- Single primary input per page maximum
- Must be justified — not "just because"

```js
/* ✅ Desktop-only autofocus (or autoFocus={!isMobile} in JSX) */
if (window.matchMedia('(pointer: fine)').matches) {
  primaryInput.focus();
}
```

---

## 5. Performance Patterns

Patterns that prevent jank.

### Virtualize Large Lists

Lists with 50+ items should be virtualized:

```jsx
// Default to virtua (shown below); react-window is the lighter alternative
import { VList } from 'virtua';

<VList style={{ height: 400 }}>
  {items.map(item => <Row key={item.id} data={item} />)}
</VList>
```

**Or CSS-only for simpler cases:**

```css
.long-list {
  content-visibility: auto;
  contain-intrinsic-size: 0 50px; /* estimated item height */
}
```

### Avoid Layout Reads in Render

```jsx
/* ❌ Forces synchronous layout recalculation */
function Component() {
  const height = elementRef.current.offsetHeight; // BAD
  return <div style={{ marginTop: height }} />;
}

/* ✅ Use ResizeObserver or CSS */
function Component() {
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry.contentRect.height);
    });
    observer.observe(elementRef.current);
    return () => observer.disconnect();
  }, []);
  return <div style={{ marginTop: height }} />;
}
```

### Uncontrolled Inputs When Possible

```jsx
/* ❌ Re-renders on every keystroke */
const [value, setValue] = useState('');
<input value={value} onChange={e => setValue(e.target.value)} />

/* ✅ No re-renders during typing */
<input defaultValue="" ref={inputRef} />

/* Get value on submit */
const handleSubmit = () => {
  const value = inputRef.current.value;
};
```

### Preconnect to CDNs

```html
<head>
  <!-- Preconnect to asset domains -->
  <link rel="preconnect" href="https://cdn.example.com">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  
  <!-- Preload critical fonts -->
  <link 
    rel="preload" 
    href="/fonts/brand-sans.woff2" 
    as="font" 
    type="font/woff2" 
    crossorigin
  >
</head>
```

---

## 6. Accessibility Quick Wins

High-impact, low-effort accessibility fixes.

### Semantic Elements

```html
<!-- ❌ Div with click handler -->
<div onClick={handleClick}>Click me</div>

<!-- ✅ Proper button -->
<button onClick={handleClick}>Click me</button>

<!-- ❌ Span styled as link -->
<span onClick={navigate} className="link">Go here</span>

<!-- ✅ Proper link -->
<a href="/page">Go here</a>
```

### Keyboard Handlers

Interactive custom elements need keyboard support:

```jsx
<div 
  role="button"
  tabIndex={0}
  onClick={handleClick}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  }}
>
  Custom button
</div>
```

### Heading Hierarchy

```html
<!-- ✅ Proper heading order -->
<h1>Page Title</h1>
  <h2>Section</h2>
    <h3>Subsection</h3>
  <h2>Another Section</h2>

<!-- ❌ Skipping levels -->
<h1>Page Title</h1>
  <h4>Section</h4> <!-- Wrong: skipped h2, h3 -->
```

### Scroll Margin for Anchors

```css
/* Prevents fixed header from covering anchor targets */
[id] {
  scroll-margin-top: 80px; /* height of fixed header + buffer */
}
```

### Async Updates Need Announcements

```jsx
/* Toast notifications, validation messages */
<div role="status" aria-live="polite">
  {message}
</div>
```

---

## 7. Navigation & State

URL should reflect app state. Users expect to bookmark, share, and use back button.

### URL Reflects State

```js
/* ✅ Filters, tabs, pagination in URL: /products?category=shoes&sort=price&page=2 */
const params = new URLSearchParams(window.location.search);
params.set('category', category);
history.replaceState(null, '', `?${params.toString()}`);
/* In React/Next.js apps, `nuqs` (`useQueryState`) wraps this pattern. */
```

### Links Support Browser Features

```html
<!-- ❌ onClick navigation — breaks Cmd+click, middle-click -->
<div onclick="location.href='/page'">Go</div>

<!-- ✅ Proper link — all browser features work (use framework <Link> inside SPA routers) -->
<a href="/page">Go</a>
```

### Destructive Actions Need Confirmation

```html
<!-- ✅ Native <dialog> confirmation (or offer an undo toast window) -->
<button type="button" onclick="confirmDelete.showModal()">Delete account</button>
<dialog id="confirmDelete">
  <p>Delete this account permanently?</p>
  <form method="dialog">
    <button value="cancel">Cancel</button>
    <button value="confirm">Delete account</button>
  </form>
</dialog>
```

---

## 8. Content Copy Rules

Writing that converts.

| Rule | Example |
|------|---------|
| **Active voice** | "Install the CLI" not "The CLI will be installed" |
| **Sentence case for buttons and labels** | "Save changes" not "Save Changes" |
| **Numerals for counts** | "8 deployments" not "eight deployments" |
| **Specific labels** | "Save API key" not "Continue" |
| **Error messages include fix** | "Email invalid. Use format: name@domain.com" |
| **Second person** | "Your account" not "My account" |
| **& over "and"** (space-constrained) | "Terms & Privacy" |

---

## 9. Anti-Patterns Checklist

Flag these during code review:

- [ ] `user-scalable=no` or `maximum-scale=1` — disables zoom, accessibility violation
- [ ] `onPaste` with `preventDefault` — blocks paste, user hostile
- [ ] `transition: all` — performance killer, unpredictable
- [ ] `outline: none` without `:focus-visible` replacement — breaks keyboard nav
- [ ] `<div onClick>` for navigation — use `<a>` or `<Link>`
- [ ] `<div>` or `<span>` as buttons — use `<button>`
- [ ] Images without `width`/`height` — causes CLS
- [ ] Large arrays `.map()` without virtualization (50+ items)
- [ ] Form inputs without labels — accessibility fail
- [ ] Icon buttons without `aria-label`
- [ ] Hardcoded date/number formats — use `Intl.DateTimeFormat`, `Intl.NumberFormat`
- [ ] `autoFocus` without clear justification

---

## Pre-Ship Checklist

- [ ] **Focus:** `:focus-visible` not `:focus`, never bare `outline: none`
- [ ] **Forms:** Correct `type`, `inputmode`, `autocomplete` attributes
- [ ] **Forms:** Labels on all inputs, no paste blocking
- [ ] **Images:** `width`/`height` set, `loading="lazy"` below fold
- [ ] **Touch:** `touch-action: manipulation`, `overscroll-behavior: contain` in modals
- [ ] **Performance:** Large lists virtualized, no layout reads in render
- [ ] **A11y:** Semantic HTML, keyboard handlers, heading hierarchy
- [ ] **URLs:** State reflected in URL, proper `<a>`/`<Link>` for navigation
- [ ] **Copy:** Active voice, specific labels, errors include fix

---

*Details matter. These patterns are the difference between "works" and "feels right."*
