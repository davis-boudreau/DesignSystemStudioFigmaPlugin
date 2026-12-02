# Sprint 1: Final Manifest

[`manifest.json`](./manifest.json)

This version is configured for:

- Figma Desktop
- Figma Web
- Sprint 1 UI
- Future Sprint 2 Variables
- Future Semantic Tokens
- Future Theme Modes
- Community Publishing Readiness

```json
{
  "name": "Design System Studio",
  "id": "com.dsstudio.figmaplugin",
  "api": "1.0.0",

  "editorType": [
    "figma"
  ],

  "main": "code.js",

  "ui": "ui.html",

  "documentAccess": "dynamic-page",

  "networkAccess": {
    "allowedDomains": []
  },

  "permissions": [],

  "enableProposedApi": false,

  "relaunchButtons": [
    {
      "command": "open",
      "name": "Open Design System Studio"
    }
  ]
}
```

## Recommended Sprint 1 Project Structure

```text
design-system-studio/

├── manifest.json
├── code.js
├── ui.html
│
├── css/
│   └── studio.css
│
└── js/
    ├── app.js
    ├── color-engine.js
    ├── ramp-generator.js
    ├── contrast-engine.js
    └── clipboard.js
```

## Before Testing in Figma

### 1. Validate Imports

Several generated modules currently use:

```js
import { Something }
from "./file.js";
```

JavaScript also accepts the import on one line:

```js
import { Something } from "./file.js";
```

Ensure all imports resolve to the correct files.

### 2. Figma UI Module Loading

Because `ui.html` loads:

```html
<script type="module" src="./js/app.js"></script>
```

you'll typically bundle the plugin UI with:

- Vite
- esbuild
- Parcel
- Webpack

or convert to a single bundled file.

For a Sprint 1 proof-of-concept, Vite is the simplest choice.

### 3. Add Buttons for Figma Actions

For Sprint 2, plan to add:

```html
<button id="create-variables-btn">
    Create Variables
</button>

<button id="create-paint-styles-btn">
    Create Paint Styles
</button>
```

These will communicate with the bridge in `code.js`.

## Sprint 1 Deliverables Complete

### Color System

- ✅ `color-engine.js`
- ✅ `ramp-generator.js`
- ✅ `contrast-engine.js`

### UI

- ✅ `ui.html`
- ✅ `studio.css`
- ✅ `app.js`
- ✅ `clipboard.js`

### Figma

- ✅ `manifest.json`
- ✅ `code.js`

### Capabilities

- ✅ OKLCH color model foundation
- ✅ Tailwind-style 50–950 ramp generation
- ✅ WCAG contrast analysis
- ✅ Responsive ramp layout
- ✅ Token inspector
- ✅ CSS Variable export
- ✅ Tailwind v4 export
- ✅ Figma plugin bridge

The logical next milestone is Sprint 2: Figma Variables & Semantic Tokens, where the generated ramp becomes actual Figma Variables (`color.primary.50` → `color.primary.950`) and semantic aliases (`color.action.primary`, `color.text.primary`, etc.).