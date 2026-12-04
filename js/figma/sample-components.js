import { sampleSpec, interactionSpec } from "../sample-spec.js";
import { WIDTH, CARD_WIDTH, applyMode, stack, swatch, text, themedPaint } from "./canvas-nodes.js";

const SAMPLE_WIDTH = CARD_WIDTH - 48;
const SAMPLE_CONTENT = SAMPLE_WIDTH - 32;

function sampleComponent(parent, role, colors, theme, variables, expanded) {
    const spec = expanded ? interactionSpec(role, colors, theme, "hover") : sampleSpec(role, colors, theme);
    // State=Value names define the variant property when the components are combined.
    const node = figma.createComponent();
    parent.appendChild(node);
    node.name = `State=${expanded ? "Expanded" : "Default"}`;
    stack(node, "VERTICAL", SAMPLE_WIDTH, 12);
    node.paddingTop = node.paddingBottom = node.paddingLeft = node.paddingRight = 16;
    node.cornerRadius = 12;
    node.fills = [themedPaint(spec.background, variables)];
    node.strokes = [themedPaint(spec.border, variables)];
    node.strokeWeight = 2;
    node.opacity = spec.disabled ? .55 : 1;
    const foreground = themedPaint(spec.foreground, variables);
    const title = text(node, spec.label, 18, SAMPLE_CONTENT, foreground, "Title");
    if (spec.kind === "checkbox") {
        // A text glyph keeps the check mark editable and bound to its color.
        title.characters = `${spec.indeterminate ? "⊟" : spec.checked ? "☑" : "☐"} ${spec.label}`;
    }
    const body = spec.body;
    text(node, body, 14, SAMPLE_CONTENT, foreground, "Body");
    if (spec.kind === "link") title.textDecoration = "UNDERLINE";
    if (spec.kind === "alert") {
        const marker = swatch(node, spec.accent.hex, 24, 24, variables.get(spec.accent.token));
        marker.name = "Status indicator";
    }
    if (expanded) {
        const detail = `${role.name}\nThis sample uses the assigned ${theme.toLowerCase()} color. Click to collapse.`;
        text(node, detail, 13, SAMPLE_CONTENT, foreground, "Details");
    }
    const hint = spec.disabled ? "Disabled sample" : "Click or hover to explore";
    text(node, hint, 11, SAMPLE_CONTENT, foreground, "Interaction hint");
    return node;
}

export async function interactiveSample(parent, page, role, colors, theme, variables, binding, index) {
    const normal = sampleComponent(page, role, colors, theme, variables, false);
    const expanded = sampleComponent(page, role, colors, theme, variables, true);
    // combineAsVariants reparents the main components into a ComponentSetNode.
    // CHANGE_TO destinations must be variants within that same set.
    const set = figma.combineAsVariants([normal, expanded], page);
    normal.layoutAlign = expanded.layoutAlign = "STRETCH";
    set.name = `Samples / ${role.group} / ${role.name} / ${theme}`;
    set.layoutMode = "VERTICAL";
    set.resize(SAMPLE_WIDTH + 32, 100);
    set.primaryAxisSizingMode = "AUTO";
    set.counterAxisSizingMode = "FIXED";
    set.itemSpacing = 24;
    set.paddingTop = set.paddingBottom = set.paddingLeft = set.paddingRight = 16;
    set.x = WIDTH * 2 + 240 + (theme === "Dark" ? 960 : 0);
    set.y = index * 560;
    applyMode(set, binding);
    if (!role.name.toLowerCase().includes("disabled")) {
        // CHANGE_TO swaps the variant in place. Use the async reaction setter
        // because this plugin uses dynamic-page access.
        const change = target => ({ type: "NODE", destinationId: target.id, navigation: "CHANGE_TO", transition: null });
        await normal.setReactionsAsync([
            { trigger: { type: "ON_CLICK" }, actions: [change(expanded)] },
            { trigger: { type: "ON_HOVER" }, actions: [change(expanded)] }
        ]);
        await expanded.setReactionsAsync([
            { trigger: { type: "ON_CLICK" }, actions: [change(normal)] }
        ]);
    }
    // createInstance links the card back to its main component so updates and
    // variant reactions carry through. Reparent it into the card's Auto Layout.
    const instance = normal.createInstance();
    parent.appendChild(instance);
    instance.layoutAlign = "STRETCH";
    instance.name = `Sample / ${role.name}`;
    return instance;
}

