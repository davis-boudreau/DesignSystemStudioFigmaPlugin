import site from "./site-theme.json" with { type: "json" };
import { SEMANTIC_ROLES } from "./semantic-roles.js";

export const THEMES = ["Light", "Dark"];
// Brand references keep the names supplied by the brand, independent of UI roles.
export const SITE_BRAND_REFERENCES = Object.entries(site.Light)
    .filter(([name]) => name.startsWith("brand-"))
    .map(([cssName, hex]) => {
        const words = cssName.slice("brand-".length).replaceAll("-", " ");
        return { name: words[0].toUpperCase() + words.slice(1), hex, cssName: `--${cssName}` };
    });
export const SITE_BRANDS = [
    ["Neutrals", site.Light["neutral-500"]],
    ["Brand 1", site.Light["brand-blue"]],
    ["Brand 2", site.Light["brand-dark-grey"]],
    ...SITE_BRAND_REFERENCES
        .filter(({ cssName }) => !["--brand-blue", "--brand-dark-grey"].includes(cssName))
        .map(({ name, hex }) => [name, hex])
];
export const keyOf = name => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const siteToken = hex => `color.site.${hex.slice(1).toLowerCase()}`;

export function defaultColor(role, theme) {
    const values = { ...site.Light, ...site[theme] };
    const dark = theme === "Dark";
    const name = role.name.toLowerCase();
    const key = keyOf(name);
    if (values[key]) return values[key];
    const neutral = step => values[`neutral-${dark ? 1000 - step : step}`] ?? values[dark ? "surface-muted" : "surface"];
    if (role.group.endsWith(" action")) {
        const variant = role.group.replace(" action", "").toLowerCase();
        const family = variant === "destructive" ? "danger" : ["outline", "text"].includes(variant) ? "primary" : variant;
        if (name.includes("disabled")) return name.startsWith("on ") ? values["text-muted"] : values["border"];
        if (name.startsWith("on ")) return values[`on-${family}`] ?? (dark ? values.text : values.surface);
        if (["outline", "text"].includes(variant) && name === `${variant} action`) return values.surface;
        if (name.includes("hover")) return values[`${family}-hover`] ?? values[`button-${variant}-hover`] ?? values[family];
        if (name.includes("active") || name.includes("selected")) return values[`button-${variant}-active`] ?? values[`${family}-700`] ?? values[family];
        return values[family] ?? values.primary;
    }
    if (role.group === "Feedback") {
        const status = name.replace(/^on /, "").split(" ")[0];
        const family = status === "info" ? "primary" : status;
        if (name.startsWith("on ")) return values[`on-${family}`] ?? (dark ? values.background : values.surface);
        return values[`${family}-${dark ? 1000 - role.step : role.step}`] ?? values[family];
    }
    if (role.group === "Form controls") {
        if (name.includes("invalid") || name.includes("required")) return name.includes("background") ? values[`danger-${dark ? 900 : 50}`] : values.danger;
        if (name.includes("valid")) return name.includes("background") ? values[`success-${dark ? 900 : 50}`] : values.success;
        if (name.includes("focus")) return name.includes("background") ? values.surface : values.focus;
        if (name.includes("border")) return values["control-border"];
        if (name.includes("background")) return name.includes("disabled") || name.includes("readonly") ? values["surface-muted"] : values.surface;
        if (name.includes("placeholder") || name.includes("helper") || name.includes("disabled")) return values["text-muted"];
        return values.text;
    }
    if (role.group === "Links") return values[name.includes("hover") || name.includes("active") ? "primary-hover" : name.includes("disabled") ? "text-muted" : "primary"];
    if (role.group === "Text") return name.includes("inverse") ? values.surface : name.includes("muted") || name.includes("subtle") || name.includes("disabled") || name === "placeholder" ? values["text-muted"] : values.text;
    if (role.group === "Surfaces") return name.includes("inverse") ? values.text : values["surface-muted"];
    if (role.group === "Borders and focus") return name.includes("focus") ? values.focus : values.border;
    if (role.group === "Selection") {
        if (name.includes("disabled")) return values[name.includes("mark") ? "text-muted" : "border"];
        if (name.includes("mark")) return values["on-primary"];
        if (name.includes("text")) return values.text;
        if (name.includes("unchecked") && name.includes("background")) return values.surface;
        return values.primary;
    }
    return neutral(role.step ?? 500);
}

export const SITE_DEFAULTS = SEMANTIC_ROLES.map(role => ({
    ...role,
    sourceLight: siteToken(defaultColor(role, "Light")),
    sourceDark: siteToken(defaultColor(role, "Dark"))
}));
export const SITE_SOURCES = new Map(SEMANTIC_ROLES.flatMap(role => THEMES.map(theme => {
    const hex = defaultColor(role, theme);
    return [siteToken(hex), { token: siteToken(hex), hex }];
})));
