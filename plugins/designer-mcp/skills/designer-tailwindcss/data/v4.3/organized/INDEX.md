# Tailwind CSS v4.3 Documentation Index

- **Docs Version**: `v4.3` (npm `tailwindcss@4.3.5`)
- **Pages**: 198
- **Sections**: 18
- **Extracted Utilities**: 10298
- **Scraped At**: 2026-12-01T13:22:09.766Z

## 01. Getting started (`01-getting-started/`)

- [Get started with Tailwind CSS](01-getting-started/installation.md): Tailwind CSS works by scanning all of your HTML files, JavaScript components, and any other templates for class names, generating the corresponding styles and then writing them to a static CSS file.
- [Editor setup](01-getting-started/editor-setup.md): Tooling to improve the developer experience when working with Tailwind CSS.
- [Compatibility](01-getting-started/compatibility.md): Learn about browser support and compatibility with other tooling.
- [Upgrade guide](01-getting-started/upgrade-guide.md): Upgrading your Tailwind CSS projects from v3 to v4.

## 02. Core concepts (`02-core-concepts/`)

- [Styling with utility classes](02-core-concepts/styling-with-utility-classes.md): Building complex components from a constrained set of primitive utilities.
- [Hover, focus, and other states](02-core-concepts/hover-focus-and-other-states.md): Using utilities to style elements on hover, focus, and more.
- [Responsive design](02-core-concepts/responsive-design.md): Using responsive utility variants to build adaptive user interfaces.
- [Dark mode](02-core-concepts/dark-mode.md): Using variants to style your site in dark mode.
- [Theme variables](02-core-concepts/theme.md): Using utility classes as an API for your design tokens.
- [Colors](02-core-concepts/colors.md): Using and customizing the color palette in Tailwind CSS projects.
- [Adding custom styles](02-core-concepts/adding-custom-styles.md): Best practices for adding your own custom styles in Tailwind projects.
- [Detecting classes in source files](02-core-concepts/detecting-classes-in-source-files.md): Understanding and customizing how Tailwind scans your source files.
- [Functions and directives](02-core-concepts/functions-and-directives.md): A reference for the custom functions and directives Tailwind exposes to your CSS.

## 03. Base styles (`03-base-styles/`)

- [Preflight](03-base-styles/preflight.md): An opinionated set of base styles for Tailwind projects.

## 04. Layout (`04-layout/`)

- [aspect-ratio](04-layout/aspect-ratio.md) — *6 utilities*: Utilities for controlling the aspect ratio of an element.
- [columns](04-layout/columns.md) — *17 utilities*: Utilities for controlling the number of columns within an element.
- [break-after](04-layout/break-after.md) — *8 utilities*: Utilities for controlling how a column or page should break after an element.
- [break-before](04-layout/break-before.md) — *8 utilities*: Utilities for controlling how a column or page should break before an element.
- [break-inside](04-layout/break-inside.md) — *4 utilities*: Utilities for controlling how a column or page should break within an element.
- [box-decoration-break](04-layout/box-decoration-break.md) — *2 utilities*: Utilities for controlling how element fragments should be rendered across multiple lines, columns, or pages.
- [box-sizing](04-layout/box-sizing.md) — *2 utilities*: Utilities for controlling how the browser should calculate an element's total size.
- [display](04-layout/display.md) — *23 utilities*: Utilities for controlling the display box type of an element.
- [float](04-layout/float.md) — *5 utilities*: Utilities for controlling the wrapping of content around an element.
- [clear](04-layout/clear.md) — *6 utilities*: Utilities for controlling the wrapping of content around an element.
- [isolation](04-layout/isolation.md) — *2 utilities*: Utilities for controlling whether an element should explicitly create a new stacking context.
- [object-fit](04-layout/object-fit.md) — *5 utilities*: Utilities for controlling how a replaced element's content should be resized.
- [object-position](04-layout/object-position.md) — *11 utilities*: Utilities for controlling how a replaced element's content should be positioned within its container.
- [overflow](04-layout/overflow.md) — *15 utilities*: Utilities for controlling how an element handles content that is too large for the container.
- [overscroll-behavior](04-layout/overscroll-behavior.md) — *9 utilities*: Utilities for controlling how the browser behaves when reaching the boundary of a scrolling area.
- [position](04-layout/position.md) — *5 utilities*: Utilities for controlling how an element is positioned in the document.
- [top / right / bottom / left](04-layout/top-right-bottom-left.md) — *121 utilities*: Utilities for controlling the placement of positioned elements.
- [visibility](04-layout/visibility.md) — *3 utilities*: Utilities for controlling the visibility of an element.
- [z-index](04-layout/z-index.md) — *4 utilities*: Utilities for controlling the stack order of an element.

