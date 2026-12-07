# Design System Studio — Figma color tokens

The configuration has five sections:

| Section | Controls |
| --- | --- |
| Foundations | Typography before Brand palette, brand/neutral ramps, and spacing unit |
| Semantic colours | All 254 colour roles, theme assignments, and advanced-role generation options |
| Components → Buttons | Eight variants, three sizes, radius, horizontal/vertical padding, icon, and six preview states |
| Assets | Individual local illustrations and icons, with standalone preview and vector insertion |
| Layouts → Header | Brand, tagline, navigation/bag visibility, compact menu, and responsive breakpoint |

Changing button or header settings opens its dedicated preview. **Preview button**,
**Preview asset**, and **Preview header** return to those examples at any time.
The insertion action exports the selected example plus CSS on the current page.
The mini site continues to demonstrate the shared settings in context. Semantic
roles remain the source of component colours; component settings control structure
and geometry. Clicking a semantic role returns to its contextual role example.

Foundation spacing/typography settings apply to component previews and individual
inserted examples. Palette/category-sheet generation retains its token-board
formatting. Settings remain available during the open plugin session and are
recorded in each inserted example's recipe metadata.

**Typography** controls body and heading fonts, body size, type scale ratio, body
and heading line heights, letter spacing, heading weight, and reading width.
Changes update the current example and carry through role cards, buttons, the
mini site, headers, asset captions, and brand/neutral ramp previews. Heading fonts
can inherit the body font or use a serif/sans-serif family independently. The
catalogue includes DM Sans, DM Serif Display/Text, and fourteen other open-source
families, with bundled offline preview files. Native examples load
the chosen heading weight/font before creating text.
See [Fonts and licenses](Documentation/FONTS.md) for the complete catalogue,
available weights, source files, and Figma font availability requirements.

Create brand ramps, themed semantic variables, and interactive UI samples in Figma.
The right column previews the selected semantic role in a real component: a receipt
form, checkout, notification preferences, status message, or shipment card. Click a
role name on the left to select it. CSS and HTML snippets are available below the
preview. The original reference websites remain in samples/ for theme extraction.

The Surfaces example is a mobile mini site with Shop, Checkout, and UI Guide views,
a header, main, and footer. Shop uses all thirteen surface roles. The expandable
Guide demonstrates all 254 semantic roles across fifteen categories, including
forms, shipping text, address borders, links, selection, feedback, and all eight
button variants. Click an element to select its token; an orange dotted Active
marker identifies its target. Theme changes preserve the mini site and reveal
the selected role. Add-to-bag and checkout interactions stay local to the preview.

The responsive header includes a home/brand lockup, tagline, and live shopping-bag
count. Narrow previews collapse navigation behind an accessible menu toggle;
wider containers show Shop, Checkout, Guide, and Assets inline. Escape closes
the menu and returns focus to its toggle. Native exports use the 390px header layout.
The browser mini site fills the preview pane without a 390px cap. Its layout
responds to the available width; the 390px limit applies to native Figma objects.

Header navigation, bag, and menu controls use Surface, Text, and Border, with
Focus for keyboard outlines. The brand uses Heading and the tagline uses Text muted.
These controls are independent of the Primary action button tokens. The header
container itself uses Header background.

The **Assets** view adds eight button variants, three sizes, pressed/busy/disabled
examples, two local illustrations, and six icons. Shop and Checkout use the same
button system, adapted from the Basic/Advanced reference sites with live semantic
tokens. Images and icons insert as editable SVG vectors at the selected theme's
colours. Reference artwork/menu icon and button CSS are extracted during builds;
`js/studio-assets.js` owns the reusable catalogue and component helpers.

Site layout lives in `samples/mobile-site.css`, independently of `css/studio.css`.
Build the project and open `samples/mobile-site.html` for a standalone default-theme
copy with separate CSS. The shared `js/mobile-site.js` tree drives both preview
and native insertion. Native insertion includes all screens, assets, and expanded guide
examples as editable layers, followed by the selected CSS lesson.

The Text shipping-details card uses all eight text roles together: Heading, Text,
Text muted, Text subtle, Text inverse, Text disabled, Placeholder, and Text selected.
Click or keyboard-focus a Text/Surfaces role name to preview it. Within either card,
click or keyboard-focus an element to inspect its role, current colour, background,
font size, weight, and line height; click or press Enter to select it. In-card selection keeps live input
values intact. Inserted shipping cards bind all eight text colours to their variables.

