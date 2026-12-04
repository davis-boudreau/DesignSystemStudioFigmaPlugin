# Design System Studio backlog

Reconciled 2026-12-03 against the current source and README. Historical sprint
examples in Documentation/ are design notes, not evidence of shipped features.

## Priority 1: Figma desktop release verification

Status: pending. Figma desktop is running, but this Codex session has no connected
tool to operate the native plugin and inspect its document output. Automated
Figma simulations and Chromium UI checks do not complete these checks.

Automated evidence on 2026-12-03: all 49 tests pass. Regression tests cover the supplied brand ramps,
the 24-colour limit, every role's contextual recipes in both themes, and native
insertion validation, theme bindings, and rollback. Chromium checks cover adding
colours, every role's dropdown and visual steps, contextual form/action/status/selection/link examples,
Light/Dark/System theme switching, snippets, insertion requests, and page overflow.
Checkout coverage verifies header/main/footer and all thirteen surface colours
together in Light/Dark, plus native insertion bindings for all thirteen regions.
Ramp coverage includes click selection for every supplied colour, live HEX/name
edits, selection persistence, single-ramp insertion, one-mode fallback, and rollback.
Shipping-card coverage verifies all eight Text roles in both themes, click/keyboard
inspection of current properties, live assignment edits, and native colour bindings.
Address-card coverage verifies all thirteen Border/focus assignments in both
themes, plus card/CSS exports and a separate orange dotted Active annotation.
Token lessons cover actual brand/step aliases, independent theme sources, preserved
site defaults, responsive spacing, and Tailwind v4 examples in UI and canvas exports.
Button coverage checks all eight variants, all six states and eighteen roles per
variant in both themes, disabled-state inspection, native bindings, separate focus
rings, and production CSS/Tailwind state examples.
Export checks verify names against both website stylesheets, complete alias
definitions, and protection of original ramp values from generated-step collisions.
Mini-site tests verify all 254 inspectable roles, 15 categories, unique selectors,
390px native widths, full-width vertical children, and lossless chunked CSS/HTML.
Chromium verifies every role's rendered colour in both themes, Shop/Checkout/Guide
navigation, local bag/checkout actions, selection across categories, theme
persistence, and overflow checks at 320px and 390px.
Responsive-header checks cover inline/compact navigation, expanded state,
Escape/focus return with browser user activation, navigation close-on-selection,
live bag counts, preserved button icons, and the native 390px header layout.
The browser mini site now fills the preview pane without a width cap. Chromium
checks expansion beyond 390px and narrow-screen layouts; native exports retain
the 390px limit. Header role assignments are documented in README.md.

Use a disposable Figma Design file with enough pages for fifteen new categories.
Build with `npm run build`, import the root manifest.json as a development plugin,
and reopen the plugin after rebuilding.

- [ ] Under Brand color tokens > Brand palette, confirm twelve editable colours:
  Neutrals, Brand 1 (blue), Brand 2 (dark grey), White, Accent teal, Accent turquoise,
  Accent orange, Accent blue, Accent green, Accent fuchsia, Accent light blue,
  and Accent yellow. Check each has steps 50, 100, 200, 300, 400, 500, 600, 700,
  800, 900, 950 with HEX, RGB, OKLCH, and token labels; 500 retains the supplied HEX.
- [ ] Click or keyboard-focus a colour name; inspect the ramp in Component preview.
  Insert it and confirm only that ramp appears, with eleven variable-bound shades.
- [ ] Add a custom colour without removing a supplied colour. Confirm its ramp
  is available in every role's Colour ramp and steps dropdown.
- [ ] Click role names in each category and verify contextual previews, Light/Dark/
  System editing, and matching snippets. Insert a form and another component on
  the current page; inspect editable native layers, theme bindings, and plugin data.
- [ ] Inspect all eight roles in Text / Shipping details. Check preview click/keyboard
  properties and confirm the inserted card contains all eight bound text elements.
- [ ] Inspect all thirteen roles in Borders and focus / Checkout address card.
  Insert card + CSS and confirm its code block matches the selected role, the
  Active marker is orange/dotted, and the semantic border remains independently bound.
- [ ] Inspect all six states in each of the eight button categories. Click Background,
  Text, and Border, including for Disabled; insert a state card and verify all
  eighteen bindings, the separate focus ring, and matching CSS/Tailwind lessons.
- [ ] Create the default output: inspect all twelve palette ramps and fifteen
  category pages, with Light/Dark sheets, spacing, and all 126 typical roles.
