import { VariableEngine } from "./variable-engine.js";
import { sampleSpec, interactionSpec, roleColor } from "./sample-spec.js";

const PADDING = 48;
const WIDTH = 1280;
const CONTENT = WIDTH - PADDING * 2;
const CARD_WIDTH = (CONTENT - 24 * 2) / 3;
const RAMP_CARD_WIDTH = (CONTENT - 12 * 10) / 11;
const SAMPLE_WIDTH = CARD_WIDTH - 48;
const SAMPLE_CONTENT = SAMPLE_WIDTH - 32;
const FONT = { family: "Inter", style: "Regular" };

function paint(hex, variable) {
    const fill = { type: "SOLID", color: VariableEngine.hexToFigmaColor(hex) };
    return variable ? figma.variables.setBoundVariableForPaint(fill, "color", variable) : fill;
}

function themedPaint(value, variables) {
    return paint(value.hex, variables.get(value.token));
}

function sampleComponent(parent, role, palette, theme, variables, expanded) {
    const spec = expanded ? interactionSpec(role, palette, theme, "hover") : sampleSpec(role, palette, theme);
    const node = figma.createComponent();
    parent.appendChild(node);
    node.name = `State=${expanded ? "Expanded" : "Default"}`;
    node.layoutMode = "VERTICAL";
    node.resize(SAMPLE_WIDTH, 100);
    node.primaryAxisSizingMode = "AUTO";
    node.counterAxisSizingMode = "FIXED";
    node.paddingTop = node.paddingBottom = node.paddingLeft = node.paddingRight = 16;
    node.itemSpacing = 12;
    node.cornerRadius = 12;
    node.fills = [themedPaint(spec.background, variables)];
    node.strokes = [themedPaint(spec.border, variables)];
    node.strokeWeight = 2;
    node.opacity = spec.disabled ? .55 : 1;
    const title = text(node, spec.label, 18, SAMPLE_CONTENT, spec.foreground.hex);
    title.name = "Title";
    title.fills = [themedPaint(spec.foreground, variables)];
    const body = text(node, spec.kind === "input" ? "you@example.com" : spec.kind === "checkbox" ? `${spec.checked ? "☑" : "☐"} Receive project updates` : spec.body, 14, SAMPLE_CONTENT, spec.foreground.hex);
    body.name = "Body";
    body.fills = [themedPaint(spec.foreground, variables)];
    if (spec.kind === "link") title.textDecoration = "UNDERLINE";
    if (spec.kind === "alert") {
        const marker = swatch(node, spec.accent.hex, 24, 24, variables.get(spec.accent.token));
        marker.name = "Status indicator";
    }
    if (expanded) {
        const detail = text(node, `${role.name}\nThis sample uses the assigned ${theme.toLowerCase()} color. Click to collapse.`, 13, SAMPLE_CONTENT, spec.foreground.hex);
        detail.name = "Details";
        detail.fills = [themedPaint(spec.foreground, variables)];
    }
    const hint = text(node, spec.disabled ? "Disabled sample" : "Click or hover to explore", 11, SAMPLE_CONTENT, spec.foreground.hex);
    hint.name = "Interaction hint";
    hint.fills = [themedPaint(spec.foreground, variables)];
    return node;
}

