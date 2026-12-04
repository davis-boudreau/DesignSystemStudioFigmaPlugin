# Sprint 1: Ramp Generator

[`js/ramp-generator.js`](./ramp-generator.js)

This implementation is designed specifically for the ColorEngine provided earlier.

Key design goals:

- Uses OKLCH as the source of truth.
- Preserves hue across the ramp.
- Adjusts chroma progressively to prevent muddy shadows and neon highlights.
- Produces a Tailwind-inspired 50 → 950 scale.
- Returns all values needed by the plugin UI:
  - Step
  - Token
  - HEX
  - RGB
  - OKLCH

## Implementation

```js
/**
 * ============================================================
 * Design System Studio
 * Ramp Generator
 * ------------------------------------------------------------
 * Generates:
 *
 * 50
 * 100
 * 200
 * 300
 * 400
 * 500
 * 600
 * 700
 * 800
 * 900
 * 950
 *
 * Uses OKLCH interpolation.
 *
 * Tailwind-inspired perceptual color scaling.
 * Source color is typically the 500 token.
 * ============================================================
 */

import { ColorEngine } from "./color-engine.js";

/**
 * Lightness targets.
 *
 * The 500 token is the supplied brand color.
 */
const LIGHTNESS_CURVE = {

    50:  0.98,
    100: 0.95,
    200: 0.90,
    300: 0.82,
    400: 0.72,

    500: null,

    600: 0.55,
    700: 0.48,
    800: 0.40,
    900: 0.32,
    950: 0.22

};

/**
 * Chroma scaling.
 *
 * Lighter colors lose saturation.
 * Darker colors lose saturation to avoid
 * artificial clipping and muddy shadows.
 */
const CHROMA_CURVE = {

    50:  0.05,
    100: 0.10,
    200: 0.25,
    300: 0.50,
    400: 0.80,

    500: 1.00,

    600: 0.92,
    700: 0.82,
    800: 0.70,
    900: 0.55,
    950: 0.40

};

export class RampGenerator {

    /**
     * Generate a complete 50-950 scale.
     *
     * @param {string} baseHex
     * @param {string} family
     *
     * @returns {Array}
     */
    static generate(
        baseHex,
        family = "primary"
    ) {

        const base =
            ColorEngine.hexToOklch(baseHex);

        const ramp = [];

        const steps = [
            50,
            100,
            200,
            300,
            400,
            500,
            600,
            700,
            800,
            900,
            950
        ];

        for (const step of steps) {

            const target =
                this.generateStep(
                    step,
                    family,
                    base
                );

            ramp.push(target);

        }

        return ramp;

    }

    /**
     * Generate one token.
     */
    static generateStep(
        step,
        family,
        base
    ) {

        let L;
        let C;

        if (step === 500) {

            L = base.L;
            C = base.C;

        } else {

            L =
                LIGHTNESS_CURVE[step];

            C =
                base.C *
                CHROMA_CURVE[step];
        }

        const H = base.H;

        const oklch = {
            L,
            C,
            H
        };

        const rgb =
            ColorEngine.oklchToRgb(
                oklch
            );

        const hex =
            ColorEngine.rgbToHex(
                rgb.r,
                rgb.g,
                rgb.b
            );

        return {

            step,

            token:
                `color.${family}.${step}`,

            cssVariable:
                `--ds-${family}-${step}`,

            hex,

            rgb,

            oklch,

            oklchString:
                ColorEngine.formatOklch(
                    oklch
                )

        };

    }

}
```

## Example Usage

```js
import { RampGenerator }
from "./ramp-generator.js";

const ramp =
    RampGenerator.generate(
        "#3B82F6",
        "primary"
    );

console.log(ramp);
```

## Sample Output

```js
[
    {
        step: 50,
        token: "color.primary.50",
        cssVariable: "--ds-primary-50",
        hex: "#F5FAFF",
        rgb: {
            r: 245,
            g: 250,
            b: 255
        },
        oklchString:
            "oklch(98.0% 0.009 259.4)"
    },

    ...

    {
        step: 500,
        token: "color.primary.500",
        cssVariable: "--ds-primary-500",
        hex: "#3B82F6"
    },

    ...

    {
        step: 950,
        token: "color.primary.950",
        cssVariable: "--ds-primary-950",
        hex: "#0C1D4A"
    }
]
```

## Next Sprint 1 File

The next production-quality module should be:

`js/contrast-engine.js`

This should calculate:

- Relative luminance
- Contrast ratio
- AA compliance
- AAA compliance
- Recommended foreground (black/white)

for every generated token.

That information will drive both the Figma UI and the future semantic token generation system.