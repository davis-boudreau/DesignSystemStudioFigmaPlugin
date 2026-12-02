/** Local color variables and independent Light/Dark semantic aliases. */
export class VariableEngine {
    // Dot paths are token identifiers; Figma uses slash-delimited group names.
    static figmaName(token) {
        const name = token.replaceAll(".", "/");
        if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/i.test(name)) {
            throw new Error(`Invalid color token name: ${token}`);
        }
        return name;
    }

    static async findCollection(name) {
        return (await figma.variables.getLocalVariableCollectionsAsync())
            .find(collection => collection.name === name);
    }

    static async createCollection(name, theme = "Light") {
        const existing = await this.findCollection(name);
        if (existing) return existing;
        const collection = figma.variables.createVariableCollection(name);
        collection.renameMode(collection.defaultModeId, theme);
        return collection;
    }

    static ensureModes(collection) {
        for (const name of ["Light", "Dark"]) {
            if (!collection.modes.some(mode => mode.name === name)) collection.addMode(name);
        }
        return collection.modes;
    }

    static getModeId(collection, name) {
        return collection.modes.find(mode => mode.name === name)?.modeId
            ?? (collection.modes.length === 1 ? collection.defaultModeId : null);
    }

    static async findVariable(collection, name) {
        name = this.figmaName(name);
        return (await figma.variables.getLocalVariablesAsync())
            .find(variable => variable.variableCollectionId === collection.id && variable.name === name);
    }

    static async createColorVariable(collection, name) {
        name = this.figmaName(name);
        const existing = await this.findVariable(collection, name);
        if (existing && existing.resolvedType !== "COLOR") {
            throw new Error(`Existing variable is not a color: ${name}`);
        }
        return existing ?? figma.variables.createVariable(name, collection, "COLOR");
    }

    static hexToFigmaColor(hex) {
        if (typeof hex !== "string" || !/^#[0-9a-f]{6}$/i.test(hex)) {
            throw new Error(`Invalid six-digit HEX color: ${hex}`);
        }
        const value = parseInt(hex.slice(1), 16);
        return { r: ((value >> 16) & 255) / 255, g: ((value >> 8) & 255) / 255, b: (value & 255) / 255 };
    }

    static async createRampVariables(collectionName, tokens, themes = ["Light", "Dark"]) {
        if (typeof collectionName !== "string" || !collectionName.trim()) {
            throw new Error("Enter a collection name.");
        }
        if (!Array.isArray(tokens) || !tokens.length) throw new Error("Generate a ramp first.");
        // Validate the entire payload before modifying the document.
        const names = new Set();
        for (const token of tokens) {
            if (!token || typeof token.token !== "string" || !token.token.trim()) {
                throw new Error("Every token needs a name.");
            }
            if (names.has(token.token)) throw new Error(`Duplicate token: ${token.token}`);
            names.add(token.token);
            this.figmaName(token.token);
            this.hexToFigmaColor(token.hex);
        }
        const collection = await this.createCollection(collectionName.trim(), themes[0]);
        const existingVariables = new Map((await figma.variables.getLocalVariablesAsync())
            .filter(variable => variable.variableCollectionId === collection.id)
            .map(variable => [variable.name, variable]));
        // Detect type collisions before writing any token values.
        for (const token of tokens) {
            const existing = existingVariables.get(this.figmaName(token.token));
            if (existing && existing.resolvedType !== "COLOR") {
                throw new Error(`Existing variable is not a color: ${token.token}`);
            }
        }
        if (themes.length > 1) this.ensureModes(collection);
        const variables = [];
        for (const token of tokens) {
            const name = this.figmaName(token.token);
            const variable = existingVariables.get(name)
                ?? figma.variables.createVariable(name, collection, "COLOR");
            for (const theme of themes) variable.setValueForMode(this.getModeId(collection, theme), this.hexToFigmaColor(token.hex));
            variables.push(variable);
        }
        return { collection, count: tokens.length, variables };
    }

    static async createAliasVariable(collection, name, target) {
        const variable = await this.createColorVariable(collection, name);
        variable.setValueForMode(this.getModeId(collection, "Light"), figma.variables.createVariableAlias(target));
        return variable;
    }

    static async validateSemanticVariables(collectionName, semantics) {
        const collection = await this.findCollection(collectionName);
        if (!collection) return;
        const variables = new Map((await figma.variables.getLocalVariablesAsync())
            .filter(variable => variable.variableCollectionId === collection.id)
            .map(variable => [variable.name, variable]));
        for (const role of semantics) {
            const existing = variables.get(this.figmaName(role.token));
            if (existing && existing.resolvedType !== "COLOR") {
                throw new Error(`Existing variable is not a color: ${role.token}`);
            }
        }
    }

    static async createSemanticVariables(collection, semantics, sources, themes = ["Light", "Dark"]) {
        const existing = new Map((await figma.variables.getLocalVariablesAsync())
            .filter(variable => variable.variableCollectionId === collection.id)
            .map(variable => [variable.name, variable]));
        for (const role of semantics) {
            const name = this.figmaName(role.token);
            const variable = existing.get(name) ?? figma.variables.createVariable(name, collection, "COLOR");
            for (const theme of themes) {
                const source = role[`source${theme}`] ?? role.source;
                variable.setValueForMode(this.getModeId(collection, theme), figma.variables.createVariableAlias(sources.get(source)));
            }
            sources.set(role.token, variable);
        }
    }

    static async createPaletteVariables(palette) {
        const base = await this.createCollection(palette.name);
        let split = false;
        try {
            this.ensureModes(base);
        } catch (error) {
            // Fall back only for Figma's explicit mode-capacity error.
            if (!/limited to\s+\d+\s+modes?\s+only|mode limit|maximum.*modes/i.test(error.message)) throw error;
            split = true;
        }
        const darkName = `${palette.name} / Dark`;
        await this.validateSemanticVariables(palette.name, palette.semantics);
        if (split) await this.validateSemanticVariables(darkName, palette.semantics);
        const build = async (name, themes) => {
            const result = await this.createRampVariables(name, palette.tokens, themes);
            const variables = new Map(result.variables.map(variable => [variable.name.replaceAll("/", "."), variable]));
            await this.createSemanticVariables(result.collection, palette.semantics, variables, themes);
            return { variables, collection: result.collection };
        };
        const Light = await build(palette.name, split ? ["Light"] : ["Light", "Dark"]);
        const Dark = split ? await build(darkName, ["Dark"]) : Light;
        return { Light, Dark, split };
    }
}
