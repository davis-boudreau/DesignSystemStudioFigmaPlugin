# Design System Studio — Figma color tokens

Create brand ramps, themed semantic variables, and interactive UI samples in Figma.
The supplied basic website and stylesheet are included as a live reference preview.
The right-column toolbar switches between the Basic page and supplied Advanced
Web Design Field Guide. The theme selector sits above that preview. Switching
pages preserves the selected theme and all current semantic color assignments;
each page uses its supplied stylesheet with the same live color overrides.

## Workflow

1. Neutrals (`#7A8188`), Brand 1 / blue (`#004780`), Brand 2 / dark grey (`#495965`),
   and 254 editable semantic roles load automatically. Generation selects the
   126 typical roles by default; 128 advanced roles are optional.
2. Choose **Light (default)** or **Dark** to edit that mode independently.
3. Edit brand colors and review the ramp directly under each color.
   Each ramp is a continuous strip with the step, HEX, RGB, OKLCH, and token name
   beneath every shade. Plugin ramps scroll horizontally to keep labels legible.
4. Expand a semantic category. Assign a site default or any brand shade to each role.
   Its UI sample and the sample site update immediately.
   Under **Advanced roles**, enable **Include advanced roles in Figma output**
   for each category that needs those additional roles. Checkboxes start unchecked.
5. Click **Create in Figma**.

The supplied Light/Dark color values are preserved exactly, including white, page
backgrounds, surfaces, text, borders, actions, status colors, and focus. Additional
roles use defaults chosen to fit that theme. Those defaults are starting points;
the plugin does not certify contrast compliance for every possible color pairing.

The default palette uses the supplied neutral midpoint, blue, and dark grey under
the project names Neutrals, Brand 1, and Brand 2. Additional brand colors can be
added, starting at Brand 3. The original eleven brand references remain available
in the supplied sample theme. Primary and Secondary are semantic roles. These are custom brand colors,
not Tailwind's built-in colors or an exact reproduction of its shade values.
Ramps use an 11-step 50–950 scale with an OKLCH lightness and chroma curve.
The 500 shade preserves the original brand color.

Roles within each category are ordered by importance: core colors and paired
foregrounds/backgrounds first, then hover/focus/active/selected states, with disabled
and supporting roles later. Form labels and core input colors precede validation
and optional states; feedback starts with Danger, then Warning, Success, and Info.
The same ordering is used on generated category sheets.
Within every category, the editor keeps essential roles visible and nests less
frequent states and supporting colors in a closed **Advanced roles** disclosure.
Its count updates when roles are removed. Collapsing it only hides the controls;
the inclusion checkbox determines whether those roles generate Figma objects and
new variables. Live previews retain all roles. New custom roles remain visible,
and invalid included fields automatically open their section. Unselected advanced
roles do not block generation if their assignments are incomplete.

The role catalog covers fifteen categories: Surfaces, Text, Borders and focus,
eight action variants, Links, Form controls, Selection, and Feedback. It includes
hover, active, focus, selected, disabled, readonly, valid, invalid, checked,
unchecked, and indeterminate states. Up to twelve brands and 512 roles are supported.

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
plugin preview. The embedded website has working native forms and disclosures.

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

Install Node.js with npm and open a new terminal:

```sh
npm ci
npm run build
npm test
npm run check:ui
```

Import the root `manifest.json` in Figma desktop under **Plugins > Development**.
After rebuilding, close/reopen the plugin. The build inlines the UI assets, including
the sample HTML/CSS, so it needs no web server or external resources.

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

## Project structure

| Path | Responsibility |
| --- | --- |
| `manifest.json` | Figma entry points, Design editor support, dynamic page access, and offline network policy. |
| `js/figma/code.js` | Opens the iframe, receives generation requests, validates input, and reports progress and results. |
| `js/figma/variable-engine.js` | Indexes local variables for each request and writes color values and Light/Dark aliases. |
| `js/figma/canvas-engine.js` | Loads the canvas font, manages page creation and cleanup, and selects the finished board. |
| `js/figma/canvas-nodes.js` | Shared node creation, Auto Layout, text, and paint binding. |
| `js/figma/brand-board.js`, `category-sheet.js`, `sample-components.js` | Render the palette board, category sheets, and interactive component variants. |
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
