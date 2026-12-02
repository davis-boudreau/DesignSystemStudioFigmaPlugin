import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { buildPalette, buildGenerationPalette } from '../js/palette-model.js';
import { RampGenerator } from '../js/ramp-generator.js';
import { ColorEngine } from '../js/color-engine.js';
import { SEMANTIC_ROLES, MAX_SEMANTIC_ROLES, orderSemanticRoles, isAdvancedRole } from '../js/semantic-roles.js';
import { SITE_DEFAULTS, SITE_BRANDS, SITE_BRAND_REFERENCES, SITE_SOURCES, defaultColor } from '../js/theme-defaults.js';

const bundle = await readFile(new URL('../dist/code.js', import.meta.url), 'utf8');
const config = () => ({
    name: 'Acme', brands: [{ name: 'Primary', hex: '#3B82F6' }, { name: 'Accent', hex: '#FF00AA' }],
    anchors: [{ name: 'Primary action', hex: '#234567' }, { name: 'Surface', hex: '#FFFFFF' }, { name: 'Error', hex: '#B42318' }]
});

test('default palette uses Neutrals and two brands from the supplied theme', async () => {
    const css = await readFile('samples/tokens.css', 'utf8');
    const references = [...css.matchAll(/--(brand-[a-z-]+):\s*(#[0-9A-Fa-f]{6});/g)];
    assert.equal(SITE_BRAND_REFERENCES.length, references.length);
    for (const [index, match] of references.entries()) {
        assert.equal(SITE_BRAND_REFERENCES[index].cssName, `--${match[1]}`);
        assert.equal(SITE_BRAND_REFERENCES[index].hex, match[2].toUpperCase());
    }
    assert.deepEqual(SITE_BRANDS, [['Neutrals', '#7A8188'], ['Brand 1', '#004780'], ['Brand 2', '#495965']]);
    assert.equal(new Set(SITE_BRANDS.map(([name]) => name)).size, 3);
    assert.ok(!SITE_BRANDS.some(([name]) => ['Primary', 'Secondary', 'Accent'].includes(name)));
});

function launch({ fontError = false, textError = false, reactionError = false, modeLimit = Infinity, modeError = null } = {}) {
    const collections = [], variables = [], messages = [], loadedFonts = [];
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
            setPluginData(key, value) { this.pluginData = { [key]: value }; },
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
        async loadFontAsync(font) {
            if (fontError) throw new Error('Font unavailable');
            loadedFonts.push(font);
        },
        createFrame() { const value = node('FRAME'); this.currentPage.appendChild(value); return value; },
        createComponent() { const value = node('COMPONENT'); this.currentPage.appendChild(value); return value; },
        combineAsVariants(components, parent) {
            const set = node('COMPONENT_SET'); parent.appendChild(set);
            for (const component of components) set.appendChild(component);
            return set;
        },
        createRectangle() { const value = node('RECTANGLE'); this.currentPage.appendChild(value); return value; },
        createText() {
            assert.ok(loadedFonts.some(font => font.family === 'Inter' && font.style === 'Regular'), 'font must load before text creation');
            if (textError) throw new Error('Text creation failed');
            const value = node('TEXT'); this.currentPage.appendChild(value); return value;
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
    return { figma, page, document, collections, variables, messages, send };
}

function descendants(node) { return node.children.flatMap(child => [child, ...descendants(child)]); }

test('creates native frames, editable text, and swatches bound to brand and UI-role variables', async () => {
    const app = launch();
    await app.send();
    assert.equal(app.messages.at(-1).type, 'success');
    assert.equal(app.collections.length, 1);
    assert.equal(app.collections[0].modes.length, 2);
    assert.equal(app.collections[0].modes[0].name, 'Light');
    assert.equal(app.variables.length, 25);
    assert.equal(app.page.children.length, 1);
    const board = app.page.children[0];
    assert.equal(board.name, 'Acme / Color tokens');
    assert.equal(board.width, 1280);
    assert.equal(board.layoutMode, 'VERTICAL');
    assert.equal(board.explicitMode[1], 'light');
    assert.equal(app.page.selection[0], board);
    assert.equal(app.figma.viewport.focus[0], board);
    const nodes = descendants(board);
    const swatches = nodes.filter(node => node.type === 'RECTANGLE');
    assert.equal(swatches.length, 27); // 2 brand cards + 3 anchors + 22 ramp shades
    for (const swatch of swatches) {
        assert.ok(app.variables.some(variable => variable.id === swatch.fills[0].boundVariables.color.id));
    }
    const labels = nodes.filter(node => node.type === 'TEXT').map(node => node.characters);
    for (const label of ['Brand palette', 'UI anchors', 'Color ramps', 'color.ui.primary-action', 'color.accent.950', '#234567']) {
        assert.ok(labels.includes(label), label);
    }
});

test('semantic groups put core pairs and essential roles before states and supporting roles', () => {
    for (const action of ['Primary', 'Secondary', 'Accent', 'Destructive', 'Success', 'Warning', 'Outline', 'Text']) {
        const group = SEMANTIC_ROLES.filter(role => role.group === `${action} action`);
        assert.deepEqual(group.slice(0, 3).map(role => role.name), [`${action} action`, `On ${action.toLowerCase()}`, `${action} action border`]);
        assert.ok(group.at(-1).name.includes('disabled'));
    }
    const names = group => SEMANTIC_ROLES.filter(role => role.group === group).map(role => role.name);
    assert.deepEqual(names('Text').slice(0, 3), ['Text', 'Heading', 'Text muted']);
    assert.deepEqual(names('Form controls').slice(0, 4), ['Control label', 'Control background', 'Control text', 'Control border']);
    assert.equal(names('Feedback')[0], 'Danger background');
    assert.equal(names('Borders and focus')[1], 'Focus');
    const reordered = orderSemanticRoles([
        { name: 'Primary disabled', group: 'Primary action' },
        { name: 'My special action', group: 'Primary action' },
        { name: 'Primary action', group: 'Primary action' }
    ]);
    assert.deepEqual(reordered.map(role => role.name), ['Primary action', 'Primary disabled', 'My special action']);
});

test('can create visual objects without creating any variables', async () => {
    const app = launch();
    await app.send(config(), false);
    assert.equal(app.messages.at(-1).type, 'success');
    assert.equal(app.collections.length, 0);
    assert.equal(app.variables.length, 0);
    for (const swatch of descendants(app.page.children[0]).filter(node => node.type === 'RECTANGLE')) {
        assert.equal(swatch.fills[0].boundVariables, undefined);
    }
});

test('repeated generation updates existing variables and places the new board beside the previous one', async () => {
    const app = launch();
    await app.send();
    const variable = app.variables.find(variable => variable.name === 'color/primary/500');
    const before = variable.valuesByMode.light;
    const next = config();
    next.brands[0].hex = '#EF4444';
    await app.send(next);
    assert.equal(app.messages.at(-1).type, 'success');
    assert.equal(app.collections.length, 1);
    assert.equal(app.variables.length, 25);
    assert.notDeepEqual(variable.valuesByMode.light, before);
    assert.equal(app.page.children.length, 2);
    assert.ok(app.page.children[1].x > app.page.children[0].x + app.page.children[0].width);
});

test('a split collection type collision is detected before either theme is updated', async () => {
    const app = launch({ modeLimit: 1 });
    await app.send();
    assert.equal(app.messages.at(-1).type, 'success');
    const [light, dark] = app.collections;
    const brand = app.variables.find(variable => variable.variableCollectionId === light.id && variable.name === 'color/primary/500');
    const previous = brand.valuesByMode[light.defaultModeId];
    app.variables.find(variable => variable.variableCollectionId === dark.id && variable.name === brand.name).resolvedType = 'FLOAT';

    const api = app.figma.variables;
    const reads = [];
    api.getLocalVariableCollectionsAsync = async () => { reads.push('collections'); return app.collections; };
    api.getLocalVariablesAsync = async () => { reads.push('variables'); return app.variables; };
    const updated = config();
    updated.brands[0].hex = '#EF4444';
    await app.send(updated);

    assert.equal(app.messages.at(-1).type, 'error');
    assert.match(app.messages.at(-1).details, /Existing variable is not a color: color.primary.500/);
    assert.equal(brand.valuesByMode[light.defaultModeId], previous);
    assert.equal(app.page.children.length, 1);
    assert.deepEqual(reads.sort(), ['collections', 'variables']);
});

test('invalid input and font failures do not create document objects or variables', async () => {
    for (const fontError of [false, true]) {
        const app = launch({ fontError });
        const input = config();
        if (!fontError) input.brands[1].hex = '#invalid';
        await app.send(input);
        assert.equal(app.messages.at(-1).type, 'error');
        assert.equal(app.page.children.length, 0);
        assert.equal(app.collections.length, 0);
        assert.equal(app.variables.length, 0);
    }
});

test('a canvas creation failure removes the partial board and keeps existing content', async () => {
    const app = launch({ textError: true });
    const existing = app.figma.createFrame();
    existing.name = 'Existing design';
    app.page.selection = [existing];
    await app.send(config(), false);
    assert.equal(app.messages.at(-1).type, 'error');
    assert.equal(app.page.children.length, 1);
    assert.equal(app.page.children[0], existing);
    assert.equal(app.page.selection[0], existing);
});

test('palette names normalize predictably and duplicate token names are rejected', () => {
    const palette = buildPalette(config());
    assert.equal(palette.anchors[0].token, 'color.ui.primary-action');
    const duplicate = config();
    duplicate.brands.push({ name: 'PRIMARY!', hex: '#112233' });
    assert.throws(() => buildPalette(duplicate), /distinct names/);
    const empty = config(); empty.brands = [];
    assert.throws(() => buildPalette(empty), /1 and 12/);
});

test('semantic roles are Figma aliases to selected shades from any brand ramp', async () => {
    const app = launch();
    const input = config();
    input.semantics = [
        { name: 'Primary action', source: 'color.primary.600' },
        { name: 'Focus', source: 'color.accent.400' }
    ];
    await app.send(input);
    assert.equal(app.messages.at(-1).type, 'success');
    const alias = app.variables.find(variable => variable.name === 'color/semantic/focus');
    const target = app.variables.find(variable => variable.name === 'color/accent/400');
    assert.equal(alias.valuesByMode.light.type, 'VARIABLE_ALIAS');
    assert.equal(alias.valuesByMode.light.id, target.id);
    assert.ok(app.variables.every(variable => !variable.name.includes('.')));
    const board = app.page.children[0];
    const category = app.document.children.find(node => node.name === 'Acme / Custom');
    const sample = descendants(category).find(node => node.type === 'INSTANCE' && node.name === 'Sample / Focus');
    assert.ok(sample);
    assert.ok([sample, ...descendants(sample)].some(node => node.fills?.some(fill => fill.boundVariables?.color.id === alias.id) || node.strokes?.some(fill => fill.boundVariables?.color.id === alias.id)));
    const brands = board.children.find(node => node.name === 'Brand palette');
    const ramps = brands.children.find(node => node.name === 'Color ramps');
    assert.equal(ramps.children.filter(node => node.type === 'FRAME').length, 2);

    input.semantics[1].source = 'color.primary.700';
    await app.send(input);
    assert.equal(app.variables.length, 27);
    assert.equal(alias.valuesByMode.light.id, app.variables.find(variable => variable.name === 'color/primary/700').id);
});

test('semantic selection is validated before creating any variables or canvas nodes', async () => {
    const app = launch();
    const input = config();
    input.semantics = [{ name: 'Text', source: 'color.deleted.900' }];
    await app.send(input);
    assert.equal(app.messages.at(-1).type, 'error');
    assert.equal(app.collections.length, 0);
    assert.equal(app.page.children.length, 0);
    input.semantics = [{ name: 'Text', source: 'color.primary.900' }, { name: 'TEXT!', source: 'color.accent.900' }];
    assert.throws(() => buildPalette(input), /distinct semantic/);
});

test('semantic cards render resolved colors when variable creation is disabled', async () => {
    const app = launch();
    const input = config();
    input.semantics = [{ name: 'Focus', source: 'color.accent.400' }];
    await app.send(input, false);
    assert.equal(app.messages.at(-1).type, 'success');
    assert.equal(app.variables.length, 0);
    const category = app.document.children.find(node => node.name === 'Acme / Custom');
    const swatch = descendants(category).find(node => node.type === 'INSTANCE' && node.name === 'Sample / Focus');
    const expected = ColorEngine.hexToRgb(buildPalette(input).semantics[0].hex);
    assert.equal(swatch.fills[0].color.r, expected.r / 255);
    assert.equal(swatch.fills[0].boundVariables, undefined);
});

test('the complete semantic catalog creates grouped aliases for every role and state', async () => {
    assert.equal(SEMANTIC_ROLES.length, 254);
    assert.ok(SEMANTIC_ROLES.length < MAX_SEMANTIC_ROLES);
    const names = new Set(SEMANTIC_ROLES.map(role => role.name));
    assert.equal(names.size, SEMANTIC_ROLES.length);
    for (const action of ['Primary', 'Secondary', 'Accent', 'Destructive', 'Success', 'Warning', 'Outline', 'Text action']) {
        for (const state of ['hover', 'active', 'focus', 'selected', 'disabled']) {
            assert.ok(names.has(`${action} ${state}`), `${action} ${state}`);
        }
    }
    for (const name of ['Control invalid border', 'Control valid text', 'Link visited', 'Checked disabled mark', 'Indeterminate mark', 'Focus ring outer', 'Danger icon']) {
        assert.ok(names.has(name), name);
    }
    const input = config();
    input.semantics = SEMANTIC_ROLES.map(role => ({ ...role, source: `color.primary.${role.step}` }));
    input.includeAdvancedGroups = [...new Set(SEMANTIC_ROLES.map(role => role.group))];
    const app = launch();
    await app.send(input);
    assert.equal(app.messages.at(-1).type, 'success');
    assert.equal(app.variables.length, 25 + SEMANTIC_ROLES.length);
    const aliases = app.variables.filter(variable => variable.name.startsWith('color/semantic/'));
    for (const alias of aliases) {
        assert.equal(alias.valuesByMode.light.type, 'VARIABLE_ALIAS');
        const source = app.variables.find(variable => variable.id === alias.valuesByMode.light.id);
        assert.ok(source.name.startsWith('color/primary/'));
    }
    assert.equal(app.document.children.length, 16);
    await app.send(input);
    assert.equal(app.messages.at(-1).type, 'success');
    assert.equal(app.variables.length, 25 + SEMANTIC_ROLES.length);
});

test('canvas rows grow around long labels and every child fits within its parent', async () => {
    const input = config();
    input.brands[0].name = 'A deliberately long brand colour name';
    const primary = 'a-deliberately-long-brand-colour-name';
    input.semantics = SEMANTIC_ROLES.map(role => ({ ...role, source: `color.${primary}.${role.step}` }));
    input.includeAdvancedGroups = [...new Set(SEMANTIC_ROLES.map(role => role.group))];
    const app = launch();
    await app.send(input, false);
    assert.equal(app.messages.at(-1).type, 'success');
    const board = app.page.children[0];
    let rows = 0;
    // Approximate text wrapping and Figma's auto-layout sizing. This catches a
    // fixed-height horizontal row even when its child cards hug their content.
    function measure(node) {
        if (node.type === 'TEXT') {
            assert.equal(node.textAutoResize, 'HEIGHT');
            const lines = Math.max(1, Math.ceil(node.characters.length * node.fontSize * .65 / node.width));
            return { width: node.width, height: lines * node.fontSize * 1.5 };
        }
        if (!['FRAME', 'COMPONENT', 'INSTANCE', 'COMPONENT_SET'].includes(node.type)) return { width: node.width, height: node.height };
        const children = node.children.map(measure);
        const horizontal = node.layoutMode === 'HORIZONTAL';
        const gaps = Math.max(0, children.length - 1) * node.itemSpacing;
        const contentWidth = horizontal ? children.reduce((sum, child) => sum + child.width, 0) + gaps : Math.max(0, ...children.map(child => child.width));
        const contentHeight = horizontal ? Math.max(0, ...children.map(child => child.height)) : children.reduce((sum, child) => sum + child.height, 0) + gaps;
        const requiredWidth = contentWidth + (node.paddingLeft ?? 0) + (node.paddingRight ?? 0);
        const requiredHeight = contentHeight + (node.paddingTop ?? 0) + (node.paddingBottom ?? 0);
        const widthAuto = horizontal ? node.primaryAxisSizingMode === 'AUTO' : node.counterAxisSizingMode === 'AUTO';
        const heightAuto = horizontal ? node.counterAxisSizingMode === 'AUTO' : node.primaryAxisSizingMode === 'AUTO';
        const width = widthAuto ? requiredWidth : node.width;
        const height = heightAuto ? requiredHeight : node.height;
        assert.ok(requiredWidth <= width + .01, `horizontal overflow in ${node.name}`);
        assert.ok(requiredHeight <= height + .01, `vertical overflow in ${node.name}: ${requiredHeight} > ${height}`);
        if (horizontal) {
            rows++;
            assert.equal(node.counterAxisSizingMode, 'AUTO', `${node.name} must hug its tallest card`);
        }
        return { width, height };
    }
    measure(board);
    for (const page of app.document.children.slice(1)) {
        for (const sheet of page.children.filter(node => node.type === 'FRAME')) measure(sheet);
    }
    assert.ok(rows > 160, 'checks both themes of the full semantic catalog');
    assert.ok(board.itemSpacing >= 48);
});

test('site defaults generate fifteen category pages, paired themes, and valid interactive variants', async () => {
    const input = { name: 'My Project', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS,
        includeAdvancedGroups: [...new Set(SEMANTIC_ROLES.map(role => role.group))] };
    const palette = buildPalette(input);
    const surface = palette.semantics.find(role => role.name === 'Surface');
    const background = palette.semantics.find(role => role.name === 'Background');
    assert.equal(surface.hex, '#FFFFFF');
    assert.equal(surface.hexDark, '#152236');
    assert.equal(background.hex, '#F3F6FA');
    assert.equal(background.hexDark, '#0B1422');
    assert.equal(defaultColor({ name: 'Primary action', group: 'Primary action' }, 'Light'), '#004780');
    const app = launch();
    await app.send(input);
    assert.equal(app.messages.at(-1).type, 'success');
    assert.equal(app.document.children.length, 16);
    assert.equal(app.figma.currentPage, app.page);
    const variable = app.variables.find(variable => variable.name === 'color/semantic/surface');
    const light = app.variables.find(source => source.id === variable.valuesByMode.light.id);
    const dark = app.variables.find(source => source.id === variable.valuesByMode.dark.id);
    assert.equal(light.name, 'color/site/ffffff');
    assert.equal(dark.name, 'color/site/152236');
    let instances = 0, componentsWithReactions = 0;
    const contexts = new Set();
    for (const page of app.document.children.slice(1)) {
        const boards = page.children.filter(node => node.type === 'FRAME');
        assert.equal(boards.length, 2);
        assert.ok(boards.every(board => board.width === 1280));
        assert.equal(boards[0].explicitMode[1], 'light');
        assert.equal(boards[1].explicitMode[1], 'dark');
        for (const board of boards) {
            const layers = descendants(board);
            instances += layers.filter(node => node.type === 'INSTANCE').length;
            contexts.add(layers.find(node => node.name === 'Example context').characters);
            assert.ok(layers.some(node => node.name === 'CSS property' && node.characters.startsWith('CSS · ')));
            const toggle = layers.find(node => node.name === 'Navigation / Theme switch');
            assert.ok(boards.some(destination => destination.id === toggle.reactions[0].actions[0].destinationId));
        }
        const nodes = descendants(page);
        for (const component of nodes.filter(node => node.type === 'COMPONENT' && node.reactions?.length)) {
            componentsWithReactions++;
            for (const reaction of component.reactions) {
                const destination = nodes.find(node => node.id === reaction.actions[0].destinationId);
                assert.equal(destination.parent, component.parent, 'CHANGE_TO must target the same component set');
            }
        }
    }
    assert.equal(instances, SEMANTIC_ROLES.length * 2);
    assert.equal(contexts.size, 15);
    assert.ok(componentsWithReactions > 800);
});

test('a prototype failure removes generated category pages and restores the original page', async () => {
    const app = launch({ reactionError: true });
    const input = config();
    input.semantics = [{ name: 'Surface', group: 'Surfaces', sourceLight: SITE_DEFAULTS.find(role => role.name === 'Surface').sourceLight, sourceDark: SITE_DEFAULTS.find(role => role.name === 'Surface').sourceDark }];
    await app.send(input, false);
    assert.equal(app.messages.at(-1).type, 'error');
    assert.equal(app.document.children.length, 1);
    assert.equal(app.page.children.length, 0);
    assert.equal(app.figma.currentPage, app.page);
});

test('one-mode files generate separate theme collections with correct aliases and sample bindings', async () => {
    const app = launch({ modeLimit: 1 });
    const input = config();
    input.semantics = [
        { ...SITE_DEFAULTS.find(role => role.name === 'Surface') },
        { name: 'Focus', group: 'Borders and focus', sourceLight: 'color.primary.400', sourceDark: 'color.accent.600' }
    ];
    // Simulate a collection left behind by the earlier failed addMode call.
    const previous = app.figma.variables.createVariableCollection('Acme');
    previous.renameMode(previous.defaultModeId, 'Light');
    await app.send(input);
    assert.equal(app.messages.at(-1).type, 'success');
    assert.match(app.messages.at(-1).message, /separate variable collections/);
    assert.equal(app.collections.length, 2);
    const [light, dark] = app.collections;
    assert.equal(light.name, 'Acme');
    assert.equal(dark.name, 'Acme / Dark');
    for (const collection of app.collections) assert.equal(collection.modes.length, 1);
    for (const [collection, sourceName] of [[light, 'color/site/ffffff'], [dark, 'color/site/152236']]) {
        const alias = app.variables.find(variable => variable.variableCollectionId === collection.id && variable.name === 'color/semantic/surface');
        assert.equal(Object.keys(alias.valuesByMode).length, 1);
        const targetId = alias.valuesByMode[collection.defaultModeId].id;
        const target = app.variables.find(variable => variable.id === targetId);
        assert.equal(target.name, sourceName);
        assert.equal(target.variableCollectionId, collection.id);
    }
    for (const page of app.document.children.slice(1)) {
        for (const board of page.children.filter(node => node.type === 'FRAME')) {
            const expected = board.name.endsWith('Dark') ? dark : light;
            assert.equal(board.explicitMode[0], expected.id);
            for (const node of descendants(board)) {
                for (const fill of [...(node.fills ?? []), ...(node.strokes ?? [])]) {
                    const id = fill.boundVariables?.color.id;
                    if (id) assert.equal(app.variables.find(variable => variable.id === id).variableCollectionId, expected.id);
                }
            }
        }
    }
    const count = app.variables.length;
    await app.send(input);
    assert.equal(app.messages.at(-1).type, 'success');
    assert.equal(app.collections.length, 2);
    assert.equal(app.variables.length, count);
});

test('unrelated addMode failures remain errors and do not silently switch storage', async () => {
    const app = launch({ modeError: 'Document access denied' });
    await app.send();
    assert.equal(app.messages.at(-1).type, 'error');
    assert.equal(app.messages.at(-1).details, 'Document access denied');
    assert.equal(app.collections.length, 1);
    assert.equal(app.variables.length, 0);
    assert.equal(app.document.children.length, 1);
});

test('generation defaults to typical roles and opts into advanced roles per category', async () => {
    const input = { name: 'Typical palette', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS };
    const defaults = buildGenerationPalette(input);
    assert.equal(defaults.semantics.length, 126);
    assert.ok(defaults.semantics.every(role => !role.advanced));
    const selected = buildGenerationPalette({ ...input, includeAdvancedGroups: ['Surfaces'] });
    assert.ok(selected.semantics.some(role => role.name === 'Surface overlay'));
    assert.ok(!selected.semantics.some(role => role.name === 'Text disabled'));
    const malformed = { ...input, semantics: input.semantics.map(role => role.name === 'Surface overlay' ? { ...role, sourceLight: '' } : role) };
    assert.doesNotThrow(() => buildGenerationPalette(malformed));
    assert.throws(() => buildGenerationPalette({ ...malformed, includeAdvancedGroups: ['Surfaces'] }), /Select a ramp shade/);
    const app = launch({ modeLimit: 1 });
    await app.send({ ...input, includeAdvancedGroups: ['Surfaces'] });
    assert.equal(app.messages.at(-1).type, 'success');
    assert.ok(app.variables.some(variable => variable.name === 'color/semantic/surface-overlay'));
    assert.ok(!app.variables.some(variable => variable.name === 'color/semantic/text-disabled'));
    const surfaces = app.document.children.find(page => page.name === 'Typical palette / Surfaces');
    const textPage = app.document.children.find(page => page.name === 'Typical palette / Text');
    const light = page => page.children.find(node => node.type === 'FRAME' && node.name.endsWith('/ Light'));
    assert.ok(light(surfaces).children.some(node => node.name === 'Roles / Typical'));
    assert.ok(light(surfaces).children.some(node => node.name === 'Roles / Advanced'));
    assert.ok(!light(textPage).children.some(node => node.name === 'Roles / Advanced'));
    const card = descendants(light(surfaces)).find(node => node.name === 'Role / Surface');
    assert.ok(card.children.some(node => node.name === 'Role name'));
    const metadata = card.children.find(node => node.name === 'Token details');
    assert.deepEqual(Array.from(metadata.children, node => node.name), ['HEX value', 'Token name', 'Source reference', 'CSS property']);
    const sample = card.children.find(node => node.type === 'INSTANCE');
    assert.equal(sample.name, 'Sample / Surface');
    const set = surfaces.children.find(node => node.type === 'COMPONENT_SET' && node.name === 'Samples / Surfaces / Surface / Light');
    for (const variant of set.children) {
        assert.ok(variant.children.some(node => node.name === 'Title'));
        assert.ok(variant.children.some(node => node.name === 'Body'));
        assert.ok(variant.children.some(node => node.name === 'Interaction hint'));
    }
});

test('ramps preserve exact brand colors, remain ordered, and fit the sRGB gamut', () => {
    for (const hex of ['#3B82F6', '#FF00AA', '#00FF00', '#FFFF00', '#7700FF', '#101010', '#FFFFFF', '#000000']) {
        const ramp = RampGenerator.generate(hex);
        assert.equal(ramp.length, 11);
        assert.equal(ramp[5].hex, hex);
        for (let index = 0; index < ramp.length; index++) {
            assert.ok(ColorEngine.isWithinSRGB(ramp[index].oklch), `${hex} ${ramp[index].step}`);
            assert.match(ramp[index].hex, /^#[0-9A-F]{6}$/);
            if (index) {
                assert.ok(ramp[index - 1].oklch.L >= ramp[index].oklch.L - 1e-7);
                const previous = ColorEngine.hexToOklch(ramp[index - 1].hex).L;
                const current = ColorEngine.hexToOklch(ramp[index].hex).L;
                assert.ok(previous >= current - 0.003, `rendered ramp order for ${hex}`);
            }
        }
    }
});

test('brand ramps render as continuous strips with aligned shade properties', async () => {
    const input = config();
    const { brands } = buildPalette(input);
    const app = launch();
    await app.send(input);
    assert.equal(app.messages.at(-1).type, 'success');
    const layers = descendants(app.page.children[0]);
    for (const brand of brands) {
        const family = layers.find(node => node.name === `${brand.name} / Ramp`);
        const strip = family.children.find(node => node.name === 'Shades 50–950');
        const details = family.children.find(node => node.name === 'Shade details');
        for (const row of [strip, details]) {
            assert.equal(row.layoutMode, 'HORIZONTAL');
            assert.equal(row.itemSpacing, 0);
            assert.equal(row.children.length, 11);
            assert.ok(Math.abs(row.children.reduce((sum, node) => sum + node.width, 0) - row.width) < .01);
        }
        for (const [index, { step, hex, rgb, token }] of brand.ramp.entries()) {
            const tile = strip.children[index];
            const column = details.children[index];
            assert.equal(tile.width, column.width);
            assert.equal(tile.type, 'RECTANGLE');
            assert.equal(tile.name, `Shade ${step}`);
            assert.equal(tile.strokes, undefined);
            assert.deepEqual(Array.from(column.children, node => node.name), [
                'Shade step', 'HEX value', 'RGB value', 'OKLCH value', 'Token name'
            ]);
            assert.equal(column.children[1].characters, hex);
            assert.equal(column.children[2].characters, `RGB ${rgb.r}, ${rgb.g}, ${rgb.b}`);
            assert.match(column.children[3].characters, /^OKLCH\n/);
            assert.equal(column.children[4].characters, token);
            for (const label of column.children) {
                assert.equal(label.textAlignHorizontal, 'CENTER');
                assert.equal(label.width + column.paddingLeft + column.paddingRight, column.width);
            }
        }
    }
});

test('manifest references built artifacts and UI embeds all local assets', async () => {
    const manifest = JSON.parse(await readFile('manifest.json', 'utf8'));
    for (const path of [manifest.main, manifest.ui]) assert.ok((await readFile(path)).length);
    const html = await readFile(manifest.ui, 'utf8');
    assert.doesNotMatch(html, /(?:src|href)="\.\//);
    assert.match(html, /id="create-palette"/);
    assert.doesNotMatch(html.split('<script>')[0], /Copy CSS|Export JSON|Create Semantic/);
    assert.match(html, /<style>/);
    assert.match(html, /<script>/);
});

test('bundled UI previews ramps, sends current colors, and prevents duplicate submissions', async () => {
    const html = await readFile('dist/ui.html', 'utf8');
    const elements = new Map();
    function element() {
        return { value: '', textContent: '', children: [], listeners: {}, dataset: {}, style: {},
            setAttribute(name, value) { this[name] = value; },
            addEventListener(type, listener) { this.listeners[type] = listener; },
            appendChild(child) { child.parent = this; this.children.push(child); },
            append(...children) { for (const child of children) this.appendChild(child); },
            replaceChildren() { this.children = []; },
            remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); }
        };
    }
    for (const match of html.matchAll(/id="([^"]+)"/g)) elements.set(match[1], element());
    elements.get('palette-name').value = 'Acme';
    elements.get('create-variables').checked = true;
    let initialize;
    const messages = [], window = {};
    vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], {
        document: {
            addEventListener(type, listener) { if (type === 'DOMContentLoaded') initialize = listener; },
            getElementById(id) { return elements.get(id); }, createElement: element
        },
        parent: { postMessage(message) { messages.push(message.pluginMessage); } }, window, console
    });
    initialize();
    const groups = elements.get('semantic-list').children;
    assert.equal(groups.length, 15);
    for (const group of groups) {
        const core = group.children[1];
        const advanced = group.children[2];
        assert.ok(core.children.length > 0);
        assert.equal(advanced.className, 'advanced-roles');
        assert.equal(advanced.open, false);
        const advancedList = advanced.children.find(node => node.className === 'color-list');
        assert.ok(advancedList.children.length > 0);
        assert.equal(advanced.children[1].children[0].checked, false);
        for (const card of core.children) {
            const name = card.children[0].children[1].value;
            assert.equal(isAdvancedRole(SITE_DEFAULTS.find(role => role.name === name)), false);
        }
        for (const card of advancedList.children) {
            const name = card.children[0].children[1].value;
            assert.equal(isAdvancedRole(SITE_DEFAULTS.find(role => role.name === name)), true);
        }
    }
    assert.match(elements.get('site-preview').srcdoc, /<script>[\s\S]*<\/script>/);
    assert.doesNotMatch(elements.get('site-preview').srcdoc, /href="tokens.css"/);
    elements.get('preview-page').value = 'advanced';
    elements.get('preview-page').listeners.change();
    assert.match(elements.get('site-preview').srcdoc, /Web Design Field Guide/);
    assert.doesNotMatch(elements.get('site-preview').srcdoc, /href="tokens.css"/);
    elements.get('preview-page').value = 'basic';
    elements.get('preview-page').listeners.change();
    assert.equal(elements.get('brand-list').children.length, SITE_BRANDS.length);
    assert.equal(elements.get('brand-list').children[0].children[1].children[0].children.length, 11);
    const firstShade = elements.get('brand-list').children[0].children[1].children[0].children[0];
    assert.equal(firstShade.children[1].textContent, '50');
    assert.equal(firstShade.children[2].textContent, RampGenerator.generate('#7A8188')[0].hex);
    assert.match(firstShade.children[3].textContent, /^RGB /);
    assert.match(firstShade.children[4].textContent, /^oklch\(/);
    assert.equal(firstShade.children[5].textContent, 'color.neutrals.50');
    elements.get('add-brand').listeners.click();
    assert.equal(elements.get('brand-list').children.length, SITE_BRANDS.length + 1);
    const submit = () => elements.get('palette-form').listeners.submit({ preventDefault() {} });
    submit(); submit();
    assert.equal(messages.length, 1);
    assert.equal(messages[0].type, 'create-palette');
    assert.equal(messages[0].palette.brands.length, SITE_BRANDS.length + 1);
    assert.equal(messages[0].palette.semantics.length, SEMANTIC_ROLES.filter(role => !isAdvancedRole(role)).length);
    assert.ok(messages[0].palette.semantics.every(role => !role.advanced));
    assert.equal(messages[0].createVariables, true);
    assert.equal(elements.get('create-palette').disabled, true);
    window.onmessage({ data: { pluginMessage: { type: 'success', message: 'Created on canvas' } } });
    assert.equal(elements.get('status').textContent, 'Created on canvas');
    assert.equal(elements.get('create-palette').disabled, false);
    const surfaces = groups.find(group => group.children[0].textContent.startsWith('Surfaces'));
    const includeSurfaces = surfaces.children[2].children[1].children[0];
    includeSurfaces.checked = true;
    includeSurfaces.listeners.change();
    const themeSelect = elements.get('edit-theme');
    themeSelect.value = 'Dark'; themeSelect.listeners.change();
    submit();
    assert.equal(messages[1].palette.semantics.find(role => role.name === 'Surface').hexDark, '#152236');
    assert.ok(messages[1].palette.semantics.some(role => role.name === 'Surface overlay'));
    assert.ok(!messages[1].palette.semantics.some(role => role.name === 'Text disabled'));
    window.onmessage({ data: { pluginMessage: { type: 'success', message: 'Created dark' } } });
    themeSelect.value = 'Light'; themeSelect.listeners.change();
    const primaryName = elements.get('brand-list').children[1].children[0].children[1];
    primaryName.value = 'Deep Blue';
    primaryName.listeners.input();
    const semanticCards = descendants(elements.get('semantic-list')).filter(node => node.className === 'semantic-card');
    const focusCard = semanticCards.find(node => node.children[0].children[1].value === 'Focus');
    const focusSelect = focusCard.children[1];
    const firstOption = focusSelect.children[0];
    focusSelect.value = 'color.brand-3.700';
    focusSelect.listeners.change();
    assert.equal(focusSelect.children[0], firstOption, 'assignment changes reuse the shade options');
    submit();
    assert.equal(messages.length, 3);
    assert.equal(messages[2].palette.semantics.find(role => role.name === 'Primary action').hex, '#004780');
    assert.equal(messages[2].palette.semantics.find(role => role.name === 'Focus').source, 'color.brand-3.700');
    assert.equal(messages[2].palette.semantics.find(role => role.name === 'Focus').sourceDark, SITE_DEFAULTS.find(role => role.name === 'Focus').sourceDark);
    window.onmessage({ data: { pluginMessage: { type: 'success', message: 'Created' } } });
    const removeBrand = elements.get('brand-list').children.at(-1).children[0].children[3];
    removeBrand.listeners.click();
    submit();
    assert.equal(messages.length, 3, 'a removed source must be reassigned before submission');
    assert.match(elements.get('status').textContent, /Select a ramp shade/);
});
