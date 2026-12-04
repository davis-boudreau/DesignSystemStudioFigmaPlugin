export const BUTTON_STATES = ["default", "hover", "active", "focus", "selected", "disabled"];

export function buttonStates(group) {
    const variant = group.replace(/ action$/, "");
    const prefix = variant === "Text" ? "Text action" : variant;
    return BUTTON_STATES.map(state => ({
        state, id: state === "default" ? "action" : `action-${state}`,
        background: state === "default" ? group : `${prefix} ${state}`,
        foreground: `On ${variant.toLowerCase()}${state === "default" ? "" : ` ${state}`}`,
        border: state === "default" ? `${group} border` : `${variant} ${state} border`
    }));
}

export const stateSelector = state => ({ default: "", hover: ":hover", active: ":active", focus: ":focus-visible", selected: '[aria-pressed="true"]', disabled: ":disabled" })[state];
export const stateModifier = state => ({ default: "", hover: "hover:", active: "active:", focus: "focus-visible:", selected: "aria-pressed:", disabled: "disabled:" })[state];