async function interactiveSample(parent, page, role, palette, theme, variables, collection, index) {
    const normal = sampleComponent(page, role, palette, theme, variables, false);
    const expanded = sampleComponent(page, role, palette, theme, variables, true);
    const set = figma.combineAsVariants([normal, expanded], page);
    set.name = `Samples / ${role.group} / ${role.name} / ${theme}`;
    set.layoutMode = "HORIZONTAL";
    set.primaryAxisSizingMode = "AUTO";
    set.counterAxisSizingMode = "AUTO";
    set.itemSpacing = 24;
    set.paddingTop = set.paddingBottom = set.paddingLeft = set.paddingRight = 16;
    set.x = WIDTH * 2 + 240 + (theme === "Dark" ? 960 : 0);
    set.y = index * 560;
    if (collection) set.setExplicitVariableModeForCollection(collection, VariableEngine.getModeId(collection, theme));
    if (!role.name.toLowerCase().includes("disabled")) {
        const change = target => ({ type: "NODE", destinationId: target.id, navigation: "CHANGE_TO", transition: null });
        await normal.setReactionsAsync([
            { trigger: { type: "ON_CLICK" }, actions: [change(expanded)] },
            { trigger: { type: "ON_HOVER" }, actions: [change(expanded)] }
        ]);
        await expanded.setReactionsAsync([
            { trigger: { type: "ON_CLICK" }, actions: [change(normal)] }
        ]);
    }
    const instance = normal.createInstance();
    parent.appendChild(instance);
    instance.name = `Sample / ${role.name}`;
    return instance;
}

function frame(parent, name, direction, width, spacing = 12) {
    const node = figma.createFrame();
    parent.appendChild(node);
    node.name = name;
    node.layoutMode = direction;
    node.resize(width, 100);
    // Width stays fixed; height hugs content in either layout direction.
    // In a horizontal row, height is the COUNTER axis, not the primary axis.
    node.primaryAxisSizingMode = direction === "VERTICAL" ? "AUTO" : "FIXED";
    node.counterAxisSizingMode = direction === "VERTICAL" ? "FIXED" : "AUTO";
    node.primaryAxisAlignItems = "MIN";
    node.counterAxisAlignItems = "MIN";
    node.itemSpacing = spacing;
    node.fills = [];
    node.clipsContent = false;
    return node;
}

function text(parent, content, size = 14, width = CONTENT, color = "#182230", name = "Label") {
    const node = figma.createText();
    parent.appendChild(node);
    node.fontName = FONT;
    node.fontSize = size;
    node.lineHeight = { unit: "PERCENT", value: 150 };
    node.resize(width, 24);
    node.textAutoResize = "HEIGHT";
    node.characters = content;
    node.name = name;
    node.fills = [paint(color)];
    return node;
}

function swatch(parent, hex, width, height, variable) {
    const node = figma.createRectangle();
    parent.appendChild(node);
    node.name = "Color swatch";
    node.resize(width, height);
    node.cornerRadius = 6;
    node.fills = [paint(hex, variable)];
    // A light outline keeps white and near-white colors visible on the board.
    node.strokes = [paint("#D0D5DD")];
    node.strokeWeight = 1;
    node.strokeAlign = "INSIDE";
    return node;
}

function overview(parent, title, colors, variables) {
    if (!colors.length) return;
    const section = frame(parent, title, "VERTICAL", CONTENT, 32);
    text(section, title, 22);
    for (let offset = 0; offset < colors.length; offset += 3) {
        const row = frame(section, `${title} / ${offset / 3 + 1}`, "HORIZONTAL", CONTENT, 24);
        for (const color of colors.slice(offset, offset + 3)) {
            const card = frame(row, color.name, "VERTICAL", CARD_WIDTH, 12);
            swatch(card, color.hex, CARD_WIDTH, 112, variables.get(color.token));
            text(card, color.name, 18, CARD_WIDTH, "#182230", "Color name");
            text(card, color.hex, 14, CARD_WIDTH, "#475467", "HEX value");
            text(card, color.token, 13, CARD_WIDTH, "#475467", "Token name");
            if (color.source) text(card, `Source: ${color.source}`, 13, CARD_WIDTH, "#475467", "Source reference");
        }
    }
    return section;
}

export class CanvasEngine {
    static async loadFonts() {
        await figma.loadFontAsync(FONT);
    }

