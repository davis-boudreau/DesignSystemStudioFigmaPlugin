import { PADDING, WIDTH, CONTENT, CARD_WIDTH, applyMode, frame, paint, swatch, text } from "./canvas-nodes.js";
import { brandRampSnippet } from "../ramp-preview.js";

const NO_VARIABLES = new Map();
const LABEL = paint("#182230");
const DETAIL = paint("#475467");

function overview(parent, title, colors, variables) {
    if (!colors.length) return;
    const section = frame(parent, title, "VERTICAL", CONTENT, 32);
    text(section, title, 22);
    for (let offset = 0; offset < colors.length; offset++) {
        const row = frame(section, `${title} / ${offset + 1}`, "VERTICAL", CONTENT, 16);
        for (const color of colors.slice(offset, offset + 1)) {
            const card = frame(row, color.name, "VERTICAL", CARD_WIDTH, 12);
            swatch(card, color.hex, CARD_WIDTH, 112, variables.get(color.token));
            text(card, color.name, 18, CARD_WIDTH, LABEL, "Color name");
            text(card, color.hex, 14, CARD_WIDTH, DETAIL, "HEX value");
            text(card, color.token, 13, CARD_WIDTH, DETAIL, "Token name");
        }
    }
    return section;
}

function renderRamp(parent, brand, variables) {
    const family = frame(parent, `${brand.name} / Ramp`, "VERTICAL", CONTENT, 12);
    text(family, `${brand.name} · ${brand.hex}`, 18);

    const width = CONTENT / brand.ramp.length;
    const strip = frame(family, "Shades 50–950", "HORIZONTAL", CONTENT, 0);
    // Clip the strip's outer corners as a unit so adjacent colors touch.
    strip.cornerRadius = 8;
    strip.clipsContent = true;
    strip.strokes = [paint("#D0D5DD")];
    strip.strokeWeight = 1;
    strip.strokeAlign = "INSIDE";
    const details = frame(family, "Shade details", "VERTICAL", CONTENT, 16);

    for (const { step, hex, rgb, oklch, token } of brand.ramp) {
        const tile = swatch(strip, hex, width, 84, variables.get(token), false);
        tile.name = `Shade ${step}`;

        // Stack readable, full-width details beneath the compact colour strip.
        const column = frame(details, token, "VERTICAL", CONTENT, 4);
        const labelWidth = CONTENT - 12;
        column.paddingLeft = column.paddingRight = 6;
        const labels = [
            [step === 500 ? "500 · Brand" : String(step), 14, LABEL, "Shade step"],
            [hex, 12, LABEL, "HEX value"],
            [`RGB ${rgb.r}, ${rgb.g}, ${rgb.b}`, 10, DETAIL, "RGB value"],
            [`OKLCH\n${(oklch.L * 100).toFixed(1)}% ${oklch.C.toFixed(3)} ${oklch.H.toFixed(1)}°`, 10, DETAIL, "OKLCH value"],
            [token, 10, DETAIL, "Token name"]
        ];
        for (const [value, size, fill, name] of labels) {
            text(column, value, size, labelWidth, fill, name).textAlignHorizontal = "CENTER";
        }
    }
}

export async function insertBrandRamp(brand, binding,configuration) {
    const page = figma.currentPage;
    await page.loadAsync();
    const center = figma.viewport.center;
    let board;
    try {
        board = frame(page, `${brand.name} / Colour ramp`, "VERTICAL", WIDTH, 12);
        board.paddingTop = board.paddingBottom = board.paddingLeft = board.paddingRight = PADDING;
        board.fills = [paint("#FFFFFF")];
        applyMode(board, binding);
        renderRamp(board, brand, binding?.variables ?? NO_VARIABLES);
        const snippet = brandRampSnippet(brand,configuration);
        board.setPluginData("color-ramp", JSON.stringify({ version: 1, brandKey: brand.key, hex: brand.hex }));
        board.setPluginData("component-css", snippet.css);
        board.setPluginData("component-html", snippet.html);
        board.setPluginData("component-tailwind", snippet.tailwindCSS);
        const existing = page.children.filter(node => node.id !== board.id);
        board.x = existing.length ? existing.reduce((right, node) => Math.max(right, node.x + node.width), -Infinity) + 80 : center.x - WIDTH / 2;
        board.y = center.y;
        page.selection = [board];
        figma.viewport.scrollAndZoomIntoView([board]);
        return board;
    } catch (error) {
        board?.remove();
        throw error;
    }
}

export function populateBrandBoard(board, page, palette, binding, center) {
    const variables = binding?.variables ?? NO_VARIABLES;
    board.paddingTop = board.paddingBottom = board.paddingLeft = board.paddingRight = PADDING;
    board.fills = [paint("#FFFFFF")];
    applyMode(board, binding);
    const existing = page.children.filter(node => node.id !== board.id);
    // Page children are read-only. Position the board beside existing layers,
    // or use the captured viewport center when the page is empty.
    board.x = existing.length ? existing.reduce((right, node) => Math.max(right, node.x + node.width), -Infinity) + 80 : center.x - WIDTH / 2;
    board.y = center.y;
    text(board, palette.name, 32, CONTENT, LABEL, "Palette title");
    text(board, "Brand colors, UI anchors, and 50–950 color ramps. The supplied brand color is shade 500.", 14, CONTENT, DETAIL, "Palette description");

    const brandSection = overview(board, "Brand palette", palette.brands.map(brand => ({ ...brand, token: `color.${brand.key}.500` })), variables);

    const ramps = frame(brandSection, "Color ramps", "VERTICAL", CONTENT, 40);
    text(ramps, "Color ramps", 22);
    for (const brand of palette.brands) renderRamp(ramps, brand, variables);
    overview(board, "UI anchors", palette.anchors, variables);
    // Plugin data is a string stored on the node, scoped to this plugin.
    board.setPluginData("color-token-board", "1");
}
