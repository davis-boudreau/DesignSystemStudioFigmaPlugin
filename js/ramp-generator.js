import { ColorEngine } from "./color-engine.js";

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const TINT = { 50: 0.95, 100: 0.88, 200: 0.72, 300: 0.48, 400: 0.25 };
const SHADE = { 600: 0.84, 700: 0.72, 800: 0.58, 900: 0.43, 950: 0.28 };
const CHROMA = { 50: 0.05, 100: 0.10, 200: 0.25, 300: 0.50, 400: 0.80, 500: 1, 600: 0.92, 700: 0.82, 800: 0.70, 900: 0.55, 950: 0.40 };

export class RampGenerator {
    static generate(baseHex, family = "primary") {
        const base = ColorEngine.hexToOklch(baseHex);
        base.L = Math.max(0, Math.min(1, base.L));
        return STEPS.map(step => {
            const token = this.generateStep(step, family, base);
            // Preserve the entered brand exactly, including boundary sRGB colors.
            if (step === 500) {
                token.hex = baseHex.toUpperCase();
                token.rgb = ColorEngine.hexToRgb(token.hex);
            }
            return token;
        });
    }

    static generateStep(step, family, base) {
        const L = step < 500 ? base.L + (1 - base.L) * TINT[step]
            : step > 500 ? base.L * SHADE[step] : base.L;
        const oklch = ColorEngine.clampChroma({ L, C: base.C * CHROMA[step], H: base.H });
        const rgb = ColorEngine.oklchToRgb(oklch);
        return {
            step, token: `color.${family}.${step}`, cssVariable: `--ds-${family}-${step}`,
            hex: ColorEngine.rgbToHex(rgb.r, rgb.g, rgb.b), rgb, oklch,
            oklchString: ColorEngine.formatOklch(oklch)
        };
    }
}