## 05. Flexbox & Grid (`05-flexbox-and-grid/`)

- [flex-basis](05-flexbox-and-grid/flex-basis.md) — *20 utilities*: Utilities for controlling the initial size of flex items.
- [flex-direction](05-flexbox-and-grid/flex-direction.md) — *4 utilities*: Utilities for controlling the direction of flex items.
- [flex-wrap](05-flexbox-and-grid/flex-wrap.md) — *3 utilities*: Utilities for controlling how flex items wrap.
- [flex](05-flexbox-and-grid/flex.md) — *7 utilities*: Utilities for controlling how flex items both grow and shrink.
- [flex-grow](05-flexbox-and-grid/flex-grow.md) — *4 utilities*: Utilities for controlling how flex items grow.
- [flex-shrink](05-flexbox-and-grid/flex-shrink.md) — *4 utilities*: Utilities for controlling how flex items shrink.
- [order](05-flexbox-and-grid/order.md) — *6 utilities*: Utilities for controlling the order of flex and grid items.
- [grid-template-columns](05-flexbox-and-grid/grid-template-columns.md) — *5 utilities*: Utilities for specifying the columns in a grid layout.
- [grid-column](05-flexbox-and-grid/grid-column.md) — *19 utilities*: Utilities for controlling how elements are sized and placed across grid columns.
- [grid-template-rows](05-flexbox-and-grid/grid-template-rows.md) — *5 utilities*: Utilities for specifying the rows in a grid layout.
- [grid-row](05-flexbox-and-grid/grid-row.md) — *19 utilities*: Utilities for controlling how elements are sized and placed across grid rows.
- [grid-auto-flow](05-flexbox-and-grid/grid-auto-flow.md) — *5 utilities*: Utilities for controlling how elements in a grid are auto-placed.
- [grid-auto-columns](05-flexbox-and-grid/grid-auto-columns.md) — *7 utilities*: Utilities for controlling the size of implicitly-created grid columns.
- [grid-auto-rows](05-flexbox-and-grid/grid-auto-rows.md) — *7 utilities*: Utilities for controlling the size of implicitly-created grid rows.
- [gap](05-flexbox-and-grid/gap.md) — *12 utilities*: Utilities for controlling gutters between grid and flexbox items.
- [justify-content](05-flexbox-and-grid/justify-content.md) — *11 utilities*: Utilities for controlling how flex and grid items are positioned along a container's main axis.
- [justify-items](05-flexbox-and-grid/justify-items.md) — *7 utilities*: Utilities for controlling how grid items are aligned along their inline axis.
- [justify-self](05-flexbox-and-grid/justify-self.md) — *7 utilities*: Utilities for controlling how an individual grid item is aligned along its inline axis.
- [align-content](05-flexbox-and-grid/align-content.md) — *9 utilities*: Utilities for controlling how rows are positioned in multi-row flex and grid containers.
- [align-items](05-flexbox-and-grid/align-items.md) — *8 utilities*: Utilities for controlling how flex and grid items are positioned along a container's cross axis.
- [align-self](05-flexbox-and-grid/align-self.md) — *9 utilities*: Utilities for controlling how an individual flex or grid item is positioned along its container's cross axis.
- [place-content](05-flexbox-and-grid/place-content.md) — *10 utilities*: Utilities for controlling how content is justified and aligned at the same time.
- [place-items](05-flexbox-and-grid/place-items.md) — *7 utilities*: Utilities for controlling how items are justified and aligned at the same time.
- [place-self](05-flexbox-and-grid/place-self.md) — *7 utilities*: Utilities for controlling how an individual item is justified and aligned at the same time.

## 06. Spacing (`06-spacing/`)

- [padding](06-spacing/padding.md) — *44 utilities*: Utilities for controlling an element's padding.
- [margin](06-spacing/margin.md) — *91 utilities*: Utilities for controlling an element's margin.

## 07. Sizing (`07-sizing/`)

