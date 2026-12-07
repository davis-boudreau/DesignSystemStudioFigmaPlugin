import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {FONT_CATALOG,fontEntry} from '../js/font-catalog.js';
const bundle = await readFile(new URL('../dist/code.js', import.meta.url), 'utf8');
export const config = () => ({
    name: 'Acme', brands: [{ name: 'Primary', hex: '#3B82F6' }, { name: 'Accent', hex: '#FF00AA' }],
    anchors: [{ name: 'Primary action', hex: '#234567' }, { name: 'Surface', hex: '#FFFFFF' }, { name: 'Error', hex: '#B42318' }]
});

export function launch({ fontError = false, missingFont = null, textError = false, reactionError = false, modeLimit = Infinity, modeError = null } = {}) {
    const collections = [], variables = [], messages = [], loadedFonts = [], measurements = [];
    let nextId = 0;
    function node(type) {
        const value = {
            id: `node-${nextId++}`, type, children: [], width: 100, height: 100, x: 0, y: 0,
            appendChild(child) {
                if (this.type === 'PAGE') assert.ok(this.loaded, 'destination page must be loaded');
                if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1);
                child.parent = this;
                this.children.push(child);
            },
            resize(width, height) { this.width = width; this.height = height; },
            async setReactionsAsync(reactions) {
                if (reactionError) throw new Error('Prototype creation failed');
                this.reactions = reactions;
            },
            createInstance() {
                function clone(original) {
                    const copy = node(original.type === 'COMPONENT' ? 'INSTANCE' : original.type);
                    for (const [key, value] of Object.entries(original)) {
                        if (!['id', 'type', 'children', 'parent'].includes(key) && typeof value !== 'function') copy[key] = value;
                    }
                    for (const child of original.children) copy.appendChild(clone(child));
                    return copy;
                }
                const instance = clone(this);
                figma.currentPage.appendChild(instance);
                return instance;
            },
            setPluginData(key, value) {
                assert.ok(Buffer.byteLength(key + value, 'utf8') < 99000, 'Figma plugin data entry must stay below 100 kB');
                this.pluginData = { ...this.pluginData, [key]: value };
            },
            setExplicitVariableModeForCollection(collection, id) { this.explicitMode = [collection.id, id]; },
            remove() {
                if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1);
                this.removed = true;
            }
        };
        return value;
    }
    const page = node('PAGE');
    page.loaded = true;
    page.loadAsync = async () => { page.loaded = true; };
    page.selection = [];
    const document = node('DOCUMENT');
    document.appendChild(page);
    const figma = {
        currentPage: page,
        root: document,
        createPage() {
            const value = node('PAGE');
            value.selection = [];
            value.loadAsync = async () => { value.loaded = true; };
            document.appendChild(value);
            return value;
        },
        async setCurrentPageAsync() { assert.fail('generation must not navigate the editor'); },
        showUI(html, options) { assert.equal(html, '<html></html>'); assert.equal(options.themeColors, true); },
        notify() {},
        ui: { postMessage(message) { messages.push(message); } },
        viewport: { center: { x: 0, y: 0 }, scrollAndZoomIntoView(nodes) { this.focus = nodes; } },
        async listAvailableFontsAsync() { return FONT_CATALOG.filter(font=>font.family!==missingFont).flatMap(font=>font.weights.map(weight=>({fontName:{family:font.family,style:weight===700?'Bold':'Regular'}}))); },
        async loadFontAsync(font) {
            if (fontError) throw new Error('Font unavailable');
            loadedFonts.push(font);
        },
        createFrame() { const value = node('FRAME'); this.currentPage.appendChild(value); return value; },
        createNodeFromSvg(svg) {
            assert.match(svg, /^<svg/);
            const value = node('FRAME');
            value.svg = svg;
            value.width = Number(svg.match(/width="(\d+)"/)[1]);
            value.height = Number(svg.match(/height="(\d+)"/)[1]);
            value.rescale = factor => { value.width *= factor; value.height *= factor; };
            this.currentPage.appendChild(value);
            return value;
        },
        createComponent() { const value = node('COMPONENT'); this.currentPage.appendChild(value); return value; },
        combineAsVariants(components, parent) {
            const set = node('COMPONENT_SET'); parent.appendChild(set);
            for (const component of components) set.appendChild(component);
            return set;
        },
        createRectangle() { const value = node('RECTANGLE'); this.currentPage.appendChild(value); return value; },
        createText() {
            assert.ok(loadedFonts.some(font => fontEntry(font.family) && font.style === 'Regular'), 'font must load before text creation');
            if (textError) throw new Error('Text creation failed');
            const value = node('TEXT');
            let characters='';
            Object.defineProperty(value,'characters',{enumerable:true,get(){return characters},set(content){
                characters=content;
                if(value.textAutoResize==='WIDTH_AND_HEIGHT'){
                    value.width=content.length*value.fontSize*.55;value.height=value.fontSize*1.5;
                    measurements.push({font:value.fontName,size:value.fontSize,width:value.width});
                }
            }});
            this.currentPage.appendChild(value); return value;
        },
        variables: {
            async getLocalVariableCollectionsAsync() { return collections; },
            async getLocalVariablesAsync() { return variables; },
            createVariableCollection(name) {
                const collection = {
                    id: `collection-${collections.length}`, name,
                    defaultModeId: 'light', modes: [{ modeId: 'light', name: 'Mode 1' }],
                    renameMode(id, name) { this.modes.find(mode => mode.modeId === id).name = name; },
                    addMode(name) {
                        if (modeError) throw new Error(modeError);
                        if (this.modes.length >= modeLimit) throw new Error(`in addMode: Limited to ${modeLimit} modes only`);
                        const id = name.toLowerCase(); this.modes.push({ modeId: id, name }); return id;
                    }
                };
                collections.push(collection);
                return collection;
            },
            createVariable(name, collection, resolvedType) {
                if (!/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/i.test(name)) throw new Error('in createVariable: invalid variable name');
                const variable = {
                    id: `variable-${variables.length}`, name, resolvedType,
                    variableCollectionId: collection.id, valuesByMode: {},
                    setValueForMode(id, value) {
                        assert.ok(collection.modes.some(mode => mode.modeId === id));
                        this.valuesByMode[id] = value;
                    }
                };
                variables.push(variable);
                return variable;
            },
            createVariableAlias(variable) { return { type: 'VARIABLE_ALIAS', id: variable.id }; },
            setBoundVariableForPaint(paint, field, variable) {
                assert.equal(field, 'color');
                return { ...paint, boundVariables: { color: { type: 'VARIABLE_ALIAS', id: variable.id } } };
            }
        }
    };
    vm.runInNewContext(bundle, { figma, __html__: '<html></html>', console });
    const send = (palette = config(), createVariables = true) => figma.ui.onmessage({ type: 'create-palette', palette, createVariables });
    return { figma, page, document, collections, variables, messages, send, measurements };
}

export function descendants(node) { return node.children.flatMap(child => [child, ...descendants(child)]); }
export function storedSource(node, key) {
    const value = node.pluginData[key];
    if (!value.startsWith('{')) return value;
    const manifest = JSON.parse(value);
    return Array.from({length:manifest.chunks}, (_, index) => node.pluginData[manifest.prefix + index]).join('');
}