    static create(palette, variables = new Map(), collection = null) {
        let board;
        const previousSelection = figma.currentPage.selection;
        try {
            board = frame(figma.currentPage, `${palette.name} / Color tokens`, "VERTICAL", WIDTH, 64);
            board.paddingTop = board.paddingBottom = board.paddingLeft = board.paddingRight = PADDING;
            board.fills = [paint("#FFFFFF")];
            if (collection) board.setExplicitVariableModeForCollection(collection, VariableEngine.getModeId(collection, "Light"));
            const existing = figma.currentPage.children.filter(node => node.id !== board.id);
            // Place beside existing content rather than covering a design.
            board.x = existing.length ? existing.reduce((right, node) => Math.max(right, node.x + node.width), -Infinity) + 80 : figma.viewport.center.x - WIDTH / 2;
            board.y = figma.viewport.center.y;
            text(board, palette.name, 32, CONTENT, "#182230", "Palette title");
            text(board, "Brand colors, UI anchors, and 50–950 color ramps. The supplied brand color is shade 500.", 14, CONTENT, "#475467", "Palette description");

            const brandSection = overview(board, "Brand palette", palette.brands.map(brand => ({ ...brand, token: `color.${brand.key}.500` })), variables);

            const ramps = frame(brandSection, "Color ramps", "VERTICAL", CONTENT, 40);
            text(ramps, "Color ramps", 22);
            for (const brand of palette.brands) {
                const family = frame(ramps, `${brand.name} / Ramp`, "VERTICAL", CONTENT, 24);
                text(family, `${brand.name} · ${brand.hex}`, 18);
                const row = frame(family, "Shades 50–950", "HORIZONTAL", CONTENT, 12);
                for (const token of brand.ramp) {
                    const card = frame(row, token.token, "VERTICAL", RAMP_CARD_WIDTH, 12);
                    swatch(card, token.hex, RAMP_CARD_WIDTH, 96, variables.get(token.token));
                    for (const label of [
                        text(card, token.token, 12, RAMP_CARD_WIDTH, "#475467", "Token name"),
                        text(card, token.hex, 13, RAMP_CARD_WIDTH, "#182230", "HEX value"),
                        text(card, token.step === 500 ? "500 · Brand" : String(token.step), 14, RAMP_CARD_WIDTH, "#182230", "Shade step")
                    ]) label.textAlignHorizontal = "CENTER";
                }
            }
            overview(board, "UI anchors", palette.anchors, variables);
            if (palette.semantics.length) {
                const section = frame(board, "Semantic colours", "VERTICAL", CONTENT, 64);
                text(section, "Semantic colours", 22);
                const groups = new Map();
                for (const role of palette.semantics) {
                    if (!groups.has(role.group)) groups.set(role.group, []);
                    groups.get(role.group).push(role);
                }
                for (const [group, roles] of groups) overview(section, group, roles, variables);
            }
            board.setPluginData("color-token-board", "1");
            figma.currentPage.selection = [board];
            figma.viewport.scrollAndZoomIntoView([board]);
            return board;
        } catch (error) {
            if (board) board.remove();
            figma.currentPage.selection = previousSelection;
            throw error;
        }
    }