- [width](07-sizing/width.md) — *46 utilities*: Utilities for setting the width of an element.
- [min-width](07-sizing/min-width.md) — *30 utilities*: Utilities for setting the minimum width of an element.
- [max-width](07-sizing/max-width.md) — *31 utilities*: Utilities for setting the maximum width of an element.
- [height](07-sizing/height.md) — *34 utilities*: Utilities for setting the height of an element.
- [min-height](07-sizing/min-height.md) — *18 utilities*: Utilities for setting the minimum height of an element.
- [max-height](07-sizing/max-height.md) — *18 utilities*: Utilities for setting the maximum height of an element.
- [inline-size](07-sizing/inline-size.md) — *30 utilities*: Utilities for setting the inline size of an element.
- [min-inline-size](07-sizing/min-inline-size.md) — *30 utilities*: Utilities for setting the minimum inline size of an element.
- [max-inline-size](07-sizing/max-inline-size.md) — *30 utilities*: Utilities for setting the maximum inline size of an element.
- [block-size](07-sizing/block-size.md) — *18 utilities*: Utilities for setting the block size of an element.
- [min-block-size](07-sizing/min-block-size.md) — *18 utilities*: Utilities for setting the minimum block size of an element.
- [max-block-size](07-sizing/max-block-size.md) — *18 utilities*: Utilities for setting the maximum block size of an element.

## 08. Typography (`08-typography/`)

- [font-family](08-typography/font-family.md) — *5 utilities*: Utilities for controlling the font family of an element.
- [font-size](08-typography/font-size.md) — *15 utilities*: Utilities for controlling the font size of an element.
- [font-smoothing](08-typography/font-smoothing.md) — *2 utilities*: Utilities for controlling the font smoothing of an element.
- [font-style](08-typography/font-style.md) — *2 utilities*: Utilities for controlling the style of text.
- [font-weight](08-typography/font-weight.md) — *11 utilities*: Utilities for controlling the font weight of an element.
- [font-stretch](08-typography/font-stretch.md) — *12 utilities*: Utilities for selecting the width of a font face.
- [font-variant-numeric](08-typography/font-variant-numeric.md) — *9 utilities*: Utilities for controlling the variant of numbers.
- [font-feature-settings](08-typography/font-feature-settings.md) — *2 utilities*: Utilities for controlling advanced typographic features.
- [letter-spacing](08-typography/letter-spacing.md) — *8 utilities*: Utilities for controlling the tracking, or letter spacing, of an element.
- [line-clamp](08-typography/line-clamp.md) — *4 utilities*: Utilities for clamping text to a specific number of lines.
- [line-height](08-typography/line-height.md) — *7 utilities*: Utilities for controlling the leading, or line height, of an element.
- [list-style-image](08-typography/list-style-image.md) — *3 utilities*: Utilities for controlling the marker images for list items.
- [list-style-position](08-typography/list-style-position.md) — *2 utilities*: Utilities for controlling the position of bullets and numbers in lists.
- [list-style-type](08-typography/list-style-type.md) — *5 utilities*: Utilities for controlling the marker style of a list.
- [text-align](08-typography/text-align.md) — *6 utilities*: Utilities for controlling the alignment of text.
- [color](08-typography/color.md) — *293 utilities*: Utilities for controlling the text color of an element.
- [text-decoration-line](08-typography/text-decoration-line.md) — *4 utilities*: Utilities for controlling the decoration of text.
- [text-decoration-color](08-typography/text-decoration-color.md) — *293 utilities*: Utilities for controlling the color of text decorations.
- [text-decoration-style](08-typography/text-decoration-style.md) — *5 utilities*: Utilities for controlling the style of text decorations.
- [text-decoration-thickness](08-typography/text-decoration-thickness.md) — *5 utilities*: Utilities for controlling the thickness of text decorations.
- [text-underline-offset](08-typography/text-underline-offset.md) — *5 utilities*: Utilities for controlling the offset of a text underline.
- [text-transform](08-typography/text-transform.md) — *4 utilities*: Utilities for controlling the capitalization of text.
- [text-overflow](08-typography/text-overflow.md) — *3 utilities*: Utilities for controlling how the text of an element overflows.
- [text-wrap](08-typography/text-wrap.md) — *4 utilities*: Utilities for controlling how text wraps within an element.
- [text-indent](08-typography/text-indent.md) — *6 utilities*: Utilities for controlling the amount of empty space shown before text in a block.
- [tab-size](08-typography/tab-size.md) — *3 utilities*: Utilities for controlling the size of tab characters.
- [vertical-align](08-typography/vertical-align.md) — *10 utilities*: Utilities for controlling the vertical alignment of an inline or table-cell box.
- [white-space](08-typography/white-space.md) — *6 utilities*: Utilities for controlling an element's white-space property.
- [word-break](08-typography/word-break.md) — *3 utilities*: Utilities for controlling word breaks in an element.
- [overflow-wrap](08-typography/overflow-wrap.md) — *3 utilities*: Utilities for controlling line breaks within words in an overflowing element.
- [hyphens](08-typography/hyphens.md) — *3 utilities*: Utilities for controlling how words should be hyphenated.
- [content](08-typography/content.md) — *3 utilities*: Utilities for controlling the content of the before and after pseudo-elements.

