import { layoutWidths, responsiveFontSize } from "../layout-model.js";
import { createTextMetrics } from "./text-metrics.js";
import { ACTIVE_COLOR, componentRecipe } from "../component-recipes.js";
import { applyMode, frame, text, themedPaint, paint } from "./canvas-nodes.js";
import { MOBILE_WIDTH } from "../limits.js";
import mobileSiteCSS from "../../samples/mobile-site.css";
import { getComponent } from "../components/index.js";
import { roleLabel } from "../role-identity.js";
import { PROJECT_VERSION } from "../project-model.js";

// Large site sources are split into conservative UTF-16 chunks, keeping every
// UTF-8 plugin-data entry below Figma's 100 kB limit. Small recipes stay readable.
function storeSource(node, key, value) {
    if (value.length <= 20000) return node.setPluginData(key, value);
    const count = Math.ceil(value.length / 20000);
    node.setPluginData(key, JSON.stringify({ version: 1, chunks: count, prefix: key + ":" }));
    for (let index = 0; index < count; index++) node.setPluginData(`${key}:${index}`, value.slice(index * 20000, (index + 1) * 20000));
}

// Convert the stored recipe's supported layout/paint model into editable native
// nodes. Inputs are visual samples in Figma; the HTML preview uses real controls.
export async function insertComponent(palette, role, theme, binding, options = {}) {
    const page = figma.currentPage;
    await page.loadAsync();
    const recipe = componentRecipe(palette, role, theme, { ...options, siteCSS: mobileSiteCSS });
    const variables = binding?.variables ?? new Map();
    const center = figma.viewport.center;
    let root;
    try {
        const component = getComponent(options.kind);
        const label = component ? component.title(recipe.config,options.assetKey) : roleLabel(role);
        root = frame(page, `${label} / ${theme} / ${options.kind ?? recipe.family}`, "VERTICAL", MOBILE_WIDTH, 24);
        applyMode(root, binding);
        root.setPluginData("component-recipe", JSON.stringify({ version: 1, projectVersion:PROJECT_VERSION, family: recipe.family, kind:options.kind,assetKey:options.assetKey,configuration:recipe.config,roleId:role.id,roleToken: role.token, displayName:roleLabel(role),theme }));
        storeSource(root, "component-css", recipe.websiteCSS);
        storeSource(root, "component-html", recipe.html);
        root.setPluginData("component-selected-css", recipe.learningCSS);
        root.setPluginData("component-tailwind", recipe.tailwindCSS);
        let selected;
        const focusRings = [];
        const readingWidth=createTextMetrics();
        function render(part, parent, width, inherited) {
            if(part.nativeLayout.hidden)return;
            const style = {...inherited,...recipe.styles[part.id]};
            if(part.nativeLayout.responsiveType)style.size=responsiveFontSize(part.nativeLayout.responsiveType,recipe.config.foundations);
            const horizontal=part.nativeLayout.direction==="row";
            const container=frame(parent,`Component / ${part.id}`,horizontal ? "HORIZONTAL" : "VERTICAL",width,style.gap ?? 8);
            if(part.nativeLayout.sizing!=="fill") {container.layoutGrow=0;container.layoutAlign="INHERIT";}
            if (part.id === recipe.target) selected = container;
            container.itemSpacing = style.gap ?? 8;
            if (part.attributes["data-preview-token"]) container.setPluginData("semantic-role", part.attributes["data-preview-token"]);
            const padding = style.padding ?? 0;
            container.paddingTop = container.paddingBottom = container.paddingLeft = container.paddingRight = padding;
            if(style.paddingInline!==undefined)container.paddingLeft=container.paddingRight=style.paddingInline;
            container.cornerRadius = style.radius ?? 0;
            if (style.minHeight) container.minHeight = style.minHeight;
            if (style.background) container.fills = [themedPaint(style.background, variables)];
            if (style.border || style.outline) {
                container.strokes = [themedPaint(style.border ?? style.outline, variables)];
                container.strokeWeight = style.border ? style.borderWidth ?? 1 : style.outlineWidth ?? 3;
                container.strokeAlign = style.border ? "INSIDE" : "OUTSIDE";
                if (style.border && style.outline) focusRings.push({ container, style });
            }
            if (style.opacity) container.opacity = style.opacity;
            const layout=layoutWidths(part,recipe.styles,width);
            const {inner}=layout;
            const typography={color:style.color,size:style.size,fontFamily:style.fontFamily,weight:style.weight,
                leading:style.leading,tracking:style.tracking,textAlign:part.nativeLayout.textAlign ?? inherited.textAlign};
            layout.children.forEach((child,index)=>render(child,container,layout.widths[index],typography));
            let content = part.text;
            if (part.tag === "input") content = part.attributes.type === "checkbox"
                ? recipe.indeterminate ? "−" : part.attributes.checked ? "✓" : " "
                : part.attributes.value || part.attributes.placeholder;
            if (content) {
                const size=style.size ?? recipe.config.foundations.fontSize;
                const font={family:style.fontFamily ?? recipe.config.foundations.fontFamily,style:style.weight===700 ? "Bold" : "Regular"};
                const measure=part.nativeLayout.maxTextCh;
                const labelWidth=measure ? readingWidth(measure,font,size,layout.textWidth) : layout.textWidth;
                const label=text(container,content,size,labelWidth,themedPaint(style.color,variables),`${part.attributes["data-preview-role"] ?? part.id} / Text`);
                label.fontName=font;
                if(style.leading!==undefined)label.lineHeight={unit:"PERCENT",value:style.leading*100};
                if(style.tracking!==undefined)label.letterSpacing={unit:"PERCENT",value:style.tracking*100};
                if(measure && labelWidth<layout.textWidth)label.layoutAlign="INHERIT";
                if(horizontal)label.layoutGrow=1;
                if(part.tag==="a")label.textDecoration="UNDERLINE";
                label.textAlignHorizontal=typography.textAlign ?? "LEFT";
            }
            if (part.tag === "img" && part.attributes["data-studio-asset"]) {
                const svg = decodeURIComponent(part.attributes.src.split(",").slice(1).join(","));
                const graphic = figma.createNodeFromSvg(svg);
                container.appendChild(graphic);
                graphic.name = `Asset / ${part.attributes["data-studio-asset"]}`;
                graphic.setPluginData("asset-graphic",part.attributes["data-studio-asset"]);
                const graphicWidth = part.attributes["data-asset-kind"] === "icon" ? Math.min(24,inner) : inner;
                graphic.rescale(graphicWidth / graphic.width);
                if (part.attributes["data-asset-kind"] === "image") graphic.layoutAlign = "STRETCH";
                container.setPluginData("studio-asset",part.attributes["data-studio-asset"]);
            }
            if (style.height !== undefined) {
                container.primaryAxisSizingMode = "FIXED";
                container.resize(width, style.height);
            }
        }
        render(recipe.tree,root,MOBILE_WIDTH,{color:recipe.styles.card.color});
        const cssBlock = frame(root, `CSS / ${role.name}`, "VERTICAL", MOBILE_WIDTH, 12);
        cssBlock.paddingTop = cssBlock.paddingBottom = cssBlock.paddingLeft = cssBlock.paddingRight = 16;
        cssBlock.fills = [paint("#F8FAFC")];
        cssBlock.cornerRadius = 12;
        text(cssBlock, `Active: ${roleLabel(role)}`, 18, 358, paint(ACTIVE_COLOR), "Active role");
        text(cssBlock, `${theme} · ${recipe.property}`, 12, 358, paint("#475467"), "CSS context");
        text(cssBlock, recipe.learningCSS, 12, 358, paint("#182230"), "CSS block");
        text(cssBlock, "Tailwind v4 · Optional build example", 16, 358, paint("#475467"), "Tailwind heading");
        text(cssBlock, recipe.tailwindCSS, 12, 358, paint("#182230"), "Tailwind block");
        for (const { container, style } of focusRings) {
            const ring = figma.createFrame();
            container.appendChild(ring);
            ring.layoutPositioning = "ABSOLUTE";
            ring.name = "Focus ring / Button";
            ring.fills = [];
            ring.strokes = [themedPaint(style.outline, variables)];
            ring.strokeWeight = style.outlineWidth ?? 3;
            ring.strokeAlign = "CENTER";
            const offset = Math.min((style.outlineOffset ?? 0) + ring.strokeWeight / 2, (MOBILE_WIDTH - container.width) / 2);
            ring.resize(container.width + offset * 2, container.height + offset * 2);
            ring.x = ring.y = -offset;
            ring.cornerRadius = (container.cornerRadius ?? 0) + offset;
            ring.locked = true;
        }
        // An absolute annotation preserves the selected object's semantic stroke.
        const active = figma.createFrame();
        selected.appendChild(active);
        active.layoutPositioning = "ABSOLUTE";
        active.name = `Active / ${role.name}`;
        active.fills = [];
        active.strokes = [paint(ACTIVE_COLOR)];
        active.strokeWeight = 2;
        active.strokeAlign = "INSIDE";
        active.dashPattern = [1, 3];
        active.cornerRadius = (selected.cornerRadius ?? 0) + 7;
        const inset = Math.min(4, Math.max(0, selected.width / 8));
        active.resize(selected.width - inset * 2, Math.max(1, selected.height - inset * 2));
        active.x = active.y = inset;
        active.locked = true;
        const existing = page.children.filter(node => node.id !== root.id);
        root.x = existing.length ? Math.max(...existing.map(node => node.x + node.width)) + 80 : center.x - root.width / 2;
        root.y = center.y;
        page.selection = [root];
        figma.viewport.scrollAndZoomIntoView([root]);
        return root;
    } catch (error) {
        root?.remove();
        throw error;
    }
}
