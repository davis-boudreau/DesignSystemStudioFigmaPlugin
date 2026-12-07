import { initializePreview } from "./interactions.js";

const escape = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);

/** Package authored interactions and per-preview data into the offline iframe. */
export function componentDocument(recipe, previewRevision = null, fontCSS = "") {
    const settings = JSON.stringify({roleName:recipe.role.name,roleToken:recipe.role.token,
        theme:recipe.theme,indeterminate:recipe.indeterminate,previewRevision}).replace(/</g,"\\u003c");
    const script = `(${initializePreview.toString()})(${settings});`.replace(/<\/script/gi,"<\\/script");
    const styles=`${fontCSS}\n${recipe.css}`.replace(/<\/style/gi,"<\\/style");
    return `<!doctype html><html lang="en" data-theme="${recipe.theme.toLowerCase()}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(recipe.role.name)}</title><style>${styles}</style></head><body>${recipe.html}<script>${script}</script></body></html>`;
}
