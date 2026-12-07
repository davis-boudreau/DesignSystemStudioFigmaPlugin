// Curated Google Fonts families. Downloaded files retain their upstream OFL
// notices in assets/fonts; sources and checksums are recorded in manifest.json.
export const FONT_CATALOG = [
    ["DM Sans","sans-serif","dmsans"], ["Inter","sans-serif","inter"],
    ["Roboto","sans-serif","roboto"], ["Open Sans","sans-serif","opensans"],
    ["Lato","sans-serif","lato"], ["Montserrat","sans-serif","montserrat"],
    ["Poppins","sans-serif","poppins"], ["Source Sans 3","sans-serif","sourcesans3"],
    ["Noto Sans","sans-serif","notosans"],
    ["DM Serif Display","serif","dmserifdisplay",[400]], ["DM Serif Text","serif","dmseriftext",[400]],
    ["Merriweather","serif","merriweather"], ["Lora","serif","lora"],
    ["Source Serif 4","serif","sourceserif4"], ["Libre Baskerville","serif","librebaskerville"],
    ["Noto Serif","serif","notoserif"], ["Playfair Display","serif","playfairdisplay"]
].map(([family,category,id,weights=[400,700]])=>({family,category,id,weights,license:"OFL-1.1",
    source:`https://github.com/google/fonts/tree/main/ofl/${id}`}));

export const fontEntry=family=>FONT_CATALOG.find(font=>font.family===family);
export function fontStack(family) {
    const font=fontEntry(family);
    if(!font)throw new Error("Choose a font from the open-source font catalogue.");
    return `"${font.family}",${font.category==="serif"?'Georgia,"Times New Roman",serif':'system-ui,sans-serif'}`;
}
export const headingFont=foundations=>foundations.headingFamily==="inherit"?foundations.fontFamily:foundations.headingFamily;
