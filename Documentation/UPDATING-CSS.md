# Updating CSS in the Figma plugin

Edit the source files, rebuild the plugin, then close and reopen it in Figma.
Figma loads the generated files in `dist/`, so saving a source file alone does
not update the running plugin.

## 1. Choose the right source file

| What you want to change | Edit this file |
| --- | --- |
| Plugin layout, colour controls, section dropdowns, typography, or spacing | [css/studio.css](../css/studio.css) |
| Plugin headings, instructions, or HTML structure | [ui.html](../ui.html) at the project root |
| Contextual component previews, including forms and checkout | [js/component-recipes.js](../js/component-recipes.js) |
| Everyday mini-site layout, typography, and responsive rules | [samples/mobile-site.css](../samples/mobile-site.css) |
| Mini-site screens, content, and shared native layout/paint model | [js/mobile-site.js](../js/mobile-site.js) |
| Button variants/sizes, contextual state cards, resolved geometry, and CSS/Tailwind lessons | [js/components/button.js](../js/components/button.js) |
| Shared responsive header tree, colours, content and visibility settings | [js/components/header.js](../js/components/header.js) |
| Standalone image/icon cards and the mini-site asset library | [js/components/asset.js](../js/components/asset.js) |
| Reference website button CSS, illustrations, and icon catalogue | [js/studio-assets.js](../js/studio-assets.js) |
| Setting labels, defaults, ranges and dropdown choices | [js/configuration-fields.js](../js/configuration-fields.js) |
| Generated configuration control markup | [js/configuration-markup.js](../js/configuration-markup.js) |
| Shared setting validation, font capability rules and typography CSS | [js/studio-config.js](../js/studio-config.js) |
| Register a component's builder, preview role, title and export checks | [js/components/index.js](../js/components/index.js) |
| Project data, serialization/migration, or selection by stable ID | [js/project-model.js](../js/project-model.js) |
| Canonical role identity versus editable display label | [js/role-identity.js](../js/role-identity.js) |
| Native row/column sizing and responsive typography snapshots | [js/layout-model.js](../js/layout-model.js) |
| Native glyph measurement for reading width | [js/figma/text-metrics.js](../js/figma/text-metrics.js) |
| Preview click/keyboard inspector, menu, bag and form behaviour | [js/preview/interactions.js](../js/preview/interactions.js) |
| Offline iframe packaging and per-preview data | [js/preview/document.js](../js/preview/document.js) |
| Apply shared typography/spacing settings and select the standalone button state | [js/configured-recipes.js](../js/configured-recipes.js) |
| Configuration controls and preview selection | [js/ui/configuration.js](../js/ui/configuration.js) |
| Selected brand and neutral ramp previews | [js/ramp-preview.js](../js/ramp-preview.js) |
| Token aliases, responsive lesson CSS, or Tailwind example generation | [js/css-tokens.js](../js/css-tokens.js) |
| Mapping exports to the Basic/Advanced website token vocabulary | [js/website-token-names.js](../js/website-token-names.js) |
| Button state/role names and CSS/Tailwind state selectors | [js/button-states.js](../js/button-states.js) |
| Supplied default theme colours | [samples/tokens.css](../samples/tokens.css), followed by the extraction step below |

The `<!-- configuration:... -->` markers in `ui.html` expand into ordinary controls
during `npm run build`. Edit the shared fields catalogue to change their values or
bounds. Font grouping, weight choices and licenses remain explicit in the UI code.
See the Badge template and walkthrough in README for adding a component.

Role label edits change `displayName` in the project. Keep canonical `name`, `id`
and token paths unchanged when changing presentation. Recipes use canonical names;
labels can change while existing CSS aliases and Figma variables stay connected.

For native layout, declare `layout` on the builder's nodes. The resolver produces
`nativeLayout` after configuration; do not add ID checks to the renderer. See the
README native support matrix before adding browser-only CSS. Preview interactions
are authored JavaScript and must keep their dependencies inside `initializePreview()`.

The component preview is a separate iframe. Rules in `css/studio.css` style the
plugin around it; they do not style the content inside it. Component recipes
define that content's styles, including `baseCSS` and `checkoutCSS`. Ramp preview
styles are defined inside `brandRampSnippet()` in `js/ramp-preview.js`.

Selected-role snippets show foundation tokens, semantic aliases for both themes,
and the component rules that consume them. Edit the role assignment in the plugin
to change its source; keep aliases faithful to the stored Light/Dark sources.
The optional Tailwind v4 example is separate compiler input. The preview renders
plain CSS, and Figma inserts a mobile card plus editable CSS/Tailwind text snapshots.
Exports reuse website names such as `--primary-500`, `--neutral-500`, `--space-4`,
and `--button-primary-bg`. Check both reference stylesheets when editing the name
mapping. A generated ramp step with a different value must remain an explicit
extension instead of replacing an existing website token with that name.

