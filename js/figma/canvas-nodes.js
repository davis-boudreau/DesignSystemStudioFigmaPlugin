import { toFigmaColor } from "./variable-engine.js";
import { MOBILE_WIDTH } from "../limits.js";

export const PADDING = 16;
export const WIDTH = MOBILE_WIDTH;
export const CONTENT = WIDTH - PADDING * 2;
export const CARD_WIDTH = CONTENT;
export const FONT = { family: "Inter", style: "Regular" };
export let TEXT_LINE_HEIGHT = 150;
export let TEXT_TRACKING = 0;
export function configureTypography(settings) { FONT.family=settings?.fontFamily ?? "Inter"; TEXT_LINE_HEIGHT=(settings?.lineHeight ?? 1.5)*100; TEXT_TRACKING=(settings?.bodyTracking ?? 0)*100; }

export function paint(hex, variable) {
    const fill = { type: "SOLID", color: toFigmaColor(hex) };
    // Figma returns a copy of the paint with a variable binding on its color.
    return variable ? figma.variables.setBoundVariableForPaint(fill, "color", variable) : fill;
}

export function themedPaint(value, variables) {
    return paint(value.hex, variables.get(value.token));
}

/** Both FrameNode and ComponentNode expose the Auto Layout properties. */
export function stack(node, direction, width, spacing) {
    node.layoutMode = direction;
    node.resize(width, 100);
    // AUTO hugs contents. Height is the primary axis for vertical stacks
    // and the counter axis for horizontal stacks. Keep the width fixed.
    node.primaryAxisSizingMode = direction === "VERTICAL" ? "AUTO" : "FIXED";
    node.counterAxisSizingMode = direction === "VERTICAL" ? "FIXED" : "AUTO";
    node.itemSpacing = spacing;
}

export function frame(parent, name, direction, width, spacing = 12) {
    // Node factories initially place nodes on the current page. appendChild
    // moves the node into the destination page or frame.
    const node = figma.createFrame();
    parent.appendChild(node);
    node.name = name;
    stack(node, direction, width, spacing);
    if (parent.layoutMode === "VERTICAL") node.layoutAlign = "STRETCH";
    if (parent.layoutMode === "HORIZONTAL") node.layoutGrow = 1;
    node.primaryAxisAlignItems = "MIN";
    node.counterAxisAlignItems = "MIN";
    node.fills = [];
    node.clipsContent = false;
    return node;
}

const DEFAULT_TEXT = paint("#182230");

export function text(parent, content, size = 14, width = CONTENT, fill = DEFAULT_TEXT, name = "Label") {
    const node = figma.createText();
    parent.appendChild(node);
    // The caller loads FONT with loadFontAsync before writing text properties.
    node.fontName = FONT;
    node.fontSize = size;
    node.lineHeight = { unit: "PERCENT", value: TEXT_LINE_HEIGHT };
    node.letterSpacing = {unit:"PERCENT",value:TEXT_TRACKING};
    node.resize(width, 24);
    // Keep the requested width and let Figma grow the height when text wraps.
    node.textAutoResize = "HEIGHT";
    node.characters = content;
    node.name = name;
    node.fills = [fill];
    if (parent.layoutMode === "VERTICAL") node.layoutAlign = "STRETCH";
    return node;
}

export function swatch(parent, hex, width, height, variable, outlined = true) {
    const node = figma.createRectangle();
    parent.appendChild(node);
    node.name = "Color swatch";
    node.resize(width, height);
    node.fills = [paint(hex, variable)];
    if (outlined) {
        node.cornerRadius = 6;
        // INSIDE keeps the outline within the swatch dimensions.
        node.strokes = [paint("#D0D5DD")];
        node.strokeWeight = 1;
        node.strokeAlign = "INSIDE";
    }
    return node;
}

export function applyMode(node, binding) {
    // The explicit mode is inherited by descendants using this collection.
    if (binding) node.setExplicitVariableModeForCollection(binding.collection, binding.modeId);
}
