import { referenceArtwork, referenceMenu, referenceButtonCSS } from "./reference-assets.js";
import { websiteRoleName } from "./website-token-names.js";

const svg = paths => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
export const STUDIO_ASSETS = {
    "site-concept": { name: "Website concept", kind: "image", width: 960, height: 720, svg: referenceArtwork },
    "weekend-kit": { name: "The Weekend Kit: tote and travel pouch", kind: "image", width: 640, height: 480,
        svg: '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" rx="28" fill="#EDF2F7"/><ellipse cx="320" cy="405" rx="240" ry="24" fill="#C5D0DD"/><path d="M120 155h250l25 240H95z" fill="#004780"/><path d="M175 165v-35a70 70 0 01140 0v35" fill="none" stroke="#495965" stroke-width="18"/><rect x="310" y="275" width="235" height="120" rx="18" fill="#CBDB2A"/><path d="M335 295h185" stroke="#495965" stroke-width="8" stroke-linecap="round"/><path d="M180 255h120M195 280h90" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/></svg>' },
    menu: { name: "Menu", kind: "icon", width:24, height:24, svg: referenceMenu },
    bag: { name: "Shopping bag", kind: "icon", width:24, height:24, svg:svg('<path d="M5 7h14l1 14H4z"/><path d="M9 8V6a3 3 0 016 0v2"/>') },
    arrow: { name: "Arrow right", kind: "icon", width:24, height:24, svg:svg('<path d="M4 12h16m-6-6 6 6-6 6"/>') },
    check: { name: "Check", kind: "icon", width:24, height:24, svg:svg('<path d="m5 12 4 4L19 6"/>') },
    heart: { name: "Heart", kind: "icon", width:24, height:24, svg:svg('<path d="M20 5a5 5 0 00-8 1 5 5 0 00-8-1C-1 10 7 17 12 21c5-4 13-11 8-16z"/>') },
    delivery: { name: "Delivery", kind: "icon", width:24, height:24, svg:svg('<path d="M1 4h13v13H1zM14 8h5l4 5v4h-9"/><circle cx="5" cy="18" r="3"/><circle cx="18" cy="18" r="3"/>') }
};

// Original artwork stays local. Theme colours are resolved when the recipe is
// created, so browser and native SVGs use exactly the same current assignments.
export function assetSVG(key, colors, theme, foreground = "Text") {
    const asset = STUDIO_ASSETS[key];
    if (!asset) throw new Error(`Unknown Studio asset: ${key}`);
    const replacements = { "#EDF2F7":"Surface muted", "#C5D0DD":"Border", "#FFFFFF":"Surface",
        "#004780":"Primary action", "#495965":"Secondary action", "#2F3B44":"Secondary action", "#CBDB2A":"Accent action", "#14253A":"Text" };
    return asset.svg.replace(/currentColor|#[0-9a-f]{6}/gi, value => colors.color(value === "currentColor" ? foreground : replacements[value.toUpperCase()] ?? foreground, theme).hex);
}

export function imageAsset(id, key, colors, theme, decorative = false, foreground = "Text") {
    const asset = STUDIO_ASSETS[key];
    return { id, tag:"img", text:"", children:[], attributes:{
        "data-studio-asset":key, "data-asset-kind":asset.kind,
        src:`data:image/svg+xml;charset=utf-8,${encodeURIComponent(assetSVG(key,colors,theme,foreground))}`,
        alt:decorative ? "" : asset.name, width:asset.width, height:asset.height,
        ...(decorative ? {"aria-hidden":"true"} : {})
    }};
}

export const ASSET_VARIANTS = ["Primary", "Secondary", "Accent", "Destructive", "Success", "Warning", "Outline", "Text"];
export const ASSET_SIZES = { sm:{padding:6.4,size:14,minHeight:38.4}, md:{padding:8,size:16,minHeight:48}, lg:{padding:9.76,size:18,minHeight:58.56} };

export function applyButtonAsset(part, variant, colors, theme, styles, size = "md", extra = {}) {
    const base = `${variant} action`, lower = variant.toLowerCase();
    Object.assign(part.attributes, { class:`ds-button ds-button--${lower}${size === "md" ? "" : ` ds-button--${size}`}`,
        "data-asset-button":lower, "data-asset-size":size, ...extra });
    styles[part.id] = { ...styles[part.id], background:colors.color(base,theme), color:colors.color(`On ${lower}`,theme),
        border:colors.color(`${base} border`,theme), borderWidth:1, borderStyle:"solid", radius:8, ...ASSET_SIZES[size] };
    return part;
}

export function assetButtonCSS(palette) {
    const names = new Map(palette.semantics.map(role => [websiteRoleName(role),`--${role.key}`]));
    names.set("--button-focus","--focus");
    const rewrite = css => css.replace(/--[a-z0-9-]+/g, name => names.get(name) ?? name)
        .replaceAll(':hover:not(:disabled)',':hover:not(:disabled):not([aria-busy="true"]):not([aria-disabled="true"])')
        .replaceAll(':active:not(:disabled)',':active:not(:disabled):not([aria-busy="true"]):not([aria-disabled="true"])');
    const extensions = ASSET_VARIANTS.map(variant => {
        const lower = variant.toLowerCase(), prefix = variant === "Text" ? "text-action" : lower;
        return `.ds-button--${lower} { background-color: var(--${lower}-action); color: var(--on-${lower}); border-color: var(--${lower}-action-border); }
${["hover","active","focus","selected","disabled"].map(state => {
    const selector = {hover:":hover",active:":active",focus:":focus-visible",selected:'[aria-pressed="true"]',disabled:":disabled"}[state];
    return `.ds-button--${lower}${selector}${state === "disabled" ? "" : ':not(:disabled):not([aria-busy="true"])'} { background-color:var(--${prefix}-${state}); color:var(--on-${lower}-${state}); border-color:var(--${lower}-${state}-border); }`;
}).join("\n")}`;
    }).join("\n");
    return `/* Reused Basic/Advanced button system; semantic values come from the Studio. */
:root { --button-pad-x:16px; --button-pad-y:8px; --button-min-height:48px; --button-radius:8px; --button-border-width:1px; --button-font-weight:600; --button-focus-width:3px; --button-motion:150ms; }
${rewrite(referenceButtonCSS)}
${extensions}
/* Component classes take precedence over per-node fallback paint declarations. */
.ds-button.ds-button { display:inline-flex; flex-direction:row; align-items:center; justify-content:center; gap:.5em; min-height:var(--button-min-height); padding:var(--button-pad-y) var(--button-pad-x); font-size:1rem; font-weight:var(--button-font-weight); border-radius:var(--button-radius); }
.ds-button.ds-button--sm { min-height:calc(var(--button-min-height)*.8); padding:calc(var(--button-pad-y)*.8) calc(var(--button-pad-x)*.8); font-size:.875rem; }
.ds-button.ds-button--lg { min-height:calc(var(--button-min-height)*1.22); padding:calc(var(--button-pad-y)*1.22) calc(var(--button-pad-x)*1.22); font-size:1.125rem; }
.ds-button[aria-busy="true"] { pointer-events:none; }
`;
}
