import { defaultColor } from "./theme-defaults.js";

// Concrete examples shared by the browser and the native Figma sheets.
const examples = new Map([
    ["Surfaces", ["Order summary", "2 items · $64.00", "Everyday mini site"]],
    ["Text", ["Delivery by Friday", "Tracking arrives by email.", "Shipping details"]],
    ["Borders and focus", ["Shipping address", "42 Market Street", "Checkout address card"]],
    ["Primary action", ["Place order", "Submit the checkout form.", "Checkout"]],
    ["Secondary action", ["Save for later", "Keep this cart for another visit.", "Shopping cart"]],
    ["Accent action", ["Apply offer", "Use a 15% member discount.", "Member rewards"]],
    ["Destructive action", ["Delete workspace", "Permanently remove shared files.", "Workspace settings"]],
    ["Success action", ["Mark as resolved", "Close the support ticket.", "Support inbox"]],
    ["Warning action", ["Continue offline", "Changes will sync when you reconnect.", "Connection warning"]],
    ["Outline action", ["View invoice", "Open a PDF of the receipt.", "Billing history"]],
    ["Text action", ["Clear filters", "Show all catalog items again.", "Catalog filters"]],
    ["Links", ["Track shipment →", "Open the carrier’s tracking page.", "Order confirmation"]],
    ["Form controls", ["Email address", "name@example.com", "Receipt delivery"]],
    ["Selection", ["Email me order updates", "Get notified when the order ships.", "Notification preferences"]],
    ["Feedback", ["Order received", "Your confirmation email is on its way.", "Checkout status"]]
]);

const feedback = new Map([
    ["success", ["Order received", "Your confirmation email is on its way."]],
    ["warning", ["Delivery may be delayed", "Severe weather could add one business day."]],
    ["danger", ["Payment declined", "Check your card details or try another card."]],
    ["info", ["Order shipped", "Follow your package from the order details."]]
]);

export function sampleContext(group) {
    return examples.get(group)?.[2] ?? "Custom component";
}

function assignedColor(role, theme) {
    return { hex: theme === "Dark" ? role.hexDark : role.hex, token: role.token };
}

/** Shared semantic lookup for the lifetime of one resolved palette. */
export class SampleColors {
    #roles;

    constructor(roles) {
        this.#roles = new Map(roles.map(role => [role.name.toLowerCase(), role]));
    }

    role(name) {
        return this.#roles.get(name.toLowerCase());
    }

    color(name, theme) {
        const role = this.role(name);
        return role ? assignedColor(role, theme)
            : { hex: defaultColor({ name, group: "Surfaces", step: 500 }, theme) };
    }
}

export function sampleSpec(role, colors, theme) {
    const own = assignedColor(role, theme);
    const name = role.name.toLowerCase();
    const get = name => colors.color(name, theme);
    const [label, body] = examples.get(role.group) ?? ["Project overview", "3 tasks remaining"];
    const spec = { kind: "card", label, body,
        background: get("Surface"), foreground: get("Text"), border: get("Border"), accent: get("Primary action"),
        disabled: name.includes("disabled"), role: own };
    if (role.group.endsWith(" action")) {
        const action = role.group.replace(" action", "");
        spec.kind = "button";
        const state = name.match(/\b(hover|active|focus|selected|disabled)\b/)?.[1];
        const prefix = action === "Text" ? "Text action" : action;
        spec.background = get(state ? `${prefix} ${state}` : role.group);
        spec.foreground = get(`On ${action.toLowerCase()}${state ? ` ${state}` : ""}`);
        spec.border = get(state ? `${action} ${state} border` : `${role.group} border`);
        if (name.startsWith("on ")) spec.foreground = own;
        else if (name.includes("border")) spec.border = own;
        else spec.background = own;
    } else if (role.group === "Text" || role.group === "Links") {
        spec.kind = role.group === "Links" ? "link" : "card";
        spec.foreground = own;
        if (name.includes("inverse")) spec.background = get("Surface inverse");
    } else if (role.group === "Borders and focus") {
        spec.border = own;
    } else if (role.group === "Form controls") {
        spec.kind = "input";
        spec.background = get("Control background");
        spec.foreground = get("Control text");
        spec.border = get("Control border");
        if (name.includes("invalid")) spec.body = "Enter a valid email address.";
        if (name.includes("valid") && !name.includes("invalid")) spec.body = "Email address verified.";
        if (name.includes("helper")) spec.body = "We’ll send your receipt to this address.";
        if (name.includes("required")) spec.label += " *";
        if (name.includes("background")) spec.background = own;
        else if (name.includes("border") || name.includes("caret")) spec.border = own;
        else spec.foreground = own;
    } else if (role.group === "Selection") {
        spec.kind = "checkbox";
        spec.checked = !name.includes("unchecked");
        spec.indeterminate = name.includes("indeterminate");
        spec.background = get(spec.checked ? "Checked background" : "Unchecked background");
        spec.foreground = get("Checked mark");
        if (name.includes("mark") || name.includes("text")) spec.foreground = own;
        else if (name.includes("border")) spec.border = own;
        else spec.background = own;
    } else if (role.group === "Feedback") {
        const status = name.replace(/^on /, "").split(" ")[0];
        spec.kind = "alert";
        [spec.label, spec.body] = feedback.get(status) ?? feedback.get("info");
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

// Identify which CSS property the assigned token colors in this sample.
export function sampleProperty(spec) {
    if (spec.foreground === spec.role) return "color";
    if (spec.border === spec.role) return "border-color";
    if (spec.accent === spec.role) return "color (status icon)";
    return "background-color";
}

export function interactionSpec(role, colors, theme, state) {
    let candidate;
    if (role.group.endsWith(" action") && role.name === role.group) {
        const prefix = role.group === "Text action" ? "Text action" : role.group.replace(" action", "");
        candidate = `${prefix} ${state}`;
    } else {
        const names = { Surface: `Surface ${state}`, Border: `Border ${state}`, Link: `Link ${state}`,
            "Control background": `Control ${state} background`, "Checked background": `Checked ${state} background` };
        candidate = names[role.name];
    }
    const related = candidate ? colors.role(candidate) : undefined;
    return sampleSpec(related && related.name === candidate ? related : role, colors, theme);
}
