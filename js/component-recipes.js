import { SampleColors, sampleSpec, sampleContext } from "./sample-spec.js";
import { keyOf } from "./theme-defaults.js";
import { cssTokenSheet, responsiveCardCSS, tailwindExample } from "./css-tokens.js";
import { createButtonTree, buttonLesson } from "./components/button.js";
import { mobileSiteModel } from "./mobile-site.js";
import { assetButtonCSS } from "./studio-assets.js";
import { normalizeConfig, configurationCSS } from "./studio-config.js";
import { configureRecipe } from "./configured-recipes.js";
import { getComponent } from "./components/index.js";
import { resolveLayoutModel } from "./layout-model.js";

// Stored component recipes are a small, explicit layout model. Both the HTML/CSS
// preview and native Figma renderer consume this tree; no arbitrary CSS is parsed.
const node = (id, tag, text = "", children = [], attributes = {}) => ({ id, tag, text, children, attributes });
const heading = text => node("heading", "h2", text);
const body = text => node("body", "p", text);
const button = (text, id = "action") => node(id, "button", text, [], { type: "button" });

// One visible checkout region per surface role, shared by HTML and Figma output.
export const CHECKOUT_SURFACES = {
    card: "Background", header: "Header background", main: "Main background", footer: "Footer background",
    order: "Surface", summary: "Surface muted", raised: "Surface raised", overlay: "Surface overlay",
    inverse: "Surface inverse", "delivery-hover": "Surface hover", "delivery-active": "Surface active",
    "delivery-selected": "Surface selected", "delivery-disabled": "Surface disabled"
};

export const SHIPPING_TEXT = {
    heading: "Heading", body: "Text", muted: "Text muted", subtle: "Text subtle",
    "inverse-copy": "Text inverse", "disabled-copy": "Text disabled",
    instructions: "Placeholder", "selected-copy": "Text selected"
};

export const ADDRESS_BORDERS = {
    "address-default": "Border", "address-subtle": "Border subtle", card: "Border strong",
    "address-hover": "Border hover", "address-active": "Border active", "address-focus": "Border focus",
    "address-selected": "Border selected", "address-disabled": "Border disabled", "address-inverse": "Border inverse",
    "focus-target": "Focus", "ring-inner": "Focus ring inner", "ring-outer": "Focus ring outer", divider: "Divider"
};

export const ACTIVE_COLOR = "#F37327";

