/**
 * ============================================================
 * Design System Studio
 * Color Engine
 * ------------------------------------------------------------
 * Internal Source of Truth:
 *     OKLCH
 *
 * Supported Conversions:
 *     HEX
 *     RGB
 *     OKLCH
 *
 * References:
 *     CSS Color Module Level 4
 *     Tailwind CSS v4
 *     Bjorn Ottosson's OKLab / OKLCH
 *
 * ============================================================
 */

export class ColorEngine {

    /**
     * HEX -> RGB
     */
    static hexToRgb(hex) {

        if (typeof hex !== "string" || !/^#[0-9a-f]{6}$/i.test(hex)) {
            throw new Error("Enter a six-digit HEX color, for example #3B82F6.");
        }

        const clean = hex.replace("#", "");

        const value = parseInt(clean, 16);

        return {
            r: (value >> 16) & 255,
            g: (value >> 8) & 255,
            b: value & 255
        };

    }

    /**
     * RGB -> HEX
     */
    static rgbToHex(r, g, b) {

        return "#" +
            [r, g, b]
                .map(v => v.toString(16).padStart(2, "0"))
                .join("")
                .toUpperCase();

    }

    /**
     * RGB -> Linear RGB
     */
    static srgbToLinear(value) {

        value /= 255;

        if (value <= 0.04045) {
            return value / 12.92;
        }

        return Math.pow(
            (value + 0.055) / 1.055,
            2.4
        );

    }

    /**
     * Linear RGB -> sRGB
     */
    static linearToSrgb(value) {

        if (value <= 0.0031308) {
            value *= 12.92;
        } else {
            value =
                1.055 *
                Math.pow(value, 1 / 2.4) -
                0.055;
        }

        return Math.round(
            Math.max(0, Math.min(1, value)) * 255
        );

    }

    /**
     * RGB -> OKLab
     */
    static rgbToOklab(rgb) {

        const r = this.srgbToLinear(rgb.r);
        const g = this.srgbToLinear(rgb.g);
        const b = this.srgbToLinear(rgb.b);

        const l =
            0.4122214708 * r +
            0.5363325363 * g +
            0.0514459929 * b;

        const m =
            0.2119034982 * r +
            0.6806995451 * g +
            0.1073969566 * b;

        const s =
            0.0883024619 * r +
            0.2817188376 * g +
            0.6299787005 * b;

        const lRoot = Math.cbrt(l);
        const mRoot = Math.cbrt(m);
        const sRoot = Math.cbrt(s);

        return {

            L:
                0.2104542553 * lRoot +
                0.7936177850 * mRoot -
                0.0040720468 * sRoot,

            a:
                1.9779984951 * lRoot -
                2.4285922050 * mRoot +
                0.4505937099 * sRoot,

            b:
                0.0259040371 * lRoot +
                0.7827717662 * mRoot -
                0.8086757660 * sRoot
        };

    }

    /**
     * OKLab -> RGB
     */
    static oklabToLinearRgb({ L, a, b }) {

        const l =
            Math.pow(
                L +
                0.3963377774 * a +
                0.2158037573 * b,
                3
            );

        const m =
            Math.pow(
                L -
                0.1055613458 * a -
                0.0638541728 * b,
                3
            );

        const s =
            Math.pow(
                L -
                0.0894841775 * a -
                1.2914855480 * b,
                3
            );

        const r =
            4.0767416621 * l -
            3.3077115913 * m +
            0.2309699292 * s;

        const g =
            -1.2684380046 * l +
            2.6097574011 * m -
            0.3413193965 * s;

        const blue =
            -0.0041960863 * l -
            0.7034186147 * m +
            1.7076147010 * s;

        return {
            r,
            g,
            b: blue
        };

    }

    static oklabToRgb(lab) {
        const rgb = this.oklabToLinearRgb(lab);
        return { r: this.linearToSrgb(rgb.r), g: this.linearToSrgb(rgb.g), b: this.linearToSrgb(rgb.b) };
    }

    static isWithinSRGB({ L, C, H }) {
        const radians = H * Math.PI / 180;
        const rgb = this.oklabToLinearRgb({ L, a: C * Math.cos(radians), b: C * Math.sin(radians) });
        return Object.values(rgb).every(channel => Number.isFinite(channel) && channel >= -1e-7 && channel <= 1 + 1e-7);
    }

    static clampChroma(color) {
        const mapped = { L: Math.max(0, Math.min(1, color.L)), C: color.C < 1e-7 ? 0 : color.C, H: color.H };
        if (this.isWithinSRGB(mapped)) return mapped;
        let low = 0, high = mapped.C;
        for (let i = 0; i < 24; i++) {
            const C = (low + high) / 2;
            if (this.isWithinSRGB({ ...mapped, C })) low = C;
            else high = C;
        }
        return { ...mapped, C: low };
    }

    /**
     * RGB -> OKLCH
     */
    static rgbToOklch(rgb) {

        const lab = this.rgbToOklab(rgb);

        const C = Math.sqrt(
            lab.a * lab.a +
            lab.b * lab.b
        );

        let H =
            Math.atan2(
                lab.b,
                lab.a
            ) * 180 / Math.PI;

        if (H < 0) {
            H += 360;
        }

        return {
            L: lab.L,
            C,
            H
        };

    }

    /**
     * OKLCH -> RGB
     */
    static oklchToRgb({ L, C, H }) {

        const radians =
            H * Math.PI / 180;

        const lab = {
            L,
            a: C * Math.cos(radians),
            b: C * Math.sin(radians)
        };

        return this.oklabToRgb(lab);

    }

    /**
     * HEX -> OKLCH
     */
    static hexToOklch(hex) {

        return this.rgbToOklch(
            this.hexToRgb(hex)
        );

    }

    /**
     * OKLCH -> HEX
     */
    static oklchToHex(oklch) {

        const rgb =
            this.oklchToRgb(oklch);

        return this.rgbToHex(
            rgb.r,
            rgb.g,
            rgb.b
        );

    }

    /**
     * Output CSS OKLCH string
     */
    static formatOklch(o) {

        return `oklch(${(
            o.L * 100
        ).toFixed(1)}% ${o.C.toFixed(3)} ${o.H.toFixed(1)})`;

    }

}
