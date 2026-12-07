import { CONFIGURATION_FIELDS, configurationDefaults } from "./configuration-fields.js";
import { fontEntry, fontStack, headingFont } from "./font-catalog.js";
import { assetButtonWeight, resolveButtonGeometry } from "./components/button.js";

export const DEFAULT_CONFIG = configurationDefaults();

function validateField(field, value) {
    if (field.type === "number") {
        if (typeof value !== "number" || !Number.isFinite(value) || value < field.min || value > field.max) {
            throw new Error(field.group + ": " + field.key + " must be between " + field.min + " and " + field.max + ".");
        }
    } else if (field.type === "select") {
        if (!field.choices.some(([choice]) => choice === value)) throw new Error(field.error ?? "Choose a valid " + field.label.toLowerCase() + ".");
    } else if (field.type === "checkbox") {
        if (typeof value !== "boolean") throw new Error("Invalid " + field.group + " visibility setting.");
    } else if (field.type === "text") {
        if (typeof value !== "string" || !value.trim() || value.length > field.maxLength) {
            throw new Error(field.group + ": " + field.key + " must contain 1 to " + field.maxLength + " characters.");
        }
    } else throw new Error("Unsupported configuration field type: " + field.type);
}

export function normalizeConfig(value = {}) {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid Studio settings.");
    const result = configurationDefaults();
    for (const group of Object.keys(result)) {
        if (value[group] !== undefined && (!value[group] || typeof value[group] !== "object" || Array.isArray(value[group]))) throw new Error("Invalid " + group + " settings.");
    }
    for (const field of CONFIGURATION_FIELDS) {
        const supplied = value[field.group]?.[field.key];
        const setting = supplied === undefined ? field.default : supplied;
        validateField(field, setting);
        result[field.group][field.key] = setting;
    }
    // Font capabilities remain an explicit cross-field rule, not a schema language.
    const heading = fontEntry(headingFont(result.foundations));
    if (value.foundations?.headingWeight === undefined && !heading.weights.includes(result.foundations.headingWeight)) result.foundations.headingWeight = heading.weights[0];
    if (!heading.weights.includes(result.foundations.headingWeight)) throw new Error(heading.family + " supports Regular (400) only.");
    return result;
}

export function typographyCSS(config) {
    const f=config.foundations, scale=f.fontSize/14, ratio=f.typeRatio/1.2;
    return `:root { --font-body:${fontStack(f.fontFamily)}; --font-heading:${f.headingFamily==="inherit"?"var(--font-body)":fontStack(f.headingFamily)};
  --font-size-base:${f.fontSize}px; --type-ratio:${f.typeRatio}; --body-leading:${f.lineHeight}; --heading-leading:${f.headingLeading};
  --body-letter-spacing:${f.bodyTracking}em; --heading-letter-spacing:${f.headingTracking}em; --heading-tracking:${f.headingTracking}em; --heading-weight:${f.headingWeight}; --reading-measure:${f.readingMeasure}ch;
  --text-h3:${16*scale*ratio}px; --text-hero-min:${30*scale*ratio**2}px; --text-hero-max:${38*scale*ratio**2}px; }
body { font-family:var(--font-body); font-size:var(--font-size-base); line-height:var(--body-leading); letter-spacing:var(--body-letter-spacing); font-synthesis:none; }
:is(h1,h2,h3), [data-mobile-site] :is(h1,h2,h3) { font-family:var(--font-heading); font-weight:var(--heading-weight); line-height:var(--heading-leading); letter-spacing:var(--heading-letter-spacing); }
[data-mobile-site] .part-store { font-family:var(--font-heading); font-weight:var(--heading-weight); letter-spacing:var(--heading-letter-spacing); }
button,input,[data-button-state] { font-family:var(--font-body); line-height:var(--body-leading); letter-spacing:var(--body-letter-spacing); }
p { max-inline-size:var(--reading-measure); }`;
}

export function configurationCSS(config, website = false) {
    const f=config.foundations, b=config.button;
    return `:root { ${website ? "--space-unit" : "--spacing"}:${f.spacing}px; --button-radius:${b.radius}px; --button-pad-x:${b.paddingX}px; --button-pad-y:${b.paddingY}px; --button-gap:${resolveButtonGeometry(b,f).gap}px; --button-font-weight:${assetButtonWeight(f)}; }
${typographyCSS(config)}
[data-button-state] { font-size:${({sm:14,md:16,lg:18}[b.size])*f.fontSize/14}px; }
.ds-button.ds-button { font-size:${16*f.fontSize/14}px; }
.ds-button.ds-button--sm { font-size:${14*f.fontSize/14}px; }
.ds-button.ds-button--lg { font-size:${18*f.fontSize/14}px; }
${!config.header.showMenu ? '[data-mobile-site] .part-site-nav { display:grid; }' : ""}`;
}
