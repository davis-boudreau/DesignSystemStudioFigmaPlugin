import { ASSET_VARIANTS, STUDIO_ASSETS } from "./studio-assets.js";

export const DEFAULT_CONFIG = {
    foundations:{spacing:4,fontSize:14,lineHeight:1.5,fontFamily:"Inter"},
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
    number("button","radius",0,32); number("button","paddingX",4,32); number("button","paddingY",4,24); number("header","breakpoint",280,1200);
    if (!["Inter","Roboto"].includes(result.foundations.fontFamily)) throw new Error("Choose Inter or Roboto.");
    if (!ASSET_VARIANTS.includes(result.button.variant) || !["sm","md","lg"].includes(result.button.size)
        || !["default","hover","active","focus","selected","disabled"].includes(result.button.state)) throw new Error("Choose a valid button variant, size, and state.");
    if (result.button.icon !== "none" && STUDIO_ASSETS[result.button.icon]?.kind !== "icon") throw new Error("Choose an available button icon.");
    for (const key of ["brand","tagline"]) if (typeof result.header[key] !== "string" || !result.header[key].trim() || result.header[key].length>80) throw new Error(`Header ${key} must contain 1–80 characters.`);
    for (const key of ["showBag","showNavigation","showMenu"]) if (typeof result.header[key] !== "boolean") throw new Error("Invalid header visibility setting.");
    return result;
}

export function configurationCSS(config, website = false) {
    const f=config.foundations, b=config.button;
    return `:root { ${website ? "--space-unit" : "--spacing"}:${f.spacing}px; --font-body:"${f.fontFamily}",system-ui,sans-serif; --button-radius:${b.radius}px; --button-pad-x:${b.paddingX}px; --button-pad-y:${b.paddingY}px; }
body { font-family:var(--font-body); font-size:${f.fontSize}px; line-height:${f.lineHeight}; }
.ds-button.ds-button { font-size:${16*f.fontSize/14}px; }
.ds-button.ds-button--sm { font-size:${14*f.fontSize/14}px; }
.ds-button.ds-button--lg { font-size:${18*f.fontSize/14}px; }
${!config.header.showMenu ? '[data-mobile-site] .part-site-nav { display:grid; }' : ""}`;
}
