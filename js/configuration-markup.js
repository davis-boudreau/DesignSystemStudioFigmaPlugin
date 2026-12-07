import { CONFIGURATION_FIELDS, configurationFieldId } from "./configuration-fields.js";

const escape = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);

/** Build-time HTML keeps controls visible in dist/ui.html and avoids DOM plumbing. */
export function configurationControlMarkup(field) {
    const id = escape(configurationFieldId(field));
    const label = escape(field.label);
    if (field.type === "checkbox") return `<label class="checkbox"><input id="${id}" type="checkbox"${field.default ? " checked" : ""}>${label}</label>`;
    let control;
    if (field.type === "select") {
        const options = field.special ? "" : field.choices.map(([value,text]) =>
            `<option value="${escape(value)}"${value === field.default ? " selected" : ""}>${escape(text)}</option>`).join("");
        control = `<select id="${id}">${options}</select>`;
    } else {
        const attributes = Object.entries({min:field.min,max:field.max,step:field.step,maxlength:field.maxLength})
            .filter(([,value])=>value !== undefined).map(([key,value])=>` ${key}="${escape(value)}"`).join("");
        control = `<input id="${id}" type="${escape(field.type)}"${attributes} value="${escape(field.default)}">`;
    }
    return `<label class="field">${label}${control}</label>`;
}

export function renderConfigurationControls(template) {
    const panels = new Set();
    const html = template.replace(/<!-- configuration:([a-z-]+) -->/g, (_,panel) => {
        if (panels.has(panel)) throw new Error(`Duplicate configuration panel: ${panel}`);
        panels.add(panel);
        const fields = CONFIGURATION_FIELDS.filter(field=>field.panel === panel);
        if (!fields.length) throw new Error(`Unknown configuration panel: ${panel}`);
        return fields.map(configurationControlMarkup).join("\n");
    });
    for (const field of CONFIGURATION_FIELDS) if (!panels.has(field.panel)) throw new Error(`Missing configuration panel: ${field.panel}`);
    return html;
}
