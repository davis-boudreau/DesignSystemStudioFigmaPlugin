import { ColorEngine } from "../color-engine.js";
import { THEMES } from "../theme-defaults.js";

/** Converts a validated palette HEX value to Figma's 0–1 RGB channels. */
export function toFigmaColor(hex) {
    const { r, g, b } = ColorEngine.hexToRgb(hex);
    return { r: r / 255, g: g / 255, b: b / 255 };
}

function variableName(token) {
    // Slash-separated names create groups in Figma's Variables panel.
    return token.replace(/\./g, "/");
}

function ensureModes(collection) {
    // Mode names are user-facing. Figma stores variable values by mode ID.
    for (const theme of THEMES) {
        if (!collection.modes.some(mode => mode.name === theme)) collection.addMode(theme);
    }
}

/** Reads and writes local variables for one generation request. */
export class PaletteVariables {
    #api;
    #collections;
    #variablesByCollection = new Map();

    constructor(api, collections, variables) {
        this.#api = api;
        this.#collections = collections;
        for (const variable of variables) {
            const id = variable.variableCollectionId;
            if (!this.#variablesByCollection.has(id)) this.#variablesByCollection.set(id, new Map());
            this.#variablesByCollection.get(id).set(variable.name, variable);
        }
    }

    static async load(api) {
        // The async inventory methods support dynamic-page access. Read each
        // inventory once and index by collection ID and variable name.
        const [collections, variables] = await Promise.all([
            api.getLocalVariableCollectionsAsync(),
            api.getLocalVariablesAsync()
        ]);
        return new PaletteVariables(api, collections, variables);
    }

    #createCollection(name, theme) {
        // New collections have one default mode. Rename it to use the first
        // theme even when the file's plan permits only one mode.
        const collection = this.#api.createVariableCollection(name);
        collection.renameMode(collection.defaultModeId, theme);
        return collection;
    }

    #validateTypes(collection, entries) {
        const existing = this.#variablesByCollection.get(collection?.id);
        for (const { token } of entries) {
            const variable = existing?.get(variableName(token));
            if (variable && variable.resolvedType !== "COLOR") {
                throw new Error(`Existing variable is not a color: ${token}`);
            }
        }
    }

    #writeCollection(collection, themes, palette) {
        const existing = this.#variablesByCollection.get(collection.id);
        const variables = new Map();
        // Older one-mode collections may still use the original mode name.
        const modeIds = new Map(themes.map(theme => {
            const mode = collection.modes.find(mode => mode.name === theme);
            return [theme, mode?.modeId ?? collection.defaultModeId];
        }));
        const getColor = token => {
            const name = variableName(token);
            // Under dynamic-page access createVariable takes the collection
            // object. An existing COLOR variable keeps its ID and bindings.
            return existing?.get(name) ?? this.#api.createVariable(name, collection, "COLOR");
        };
        for (const { token, hex } of palette.tokens) {
            const variable = getColor(token);
            const color = toFigmaColor(hex);
            // Each mode stores its own value, even when the primitive is shared.
            for (const id of modeIds.values()) variable.setValueForMode(id, color);
            variables.set(token, variable);
        }
        for (const role of palette.semantics) {
            const variable = getColor(role.token);
            for (const [theme, id] of modeIds) {
                // Aliases reference the source variable so edits to a ramp
                // propagate to semantic colors in the document.
                const source = variables.get(role[`source${theme}`]);
                variable.setValueForMode(id, this.#api.createVariableAlias(source));
            }
            variables.set(role.token, variable);
        }
        return Object.fromEntries([...modeIds].map(([theme, modeId]) =>
            [theme, { collection, modeId, variables }]));
    }

    writePalette(palette) {
        const entries = [...palette.tokens, ...palette.semantics];
        let light = this.#collections.find(collection => collection.name === palette.name);
        this.#validateTypes(light, entries);
        light ??= this.#createCollection(palette.name, "Light");
        try {
            ensureModes(light);
        } catch (error) {
            // A file's plan can restrict addMode. Only that failure warrants
            // splitting the two themes into separate collections.
            if (!/limited to\s+\d+\s+modes?\s+only|mode limit|maximum.*modes/i.test(error.message)) throw error;
            const darkName = `${palette.name} / Dark`;
            const existingDark = this.#collections.find(collection => collection.name === darkName);
            this.#validateTypes(existingDark, entries);
            const dark = existingDark ?? this.#createCollection(darkName, "Dark");
            return {
                ...this.#writeCollection(light, ["Light"], palette),
                ...this.#writeCollection(dark, ["Dark"], palette),
                split: true
            };
        }
        return { ...this.#writeCollection(light, THEMES, palette), split: false };
    }
}
