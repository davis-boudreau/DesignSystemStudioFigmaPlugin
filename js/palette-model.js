import { RampGenerator } from "./ramp-generator.js";
import { MAX_BRAND_COLORS } from "./limits.js";
import { MAX_SEMANTIC_ROLES, orderSemanticRoles, isAdvancedRole } from "./semantic-roles.js";
import { SITE_SOURCES, keyOf } from "./theme-defaults.js";
import { semanticIdentity } from "./role-identity.js";

function namedColor(value, kind) {
    if (!value || typeof value.name !== "string" || !value.name.trim() || value.name.trim().length > 40) {
        throw new Error(`Give each ${kind} a name of 1–40 characters.`);
    }
    if (typeof value.hex !== "string" || !/^#[0-9a-f]{6}$/i.test(value.hex)) {
        throw new Error(`Enter a six-digit HEX color for ${value.name}.`);
    }
    const name = value.name.trim();
    const key = keyOf(name);
    if (!key) throw new Error(`Use at least one letter or number in ${kind} names.`);
    return { name, key, hex: value.hex.toUpperCase() };
}

// The UI can refresh source choices even while a semantic assignment is invalid.
export function buildFoundation(input) {
    if (!input || typeof input.name !== "string" || !input.name.trim() || input.name.trim().length > 100) {
        throw new Error("Enter a palette name of 1–100 characters.");
    }
    if (!Array.isArray(input.brands) || !input.brands.length || input.brands.length > MAX_BRAND_COLORS) {
        throw new Error(`Add between 1 and ${MAX_BRAND_COLORS} brand colors.`);
    }
    if (input.anchors !== undefined && (!Array.isArray(input.anchors) || input.anchors.length > 12)) {
        throw new Error("Use up to 12 UI anchors.");
    }
    const brands = input.brands.map(value => namedColor(value, "brand color"));
    const anchors = (input.anchors ?? []).map(value => namedColor(value, "UI anchor"));
    for (const group of [brands, anchors]) {
        if (new Set(group.map(value => value.key)).size !== group.length) {
            throw new Error("Use distinct names within brand colors and UI anchors.");
        }
    }
    for (const brand of brands) brand.ramp = RampGenerator.generate(brand.hex, brand.key);
    for (const anchor of anchors) anchor.token = `color.ui.${anchor.key}`;
    const sources = new Map([...SITE_SOURCES, ...brands.flatMap(brand => brand.ramp.map(token => [token.token, token]))]);
    return { name: input.name.trim(), brands, anchors, sources };
}

/** Resolves editable role assignments against validated ramps for both themes. */
export function resolvePalette({ name, brands, anchors, sources }, assignments = []) {
    if (!Array.isArray(assignments) || assignments.length > MAX_SEMANTIC_ROLES) {
        throw new Error(`Use up to ${MAX_SEMANTIC_ROLES} semantic color roles.`);
    }
    const semantics = orderSemanticRoles(assignments.map(role => {
        const source = sources.get(role?.sourceLight ?? role?.source);
        if (!source) throw new Error(`Select a ramp shade for ${role?.name || "each semantic role"}.`);
        const darkSource = sources.get(role.sourceDark ?? role.source ?? role.sourceLight);
        if (!darkSource) throw new Error(`Select a Dark shade for ${role.name}.`);
        const named = namedColor({ name: role.name, hex: source.hex }, "semantic role");
        const group = typeof role.group === "string" && role.group.trim() ? role.group.trim().slice(0, 40) : "Custom";
        return { ...named, ...semanticIdentity({...role,name:named.name}), group, advanced: role.advanced === true || isAdvancedRole({ name: named.name, group }), token: `color.semantic.${named.key}`, source: source.token,
            sourceLight: source.token, sourceDark: darkSource.token, hexDark: darkSource.hex };
    }));
    if (new Set(semantics.map(role => role.key)).size !== semantics.length) {
        throw new Error("Use distinct semantic role names.");
    }
    const tokenNames = [...brands.flatMap(brand => brand.ramp.map(token => token.token)), ...anchors.map(anchor => anchor.token), ...semantics.map(role => role.token)];
    if (new Set(tokenNames).size !== tokenNames.length) throw new Error("A brand name conflicts with a reserved UI or semantic token path.");
    return {
        name, brands, anchors, semantics,
        tokens: [
            ...brands.flatMap(brand => brand.ramp),
            ...[...new Set(semantics.flatMap(role => [role.sourceLight, role.sourceDark]))].filter(token => SITE_SOURCES.has(token)).map(token => SITE_SOURCES.get(token)),
            ...anchors.map(anchor => ({ token: anchor.token, hex: anchor.hex }))
        ]
    };
}

export function buildPalette(input) {
    return resolvePalette(buildFoundation(input), input.semantics);
}

export function buildGenerationPalette(input) {
    const included = input?.includeAdvancedGroups ?? [];
    if (!Array.isArray(included) || included.some(group => typeof group !== "string")) {
        throw new Error("Choose the categories whose advanced roles should be generated.");
    }
    const groups = new Set(included);
    if (!Array.isArray(input?.semantics)) return buildPalette(input);
    const semantics = input.semantics.filter(role => {
        const name = typeof role?.name === "string" ? role.name.trim() : "";
        const group = typeof role?.group === "string" ? role.group.trim().slice(0, 40) : "";
        const advanced = role?.advanced === true || isAdvancedRole({ name, group });
        return !advanced || groups.has(group);
    });
    return buildPalette({ ...input, semantics });
}
