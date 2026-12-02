import { THEMES } from "../theme-defaults.js";
import { sampleContext, sampleProperty, sampleSpec } from "../sample-spec.js";
import { PADDING, WIDTH, CONTENT, CARD_WIDTH, applyMode, frame, text, themedPaint } from "./canvas-nodes.js";
import { interactiveSample } from "./sample-components.js";

const NO_VARIABLES = new Map();

export async function populateCategory(page, group, roles, colors, bindings) {
    const rolePositions = new Map(roles.map((role, index) => [role, index]));
    const boards = [];
    const toggles = [];
    for (const theme of THEMES) {
        const binding = bindings?.[theme];
        const themeVariables = binding?.variables ?? NO_VARIABLES;
        const background = colors.color("Background", theme);
        const foreground = themedPaint(colors.color("Text", theme), themeVariables);
        const surface = themedPaint(colors.color("Surface", theme), themeVariables);
        const board = frame(page, `${group} / ${theme}`, "VERTICAL", WIDTH, 48);
        boards.push(board);
        board.x = theme === "Light" ? 0 : WIDTH + 80;
        board.y = 0;
        board.paddingTop = board.paddingBottom = board.paddingLeft = board.paddingRight = PADDING;
        board.fills = [themedPaint(background, themeVariables)];
        applyMode(board, binding);
        const header = frame(board, "Section header", "VERTICAL", CONTENT, 16);
        text(header, `${group} · ${theme}`, 32, CONTENT, foreground, "Category heading");
        text(header, sampleContext(group), 16, CONTENT, foreground, "Example context");
        const toggle = frame(header, "Navigation / Theme switch", "VERTICAL", CONTENT, 8);
        text(toggle, `Switch to ${theme === "Light" ? "Dark" : "Light"} →`, 16, CONTENT, foreground, "Theme switch label");
        toggles.push(toggle);
        for (const advanced of [false, true]) {
            const entries = roles.filter(role => role.advanced === advanced);
            if (!entries.length) continue;
            const section = frame(board, `Roles / ${advanced ? "Advanced" : "Typical"}`, "VERTICAL", CONTENT, 32);
            text(section, `${advanced ? "Advanced" : "Typical"} roles (${entries.length})`, 24, CONTENT, foreground, "Section heading");
            let row;
            for (let index = 0; index < entries.length; index++) {
                if (index % 3 === 0) row = frame(section, `Layout / Role row ${String(Math.floor(index / 3) + 1).padStart(2, "0")}`, "HORIZONTAL", CONTENT, 24);
                const role = entries[index];
                const card = frame(row, `Role / ${role.name}`, "VERTICAL", CARD_WIDTH, 16);
                card.paddingTop = card.paddingBottom = card.paddingLeft = card.paddingRight = 24;
                card.cornerRadius = 12;
                card.fills = [surface];
                const width = CARD_WIDTH - 48;
                text(card, role.name, 18, width, foreground, "Role name");
                const metadata = frame(card, "Token details", "VERTICAL", width, 8);
                text(metadata, theme === "Dark" ? role.hexDark : role.hex, 12, width, foreground, "HEX value");
                text(metadata, role.token, 12, width, foreground, "Token name");
                text(metadata, `Source: ${role[`source${theme}`]}`, 11, width, foreground, "Source reference");
                text(metadata, `CSS · ${sampleProperty(sampleSpec(role, colors, theme))}`, 11, width, foreground, "CSS property");
                await interactiveSample(card, page, role, colors, theme, themeVariables, binding, rolePositions.get(role));
            }
        }
    }
    // setReactionsAsync writes prototype interactions. NAVIGATE targets the
    // other top-level frame on this page by its node ID.
    for (let index = 0; index < toggles.length; index++) await toggles[index].setReactionsAsync([
        { trigger: { type: "ON_CLICK" }, actions: [{ type: "NODE", navigation: "NAVIGATE", destinationId: boards[1 - index].id, transition: null }] }
    ]);
}
