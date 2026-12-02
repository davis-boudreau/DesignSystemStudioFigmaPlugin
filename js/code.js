import { buildGenerationPalette } from "./palette-model.js";
import { VariableEngine } from "./variable-engine.js";
import { CanvasEngine } from "./canvas-engine.js";

figma.showUI(__html__, { width: 1160, height: 820, themeColors: true });

let busy = false;
figma.ui.onmessage = async message => {
    if (message?.type !== "create-palette") return;
    if (busy) return;
    busy = true;
    try {
        const palette = buildGenerationPalette(message.palette);
        await CanvasEngine.loadFonts();
        const variables = new Map();
        let collection = null;
        let themeBindings = null;
        if (message.createVariables === true) {
            themeBindings = await VariableEngine.createPaletteVariables(palette);
            collection = themeBindings.Light.collection;
            for (const [name, variable] of themeBindings.Light.variables) variables.set(name, variable);
        }
        const { board, pages } = await CanvasEngine.createSheets(palette, variables, collection,
            message => figma.ui.postMessage({ type: "progress", message }), themeBindings);
        const description = `Created ${palette.brands.length} brand ramp${palette.brands.length === 1 ? "" : "s"} and ${palette.semantics.length} semantic colors`;
        figma.ui.postMessage({ type: "success", message: `${description}; ${pages.length} category pages with Light/Dark samples.${themeBindings?.split ? " Themes use separate variable collections for this file’s mode limit." : ""}`, payload: { nodeId: board.id, pages: pages.length, tokens: palette.tokens.length + palette.semantics.length } });
        figma.notify(description);
    } catch (error) {
        figma.ui.postMessage({ type: "error", message: "Could not create palette", details: error.message });
    } finally {
        busy = false;
    }
};