## 2. Make the change

For example, to adjust the spacing between the editor and preview, update the
existing `.studio-layout` rule in `css/studio.css`:

```css
.studio-layout {
    display: grid;
    grid-template-columns: 480px minmax(0, 1fr);
    gap: 20px;
    align-items: start;
}
```

Keep the existing responsive rules and Figma theme variables when changing the
plugin shell. Values such as `var(--figma-color-bg, #ffffff)` let its appearance
follow Figma's editor theme. The **Edit and preview theme** selector controls the
example's Light/Dark assignments separately.

If the change must also appear in inserted Figma objects, update the shared
recipe's `styles` definitions and check that the native renderer supports it:

- [js/figma/recipe-renderer.js](../js/figma/recipe-renderer.js) renders contextual components.
- [js/figma/brand-board.js](../js/figma/brand-board.js) renders native ramps.

Changing browser CSS alone does not change native Figma layers. The renderer
converts the supported recipe layout and paint properties; it does not parse
arbitrary CSS.

### Updating the mini site

1. Edit `samples/mobile-site.css` for browser layout. It is separate from the
   studio interface stylesheet and consumes the current semantic tokens.
   The header uses a container query at 350px of site width: smaller containers
   show a menu toggle, while wider containers show the four navigation links.
   Menu behaviour and live bag counts are in `componentDocument()` in
   `js/component-recipes.js`. Native export uses the 390px inline-navigation layout.
2. For content or changes that must also appear in Figma, edit the shared tree
   and supported styles in `js/mobile-site.js`. Category examples come from
   `js/component-recipes.js`. Keep all 254 roles inspectable across the 15 groups.
3. Keep the browser site at `inline-size: 100%` with no maximum width so it fills
   the preview pane. The 390px limit applies to native Figma exports. Native cards,
   palette sheets, and CSS panels stack vertically; child containers fill the
   available width. Inline controls and three-column state selectors share a row.
4. Run `npm run build`. Open `samples/mobile-site.html` for the standalone
   default-theme sample. Its generated `mobile-site-tokens.css` supplies token
   values and recipe rules; `mobile-site.css` supplies site layout. Do not edit
   the generated HTML or token stylesheet; the next build replaces both.
5. Run `npm test` and `npm run check:ui`, then reopen the plugin in Figma.
   Check Shop, Checkout, Guide, Assets, all role categories, and 320px/390px layouts.

### Updating reusable assets

The mini site's **Assets** view contains eight button variants, three sizes,
pressed/busy/disabled examples, two SVG illustrations, and six icons. Shop and
Checkout consume the same button assets. Update the catalogue and helpers in
`js/studio-assets.js`; update placement in `js/mobile-site.js`.

Each build extracts the Basic site's concept illustration/menu icon and the
Advanced site's button CSS using `scripts/extract-preview-assets.mjs`. Its
generated `js/reference-assets.js` and `samples/assets/site-concept.svg` must not
be edited directly. Edit the corresponding reference source instead. The build
preserves button behaviour and maps colours to current semantic assignments.
Extra variants and states use the existing Studio token vocabulary. Generated
`mobile-site-tokens.css` includes the mapped button system for the standalone site.

Images use local SVG sources, so previews need no network access. Images have
alternative text; decorative button icons use empty alt text. Native exports
import SVGs as editable vectors at mobile dimensions, preserving aspect ratio.
Their paints are snapshots of the chosen theme; button frame/text paints retain
semantic variable bindings. Browser hover, animation, and form behaviour remain
browser interactions. Native exports retain editable visual assets and CSS.

### Updating configuration controls

1. Add the setting's source default and validation in `js/studio-config.js`.
   Configuration is validated in both UI and sandbox before variables/nodes are written.
2. Add the labelled control to the appropriate section in `ui.html`. Foundation
   controls use `foundation-<key>` IDs; button/header controls use their group name.
   `js/ui/configuration.js` initializes those controls from the shared defaults.
3. Apply structural or paint-model changes in `js/configured-recipes.js`. Keep
   the underlying semantic role assignments as the component colour source.
   Preview/export selection uses `button`, `header`, or `asset` recipe kinds.
4. Add corresponding browser CSS through `configurationCSS()` or shared recipe
   rules. Native rendering consumes the numeric geometry model. Spacing scales
   section padding/gaps; explicit button padding controls retain their pixel values.