## 09. Backgrounds (`09-backgrounds/`)

- [background-attachment](09-backgrounds/background-attachment.md) — *3 utilities*: Utilities for controlling how a background image behaves when scrolling.
- [background-clip](09-backgrounds/background-clip.md) — *4 utilities*: Utilities for controlling the bounding box of an element's background.
- [background-color](09-backgrounds/background-color.md) — *293 utilities*: Utilities for controlling an element's background color.
- [background-image](09-backgrounds/background-image.md) — *34 utilities*: Utilities for controlling an element's background image.
- [background-origin](09-backgrounds/background-origin.md) — *3 utilities*: Utilities for controlling how an element's background is positioned relative to borders, padding, and content.
- [background-position](09-backgrounds/background-position.md) — *11 utilities*: Utilities for controlling the position of an element's background image.
- [background-repeat](09-backgrounds/background-repeat.md) — *6 utilities*: Utilities for controlling the repetition of an element's background image.
- [background-size](09-backgrounds/background-size.md) — *5 utilities*: Utilities for controlling the background size of an element's background image.

## 10. Borders (`10-borders/`)

- [border-radius](10-borders/border-radius.md) — *180 utilities*: Utilities for controlling the border radius of an element.
- [border-width](10-borders/border-width.md) — *54 utilities*: Utilities for controlling the width of an element's borders.
- [border-color](10-borders/border-color.md) — *3516 utilities*: Utilities for controlling the color of an element's borders.
- [border-style](10-borders/border-style.md) — *12 utilities*: Utilities for controlling the style of an element's borders.
- [outline-width](10-borders/outline-width.md) — *4 utilities*: Utilities for controlling the width of an element's outline.
- [outline-color](10-borders/outline-color.md) — *293 utilities*: Utilities for controlling the color of an element's outline.
- [outline-style](10-borders/outline-style.md) — *6 utilities*: Utilities for controlling the style of an element's outline.
- [outline-offset](10-borders/outline-offset.md) — *4 utilities*: Utilities for controlling the offset of an element's outline.

## 11. Effects (`11-effects/`)

- [box-shadow](11-effects/box-shadow.md) — *1189 utilities*: Utilities for controlling the box shadow of an element.
- [text-shadow](11-effects/text-shadow.md) — *300 utilities*: Utilities for controlling the shadow of a text element.
- [opacity](11-effects/opacity.md) — *3 utilities*: Utilities for controlling the opacity of an element.
- [mix-blend-mode](11-effects/mix-blend-mode.md) — *18 utilities*: Utilities for controlling how an element should blend with the background.
- [background-blend-mode](11-effects/background-blend-mode.md) — *16 utilities*: Utilities for controlling how an element's background image should blend with its background color.
- [mask-clip](11-effects/mask-clip.md) — *7 utilities*: Utilities for controlling the bounding box of an element's mask.
- [mask-composite](11-effects/mask-composite.md) — *4 utilities*: Utilities for controlling how multiple masks are combined together.
- [mask-image](11-effects/mask-image.md) — *115 utilities*: Utilities for controlling an element's mask image.
- [mask-mode](11-effects/mask-mode.md) — *3 utilities*: Utilities for controlling an element's mask mode.
- [mask-origin](11-effects/mask-origin.md) — *6 utilities*: Utilities for controlling how an element's mask image is positioned relative to borders, padding, and content.
- [mask-position](11-effects/mask-position.md) — *11 utilities*: Utilities for controlling the position of an element's mask image.
- [mask-repeat](11-effects/mask-repeat.md) — *6 utilities*: Utilities for controlling the repetition of an element's mask image.
- [mask-size](11-effects/mask-size.md) — *5 utilities*: Utilities for controlling the size of an element's mask image.
- [mask-type](11-effects/mask-type.md) — *2 utilities*: Utilities for controlling how an SVG mask is interpreted.

## 12. Filters (`12-filters/`)

