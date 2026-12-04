# Sprint 1: Contrast Engine

`js/contrast-engine.js`

This implementation is designed to work directly with the ColorEngine and RampGenerator modules we've already created.

Features:

- ✅ Relative Luminance (WCAG 2.2)
- ✅ Contrast Ratio Calculation
- ✅ AA Validation
- ✅ AAA Validation
- ✅ Recommended Text Color
- ✅ Batch Analysis for Entire Ramp
- ✅ Figma-Ready Results

## Implementation

```js
/**
 * ============================================================
 * Design System Studio
 * Contrast Engine
 * ------------------------------------------------------------
 * WCAG 2.2 Contrast Calculations
 *
 * Features:
 *   - Relative Luminance
 *   - Contrast Ratio
 *   - AA Compliance
 *   - AAA Compliance
 *   - Ideal Foreground Selection
 *
 * References:
 *   WCAG 2.2
 *   https://www.w3.org/TR/WCAG22/
 *
 * ============================================================
 */

import { ColorEngine }
from "./color-engine.js";

export class ContrastEngine {

    /**
     * Relative luminance
     * WCAG formula
     */
    static luminance(rgb) {

        const toLinear = (value) => {

            value /= 255;

            return value <= 0.03928
                ? value / 12.92
                : Math.pow(
                    (value + 0.055) / 1.055,
                    2.4
                );

        };

        const r = toLinear(rgb.r);
        const g = toLinear(rgb.g);
        const b = toLinear(rgb.b);

        return (
            0.2126 * r +
            0.7152 * g +
            0.0722 * b
        );

    }

    /**
     * Contrast ratio
     */
    static contrastRatio(colorA, colorB) {

        const l1 =
            this.luminance(colorA);

        const l2 =
            this.luminance(colorB);

        const lighter =
            Math.max(l1, l2);

        const darker =
            Math.min(l1, l2);

        return (
            (lighter + 0.05) /
            (darker + 0.05)
        );

    }

    /**
     * Text compliance
     */
    static validate(ratio) {

        return {

            AA:
                ratio >= 4.5,

            AAA:
                ratio >= 7.0,

            LargeAA:
                ratio >= 3.0,

            LargeAAA:
                ratio >= 4.5

        };

    }

    /**
     * Compare against white
     */
    static onWhite(rgb) {

        const white = {
            r: 255,
            g: 255,
            b: 255
        };

        const ratio =
            this.contrastRatio(
                rgb,
                white
            );

        const compliance =
            this.validate(ratio);

        return {

            ratio:
                ratio.toFixed(2),

            ...compliance

        };

    }

    /**
     * Compare against black
     */
    static onBlack(rgb) {

        const black = {
            r: 0,
            g: 0,
            b: 0
        };

        const ratio =
            this.contrastRatio(
                rgb,
                black
            );

        const compliance =
            this.validate(ratio);

        return {

            ratio:
                ratio.toFixed(2),

            ...compliance

        };

    }

    /**
     * Determine ideal foreground text
     */
    static recommendedTextColor(rgb) {

        const white = {
            r: 255,
            g: 255,
            b: 255
        };

        const black = {
            r: 0,
            g: 0,
            b: 0
        };

        const whiteRatio =
            this.contrastRatio(
                rgb,
                white
            );

        const blackRatio =
            this.contrastRatio(
                rgb,
                black
            );

        return blackRatio > whiteRatio
            ? "#000000"
            : "#FFFFFF";

    }

    /**
     * Full token analysis
     */
    static analyzeHex(hex) {

        const rgb =
            ColorEngine.hexToRgb(hex);

        const onWhite =
            this.onWhite(rgb);

        const onBlack =
            this.onBlack(rgb);

        const text =
            this.recommendedTextColor(
                rgb
            );

        return {

            hex,

            rgb,

            contrastWhite:
                onWhite,

            contrastBlack:
                onBlack,

            recommendedText:
                text

        };

    }

    /**
     * Analyze ramp token
     */
    static analyzeToken(token) {

        const accessibility =
            this.analyzeHex(
                token.hex
            );

        return {

            ...token,

            accessibility

        };

    }

    /**
     * Analyze entire ramp
     */
    static analyzeRamp(ramp) {

        return ramp.map(token =>
            this.analyzeToken(token)
        );

    }

}
```

## Example Usage

```js
import { RampGenerator }
from "./ramp-generator.js";

import { ContrastEngine }
from "./contrast-engine.js";

const ramp =
    RampGenerator.generate(
        "#3B82F6"
    );

const results =
    ContrastEngine.analyzeRamp(
        ramp
    );

console.log(results);
```

## Example Result

For:

Primary 500: `#3B82F6`

The plugin receives an object like this (some fields omitted):

```js
{
    step: 500,

    token:
        "color.primary.500",

    hex:
        "#3B82F6",

    rgb: {
        r: 59,
        g: 130,
        b: 246
    },

    accessibility: {

        contrastWhite: {
            ratio: "3.68",
            AA: false,
            AAA: false
        },

        contrastBlack: {
            ratio: "5.71",
            AA: true,
            AAA: false
        },

        recommendedText:
            "#000000"
    }
}
```

## How the UI Will Use It

Each swatch can display:

- 500
- `color.primary.500`
- `#3B82F6`
- `rgb(59 130 246)`
- `oklch(62.3% 0.188 259)`
- White: 3.68
- Black: 5.71
- Text: Black

And color the compliance badges:

- AA ✓
- AAA ✗

This completes the Sprint 1 accessibility engine and gives the next module (`app.js`) everything it needs to render a professional token inspector similar to Tailwind, Radix Colors, Adobe Spectrum, and Fluent UI design tooling.