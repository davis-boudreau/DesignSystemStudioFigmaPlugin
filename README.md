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
