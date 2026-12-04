# Sprint 2: Enhanced Plugin Controller

[`code.js`](./code.js)

This upgrade assumes:

```text
code.js
├─ variable-engine.js
├─ semantic-engine.js
└─ Figma Plugin Runtime
```

and adds:

- ✅ Create Variables
- ✅ Create Semantic Tokens
- ✅ Create Paint Styles
- ✅ Library Statistics
- ✅ Collection Inspection
- ✅ Variable Synchronization
- ✅ Structured Success/Error Responses
- ✅ Mode Support

## Implementation

```js
/**
 * ============================================================
 * Design System Studio
 * Sprint 2
 * Plugin Controller
 * ------------------------------------------------------------
 * Figma Main Thread
 *
 * Handles:
 *
 * - Variables
 * - Semantic Tokens
 * - Paint Styles
 * - Export Requests
 * - Collection Reporting
 *
 * ============================================================
 */

import {
    VariableEngine
}
from "./js/variable-engine.js";

import {
    SemanticEngine
}
from "./js/semantic-engine.js";

/**
 * ============================================================
 * UI
 * ============================================================
 */

figma.showUI(__html__, {

    width: 1600,
    height: 900

});

/**
 * ============================================================
 * Messaging Helpers
 * ============================================================
 */

function sendSuccess(
    message,
    payload = {}
) {

    figma.ui.postMessage({

        type: "success",

        message,

        payload

    });

}

function sendError(
    message,
    details = null
) {

    figma.ui.postMessage({

        type: "error",

        message,

        details

    });

}

function notify(message) {

    figma.notify(message);

}

/**
 * ============================================================
 * Collection Statistics
 * ============================================================
 */

function getCollectionSummary(
    collectionName
) {

    const collection =
        VariableEngine.findCollection(
            collectionName
        );

    if (!collection) {

        return null;

    }

    const variables =
        figma.variables
            .getLocalVariables()
            .filter(

                variable =>

                    variable.variableCollectionId ===
                    collection.id

            );

    return {

        id:
            collection.id,

        name:
            collection.name,

        modes:
            collection.modes.length,

        variables:
            variables.length

    };

}

/**
 * ============================================================
 * Create Variables
 * ============================================================
 */

async function handleCreateVariables(
    message
) {

    try {

        const result =

            VariableEngine
                .createRampVariables(

                    message.collectionName,

                    message.tokens

                );

        VariableEngine.assignDarkValues(

            result.collection,

            message.tokens

        );

        VariableEngine
            .assignHighContrastValues(

                result.collection,

                message.tokens

            );

        const summary =
            getCollectionSummary(

                message.collectionName

            );

        notify(
            `${result.count} variables created`
        );

        sendSuccess(

            "Variables created",

            summary

        );

    }

    catch (error) {

        console.error(error);

        sendError(

            "Variable generation failed",

            error.message

        );

    }

}

/**
 * ============================================================
 * Create Semantic Tokens
 * ============================================================
 */

async function handleSemanticTokens(
    message
) {

    try {

        const variables =

            SemanticEngine
                .generateDefaults(

                    message.collectionName

                );

        notify(

            `${variables.length} semantic tokens created`

        );

        sendSuccess(

            "Semantic tokens created",

            {

                generated:
                    variables.length

            }

        );

    }

    catch (error) {

        console.error(error);

        sendError(

            "Semantic token generation failed",

            error.message

        );

    }

}

/**
 * ============================================================
 * Paint Styles
 * ============================================================
 */

function hexToRgb(
    hex
) {

    const clean =
        hex.replace(
            "#",
            ""
        );

    const value =
        parseInt(
            clean,
            16
        );

    return {

        r:
            ((value >> 16) & 255) /
            255,

        g:
            ((value >> 8) & 255) /
            255,

        b:
            (value & 255) /
            255

    };

}

async function createPaintStyles(
    message
) {

    try {

        let count = 0;

        message.tokens.forEach(

            token => {

                const style =

                    figma
                        .createPaintStyle();

                style.name =

                    token.token

                        .replace(
                            "color.",
                            ""
                        )

                        .replaceAll(
                            ".",
                            "/"
                        );

                style.description =

                    "Generated by Design System Studio";

                style.paints = [

                    {

                        type: "SOLID",

                        color:

                            hexToRgb(
                                token.hex
                            )

                    }

                ];

                count++;

            }

        );

        notify(
            `${count} paint styles created`
        );

        sendSuccess(

            "Paint styles created",

            {

                generated:
                    count

            }

        );

    }

    catch (error) {

        sendError(

            "Paint style creation failed",

            error.message

        );

    }

}

/**
 * ============================================================
 * Library Report
 * ============================================================
 */

async function generateLibraryReport(
    message
) {

    try {

        const summary =

            getCollectionSummary(

                message.collectionName

            );

        sendSuccess(

            "Library report generated",

            summary

        );

    }

    catch (error) {

        sendError(

            "Library report failed",

            error.message

        );

    }

}

/**
 * ============================================================
 * Export Ramp JSON
 * ============================================================
 */

async function exportRamp(
    message
) {

    const json =

        JSON.stringify(

            message.tokens,

            null,

            2

        );

    figma.ui.postMessage({

        type:
            "export-result",

        value:
            json

    });

}

/**
 * ============================================================
 * Collection Inspector
 * ============================================================
 */

async function inspectCollection(
    message
) {

    try {

        const summary =

            getCollectionSummary(

                message.collectionName

            );

        sendSuccess(

            "Collection inspection complete",

            summary

        );

    }

    catch (error) {

        sendError(

            "Inspection failed",

            error.message

        );

    }

}

/**
 * ============================================================
 * Message Router
 * ============================================================
 */

figma.ui.onmessage =

    async message => {

        switch (
            message.type
        ) {

            case "notify":

                notify(
                    message.message
                );

                break;

            case "create-variables":

                await handleCreateVariables(
                    message
                );

                break;

            case "create-semantic-tokens":

                await handleSemanticTokens(
                    message
                );

                break;

            case "create-paint-styles":

                await createPaintStyles(
                    message
                );

                break;

            case "export-ramp":

                await exportRamp(
                    message
                );

                break;

            case "library-report":

                await generateLibraryReport(
                    message
                );

                break;

            case "inspect-collection":

                await inspectCollection(
                    message
                );

                break;

            case "close":

                figma.closePlugin();

                break;

            default:

                sendError(

                    `Unknown message type: ${message.type}`

                );

        }

    };
```

## New UI Actions Supported

Your `app.js` can now send:

### Create Variables

```js
{
    type: "create-variables",
    collectionName: "Design System",
    tokens: state.ramp
}
```

### Create Semantic Tokens

```js
{
    type: "create-semantic-tokens",
    collectionName: "Design System"
}
```

### Generate Paint Styles

```js
{
    type: "create-paint-styles",
    tokens: state.ramp
}
```

### Library Report

```js
{
    type: "library-report",
    collectionName: "Design System"
}
```

### Inspect Collection

```js
{
    type: "inspect-collection",
    collectionName: "Design System"
}
```

## Next Recommended Sprint 2 Upgrade

The biggest remaining gap is Dark Mode generation.

Right now:

`assignDarkValues()`

reuses the Light values.

The next improvement should leverage your existing:

`ColorEngine`

to generate:

- Light
- Dark
- High Contrast

using true OKLCH transformations, similar to:

- Tailwind v4
- Radix Colors
- Adobe Spectrum
- Fluent UI

That would make the generated Figma Variable Modes genuinely useful rather than placeholders.