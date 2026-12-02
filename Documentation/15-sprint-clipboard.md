# Sprint 1: Clipboard Utilities

[`js/clipboard.js`](./clipboard.js)

This module provides a modern clipboard abstraction for the plugin UI and gracefully falls back when the Clipboard API is unavailable.

It also provides user feedback hooks that will integrate cleanly with your future notification system.

## Implementation

```js
/**
 * ============================================================
 * Design System Studio
 * Clipboard Utilities
 * ------------------------------------------------------------
 * Features
 *
 * • Copy text to clipboard
 * • Browser fallback support
 * • Promise-based API
 * • Optional notifications
 *
 * Used by:
 *
 * - Token Inspector
 * - CSS Export
 * - Tailwind Export
 * - Design Token Export
 *
 * ============================================================
 */

/**
 * Copy text to clipboard.
 *
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyToClipboard(text) {

    try {

        if (
            navigator.clipboard &&
            window.isSecureContext
        ) {

            await navigator.clipboard.writeText(
                text
            );

            console.info(
                "Copied to clipboard."
            );

            return true;

        }

        return fallbackCopy(text);

    } catch (error) {

        console.error(
            "Clipboard error:",
            error
        );

        return false;

    }

}

/**
 * Legacy fallback.
 */
function fallbackCopy(text) {

    try {

        const textarea =
            document.createElement(
                "textarea"
            );

        textarea.value = text;

        textarea.style.position =
            "fixed";

        textarea.style.left =
            "-9999px";

        textarea.style.top =
            "-9999px";

        document.body.appendChild(
            textarea
        );

        textarea.focus();
        textarea.select();

        const success =
            document.execCommand(
                "copy"
            );

        document.body.removeChild(
            textarea
        );

        return success;

    } catch (error) {

        console.error(
            "Fallback copy error:",
            error
        );

        return false;

    }

}

/**
 * Copy CSS variable.
 *
 * Example:
 *
 * copyCssVariable(
 *   "--ds-primary-500",
 *   "#3B82F6"
 * );
 */
export async function copyCssVariable(
    variable,
    value
) {

    const output =
        `${variable}: ${value};`;

    return copyToClipboard(
        output
    );

}

/**
 * Copy token name.
 *
 * Example:
 *
 * color.primary.500
 */
export async function copyTokenName(
    token
) {

    return copyToClipboard(
        token
    );

}

/**
 * Copy HEX.
 */
export async function copyHex(
    hex
) {

    return copyToClipboard(
        hex
    );

}

/**
 * Copy RGB.
 */
export async function copyRgb(
    rgb
) {

    const value =
`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;

    return copyToClipboard(
        value
    );

}

/**
 * Copy OKLCH.
 */
export async function copyOklch(
    oklchString
) {

    return copyToClipboard(
        oklchString
    );

}

/**
 * Copy complete CSS export.
 */
export async function copyCssExport(
    ramp
) {

    const lines = [];

    lines.push(":root {");

    ramp.forEach(token => {

        lines.push(
            `  ${token.cssVariable}: ${token.hex};`
        );

    });

    lines.push("}");

    return copyToClipboard(
        lines.join("\n")
    );

}

/**
 * Copy Tailwind v4 theme block.
 */
export async function copyTailwindExport(
    ramp
) {

    const lines = [];

    lines.push("@theme {");

    ramp.forEach(token => {

        lines.push(
            `  --color-primary-${token.step}: ${token.oklchString};`
        );

    });

    lines.push("}");

    return copyToClipboard(
        lines.join("\n")
    );

}
```

## Uses in `app.js`

### Copy HEX

```js
import {
  copyHex
} from "./clipboard.js";

copyHex(token.hex);
```

### Copy CSS Variables

```js
import {
  copyCssExport
} from "./clipboard.js";

copyCssExport(state.ramp);
```

### Copy Tailwind Theme

```js
import {
  copyTailwindExport
} from "./clipboard.js";

copyTailwindExport(state.ramp);
```

## Sprint 1 Progress

Completed:

- ✅ `color-engine.js`
- ✅ `ramp-generator.js`
- ✅ `contrast-engine.js`
- ✅ `app.js`
- ✅ `clipboard.js`

Remaining:

- 🔲 `studio.css` (responsive Tailwind-style layout)
- 🔲 `ui.html` (full plugin interface)
- 🔲 `manifest.json` review
- 🔲 `code.js` Figma messaging layer

Once those are generated, you'll have the first genuinely functional Sprint 1 version of Design System Studio ready to test in Figma.