import { SampleColors } from "./sample-spec.js";
import { STUDIO_ASSETS, ASSET_VARIANTS, imageAsset, applyButtonAsset } from "./studio-assets.js";

const node = (id, tag, text = "", children = [], attributes = {}) => ({ id, tag, text, children, attributes });
const walk = (root, visit) => { visit(root); for (const child of root.children) walk(child, visit); };

// One shared semantic tree drives the browser mini site and native Figma layers.
// Reuse each complete category recipe; add individual examples for categories
// whose recipe currently demonstrates one role at a time.
export function mobileSiteModel(palette, selected, theme, recipeFor) {
    const colors = new SampleColors(palette.semantics);
    const surface = palette.semantics.find(role => role.name === "Surface") ?? palette.semantics.find(role => role.group === "Surfaces");
    const shell = recipeFor(surface ?? selected);
    const tree = JSON.parse(JSON.stringify(shell.tree));
    const styles = { ...shell.styles };
    const find = id => { let result; walk(tree, part => { if (part.id === id) result = part; }); return result; };
    const set = (id, value) => { styles[id] = { ...styles[id], ...value }; };
    tree.attributes["data-mobile-site"] = "true";
    tree.attributes["data-mobile-family"] = "checkout";
    set("card", { padding: 0, gap: 0, radius: 24 });
    set("header", { padding: 16, gap: 14 });
    set("main", { padding: 16, gap: 20 });
    set("footer", { padding: 20, gap: 8 });
    set("heading", { size: 34 });
    find("store").text = "EVERYDAY / STUDIO";
    find("secure").text = "Fewer things. Better choices.";
    find("heading").text = "Good things. Everyday.";
    find("body").text = "Thoughtful essentials for wherever life takes you.";
    find("order-title").text = "The Weekend Kit";
    find("item").text = "Pack a little lighter. Go a little further.";
    find("subtotal").text = "Everyday essentials · 2 pieces";
    find("total").text = "$64.00 · Free delivery";
    find("delivery-title").text = "Find your everyday";
    find("delivery-selected").text = "Sandstone · Selected";
    find("delivery-hover").text = "Ocean · Hover state";
    find("delivery-active").text = "Forest · Active state";
    find("delivery-disabled").text = "Rose · Coming soon";
    find("overlay-title").text = "Your bag";
    find("overlay-body").text = "Make room for something good. Your bag is empty.";
    find("inverse-title").text = "Made to go further.";
    find("inverse-body").text = "Free shipping. Easy returns. Thoughtful by design.";
    find("footer-title").text = "Everyday, considered.";
    find("support").text = "Quality essentials. A lighter footprint.";
    const art = node("product-art", "div", "", [imageAsset("product-image","weekend-kit",colors,theme), node("art-caption", "p", "THE WEEKEND EDIT / 01")]);
    set("product-art", { background: colors.color("Primary action",theme), color: colors.color("On primary",theme), padding: 24, gap: 12, radius: 14 });
    set("art-wordmark", { size: 28 }); set("art-caption", { size: 11 });
    find("order").children.unshift(art);
    const add = find("action"); add.text = "Add to bag · $64"; add.attributes["data-site-action"] = "add";
    find("overlay").children.push(node("bag-checkout","button","Go to checkout",[],{type:"button","data-site-go":"checkout"}));
    set("bag-checkout",{background:colors.color("Primary action",theme),color:colors.color("On primary",theme),padding:12,radius:8});
    find("main").children = find("main").children.filter(part => part.id !== "action");
    find("order").children.push(add);
    applyButtonAsset(add,"Primary",colors,theme,styles,"lg");
    add.children.push(imageAsset("add-bag-icon","bag",colors,theme,true,"On primary"));
    applyButtonAsset(find("bag-checkout"),"Primary",colors,theme,styles);
    const nav = node("site-nav", "nav", "", ["shop","checkout","guide","assets"].map(page => node(`nav-${page}`,"button",
        page[0].toUpperCase()+page.slice(1),[],{type:"button","data-site-go":page})), {id:"site-navigation","aria-label":"Main navigation"});
    set("site-nav",{gap:8}); nav.attributes["data-layout"]="roles";
    for(const page of ["shop","checkout","guide","assets"]) set(`nav-${page}`,{background:colors.color("Surface",theme),color:colors.color("Text",theme),border:colors.color("Border",theme),padding:8,radius:8});
    const store = find("store"), tagline = find("secure");
    tagline.tag = "span";
    set("store",{size:13,color:colors.color("Heading",theme)});
    set("secure",{size:11,color:colors.color("Text muted",theme)});
    const brand = node("header-brand","button","",[store],{type:"button","data-site-go":"shop","aria-label":"Everyday Studio home"});
    const bag = node("header-bag","button","",[imageAsset("header-bag-icon","bag",colors,theme,true),
        node("header-bag-count","span","0",[],{"aria-live":"polite","aria-atomic":"true"})],{type:"button","data-site-go":"checkout","aria-label":"Shopping bag, 0 items"});
    const menu = node("header-menu","button","",[imageAsset("header-menu-icon","menu",colors,theme,true)],
        {type:"button","aria-label":"Open navigation","aria-controls":"site-navigation","aria-expanded":"false","data-site-menu":"true"});
    const tools = node("header-tools","div","",[bag,menu]);
    find("header").children = [node("header-top","div","",[brand,tools]),tagline,nav];
    for (const id of ["header-top","header-tools","header-brand","header-bag","header-menu"])set(id,{gap:8});
    for (const id of ["header-bag","header-menu"])set(id,{background:colors.color("Surface",theme),color:colors.color("Text",theme),border:colors.color("Border",theme),borderWidth:1,radius:8,padding:8,minHeight:44});
    const shop = node("screen-shop","section","",find("main").children,{"data-site-screen":"shop"});
    const checkout = node("screen-checkout","section","",[
        node("checkout-title","h2","Delivery, sorted."),node("checkout-intro","p","A few details, then you're on your way."),
        node("checkout-form","form","",[
            node("checkout-name-label","label","Your name",[],{for:"checkout-name"}),
            node("checkout-name","input","",[],{id:"checkout-name",type:"text",value:"Alex Morgan",required:true}),
            node("checkout-email-label","label","Email address",[],{for:"checkout-email"}),
            node("checkout-email","input","",[],{id:"checkout-email",type:"email",placeholder:"you@example.com",required:true}),
            node("checkout-submit","button","Place order",[],{type:"submit"}),
            node("checkout-confirmation","p","Your details stay with this preview.",[],{"role":"status","aria-live":"polite"})
        ],{"data-site-form":"checkout"})
    ],{"data-site-screen":"checkout",hidden:true});
    for(const id of ["checkout-name","checkout-email"])set(id,{background:colors.color("Control background",theme),color:colors.color("Control text",theme),border:colors.color("Control border",theme),padding:12,radius:8});
    set("checkout-submit",{background:colors.color("Primary action",theme),color:colors.color("On primary",theme),padding:12,radius:8});
    set("checkout-confirmation",{color:colors.color("Text muted",theme),size:12});
    for(const id of ["screen-shop","screen-checkout","screen-guide","checkout-form"])set(id,{gap:16});
    const guide = node("screen-guide","section","",[node("guide-heading","h2","The UI field guide"),
        node("guide-intro","p","Real components. Every semantic role. Open a category, then click an element to see its tokens.")],{"data-site-screen":"guide",hidden:true});
    const groups = new Map(); for(const role of palette.semantics){if(!groups.has(role.group))groups.set(role.group,[]);groups.get(role.group).push(role)}
    let sequence=0;
    for(const [group,roles] of groups){
        const section = node(`guide-group-${sequence}`,"details","",[node(`guide-title-${sequence}`,"summary",`${group} (${roles.length})`)]);
        set(section.id,{gap:16});
        if(group==="Surfaces")section.children.push(node("guide-surfaces-link","button","Explore the page surfaces in Shop",[],{type:"button","data-site-go":"shop"}));
        else {
            const first = recipeFor(roles[0]);
            const complete = ["shipping","address","action"].includes(first.family);
            for(const role of complete?[roles[0]]:roles){
                const recipe = recipeFor(role), prefix=`site-${sequence++}-`;
                const part = JSON.parse(JSON.stringify(recipe.tree));
                const rename = id=>prefix+id;
                const occurrences = new Map();
                walk(part,element=>{
                    const old=element.id;
                    if(old==="choice")element.attributes["data-layout"]="choice";
                    if(old.startsWith("roles-"))element.attributes["data-layout"]="roles";
                    element.attributes["data-ui-part"]=old;
                    const occurrence = occurrences.get(old) ?? 0;
                    occurrences.set(old, occurrence + 1);
                    element.id=rename(old)+(occurrence ? `-${occurrence}` : "");
                    if (occurrence && recipe.styles[old]) styles[element.id] = recipe.styles[old];
                    if(element.attributes.id)element.attributes.id=rename(element.attributes.id);
                    if(element.attributes.for)element.attributes.for=rename(element.attributes.for);
                    if(element.attributes["data-preview-target"])element.attributes["data-preview-target"]=rename(element.attributes["data-preview-target"]);
                    delete element.attributes["data-active-role"];
                });
                part.attributes["data-mobile-family"]=recipe.family;
                if (recipe.indeterminate) walk(part, element => { if (element.attributes["data-ui-part"] === "check") element.attributes["data-indeterminate"] = "true"; });
                for(const [id,value]of Object.entries(recipe.styles))styles[rename(id)]=value;
                if(!complete){
                    let target;walk(part,element=>{if(element.id===rename(recipe.target))target=element});
                    Object.assign(target.attributes,{"data-preview-role":role.name,"data-preview-token":role.token,
                        "data-preview-property":recipe.property,"data-preview-placeholder":String(role.name.toLowerCase().includes("placeholder")),tabindex:"0"});
                    if (recipe.property === "caret-color") styles[target.id] = { ...styles[target.id], "caret-color": { token: role.token, hex: theme === "Dark" ? role.hexDark : role.hex } };
                }
                section.children.push(part);
            }
        }
        guide.children.push(section);
        sequence++;
    }
    applyButtonAsset(checkout.children[2].children.find(part=>part.id==="checkout-submit"),"Primary",colors,theme,styles);
    const assetButton = (id,label,variant="Primary",size="md",attributes={}) => applyButtonAsset(node(id,"button",label,[],{type:"button"}),variant,colors,theme,styles,size,attributes);
    const assets = node("screen-assets","section","",[
        node("assets-heading","h2","Your asset library"),node("assets-intro","p","Build with consistent buttons, local illustrations, and a shared icon set."),
        node("assets-buttons","section","",[node("assets-buttons-title","h3","Buttons"),
            node("assets-buttons-copy","p","Eight variants. Three sizes. Keyboard focus, pressed, busy, and disabled states."),
            ...ASSET_VARIANTS.map(variant=>assetButton(`asset-button-${variant.toLowerCase()}`,`${variant} action`,variant)),
            ...["sm","md","lg"].map(size=>assetButton(`asset-size-${size}`,{sm:"Small button",md:"Medium button",lg:"Large button"}[size],"Primary",size)),
            assetButton("asset-toggle","Save for later","Secondary","md",{"aria-pressed":"false","data-asset-toggle":"true"}),
            assetButton("asset-busy","Saving your preferences","Primary","md",{"aria-busy":"true","aria-disabled":"true"}),
            assetButton("asset-disabled","Currently unavailable","Secondary","md",{disabled:true}),
            node("asset-status","p","Try a variant or save this item for later.",[],{role:"status","aria-live":"polite"})]),
        node("assets-images","section","",[node("assets-images-title","h3","Images"),
            node("assets-images-copy","p","Local SVG artwork scales cleanly and becomes editable vectors in Figma."),
            ...Object.entries(STUDIO_ASSETS).filter(([,asset])=>asset.kind==="image").map(([key,asset])=>node(`asset-image-card-${key}`,"figure","",[
                imageAsset(`asset-image-${key}`,key,colors,theme),node(`asset-caption-${key}`,"figcaption",asset.name)]))]),
        node("assets-icons","section","",[node("assets-icons-title","h3","Icons"),node("assets-icons-copy","p","24px icons with consistent strokes. Pair icons with clear labels."),
            ...Object.entries(STUDIO_ASSETS).filter(([,asset])=>asset.kind==="icon").map(([key,asset])=>node(`asset-icon-card-${key}`,"div","",[
                imageAsset(`asset-icon-${key}`,key,colors,theme),node(`asset-icon-label-${key}`,"span",asset.name)]))])
    ],{"data-site-screen":"assets",hidden:true});
    for(const id of ["screen-assets","assets-buttons","assets-images","assets-icons"])set(id,{gap:16});
    for(const key of Object.keys(STUDIO_ASSETS))set(`asset-image-card-${key}`,{gap:8});
    find("main").children=[shop,checkout,guide,assets];
    for (const style of Object.values(styles)) if (style.border) {
        style.borderStyle ??= "solid";
        style.borderWidth ??= 1;
    }
    let target,property;
    walk(tree,part=>{
        delete part.attributes["data-active-role"];
        if(part.attributes["data-preview-token"]===selected.token&&!target){target=part.attributes["data-preview-target"]??part.id;property=part.attributes["data-preview-property"]}
    });
    return {tree,styles,target:target??"card",property:property??"background-color"};
}