- [ ] Inspect semantic aliases in both modes and native sample bindings. Verify
  the separate Light/Dark collection fallback in a file limited to one mode.
- [ ] Present a category sheet; check hover/click expansion, theme switching,
  and disabled controls.
- [ ] Change a Light assignment; confirm Dark stays independent, regenerate,
  and confirm variables update without duplicates and prior sheets remain.
- [ ] Enable advanced roles for a category and regenerate; confirm its advanced
  section appears and unchecked categories still generate typical roles only.
- [ ] Disable variable creation; confirm both visual themes still generate.
- [ ] Record the Figma version, file plan/mode limits, results, and any defects
  here before marking desktop verification complete.
- [ ] Insert the Everyday mini site in both themes. Inspect all four screens and
  the expanded 15-category guide, selected CSS and Active annotation. Confirm no
  container exceeds 390px and vertical child containers fill their parent width.
- [ ] Check Assets in the native plugin: inspect eight button variants and three
  sizes, toggles, busy/disabled controls, and both images/six icons. Insert the
  mini site and confirm vectors are editable, theme colours match, and aspect
  ratios remain correct. SVG paints are theme snapshots; buttons bind variables.
- [ ] Check the responsive header at narrow/wide preview widths, menu keyboard
  behaviour, and bag counts. Verify its 390px native layout and theme bindings.
- [ ] Verify the five configuration sections in Figma desktop. Change spacing,
  typography, button geometry/icon/state, and header visibility; insert each
  standalone example and inspect native dimensions, colours, and font rendering.

## Current product scope: implemented

- [x] Five configuration sections: Foundations, Semantic colours, Components →
  Buttons, Assets, and Layouts → Header, with shared validated settings.
- [x] Configurable component spacing/typography, button geometry/icon/state, and
  header content/visibility/breakpoint; separate button, asset, and header exports.
- [x] Everyday / Studio Assets view with eight button variants, three sizes,
  pressed/busy/disabled examples, two local illustrations, and six icons.
- [x] Basic/Advanced reference button system applied to Shop and Checkout;
  local images/icons included as editable native SVGs with mobile sizing.
- [x] Mobile Everyday mini site with Shop, Checkout, and UI Guide; all 254 roles
  across 15 categories, separate site CSS, and a generated standalone sample.
- [x] Mobile native exports: cards, palette/category sheets, and CSS panels stack
  within 390px; full site CSS/HTML retained using chunked metadata where needed.
- [x] HEX/RGB/OKLCH conversion and eleven-step colour ramp generation.
- [x] All eleven supplied brand colours plus Neutrals shown as editable ramps,
  with step details in the plugin and generated Figma palette.
- [x] Responsive editor, horizontal ramps, and room for up to 24 brand colours.
- [x] Collapsible brand/neutral list with a live count out of 24; adding a colour
  or correcting an invalid field opens the list.
- [x] Selected-role contextual previews and collapsed colour-step dropdowns for every role.
- [x] Brief guidance in all fifteen semantic sections; brand/neutral names select
  their current ramp in Component preview on click or keyboard focus.
- [x] Insert only the selected colour ramp, with optional variable bindings.
- [x] All thirteen Border/focus roles in a contextual address card, and card + selected
  CSS exports with separate Active annotations across all fifteen categories.
- [x] Light/Dark/System theme controls, reusable CSS/HTML component recipes, and
  native insertion of the selected example on the current page.
- [x] Figma variable collections, Light/Dark modes, and semantic aliases.
- [x] Per-category Figma pages, native interactive samples, optional advanced roles.
- [x] Automated build, simulated Figma tests, and Chromium UI verification scripts.

## Future scope: not implemented or committed for this release

These items came from the original backlog. Retain them as candidates; the
current release scope is the palette, semantic editor, previews, and Figma output.

- [ ] WCAG contrast engine and contrast results for meaningful foreground/background pairs.
- [ ] Dedicated token inspector and clipboard copy actions.
- [ ] Whole-palette CSS export (selected examples already provide token-based snippets).
- [ ] Whole-palette Tailwind v4 package export (selected examples already provide @theme snippets).
- [ ] High Contrast theme, including defaults, editing, previews, aliases, and samples.

## Release preparation

- [ ] Complete Priority 1 and fix any observed native Figma defects.
- [ ] Before registration/publication, use the plugin ID assigned by Figma.
