import { ACTIVE_COLOR, componentRecipe } from "../component-recipes.js";
import { applyMode, frame, text, themedPaint, paint } from "./canvas-nodes.js";
import { MOBILE_WIDTH } from "../limits.js";
import mobileSiteCSS from "../../samples/mobile-site.css";
import { STUDIO_ASSETS } from "../studio-assets.js";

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
        const label=options.kind==="asset"?STUDIO_ASSETS[options.assetKey].name:options.kind==="header"?"Header":options.kind==="button"?`${recipe.config.button.variant} button · ${recipe.config.button.state}`:role.name;
        root = frame(page, `${label} / ${theme} / ${options.kind ?? recipe.family}`, "VERTICAL", MOBILE_WIDTH, 24);
        applyMode(root, binding);
        root.setPluginData("component-recipe", JSON.stringify({ version: 1, family: recipe.family, kind:options.kind,assetKey:options.assetKey,configuration:recipe.config,roleToken: role.token, theme }));
        storeSource(root, "component-css", recipe.websiteCSS);
        storeSource(root, "component-html", recipe.html);
        root.setPluginData("component-selected-css", recipe.learningCSS);
        root.setPluginData("component-tailwind", recipe.tailwindCSS);
        let selected;
        const focusRings = [];
        const nativeMenu=recipe.config.header.showMenu && recipe.config.header.showNavigation && recipe.config.header.breakpoint>MOBILE_WIDTH;
        const bagWidth=(recipe.styles["header-bag"]?.padding ?? 8)*2+36+(recipe.styles["header-bag"]?.gap ?? 8);
        const menuWidth=Math.max(44,(recipe.styles["header-menu"]?.padding ?? 8)*2+24);
        const toolsWidth=(recipe.config.header.showBag?bagWidth:0)+(nativeMenu?menuWidth:0)+(recipe.config.header.showBag && nativeMenu?(recipe.styles["header-tools"]?.gap ?? 8):0);
        function render(part, parent, width, inherited, inheritedSize=recipe.config.foundations.fontSize) {
            // The native export uses the 390px header: compact bag action and
            // visible navigation. The narrower browser layout uses the menu.
            if (recipe.family === "site" && part.id === "header-menu" && !nativeMenu) return;
            const style = { color: inherited, ...recipe.styles[part.id] };
            const stateIcon=Boolean(part.attributes["data-button-state"] && part.children.some(child=>child.attributes["data-asset-kind"]==="icon"));
            const horizontal = stateIcon || ["header-top","header-tools","header-bag"].includes(part.id) || Boolean(part.attributes["data-asset-button"] && part.children.length) || part.id === "choice" || part.id.startsWith("roles-") || ["choice", "roles"].includes(part.attributes["data-layout"]);
            const container = frame(parent, `Component / ${part.id}`, horizontal ? "HORIZONTAL" : "VERTICAL", width, style.gap ?? 8);
            if (part.id === "check" || part.attributes["data-ui-part"] === "check" || part.attributes["data-asset-kind"] === "icon") container.layoutGrow = 0;
            if (["header-tools","header-bag"].includes(part.id)) container.layoutGrow = 0;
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
            const inner = width - (style.paddingInline ?? padding) * 2;
            const choice = part.id === "choice" || part.attributes["data-layout"] === "choice";
            for (const child of part.children) {
                const childWidth = part.id === "header-top" ? child.id === "header-tools" ? toolsWidth : inner - toolsWidth - (toolsWidth?(style.gap ?? 8):0)
                    : part.id === "header-tools" ? child.id==="header-bag"?bagWidth:menuWidth : part.id === "header-bag" ? child.id === "header-bag-count" ? 12 : 24
                    : (horizontal && child.attributes["data-asset-kind"] === "icon") || child.id === "check" || child.attributes["data-ui-part"] === "check" ? 24
                    : stateIcon ? inner-24-(style.gap ?? 8)
                    : part.id.startsWith("roles-") || part.attributes["data-layout"] === "roles" ? (inner - (style.gap ?? 8) * (part.children.length - 1)) / part.children.length : inner;
                render(child,container,childWidth,style.color,style.size ?? inheritedSize);
            }
            let content = part.text;
            if (part.tag === "input") content = part.attributes.type === "checkbox"
                ? recipe.indeterminate ? "−" : part.attributes.checked ? "✓" : " "
                : part.attributes.value || part.attributes.placeholder;
            if (content) {
                const label = text(container, content, style.size ?? inheritedSize, horizontal ? inner - 24 - (style.gap ?? 8) : inner,
                    themedPaint(style.color, variables), `${part.attributes["data-preview-role"] ?? part.id} / Text`);
                if(style.fontFamily)label.fontName={family:style.fontFamily,style:style.weight===700?"Bold":"Regular"};
                if(style.leading!==undefined)label.lineHeight={unit:"PERCENT",value:style.leading*100};
                if(style.tracking!==undefined)label.letterSpacing={unit:"PERCENT",value:style.tracking*100};
                if (choice) { label.layoutGrow = 1; label.resize(inner - 24 - (style.gap ?? 8), label.height); }
                if (part.tag === "a") label.textDecoration = "UNDERLINE";
                if ((recipe.family === "action" && part.id.startsWith("label-")) || part.attributes["data-asset-button"]) label.textAlignHorizontal = "CENTER";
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
        render(recipe.tree, root, MOBILE_WIDTH, recipe.styles.card.color);
        const cssBlock = frame(root, `CSS / ${role.name}`, "VERTICAL", MOBILE_WIDTH, 12);
        cssBlock.paddingTop = cssBlock.paddingBottom = cssBlock.paddingLeft = cssBlock.paddingRight = 16;
        cssBlock.fills = [paint("#F8FAFC")];
        cssBlock.cornerRadius = 12;
        text(cssBlock, `Active: ${role.name}`, 18, 358, paint(ACTIVE_COLOR), "Active role");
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
