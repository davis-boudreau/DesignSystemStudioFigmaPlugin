# Sprint 2: App Controller Upgrade

[`js/app.js`](./app.js)

This version extends the Sprint 1 controller to support:

- ✅ Generate Variables
- ✅ Generate Semantic Tokens
- ✅ Generate Paint Styles
- ✅ Export Ramp JSON
- ✅ Figma Message Handling
- ✅ Collection Selection
- ✅ Status Notifications
- ✅ Future Mode Support

## Implementation

```js
/**
 * ============================================================
 * Design System Studio
 * Sprint 2 App Controller
 *
 * Features
 *
 * ✓ Generate Ramp
 * ✓ Create Variables
 * ✓ Create Semantic Tokens
 * ✓ Create Paint Styles
 * ✓ Export CSS Variables
 * ✓ Export Tailwind Theme
 * ✓ Export JSON
 *
 * ============================================================
 */

import { RampGenerator }
    from "./ramp-generator.js";

import { ContrastEngine }
    from "./contrast-engine.js";

import {
    copyCssExport,
    copyTailwindExport
}
from "./clipboard.js";

const state = {

    family: "primary",

    collectionName:
        "Design System",

    baseColor:
        "#3B82F6",

    ramp: [],

    selected: null

};

/**
 * ============================================================
 * INITIALIZE
 * ============================================================
 */

document.addEventListener(

    "DOMContentLoaded",

    initialize

);

function initialize() {

    bindControls();

    generateRamp();

    bindPluginMessages();

}

/**
 * ============================================================
 * CONTROLS
 * ============================================================
 */

function bindControls() {

    const colorPicker =
        document.getElementById(
            "base-color"
        );

    const collectionInput =
        document.getElementById(
            "collection-name"
        );

    colorPicker.addEventListener(

        "input",

        event => {

            state.baseColor =
                event.target.value;

        }

    );

    collectionInput?.addEventListener(

        "input",

        event => {

            state.collectionName =
                event.target.value;

        }

    );

    document
        .getElementById(
            "generate-btn"
        )
        .addEventListener(
            "click",
            generateRamp
        );

    document
        .getElementById(
            "copy-css-btn"
        )
        .addEventListener(
            "click",
            copyCssVariables
        );

    document
        .getElementById(
            "copy-tailwind-btn"
        )
        .addEventListener(
            "click",
            copyTailwindTheme
        );

    document
        .getElementById(
            "create-variables-btn"
        )
        ?.addEventListener(
            "click",
            createVariables
        );

    document
        .getElementById(
            "create-semantic-btn"
        )
        ?.addEventListener(
            "click",
            createSemanticTokens
        );

    document
        .getElementById(
            "create-paint-styles-btn"
        )
        ?.addEventListener(
            "click",
            createPaintStyles
        );

    document
        .getElementById(
            "export-json-btn"
        )
        ?.addEventListener(
            "click",
            exportJson
        );

}

/**
 * ============================================================
 * RAMP GENERATION
 * ============================================================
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
            token =>
                token.step === 500
        );

    renderRamp();

    renderInspector();

    notifyUI(
        "Ramp generated."
    );

}

/**
 * ============================================================
 * VARIABLES
 * ============================================================
 */

function createVariables() {

    postPluginMessage({

        type:
            "create-variables",

        collectionName:
            state.collectionName,

        tokens:
            state.ramp

    });

}

/**
 * ============================================================
 * SEMANTIC TOKENS
 * ============================================================
 */

function createSemanticTokens() {

    postPluginMessage({

        type:
            "create-semantic-tokens",

        collectionName:
            state.collectionName,

        tokens:
            state.ramp

    });

}

/**
 * ============================================================
 * PAINT STYLES
 * ============================================================
 */

function createPaintStyles() {

    postPluginMessage({

        type:
            "create-paint-styles",

        collectionName:
            state.collectionName,

        tokens:
            state.ramp

    });

}

/**
 * ============================================================
 * EXPORTS
 * ============================================================
 */

function copyCssVariables() {

    copyCssExport(
        state.ramp
    );

}

function copyTailwindTheme() {

    copyTailwindExport(
        state.ramp
    );

}

function exportJson() {

    const json =

        JSON.stringify(

            state.ramp,

            null,

            2

        );

    downloadFile(

        "design-system-ramp.json",

        json

    );

}

/**
 * ============================================================
 * DOWNLOAD
 * ============================================================
 */

function downloadFile(
    filename,
    content
) {

    const blob =
        new Blob(

            [content],

            {
                type:
                    "application/json"
            }

        );

    const url =
        URL.createObjectURL(
            blob
        );

    const link =
        document.createElement(
            "a"
        );

    link.href =
        url;

    link.download =
        filename;

    link.click();

    URL.revokeObjectURL(
        url
    );

}

/**
 * ============================================================
 * FIGMA COMMUNICATION
 * ============================================================
 */

function postPluginMessage(
    payload
) {

    parent.postMessage(

        {
            pluginMessage:
                payload
        },

        "*"

    );

}

function notifyUI(
    message
) {

    postPluginMessage({

        type:
            "notify",

        message

    });

}

/**
 * ============================================================
 * FIGMA EVENTS
 * ============================================================
 */

function bindPluginMessages() {

    window.onmessage =

        event => {

            const message =
                event.data
                    .pluginMessage;

            if (!message) {

                return;

            }

            switch (
                message.type
            ) {

                case
                "export-result":

                    console.log(
                        message.value
                    );

                    break;

                case
                "success":

                    console.log(
                        message.message
                    );

                    break;

                case
                "error":

                    console.error(
                        message.message
                    );

                    break;

            }

        };

}

/**
 * ============================================================
 * RENDER RAMP
 * ============================================================
 */

function renderRamp() {

    const rampElement =
        document.getElementById(
            "ramp"
        );

    if (!rampElement) {

        return;

    }

    rampElement.innerHTML = "";

    state.ramp.forEach(
        token => {

            const card =
                document.createElement(
                    "div"
                );

            card.className =
                "token-card";

            if (
                token.step === 500
            ) {

                card.classList.add(
                    "base-token"
                );

            }

            card.innerHTML = `

                <div
                    class="swatch"
                    style="
                        background:${token.hex};
                    ">
                </div>

                <div
                    class="token-details">

                    <div>
                        ${token.step}
                    </div>

                    <div>
                        ${token.token}
                    </div>

                    <div>
                        ${token.hex}
                    </div>

                </div>

            `;

            card.addEventListener(

                "click",

                () => {

                    state.selected =
                        token;

                    renderInspector();

                }

            );

            rampElement
                .appendChild(
                    card
                );

        }

    );

}

/**
 * ============================================================
 * INSPECTOR
 * ============================================================
 */

function renderInspector() {

    const inspector =
        document.getElementById(
            "inspector"
        );

    if (
        !inspector ||
        !state.selected
    ) {

        return;

    }

    const token =
        state.selected;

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
            ${token.oklchString}
        </p>

        <h3>
            Accessibility
        </h3>

        <p>

            White:

            ${token.accessibility
                .contrastWhite
                .ratio}

        </p>

        <p>

            Black:

            ${token.accessibility
                .contrastBlack
                .ratio}

        </p>

        <p>

            Recommended:

            ${token.accessibility
                .recommendedText}

        </p>

    `;

}
```

## Required `ui.html` Additions

Add these controls:

```html
<input
    id="collection-name"
    type="text"
    value="Design System"
>

<button
    id="create-variables-btn">
    Create Variables
</button>

<button
    id="create-semantic-btn">
    Create Semantic Tokens
</button>

<button
    id="create-paint-styles-btn">
    Create Paint Styles
</button>

<button
    id="export-json-btn">
    Export JSON
</button>
```

## Sprint 2 Status

- ✅ `variable-engine.js`
- ✅ `semantic-engine.js`
- ✅ `app.js` upgraded

Remaining Sprint 2 updates:

- Update `ui.html` with Variable & Semantic Token controls
- Upgrade `code.js` to invoke `VariableEngine` and `SemanticEngine`
- Add Variable Mode management (Light/Dark/High Contrast)
- Add semantic-token reporting and synchronization

After those updates, you'll have a functioning Sprint 2 Figma workflow:

```text
Generate Ramp
    ↓
Create Variable Collection
    ↓
Create Variables
    ↓
Create Semantic Tokens
    ↓
Publish Library
```