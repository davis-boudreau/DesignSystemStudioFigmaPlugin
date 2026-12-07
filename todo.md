# Design System Studio backlog

Reconciled 2026-12-06 against the current source and README. Historical sprint
examples in Documentation/ are design notes, not evidence of shipped features.

## Project audit: 2026-12-06

The core product scope is implemented, but the following correctness work and
native acceptance checks remain before a release candidate. This audit changed
the backlog; it did not apply product fixes or dependency upgrades.

Verification completed:

- `npm test`: 52/52 passed, including build, font checksums/licenses, and Figma simulations.
- `npm run check:ui`: passed, including all 254 role colours, configuration,
  responsive navigation, actual loading of all 17 fonts, and no external preview requests.
- Targeted audit probes reproduced the export, failure-recovery, and rename defects below.
- A calculated check of 80 enabled button state/theme colour pairs found 32 below
  4.5:1. Disabled states were excluded. This is a focused contrast check, not a
  complete accessibility assessment.
- `npm audit --json`: one low-severity development dependency advisory, no
  moderate/high/critical advisories. Installed esbuild: 0.27.7.
- Figma processes are running. No connected document-control session was found;
  native editor acceptance results remain unrecorded.

### Refactoring verification: 2026-12-07

- `npm test`: 55/55 passed after Button extraction, including the 288-case
  lesson matrix, Tailwind compilation and native size/typography simulations.
- Phase 2 `npm test`: 59/59 passed after direct Header/Asset extraction. Added
  checkout-construction guards, all Header visibility/theme combinations, every
  asset, and native Header/icon/image sizing, token bindings and source metadata.
- Phase 3 `npm test`: 63/63 passed after registry/shared-field integration. Added
  every field boundary, generated-control checks, role validation, and the Badge
  extension template. The template is exercised in tests and not enabled by default.
- Phase 4 `npm test`: 70/70 passed. Added versioned project round-trips, legacy
  migration, all 254 label/identity invariants, contextual rename checks, explicit
  selection/deletion, custom labels, invalid snapshots and native variable reuse.
- Phase 5 `npm test`: 75/75 passed. Added recomposition/ID-independent layout,
  measured reading width and probe cleanup, supported button weights, 390px
  responsive snapshots and escaped preview document packaging.
- `npm run check:ui`: passed, including computed preview/CSS/compiled-Tailwind
  comparisons at all three button sizes, direct asset previews, and standalone
  Header menu open/Escape behaviour and container widths of 320px and 900px.
- Phase 4 browser checks also cover renamed Surface, Primary action, Heading and
  Header labels, stable insertion IDs, custom-role source edits in both themes,
  deletion fallback and model-backed variable-generation preferences.
- Phase 5 browser checks pass for the extracted interaction script, measured
  CSS reading width, supported button weights and live hero clamp sizing, in
  addition to the existing 254-role/theme/navigation/configuration checks.
- No connected document-control session was found on recheck. Figma desktop
  acceptance remains pending; A01, A03 and the other open audit items remain.

### Confirmed defects and corrective work

| ID | Priority | Finding | Complete when |
| --- | --- | --- | --- |
| A01 | P1 | Several default button foreground/background pairs have insufficient contrast. | Default enabled states pass the applicable contrast threshold in both themes, with pair-based regression coverage. |
| A02 | Resolved in automated checks | Button lesson/export geometry now shares the configured model. | Regression matrix and compiled Tailwind/browser comparisons pass; native desktop acceptance remains under Priority 1. |
| A03 | P1 | A failed render removes canvas output but leaves variable writes behind. | Failed requests restore existing variable values and remove newly created variables/collections, or provide an explicit, recoverable partial-result contract. |
| A04 | Resolved in automated checks | Role labels are independent of canonical identities and token paths. | Rename/context, migration, custom-role, deletion and variable-reuse regressions pass; native desktop acceptance remains separate. |
| A05 | Resolved for the documented model | Native layout, reading width and supported typography have explicit snapshot rules. | Native/browser regressions cover the supported matrix; desktop acceptance remains separate. |
| A06 | P3 | esbuild 0.27.7 is covered by a low-severity Windows development-server advisory. | Upgrade to a patched version and rerun build/tests/browser/security audit. |
| A07 | Resolved | Obsolete preview integration removed; current source guidance uses Brand palette and Component preview. | Reference websites remain as token/asset provenance. |