The Borders and focus checkout-address card includes all thirteen roles together:
default, subtle, strong, hover, active, focused, selected, disabled, and inverse
borders, plus Focus, the inner/outer focus rings, and Divider. Click a role name
or an element in the preview to inspect its current properties.

All eight action variants (Primary, Secondary, Accent, Destructive, Success,
Warning, Outline, and Text) show six button states together: Default, Hover,
Active, Focus, Selected, and Disabled. Each state binds its background, text,
and border roles, covering all eighteen roles per variant. Click the Background,
Text, or Border controls below a button to inspect that token and place the
Active marker around the button. Disabled buttons remain disabled; their
inspection controls stay available. Preview state labels are demonstrations,
so moving the pointer does not change the selected role.

Button lessons include production CSS selectors and Tailwind state modifiers,
including `:focus-visible` / `focus-visible:`, `[aria-pressed="true"]` / `aria-pressed:`,
and `:disabled` / `disabled:`. Native cards preserve the focus border and focus ring
as separate layers. See [Tailwind state variants](https://tailwindcss.com/docs/hover-focus-and-other-states).

**Insert card + CSS in Figma** exports a grouped learning example: the complete
native card above an editable CSS text block for the selected role, and an orange
dotted Active annotation around the target. Containers are no wider than 390px;
child containers fill their available width. The annotation
is a separate, locked layer and preserves the target's actual semantic stroke.
This export is available for all fifteen categories. The CSS block is a snapshot
of the selected role's current declarations and theme values; the full stylesheet
and HTML are also retained in plugin data (chunked for large site sources).

CSS lessons show **foundation token → semantic alias → component property**.
For example, assigning Brand 1 / 500 to Primary action produces:

```css
:root {
  --primary-500: #004780;
  --button-primary-bg: var(--primary-500);
}
.ds-button--primary { background-color: var(--button-primary-bg); }
```

Exports reuse the Basic/Advanced website vocabulary: `--brand-*`, `--primary-*`,
`--neutral-*`, `--space-*`, and `--button-<variant>-*`, including `.ds-button--<variant>`
production selectors. Current Light/Dark assignments determine their values. Site
defaults use an existing foundation when its value matches, otherwise they remain
literal values on their meaningful role token. Additional roles and generated
steps are explicitly listed as extensions. A generated step never overwrites a
differently valued original website step. Examples reuse `--space-unit: 4px` and
`--space-4` / `--space-6` for mobile-first spacing at 40rem. Native Figma
cards use mobile widths; their CSS explains responsive behaviour.

The **Tailwind v4 example** disclosure provides separate build input with the same
tokens, `@theme inline`, and matching utility examples. It requires a Tailwind build;
the plugin's live preview uses plain CSS and has no Tailwind runtime dependency.
The exported CSS panel and stored full stylesheet both use website token names.
The panel also includes this optional Tailwind example. These custom
brand shades follow the 50–950 convention and preserve the palette's actual values.
See [Tailwind theme aliases](https://tailwindcss.com/docs/theme#referencing-other-variables)
and [mobile-first responsive design](https://tailwindcss.com/docs/responsive-design).

## Workflow

1. Neutrals (`#7A8188`) and all eleven supplied brand colours load automatically:
   Brand 1 / blue, Brand 2 / dark grey, White, and eight accents. Each has a full
   editable ramp under **Brand palette**. The 254 semantic roles also load. Generation selects the
   126 typical roles by default; 128 advanced roles are optional.
2. Choose **Light (default)**, **Dark**, or **System (OS theme)**. System follows
   the OS preference and edits the corresponding Light or Dark assignments.
3. Click a brand or neutral colour name to show its current ramp in **Component
   preview**. The editable colours are in a collapsed **Brand colours (12/24)**
   section with a live count. Adding a colour opens it; invalid fields also open
   it for correction. Keyboard focus also selects a colour. Selection stays
   visible when the pointer leaves, and editing the colour or name updates the ramp.
   The preview shows all eleven steps plus scrollable HEX, RGB, OKLCH, and token details.
4. Expand a semantic category and click a role name. Its contextual example appears
   on the right. Every role has a closed **Colour ramp and steps** dropdown: open
   it and choose a site default or any brand's 50–950 shade. The preview and snippets
   update immediately.
   Under **Advanced roles**, enable **Include advanced roles in Figma output**
   for each category that needs those additional roles. Checkboxes start unchecked.
5. Click **Insert ramp in Figma** or **Insert card + CSS in Figma** to insert the
   current preview on the current page. A ramp inserts only its eleven shades and matching variables;
   unfinished semantic assignments do not block ramp insertion. **Create in Figma**
   generates the full palette/category sheets.

The supplied Light/Dark color values are preserved exactly, including white, page
backgrounds, surfaces, text, borders, actions, status colors, and focus. Additional
roles use defaults chosen to fit that theme. Those defaults are starting points;
the plugin does not certify contrast compliance for every possible color pairing.

The default palette uses the supplied neutral midpoint, blue, and dark grey under
the project names Neutrals, Brand 1, and Brand 2, followed by White and all eight
named accents: teal, turquoise, orange, blue, green, fuchsia, light blue, and yellow.
All twelve colours have ramps and are included in Figma output. **Add color** adds
custom colours alongside them (starting at Brand 3), up to 24 colours in total.
Primary and Secondary are semantic roles. These are custom brand colors,
not Tailwind's built-in colors or an exact reproduction of its shade values.
Ramps use an 11-step 50–950 scale with an OKLCH lightness and chroma curve.
The 500 shade preserves the original brand color.
White remains white at steps 50 through 500; its darker steps form a grey ramp.

Roles within each category are ordered by importance: core colors and paired
foregrounds/backgrounds first, then hover/focus/active/selected states, with disabled
and supporting roles later. Form labels and core input colors precede validation
and optional states; feedback starts with Danger, then Warning, Success, and Info.
The same ordering is used on generated category sheets.
Within every category, the editor keeps essential roles visible and nests less
frequent states and supporting colors in a closed **Advanced roles** disclosure.
Each of the fifteen categories starts with a brief guide to its purpose.
Its count updates when roles are removed. Collapsing it only hides the controls;
the inclusion checkbox determines whether those roles generate Figma objects and
new variables. Live previews retain all roles. New custom roles remain visible,
and invalid included fields automatically open their section. Unselected advanced
roles do not block generation if their assignments are incomplete.

The role catalog covers fifteen categories: Surfaces, Text, Borders and focus,
eight action variants, Links, Form controls, Selection, and Feedback. It includes
hover, active, focus, selected, disabled, readonly, valid, invalid, checked,
unchecked, and indeterminate states. Up to 24 brands and 512 roles are supported.

## Figma output

- A brand palette and its eleven-shade ramps on the current page.
- A new **Figma page for each semantic category**, such as `My Project / Surfaces`.
- Side-by-side **Light and Dark** sheets on every category page.
- A practical context for each category, such as checkout surfaces, billing
  actions, and shipment links. Each sample names the CSS property it illustrates.
- All generated palette and category sheets default to **1280px wide**. Cards,
  eleven-shade ramps, and interactive samples scale to fit that width.
- A native UI example for **every selected role in each theme**: cards, actions, inputs,
  links, selection controls, and notifications.
- Labeled **Roles / Typical** and optional **Roles / Advanced** sections, with
  a visible section heading and role count. Cards use `Role / Surface`, etc.
- Interactive component variants behind the samples. Their definitions are placed
  to the right of the sheets and named after the corresponding role and theme.

Layer labels describe purpose instead of copying their text contents: **Section
header**, **Category heading**, **Token details**, **HEX value**, **Token name**,
**Source reference**, and **Sample / Surface**. Component sets follow
`Samples / Category / Role / Theme`; variants keep `State=Default` and
`State=Expanded`, with consistent **Title**, **Body**, and **Interaction hint**
children so overrides can survive variant changes.

Open a category page, select its Light frame, and use Figma **Present** to try
hover/click expansion and the theme-switch link. Disabled examples remain disabled.
Applicable default controls use their assigned hover color in the expanded variant.
Figma inputs are visual component samples; editable text entry works in the live
plugin preview. Contextual form previews have real HTML inputs and checkboxes.

Selected examples use stored recipes in `js/component-recipes.js`. The browser
renders the recipe as HTML/CSS; `js/figma/recipe-renderer.js` converts the same layout
and paint definitions to editable Auto Layout frames and text. Inserted examples
store their recipe identity, CSS, and HTML in plugin data, and bind their colours
to the selected theme's variables when variable creation is enabled. Native inputs
are visual samples. This conversion supports the stored recipe schema, not arbitrary
CSS pasted from external sources. Full category sheets retain their interactive variants.

With variable creation enabled, the collection uses **Light and Dark modes**:

If the file allows only one mode, generation automatically uses two collections:
the palette's collection for Light and `<palette name> / Dark` for Dark. Each
has one mode and its own raw colors and semantic aliases. Sheets and interactive
samples bind to the correct theme's collection. Existing collections are reused
on later runs; a failed mode-creation attempt does not require deleting its collection.

- Brand shades: `color/primary/50` through `color/primary/950` (brand names vary).
- Preserved site colors: `color/site/004780`, etc., shared by all roles using that color.
- Semantic aliases: `color/semantic/surface`, `color/semantic/primary-action`, etc.

Raw brand colors and site reference colors are stable in both modes. Each semantic
variable independently aliases its Light and Dark sources. Sample fills, text,
borders, and indicators bind to these variables; each sheet explicitly selects
its theme mode. Without variables, both themes still generate with resolved colors.

Site defaults may use colors absent from the generated ramps, so they are stored
as separate foundation variables to preserve the original HEX values. Users can
replace those assignments with brand ramp shades in either theme.

Every run adds new sheets/pages, preserving previous canvas work. Matching
variables are updated without duplicates. Existing bound fills follow those
updates; old text labels are generation snapshots. Failed canvas/prototype
generation removes the partially generated canvas output. Variable writes already
completed remain in the collection. Figma enforces a page limit on Starter team
files, which can prevent generation of the full category set.
[Figma's page creation API](https://developers.figma.com/docs/plugins/api/properties/figma-createpage/).
Unselecting advanced roles excludes them from subsequent generation; it does not
delete roles or variables generated in earlier runs.

## Build and verify

For styling changes, follow [Updating CSS in the Figma plugin](Documentation/UPDATING-CSS.md).

Install Node.js with npm and open a new terminal:

```sh
npm ci
npm run build
npm test
npm run check:ui
```

Import the root `manifest.json` in Figma desktop under **Plugins > Development**.
After rebuilding, close/reopen the plugin. The build inlines the UI assets, including
the component preview HTML/CSS, so it needs no web server or external resources.

`npm test` simulates Figma variables, pages, component instances, prototype reactions,
rollback, layout sizing, and UI behavior. `npm run check:ui` uses a locally installed
Chromium browser (or `CHROME_PATH`) to check the actual HTML, theme switching, and
interactive samples. Browser artifacts stay in ignored `.checks/`.

Figma desktop verification is still required:

1. Generate the default palette and inspect all fifteen category pages.
2. Confirm both sheets have correctly spaced native samples and theme bindings.
3. Present a sheet, hover/click a sample, and switch themes.
4. Change a Light assignment, confirm Dark remains independent, and regenerate.
5. Inspect the alias sources in both variable modes.
6. Disable variable creation and confirm both visual themes still generate.
7. Add a thirteenth colour, choose its step from a role dropdown, and verify the
   contextual preview in Light, Dark, and System modes. Insert the selected example
   on the current page and inspect its native layers and theme bindings.

## Architecture review and refactoring plan

Reviewed 2026-12-06 with the goal of making the Studio easier to learn and extend.
All five refactoring phases below are implemented. The optional folder grouping
illustrates responsibilities; moving every file is not required. The existing
JavaScript, HTML, CSS, Node tests, and esbuild setup can support this approach.

### What to preserve

- Pure colour/ramp/palette functions, separate from browser and Figma APIs.
- A shared component description used by browser previews and native insertion.
- Small data catalogues, such as fonts and button states.
- Offline assets, verified font files, and the existing regression/browser checks.

### Architecture findings and progress

| Area | Current obstacle | Recommended change |
| --- | --- | --- |
| Component construction | Button/Header/Asset builders and preview interactions are extracted; contextual category recipes remain in the coordinator. | Use the registry/template for new components. |
| Independent examples | Resolved in phase 2: Header/Asset examples now build directly. | Reuse their builders when composing the mini site. |
| Settings | Resolved in phase 3: defaults, controls, choices and bounds share one catalogue. | Keep font capabilities and asset pickers explicit. |
| App state | Resolved in phase 4: project records own palette/settings values; selection uses stable IDs. | Keep DOM references in UI rows and derived preview/runtime state outside the serializable project. |
| Export consistency | Shared button geometry, reading measure and supported typography have regression coverage. | Follow the native snapshot policy below when adding a CSS capability. |
| Native layout | Resolved `nativeLayout` declares direction, sizing, visibility and text alignment. | Put component-specific choices in builders; keep the native renderer independent of IDs. |
| Role naming | Resolved in phase 4: display labels are independent of canonical names and IDs. | Preserve existing token paths when changing labels; use canonical names for recipe lookup. |
| Tests | Shared Figma helpers are extracted; component/configuration/project/native-layout tests have focused files. | Reuse `test-support/figma-mock.mjs` for insertion checks. |

A model here means a plain JavaScript object describing text, structure, layout,
resolved styles, and semantic colour references. It is the agreed input to the
output functions. Browser CSS and native Figma do not support identical features;
maintain a short list of supported model properties and expected differences.

### Optional module grouping

```text
js/
  data/          Role, font, and asset catalogues
  core/          Project data, validation, tokens, shared model helpers
  components/    Button, header, form, badge, and other component definitions
  renderers/     HTML, CSS, Tailwind, and native Figma model readers
  ui/            Configuration panels, selection, preview, and messaging
  figma/         Plugin entry point, fonts, variables, and safe document writes
```

Keep those groups small. Move existing files as they are extracted, with working
imports at each stage. A folder reorganisation alone does not simplify behaviour.

```mermaid
flowchart LR
    Settings["Settings + semantic tokens"] --> Component["Selected component model"]
    Component --> Browser["Browser preview"]
    Component --> CSS["CSS + Tailwind lessons"]
    Component --> Figma["Editable Figma objects"]
    Components["Reusable components"] --> Site["Mini-site composition"]
    Site --> Component
```

### Make a new component a small task

The working template is [Documentation/templates/badge.js](Documentation/templates/badge.js).
It is an extension example and is not enabled in the shipped UI.

1. Copy it to `js/components/badge.js`. Change its model and semantic roles there.
2. In `js/configuration-fields.js`, import `BADGE_FIELDS` from `./components/badge.js`
   and add `...BADGE_FIELDS` to `CONFIGURATION_FIELDS`. Defaults, input bounds,
   choice validation and UI event reading then use those definitions.
3. In `js/components/index.js`, import `BADGE_COMPONENT` from `./badge.js` and add
   it to `COMPONENTS`. Its builder, preview role, title, settings group, and role
   validation now participate in the existing preview/export pipeline.
4. Add the following inside the Components section of `ui.html`:

```html
<h2>Badge</h2>
<div class="settings-grid"><!-- configuration:badge --></div>
<button id="preview-badge" type="button">Preview badge</button>
```

Run `npm test` and `npm run check:ui`, then reopen the plugin in Figma and insert
the example. `test/configuration.test.mjs` exercises this template's registration,
defaults, validation, generated control, semantic paints, and both-theme model
output without changing the dispatcher. Add a focused native insertion check for
your new component. Registered examples do not automatically become new mini-site
screens or guide categories; compose them in `mobile-site.js` when wanted.

The registry's model contract is `{tree, styles, target, property}`. Every tree
node has `{id, tag, text, attributes, children}`; styles use supported fields such
as `background`, `color`, `border`, `padding`, `radius`, and `size`. Semantic paints
come from `colors.color(roleName, theme)`. A builder returns fresh objects each
time; common spacing/typography is applied afterwards. Button examples add state
and inspector mappings for their lessons. A new native capability still needs a
renderer change and a test; the app does not parse arbitrary CSS into Figma objects.

An ordinary setting definition can remain readable:

```js
const radius = {
    group: "badge",
    key: "radius",
    panel: "badge",
    label: "Badge radius (px)",
    type: "number",
    default: 8,
    min: 0,
    max: 32,
    step: 1
};
```

Use this same definition for the control's initial value and bounds and for
validation. `type` supports number, select, text and checkbox. Select choices are
`[value, label]` pairs; text fields have `maxLength`. `step` specifies UI increments;
numeric validation checks finite values and bounds. Font grouping, available
weights and licenses remain explicit UI rules. The build expands configuration
markers into real controls in `dist/ui.html` and rejects missing/duplicate panels.
Edit the catalogue and source template, then rebuild; do not edit generated controls.

### Measured optimisation opportunity

A local Node benchmark on 2026-12-06 used the supplied palette, three warmups,
and 12 measured recipe builds per case:

| Recipe | Median build time | Output nodes | Retained style entries |
| --- | --- | --- | --- |
| Button | 1.2 ms | 11 | 59 |
| Header | 97.2 ms | 17 | 1,519 |
| Heart icon | 78.1 ms | 3 | 1,520 |
| Full mini site | 93.0 ms | 1,243 | 1,519 |

These are local model-generation measurements, not browser/Figma latency claims.
Phase 2 below addresses the standalone Header/Asset overhead. Further optimisation
should separate selected-role inspection from full model construction and update
only affected preview data. Keep the existing foundation/ramp cache. Add broader
caching only after the builders have clear inputs and avoid mutating shared data.

### Refactoring progress — five phases

There are **five refactoring phases**. Correctness fixes from the audit are a
separate workstream; the earlier six-step list included that work as its first
item. All five refactoring phases are implemented. Release acceptance and the
remaining corrective audit work are tracked separately in `todo.md`.

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Button builder, shared geometry, CSS/Tailwind lesson parity | Implemented 2026-12-07 |
| 2 | Direct Header/Asset builders, reused by the mini site | Implemented 2026-12-07 |
| 3 | Small component registry, shared ordinary control definitions, component template | Implemented 2026-12-07 |
| 4 | Versioned project state, explicit selection, stable role identities | Implemented 2026-12-07 |
| 5 | Preview interaction module, test helpers, explicit native layout support, legacy cleanup | Implemented 2026-12-07 |

**Phase 1:** `js/components/button.js` owns the variant/size catalogue, six-state
card builder, semantic inspector mappings, resolved geometry, and production
CSS/Tailwind lesson. Start a button change there: `createButtonTree()` controls
structure, `styleButtonRecipe()` controls semantic roles/context,
`resolveButtonGeometry()` resolves sizing, and `buttonLesson()` generates output.

**Phase 2:** `js/components/header.js` builds the responsive header and owns its
content/visibility controls. `js/components/asset.js` builds a single image/icon
card, its standalone example, and the mini-site asset library. `mobile-site.js`
composes these builders; standalone Header/Asset examples call them directly.
They no longer construct the full checkout or semantic guide. Common typography
and spacing are applied after construction, including the standalone asset frame
and caption. Preview/export IDs, token names, selection, and native 390px sizing
are preserved. The legacy `family: "site"` value still selects the shared mobile
CSS layout; `kind` selects the direct builder.

**Phase 3:** `js/components/index.js` is the shared registry used by preview
selection, component construction, native titles and request validation.
`js/configuration-fields.js` supplies all 24 setting definitions;
`studio-config.js` validates them, `configuration-markup.js` generates their
HTML during the build, and `ui/configuration.js` reads the controls. Special font
behaviour stays explicit. Existing IDs, defaults and token names are preserved.
The Badge template above demonstrates the extension path.

**Phase 4:** `js/project-model.js` owns a version-1 project with palette records,
configuration, selected asset, theme preference, variable-generation preference
and advanced-role inclusion. UI rows reference these records; input events edit
the records, and `projectPalette()` adapts them to the existing rendering/export
API. The foundation cache still avoids rebuilding ramps for role edits.

`view.selection` is one explicit value: `{type: "role", roleId, exampleKind}`,
`{type: "brand", brandId}`, or `{type: "none"}`. Named selection functions validate
targets and component compatibility; `reconcileSelection()` chooses a valid role
after deletion. The iframe preview, request status, and revision counter remain
ephemeral UI state, separate from saved project data.

Role records have an immutable canonical `name` and `id`, plus an editable
`displayName`. For example, Surface can display as Card surface while retaining
`id: "color.semantic.surface"`, CSS `--surface`, and Figma
`color/semantic/surface`. Recipes still look up the canonical name. Display labels
appear in the editor, inspector, category headings and selected-export metadata;
they may share text without changing identity lookup. Custom roles likewise keep
their initial canonical token after relabeling. Brand IDs keep ramp selection
stable; brand token paths continue to follow brand names as before.

```js
import { createProject, projectPalette, serializeProject, parseProject }
    from "./js/project-model.js";

const project = createProject();
const surface = project.palette.semantics.find(role => role.id === "color.semantic.surface");
surface.displayName = "Card surface";
const paletteInput = projectPalette(project);
const restored = parseProject(serializeProject(project));
```

`serializeProject()` validates the complete draft before producing JSON;
`parseProject()`/`loadProject()` return fresh validated objects, migrate
unversioned palette inputs and reject unsupported versions. Legacy `name` values
establish canonical identity; use `displayName` for label-only changes. Old data
without an original identity cannot reveal which built-in role a past rename
replaced. No autosave, import/export buttons, or automatic document storage is
included. These helpers provide the boundary for a later save/load feature.

**Phase 5:** `js/preview/interactions.js` owns the iframe's click/keyboard
inspection, Active marker, navigation, menu, bag, form and asset interactions.
`js/preview/document.js` packages that authored function and escaped per-preview
data into offline HTML. `componentDocument` remains re-exported from the recipe
coordinator for compatibility. Keep iframe dependencies inside that function;
the build serializes it into the preview without fetching external scripts.

`js/layout-model.js` resolves authored `layout` declarations into `nativeLayout`
after composition and configuration. Resolution repeats safely when a component
is embedded or gains children. `recipe-renderer.js` consumes those properties;
it no longer infers header/proxy-row layout from component IDs. Shared Figma
mocks, traversal and stored-source readers live in `test-support/figma-mock.mjs`.
The unreferenced `js/ui/site-preview.js` integration was removed. The Basic and
Advanced reference websites remain as token/asset provenance.

### Native model support and snapshot policy

The root node is `card`, matching the shared preview frame. Builders may declare
`layout: {direction: "row", sizing: "fill"}` or fixed/hug widths; resolved
`nativeLayout` is renderer output. JSDoc types in `layout-model.js` describe these
properties. IDs remain selectors and inspection targets, not layout commands.

| Capability | Native behaviour | Browser behaviour / limit |
| --- | --- | --- |
| Width and flow | 390px root; fill-width frames, declared row/column flow, 24px icon/check widths, fixed counters and hug tool groups | Fluid preview; icons stay bounded and browser checkbox inputs are 20px |
| Header breakpoint | Menu/navigation visibility resolves at 390px; compact menu starts closed | Container-responsive menu opens on click and closes on Escape |
| Reading measure | Text width is capped by `ch × measured zero-glyph width`, cached per font/size; containing frames still fill width | Paragraph `max-inline-size` uses CSS `ch` |
| Asset button weight | Bold 700 when the selected family supplies it; Regular 400 for regular-only families | Uses the same `--button-font-weight`; reference website source is retained |
| Contextual state buttons | Regular body weight and configured geometry; icon and label inherit typography | Same selected-state geometry and font settings |
| Hero typography | Resolves the declared clamp at a 390px viewport snapshot | Retains fluid clamp at the browser's actual viewport |
| Paints and focus | Semantic paints keep variable bindings; focus and orange Active annotations remain separate | Real CSS states and click inspection |
| SVGs and controls | Editable SVG vectors use theme paint snapshots; inputs/buttons are visual samples | Live form, navigation and asset interactions |

Only supported model properties are translated. The app does not parse arbitrary
CSS, browser grid, shadows or pseudo-elements into native layers. All four
mini-site screens stack in the native export; the browser navigates between them.
Native text measurement uses the font available in the Figma file, so matching
font installation remains required. Temporary measurement nodes are removed.
The [Figma text sizing API](https://developers.figma.com/docs/plugins/api/properties/TextNode-textautoresize/)
defines the measurement behaviour. Simulated insertion and browser checks do not
replace final Figma desktop acceptance.

A local before/after measurement on 2026-12-07 used four warmups and twelve
measured builds per example with the supplied palette:

| Example | Before median | After median | Retained styles before → after |
| --- | --- | --- | --- |
| Header | 80.59 ms | 3.49 ms | 1,519 → 14 |
| Heart icon | 77.48 ms | 1.26 ms | 1,520 → 3 |

These are local recipe-generation measurements. They do not measure browser
rendering or Figma insertion time. Default Header, Asset, and full-site trees and
existing styles were compared in both themes before and after extraction.

Run `npm test` and `npm run check:ui` after a change, then reopen the plugin in
Figma. Tests cover all Header visibility combinations and every asset, native
controls/metadata, responsive menus, and compiled Tailwind button geometry.
Tailwind's compiler remains a development dependency; the plugin runs offline.
Native desktop acceptance and audit items such as contrast and failed-write
recovery remain separate checks in `todo.md`.

Use descriptive function names, consistent formatting, and comments about purpose.
JSDoc types can describe the shared objects while keeping JavaScript source; see
the [official JSDoc type reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html).
Gradual editor checks can start with pure modules; a language/framework migration
is not required to follow this plan.

### Learning route through the current code

1. Read `js/font-catalog.js` and `js/button-states.js`: small catalogues and named exports.
2. Read `js/configuration-fields.js`, then `js/studio-config.js` for validation and typography.
3. Follow `js/palette-model.js`: how named colours become semantic assignments.
4. Read `js/components/index.js` and its Button/Header/Asset builders; follow their calls from `js/component-recipes.js` and `js/mobile-site.js`.
5. Compare its browser result with `js/figma/recipe-renderer.js` and its supported styles.
6. Read `js/ui/configuration.js`, then the selection/message handlers in `js/ui/app.js`.
7. Use `Documentation/UPDATING-CSS.md` and `Documentation/FONTS.md` for edit/build/reload steps.

Keep **authored source**, **reference websites**, **downloaded licensed assets**,
and **generated output** clearly identified. In particular, builds overwrite
`dist/`, `js/ui/font-data.js`, `js/reference-assets.js`, the generated mini-site
HTML/token sheet, and the generated font stylesheet. Edit their source inputs.
The [MDN module guide](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)
is a useful companion for understanding the existing import/export structure.

## Project structure

| Path | Responsibility |
| --- | --- |
| `manifest.json` | Figma entry points, Design editor support, dynamic page access, and offline network policy. |
| `js/figma/code.js` | Opens the iframe, receives generation requests, validates input, and reports progress and results. |
| `js/figma/variable-engine.js` | Indexes local variables for each request and writes color values and Light/Dark aliases. |
| `js/figma/canvas-engine.js` | Loads the canvas font, manages page creation and cleanup, and selects the finished board. |
| `js/figma/canvas-nodes.js` | Shared node creation, Auto Layout, text, and paint binding. |
| `js/figma/brand-board.js`, `category-sheet.js`, `sample-components.js` | Render the palette board, category sheets, and interactive component variants. |
| `js/component-recipes.js`, `js/figma/recipe-renderer.js` | Store reusable contextual examples and render their HTML/CSS or native Figma layers. |
| `js/components/button.js` | Button catalogue, contextual state cards, shared geometry, semantic inspection, and CSS/Tailwind lessons. |
| `js/components/header.js`, `js/components/asset.js` | Direct Header/Asset builders, shared header settings, and mini-site asset library composition. |
| `js/components/index.js` | Component registration, preview role/title, builder dispatch and native request checks. |
| `js/configuration-fields.js`, `js/configuration-markup.js`, `js/studio-config.js` | Shared control/default/range definitions, generated control HTML and validated settings. |
| `js/project-model.js`, `js/role-identity.js` | Versioned project records, migration/serialization, stable role labels and explicit selection. |
| `js/layout-model.js`, `js/figma/text-metrics.js` | Resolved native sizing/flow, responsive typography snapshots and measured reading widths. |
| `js/preview/` | Authored iframe interactions and offline preview document packaging. |
| `test-support/figma-mock.mjs` | Shared Figma mock, node traversal and chunked-source test readers. |
| `js/ui/`, `ui.html`, `css/studio.css` | Form state, editor markup and styles, browser previews, and iframe messaging. |
| `js/palette-model.js`, `ramp-generator.js`, `color-engine.js` | Validate palette inputs, resolve semantic assignments, and generate ramps without document access. |
| `js/semantic-roles.js`, `theme-defaults.js`, `sample-spec.js` | Define role defaults and sample appearance for both runtimes. |
| `samples/`, `scripts/`, `test/` | Reference pages and CSS, asset generation, and verification. |

Start with `js/figma/code.js` to follow a **Create in Figma** request. The browser
and Figma sandbox share palette logic. The sandbox validates its own copy of each
request before touching the document. The manifest enables dynamic page access.
The runtime loads each generated page with `PageNode.loadAsync()` and reparents
new nodes into it while the editor stays on the user's page. Figma injects the
built HTML as `__html__`, and the iframe exchanges request and status objects
with the sandbox through the Plugin UI API.
[Dynamic page access](https://developers.figma.com/docs/plugins/migrating-to-dynamic-loading/).
[Figma UI API](https://developers.figma.com/docs/plugins/api/figma-ui/).

`PaletteVariables` owns the collection and variable indexes for one generation
request. `SampleColors` indexes semantic roles once per resolved palette and is
shared by the browser and sandbox. Renderers are functions that compose native
nodes or DOM elements using that data.

Run `node scripts/extract-site-theme.mjs` to regenerate `js/site-theme.json`
when the reference CSS changes. `Documentation/` contains historical sprint notes
whose file paths and examples may describe older versions. Register or publish
with the ID Figma assigns to the plugin.
