import { FONT, WIDTH, CONTENT, frame, text, configureTypography } from "./canvas-nodes.js";
import { populateBrandBoard } from "./brand-board.js";
import { populateCategory } from "./category-sheet.js";
import { SampleColors } from "../sample-spec.js";
import { assetButtonWeight } from "../components/button.js";

export async function loadCanvasFont(settings) {
    // Figma requires the font to be loaded before editing a text node.
    // Load it before writing variables so a missing font leaves the file untouched.
    configureTypography(settings);
    const required=[{...FONT}];
    if(settings)required.push({family:settings.headingFamily==="inherit"?settings.fontFamily:settings.headingFamily,style:settings.headingWeight===700?"Bold":"Regular"});
    if(settings)required.push({family:settings.fontFamily,style:assetButtonWeight(settings)===700?"Bold":"Regular"});
    const unique=[...new Map(required.map(font=>[font.family+'/'+font.style,font])).values()];
    const available=await figma.listAvailableFontsAsync();
    for(const font of unique)if(!available.some(item=>item.fontName.family===font.family && item.fontName.style===font.style)) {
        throw new Error(`${font.family} ${font.style} is not available in this Figma file. Enable or install this family in Figma, or choose another font.`);
    }
    await Promise.all(unique.map(font=>figma.loadFontAsync(font)));
}

export async function createSheets(palette, bindings, progress) {
    const originalPage = figma.currentPage;
    // Viewport coordinates are in document units and belong to the visible page.
    const viewportCenter = figma.viewport.center;
    const pages = [];
    const colors = new SampleColors(palette.semantics);
    const groups = new Map();
    for (const role of palette.semantics) {
        if (!groups.has(role.group)) groups.set(role.group, []);
        groups.get(role.group).push(role);
    }

    let board;
    try {
        for (const [group, roles] of groups) {
            progress(`Creating ${group} samples (${pages.length + 1}/${groups.size})…`);
            // createPage appends to the document. loadAsync enables child access
            // under dynamic-page without changing the page the user is viewing.
            const page = figma.createPage();
            pages.push(page);
            page.name = `${palette.name} / ${group}`;
            page.setPluginData("semantic-category", group);
            await page.loadAsync();
            await populateCategory(page, group, roles, colors, bindings);
        }

        await originalPage.loadAsync();
        board = frame(originalPage, `${palette.name} / Color tokens`, "VERTICAL", WIDTH, 64);
        populateBrandBoard(board, originalPage, palette, bindings?.Light, viewportCenter);
        text(board, `${pages.length} semantic category pages created. Each has Light/Dark UI samples. Open a category page and Present its Light frame to try the interactions.`, 16, CONTENT);
        // Selection belongs to the active page. The viewport call reveals the result.
        if (figma.currentPage.id === originalPage.id) {
            originalPage.selection = [board];
            figma.viewport.scrollAndZoomIntoView([board]);
        }
        return { board, pages };
    } catch (error) {
        // Removing a page or frame also removes all of its generated descendants.
        for (const page of pages) page.remove();
        if (board) board.remove();
        throw error;
    }
}