P1 means recommended release-blocking correctness work. P2 is follow-up product
correctness/usability. P3 is maintenance. Figma desktop acceptance is an additional
release gate; passing simulations does not complete it.

### A01 — default button contrast

Reproduction: resolve `SITE_BRANDS` + `SITE_DEFAULTS`, then evaluate background
and foreground from `buttonStates()` for Default/Hover/Active/Focus/Selected in
Light and Dark. Examples:

| Pair | Background | Foreground | Calculated ratio |
| --- | --- | --- | --- |
| Light Outline / Default | `#FFFFFF` | `#FFFFFF` | 1.00:1 |
| Light Text action / Default | `#FFFFFF` | `#FFFFFF` | 1.00:1 |
| Dark Success / Default | `#4ADE80` | `#EEF4FC` | 1.58:1 |
| Dark Primary / Active | `#003158` | `#14253A` | 1.17:1 |

`js/theme-defaults.js` derives some foreground roles from a general family
foreground rather than the corresponding component/state foreground. Existing
tests verify the selected default values are rendered, but not whether those
pairs are readable. Keep brand colours intact where possible and correct the
foreground/state aliases. The full contrast-engine UI remains a separate future
feature; fixing unsafe defaults should not wait for it.

Reference: [W3C contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
specifies 4.5:1 for normal text, with a 3:1 large-text exception and inactive-control exceptions.

### A02 — button lesson/export parity

Original reproduction: configure Primary / Medium with radius 16px, horizontal padding
24px, and vertical padding 10px. The recipe/native model records those values,
but the production `.ds-button--primary` lesson still emits 12px padding at the
default spacing unit and a 0.375rem (6px) radius. The Tailwind example still uses
`p-3 rounded-md`.

Implemented 2026-12-07 in `js/components/button.js`: lesson geometry now consumes
the configured style model; exported markup includes the selected icon and label.
Regressions cover 288 variant/state/size/theme combinations and compile all six
states at all three sizes with Tailwind. Chromium compares real preview, lesson
CSS, and compiled Tailwind geometry/font settings for all three sizes. Native
simulations cover configured geometry, icon spacing and typography; desktop
acceptance remains pending. A05's broader renderer limitations remain separate.

### A03 — failure recovery after variable writes

Reproduction: request component insertion with variables enabled and simulate
text creation failure. The request reports an error and leaves zero canvas
objects, but 461 variables and one collection remain in the simulated document.

`js/figma/code.js` writes the palette before calling the renderer.
`js/figma/variable-engine.js` updates existing values directly. Renderer cleanup
removes nodes/pages, not variables. Existing bound content can therefore receive
new colours even when a later render fails. Add a variable-write transaction or
an equivalent recovery mechanism, including failures during variable writes.

### A04 — semantic role identity

Original reproduction: rename Surface to Card surface while retaining its Surfaces group
and sources. The palette is valid. The selected recipe targets `card` instead
of `order`; `styles.order.background` has a fallback HEX with no semantic token,
while the renamed token is assigned to the outer card.

Implemented in phase 4 on 2026-12-07: the editor changes `displayName`, while
canonical `name`, `id`, CSS aliases and Figma token paths remain stable. Project
records and explicit ID-based selection replace DOM-backed palette data and
parallel preview flags. Tests cover all 254 identities, contextual targets in both
themes, custom labels, deletion fallback, legacy migration and native variable
reuse. Earlier legacy data without identities cannot reveal a renamed role's
original meaning; imports establish identity from their canonical `name`.

### A05 — native/browser style parity

Implemented in phase 5: authored `layout` resolves to `nativeLayout` after
composition; the renderer reads direction, fill/fixed/hug sizing, text alignment
and visibility instead of interpreting IDs. Reading width uses a cached native
zero-glyph measurement. Asset buttons use supported Bold 700 or Regular 400 in
both browser and native output. Hero type resolves its clamp at 390px, and compact
native navigation starts closed. README documents supported properties and limits,
including fill-width frames, fixed icons, SVG paint snapshots, visual controls and
the vertically stacked native screens. Automated checks pass; native desktop
acceptance remains a separate release gate.

### A06/A07 — dependency and maintenance

The [esbuild advisory](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr) affects
the Windows development server; the
[0.28.1 release](https://github.com/evanw/esbuild/releases/tag/v0.28.1) patches it.
The current build uses `build()`, not the development server, which limits this
project's exposure. This is a development dependency finding, not evidence of
a vulnerability in the shipped Figma UI.

Phase 5 removed the unreferenced `js/ui/site-preview.js` Basic/Advanced runtime
integration. The reference websites remain for token and asset provenance.
Current instructions use Brand palette and Component preview; historical sprint
notes remain explicitly historical. A06 is still open.

### Product completion decisions

- [ ] Decide on project save/load before broad classroom use. Colours, semantic
  assignments, theme choice, configuration, and selection are session-only;
  startup repopulates supplied defaults. Metadata snapshots exist on inserted
  examples, but there is no UI to restore a complete Studio project from them.
- [x] Add the versioned project model, validated serialization/parsing boundary,
  legacy-palette migration and regression tests (phase 4).
- [ ] If persistence is adopted, add save/load/reset UI and an explicit storage
  policy. Validate imports before replacing the current project; selection is view state.
- [ ] Decide whether to adopt the proposed Global styles name. Foundations is
  still the implemented label; the earlier naming suggestion was not an implemented change.
- [ ] Complete native Figma acceptance below, verify the assigned registration ID,
  and include all new font assets/licenses/catalogue/build scripts in the release.

Remaining order: A01 → A03 → native acceptance → persistence decision
and A06/release packaging. Add regressions for each reproduced defect.

## Architecture simplification proposal: 2026-12-06

Goal: make the app understandable and extensible by its owner using the current
JavaScript/HTML/CSS stack. The detailed proposal and learning route are in
README.md under Architecture review and refactoring plan. There are five phases:
All five phases are implemented: Buttons, Header/Assets, registry/controls,
project state, and preview/test/native-layout cleanup. Remaining audit fixes and
desktop release acceptance are separate workstreams.

- [x] Extract Button construction and resolved styles; make production CSS,
  Tailwind, preview, and native export consume the same geometry (A02).
- [x] Build Header/Asset examples directly, then compose the mini site from the
  reusable parts. Implemented in `js/components/header.js` and `asset.js` on
  2026-12-07. Local recipe medians: Header 80.59 → 3.49ms; icon 77.48 → 1.26ms.
  Retained style entries: Header 1,519 → 14; icon 1,520 → 3. Native desktop
  acceptance remains a separate release check.
- [x] Add a small component registry and a documented component template, with
  ordinary control definitions shared by defaults, form bounds, and validation.
  Implemented 2026-12-07: `components/index.js`, `configuration-fields.js`, build-time
  control markup, and `Documentation/templates/badge.js` with a README walkthrough.
- [x] Introduce a versioned project object and explicit preview selection;
  decouple immutable role IDs from labels without changing existing token names.
  Implemented 2026-12-07 in `project-model.js` and `role-identity.js`. No autosave
  or save/load UI was added; those remain a product decision.
- [x] Make native layout properties explicit in the model, replacing special
  layout decisions based on component IDs. Document renderer capabilities (A05).
- [x] Extract iframe interaction code and Figma test helpers into focused modules.
- [x] Add the Badge extension template and README tutorial using supported model primitives.
- [x] Add JSDoc node/layout hints, a native support matrix and focused snapshot tests.

## Priority 1: Figma desktop release verification

Status: pending. Figma desktop is running, but this Codex session has no connected
tool to operate the native plugin and inspect its document output. Automated
Figma simulations and Chromium UI checks do not complete these checks.

Automated evidence rechecked on 2026-12-06: all 52 tests pass. Regression tests cover the supplied brand ramps,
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

- [ ] Under Design System Studio > Foundations > Brand palette, confirm twelve editable colours:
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
- [ ] Verify DM Sans body text with DM Serif Display/Text headings in Figma.
  Confirm Regular-only heading selection, serif rendering, and the missing-font
  message when a chosen family is unavailable in the editor.

## Current product scope: implemented

These features are available. Remaining corrective work is recorded in A01, A03
and A06 above; native desktop acceptance remains pending.

- [x] Curated 17-family serif/sans-serif font catalogue, including DM Sans and
  DM Serif Display/Text, offline preview font files, complete OFL notices, and
  supported-weight selection. Native fonts are checked before document writes.
- [x] Typography section before Brand palette: shared body/heading fonts, body
  size, type scale, leading, tracking, heading weight, and reading measure across
  component previews, ramp previews, CSS, and native heading/body styles.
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

- [ ] Resolve the remaining release-blocking audit findings A01 and A03 (A02 has automated coverage).
- [ ] Complete Priority 1 and fix any observed native Figma defects.
- [ ] Before registration/publication, use the plugin ID assigned by Figma.