5. Verify Light/Dark settings, each preview kind, insertion messages, native
   geometry/bindings, and invalid values. Test Inter/Roboto font loading too.

Changing a button setting selects its variant/state in Components. Header changes
select Layouts → Header. Foundation changes update the current example. Assets
select independently of the Surfaces mini site. Clicking a semantic role returns
to its role preview. UI settings last for the current plugin session; inserted
examples retain a configuration snapshot in `component-recipe` plugin data.

Live plugin assignments are injected into the iframe and exported CSS. The
standalone file reflects supplied defaults at build time. Full exported site
CSS/HTML can exceed Figma's per-entry metadata limit, so large source fields
store a JSON manifest `{version, chunks, prefix}`. Reconstruct them by joining
`prefix + 0` through `prefix + (chunks - 1)` in order. Small fields remain strings.
[Figma plugin-data limit](https://developers.figma.com/docs/plugins/api/properties/nodes-setplugindata/).

### Updating typography

Typography is first inside Foundations, before Brand palette. Controls retain
`foundation-<key>` IDs and share the validated `foundations` configuration.
`typographyCSS()` in `js/studio-config.js` writes `--font-body`, `--font-heading`,
`--font-size-base`, `--type-ratio`, leading, tracking, weight, and reading-measure
tokens. Every component document and `js/ramp-preview.js` reuse those rules.

`js/configured-recipes.js` applies size/hierarchy and heading metadata to the
shared layout model; `js/figma/recipe-renderer.js` uses those styles for native
text. `loadCanvasFont()` loads body Regular and the configured heading font/weight
before document writes. Keep typography rules after sample-specific rules so
fixed sample styles do not override user choices. The mini-site hero and
subheadings consume type-scale variables for responsive sizes.

Fonts are defined in `js/font-catalog.js`, including serif/sans-serif fallback
stacks and real available weights. See [Fonts and licenses](FONTS.md) for the
offline font pack, license notices, update process, and native availability checks.
Regular builds use local files; `npm run fonts:update` is the explicit network
refresh command. Do not edit generated `js/ui/font-data.js` directly.

### When changing supplied default theme colours

After editing the colour variables in `samples/tokens.css`, run this command from
the project root before building:

```powershell
node scripts/extract-site-theme.mjs
```

This regenerates `js/site-theme.json` from six-digit HEX variables in `:root` and
`[data-theme="dark"]`. The reference website stylesheets do not control the current
contextual preview layout.

## 3. Build the plugin

Open a terminal in the project root, where `package.json` and `manifest.json` live.
With Node.js and npm installed, run:

```powershell
npm run build
```

For a fresh checkout, run `npm ci` once first to install the locked dependencies.

The build script produces:

- `dist/ui.html`: the interface with CSS and bundled UI JavaScript embedded.
- `dist/code.js`: the bundled code that runs inside Figma's plugin sandbox.

**Do not edit files in `dist/` directly.** The next build overwrites them.

## 4. Verify the change

For a visual change, run the existing browser check:

```powershell
npm run check:ui
```

This also rebuilds the plugin. It uses locally installed Chrome or Edge and saves
screenshots in `.checks/`. You can set `CHROME_PATH` to another Chromium executable
if the script cannot find your browser.

If you changed recipe logic, token assignments, or Figma rendering, also run:

```powershell
npm test
```

Both checks must finish successfully for their results to count. Inspect the
changed view visually as well; automated checks do not replace Figma verification.

## 5. Reload and check in Figma

1. If the development plugin has not been imported, import the project's root
   `manifest.json` under **Plugins > Development** in Figma desktop.
2. Close the plugin window and reopen the development plugin after the build.
3. Check the changed layout, click selection, dropdowns, and Light/Dark/System modes
   as appropriate. Check the editor theme too if you changed theme-dependent shell styles.
4. If you changed insertion output, insert a new example and inspect its layers,
   spacing, colours, and variable bindings in a disposable Figma file.

Existing canvas examples do not automatically gain new layout or CSS changes.
Insert a new example to verify the updated renderer. Existing variable-bound
colours may update when their variables are rewritten.

## If the change does not appear

- Confirm you edited the source file for the correct area, especially iframe previews.
- Confirm the build succeeded and refreshed `dist/ui.html`.
- Confirm the imported manifest belongs to this project and points to `dist/ui.html`.
- Close and reopen the plugin; an open window continues using its loaded interface.
- If `npm` is not recognised, install Node.js or fix PATH, then open a new terminal.
- If PowerShell blocks `npm.ps1`, use `npm.cmd run build` or `npm.cmd run check:ui`.

Build implementation: [scripts/build.mjs](../scripts/build.mjs).
