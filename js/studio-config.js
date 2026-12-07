import { ASSET_VARIANTS, STUDIO_ASSETS } from "./studio-assets.js";
import { fontEntry, fontStack, headingFont } from "./font-catalog.js";

export const DEFAULT_CONFIG = {
    foundations:{spacing:4,fontSize:14,lineHeight:1.5,fontFamily:"Inter",headingFamily:"inherit",typeRatio:1.2,headingLeading:1.18,bodyTracking:0,headingTracking:-.02,headingWeight:700,readingMeasure:65},
    button:{variant:"Primary",size:"md",radius:8,paddingX:16,paddingY:8,icon:"none",state:"default"},
    header:{brand:"EVERYDAY / STUDIO",tagline:"Fewer things. Better choices.",showBag:true,showNavigation:true,showMenu:true,breakpoint:350}
};
export function normalizeConfig(value = {}) {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid Studio settings.");
    const result = {};
    for (const group of Object.keys(DEFAULT_CONFIG)) {
        if(value[group]!==undefined && (!value[group] || typeof value[group]!=="object" || Array.isArray(value[group])))throw new Error(`Invalid ${group} settings.`);
        result[group]={};
        for(const [key,fallback]of Object.entries(DEFAULT_CONFIG[group]))result[group][key]=value[group]?.[key]===undefined?fallback:value[group][key];
    }
    const number = (group,key,min,max) => {
        const item = result[group][key];
        if (typeof item !== "number" || !Number.isFinite(item) || item<min || item>max) throw new Error(`${group}: ${key} must be between ${min} and ${max}.`);
    };
    number("foundations","spacing",2,8); number("foundations","fontSize",12,20); number("foundations","lineHeight",1.2,2);
    number("foundations","typeRatio",1,1.6);number("foundations","headingLeading",1,1.6);
    number("foundations","bodyTracking",-.02,.1);number("foundations","headingTracking",-.08,.1);number("foundations","readingMeasure",45,90);
    if(![400,700].includes(result.foundations.headingWeight))throw new Error("Choose Regular or Bold for headings.");
    if(result.foundations.headingFamily!=="inherit" && !fontEntry(result.foundations.headingFamily))throw new Error("Choose a supported heading font.");
    number("button","radius",0,32); number("button","paddingX",4,32); number("button","paddingY",4,24); number("header","breakpoint",280,1200);
    if (!fontEntry(result.foundations.fontFamily)) throw new Error("Choose a font from the open-source font catalogue.");
    const heading=fontEntry(headingFont(result.foundations));
    if(value.foundations?.headingWeight===undefined && !heading.weights.includes(result.foundations.headingWeight))result.foundations.headingWeight=heading.weights[0];
    if(!heading.weights.includes(result.foundations.headingWeight))throw new Error(`${heading.family} supports Regular (400) only.`);
    if (!ASSET_VARIANTS.includes(result.button.variant) || !["sm","md","lg"].includes(result.button.size)
        || !["default","hover","active","focus","selected","disabled"].includes(result.button.state)) throw new Error("Choose a valid button variant, size, and state.");
    if (result.button.icon !== "none" && STUDIO_ASSETS[result.button.icon]?.kind !== "icon") throw new Error("Choose an available button icon.");
    for (const key of ["brand","tagline"]) if (typeof result.header[key] !== "string" || !result.header[key].trim() || result.header[key].length>80) throw new Error(`Header ${key} must contain 1–80 characters.`);
    for (const key of ["showBag","showNavigation","showMenu"]) if (typeof result.header[key] !== "boolean") throw new Error("Invalid header visibility setting.");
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
    return `:root { ${website ? "--space-unit" : "--spacing"}:${f.spacing}px; --button-radius:${b.radius}px; --button-pad-x:${b.paddingX}px; --button-pad-y:${b.paddingY}px; }
${typographyCSS(config)}
[data-button-state] { font-size:${({sm:14,md:16,lg:18}[b.size])*f.fontSize/14}px; }
.ds-button.ds-button { font-size:${16*f.fontSize/14}px; }
.ds-button.ds-button--sm { font-size:${14*f.fontSize/14}px; }
.ds-button.ds-button--lg { font-size:${18*f.fontSize/14}px; }
${!config.header.showMenu ? '[data-mobile-site] .part-site-nav { display:grid; }' : ""}`;
}