export const COMPONENT_RECIPES = {
    address: () => node("card", "article", "", [
        heading("Shipping address"), body("Checkout · Step 2 of 3"),
        node("address-default", "section", "", [node("recipient", "strong", "Alex Morgan"), node("street", "p", "42 Market Street, Halifax")]),
        node("address-subtle", "aside", "Leave parcels with reception if I'm out."),
        node("options-title", "h3", "Saved addresses"),
        button("Home · Hover state", "address-hover"),
        button("Use current location · Active state", "address-active"),
        node("address-selected", "section", "Home address · Selected for delivery"),
        node("address-disabled", "section", "Office address · Unavailable", [], { "aria-disabled": "true" }),
        node("address-label", "label", "Street address · Focus state", [], { for: "street-address" }),
        node("address-focus", "input", "", [], { type: "text", id: "street-address", value: "42 Market Street" }),
        node("divider", "hr"),
        node("address-inverse", "aside", "Your delivery details are kept private."),
        button("Continue to delivery · Focus outline", "focus-target"),
        node("ring-outer", "section", "", [button("Save this address · Two-part focus ring", "ring-inner")])
    ]),
    shipping: () => node("card", "article", "", [
        node("shipping-header", "header", "", [heading("Shipping details"), node("muted", "p", "Order #1048 · Standard delivery")]),
        node("shipping-main", "main", "", [
            body("Alex Morgan · 42 Market Street, Halifax"),
            node("subtle", "p", "Tracking last updated today at 9:41 AM."),
            node("instructions-label", "label", "Delivery instructions", [], { for: "instructions" }),
            node("instructions", "input", "", [], { id: "instructions", type: "text", placeholder: "Add a safe place for your parcel" }),
            node("selected-label", "p", "Your saved delivery note"),
            node("selected-copy", "p", "Leave with reception if I'm out."),
            node("disabled-copy", "p", "Address changes are unavailable after dispatch.", [], { "aria-disabled": "true" })]),
        node("shipping-footer", "footer", "", [node("inverse-area", "aside", "", [
            node("inverse-copy", "p", "Need help with your delivery? Our team is here for you.")])])
    ]),
    checkout: () => node("card", "article", "", [
        node("header", "header", "", [node("store", "strong", "Everyday Store"), node("secure", "p", "Secure checkout")]),
        node("main", "main", "", [heading("Checkout"), body("Review your order and choose your delivery."),
            node("order", "section", "", [node("order-title", "h3", "Order summary"),
                node("item", "p", "Everyday essentials · 2 items"),
                node("summary", "section", "", [node("subtotal", "p", "Subtotal $64.00 · Shipping included"), node("total", "strong", "Total $64.00")])]),
            node("raised", "section", "", [node("delivery-title", "h3", "Delivery options"),
                button("Standard delivery · Selected", "delivery-selected"),
                button("Express delivery · Hover preview", "delivery-hover"),
                button("Collect in store · Active preview", "delivery-active"),
                node("delivery-disabled", "button", "Next-day delivery · Unavailable", [], { type: "button", disabled: true })]),
            node("overlay", "aside", "", [node("overlay-title", "h3", "Delivery details"), node("overlay-body", "p", "Your parcel will arrive by Friday. Leave it with reception if you're out.")]),
            node("inverse", "aside", "", [node("inverse-title", "strong", "Need a hand?"), node("inverse-body", "p", "Our checkout team is here to help.")]),
            button("Continue to payment")]),
        node("footer", "footer", "", [node("footer-title", "strong", "Everyday Store"), node("support", "p", "Secure payment · Free returns within 30 days")])
    ]),
    form: () => node("card", "form", "", [
        heading("Where should we send your receipt?"), body("Keep your order details in one place."),
        node("label", "label", "Email address", [], { for: "email" }),
        node("field", "input", "", [], { id: "email", type: "email", placeholder: "name@example.com", value: "alex@example.com" }),
        node("helper", "p", "We'll only use this for your receipt."),
        node("choice", "label", "Email me order updates", [node("check", "input", "", [], { type: "checkbox", checked: true })]),
        button("Save delivery preferences")
    ]),
    selection: () => node("card", "form", "", [heading("Notification preferences"),
        body("Choose how we keep you informed about your order."),
        node("choice", "label", "Email me order updates", [node("check", "input", "", [], { type: "checkbox", checked: true })]),
        body("You can change your preferences at any time."), button("Save preferences")]),
    feedback: () => node("card", "section", "", [heading("Order status"), body("Your latest checkout update."),
        node("notice", "section", "", [node("icon", "span", "●"), node("notice-title", "h3", "Order received"),
            node("notice-body", "p", "Your confirmation email is on its way.")], { role: "status" }), button("View order")]),
    action: createButtonTree,
    link: () => node("card", "section", "", [heading("Your order is on its way"), body("Order #1048 · Arriving Friday"),
        node("summary", "section", "", [node("item", "p", "Everyday essentials"), node("total", "strong", "$64.00")]),
        node("link", "a", "Track shipment →", [], { href: "#tracking" }), node("support", "p", "Tracking updates may take a few hours.")]),
    surface: () => node("card", "section", "", [heading("Order summary"), body("Review your order before checking out."),
        node("summary", "section", "", [node("item", "p", "Everyday essentials · 2 items"), node("total", "strong", "$64.00")]),
        node("support", "p", "Delivery by Friday · Shipping included"), button("Continue to payment")])
};

