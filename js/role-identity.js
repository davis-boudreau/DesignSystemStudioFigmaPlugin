import { keyOf } from "./theme-defaults.js";

/** Canonical names identify tokens; display labels may change independently. */
export function semanticIdentity(role) {
    if(typeof role.name!=="string" || !role.name.trim() || role.name.trim().length>40)throw new Error("Give each role a canonical name of 1–40 characters.");
    const key = keyOf(role.name.trim());
    if(!key)throw new Error("Use a letter or number in canonical role names.");
    const id = `color.semantic.${key}`;
    if (role.id !== undefined && role.id !== id) throw new Error("Keep a role's canonical name and identity together; edit its display label instead.");
    const displayName = role.displayName === undefined ? role.name : role.displayName;
    if (typeof displayName !== "string" || !displayName.trim() || displayName.trim().length > 40) throw new Error("Give each semantic role a display label of 1–40 characters.");
    return {id,displayName:displayName.trim()};
}

export const roleLabel = role => role.displayName ?? role.name;
