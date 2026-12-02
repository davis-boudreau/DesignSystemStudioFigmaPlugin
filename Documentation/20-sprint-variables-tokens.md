# Sprint 2: Figma Variables & Semantic Tokens

Sprint 2 transforms Design System Studio from a color generator into a real design system management plugin.

## Sprint 2 Goals

### Create Variable Collections

Generate:

`Design System`

Containing:

```text
color.primary.50
color.primary.100
color.primary.200
color.primary.300
color.primary.400
color.primary.500
color.primary.600
color.primary.700
color.primary.800
color.primary.900
color.primary.950
```

### Variable Modes

Automatically create:

- Light
- Dark
- High Contrast

Collection structure:

```text
Design System

├─ Light
├─ Dark
└─ High Contrast
```

### Semantic Tokens

Generate aliases:

- `color.action.primary`
- `color.action.primary-hover`
- `color.action.primary-active`
- `color.text.primary`
- `color.text.secondary`
- `color.surface.default`
- `color.surface.subtle`
- `color.border.default`
- `color.border.strong`
- `color.focus.ring`

Instead of storing colors directly:

`color.action.primary` → `color.primary.500`

This mirrors:

- Microsoft Fluent
- IBM Carbon
- Adobe Spectrum
- Material Design 3

## New Project Structure

```text
js/

color-engine.js
ramp-generator.js
contrast-engine.js

variable-engine.js
semantic-engine.js

app.js
clipboard.js
```

## `variable-engine.js`

### Responsibilities

- Create Collection
- Create Modes
- Create Variables
- Update Existing Variables

Example API:

```js
VariableEngine.createCollection(
    "Design System"
);

VariableEngine.createModes(
    collection,
    [
        "Light",
        "Dark",
        "High Contrast"
    ]
);
```

### Class Structure

```js
export class VariableEngine {

    static createCollection() {}

    static createModes() {}

    static createColorVariables() {}

    static updateVariables() {}

}
```

## `semantic-engine.js`

### Responsibilities

Generate semantic aliases.

Input:

`color.primary.500`

Output:

- `color.action.primary`
- `color.text.primary`
- `color.focus.ring`
- `color.surface.default`

### Semantic Mapping

```js
const SEMANTIC_TOKENS = {

    "color.action.primary":
        "color.primary.500",

    "color.action.primary-hover":
        "color.primary.600",

    "color.action.primary-active":
        "color.primary.700",

    "color.focus.ring":
        "color.primary.400"

};
```

## UI Changes

### New Controls

```html
<button id="create-variables-btn">
    Create Variables
</button>

<button id="create-semantic-btn">
    Create Semantic Tokens
</button>

<button id="create-styles-btn">
    Create Paint Styles
</button>
```

## `app.js` Additions

### Generate Variables

```js
parent.postMessage(
{
    pluginMessage: {

        type:
            "create-variables",

        collectionName:
            "Design System",

        tokens:
            state.ramp
    }
},
"*"
);
```

### Generate Semantic Tokens

```js
parent.postMessage(
{
    pluginMessage: {

        type:
            "create-semantic-tokens",

        collectionName:
            "Design System",

        tokens:
            state.ramp
    }
},
"*"
);
```

## New Variable Hierarchy

Generated:

```text
Design System

Color
│
├─ primary
│   ├─ 50
│   ├─ 100
│   ├─ 200
│   ├─ 300
│   ├─ 400
│   ├─ 500
│   ├─ 600
│   ├─ 700
│   ├─ 800
│   ├─ 900
│   └─ 950
│
└─ semantic
    ├─ action
    │   ├─ primary
    │   ├─ hover
    │   └─ active
    │
    ├─ text
    │   ├─ primary
    │   └─ secondary
    │
    ├─ surface
    │   ├─ default
    │   └─ subtle
    │
    └─ border
```

## Dark Mode Generation

Create alternate values.

Example:

- Light: `color.primary.500` — `#3B82F6`
- Dark: `color.primary.500` — `#60A5FA`

Generated using OKLCH adjustments:

```js
L += .10
C *= .90
```


This generally produces results similar to:

- Tailwind
- Radix Colors
- Adobe Spectrum

## Sprint 2 Deliverables

### New Files

```text
js/
├─ variable-engine.js
└─ semantic-engine.js
```

### Updated

- `code.js`
- `ui.html`
- `app.js`

### New Features

- ✅ Variable Collections
- ✅ Variable Modes
- ✅ Color Variables
- ✅ Variable Updates
- ✅ Semantic Aliases
- ✅ Paint Styles (optional)
- ✅ Semantic Token Generation

## Sprint 3 Preview

After Sprint 2:

Export Engine

Generates:

```css
:root{
  --ds-primary-500:#3B82F6;
}

@theme{
  --color-primary-500:
  oklch(...);
}
```

- W3C Design Tokens
- Tokens Studio
- Style Dictionary

At that point the plugin becomes a genuine design-system platform rather than a color-palette tool.