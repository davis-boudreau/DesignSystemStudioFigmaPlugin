import site from "./site-theme.json" with { type: "json" };

const stableFoundations = Object.entries(site.Light).filter(([name, hex]) =>
    /^(brand-|(?:primary|secondary|accent|neutral|success|warning|danger)-\d+$)/.test(name)
    && (!site.Dark[name] || site.Dark[name] === hex));
const foundationNames = new Map(stableFoundations);
const rampFamilies = { "brand-1": "primary", "brand-2": "secondary", neutrals: "neutral", "accent-green": "accent" };

// Reuse an original website step only when its value is also identical. The
// plugin's generated ramps differ from the supplied website at some steps.
export function websitePrimitiveName(token) {
    const match = !token.token.startsWith("color.site.") && token.token.match(/^color\.(.+)\.(\d+)$/);
    if (match) {
        const [, family, step] = match;
        const original = `${rampFamilies[family] ?? family}-${step}`;
        if (foundationNames.get(original) === token.hex) return `--${original}`;
        if (step === "500") {
            const brand = stableFoundations.find(([name, hex]) => name.startsWith("brand-") && hex === token.hex);
            if (brand) return `--${brand[0]}`;
        }
        const generated = `${family}-${step}`;
        return `--${foundationNames.has(generated) ? "custom-" : ""}${generated}`;
    }
    const original = stableFoundations.find(([, hex]) => hex === token.hex);
    return original ? `--${original[0]}` : null;
}

export function websiteRoleName(role) {
    if (!role.group.endsWith(" action")) return `--${role.key}`;
    const variant = role.group.replace(/ action$/, "").toLowerCase();
    const state = role.name.toLowerCase().match(/\b(hover|active|focus|selected|disabled)\b/)?.[1];
    const part = role.name.startsWith("On ") ? state ? `${state}-text` : "text"
        : role.name.endsWith(" border") ? state ? `${state}-border` : "border"
        : state ?? "bg";
    return `--button-${variant}-${part}`;
}

export function websiteTokenSheet(palette, semanticVariables, selectedRole) {
    const primitives = new Map(palette.tokens.map(token => [token.token, token]));
    const roles = palette.semantics.filter(role => semanticVariables.has(`--${role.key}`));
    const names = new Map(roles.map(role => [`--${role.key}`, websiteRoleName(role)]));
    names.set("--spacing", "--space-unit");
    const foundation = new Map();
    const sourceValue = source => {
        const token = primitives.get(source);
        const name = websitePrimitiveName(token);
        if (!name) return token.hex;
        foundation.set(name, token.hex);
        return `var(${name})`;
    };
    const aliases = theme => roles.map(role => `  ${websiteRoleName(role)}: ${sourceValue(role[`source${theme}`])};`).join("\n");
    const light = aliases("Light"), dark = aliases("Dark");
    const brand = palette.brands.find(brand => brand.key !== "neutrals") ?? palette.brands[0];
    const example = brand.ramp.find(token => token.step === 500);
    const exampleName = websitePrimitiveName(example);
    foundation.set(exampleName, example.hex);
    const spaces = [1,2,4,6,8,10,12,16,20,24];
    const known = name => name.slice(2) in site.Light || name.slice(2) in site.Dark
        || /^--button-(primary|secondary|accent|outline|text)-(bg|text|border|hover|active|hover-text|active-text)$/.test(name);
    const extensions = [...new Set([...foundation.keys(), ...roles.map(websiteRoleName)])].filter(name => !known(name));
    const root = `:root {\n  --space-unit: 4px;\n${spaces.map(step => `  --space-${step}: calc(var(--space-unit) * ${step});`).join("\n")}\n${[...foundation].map(([name, hex]) => `  ${name}: ${hex};`).join("\n")}\n}`;
    const extensionNote = extensions.length ? `\n/* Additional roles/custom ramp steps extend the supplied token system:\n   ${extensions.join(", ")} */` : "";
    const css = `/* Basic/Advanced website tokens; values reflect current editor assignments. */\n${root}${extensionNote}\n\n:root, [data-theme="light"] {\n${light}\n}\n[data-theme="dark"] {\n${dark}\n}\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n${dark.split("\n").map(line => `  ${line}`).join("\n")}\n  }\n}`;
    const rewrite = text => {
        let result = text.replace(/--[a-z0-9-]+/g, name => names.get(name) ?? name);
        for (const step of spaces) result = result.replaceAll(`calc(var(--space-unit) * ${step})`, `var(--space-${step})`);
        if (selectedRole?.group.endsWith(" action")) result = result.replaceAll(".button-example", `.ds-button--${selectedRole.group.replace(/ action$/, "").toLowerCase()}`);
        return result;
    };
    const bridge = ["  --spacing: var(--space-unit);", ...[...foundation].map(([name]) => `  --color-${name.slice(2)}: var(${name});`),
        ...roles.map(role => `  --color-${role.key}: var(${websiteRoleName(role)});`)].join("\n");
    const alternative = selectedRole?.sourceLight.startsWith("color.site.") || selectedRole?.sourceDark.startsWith("color.site.")
        ? `\n\n/* Alternative assignment: select ${brand.name.replace(/\*\//g, "")} / 500 in the editor.\n   ${websiteRoleName(selectedRole)}: var(${exampleName}); */` : "";
    return { css, bridge, alternative, rewrite };
}