const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
export function recipeHTML(tree) {
    const attributes = Object.entries(tree.attributes).filter(([key, value]) => key !== "class" && value !== false).map(([key, value]) =>
        value === true ? ` ${key}` : ` ${key}="${escape(value)}"`).join("");
    const start = `<${tree.tag} class="part-${tree.id}${tree.attributes.class ? ' ' + escape(tree.attributes.class) : ''}"${attributes}>`;
    return ["input", "hr", "img"].includes(tree.tag) ? start : `${start}${tree.children.map(recipeHTML).join("")}${escape(tree.text)}</${tree.tag}>`;
}

export function componentRecipe(palette, role, theme, options = {}) {
    const config=normalizeConfig(options.configuration);
    const colors = new SampleColors(palette.semantics);
    const spec = sampleSpec(role, colors, theme);
    const name = role.name.toLowerCase();
    const component = !options.standalone ? getComponent(options.kind) : undefined;
    const family = component?.family ?? (!options.standalone && (options.site || role.group === "Surfaces") ? "site" : role.group === "Borders and focus" ? "address" : role.group === "Text" ? "shipping" : role.group === "Surfaces" ? "checkout" : role.group === "Form controls" ? "form" : role.group === "Selection" ? "selection"
        : role.group === "Feedback" ? "feedback" : role.group.endsWith(" action") ? "action"
        : role.group === "Links" ? "link" : "surface");
    let tree = component || ["site","action"].includes(family) ? null : COMPONENT_RECIPES[family](role.group);
    let nodeIndex;
    const find = id => {
        if (!nodeIndex) {
            nodeIndex = new Map();
            const visit = part => { nodeIndex.set(part.id, part); part.children.forEach(visit); };
            visit(tree);
        }
        return nodeIndex.get(id);
    };
    const styles = {};
    const set = (id, values) => { styles[id] = { ...styles[id], ...values }; };
    const color = roleName => colors.color(roleName, theme);
    set("card", { background: color("Surface"), color: color("Text"), border: color("Border"), padding: 24, gap: 14, radius: 16 });
    set("heading", { size: 22 });
    set("summary", { background: color("Surface muted"), padding: 16, gap: 8, radius: 8 });
    set("support", { color: color("Text muted"), size: 12 });
    set("helper", { color: color("Control helper text"), size: 12 });
    set("field", { background: color("Control background"), color: color("Control text"), border: color("Control border"), padding: 12, radius: 6 });
    set("action", { background: color("Primary action"), color: color("On primary"), border: color("Primary action border"), padding: 12, radius: 6 });
    set("check", { background: color("Checked background"), color: color("Checked mark"), border: color("Checked border"), padding: 4, radius: 4 });
    set("link", { color: spec.foreground });
    let target = "card", property = "background-color", paint = "background";
    let actionState;
    const actionInspection = {};
    if (component || family === "action") {
        const definition = component ?? getComponent("button");
        const model = definition.build({palette,role,theme,colors,spec,config,assetKey:options.assetKey});
        tree = model.tree;
        for (const id of Object.keys(styles)) delete styles[id];
        Object.assign(styles,model.styles);
        Object.assign(actionInspection,model.inspection ?? {});
        actionState = model.state;
        target = model.target; property = model.property;
    } else if (family === "site") {
        const model = mobileSiteModel(palette, role, theme, sampleRole => componentRecipe(palette,sampleRole,theme,{standalone:true}));
        tree = model.tree;
        Object.assign(styles,model.styles);
        target = model.target; property = model.property;
    } else if (family === "address") {
        for (const [id, roleName] of Object.entries(ADDRESS_BORDERS)) {
            const outline = roleName === "Focus";
            set(id, { background: color(id === "address-inverse" ? "Surface inverse" : "Surface"),
                color: color(id === "address-inverse" ? "Text inverse" : id === "address-disabled" ? "Text muted" : "Text"),
                padding: id === "card" ? 24 : id === "divider" ? 0 : id === "ring-outer" ? 3 : 12,
                gap: 8, radius: id === "card" ? 16 : id === "divider" ? 0 : 6,
                [outline ? "outline" : "border"]: color(roleName),
                [outline ? "outlineWidth" : "borderWidth"]: ["Border strong", "Focus", "Focus ring outer"].includes(roleName) ? 3 : 1,
                [outline ? "outlineStyle" : "borderStyle"]: "solid" });
            find(id).attributes["data-border-role"] = roleName;
        }
        set("focus-target", { outlineOffset: 2 });
        set("divider", { height: 1 });
        target = Object.keys(ADDRESS_BORDERS).find(id => ADDRESS_BORDERS[id] === role.name) ?? "address-default";
        property = role.name === "Focus" ? "outline-color" : "border-color";
    } else if (family === "shipping") {
        for (const [id, roleName] of Object.entries(SHIPPING_TEXT)) {
            set(id, { color: color(roleName), size: id === "heading" ? 22 : ["muted", "subtle", "disabled-copy"].includes(id) ? 12 : 14 });
            find(id).attributes["data-text-role"] = roleName;
            find(id).attributes.tabindex = "0";
        }
        set("instructions", { background: color("Control background"), border: color("Control border"), padding: 12, radius: 6 });
        set("selected-copy", { background: color("Selection background"), padding: 10, radius: 4 });
        set("inverse-area", { background: color("Surface inverse"), padding: 16, radius: 8 });
        set("shipping-header", { gap: 4 }); set("shipping-main", { gap: 12 });
        target = Object.keys(SHIPPING_TEXT).find(id => SHIPPING_TEXT[id] === role.name) ?? "body";
        property = "color";
        find(target).attributes["data-selected-text"] = "true";
    } else if (family === "checkout") {
        for (const [id, roleName] of Object.entries(CHECKOUT_SURFACES)) {
            const state = id.startsWith("delivery-");
            set(id, { background: color(roleName), color: color(id === "inverse" ? "Text inverse" : state && id === "delivery-disabled" ? "Text muted" : "Text"),
                border: color("Border"), padding: id === "card" ? 0 : 16, gap: id === "card" ? 0 : 10, radius: ["card", "header", "main", "footer"].includes(id) ? 0 : 8 });
            find(id).attributes["data-surface-role"] = roleName;
        }
        target = Object.keys(CHECKOUT_SURFACES).find(id => CHECKOUT_SURFACES[id] === role.name) ?? "card";
        find(target).attributes["data-selected-surface"] = "true";
    } else if (family === "form") {
        target = name.includes("label") || name.includes("required") ? "label" : name.includes("helper") ? "helper" : "field";
        property = name.includes("caret") ? "caret-color" : name.includes("placeholder") ? "color"
            : name.includes("border") ? "border-color" : name.includes("background") ? "background-color" : "color";
        if (name.includes("placeholder")) { find("field").attributes.value = ""; }
        if (name.includes("readonly")) find("field").attributes.readonly = true;
        if (name.includes("invalid")) find("field").attributes["aria-invalid"] = "true";
        if (name.includes("invalid") || name.includes("valid") || name.includes("helper")) find("helper").text = spec.body;
        if (name.includes("required")) find("label").text += " *";
    } else if (family === "selection") {
        target = name.includes("text") ? "choice" : "check";
        property = name.includes("border") ? "border-color" : name.includes("mark") || name.includes("text") ? "color" : "background-color";
        find("check").attributes.checked = spec.checked;
    } else if (family === "feedback") {
        set("notice", { background: spec.background, color: spec.foreground, border: spec.border, padding: 16, gap: 8, radius: 8 });
        set("icon", { color: spec.accent });
        find("notice-title").text = spec.label; find("notice-body").text = spec.body;
        target = name.includes("icon") ? "icon" : "notice";
        property = name.includes("text") || name.startsWith("on ") || name.includes("icon") ? "color" : name.includes("border") ? "border-color" : "background-color";
    } else if (family === "link") { target = "link"; property = "color"; }
    if (name.includes("inverse") && !["checkout", "shipping", "address", "site"].includes(family)) set("card", { background: color("Surface inverse"), color: color("Text inverse") });
    paint = property === "background-color" ? "background" : property === "outline-color" ? "outline" : property === "border-color" ? "border" : "color";
    const own = { hex: theme === "Dark" ? role.hexDark : role.hex, token: role.token };
    set(target, { [paint]: own });
    if (spec.disabled && !["checkout", "shipping", "address", "action", "site"].includes(family)) { find(target).attributes.disabled = true; set(target, { opacity: .55 }); }
    find(target).attributes["data-active-role"] = role.name;
    const inspectRoles = family === "action" ? actionInspection : family === "address" ? ADDRESS_BORDERS : family === "shipping" ? SHIPPING_TEXT : family === "checkout" ? CHECKOUT_SURFACES : {};
    for (const [id, roleName] of Object.entries(inspectRoles)) {
        const assigned = colors.role(roleName);
        const attributes = find(id).attributes;
        attributes["data-preview-role"] = assigned?.name ?? roleName;
        attributes["data-preview-label"] = assigned?.displayName ?? assigned?.name ?? roleName;
        attributes["data-preview-token"] = assigned?.token ?? "";
        attributes["data-preview-property"] = family === "action" ? roleName.startsWith("On ") ? "color" : roleName.endsWith(" border") ? "border-color" : "background-color"
            : family === "address" ? roleName === "Focus" ? "outline-color" : "border-color" : family === "shipping" ? "color" : "background-color";
        attributes["data-preview-placeholder"] = String(id === "instructions");
        attributes.tabindex = "0";
    }
    if(!options.standalone) {
        const configured=configureRecipe(tree,styles,config,component?.id,colors,theme,role,target,property);
        tree=configured.tree;target=configured.target;property=configured.property;nodeIndex=undefined;
    }
    if (component) {
        // Visibility controls can remove nodes; do not retain their unused styles.
        for (const id of Object.keys(styles)) if (!find(id)) delete styles[id];
    }
    const customProperty = `--${keyOf(role.name)}`;
    resolveLayoutModel(tree,styles);
    const cssVariables = new Map([["--background", color("Background").hex], ["--text", color("Text").hex], [customProperty, own.hex]]);
    const cssLines = Object.entries(styles).filter(([id]) => find(id)).map(([id, style]) => {
        const rules = Object.entries(style).map(([key, value]) => {
            const keyMap = { background: "background-color", border: "border-color", outline: "outline-color", size: "font-size", radius: "border-radius",
                borderWidth: "border-width", borderStyle: "border-style", outlineWidth: "outline-width", outlineStyle: "outline-style", outlineOffset: "outline-offset", minHeight:"min-height",paddingInline:"padding-inline",inlineSize:"inline-size",aspectRatio:"aspect-ratio",maxInlineSize:"max-inline-size",fontFamily:"font-family",weight:"font-weight",leading:"line-height",tracking:"letter-spacing" };
            const cssKey = keyMap[key] ?? key;
            let cssValue = key==="fontFamily" ? "var(--font-heading)" : key==="tracking" ? `${value}em` : typeof value === "number" && !["opacity","weight","leading"].includes(key)
                ? ["padding", "paddingInline", "gap"].includes(key) ? value === 0 ? "0" : `calc(var(--spacing) * ${value / config.foundations.spacing})`
                    : ["size", "radius"].includes(key) ? `${value / 16}rem` : `${value}px` : value;
            if (typeof value === "object") {
                if (value.token?.startsWith("color.semantic.")) {
                    const variable = `--${value.token.slice("color.semantic.".length)}`;
                    cssVariables.set(variable, value.hex);
                    cssValue = `var(${variable})`;
                } else cssValue = value.hex;
            }
            return `  ${cssKey}: ${cssValue};`;
        });
        return `.part-${id} {\n${rules.join("\n")}\n}`;
    });
    const targetSelector = `.part-${target}${name.includes("placeholder") ? "::placeholder" : ""}`;
    cssLines.push(`${targetSelector} { ${property}: var(${customProperty}); }`);
    if (!["address", "action", "site"].includes(family) && (property === "outline-color" || name.includes("focus"))) cssLines.push(`.part-${target} { outline: 3px solid var(${customProperty}); outline-offset: 2px; }`);
    const selectedRules = [cssLines.find(rule => rule.startsWith(`.part-${target} {`)),
        targetSelector !== `.part-${target}` || property === "caret-color" ? [...cssLines].reverse().find(rule => rule.startsWith(`${targetSelector} {`)) : "",
        options.kind==="asset" ? cssLines.find(rule=>rule.startsWith('.part-configured-asset {')) : ""].filter(Boolean).join("\n");
    const usedVariables = [...new Set([...selectedRules.matchAll(/var\((--[a-z0-9-]+)\)/g)].map(match => match[1]))];
    let productionCSS = "";
    let utilityOptions;
    if (actionState) {
        const lesson = buttonLesson(role, actionState, styles[target], config.foundations);
        productionCSS = lesson.css;
        const selectedButton = find(target);
        const icon = selectedButton.children.find(part => part.attributes["data-asset-kind"] === "icon");
        utilityOptions = { ...lesson.utilityOptions, content: (icon ? recipeHTML(icon) : "") + escape(spec.label) };
        usedVariables.push(...lesson.variables.filter(key => !usedVariables.includes(key)));
    }
    const learningTokens = cssTokenSheet(palette, new Map(usedVariables.map(key => [key, cssVariables.get(key)])), role, true);
    const tokens = cssTokenSheet(palette, cssVariables, role);
    const responsive = family === "site" ? `/* Mobile first: w-full; page sections own their spacing. */
.part-card { box-sizing: border-box; inline-size: 100%; max-inline-size: none; min-inline-size: 0; padding: 0; overflow-wrap: anywhere; }
.part-card input, .part-card button { box-sizing: border-box; inline-size: 100%; min-inline-size: 0; }
` : responsiveCardCSS();
    const learningCSS = `/* ${role.name.replace(/\*\//g, "")} · ${theme} preview; set data-theme="light" or "dark" */\n${learningTokens.css}\n\n/* Consume the website token in the selected component */\n${learningTokens.rewrite(selectedRules + productionCSS + "\n\n" + responsive)}${learningTokens.alternative}`;
    const tailwindCSS = tailwindExample(learningTokens, role, property, find(target).tag, name.includes("placeholder"), utilityOptions) + (actionState ? "\n" + configurationCSS(config,true) : "");
    const baseCSS = `* { box-sizing: border-box; }\nbody { margin: 0; padding: 24px; font: 14px/1.5 Inter, system-ui, sans-serif; background: var(--background, ${color("Background").hex}); color: var(--text, ${color("Text").hex}); }\nh2,h3,p { margin: 0; }\n.part-card, .part-summary, .part-notice { display: flex; flex-direction: column; gap: 12px; }\n.part-card { max-width: 480px; margin: auto; }\n.part-card, .part-field, .part-action, .part-notice, .part-summary { border: 1px solid transparent; }\ninput,button { font: inherit; }\n.part-field, .part-action { width: 100%; }\n.part-action { cursor: pointer; }\n.part-action:active { transform: translateY(1px); }\n.part-choice { display: flex; gap: 8px; align-items: center; }\n.part-check { appearance: none; width: 20px; height: 20px; border: 2px solid; display: inline-grid; place-items: center; flex: none; }\n.part-check:checked::after { content: '✓'; color: inherit; line-height: 1; }\n.part-check:indeterminate::after { content: '−'; color: inherit; }\na { text-decoration: underline; }\n`;
    const checkoutCSS = family === "checkout" ? `\n.part-header, .part-main, .part-footer, .part-order, .part-raised, .part-overlay, .part-inverse { display: flex; flex-direction: column; }\n.part-card { overflow: hidden; border-radius: 12px; }\n.part-raised button { font: inherit; text-align: left; border: 1px solid; cursor: pointer; }\n.part-raised button:disabled { cursor: not-allowed; }\n\n` : "";
    const shippingCSS = family === "shipping" ? `\n.part-shipping-header, .part-shipping-main, .part-shipping-footer { display: flex; flex-direction: column; }\n.part-instructions { font: inherit; width: 100%; border: 1px solid; }\n.part-instructions::placeholder { color: var(--placeholder); opacity: 1; }\n\n` : "";
    const inspectorCSS = `\n[data-preview-role] { cursor: pointer; }\n[data-preview-role]:focus-visible { box-shadow: 0 0 0 1px ${color("Focus").hex}; }\n.preview-inspector { position: sticky; bottom: 0; margin-top: 20px; padding: 12px; border: 1px solid #60748D; border-radius: 8px; background: ${color("Surface").hex}; color: ${color("Text").hex}; font: 11px/1.5 ui-monospace, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }\n`;
    const addressCSS = family === "address" ? `\n.part-address-default { display: flex; flex-direction: column; }\n.part-card button, .part-address-focus { font: inherit; text-align: left; width: 100%; }\n.part-divider { width: 100%; margin: 8px 0; border-width: 1px 0 0; }\n` : "";
    const activeCSS = `\n.active-marker { position: absolute; z-index: 2; border: 2px dotted ${ACTIVE_COLOR}; border-radius: 8px; pointer-events: none; }\n.preview-inspector { z-index: 3; }\n`;
    const actionCSS = family === "action" ? `\n[data-button-card] { display: flex; flex-direction: column; }\n[data-button-state] { font: inherit; display: flex; justify-content: center; align-items: center; width: 100%; cursor: pointer; }\n[data-button-state]:disabled { cursor: not-allowed; opacity: 1; }\n[data-button-card] > div { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }\n[data-button-role] { font: inherit; font-size: 0.6875rem; cursor: pointer; }\n.part-state-guide { font-size: 0.75rem; }\n` : "";
    const inspected = family === "site" || Object.keys(inspectRoles).length;
    const settingsCSS=configurationCSS(config);
    const siteCSS = family === "site" ? (options.siteCSS ?? "").replace('(min-width:350px)',`(min-width:${config.header.breakpoint}px)`) + "\n" + (options.kind==="asset" ? "" : assetButtonCSS(palette)) : "";
    const css = `${tokens.css}\n${baseCSS}${cssLines.join("\n")}${checkoutCSS}${shippingCSS}${addressCSS}${actionCSS}${inspected ? inspectorCSS : ""}${activeCSS}\n${responsive}\n${siteCSS}\n${settingsCSS}`;
    const websiteTokens = cssTokenSheet(palette, cssVariables, role, true);
    const siteBaseCSS = `${websiteTokens.css}\n${websiteTokens.rewrite(baseCSS + cssLines.join("\n") + checkoutCSS + shippingCSS + addressCSS + actionCSS + (inspected ? inspectorCSS : "") + activeCSS + "\n" + responsive)}`;
    const websiteCSS = `${siteBaseCSS}\n${websiteTokens.rewrite(siteCSS)}\n${configurationCSS(config,true)}`;
    return { family, tree, styles, target, property, config, css, websiteCSS, siteBaseCSS, buttonCSS:family === "site" ? websiteTokens.rewrite(assetButtonCSS(palette))+"\n"+configurationCSS(config,true) : "", learningCSS:learningCSS+"\n"+configurationCSS(config,true), tailwindCSS, html: recipeHTML(tree), role, theme, indeterminate: spec.indeterminate === true };
}

export { componentDocument } from "./preview/document.js";
