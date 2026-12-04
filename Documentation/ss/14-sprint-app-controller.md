# Sprint 1: App Controller

[`js/app.js`](./app.js)

This is the orchestration layer for Sprint 1.

It connects:

- `color-engine.js`
- `ramp-generator.js`
- `contrast-engine.js`
- `clipboard.js`

and provides:

- ✅ Base Color Picker
- ✅ Generate Button
- ✅ Tailwind-style Token Ramp
- ✅ Token Inspector
- ✅ Accessibility Analysis
- ✅ Copy Actions
- ✅ CSS Variable Export
- ✅ Tailwind Export
- ✅ Responsive Rendering

## Implementation

```js
/**
 * ============================================================
 * Design System Studio
 * Sprint 1
 * App Controller
 * ------------------------------------------------------------
 * Coordinates:
 *
 * - Color Engine
 * - Ramp Generator
 * - Contrast Engine
 * - Clipboard Support
 *
 * ============================================================
 */

import { RampGenerator }
from "./ramp-generator.js";

import { ContrastEngine }
from "./contrast-engine.js";

import { copyToClipboard }
from "./clipboard.js";

const state = {

    family: "primary",

    baseColor: "#3B82F6",

    ramp: [],

    selected: null

};

/**
 * ------------------------------------------------------------
 * INITIALIZATION
 * ------------------------------------------------------------
 */

document.addEventListener(
    "DOMContentLoaded",
    initialize
);

function initialize() {

    bindControls();

    generateRamp();

}

/**
 * ------------------------------------------------------------
 * EVENT BINDING
 * ------------------------------------------------------------
 */

function bindControls() {

    const colorPicker =
        document.getElementById(
            "base-color"
        );

    const generateButton =
        document.getElementById(
            "generate-btn"
        );

    const copyCssButton =
        document.getElementById(
            "copy-css-btn"
        );

    const copyTailwindButton =
        document.getElementById(
            "copy-tailwind-btn"
        );

    colorPicker.addEventListener(
        "input",
        event => {

            state.baseColor =
                event.target.value;

        }
    );

    generateButton.addEventListener(
        "click",
        generateRamp
    );

    copyCssButton.addEventListener(
        "click",
        exportCssVariables
    );

    copyTailwindButton.addEventListener(
        "click",
        exportTailwindTheme
    );

}

/**
 * ------------------------------------------------------------
 * GENERATE COLOR SCALE
 * ------------------------------------------------------------
 */

function generateRamp() {

    const ramp =
        RampGenerator.generate(
            state.baseColor,
            state.family
        );

    state.ramp =
        ContrastEngine.analyzeRamp(
            ramp
        );

    state.selected =
        state.ramp.find(
            t => t.step === 500
        );

    renderRamp();

    renderInspector();

}

/**
 * ------------------------------------------------------------
 * RENDER RAMP
 * ------------------------------------------------------------
 */

function renderRamp() {

    const rampElement =
        document.getElementById(
            "ramp"
        );

    rampElement.innerHTML = "";

    state.ramp.forEach(token => {

        const swatch =
            document.createElement("div");

        swatch.className =
            "token-card";

        if (token.step === 500) {

            swatch.classList.add(
                "base-token"
            );

        }

        swatch.innerHTML = `

            <div
                class="swatch"
                style="
                    background:
                    ${token.hex};
                    color:
                    ${token.accessibility.recommendedText};
                "
            >

                <div class="step">
                    ${token.step}
                </div>

            </div>

            <div class="token-details">

                <div class="token-name">
                    ${token.token}
                </div>

                <div>
                    ${token.hex}
                </div>

                <div>
                    rgb(
                    ${token.rgb.r},
                    ${token.rgb.g},
                    ${token.rgb.b}
                    )
                </div>

                <div>
                    ${token.oklchString}
                </div>

            </div>

        `;

        swatch.addEventListener(
            "click",
            () => {

                state.selected =
                    token;

                renderInspector();

            }
        );

        rampElement.appendChild(
            swatch
        );

    });

}

/**
 * ------------------------------------------------------------
 * INSPECTOR
 * ------------------------------------------------------------
 */

function renderInspector() {

    const token =
        state.selected;

    if (!token) {
        return;
    }

    const inspector =
        document.getElementById(
            "inspector"
        );

    inspector.innerHTML = `

        <h2>
            ${token.token}
        </h2>

        <p>
            Step: ${token.step}
        </p>

        <p>
            HEX:
            ${token.hex}
        </p>

        <p>
            RGB:
            rgb(
            ${token.rgb.r},
            ${token.rgb.g},
            ${token.rgb.b}
            )
        </p>

        <p>
            OKLCH:
            ${token.oklchString}
        </p>

        <hr>

        <h3>
            Accessibility
        </h3>

        <p>
            White:
            ${
                token.accessibility
                    .contrastWhite
                    .ratio
            }
        </p>

        <p>
            Black:
            ${
                token.accessibility
                    .contrastBlack
                    .ratio
            }
        </p>

        <p>
            Recommended Text:
            ${
                token.accessibility
                    .recommendedText
            }
        </p>

        <p>
            AA:
            ${
                token.accessibility
                    .contrastWhite.AA
                    ? "✓"
                    : "✗"
            }
        </p>

        <p>
            AAA:
            ${
                token.accessibility
                    .contrastWhite.AAA
                    ? "✓"
                    : "✗"
            }
        </p>

        <button
            id="copy-token-btn"
        >
            Copy HEX
        </button>

    `;

    document
        .getElementById(
            "copy-token-btn"
        )
        .addEventListener(
            "click",
            () =>
                copyToClipboard(
                    token.hex
                )
        );

}

/**
 * ------------------------------------------------------------
 * CSS VARIABLES EXPORT
 * ------------------------------------------------------------
 */

function exportCssVariables() {

    const lines = [];

    lines.push(":root {");

    state.ramp.forEach(token => {

        lines.push(
            `  ${token.cssVariable}: ${token.hex};`
        );

    });

    lines.push("}");

    copyToClipboard(
        lines.join("\n")
    );

}

/**
 * ------------------------------------------------------------
 * TAILWIND V4 EXPORT
 * ------------------------------------------------------------
 */

function exportTailwindTheme() {

    const lines = [];

    lines.push("@theme {");

    state.ramp.forEach(token => {

        lines.push(
            `  --color-primary-${token.step}: ${token.oklchString};`
        );

    });

    lines.push("}");

    copyToClipboard(
        lines.join("\n")
    );

}

/**
 * ------------------------------------------------------------
 * FIGMA COMMUNICATION
 * ------------------------------------------------------------
 */

function notify(message) {

    parent.postMessage(
        {
            pluginMessage: {
                type: "notify",
                message
            }
        },
        "*"
    );

}
```

## Expected HTML Elements

Your `ui.html` should contain:

```html
<input
    id="base-color"
    type="color"
    value="#3B82F6"
/>

<button id="generate-btn">
    Generate Ramp
</button>

<button id="copy-css-btn">
    Copy CSS Variables
</button>

<button id="copy-tailwind-btn">
    Copy Tailwind Theme
</button>

<div id="ramp"></div>

<div id="inspector"></div>
```

## Sprint 1 Status

With the modules now defined:

- ✅ `color-engine.js`
- ✅ `ramp-generator.js`
- ✅ `contrast-engine.js`
- ✅ `app.js`

The remaining Sprint 1 deliverables are:

- `clipboard.js`
- `studio.css`
- `ui.html` (complete responsive layout)
- `manifest.json`
- `code.js`

After those are completed, Sprint 1 becomes a functional Figma plugin capable of generating Tailwind-style OKLCH color ramps and exporting design tokens.