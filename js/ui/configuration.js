import { DEFAULT_CONFIG, normalizeConfig } from "../studio-config.js";
import { STUDIO_ASSETS, ASSET_VARIANTS } from "../studio-assets.js";
import { FONT_CATALOG, fontEntry, headingFont } from "../font-catalog.js";
import { FONT_LICENSES } from "./font-data.js";

export function initializeConfiguration(onChange,onSelect,onError) {
    let current=normalizeConfig();
    let valid=true;
    const byId=id=>document.getElementById(id);
    const options=(id,items)=>{
        for(const [value,label] of items){const option=document.createElement("option");option.value=value;option.textContent=label;byId(id).appendChild(option)}
    };
    for(const id of ["foundation-fontFamily","foundation-headingFamily"]) {
        const select=byId(id);select.replaceChildren();
        if(id==="foundation-headingFamily")options(id,[["inherit","Use body font"]]);
        for(const category of ["sans-serif","serif"]) {
            const group=document.createElement("optgroup");group.label=category==="serif"?"Serif":"Sans-serif";
            for(const font of FONT_CATALOG.filter(font=>font.category===category)) {
                const option=document.createElement("option");option.value=font.family;option.textContent=font.family;group.appendChild(option);
            }
            select.appendChild(group);
        }
    }
    const updateWeights=foundations=>{
        const font=fontEntry(headingFont(foundations));if(!font)return;
        const weight=foundations.headingWeight;
        byId("foundation-headingWeight").replaceChildren();
        options("foundation-headingWeight",font.weights.map(value=>[String(value),value===700?"Bold · 700":"Regular · 400"]));
        foundations.headingWeight=font.weights.includes(weight)?weight:font.weights[0];
        byId("foundation-headingWeight").value=String(foundations.headingWeight);
        byId("font-weight-note").textContent=font.weights.length===1?`${font.family} has Regular (400) only. Preview fonts are included for offline use.`
            :"17 free, open-source font families. Preview fonts are included for offline use.";
        byId("font-license-text").textContent=[...new Set([foundations.fontFamily,font.family])].map(family=>family+'\n\n'+FONT_LICENSES[family]).join('\n\n────────\n\n');
    };
    options("button-variant",ASSET_VARIANTS.map(value=>[value,value]));
    options("button-icon",[["none","No icon"],...Object.entries(STUDIO_ASSETS).filter(([,item])=>item.kind==="icon").map(([key,item])=>[key,item.name])]);
    options("button-state",["default","hover","active","focus","selected","disabled"].map(value=>[value,value[0].toUpperCase()+value.slice(1)]));
    options("asset-choice",Object.entries(STUDIO_ASSETS).map(([key,item])=>[key,`${item.kind==="image"?"Image":"Icon"} · ${item.name}`]));
    byId("asset-choice").value="weekend-kit";
    for(const [group,values]of Object.entries(DEFAULT_CONFIG))for(const [key,value]of Object.entries(values)){
        const control=byId(`${group==="foundations"?"foundation":group}-${key}`);
        if(typeof value==="boolean")control.checked=value;else control.value=String(value);
        control.addEventListener("change",()=>{
            const candidate={};
            for(const [section,defaults]of Object.entries(DEFAULT_CONFIG)) {
                candidate[section]={};
                for(const [name,initial]of Object.entries(defaults)) {
                    const field=byId(`${section==="foundations"?"foundation":section}-${name}`);
                    candidate[section][name]=typeof initial==="boolean"?field.checked:typeof initial==="number"?(field.value.trim()===""?NaN:Number(field.value)):field.value;
                }
            }
            if(group==="foundations" && ["fontFamily","headingFamily"].includes(key))updateWeights(candidate.foundations);
            try { current=normalizeConfig(candidate);valid=true;onChange(current,group); } catch(error){valid=false;onError(error.message)}
        });
    }
    updateWeights(current.foundations);
    byId("preview-button").addEventListener("click",()=>onSelect("button"));
    byId("preview-header").addEventListener("click",()=>onSelect("header"));
    byId("preview-asset").addEventListener("click",()=>onSelect("asset"));
    byId("asset-choice").addEventListener("change",()=>onSelect("asset"));
    return {get value(){return current},get valid(){return valid},get assetKey(){return byId("asset-choice").value}};
}
