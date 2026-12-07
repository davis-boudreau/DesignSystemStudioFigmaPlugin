import { resolveButtonGeometry, assetButtonWeight } from "./components/button.js";
import { imageAsset } from "./studio-assets.js";
import { applyHeaderSettings } from "./components/header.js";

export function configureRecipe(tree, styles, config, kind, colors, theme, role, target, property) {
    const walk = (part,visit) => { visit(part);part.children.forEach(child=>walk(child,visit)); };
    const find = id => {let found;walk(tree,part=>{if(part.id===id)found=part});return found};
    const f=config.foundations, b=config.button;
    for (const style of Object.values(styles)) {
        for(const key of ["padding","gap"])if(style[key]!==undefined)style[key]*=f.spacing/4;
        if(style.size!==undefined)style.size*=f.fontSize/14;
    }
    walk(tree,part=>{
        if(/^h[123]$/.test(part.tag) || part.id==="store") {
            const level=part.id==="store"?3:Number(part.tag.slice(1));
            const style=styles[part.id] ?? {};
            styles[part.id]={...style,size:(style.size ?? ({1:28,2:22,3:16}[level])*f.fontSize/14)*(f.typeRatio/1.2)**(4-level),
                fontFamily:f.headingFamily==="inherit"?f.fontFamily:f.headingFamily,weight:f.headingWeight,leading:f.headingLeading,tracking:f.headingTracking};
        }
        if(part.tag==="p")styles[part.id]={...styles[part.id],maxInlineSize:`${f.readingMeasure}ch`};
        if (part.attributes["data-asset-button"] || part.attributes["data-button-state"]) {
            Object.assign(styles[part.id], resolveButtonGeometry(b, f, part.attributes["data-asset-size"] ?? b.size));
            if(part.attributes["data-asset-button"])styles[part.id].weight=assetButtonWeight(f);
        }
    });
    applyHeaderSettings(tree,config.header);
    if(kind==="button") {
        tree.children=tree.children.filter(part=>["heading","state-guide",`state-${b.state}`].includes(part.id));
        if(find("heading"))find("heading").text=`${b.variant} button · ${b.state}`;
        if(find("state-guide"))find("state-guide").text=`Showing the ${b.state} state. Change Preview state to compare. Click Background, Text, or Border to inspect its token.`;
        const button=find(b.state==="default"?"action":`action-${b.state}`);
        if(button && b.icon!=="none")button.children.unshift(imageAsset("configured-button-icon",b.icon,colors,theme,true,`On ${b.variant.toLowerCase()}${b.state==="default"?"":" "+b.state}`));
    }
    if(kind) {
        walk(tree,part=>delete part.attributes["data-active-role"]);
        const chosen=find(target);if(chosen)chosen.attributes["data-active-role"]=role.name;
    }
    return {tree,target,property};
}