- [filter](12-filters/filter.md) — *3 utilities*: Utilities for applying filters to an element.
- [filter: blur()](12-filters/filter-blur.md) — *10 utilities*: Utilities for applying blur filters to an element.
- [filter: brightness()](12-filters/filter-brightness.md) — *3 utilities*: Utilities for applying brightness filters to an element.
- [filter: contrast()](12-filters/filter-contrast.md) — *3 utilities*: Utilities for applying contrast filters to an element.
- [filter: drop-shadow()](12-filters/filter-drop-shadow.md) — *301 utilities*: Utilities for applying drop-shadow filters to an element.
- [filter: grayscale()](12-filters/filter-grayscale.md) — *4 utilities*: Utilities for applying grayscale filters to an element.
- [filter: hue-rotate()](12-filters/filter-hue-rotate.md) — *4 utilities*: Utilities for applying hue-rotate filters to an element.
- [filter: invert()](12-filters/filter-invert.md) — *4 utilities*: Utilities for applying invert filters to an element.
- [filter: saturate()](12-filters/filter-saturate.md) — *3 utilities*: Utilities for applying saturation filters to an element.
- [filter: sepia()](12-filters/filter-sepia.md) — *4 utilities*: Utilities for applying sepia filters to an element.
- [backdrop-filter](12-filters/backdrop-filter.md) — *3 utilities*: Utilities for applying backdrop filters to an element.
- [backdrop-filter: blur()](12-filters/backdrop-filter-blur.md) — *10 utilities*: Utilities for applying backdrop blur filters to an element.
- [backdrop-filter: brightness()](12-filters/backdrop-filter-brightness.md) — *3 utilities*: Utilities for applying backdrop brightness filters to an element.
- [backdrop-filter: contrast()](12-filters/backdrop-filter-contrast.md) — *3 utilities*: Utilities for applying backdrop contrast filters to an element.
- [backdrop-filter: grayscale()](12-filters/backdrop-filter-grayscale.md) — *4 utilities*: Utilities for applying backdrop grayscale filters to an element.
- [backdrop-filter: hue-rotate()](12-filters/backdrop-filter-hue-rotate.md) — *4 utilities*: Utilities for applying backdrop hue-rotate filters to an element.
- [backdrop-filter: invert()](12-filters/backdrop-filter-invert.md) — *4 utilities*: Utilities for applying backdrop invert filters to an element.
- [backdrop-filter: opacity()](12-filters/backdrop-filter-opacity.md) — *3 utilities*: Utilities for applying backdrop opacity filters to an element.
- [backdrop-filter: saturate()](12-filters/backdrop-filter-saturate.md) — *3 utilities*: Utilities for applying backdrop saturation filters to an element.
- [backdrop-filter: sepia()](12-filters/backdrop-filter-sepia.md) — *4 utilities*: Utilities for applying backdrop sepia filters to an element.

## 13. Tables (`13-tables/`)

- [border-collapse](13-tables/border-collapse.md) — *2 utilities*: Utilities for controlling whether table borders should collapse or be separated.
- [border-spacing](13-tables/border-spacing.md) — *12 utilities*: Utilities for controlling the spacing between table borders.
- [table-layout](13-tables/table-layout.md) — *2 utilities*: Utilities for controlling the table layout algorithm.
- [caption-side](13-tables/caption-side.md) — *2 utilities*: Utilities for controlling the alignment of a caption element inside of a table.

## 14. Transitions & Animation (`14-transitions-and-animation/`)

- [transition-property](14-transitions-and-animation/transition-property.md) — *9 utilities*: Utilities for controlling which CSS properties transition.
- [transition-behavior](14-transitions-and-animation/transition-behavior.md) — *2 utilities*: Utilities to control the behavior of CSS transitions.
- [transition-duration](14-transitions-and-animation/transition-duration.md) — *4 utilities*: Utilities for controlling the duration of CSS transitions.
- [transition-timing-function](14-transitions-and-animation/transition-timing-function.md) — *7 utilities*: Utilities for controlling the easing of CSS transitions.
- [transition-delay](14-transitions-and-animation/transition-delay.md) — *3 utilities*: Utilities for controlling the delay of CSS transitions.
- [animation](14-transitions-and-animation/animation.md) — *7 utilities*: Utilities for animating elements with CSS animations.

## 15. Transforms (`15-transforms/`)