    static async createSheets(palette, variables = new Map(), collection = null, progress = () => {}, themeBindings = null) {
        const originalPage = figma.currentPage;
        const selection = originalPage.selection;
        const pages = [];
        let brandBoard;
        try {
            const groups = new Map();
            for (const role of palette.semantics) {
                if (!groups.has(role.group)) groups.set(role.group, []);
                groups.get(role.group).push(role);
            }
            for (const [group, roles] of groups) {
                progress(`Creating ${group} samples (${pages.length + 1}/${groups.size})…`);
                const page = figma.createPage();
                pages.push(page);
                page.name = `${palette.name} / ${group}`;
                page.setPluginData("semantic-category", group);
                await figma.setCurrentPageAsync(page);
                const boards = [];
                const toggles = [];
                for (const theme of ["Light", "Dark"]) {
                    const themeVariables = themeBindings?.[theme]?.variables ?? variables;
                    const themeCollection = themeBindings?.[theme]?.collection ?? collection;
                    const background = roleColor(palette, "Background", theme);
                    const foreground = roleColor(palette, "Text", theme);
                    const board = frame(page, `${group} / ${theme}`, "VERTICAL", WIDTH, 48);
                    boards.push(board);
                    board.x = theme === "Light" ? 0 : WIDTH + 80;
                    board.y = 0;
                    board.paddingTop = board.paddingBottom = board.paddingLeft = board.paddingRight = PADDING;
                    board.fills = [themedPaint(background, themeVariables)];
                    if (themeCollection) board.setExplicitVariableModeForCollection(themeCollection, VariableEngine.getModeId(themeCollection, theme));
                    const header = frame(board, "Section header", "VERTICAL", CONTENT, 16);
                    text(header, `${group} · ${theme}`, 32, CONTENT, foreground.hex, "Category heading").fills = [themedPaint(foreground, themeVariables)];
                    const toggle = frame(header, "Navigation / Theme switch", "VERTICAL", CONTENT, 8);
                    text(toggle, `Switch to ${theme === "Light" ? "Dark" : "Light"} →`, 16, CONTENT, foreground.hex, "Theme switch label").fills = [themedPaint(foreground, themeVariables)];
                    toggles.push(toggle);
                    for (const advanced of [false, true]) {
                    const entries = roles.filter(role => role.advanced === advanced);
                    if (!entries.length) continue;
                    const section = frame(board, `Roles / ${advanced ? "Advanced" : "Typical"}`, "VERTICAL", CONTENT, 32);
                    text(section, `${advanced ? "Advanced" : "Typical"} roles (${entries.length})`, 24, CONTENT, foreground.hex, "Section heading").fills = [themedPaint(foreground, themeVariables)];
                    let row;
                    for (let index = 0; index < entries.length; index++) {
                        if (index % 3 === 0) row = frame(section, `Layout / Role row ${String(Math.floor(index / 3) + 1).padStart(2, "0")}`, "HORIZONTAL", CONTENT, 24);
                        const role = entries[index];
                        const card = frame(row, `Role / ${role.name}`, "VERTICAL", CARD_WIDTH, 16);
                        card.paddingTop = card.paddingBottom = card.paddingLeft = card.paddingRight = 24;
                        card.cornerRadius = 12;
                        card.fills = [themedPaint(roleColor(palette, "Surface", theme), themeVariables)];
                        const width = CARD_WIDTH - 48;
                        text(card, role.name, 18, width, foreground.hex, "Role name").fills = [themedPaint(foreground, themeVariables)];
                        const metadata = frame(card, "Token details", "VERTICAL", width, 8);
                        text(metadata, theme === "Dark" ? role.hexDark : role.hex, 12, width, foreground.hex, "HEX value").fills = [themedPaint(foreground, themeVariables)];
                        text(metadata, role.token, 12, width, foreground.hex, "Token name").fills = [themedPaint(foreground, themeVariables)];
                        text(metadata, `Source: ${role[`source${theme}`]}`, 11, width, foreground.hex, "Source reference").fills = [themedPaint(foreground, themeVariables)];
                        await interactiveSample(card, page, role, palette, theme, themeVariables, themeCollection, roles.indexOf(role));
                    }
                    }
                }
                for (let index = 0; index < 2; index++) await toggles[index].setReactionsAsync([
                    { trigger: { type: "ON_CLICK" }, actions: [{ type: "NODE", navigation: "NAVIGATE", destinationId: boards[1 - index].id, transition: null }] }
                ]);
            }
            await figma.setCurrentPageAsync(originalPage);
            brandBoard = this.create({ ...palette, semantics: [] }, variables, collection);
            text(brandBoard, `${pages.length} semantic category pages created. Each has Light/Dark UI samples. Open a category page and Present its Light frame to try the interactions.`, 16);
            return { board: brandBoard, pages };
        } catch (error) {
            await figma.setCurrentPageAsync(originalPage);
            for (const page of pages) page.remove();
            if (brandBoard) brandBoard.remove();
            originalPage.selection = selection;
            throw error;
        }
    }
}
