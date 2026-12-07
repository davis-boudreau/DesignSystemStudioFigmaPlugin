export const primitiveVariable = token => `--ds-${token.replace(/^color\./, "").replaceAll(".", "-")}`;

// Keep aliases faithful to the editor, including exact site-default colours.
export function cssTokenSheet(palette, semanticVariables, selectedRole, website = false) {
    if (website) return websiteTokenSheet(palette, semanticVariables, selectedRole);
    const primitives = new Map(palette.tokens.map(token => [token.token, token]));
    const semantics = new Map(palette.semantics.map(role => [`--${role.key}`, role]));
    const usedRoles = [...semanticVariables.keys()].map(key => semantics.get(key)).filter(Boolean);
    const sources = new Set(usedRoles.flatMap(role => [role.sourceLight, role.sourceDark]));
    const brand = palette.brands.find(brand => brand.ramp.some(token => sources.has(token.token)))
        ?? palette.brands.find(brand => brand.key !== "neutrals") ?? palette.brands[0];
    const exampleSteps = brand.ramp.filter(token => [500, 700].includes(token.step));
    for (const token of exampleSteps) sources.add(token.token);
    const foundation = [...sources].map(token => primitives.get(token)).filter(Boolean);
    const root = `:root {\n  --spacing: 0.25rem; /* 4px: p-4 = 1rem, p-6 = 1.5rem */\n${foundation.map(token => `  ${primitiveVariable(token.token)}: ${token.hex};`).join("\n")}\n}`;
    const aliases = theme => usedRoles.map(role => `  --${role.key}: var(${primitiveVariable(role[`source${theme}`])});`).join("\n");
    const light = aliases("Light"), dark = aliases("Dark");
    const css = `/* 1. Foundation tokens: custom brand/step and preserved site colours */\n${root}\n\n/* 2. Semantic aliases: component intent stays stable across themes */\n:root, [data-theme="light"] {\n${light}\n}\n[data-theme="dark"] {\n${dark}\n}\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme]) {\n${dark.split("\n").map(line => `  ${line}`).join("\n")}\n  }\n}`;
    const bridge = [
        ...foundation.filter(token => !token.token.startsWith("color.site.")).map(token => `  --color-${token.token.slice("color.".length).replaceAll(".", "-")}: var(${primitiveVariable(token.token)});`),
        ...usedRoles.map(role => `  --color-${role.key}: var(--${role.key});`)
    ];
    const source = selectedRole?.sourceLight;
    const siteDefault = source?.startsWith("color.site.") || selectedRole?.sourceDark.startsWith("color.site.");
    const alternative = siteDefault ? `\n\n/* Brand-step alternative: select ${brand.name.replace(/\*\//g, "")} / 500 in the editor\n   to use this assignment. Current site-default aliases above are preserved.\n   --${selectedRole.key}: var(${primitiveVariable(exampleSteps[0].token)}); */` : "";
    return { css, bridge: bridge.join("\n"), alternative };
}

export function responsiveCardCSS() {
    return `/* Mobile first: w-full max-w-[30rem] p-4 sm:p-6 */
.part-card {
  box-sizing: border-box;
  inline-size: 100%;
  max-inline-size: 30rem;
  min-inline-size: 0;
  padding: calc(var(--spacing) * 4);
  overflow-wrap: anywhere;
}
.part-card input, .part-card button {
  box-sizing: border-box;
  max-inline-size: 100%;
  min-inline-size: 0;
}
@media (width >= 40rem) { /* Tailwind's default sm breakpoint */
  .part-card { padding: calc(var(--spacing) * 6); }
}`;
}

export function tailwindExample(tokens, role, property, tag, placeholder = false, options = {}) {
    const prefix = placeholder ? "placeholder:text" : property === "background-color" ? "bg"
        : property === "border-color" ? "border" : property === "outline-color" ? "outline" : property === "caret-color" ? "caret" : "text";
    const setup = property === "border-color" ? "border " : property === "outline-color" ? "outline-3 outline-offset-2 " : "";
    const classes = options.classes ?? `${setup}${prefix}-${role.key}`;
    const attributes = options.attributes ?? "";
    const element = tag === "input" || tag === "hr" ? `<${tag} class="${classes}"${attributes}>`
        : `<${tag} class="${classes}"${attributes}>${options.content ?? "..."}</${tag}>`;
    return `/* Tailwind v4 build input; compile with Tailwind.\n   Custom brand ramps use the 50–950 convention. */
@import "tailwindcss";

${tokens.css}

@theme inline {
${tokens.bridge}
}

/* Example markup:
<div class="w-full max-w-[30rem] p-4 sm:p-6">
  ${element}
</div>
*/`;
}
import { websiteTokenSheet } from "./website-token-names.js";

