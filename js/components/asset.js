import { STUDIO_ASSETS, ASSET_VARIANTS, imageAsset, applyButtonAsset } from "../studio-assets.js";

const node = (id, tag, text = "", children = [], attributes = {}) => ({ id, tag, text, children, attributes });

/** A single image/icon and its accessible caption, without constructing a site. */
export function createAssetCard(key, colors, theme) {
    if (!Object.prototype.hasOwnProperty.call(STUDIO_ASSETS, key)) throw new Error(`Unknown Studio asset: ${key}`);
    const asset = STUDIO_ASSETS[key];
    const image = asset.kind === "image";
    return node(`asset-${image ? "image" : "icon"}-card-${key}`, image ? "figure" : "div", "", [
        imageAsset(`asset-${image ? "image" : "icon"}-${key}`, key, colors, theme),
        node(image ? `asset-caption-${key}` : `asset-icon-label-${key}`, image ? "figcaption" : "span", asset.name)
    ]);
}

/** Reuse the asset card with the standalone example's stable IDs and frame. */
export function createAssetExample(key, colors, theme) {
    const tree = createAssetCard(key, colors, theme);
    const asset = STUDIO_ASSETS[key];
    tree.id = "card"; tree.tag = "article";
    tree.attributes["data-mobile-site"] = "true";
    tree.children[0].id = "configured-asset";
    tree.children[1].id = "asset-caption"; tree.children[1].tag = "p";
    return { tree, styles: {
        card: { background: colors.color("Surface", theme), color: colors.color("Text", theme), padding: 16, gap: 12, radius: 12 },
        "configured-asset": { inlineSize: asset.kind === "image" ? "100%" : "24px", aspectRatio: `${asset.width} / ${asset.height}` }
    }, target: "card", property: "background-color" };
}

/** Mini-site asset library, composed from the same single-asset cards. */
export function createAssetLibrary(colors, theme) {
    const styles = {};
    const set = (id, value) => { styles[id] = { ...styles[id], ...value }; };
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
            ...Object.entries(STUDIO_ASSETS).filter(([,asset])=>asset.kind==="image").map(([key])=>createAssetCard(key,colors,theme))]),
        node("assets-icons","section","",[node("assets-icons-title","h3","Icons"),node("assets-icons-copy","p","24px icons with consistent strokes. Pair icons with clear labels."),
            ...Object.entries(STUDIO_ASSETS).filter(([,asset])=>asset.kind==="icon").map(([key])=>createAssetCard(key,colors,theme))])
    ],{"data-site-screen":"assets",hidden:true});
    for(const id of ["screen-assets","assets-buttons","assets-images","assets-icons"])set(id,{gap:16});
    for(const [key,asset] of Object.entries(STUDIO_ASSETS)) if(asset.kind==="image")set(`asset-image-card-${key}`,{gap:8});

    return { tree: assets, styles };
}
