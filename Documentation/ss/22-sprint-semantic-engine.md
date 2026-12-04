# Sprint 2: Semantic Engine

[`js/semantic-engine.js`](./semantic-engine.js)

This module builds the semantic layer on top of the color ramp generated in Sprint 1 and the variable infrastructure from Sprint 2.

The goal is to create a system that matches modern enterprise design systems:

- Microsoft Fluent
- IBM Carbon
- Adobe Spectrum
- Material Design 3
- Salesforce Lightning

Rather than referencing:

`color.primary.500`

designers should ultimately use:

`color.action.primary`

which allows the implementation to change without affecting components.

## Implementation

```js
/**
 * ============================================================
 * Design System Studio
 * Semantic Engine
 * ------------------------------------------------------------
 * Generates Semantic Design Tokens
 *
 * Purpose
 *
 * Raw Tokens:
 *     color.primary.500
 *
 * Semantic Tokens:
 *     color.action.primary
 *
 * Enterprise Design Systems:
 *
 * - Fluent UI
 * - IBM Carbon
 * - Material Design
 * - Adobe Spectrum
 *
 * ============================================================
 */

import { VariableEngine }
    from "./variable-engine.js";

export class SemanticEngine {

    /**
     * --------------------------------------------------------
     * Default Semantic Mapping
     * --------------------------------------------------------
     *
     * Design System Studio Opinionated Defaults
     *
     * These can become configurable
     * in Sprint 3.
     *
     */

    static SEMANTIC_MAP = {

        /**
         * Actions
         */

        "color.action.primary":
            "color.primary.500",

        "color.action.primary-hover":
            "color.primary.600",

        "color.action.primary-active":
            "color.primary.700",

        /**
         * Focus
         */

        "color.focus.ring":
            "color.primary.400",

        /**
         * Text
         */

        "color.text.primary":
            "color.primary.900",

        "color.text.secondary":
            "color.primary.700",

        /**
         * Surfaces
         */

        "color.surface.default":
            "color.primary.50",

        "color.surface.subtle":
            "color.primary.100",

        "color.surface.raised":
            "color.primary.200",

        /**
         * Borders
         */

        "color.border.default":
            "color.primary.300",

        "color.border.strong":
            "color.primary.500"

    };

    /**
     * --------------------------------------------------------
     * Collection Helpers
     * --------------------------------------------------------
     */

    static getCollection(
        collectionName
    ) {

        return VariableEngine
            .findCollection(
                collectionName
            );

    }

    /**
     * --------------------------------------------------------
     * Variable Helpers
     * --------------------------------------------------------
     */

    static findVariable(
        collection,
        variableName
    ) {

        const variables =
            figma.variables
                .getLocalVariables();

        return variables.find(

            variable =>

                variable.name ===
                variableName

            &&

                variable.variableCollectionId ===
                collection.id

        );

    }

    /**
     * --------------------------------------------------------
     * Create Alias
     * --------------------------------------------------------
     */

    static createAlias(

        collection,

        aliasName,

        sourceName

    ) {

        const sourceVariable =
            this.findVariable(

                collection,

                sourceName

            );

        if (!sourceVariable) {

            console.warn(

                `Source variable missing: ${sourceName}`

            );

            return null;

        }

        return VariableEngine
            .createAliasVariable(

                collection,

                aliasName,

                sourceVariable

            );

    }

    /**
     * --------------------------------------------------------
     * Generate Default Semantic Set
     * --------------------------------------------------------
     */

    static generateDefaults(
        collectionName
    ) {

        const collection =
            this.getCollection(
                collectionName
            );

        if (!collection) {

            throw new Error(

                `Collection not found: ${collectionName}`

            );

        }

        const results = [];

        Object.entries(

            this.SEMANTIC_MAP

        ).forEach(

            ([alias, target]) => {

                const variable =
                    this.createAlias(

                        collection,

                        alias,

                        target

                    );

                if (variable) {

                    results.push(
                        variable
                    );

                }

            }

        );

        return results;

    }

    /**
     * --------------------------------------------------------
     * Generate From Ramp
     * --------------------------------------------------------
     *
     * Future:
     *
     * Allows automatic generation from:
     *
     * success
     * danger
     * warning
     * secondary
     *
     */

    static generateFromRamp(

        collectionName,

        family

    ) {

        const collection =
            this.getCollection(
                collectionName
            );

        if (!collection) {

            throw new Error(
                `Missing collection: ${collectionName}`
            );

        }

        const aliases = {

            [`color.${family}.action`]:
                `color.${family}.500`,

            [`color.${family}.hover`]:
                `color.${family}.600`,

            [`color.${family}.active`]:
                `color.${family}.700`,

            [`color.${family}.focus`]:
                `color.${family}.400`

        };

        const created = [];

        Object.entries(
            aliases
        ).forEach(

            ([alias, target]) => {

                const variable =
                    this.createAlias(

                        collection,

                        alias,

                        target

                    );

                if (variable) {

                    created.push(
                        variable
                    );

                }

            }

        );

        return created;

    }

    /**
     * --------------------------------------------------------
     * Diagnostic Report
     * --------------------------------------------------------
     */

    static createReport() {

        const report = {

            semanticTokens:

                Object.keys(
                    this.SEMANTIC_MAP
                ).length,

            semanticNames:

                Object.keys(
                    this.SEMANTIC_MAP
                )

        };

        return report;

    }

}
```

## Example Usage

Generate semantic tokens after color variables exist:

```js
import { SemanticEngine }
    from "./semantic-engine.js";

const created =
    SemanticEngine.generateDefaults(
        "Design System"
    );

console.log(
    `${created.length} semantic variables created`
);
```

## Generated Figma Variables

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
    │
    ├─ color.action.primary
    ├─ color.action.primary-hover
    ├─ color.action.primary-active
    │
    ├─ color.text.primary
    ├─ color.text.secondary
    │
    ├─ color.surface.default
    ├─ color.surface.subtle
    ├─ color.surface.raised
    │
    ├─ color.border.default
    ├─ color.border.strong
    │
    └─ color.focus.ring
```

## Sprint 2 Status

### Completed

- ✅ `variable-engine.js`
- ✅ `semantic-engine.js`

### Remaining Sprint 2 Files to Upgrade

- 🔲 `app.js` (Variable & Semantic Token UI Actions)
- 🔲 `ui.html` (Variables / Semantic Token controls)
- 🔲 `code.js` (Semantic Token message handlers)

## Sprint 2 New Capabilities

- ✅ Variable Collections
- ✅ Light / Dark / High Contrast Modes
- ✅ Color Variables
- ✅ Semantic Token Aliases
- ✅ Alias Mapping Infrastructure
- ✅ Ready for Library Publishing Workflow

The next logical file is upgrading `app.js` so the user can click:

- Generate Variables
- Generate Semantic Tokens
- Generate Paint Styles

and wire the UI directly into the new Variable and Semantic Engines.