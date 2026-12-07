import { CONFIGURATION_FIELDS, configurationFieldId } from "../configuration-fields.js";
import { COMPONENTS } from "../components/index.js";
import { normalizeConfig } from "../studio-config.js";
import { STUDIO_ASSETS } from "../studio-assets.js";
import { FONT_CATALOG, fontEntry, headingFont } from "../font-catalog.js";
import { FONT_LICENSES } from "./font-data.js";

export function initializeConfiguration(onChange,onSelect,onError,project) {
    const state=project ?? {configuration:normalizeConfig(),assetKey:"weekend-kit"};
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
    options("asset-choice",Object.entries(STUDIO_ASSETS).map(([key,item])=>[key,`${item.kind==="image"?"Image":"Icon"} · ${item.name}`]));
    byId("asset-choice").value=state.assetKey;
    for (const field of CONFIGURATION_FIELDS) {
        const control = byId(configurationFieldId(field));
        const initial=state.configuration[field.group][field.key];
        if (field.type === "checkbox") control.checked = initial;
        else control.value = String(initial);
        control.addEventListener("change", () => {
            const candidate = {};
            for (const setting of CONFIGURATION_FIELDS) {
                const input = byId(configurationFieldId(setting));
                candidate[setting.group] ??= {};
                candidate[setting.group][setting.key] = setting.type === "checkbox" ? input.checked
                    : typeof setting.default === "number" ? (input.value.trim() === "" ? NaN : Number(input.value)) : input.value;
            }
            if (field.group === "foundations" && ["fontFamily","headingFamily"].includes(field.key)) updateWeights(candidate.foundations);
            try { state.configuration = normalizeConfig(candidate); valid = true; onChange(state.configuration,field.group); }
            catch (error) { valid = false; onError(error.message); }
        });
    }
    updateWeights(state.configuration.foundations);
    for (const component of COMPONENTS) byId(component.previewButton).addEventListener("click",()=>onSelect(component.id));
    byId("asset-choice").addEventListener("change",()=>{state.assetKey=byId("asset-choice").value;onSelect("asset")});
    return {get value(){return state.configuration},get valid(){return valid},get assetKey(){return state.assetKey}};
}
