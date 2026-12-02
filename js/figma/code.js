import { buildGenerationPalette } from "../palette-model.js";
import { PaletteVariables } from "./variable-engine.js";
import { createSheets, loadCanvasFont } from "./canvas-engine.js";

// Figma injects the manifest's bundled UI as __html__. showUI opens an iframe
// with browser APIs and supplies the editor's theme variables to its CSS.
figma.showUI(__html__, { width: 1160, height: 820, themeColors: true });

function post(type, message, data) {
    // The iframe receives this object in event.data.pluginMessage.
    figma.ui.postMessage({ type, message, ...data });
}

let busy = false;
// Figma unwraps pluginMessage from the iframe's parent.postMessage call.
// Serialize requests so their asynchronous document writes cannot overlap.
figma.ui.onmessage = async message => {
    if (message?.type !== "create-palette" || busy) return;
    busy = true;
    try {
        const palette = buildGenerationPalette(message.palette);
        await loadCanvasFont();
        const bindings = message.createVariables === true
            ? (await PaletteVariables.load(figma.variables)).writePalette(palette)
            : null;
        const { board, pages } = await createSheets(palette, bindings,
            message => post("progress", message));
        const description = `Created ${palette.brands.length} brand ramp${palette.brands.length === 1 ? "" : "s"} and ${palette.semantics.length} semantic colors`;
        const modeNote = bindings?.split ? " Themes use separate variable collections for this file’s mode limit." : "";
        post("success", `${description}; ${pages.length} category pages with Light/Dark samples.${modeNote}`, {
            payload: { nodeId: board.id, pages: pages.length, tokens: palette.tokens.length + palette.semantics.length }
        });
        // notify shows native feedback in the editor, outside the iframe.
        figma.notify(description);
    } catch (error) {
        post("error", "Could not create palette", { details: error?.message ?? String(error) });
    } finally {
        busy = false;
    }
};
