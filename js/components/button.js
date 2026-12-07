import { buttonStates, stateSelector, stateModifier } from "../button-states.js";
import { sampleContext } from "../sample-spec.js";
import { keyOf } from "../theme-defaults.js";
import { fontEntry } from "../font-catalog.js";
export const assetButtonWeight = foundations => fontEntry(foundations.fontFamily).weights.includes(700) ? 700 : 400;
export const BUTTON_VARIANTS = ["Primary", "Secondary", "Accent", "Destructive", "Success", "Warning", "Outline", "Text"];
// Reference website sizes; padding ratios supply the small/large scale factors.
export const BUTTON_SIZES = {
    sm: { padding: 6.4, size: 14, minHeight: 38.4 },
    md: { padding: 8, size: 16, minHeight: 48 },
    lg: { padding: 9.76, size: 18, minHeight: 58.56 }
};

// Button definition shared by contextual lessons, configured previews and native export.
const node = (id, tag, text = "", children = [], attributes = {}) => ({ id, tag, text, children, attributes });
const heading = text => node("heading", "h2", text);
const body = text => node("body", "p", text);
const button = (text, id) => node(id, "button", text, [], { type: "button" });

/**
 * Resolve validated settings into renderer units (pixels).
 * @param {{radius:number, paddingX:number, paddingY:number, size:string}} settings
 * @param {{fontSize:number, spacing:number}} foundations
 * @param {string} [size] Optional size for an individual asset button.
 */
export function resolveButtonGeometry(settings, foundations, size = settings.size) {
    const dimensions = BUTTON_SIZES[size];
    const factor = dimensions.padding / BUTTON_SIZES.md.padding;
    return { radius: settings.radius, padding: settings.paddingY * factor,
        paddingInline: settings.paddingX * factor, minHeight: dimensions.minHeight,
        size: dimensions.size * foundations.fontSize / 14, gap: 8 * foundations.spacing / 4 };
}

/** Complete model for the registry and contextual semantic examples. */
export function createButtonModel({role, spec, colors, theme, config}) {
    const tree = createButtonTree(role.group);
    const model = styleButtonRecipe(tree, role, spec, colors, theme, config);
    return { ...model, tree, styles: {
        card: {background:colors.color("Surface",theme),color:colors.color("Text",theme),border:colors.color("Border",theme),padding:24,gap:14,radius:16},
        heading: {size:22},
        summary: {background:colors.color("Surface muted",theme),padding:16,gap:8,radius:8},
        support: {color:colors.color("Text muted",theme),size:12},
        ...model.styles
    }};
}

export const createButtonTree = (group = "Primary action") => node("card", "section", "", [heading("Ready to check out?"),
        body("Your cart · 2 items"), node("summary", "section", "", [node("item", "p", "Everyday essentials"), node("total", "strong", "$64.00")]),
        node("state-guide", "p", "Compare six button states. Click Background, Text, or Border to inspect its token."),
        ...buttonStates(group).map(state => node(`state-${state.state}`, "section", "", [
            node(`state-label-${state.state}`, "h3", state.state[0].toUpperCase() + state.state.slice(1)),
            node(state.id, "button", "", [node(`label-${state.state}`, "span", "Place order")], {
                type: "button", "data-button-state": state.state, disabled: state.state === "disabled",
                ...(state.state === "selected" ? { "aria-pressed": "true" } : {}) }),
            node(`roles-${state.state}`, "div", "", [
                button("Background", `background-${state.state}`), button("Text", `foreground-${state.state}`), button("Border", `border-${state.state}`)
            ], {"data-layout":"roles"})
        ], { "data-button-card": state.state })),
        node("support", "p", "Secure checkout · Free returns within 30 days")]);

