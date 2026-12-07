# Studio font catalogue

The Typography body and heading pickers contain a curated set of 17 free,
open-source Google Fonts families. Inter remains the default. This is a practical
selection for interface/body text and editorial/display headings, not a popularity ranking.

| Sans-serif | Serif |
| --- | --- |
| DM Sans | DM Serif Display |
| Inter | DM Serif Text |
| Roboto | Merriweather |
| Open Sans | Lora |
| Lato | Source Serif 4 |
| Montserrat | Libre Baskerville |
| Poppins | Noto Serif |
| Source Sans 3 | Playfair Display |
| Noto Sans | |

DM Sans is sans-serif. DM Serif Display and DM Serif Text are serif families.
The two DM serif families have Regular (400) only; choosing either updates the
heading-weight picker to Regular. The other families offer Regular (400) and
Bold (700). Body and heading families can be chosen independently.

## Preview files and licenses

Latin and Latin Extended WOFF2 files are stored in `assets/fonts/<family>/`.
The files are downloaded from Google's versioned `fonts.gstatic.com` URLs without
modification. Each family includes the upstream `OFL.txt`, containing its copyright
notice and SIL Open Font License 1.1. Keep these notices when redistributing fonts.
Other writing systems use the configured fallback stack in the web preview.

`assets/fonts/manifest.json` records source URLs, the Google Fonts repository
commit used for license files, supported weights, Unicode ranges, and SHA-256
checksums. `scripts/build-fonts.mjs` verifies those checksums during every build.

The plugin embeds the selected families' font faces into each preview. There are
no runtime font downloads and the manifest's offline network policy is unchanged.
**Font licenses** below the Typography controls exposes the selected families'
complete notices; all notices are also retained in the built UI bundle.

The standalone `samples/mobile-site.html` loads `assets/fonts/fonts.css` locally.
For a separate website consuming exported CSS, copy `assets/fonts/` and link its
`fonts.css` stylesheet. Selected-role CSS contains font-family tokens; it does not
embed font binaries into Figma metadata or the visible code block.

## Figma fonts

Bundled browser fonts do not install fonts into Figma. Native insertion checks
`listAvailableFontsAsync()` and loads the selected Regular/heading style before
writing variables or creating objects. If a family/style is unavailable in that
editor, the plugin reports the missing font and leaves the document unchanged.
Enable/install the family in Figma or select another available family.

See the official [Figma font-loading API](https://developers.figma.com/docs/plugins/api/properties/figma-loadfontasync/)
and the [Google Fonts source repository](https://github.com/google/fonts).

## Maintain the catalogue

1. Edit `js/font-catalog.js`, including category, upstream folder ID, and real
   Regular/Bold weight support. Use supported native font family/style names.
2. Run `npm run fonts:update` with network access. This refreshes the font files,
   license notices, pinned source information, and checksums from official sources.
3. Run `npm run build`. It generates local `assets/fonts/fonts.css` and the ignored
   `js/ui/font-data.js` used by the UI bundle. Regular builds need no network.
4. Run `npm test` and `npm run check:ui`. The browser check loads every family,
   checks Regular-only selection, and verifies no external preview requests.
5. Reopen the development plugin and inspect native body/heading fonts in Figma.

Use `fontStack()` for category-aware fallback stacks: serif families retain a
serif fallback. Use `previewFontCSS()` only in the browser UI; the native sandbox
must not import the embedded webfont data.
