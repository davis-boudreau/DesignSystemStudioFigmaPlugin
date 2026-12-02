import { defaultColor } from "./theme-defaults.js";

export function roleColor(palette, name, theme) {
    const role = palette.semantics.find(role => role.name.toLowerCase() === name.toLowerCase());
    return role ? { hex: theme === "Dark" ? role.hexDark : role.hex, token: role.token }
        : { hex: defaultColor({ name, group: "Surfaces", step: 500 }, theme) };
}

export function sampleSpec(role, palette, theme) {
    const own = { hex: theme === "Dark" ? role.hexDark : role.hex, token: role.token };
    const name = role.name.toLowerCase();
    const get = name => roleColor(palette, name, theme);
    const spec = { kind: "card", label: "Content card", body: "A heading, text and a clear action.",
        background: get("Surface"), foreground: get("Text"), border: get("Border"), accent: get("Primary action"),
        disabled: name.includes("disabled"), role: own };
    if (role.group.endsWith(" action")) {
        const action = role.group.replace(" action", "");
        spec.kind = "button";
        spec.label = `${action} action`;
        spec.background = get(`${action} action`);
        spec.foreground = get(`On ${action.toLowerCase()}`);
        if (name.startsWith("on ")) spec.foreground = own;
        else if (name.includes("border")) spec.border = own;
        else spec.background = own;
    } else if (role.group === "Text" || role.group === "Links") {
        spec.kind = role.group === "Links" ? "link" : "card";
        spec.foreground = own;
        if (name.includes("inverse")) spec.background = get("Surface inverse");
        spec.label = role.group === "Links" ? "Explore components →" : "A heading and clear text";
    } else if (role.group === "Borders and focus") {
        spec.border = own;
        spec.label = name.includes("focus") ? "Focused content card" : "Outlined content card";
    } else if (role.group === "Form controls") {
        spec.kind = "input";
        spec.label = "Email address";
        spec.background = get("Control background");
        spec.foreground = get("Control text");
        spec.border = get("Control border");
        if (name.includes("background")) spec.background = own;
        else if (name.includes("border") || name.includes("caret")) spec.border = own;
        else spec.foreground = own;
    } else if (role.group === "Selection") {
        spec.kind = "checkbox";
        spec.label = "Receive updates";
        spec.checked = !name.includes("unchecked");
        spec.background = get(spec.checked ? "Checked background" : "Unchecked background");
        spec.foreground = get("Checked mark");
        if (name.includes("mark") || name.includes("text")) spec.foreground = own;
        else if (name.includes("border")) spec.border = own;
        else spec.background = own;
    } else if (role.group === "Feedback") {
        const status = name.replace(/^on /, "").split(" ")[0];
        spec.kind = "alert";
        spec.label = `${status[0].toUpperCase()}${status.slice(1)} notification`;
        spec.background = get(`${status} background`);
        spec.foreground = get(`${status} text`);
        spec.border = get(`${status} border`);
        if (name.includes("text") || name.startsWith("on ")) spec.foreground = own;
        else if (name.includes("border")) spec.border = own;
        else if (name.includes("icon")) spec.accent = own;
        else spec.background = own;
    } else spec.background = own;
    return spec;
}

export function interactionSpec(role, palette, theme, state) {
    let candidate;
    if (role.group.endsWith(" action") && role.name === role.group) {
        const prefix = role.group === "Text action" ? "Text action" : role.group.replace(" action", "");
        candidate = `${prefix} ${state}`;
    } else {
        const names = { Surface: `Surface ${state}`, Border: `Border ${state}`, Link: `Link ${state}`,
            "Control background": `Control ${state} background`, "Checked background": `Checked ${state} background` };
        candidate = names[role.name];
    }
    const related = palette.semantics.find(value => value.name === candidate);
    return sampleSpec(related ?? role, palette, theme);
}
