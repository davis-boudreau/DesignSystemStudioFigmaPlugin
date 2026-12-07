import { buildPalette, buildGenerationPalette } from "../palette-model.js";
import { insertComponent } from "./recipe-renderer.js";
import { insertBrandRamp } from "./brand-board.js";
import { PaletteVariables } from "./variable-engine.js";
import { createSheets, loadCanvasFont } from "./canvas-engine.js";
import { normalizeConfig } from "../studio-config.js";
import { STUDIO_ASSETS } from "../studio-assets.js";
import { buttonStates } from "../button-states.js";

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
    if (!["create-palette", "insert-component", "insert-ramp"].includes(message?.type) || busy) return;
    busy = true;
    try {
        const inserting = message.type === "insert-component";
        const insertingRamp = message.type === "insert-ramp";
        const palette = insertingRamp ? buildPalette({ ...message.palette, semantics: [], anchors: [] })
            : inserting ? buildPalette(message.palette) : buildGenerationPalette(message.palette);
        const role = inserting ? palette.semantics.find(role => role.token === message.roleToken) : null;
        if (inserting && (!role || !["Light", "Dark"].includes(message.theme))) throw new Error("Select a valid role and theme before inserting an example.");
        const configuration=normalizeConfig(message.configuration);
        const kind=["button","header","asset"].includes(message.exampleKind)?message.exampleKind:null;
        if(kind==="asset" && !Object.prototype.hasOwnProperty.call(STUDIO_ASSETS,message.assetKey))throw new Error("Choose an available asset before inserting.");
        if(kind==="button" && role.group!==`${configuration.button.variant} action`)throw new Error("Button role and variant must match.");
        if(kind==="button") {
            const state=buttonStates(role.group).find(state=>state.state===configuration.button.state);
            if(![state.background,state.foreground,state.border].includes(role.name))throw new Error("Button role and preview state must match.");
        }
        if(kind==="header" && role.name!=="Header background")throw new Error("Choose Header background for a header layout.");
        if(kind==="asset" && role.name!=="Surface")throw new Error("Choose Surface for an asset preview.");
        const brand = insertingRamp ? palette.brands.find(brand => brand.key === message.brandKey) : null;
        if (insertingRamp && (!brand || palette.brands.length !== 1 || !["Light", "Dark"].includes(message.theme))) throw new Error("Select a valid colour and theme before inserting a ramp.");
        await loadCanvasFont(inserting || insertingRamp?configuration.foundations:undefined);
        const bindings = message.createVariables === true
            ? (await PaletteVariables.load(figma.variables)).writePalette(palette)
            : null;
        if (insertingRamp) {
            const node = await insertBrandRamp(brand, bindings?.[message.theme],configuration);
            post("success", `Inserted ${brand.name} ramp (11 shades) on the current page.`, { payload: { nodeId: node.id } });
            figma.notify(`Inserted ${brand.name} ramp`);
            return;
        }
        if (inserting) {
            const node = await insertComponent(palette, role, message.theme, bindings?.[message.theme], {site:message.exampleKind === "site",kind,assetKey:message.assetKey,configuration});
            post("success", `Inserted ${role.name} example (${message.theme}) on the current page.`, { payload: { nodeId: node.id } });
            figma.notify(`Inserted ${role.name} example`);
            return;
        }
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
        post("error", message.type === "insert-ramp" ? "Could not insert ramp" : message.type === "insert-component" ? "Could not insert example" : "Could not create palette", { details: error?.message ?? String(error) });
    } finally {
        busy = false;
    }
};
