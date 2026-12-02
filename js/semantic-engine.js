import { VariableEngine } from "./variable-engine.js";

export class SemanticEngine {
    static SEMANTIC_MAP = {
        "color.action.primary": "color.primary.500",
        "color.action.primary-hover": "color.primary.600",
        "color.action.primary-active": "color.primary.700",
        "color.focus.ring": "color.primary.400",
        "color.text.primary": "color.primary.900",
        "color.text.secondary": "color.primary.700",
        "color.surface.default": "color.primary.50",
        "color.surface.subtle": "color.primary.100",
        "color.surface.raised": "color.primary.200",
        "color.border.default": "color.primary.300",
        "color.border.strong": "color.primary.500"
    };

    static async generateAliases(collectionName, mapping) {
        const collection = await VariableEngine.findCollection(collectionName.trim());
        if (!collection) throw new Error("Create ramp variables in this collection first.");
        if (!VariableEngine.getModeId(collection, "Light")) {
            throw new Error("Create Light-mode ramp variables first.");
        }
        const sources = [];
        for (const [alias, name] of Object.entries(mapping)) {
            const source = await VariableEngine.findVariable(collection, name);
            if (!source || source.resolvedType !== "COLOR") throw new Error(`Source color variable missing: ${name}`);
            const existing = await VariableEngine.findVariable(collection, alias);
            if (existing && existing.resolvedType !== "COLOR") throw new Error(`Existing variable is not a color: ${alias}`);
            sources.push([alias, source]);
        }
        const results = [];
        for (const [alias, source] of sources) {
            results.push(await VariableEngine.createAliasVariable(collection, alias, source));
        }
        return results;
    }

    static generateDefaults(collectionName) {
        return this.generateAliases(collectionName, this.SEMANTIC_MAP);
    }

    static generateFromRamp(collectionName, family) {
        return this.generateAliases(collectionName, {
            [`color.${family}.action`]: `color.${family}.500`,
            [`color.${family}.hover`]: `color.${family}.600`,
            [`color.${family}.active`]: `color.${family}.700`,
            [`color.${family}.focus`]: `color.${family}.400`
        });
    }

    static createReport() {
        return { semanticTokens: Object.keys(this.SEMANTIC_MAP).length, semanticNames: Object.keys(this.SEMANTIC_MAP) };
    }
}
