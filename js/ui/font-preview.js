import { FONT_FACES } from "./font-data.js";
import { headingFont } from "../font-catalog.js";

export function previewFontCSS(configuration) {
    const f=configuration.foundations;
    return [...new Set([f.fontFamily,headingFont(f)])].map(family=>FONT_FACES[family] ?? "").join("\n");
}
