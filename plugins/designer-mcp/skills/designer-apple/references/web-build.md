# Web build track

Use this when someone asks for a new web screen, page, or app UI that should look and behave like
Apple's platforms. Reviews follow `SKILL.md`.

## Scope

- **Output:** HTML, CSS, and small JavaScript.
- **Look:** iOS-like when narrow, macOS-like when wide. Say which one you chose.
- **Not here:** native code (SwiftUI, UIKit, AppKit) and Flutter or React Native. For those, use the
  system components and the names in `references/cross-platform.md`.
- **Not here:** any look that isn't Apple's, a captured site, or a catalog design. Those belong to
  [design-system](../../design-system/SKILL.md).

## Steps

1. **Scope the screen.** Who uses it, and what single job does it do? Ask only if the job is
   unclear. Otherwise state your assumption and build.
2. **Load the rules for what is on it:** `hig_context.py --slug <pages> --platform ios --no-fixes`
   (or `macos`). Useful sets are `tab-bars,sidebars,toolbars`, `buttons,segmented-controls,toggles`,
   `lists-and-tables,text-fields,sheets`, and `layout,typography,accessibility,writing`.
3. **Start from `assets/apple-web.css`.** Keep its token names. When the screen has a tab bar,
   grouped list, or segmented control, start from `assets/apple-web-example.html`, which is
   self-contained. Draw anything new with the same tokens.
4. **Pick the accent on purpose.** Change it only if the product has its own brand color, then
   adjust `--accent-fill` and `--accent-text` until the contrast check passes.
5. **Keep two layers.** Content sits on standard backgrounds. Only the toolbar, tab bar, and sidebar
   float above it, and only they use glass (`materials.md › Liquid Glass`).
6. **Adapt by space, not device.** The stylesheet switches from tab bar to sidebar at 900 px, which
   is a suggestion. Respect safe areas, and size text and line height in `rem`.
7. **Run the checks** under "Verify", fix what fails, and report the results.

## Components in the stylesheet

Sizes live in `assets/apple-web.css`. Apple publishes the 44 pt hit area
(`buttons.md › Best practices`) and the type sizes (`typography.md › Specifications`). The other
sizes are this skill's suggestions, so don't present them as Apple's numbers.

| Class | Use it for | State and accessibility |
| --- | --- | --- |
| `.glass`, `.glass--clear` | Toolbar, tab bar, sidebar. Clear only over photos and video | Turns solid when people reduce transparency |
| `.toolbar` | Actions on the current view, at the trailing end | Sticks to the top |
| `.tabbar`, `.tab` | Top-level navigation on narrow layouts | `<nav>` with a label; `aria-current="page"` on the current tab |
| `.split`, `.sidebar`, `.sidebar-item` | Top-level navigation at 900 px and wider | Same sections and `aria-current` as the tab bar |
| `.btn` with `--prominent`, `--tinted`, `--plain`, `--destructive`, `--block` | Actions. One or two prominent per view | A real `<button>`, or `<a>` when it navigates |
| `.segmented` | Two to five equal choices | `role="group"` with a label; `aria-pressed` on each segment |
| `.switch` | A setting that applies at once | `role="switch"`, `aria-checked`, and a label |
| `.list`, `.list-row`, `.list-section-header` | Settings and grouped content. Headers use title-style capitalization, never all caps | A row that opens something is a `<button>` or `<a>` across its full width |
| `.field` | Text entry | A label. A placeholder alone is not one |
| `.card`, `.sheet`, `.sheet-grabber` | Content groups, and one modal task at a time | Never glass. Add the grabber only when the sheet resizes |

## Verify

```bash
python3 "$SKILL_DIR/scripts/contrast.py" --css <your-stylesheet>.css    # needs the token names above
python3 "$SKILL_DIR/scripts/contrast.py" --fg "#hex" --bg "#hex"        # any other pair
python3 "$SKILL_DIR/scripts/hig_context.py" <your-page>.html --scan     # rules for what you used
```

- **Contrast:** every text pair reaches 4.5:1 in light and dark. If one fails, change the color, not
  the size. This is stricter than Apple's 3:1 for large or bold text (`accessibility.md › Vision`).
- **Glass over photos or video:** the script measures glass over the page background only. Secondary
  text on light glass falls to 2.31:1 over black, and white text on dark glass falls to 3.79:1 over
  white. Over imagery, use `--label` and a more opaque fill, then check the pair with `--over`.
- **Hit areas:** at least 44 by 44 px on iOS-like layouts.
- **Self-contained:** no fonts, icons, or images from another host unless the user asked for them.
- **In a browser:** both color schemes, a narrow and a wide window, keyboard-only use, enlarged
  text, and a clean console. If you couldn't open one, say so.

## What gives it away

- Heavy shadows, neon gradients, thick colored borders.
- Glass behind body text, or on a card "that should look special".
- Gray text on gray fills below 4.5:1, or thin weights for small text.
- Color as the only sign of status.
- All-caps list headers, or more than two prominent buttons in one view.
- Tabs that disappear or sit disabled without a reason.
- An alert that only informs, or an animation that delays the next action.
- An in-app light/dark switch (`dark-mode.md › Best practices`).

## Limits

- No Apple logo, product image, or Apple trademark in a name (`branding.md › Best practices`).
- No SF font files (`typography.md › Using system fonts`). The stylesheet uses the system font stack.
- No SF Symbols on the web. Use a free icon set whose stroke matches the text, and name the set.

## Delivery

In a single-file page, put the whole stylesheet in one `<style>` tag. In two or three sentences, say
what you applied, cite the page for each decision that comes from Apple, label your own choices as
suggestions, and give the contrast result.
