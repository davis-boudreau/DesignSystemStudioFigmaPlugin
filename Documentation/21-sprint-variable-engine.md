# Sprint 2: Variable Engine

[`js/variable-engine.js`](./variable-engine.js)

This is the Sprint 2 production module responsible for managing Figma Variable Collections, Modes, Color Variables, and Aliases.

The design goals are:

- Idempotent operations (don't recreate collections unnecessarily)
- Support Light / Dark / High Contrast modes
- Support Color Variables
- Support Semantic Alias Variables
- Support future synchronization

## Implementation

```js
/**
 * ============================================================
 * Design System Studio
 * Variable Engine
 * ------------------------------------------------------------
 * Figma Variables API
 *
 * Responsibilities
 *
 * ✓ Create Variable Collections
 * ✓ Create Modes
 * ✓ Create Color Variables
 * ✓ Create Aliases
 * ✓ Update Existing Variables
 *
 * Sprint 2
 *
 * ============================================================
 */

export class VariableEngine {

    /**
     * --------------------------------------------------------
     * Collection Management
     * --------------------------------------------------------
     */

    static findCollection(name) {

        const collections =
            figma.variables
                .getLocalVariableCollections();

        return collections.find(
            collection =>
                collection.name === name
        );

    }

    static createCollection(name) {

        const existing =
            this.findCollection(name);

        if (existing) {
            return existing;
        }

        return figma.variables
            .createVariableCollection(name);

    }

    /**
     * --------------------------------------------------------
     * Modes
     * --------------------------------------------------------
     */

    static ensureModes(collection) {

        const existing =
            collection.modes.map(
                mode => mode.name
            );

        const required = [

            "Light",
            "Dark",
            "High Contrast"

        ];

        required.forEach(modeName => {

            if (
                !existing.includes(modeName)
            ) {

                collection.addMode(
                    modeName
                );

            }

        });

        return collection.modes;

    }

    static getModeId(
        collection,
        modeName
    ) {

        const match =
            collection.modes.find(
                mode =>
                    mode.name === modeName
            );

        return match
            ? match.modeId
            : null;

    }

    /**
     * --------------------------------------------------------
     * Variables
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

                variable.name === variableName &&
                variable.variableCollectionId ===
                collection.id

        );

    }

    static createColorVariable(
        collection,
        variableName
    ) {

        const existing =
            this.findVariable(
                collection,
                variableName
            );

        if (existing) {
            return existing;
        }

        return figma.variables
            .createVariable(

                variableName,

                collection,

                "COLOR"

            );

    }

    /**
     * --------------------------------------------------------
     * Utilities
     * --------------------------------------------------------
     */

    static hexToFigmaColor(hex) {

        const clean =
            hex.replace("#", "");

        const value =
            parseInt(clean, 16);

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

    /**
     * --------------------------------------------------------
     * Create Color Ramp Variables
     * --------------------------------------------------------
     */

    static createRampVariables(

        collectionName,

        tokens

    ) {

        const collection =
            this.createCollection(
                collectionName
            );

        this.ensureModes(
            collection
        );

        const lightId =
            this.getModeId(
                collection,
                "Light"
            );

        let count = 0;

        tokens.forEach(token => {

            const variable =
                this.createColorVariable(

                    collection,

                    token.token

                );

            variable.setValueForMode(

                lightId,

                this.hexToFigmaColor(
                    token.hex
                )

            );

            count++;

        });

        return {

            collection,

            count

        };

    }

    /**
     * --------------------------------------------------------
     * Dark Mode Generation
     * --------------------------------------------------------
     */

    static assignDarkValues(

        collection,

        tokens

    ) {

        const darkId =
            this.getModeId(
                collection,
                "Dark"
            );

        if (!darkId) {
            return;
        }

        tokens.forEach(token => {

            const variable =
                this.findVariable(

                    collection,

                    token.token

                );

            if (!variable) {
                return;
            }

            /**
             * Basic Sprint 2 strategy.
             *
             * Sprint 3:
             * Use OKLCH engine.
             */

            variable.setValueForMode(

                darkId,

                this.hexToFigmaColor(
                    token.hex
                )

            );

        });

    }

    /**
     * --------------------------------------------------------
     * High Contrast
     * --------------------------------------------------------
     */

    static assignHighContrastValues(

        collection,

        tokens

    ) {

        const hcId =
            this.getModeId(
                collection,
                "High Contrast"
            );

        if (!hcId) {
            return;
        }

        tokens.forEach(token => {

            const variable =
                this.findVariable(

                    collection,

                    token.token

                );

            if (!variable) {
                return;
            }

            variable.setValueForMode(

                hcId,

                this.hexToFigmaColor(
                    token.hex
                )

            );

        });

    }

    /**
     * --------------------------------------------------------
     * Semantic Alias Variables
     * --------------------------------------------------------
     */

    static createAliasVariable(

        collection,

        aliasName,

        targetVariable

    ) {

        const variable =
            this.createColorVariable(

                collection,

                aliasName

            );

        collection.modes.forEach(mode => {

            variable.setValueForMode(

                mode.modeId,

                {
                    type: "VARIABLE_ALIAS",

                    id:
                        targetVariable.id
                }

            );

        });

        return variable;

    }

}
```

## Example Usage

### Create Collection + Variables

```js
import { VariableEngine }
from "./variable-engine.js";

const result =
    VariableEngine
        .createRampVariables(

            "Design System",

            state.ramp

        );

console.log(
    result.count
);
```

## Example Variables Generated

Design System:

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

## Sprint 2 Progress

- ✅ `variable-engine.js`

Next file:

`semantic-engine.js`

This module will automatically create aliases such as:

```text
color.action.primary
color.action.primary-hover
color.action.primary-active

color.text.primary
color.text.secondary

color.surface.default
color.surface.subtle

color.border.default
color.focus.ring
```

mapped to your generated color ramp.