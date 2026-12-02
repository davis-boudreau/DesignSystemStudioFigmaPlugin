import html from "../../samples/site.html";
import css from "../../samples/tokens.css";
import advancedHtml from "../../samples/advanced-site.html";
import advancedCss from "../../samples/advanced-tokens.css";
import { keyOf } from "../theme-defaults.js";

export function previewValues(palette, theme) {
    const values = {};
    for (const role of palette.semantics) values[`--${keyOf(role.name)}`] = theme === "Dark" ? role.hexDark : role.hex;
    const mapping = { primary: "primary-action", secondary: "secondary-action", accent: "accent-action",
        success: "success-emphasis", warning: "warning-emphasis", danger: "danger-emphasis" };
    for (const [cssKey, key] of Object.entries(mapping)) if (values[`--${key}`]) values[`--${cssKey}`] = values[`--${key}`];
    for (const variant of ["primary", "secondary", "accent", "outline", "text"]) {
        const prefix = variant === "text" ? "text-action" : variant;
        for (const [part, role] of Object.entries({ bg: `${variant}-action`, text: `on-${variant}`, hover: `${prefix}-hover`, active: `${prefix}-active`, border: `${variant}-action-border`, "hover-text": `on-${variant}-hover`, "active-text": `on-${variant}-active` })) {
            if (values[`--${role}`]) values[`--button-${variant}-${part}`] = values[`--${role}`];
        }
    }
    for (const area of ["body", "header", "main", "footer"]) {
        const hex = values[`--${area === "body" ? "background" : `${area}-background`}`];
        if (hex) values[`--${area}-background-paint`] = hex;
    }
    return values;
}

export function mountSitePreview(iframe, current, selector) {
    const states = ["primary", "secondary", "accent", "outline", "text"].map(variant => {
        const prefix = variant === "text" ? "text-action" : variant;
        return `.ds-button--${variant}:disabled{background:var(--${prefix}-disabled);color:var(--on-${variant}-disabled);border-color:var(--${variant}-disabled-border)}
        .ds-button--${variant}:focus-visible{background:var(--${prefix}-focus);color:var(--on-${variant}-focus);border-color:var(--${variant}-focus-border)}`;
    }).join("\n");
    const controls = `.input{background:var(--control-background);color:var(--control-text)}
        .input:focus{background:var(--control-focus-background);border-color:var(--control-focus-border)}
        .input:disabled{background:var(--control-disabled-background);color:var(--control-disabled-text);border-color:var(--control-disabled-border)}
        .input[readonly]{background:var(--control-readonly-background);color:var(--control-readonly-text);border-color:var(--control-readonly-border)}
        .input[aria-invalid="true"]{background:var(--control-invalid-background);color:var(--control-invalid-text);border-color:var(--control-invalid-border)}
        .input::placeholder{color:var(--control-placeholder)}`;
    function load() {
        const page = selector.value === "advanced" ? "advanced" : "basic";
        const template = page === "advanced" ? advancedHtml : html;
        const stylesheet = page === "advanced" ? advancedCss : css;
        const bridge = `
            window.addEventListener('message', event => {
                if (event.source !== parent || event.data?.type !== 'theme-preview') return;
                document.documentElement.dataset.theme = event.data.theme.toLowerCase();
                for (const [key,value] of Object.entries(event.data.values)) document.documentElement.style.setProperty(key,value);
                parent.postMessage({type:'sample-theme-ready', page:${JSON.stringify(page)}, title:document.title, theme:event.data.theme, background:getComputedStyle(document.body).backgroundColor}, '*');
            });
            document.addEventListener('submit', event => { event.preventDefault(); });
        `;
        iframe.srcdoc = template.replace(/<link[^>]+href="tokens\.css"[^>]*>/, () => `<style>${stylesheet}\n${states}\n${controls}</style>`)
            .replace('</body>', () => `<script>${bridge}</script></body>`);
    }
    const update = () => {
        const value = current();
        if (value) iframe.contentWindow?.postMessage({ type: "theme-preview", theme: value.theme, values: previewValues(value.palette, value.theme) }, "*");
    };
    iframe.addEventListener("load", update);
    selector.addEventListener("change", load);
    load();
    return update;
}