- [backface-visibility](15-transforms/backface-visibility.md) — *2 utilities*: Utilities for controlling if an element's backface is visible.
- [perspective](15-transforms/perspective.md) — *8 utilities*: Utilities for controlling an element's perspective when placed in 3D space.
- [perspective-origin](15-transforms/perspective-origin.md) — *11 utilities*: Utilities for controlling an element's perspective origin when placed in 3D space.
- [rotate](15-transforms/rotate.md) — *17 utilities*: Utilities for rotating elements.
- [scale](15-transforms/scale.md) — *18 utilities*: Utilities for scaling elements.
- [skew](15-transforms/skew.md) — *12 utilities*: Utilities for skewing elements with transform.
- [transform](15-transforms/transform.md) — *5 utilities*: Utilities for transforming elements.
- [transform-origin](15-transforms/transform-origin.md) — *11 utilities*: Utilities for specifying the origin for an element's transformations.
- [transform-style](15-transforms/transform-style.md) — *2 utilities*: Utilities for controlling if an elements children are placed in 3D space.
- [translate](15-transforms/translate.md) — *37 utilities*: Utilities for translating elements.
- [zoom](15-transforms/zoom.md) — *3 utilities*: Utilities for scaling elements using zoom.

## 16. Interactivity (`16-interactivity/`)

- [accent-color](16-interactivity/accent-color.md) — *293 utilities*: Utilities for controlling the accented color of a form control.
- [appearance](16-interactivity/appearance.md) — *2 utilities*: Utilities for suppressing native form control styling.
- [caret-color](16-interactivity/caret-color.md) — *293 utilities*: Utilities for controlling the color of the text input cursor.
- [color-scheme](16-interactivity/color-scheme.md) — *6 utilities*: Utilities for controlling the color scheme of an element.
- [cursor](16-interactivity/cursor.md) — *38 utilities*: Utilities for controlling the cursor style when hovering over an element.
- [field-sizing](16-interactivity/field-sizing.md) — *2 utilities*: Utilities for controlling the sizing of form controls.
- [pointer-events](16-interactivity/pointer-events.md) — *2 utilities*: Utilities for controlling whether an element responds to pointer events.
- [resize](16-interactivity/resize.md) — *4 utilities*: Utilities for controlling how an element can be resized.
- [scroll-behavior](16-interactivity/scroll-behavior.md) — *2 utilities*: Utilities for controlling the scroll behavior of an element.
- [scrollbar-color](16-interactivity/scrollbar-color.md) — *586 utilities*: Utilities for controlling the color of an element's scrollbar.
- [scrollbar-width](16-interactivity/scrollbar-width.md) — *3 utilities*: Utilities for controlling the width of an element's scrollbar.
- [scrollbar-gutter](16-interactivity/scrollbar-gutter.md) — *3 utilities*: Utilities for controlling the gutter space reserved for an element's scrollbar.
- [scroll-margin](16-interactivity/scroll-margin.md) — *66 utilities*: Utilities for controlling the scroll offset around items in a snap container.
- [scroll-padding](16-interactivity/scroll-padding.md) — *44 utilities*: Utilities for controlling an element's scroll offset within a snap container.
- [scroll-snap-align](16-interactivity/scroll-snap-align.md) — *4 utilities*: Utilities for controlling the scroll snap alignment of an element.
- [scroll-snap-stop](16-interactivity/scroll-snap-stop.md) — *2 utilities*: Utilities for controlling whether you can skip past possible snap positions.
- [scroll-snap-type](16-interactivity/scroll-snap-type.md) — *6 utilities*: Utilities for controlling how strictly snap points are enforced in a snap container.
- [touch-action](16-interactivity/touch-action.md) — *10 utilities*: Utilities for controlling how an element can be scrolled and zoomed on touchscreens.
- [user-select](16-interactivity/user-select.md) — *4 utilities*: Utilities for controlling whether the user can select text in an element.
- [will-change](16-interactivity/will-change.md) — *6 utilities*: Utilities for optimizing upcoming animations of elements that are expected to change.

## 17. SVG (`17-svg/`)

- [fill](17-svg/fill.md) — *294 utilities*: Utilities for styling the fill of SVG elements.
- [stroke](17-svg/stroke.md) — *294 utilities*: Utilities for styling the stroke of SVG elements.
- [stroke-width](17-svg/stroke-width.md) — *3 utilities*: Utilities for styling the stroke width of SVG elements.

## 18. Accessibility (`18-accessibility/`)

- [forced-color-adjust](18-accessibility/forced-color-adjust.md) — *2 utilities*: Utilities for opting in and out of forced colors.
