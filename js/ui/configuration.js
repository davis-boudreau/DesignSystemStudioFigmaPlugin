import { DEFAULT_CONFIG, normalizeConfig } from "../studio-config.js";
import { STUDIO_ASSETS, ASSET_VARIANTS } from "../studio-assets.js";

export function initializeConfiguration(onChange,onSelect,onError) {
    let current=normalizeConfig();
    let valid=true;
    const byId=id=>document.getElementById(id);
    const options=(id,items)=>{
        for(const [value,label] of items){const option=document.createElement("option");option.value=value;option.textContent=label;byId(id).appendChild(option)}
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
            try { current=normalizeConfig(candidate);valid=true;onChange(current,group); } catch(error){valid=false;onError(error.message)}
        });
    }
    byId("preview-button").addEventListener("click",()=>onSelect("button"));
    byId("preview-header").addEventListener("click",()=>onSelect("header"));
    byId("preview-asset").addEventListener("click",()=>onSelect("asset"));
    byId("asset-choice").addEventListener("change",()=>onSelect("asset"));
    return {get value(){return current},get valid(){return valid},get assetKey(){return byId("asset-choice").value}};
}