/** Paint all six states and map each inspector control to its semantic role. */
export function styleButtonRecipe(tree, role, spec, colors, theme, config) {
    const index = new Map();
    const visit = part => { index.set(part.id, part); part.children.forEach(visit); };
    visit(tree);
    const find = id => index.get(id);
    const styles = {}, actionInspection = {};
    const set = (id, values) => { styles[id] = { ...styles[id], ...values }; };
    const color = name => colors.color(name, theme);
    const name = role.name.toLowerCase();
    let actionState, target, property;
    const states = buttonStates(role.group);
    actionState = states.find(state => [state.background, state.foreground, state.border].includes(role.name)) ?? states[0];
    target = actionState.id;
    for (const state of states) {
        set(state.id, { background: color(state.background), color: color(state.foreground), border: color(state.border),
            borderStyle: "solid", borderWidth: 1, ...resolveButtonGeometry(config.button, config.foundations) });
        set(`label-${state.state}`, { color: color(state.foreground) });
        set(`state-${state.state}`, { gap: 8 });
        set(`roles-${state.state}`, { gap: 8 });
        set(`state-label-${state.state}`, { size: 13 });
        find(`label-${state.state}`).text = spec.label;
        actionInspection[state.id] = state.background;
        actionInspection[`label-${state.state}`] = state.foreground;
        find(`label-${state.state}`).attributes["data-preview-target"] = state.id;
        for (const [part, roleName] of [["background", state.background], ["foreground", state.foreground], ["border", state.border]]) {
            const id = `${part}-${state.state}`;
            actionInspection[id] = roleName;
            find(id).attributes["data-preview-target"] = state.id;
            find(id).attributes["data-button-role"] = roleName;
            set(id, { background: color("Surface muted"), color: color("Text"), border: color("Border"), borderStyle: "solid", borderWidth: 1, padding: 6, size: 11, radius: 4 });
        }
    }
    set(states.find(state => state.state === "focus").id, { outline: color("Focus"), outlineStyle: "solid", outlineWidth: 3, outlineOffset: 2 });
    find("heading").text = sampleContext(role.group);
    find("support").text = spec.body;
    const context = {
        "Destructive action": ["Acme workspace · 4 members", "Shared files and access", "Admin"],
        "Success action": ["Support ticket #1048", "Customer reply received", "Open"],
        "Warning action": ["You're currently offline", "3 changes waiting to sync", "Pending"],
        "Outline action": ["Invoice #1048", "Monthly subscription", "$64.00"],
        "Text action": ["Browse the catalogue", "Category: Everyday essentials", "12 results"],
        "Accent action": ["Member rewards", "Your next order", "15% off"]
    }[role.group];
    if (context) { find("body").text = context[0]; find("item").text = context[1]; find("total").text = context[2]; }
    property = name.startsWith("on ") ? "color" : name.includes("border") ? "border-color" : "background-color";

    return { styles, inspection: actionInspection, state: actionState, target, property };
}

/** Production CSS and Tailwind geometry use the same resolved styles as the card. */
export function buttonLesson(role, actionState, geometry, foundations) {
    const usedVariables = [];
    let productionCSS, utilityOptions;
    const base = buttonStates(role.group)[0];
    const declarations = state => `  background-color: var(--${keyOf(state.background)});
  color: var(--${keyOf(state.foreground)});
  border-color: var(--${keyOf(state.border)});`;
    for (const roleName of [base.background, base.foreground, base.border]) {
        const key = `--${keyOf(roleName)}`;
        if (!usedVariables.includes(key)) usedVariables.push(key);
    }
    productionCSS = `

/* Apply these tokens to a real button, not just the labelled state sample. */
.button-example {
${declarations(base)}
  border-width: 1px;
  border-style: solid;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${geometry.gap}px;
  box-sizing: border-box;
  inline-size: 100%;
  min-height: ${geometry.minHeight}px;
  padding: ${geometry.padding}px ${geometry.paddingInline}px;
  border-radius: ${geometry.radius}px;
  font-family: var(--font-body);
  font-size: ${geometry.size}px;
  line-height: ${foundations.lineHeight};
  letter-spacing: ${foundations.bodyTracking}em;
}`;
    if (actionState.state !== "default") {
        const guard = ["hover", "active", "focus"].includes(actionState.state) ? ":not(:disabled)" : "";
        productionCSS += `\n.button-example${stateSelector(actionState.state)}${guard} {\n${declarations(actionState)}${actionState.state === "disabled" ? "\n  cursor: not-allowed;" : actionState.state === "focus" ? "\n  outline: 3px solid var(--focus);\n  outline-offset: 2px;" : ""}\n}`;
    }
    const classes = state => `bg-${keyOf(state.background)} text-${keyOf(state.foreground)} border-${keyOf(state.border)}`.split(" ");
    utilityOptions = { classes: [`border flex items-center justify-center gap-[${geometry.gap}px] w-full box-border px-[${geometry.paddingInline}px] py-[${geometry.padding}px] rounded-[${geometry.radius}px] min-h-[${geometry.minHeight}px] text-[${geometry.size}px] leading-[${foundations.lineHeight}] tracking-[${foundations.bodyTracking}em] [font-family:var(--font-body)]`, ...classes(base),
        ...(actionState.state === "default" ? [] : classes(actionState).map(token => stateModifier(actionState.state) + token)),
        ...(actionState.state === "focus" ? ["focus-visible:outline-3 focus-visible:outline-focus focus-visible:outline-offset-2"] : [])].join(" "),
        attributes: actionState.state === "disabled" ? " disabled" : actionState.state === "selected" ? ' aria-pressed="true"' : "" };
    return { css: productionCSS, utilityOptions, variables: usedVariables };
}
