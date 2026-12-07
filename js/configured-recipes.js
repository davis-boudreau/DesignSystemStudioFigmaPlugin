import { imageAsset, ASSET_SIZES, STUDIO_ASSETS } from "./studio-assets.js";

export function configureRecipe(tree, styles, config, kind, assetKey, colors, theme, role, target, property) {
    const walk = (part,visit) => { visit(part);part.children.forEach(child=>walk(child,visit)); };
    const find = id => {let found;walk(tree,part=>{if(part.id===id)found=part});return found};
    const f=config.foundations, b=config.button, h=config.header;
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
            const size=part.attributes["data-asset-size"] ?? b.size, factor={sm:.8,md:1,lg:1.22}[size];
            Object.assign(styles[part.id],{radius:b.radius,padding:b.paddingY*factor,paddingInline:b.paddingX*factor,
                minHeight:ASSET_SIZES[size].minHeight,size:ASSET_SIZES[size].size*f.fontSize/14});
        }
    });
    if(find("store"))find("store").text=h.brand;
    if(find("secure"))find("secure").text=h.tagline;
    if(find("header-brand"))find("header-brand").attributes["aria-label"]=`${h.brand} home`;
    if(!h.showBag && find("header-tools"))find("header-tools").children=find("header-tools").children.filter(part=>part.id!=="header-bag");
    if((!h.showMenu || !h.showNavigation) && find("header-tools"))find("header-tools").children=find("header-tools").children.filter(part=>part.id!=="header-menu");
    if(find("header-tools")?.children.length===0)find("header-top").children=find("header-top").children.filter(part=>part.id!=="header-tools");
    if(!h.showNavigation && find("header"))find("header").children=find("header").children.filter(part=>part.id!=="site-nav");
    if(kind==="button") {
        tree.children=tree.children.filter(part=>["heading","state-guide",`state-${b.state}`].includes(part.id));
        if(find("heading"))find("heading").text=`${b.variant} button · ${b.state}`;
        if(find("state-guide"))find("state-guide").text=`Showing the ${b.state} state. Change Preview state to compare. Click Background, Text, or Border to inspect its token.`;
        const button=find(b.state==="default"?"action":`action-${b.state}`);
        if(button && b.icon!=="none")button.children.unshift(imageAsset("configured-button-icon",b.icon,colors,theme,true,`On ${b.variant.toLowerCase()}${b.state==="default"?"":" "+b.state}`));
    }
    if(kind==="header") {
        tree.children=[find("header")].filter(Boolean);
        target="header";property="background-color";
    }
    if(kind==="asset") {
        tree={id:"card",tag:"article",text:"",attributes:{"data-mobile-site":"true"},children:[
            imageAsset("configured-asset",assetKey,colors,theme),{id:"asset-caption",tag:"p",text:STUDIO_ASSETS[assetKey].name,children:[],attributes:{}}
        ]};
        target="card";property="background-color";
        styles.card={background:colors.color("Surface",theme),color:colors.color("Text",theme),padding:16,gap:12,radius:12};
        styles["configured-asset"]={inlineSize:STUDIO_ASSETS[assetKey].kind==="image"?"100%":"24px",aspectRatio:`${STUDIO_ASSETS[assetKey].width} / ${STUDIO_ASSETS[assetKey].height}`};
    }
    if(kind==="button" || kind==="header" || kind==="asset") {
        walk(tree,part=>delete part.attributes["data-active-role"]);
        const chosen=find(target);if(chosen)chosen.attributes["data-active-role"]=role.name;
    }
    return {tree,target,property};
}
