import { imageAsset } from "../studio-assets.js";
import { MOBILE_WIDTH } from "../limits.js";

const node = (id, tag, text = "", children = [], attributes = {}) => ({ id, tag, text, children, attributes });

function surfaceAttributes(name, colors) {
    return { "data-surface-role": name, "data-preview-role": name, "data-preview-label": colors.role(name)?.displayName ?? name,
        "data-preview-token": colors.role(name)?.token ?? "",
        "data-preview-property": "background-color", "data-preview-placeholder": "false", tabindex: "0" };
}

/** Build only the responsive header; shared by its example and the mini site. */
export function createHeaderModel(colors, theme) {
    const store = node("store", "strong", "EVERYDAY / STUDIO");
    const tagline = node("secure", "span", "Fewer things. Better choices.");
    const tree = node("header", "header", "", [], surfaceAttributes("Header background", colors));
    const styles = { header: { background: colors.color("Header background", theme),
        color: colors.color("Text", theme), border: colors.color("Border", theme),
        padding: 16, gap: 14, radius: 0 } };
    const set = (id, value) => { styles[id] = { ...styles[id], ...value }; };
    const nav = node("site-nav", "nav", "", ["shop","checkout","guide","assets"].map(page => node(`nav-${page}`,"button",
        page[0].toUpperCase()+page.slice(1),[],{type:"button","data-site-go":page})), {id:"site-navigation","aria-label":"Main navigation"});
    set("site-nav",{gap:8}); nav.attributes["data-layout"]="roles";
    for(const page of ["shop","checkout","guide","assets"]) set(`nav-${page}`,{background:colors.color("Surface",theme),color:colors.color("Text",theme),border:colors.color("Border",theme),padding:8,radius:8});
    set("store",{size:13,color:colors.color("Heading",theme)});
    set("secure",{size:11,color:colors.color("Text muted",theme)});
    const brand = node("header-brand","button","",[store],{type:"button","data-site-go":"shop","aria-label":"Everyday Studio home"});
    const bag = node("header-bag","button","",[imageAsset("header-bag-icon","bag",colors,theme,true),
        node("header-bag-count","span","0",[],{"aria-live":"polite","aria-atomic":"true"})],{type:"button","data-site-go":"checkout","aria-label":"Shopping bag, 0 items"});
    const menu = node("header-menu","button","",[imageAsset("header-menu-icon","menu",colors,theme,true)],
        {type:"button","aria-label":"Open navigation","aria-controls":"site-navigation","aria-expanded":"false","data-site-menu":"true"});
    const tools = node("header-tools","div","",[bag,menu]);
    tree.children = [node("header-top","div","",[brand,tools]),tagline,nav];
    tree.children[0].layout={direction:"row"};
    tools.layout={direction:"row",sizing:"hug"};
    bag.layout={direction:"row",sizing:"hug"};
    bag.children[1].layout={sizing:"fixed",width:12};
    menu.layout={direction:"row",sizing:"hug",minWidth:44};
    for (const id of ["header-top","header-tools","header-brand","header-bag","header-menu"])set(id,{gap:8});
    for (const id of ["header-bag","header-menu"])set(id,{background:colors.color("Surface",theme),color:colors.color("Text",theme),border:colors.color("Border",theme),borderWidth:1,radius:8,padding:8,minHeight:44});

    for (const style of Object.values(styles)) if (style.border) {
        style.borderStyle = "solid";
        style.borderWidth ??= 1;
    }
    return { tree, styles };
}

/** Apply the same content and visibility controls to either header context. */
export function applyHeaderSettings(tree, settings) {
    const parts = new Map();
    const visit = part => { parts.set(part.id, part); part.children.forEach(visit); };
    visit(tree);
    const store = parts.get("store"), tagline = parts.get("secure");
    const brand = parts.get("header-brand"), tools = parts.get("header-tools");
    if (store) store.text = settings.brand;
    if (tagline) tagline.text = settings.tagline;
    if (brand) brand.attributes["aria-label"] = `${settings.brand} home`;
    if (tools) {
        tools.children = tools.children.filter(part =>
            part.id === "header-bag" ? settings.showBag
                : part.id === "header-menu" ? settings.showMenu && settings.showNavigation : true);
        if (!tools.children.length) {
            const top = parts.get("header-top");
            top.children = top.children.filter(part => part.id !== "header-tools");
        }
    }
    const header = parts.get("header");
    if (header && !settings.showNavigation) header.children = header.children.filter(part => part.id !== "site-nav");
    const menu=parts.get("header-menu");
    if(menu)menu.layout={...menu.layout,hidden:settings.breakpoint<=MOBILE_WIDTH};
    const navigation=parts.get("site-nav");
    if(navigation) {
        navigation.layout={...navigation.layout,hidden:settings.showMenu && settings.breakpoint>MOBILE_WIDTH};
        for(const item of navigation.children)item.layout={...item.layout,textAlign:"CENTER"};
    }
}

/** Wrap the same header in a lightweight preview/export frame. */
export function createHeaderExample(colors, theme) {
    const header = createHeaderModel(colors, theme);
    return {
        tree: node("card", "article", "", [header.tree], {
            ...surfaceAttributes("Background", colors), "data-mobile-site": "true", "data-mobile-family": "checkout"
        }),
        styles: { card: { background: colors.color("Background", theme), color: colors.color("Text", theme),
            border: colors.color("Border", theme), borderWidth: 1, borderStyle: "solid", padding: 0, gap: 0, radius: 24 }, ...header.styles },
        target: "header", property: "background-color"
    };
}
