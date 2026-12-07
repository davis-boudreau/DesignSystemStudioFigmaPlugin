import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { buildPalette, buildGenerationPalette } from '../js/palette-model.js';
import { RampGenerator } from '../js/ramp-generator.js';
import { ColorEngine } from '../js/color-engine.js';
import { componentRecipe, CHECKOUT_SURFACES, SHIPPING_TEXT, ADDRESS_BORDERS, ACTIVE_COLOR } from '../js/component-recipes.js';
import { brandRampSnippet } from '../js/ramp-preview.js';
import { buttonStates, stateModifier, stateSelector } from '../js/button-states.js';
import { websitePrimitiveName, websiteRoleName } from '../js/website-token-names.js';
import { STUDIO_ASSETS, ASSET_VARIANTS, assetButtonCSS } from '../js/studio-assets.js';
import { normalizeConfig } from '../js/studio-config.js';
import { FONT_CATALOG, fontEntry, fontStack } from '../js/font-catalog.js';
import { createHash } from 'node:crypto';
import { SEMANTIC_ROLES, MAX_SEMANTIC_ROLES, orderSemanticRoles, isAdvancedRole } from '../js/semantic-roles.js';
import { SITE_DEFAULTS, SITE_BRANDS, SITE_BRAND_REFERENCES, SITE_SOURCES, defaultColor } from '../js/theme-defaults.js';

const bundle = await readFile(new URL('../dist/code.js', import.meta.url), 'utf8');
const config = () => ({
    name: 'Acme', brands: [{ name: 'Primary', hex: '#3B82F6' }, { name: 'Accent', hex: '#FF00AA' }],
    anchors: [{ name: 'Primary action', hex: '#234567' }, { name: 'Surface', hex: '#FFFFFF' }, { name: 'Error', hex: '#B42318' }]
});

test('default palette includes Neutrals and every supplied brand colour', async () => {
    const css = await readFile('samples/tokens.css', 'utf8');
    const references = [...css.matchAll(/--(brand-[a-z-]+):\s*(#[0-9A-Fa-f]{6});/g)];
    assert.equal(SITE_BRAND_REFERENCES.length, references.length);
    for (const [index, match] of references.entries()) {
        assert.equal(SITE_BRAND_REFERENCES[index].cssName, `--${match[1]}`);
        assert.equal(SITE_BRAND_REFERENCES[index].hex, match[2].toUpperCase());
    }
    assert.deepEqual(SITE_BRANDS.slice(0, 3), [['Neutrals', '#7A8188'], ['Brand 1', '#004780'], ['Brand 2', '#495965']]);
    assert.equal(SITE_BRANDS.length, 12);
    assert.equal(new Set(SITE_BRANDS.map(([name]) => name)).size, 12);
    for (const [, , hex] of references) assert.ok(SITE_BRANDS.some(([, value]) => value === hex.toUpperCase()));
    assert.ok(!SITE_BRANDS.some(([name]) => ['Primary', 'Secondary', 'Accent'].includes(name)));
});

test('custom colours can be added alongside the twelve supplied colours, up to 24', () => {
    const brands = SITE_BRANDS.map(([name, hex]) => ({ name, hex }));
    for (let i = 0; i < 12; i++) brands.push({ name: `Custom ${i}`, hex: '#123456' });
    assert.equal(buildPalette({ name: 'Expanded', brands }).brands.length, 24);
    assert.throws(() => buildPalette({ name: 'Too many', brands: [...brands, { name: 'Extra', hex: '#123456' }] }), /1 and 24/);
});

test('inserts only the selected brand or neutral ramp with all eleven shades and bindings', async () => {
    const app = launch();
    for (const [name, hex] of SITE_BRANDS) {
        const palette = { name: 'Ramps', brands: [{ name, hex }] };
        const brand = buildPalette(palette).brands[0];
        await app.figma.ui.onmessage({ type: 'insert-ramp', palette, brandKey: brand.key, theme: 'Dark', createVariables: true });
        assert.equal(app.messages.at(-1).type, 'success', name);
        const root = app.page.children.at(-1);
        assert.equal(root.name, `${name} / Colour ramp`);
        assert.equal(root.width, 390);
        const layers = descendants(root);
        const shades = layers.filter(node => node.type === 'RECTANGLE');
        assert.equal(shades.length, 11);
        for (const [index, token] of brand.ramp.entries()) {
            const variable = app.variables.find(variable => variable.name === token.token.replaceAll('.', '/'));
            assert.equal(shades[index].fills[0].boundVariables.color.id, variable.id);
            assert.ok(layers.some(node => node.type === 'TEXT' && node.characters === token.hex));
        }
        assert.match(root.pluginData['component-html'], /ramp-overview/);
        assert.equal(root.explicitMode[1], 'dark');
    }
    assert.equal(app.page.children.length, SITE_BRANDS.length);
    assert.equal(app.variables.length, SITE_BRANDS.length * 11);
    assert.equal(app.document.children.length, 1, 'ramp insertion creates no category pages');
});

test('ramp insertion validates the target before writes and rolls back a failed canvas render', async () => {
    const palette = { name: 'Ramps', brands: [{ name: 'Stone', hex: '#123456' }] };
    for (const extra of [{ brandKey: 'missing' }, { theme: 'System' }, { palette: { ...palette, brands: [...palette.brands, { name: 'Extra', hex: '#FFFFFF' }] } }]) {
        const app = launch();
        await app.figma.ui.onmessage({ type: 'insert-ramp', palette, brandKey: 'stone', theme: 'Light', createVariables: true, ...extra });
        assert.equal(app.messages.at(-1).type, 'error');
        assert.equal(app.collections.length, 0);
        assert.equal(app.page.children.length, 0);
    }
    const app = launch({ textError: true });
    await app.figma.ui.onmessage({ type: 'insert-ramp', palette, brandKey: 'stone', theme: 'Light', createVariables: false });
    assert.equal(app.messages.at(-1).type, 'error');
    assert.equal(app.page.children.length, 0);
});

test('a ramp can be inserted without variables, including in a one-mode file', async () => {
    const palette = { name: 'Ramps', brands: [{ name: 'Stone', hex: '#123456' }] };
    for (const createVariables of [false, true]) {
        const app = launch({ modeLimit: 1 });
        await app.figma.ui.onmessage({ type: 'insert-ramp', palette, brandKey: 'stone', theme: 'Dark', createVariables });
        assert.equal(app.messages.at(-1).type, 'success');
        assert.equal(app.page.children.length, 1);
        assert.equal(app.collections.length, createVariables ? 2 : 0);
        if (createVariables) assert.equal(app.page.children[0].explicitMode[0], app.collections[1].id);
    }
});

test('every role has a reusable contextual recipe in both themes', () => {
    const palette = buildPalette({ name: 'Recipes', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS });
    for (const role of palette.semantics) for (const theme of ['Light', 'Dark']) {
        const recipe = componentRecipe(palette, role, theme);
        assert.ok(recipe.html.includes(`part-${recipe.target}`), role.name);
        assert.ok(recipe.css.includes(theme === 'Dark' ? role.hexDark : role.hex), role.name);
        const target = recipe.styles[recipe.target];
        assert.ok(Object.values(target).some(value => value?.token === role.token), role.name);
        if (role.group === 'Form controls') assert.match(recipe.html, /<form[\s\S]*type="email"/);
    }
});

test('every button variant keeps all eighteen roles visible across six states in both themes', () => {
    const palette = buildPalette({ name: 'Buttons', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS });
    const groups = [...new Set(palette.semantics.filter(role => role.group.endsWith(' action')).map(role => role.group))];
    assert.equal(groups.length, 8);
    for (const group of groups) {
        const states = buttonStates(group);
        const roles = palette.semantics.filter(role => role.group === group);
        assert.equal(roles.length, 18);
        assert.deepEqual(states.flatMap(state => [state.background, state.foreground, state.border]).sort(), roles.map(role => role.name).sort());
        for (const selected of roles) for (const theme of ['Light', 'Dark']) {
            const recipe = componentRecipe(palette, selected, theme);
            assert.equal((recipe.html.match(/data-button-state=/g) ?? []).length, 6);
            assert.equal((recipe.html.match(/data-button-role=/g) ?? []).length, 18);
            for (const state of states) for (const [property, name] of [['background',state.background],['color',state.foreground],['border',state.border]]) {
                const role = roles.find(role => role.name === name);
                assert.equal(recipe.styles[state.id][property].token, role.token);
                assert.equal(recipe.styles[state.id][property].hex, theme === 'Light' ? role.hex : role.hexDark);
                assert.equal(recipe.styles[state.id].opacity, undefined);
            }
            const selectedState = states.find(state => [state.background,state.foreground,state.border].includes(selected.name));
            assert.equal(recipe.target, selectedState.id);
            assert.ok(recipe.learningCSS.includes(`.ds-button--${group.replace(/ action$/, '').toLowerCase()}${stateSelector(selectedState.state)}`));
            if (selectedState.state !== 'default') assert.ok(recipe.tailwindCSS.includes(stateModifier(selectedState.state)));
            const disabled = recipe.tree.children.find(part => part.id === 'state-disabled').children.find(part => part.id === 'action-disabled');
            assert.equal(disabled.attributes.disabled, true);
        }
    }
});

test('native button cards bind all eighteen colours and preserve focus borders beneath the focus ring', async () => {
    const palette = { name: 'Buttons', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS };
    const resolved = buildPalette(palette);
    const groups = [...new Set(resolved.semantics.filter(role => role.group.endsWith(' action')).map(role => role.group))];
    for (const theme of ['Light','Dark']) {
        const app = launch();
        for (const group of groups) {
            const selected = resolved.semantics.find(role => role.name === `${group === 'Text action' ? 'Text action' : group.replace(' action','')} focus`);
            await app.figma.ui.onmessage({ type:'insert-component', palette, roleToken:selected.token, theme, createVariables:true });
            assert.equal(app.messages.at(-1).type, 'success');
            const root = app.page.children.at(-1), layers = descendants(root);
            for (const state of buttonStates(group)) {
                const button = layers.find(node => node.name === `Component / ${state.id}`);
                for (const [part, name] of [['background',state.background],['color',state.foreground],['border',state.border]]) {
                    const role = resolved.semantics.find(role => role.name === name);
                    const variable = app.variables.find(variable => variable.name === role.token.replaceAll('.', '/'));
                    const paint = part === 'background' ? button.fills[0] : part === 'border' ? button.strokes[0]
                        : descendants(button).find(node => node.name === `${name} / Text`).fills[0];
                    assert.equal(paint.boundVariables.color.id, variable.id, name);
                }
            }
            assert.ok(layers.some(node => node.name === 'Focus ring / Button'));
            assert.ok(layers.some(node => node.name === `Active / ${selected.name}`));
            assert.match(layers.find(node => node.name === 'CSS block').characters, /:focus-visible/);
            assert.match(layers.find(node => node.name === 'Tailwind block').characters, /focus-visible:/);
            assert.equal(root.explicitMode[1], theme.toLowerCase());
        }
    }
});

test('CSS snippets preserve brand-step aliases and independent theme sources', () => {
    const input = { name: 'Token lesson', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS.map(role => ({ ...role })) };
    const focus = input.semantics.find(role => role.name === 'Focus');
    focus.sourceLight = 'color.brand-1.500';
    focus.sourceDark = 'color.neutrals.700';
    const palette = buildPalette(input);
    const recipe = componentRecipe(palette, palette.semantics.find(role => role.name === 'Focus'), 'Dark');
    assert.match(recipe.learningCSS, /--primary-500: #004780;/);
    assert.match(recipe.learningCSS, /--focus: var\(--primary-500\);/);
    const darkSource = palette.tokens.find(token => token.token === 'color.neutrals.700');
    assert.ok(recipe.learningCSS.includes(`--focus: var(${websitePrimitiveName(darkSource)});`));
    assert.doesNotMatch(recipe.learningCSS, /--focus: #[0-9A-F]{6}/);
    assert.match(recipe.learningCSS, /outline-color: var\(--focus\)/);
    assert.match(recipe.learningCSS, /@media \(width >= 40rem\)/);
    assert.match(recipe.learningCSS, /padding: var\(--space-4\)/);
    assert.doesNotMatch(recipe.learningCSS, /--ds-/);
    assert.match(recipe.tailwindCSS, /@theme inline/);
    assert.match(recipe.tailwindCSS, /--color-focus: var\(--focus\)/);
    assert.match(recipe.tailwindCSS, /outline-focus/);
    assert.match(recipe.tailwindCSS, /p-4 sm:p-6/);
});

test('site-default sources remain explicit while teaching brand-step alternatives', () => {
    const palette = buildPalette({ name: 'Defaults', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS });
    const role = palette.semantics.find(role => role.name === 'Focus');
    const recipe = componentRecipe(palette, role, 'Light');
    assert.ok(recipe.learningCSS.includes(`--focus: ${role.hex};`));
    assert.match(recipe.learningCSS, /Alternative assignment/);
    assert.match(recipe.learningCSS, /--primary-500/);
    assert.doesNotMatch(recipe.learningCSS, /--ds-site-/);
});

test('brand ramp snippets consume named step tokens and expose Tailwind utilities', () => {
    const brand = buildPalette(config()).brands[0];
    const snippet = brandRampSnippet(brand);
    for (const shade of brand.ramp) {
        const name = websitePrimitiveName(shade);
        assert.ok(snippet.css.includes(`${name}: ${shade.hex};`));
        assert.ok(snippet.css.includes(`--shade: var(${name});`));
        assert.ok(snippet.tailwindCSS.includes(`--color-${name.slice(2)}: var(${name});`));
    }
});

test('website export names come from both reference stylesheets and keep all aliases defined', async () => {
    const files = await Promise.all(['samples/tokens.css','samples/advanced-tokens.css'].map(path => readFile(path,'utf8')));
    for (const css of files) for (const name of ['--primary-500','--neutral-500','--space-unit','--space-4','--space-6',
        '--button-primary-bg','--button-primary-hover','--button-primary-text','--button-primary-hover-text']) assert.ok(css.includes(`${name}:`), name);
    const palette = buildPalette({ name:'Website', brands:SITE_BRANDS.map(([name,hex])=>({name,hex})), semantics:SITE_DEFAULTS });
    assert.equal(websiteRoleName(palette.semantics.find(role=>role.name==='Primary action')), '--button-primary-bg');
    assert.equal(websiteRoleName(palette.semantics.find(role=>role.name==='On primary hover')), '--button-primary-hover-text');
    for (const role of palette.semantics) {
        const css = componentRecipe(palette,role,'Light').learningCSS;
        assert.doesNotMatch(css, /--ds-/);
        const definitions = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(match=>match[1]));
        for (const match of css.matchAll(/var\((--[a-z0-9-]+)/g)) assert.ok(definitions.has(match[1]), `${role.name}: ${match[1]}`);
        assert.doesNotMatch(componentRecipe(palette,role,'Light').websiteCSS, /--ds-/);
    }
});

test('generated shades never replace differently valued original website ramp steps', () => {
    assert.equal(websitePrimitiveName({token:'color.brand-1.500',hex:'#004780'}), '--primary-500');
    assert.equal(websitePrimitiveName({token:'color.brand-1.700',hex:'#002A50'}), '--brand-1-700');
    assert.equal(websitePrimitiveName({token:'color.site.093156',hex:'#093156'}), '--primary-700');
    assert.equal(websitePrimitiveName({token:'color.primary.700',hex:'#002A50'}), '--custom-primary-700');
});

test('checkout retains all thirteen surface roles when selecting any surface in either theme', () => {
    const palette = buildPalette({ name: 'Checkout', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS });
    const surfaces = palette.semantics.filter(role => role.group === 'Surfaces');
    assert.equal(surfaces.length, 13);
    assert.deepEqual(Object.values(CHECKOUT_SURFACES).sort(), surfaces.map(role => role.name).sort());
    for (const selected of surfaces) for (const theme of ['Light', 'Dark']) {
        const recipe = componentRecipe(palette, selected, theme);
        for (const tag of ['header', 'main', 'footer']) assert.match(recipe.html, new RegExp(`<${tag}\\b`));
        for (const [id, name] of Object.entries(CHECKOUT_SURFACES)) {
            const role = surfaces.find(role => role.name === name);
            assert.equal(recipe.styles[id].background.token, role.token);
            assert.equal(recipe.styles[id].background.hex, theme === 'Light' ? role.hex : role.hexDark);
            assert.ok(recipe.css.includes(`--${role.key}:`));
        }
        assert.equal(CHECKOUT_SURFACES[recipe.target], selected.name);
        assert.equal(recipe.styles.card.background.token, surfaces.find(role => role.name === 'Background').token);
    }
});

test('shipping card retains all eight text roles and their current assignments in either theme', () => {
    const input = { name: 'Shipping', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS.map(role => ({ ...role })) };
    input.semantics.find(role => role.name === 'Text subtle').sourceLight = 'color.brand-1.700';
    const palette = buildPalette(input);
    const textRoles = palette.semantics.filter(role => role.group === 'Text');
    assert.equal(textRoles.length, 8);
    assert.deepEqual(Object.values(SHIPPING_TEXT).sort(), textRoles.map(role => role.name).sort());
    for (const selected of textRoles) for (const theme of ['Light', 'Dark']) {
        const recipe = componentRecipe(palette, selected, theme);
        assert.equal(recipe.family, 'shipping');
        for (const [id, name] of Object.entries(SHIPPING_TEXT)) {
            const role = textRoles.find(role => role.name === name);
            assert.equal(recipe.styles[id].color.token, role.token);
            assert.equal(recipe.styles[id].color.hex, theme === 'Light' ? role.hex : role.hexDark);
            assert.ok(recipe.html.includes(`data-preview-role="${name}"`));
        }
        assert.equal(SHIPPING_TEXT[recipe.target], selected.name);
        assert.equal(recipe.styles['inverse-area'].background.token, 'color.semantic.surface-inverse');
        assert.equal(recipe.styles['disabled-copy'].opacity, undefined, 'disabled text preserves its exact assigned colour');
        assert.match(recipe.css, /\.part-instructions::placeholder/);
    }
});

test('inserted shipping card binds all eight text roles in both variable modes', async () => {
    const app = launch();
    const palette = { name: 'Shipping', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS };
    for (const theme of ['Light', 'Dark']) {
        await app.figma.ui.onmessage({ type: 'insert-component', palette, roleToken: 'color.semantic.text', theme, createVariables: true });
        assert.equal(app.messages.at(-1).type, 'success');
        const root = app.page.children.at(-1);
        const layers = descendants(root);
        for (const role of buildPalette(palette).semantics.filter(role => role.group === 'Text')) {
            const label = layers.find(node => node.name === `${role.name} / Text`);
            assert.ok(label, role.name);
            const variable = app.variables.find(variable => variable.name === role.token.replaceAll('.', '/'));
            assert.equal(label.fills[0].boundVariables.color.id, variable.id);
            assert.ok(layers.some(node => node.pluginData?.['semantic-role'] === role.token));
        }
        assert.equal(root.explicitMode[1], theme.toLowerCase());
    }
});

test('inserted checkout has native header, main, footer and all thirteen theme-bound surfaces', async () => {
    const app = launch();
    const palette = { name: 'Checkout', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS };
    for (const theme of ['Light', 'Dark']) {
        await app.figma.ui.onmessage({ type: 'insert-component', palette, roleToken: 'color.semantic.surface', theme, createVariables: true });
        assert.equal(app.messages.at(-1).type, 'success');
        const root = app.page.children.at(-1);
        const layers = descendants(root);
        for (const [id, name] of Object.entries(CHECKOUT_SURFACES)) {
            const layer = layers.find(node => node.name === `Component / ${id}`);
            assert.ok(layer, name);
            const role = buildPalette(palette).semantics.find(role => role.name === name);
            const variable = app.variables.find(variable => variable.name === role.token.replaceAll('.', '/'));
            assert.equal(layer.fills[0].boundVariables.color.id, variable.id, name);
        }
        assert.equal(root.explicitMode[1], theme.toLowerCase());
    }
});

test('mobile site covers all 254 roles and exports mobile layers with lossless chunked source', async () => {
    const input = { name: 'Mobile site', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS };
    const palette = buildPalette(input);
    for (const theme of ['Light', 'Dark']) {
        const role = palette.semantics.find(role => role.name === 'Control text');
        const recipe = componentRecipe(palette, role, theme, { site: true });
        const parts = [];
        const walk = part => { parts.push(part); part.children.forEach(walk); };
        walk(recipe.tree);
        assert.equal(new Set(parts.map(part => part.id)).size, parts.length, 'unique selectors');
        assert.deepEqual([...new Set(parts.map(part => part.attributes['data-preview-token']).filter(Boolean))].sort(), palette.semantics.map(role => role.token).sort());
        assert.equal(parts.filter(part => part.tag === 'details').length, 15);
        assert.ok(parts.some(part => part.id === recipe.target));
        const app = launch();
        await app.figma.ui.onmessage({ type: 'insert-component', palette: input, roleToken: role.token, theme, exampleKind: 'site', createVariables: true });
        assert.equal(app.messages.at(-1).type, 'success');
        const root = app.page.children.at(-1), layers = descendants(root);
        assert.equal(root.width, 390);
        assert.equal(root.layoutMode, 'VERTICAL');
        assert.equal(layers.find(layer=>layer.name==='Component / header-top').layoutMode,'HORIZONTAL');
        assert.equal(layers.find(layer=>layer.name==='Component / header-tools').width,60);
        assert.ok(!layers.some(layer=>layer.name==='Component / header-menu'),'390px native header uses visible navigation');
        for (const layer of layers) {
            assert.ok(layer.width > 0 && layer.width <= 390, `${layer.name}: ${layer.width}`);
            if (layer.type === 'FRAME' && !layer.pluginData?.['asset-graphic'] && layer.layoutPositioning !== 'ABSOLUTE' && layer.parent.layoutMode === 'VERTICAL') {
                assert.equal(layer.layoutAlign, 'STRETCH', layer.name);
                assert.equal(layer.width, layer.parent.width - (layer.parent.paddingLeft ?? 0) - (layer.parent.paddingRight ?? 0), layer.name);
            }
        }
        const readSource = key => {
            const value = root.pluginData[key];
            if (!value.startsWith('{')) return value;
            const manifest = JSON.parse(value);
            return Array.from({length:manifest.chunks}, (_, index) => root.pluginData[manifest.prefix + index]).join('');
        };
        assert.equal(readSource('component-html'), recipe.html);
        assert.ok(readSource('component-css').includes('max-inline-size: none'));
        assert.equal(layers.find(layer => layer.name === 'Active / Control text').parent.pluginData['semantic-role'], role.token);
    }
    const html = await readFile('samples/mobile-site.html', 'utf8');
    assert.match(html, /href="mobile-site.css"/);
    assert.match(html, /href="mobile-site-tokens.css"/);
    assert.doesNotMatch(html, /<style>/);
});

test('inserts a contextual form on the current page with stored CSS and theme bindings', async () => {
    const app = launch();
    const palette = { name: 'Recipes', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS };
    await app.figma.ui.onmessage({ type: 'insert-component', palette, roleToken: 'color.semantic.control-background', theme: 'Dark', createVariables: true });
    assert.equal(app.messages.at(-1).type, 'success');
    assert.equal(app.document.children.length, 1, 'insertion creates no category pages');
    const card = app.page.children[0];
    assert.match(card.name, /Control background \/ Dark \/ form/);
    assert.match(card.pluginData['component-css'], /--control-background/);
    assert.match(card.pluginData['component-html'], /<form/);
    assert.ok(descendants(card).some(node => node.type === 'TEXT' && node.characters === 'Email address'));
    assert.deepEqual(Array.from(card.explicitMode), [app.collections[0].id, 'dark']);
    const field = descendants(card).find(node => node.name === 'Component / field');
    const variable = app.variables.find(variable => variable.name === 'color/semantic/control-background');
    assert.equal(field.fills[0].boundVariables.color.id, variable.id);
});

test('configured buttons use semantic state tokens, geometry, icons and typography in native exports', async () => {
    const input={name:'Configured',brands:SITE_BRANDS.map(([name,hex])=>({name,hex})),semantics:SITE_DEFAULTS};
    const config=normalizeConfig({foundations:{spacing:6,fontFamily:'Roboto',fontSize:16,lineHeight:1.6},button:{variant:'Success',state:'focus',radius:16,paddingX:24,paddingY:10,icon:'check'}});
    const palette=buildPalette(input),role=palette.semantics.find(role=>role.name==='Success focus');
    const recipe=componentRecipe(palette,role,'Dark',{kind:'button',configuration:config});
    assert.equal(recipe.styles['action-focus'].radius,16);
    assert.equal(recipe.styles['action-focus'].paddingInline,24);
    assert.equal(recipe.styles['action-focus'].padding,10);
    assert.equal(recipe.tree.children.filter(part=>part.attributes['data-button-card']).length,1);
    assert.match(recipe.html,/configured-button-icon/);
    assert.match(recipe.learningCSS,/--button-success-focus/);
    assert.match(recipe.websiteCSS,/--font-body:"Roboto"/);
    const app=launch();
    await app.figma.ui.onmessage({type:'insert-component',palette:input,roleToken:role.token,theme:'Dark',exampleKind:'button',configuration:config,createVariables:true});
    assert.equal(app.messages.at(-1).type,'success');
    const root=app.page.children[0],layers=descendants(root),button=layers.find(layer=>layer.name==='Component / action-focus');
    assert.equal(root.width,390);
    assert.equal(button.cornerRadius,16);
    assert.equal(button.paddingLeft,24);
    assert.equal(button.paddingTop,10);
    assert.equal(button.layoutMode,'HORIZONTAL');
    assert.ok(layers.some(layer=>layer.pluginData?.['asset-graphic']==='check'));
    assert.ok(layers.filter(layer=>layer.type==='TEXT').every(layer=>layer.fontName.family==='Roboto'));
    assert.equal(layers.find(layer=>layer.name==='heading / Text').lineHeight.value,118);
    assert.equal(layers.find(layer=>layer.name==='CSS block').lineHeight.value,160);
    assert.equal(JSON.parse(root.pluginData['component-recipe']).configuration.button.radius,16);
    const variable=app.variables.find(variable=>variable.name==='color/semantic/success-focus');
    assert.equal(button.fills[0].boundVariables.color.id,variable.id);
    for(const layer of layers.filter(layer=>layer.type==='FRAME' && layer.layoutMode==='HORIZONTAL')) {
        const children=layer.children.filter(child=>child.layoutPositioning!=='ABSOLUTE');
        assert.ok(children.reduce((sum,child)=>sum+child.width,0)+Math.max(0,children.length-1)*layer.itemSpacing+(layer.paddingLeft??0)+(layer.paddingRight??0)<=layer.width+.01,layer.name);
    }
});

test('header and asset configuration export independently of the mini site', async () => {
    const input={name:'Layouts',brands:SITE_BRANDS.map(([name,hex])=>({name,hex})),semantics:SITE_DEFAULTS};
    const configuration=normalizeConfig({foundations:{spacing:6},header:{brand:'NORTH / STUDIO',tagline:'Made for everyday.',showBag:false,showMenu:false,showNavigation:false}});
    const app=launch();
    await app.figma.ui.onmessage({type:'insert-component',palette:input,roleToken:'color.semantic.header-background',theme:'Light',exampleKind:'header',configuration,createVariables:false});
    assert.equal(app.messages.at(-1).type,'success');
    const header=app.page.children[0],layers=descendants(header);
    assert.ok(layers.some(layer=>layer.characters==='NORTH / STUDIO'));
    assert.ok(!layers.some(layer=>['Component / main','Component / header-bag','Component / site-nav','Component / header-menu'].includes(layer.name)));
    assert.equal(layers.find(layer=>layer.name==='Component / header').paddingLeft,24);
    await app.figma.ui.onmessage({type:'insert-component',palette:input,roleToken:'color.semantic.surface',theme:'Dark',exampleKind:'asset',assetKey:'heart',configuration,createVariables:false});
    assert.equal(app.messages.at(-1).type,'success');
    const asset=app.page.children.at(-1),parts=descendants(asset);
    assert.ok(parts.some(layer=>layer.pluginData?.['asset-graphic']==='heart'));
    assert.ok(!parts.some(layer=>layer.name==='Component / header'));
    assert.equal(asset.width,390);
});

test('invalid component configuration and asset selections fail before document writes', async () => {
    assert.throws(()=>normalizeConfig({button:{radius:-1}}),/radius/);
    assert.throws(()=>normalizeConfig({foundations:{fontFamily:'unknown'}}),/open-source font catalogue/);
    const input={name:'Invalid',brands:SITE_BRANDS.map(([name,hex])=>({name,hex})),semantics:SITE_DEFAULTS};
    for(const extra of [
        {configuration:{button:{paddingX:100}}},
        {exampleKind:'asset',assetKey:'__proto__'},
        {exampleKind:'header'},
        {exampleKind:'button',configuration:{button:{variant:'Success'}}}
    ]) {
        const app=launch();
        await app.figma.ui.onmessage({type:'insert-component',palette:input,roleToken:'color.semantic.surface',theme:'Light',createVariables:true,...extra});
        assert.equal(app.messages.at(-1).type,'error');
        assert.equal(app.variables.length,0);
        assert.equal(app.page.children.length,0);
    }
});

test('shared typography reaches every category, ramp CSS, and native heading/body text', async () => {
    const input={name:'Type',brands:SITE_BRANDS.map(([name,hex])=>({name,hex})),semantics:SITE_DEFAULTS};
    const palette=buildPalette(input);
    const configuration=normalizeConfig({foundations:{fontFamily:'Roboto',headingFamily:'Inter',fontSize:16,typeRatio:1.25,lineHeight:1.6,headingLeading:1.1,bodyTracking:.01,headingTracking:-.03,headingWeight:700,readingMeasure:55}});
    const groups=new Set();
    for(const role of palette.semantics) {
        if(groups.has(role.group))continue;groups.add(role.group);
        const recipe=componentRecipe(palette,role,'Light',{configuration});
        assert.match(recipe.css,/--font-body:"Roboto"/);
        assert.match(recipe.css,/--font-heading:"Inter"/);
        assert.match(recipe.websiteCSS,/--reading-measure:55ch/);
        const parts=[];const walk=part=>{parts.push(part);part.children.forEach(walk)};walk(recipe.tree);
        for(const part of parts.filter(part=>/^h[123]$/.test(part.tag))) {
            assert.equal(recipe.styles[part.id].fontFamily,'Inter');
            assert.equal(recipe.styles[part.id].leading,1.1);
            assert.equal(recipe.styles[part.id].tracking,-.03);
        }
    }
    const ramp=brandRampSnippet(palette.brands[0],configuration);
    assert.match(ramp.css,/--font-heading:"Inter"/);assert.match(ramp.document,/--type-ratio:1.25/);
    const app=launch();
    await app.figma.ui.onmessage({type:'insert-component',palette:input,roleToken:'color.semantic.primary-action',theme:'Light',exampleKind:'button',configuration,createVariables:false});
    assert.equal(app.messages.at(-1).type,'success');
    const layers=descendants(app.page.children[0]),heading=layers.find(layer=>layer.name==='heading / Text'),body=layers.find(layer=>layer.name==='CSS block');
    assert.deepEqual(JSON.parse(JSON.stringify(heading.fontName)),{family:'Inter',style:'Bold'});
    assert.ok(Math.abs(heading.lineHeight.value-110)<.001);
    assert.equal(heading.letterSpacing.value,-3);
    assert.equal(body.fontName.family,'Roboto');assert.equal(body.letterSpacing.value,1);
    assert.throws(()=>normalizeConfig({foundations:{typeRatio:2}}),/typeRatio/);
    assert.throws(()=>normalizeConfig({foundations:{headingWeight:900}}),/Regular or Bold/);
});

test('open-source font pack includes verified files, licenses, serif stacks and actual supported weights', async () => {
    const manifest=JSON.parse(await readFile('assets/fonts/manifest.json','utf8'));
    assert.equal(FONT_CATALOG.length,17);assert.equal(manifest.families.length,17);
    assert.equal(FONT_CATALOG.filter(font=>font.category==='sans-serif').length,9);
    assert.equal(FONT_CATALOG.filter(font=>font.category==='serif').length,8);
    for(const font of manifest.families) {
        assert.equal(font.license,'OFL-1.1');
        const license=await readFile(`assets/fonts/${font.id}/OFL.txt`,'utf8');
        assert.match(license,/SIL OPEN FONT LICENSE Version 1.1/);
        for(const face of font.faces) {
            const bytes=await readFile(`assets/fonts/${face.file}`);
            assert.equal(bytes.subarray(0,4).toString(),'wOF2');
            assert.equal(createHash('sha256').update(bytes).digest('hex'),face.sha256);
        }
        assert.equal(normalizeConfig({foundations:{fontFamily:font.family}}).foundations.fontFamily,font.family);
    }
    assert.match(fontStack('DM Sans'),/system-ui,sans-serif/);
    assert.match(fontStack('DM Serif Display'),/Georgia.*serif/);
    assert.equal(normalizeConfig({foundations:{headingFamily:'DM Serif Text'}}).foundations.headingWeight,400);
    assert.throws(()=>normalizeConfig({foundations:{headingFamily:'DM Serif Display',headingWeight:700}}),/Regular.*only/);
    const css=await readFile('assets/fonts/fonts.css','utf8');
    assert.match(css,/@font-face/);assert.doesNotMatch(css,/https?:\/\//);
});

test('DM and serif fonts export with their real weights; unavailable Figma fonts fail before writes', async () => {
    const input={name:'DM',brands:SITE_BRANDS.map(([name,hex])=>({name,hex})),semantics:SITE_DEFAULTS};
    const configuration=normalizeConfig({foundations:{fontFamily:'DM Sans',headingFamily:'DM Serif Display'}});
    const app=launch();
    await app.figma.ui.onmessage({type:'insert-component',palette:input,roleToken:'color.semantic.primary-action',theme:'Light',exampleKind:'button',configuration,createVariables:true});
    assert.equal(app.messages.at(-1).type,'success');
    const layers=descendants(app.page.children[0]);
    assert.deepEqual(JSON.parse(JSON.stringify(layers.find(node=>node.name==='heading / Text').fontName)),{family:'DM Serif Display',style:'Regular'});
    assert.equal(layers.find(node=>node.name==='CSS block').fontName.family,'DM Sans');
    const missing=launch({missingFont:'DM Sans'});
    await missing.figma.ui.onmessage({type:'insert-component',palette:input,roleToken:'color.semantic.primary-action',theme:'Light',exampleKind:'button',configuration,createVariables:true});
    assert.equal(missing.messages.at(-1).type,'error');
    assert.match(missing.messages.at(-1).details,/DM Sans Regular is not available/);
    assert.equal(missing.variables.length,0);assert.equal(missing.page.children.length,0);
});

test('Studio assets reuse reference artwork/buttons and export editable SVGs with mobile dimensions', async () => {
    const input = { name:'Assets', brands:SITE_BRANDS.map(([name,hex])=>({name,hex})), semantics:SITE_DEFAULTS };
    const palette = buildPalette(input);
    const reference = await readFile('samples/site.html','utf8');
    const extracted = decodeURIComponent(reference.match(/<img src="data:image\/svg\+xml;charset=utf-8,([^"]+)"/)[1]);
    assert.equal(STUDIO_ASSETS['site-concept'].svg, extracted);
    assert.match(assetButtonCSS(palette), /aria-busy/);
    assert.match(assetButtonCSS(palette), /prefers-reduced-motion/);
    for (const theme of ['Light','Dark']) {
        const role = palette.semantics.find(role=>role.name==='Surface');
        const recipe = componentRecipe(palette,role,theme);
        const parts = [];
        const visit = part => {parts.push(part);part.children.forEach(visit)};
        visit(recipe.tree);
        assert.equal(parts.filter(part=>part.attributes['data-site-screen']==='assets').length,1);
        for(const variant of ASSET_VARIANTS) assert.ok(parts.some(part=>part.id===`asset-button-${variant.toLowerCase()}`));
        for(const size of ['sm','md','lg']) assert.ok(parts.some(part=>part.id===`asset-size-${size}`));
        assert.equal(parts.find(part=>part.id==='asset-disabled').attributes.disabled,true);
        for(const part of parts.filter(part=>part.tag==='img')) {
            assert.ok('alt' in part.attributes);
            assert.match(part.attributes.src,/^data:image\/svg\+xml/);
        }
        assert.match(recipe.html,/class="part-action ds-button ds-button--primary ds-button--lg"/);
        assert.match(recipe.websiteCSS,/background-color: var\(--button-primary-bg\)/);
        const app = launch();
        await app.figma.ui.onmessage({type:'insert-component',palette:input,roleToken:role.token,theme,createVariables:false});
        assert.equal(app.messages.at(-1).type,'success');
        const layers = descendants(app.page.children[0]);
        for(const key of Object.keys(STUDIO_ASSETS)) {
            const graphic = layers.find(node=>node.pluginData?.['asset-graphic']===key);
            assert.ok(graphic,key);
            assert.ok(graphic.width<=390);
            assert.match(graphic.svg,/<svg/);
        }
    }
});

test('address example includes all thirteen border and focus roles for every selection and theme', () => {
    const palette = buildPalette({ name: 'Address', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS });
    const borders = palette.semantics.filter(role => role.group === 'Borders and focus');
    assert.equal(borders.length, 13);
    assert.deepEqual(Object.values(ADDRESS_BORDERS).sort(), borders.map(role => role.name).sort());
    for (const selected of borders) for (const theme of ['Light', 'Dark']) {
        const recipe = componentRecipe(palette, selected, theme);
        assert.equal(recipe.family, 'address');
        for (const [id, name] of Object.entries(ADDRESS_BORDERS)) {
            const role = borders.find(role => role.name === name);
            const value = recipe.styles[id][name === 'Focus' ? 'outline' : 'border'];
            assert.equal(value.token, role.token);
            assert.equal(value.hex, theme === 'Light' ? role.hex : role.hexDark);
        }
        assert.equal(ADDRESS_BORDERS[recipe.target], selected.name);
        assert.ok(recipe.learningCSS.includes(selected.name));
        assert.ok(recipe.learningCSS.includes(theme === 'Light' ? selected.hex : selected.hexDark));
        assert.ok(recipe.css.includes(`border: 2px dotted ${ACTIVE_COLOR}`));
        assert.equal(recipe.styles[recipe.target].opacity, undefined);
    }
});

test('Figma export includes the full address card, selected CSS, and a separate Active marker', async () => {
    const palette = { name: 'Address', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS };
    for (const theme of ['Light', 'Dark']) {
        const app = launch();
        await app.figma.ui.onmessage({ type: 'insert-component', palette, roleToken: 'color.semantic.focus', theme, createVariables: true });
        assert.equal(app.messages.at(-1).type, 'success');
        assert.equal(app.page.children.length, 1);
        const root = app.page.children[0], layers = descendants(root);
        assert.equal(root.layoutMode, 'VERTICAL');
        assert.equal(root.width, 390);
        const recipe = componentRecipe(buildPalette(palette), buildPalette(palette).semantics.find(role => role.name === 'Focus'), theme);
        assert.equal(layers.find(node => node.name === 'CSS block').characters, recipe.learningCSS);
        assert.ok(layers.some(node => node.name === 'CSS / Focus'));
        assert.doesNotMatch(root.pluginData['component-css'], /--ds-/);
        const active = layers.find(node => node.name === 'Active / Focus');
        assert.equal(active.parent.name, 'Component / focus-target');
        assert.equal(active.layoutPositioning, 'ABSOLUTE');
        assert.deepEqual(Array.from(active.dashPattern), [1, 3]);
        assert.equal(active.locked, true);
        assert.deepEqual(JSON.parse(JSON.stringify(active.strokes[0].color)), { r: 243/255, g: 115/255, b: 39/255 });
        for (const [id, name] of Object.entries(ADDRESS_BORDERS)) {
            const part = layers.find(node => node.name === `Component / ${id}`);
            const variable = app.variables.find(variable => variable.name === `color/semantic/${name.toLowerCase().replaceAll(' ', '-')}`);
            assert.equal(part.strokes[0].boundVariables.color.id, variable.id, name);
        }
    }
});

test('component insertion validates role/theme before writes and removes partial output on failure', async () => {
    const palette = { name: 'Recipes', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS };
    for (const overrides of [{ roleToken: 'missing' }, { theme: 'System' }]) {
        const app = launch();
        await app.figma.ui.onmessage({ type: 'insert-component', palette, roleToken: 'color.semantic.control-background', theme: 'Light', createVariables: true, ...overrides });
        assert.equal(app.messages.at(-1).type, 'error');
        assert.equal(app.collections.length, 0);
        assert.equal(app.page.children.length, 0);
    }
    const app = launch({ textError: true });
    await app.figma.ui.onmessage({ type: 'insert-component', palette, roleToken: 'color.semantic.control-background', theme: 'Light', createVariables: false });
    assert.equal(app.messages.at(-1).type, 'error');
    assert.equal(app.page.children.length, 0);
});

test('every category can insert its contextual recipe without variables', async () => {
    const app = launch();
    const palette = { name: 'Contexts', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })), semantics: SITE_DEFAULTS };
    const resolved = buildPalette(palette);
    const groups = new Set();
    for (const role of resolved.semantics) {
        if (groups.has(role.group)) continue;
        groups.add(role.group);
        await app.figma.ui.onmessage({ type: 'insert-component', palette, roleToken: role.token, theme: 'Light', createVariables: false });
        assert.equal(app.messages.at(-1).type, 'success', role.name);
        const card = app.page.children.at(-1);
        assert.ok(descendants(card).some(node => node.type === 'TEXT'));
        assert.match(storedSource(card, 'component-html'), /class="part-card"/);
        assert.ok(descendants(card).some(node => node.name === 'CSS block'));
        assert.ok(descendants(card).some(node => node.name === 'Tailwind block' && node.characters.includes('@theme inline')));
        assert.ok(descendants(card).some(node => node.name === `Active / ${role.name}`));
    }
    assert.equal(app.page.children.length, 15);
    assert.equal(app.collections.length, 0);
});

function launch({ fontError = false, missingFont = null, textError = false, reactionError = false, modeLimit = Infinity, modeError = null } = {}) {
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
function storedSource(node, key) {
    const value = node.pluginData[key];
    if (!value.startsWith('{')) return value;
    const manifest = JSON.parse(value);
    return Array.from({length:manifest.chunks}, (_, index) => node.pluginData[manifest.prefix + index]).join('');
}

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
    assert.equal(board.width, 390);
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
    assert.throws(() => buildPalette(empty), /1 and 24/);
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
        if (node.name.startsWith('Role /')) rows++;
        if (horizontal) {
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
        assert.ok(boards.every(board => board.width === 390));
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

test('brand ramps render continuous strips and full-width mobile shade details', async () => {
    const input = { name: 'All brand colours', brands: SITE_BRANDS.map(([name, hex]) => ({ name, hex })) };
    const { brands } = buildPalette(input);
    const app = launch();
    await app.send(input);
    assert.equal(app.messages.at(-1).type, 'success');
    const layers = descendants(app.page.children[0]);
    for (const brand of brands) {
        const family = layers.find(node => node.name === `${brand.name} / Ramp`);
        const strip = family.children.find(node => node.name === 'Shades 50–950');
        const details = family.children.find(node => node.name === 'Shade details');
        assert.equal(strip.layoutMode, 'HORIZONTAL');
        assert.equal(strip.itemSpacing, 0);
        assert.equal(strip.children.length, 11);
        assert.ok(Math.abs(strip.children.reduce((sum, node) => sum + node.width, 0) - strip.width) < .01);
        assert.equal(details.layoutMode, 'VERTICAL');
        assert.equal(details.children.length, 11);
        for (const [index, { step, hex, rgb, token }] of brand.ramp.entries()) {
            const tile = strip.children[index];
            const column = details.children[index];
            assert.equal(column.width, details.width);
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
        const core = group.children.find(node => node.className === 'color-list');
        const advanced = group.children.find(node => node.className === 'advanced-roles');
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
    assert.match(elements.get('component-preview').srcdoc, /The Weekend Kit/);
    assert.ok(!elements.has('preview-page'));
    const roleCards = descendants(elements.get('semantic-list')).filter(node => node.className === 'semantic-card');
    for (const card of roleCards) {
        assert.equal(card.children[1].className, 'role-shades');
        assert.equal(card.children[1].open, undefined);
        assert.equal(card.children[1].children[1].children.filter(node => node.label).length, SITE_BRANDS.length);
    }
    const fieldCard = roleCards.find(card => card.children[0].children[1].value === 'Control background');
    fieldCard.children[0].children[1].listeners.click();
    assert.match(elements.get('component-preview').srcdoc, /<form/);
    assert.match(elements.get('component-css').textContent, /--control-background/);
    assert.equal(elements.get('brand-list').children.length, SITE_BRANDS.length);
    assert.equal(elements.get('brand-count').textContent, '(12/24)');
    const neutralName = elements.get('brand-list').children[0].children[0].children[1];
    assert.equal(neutralName.listeners.pointerenter, undefined);
    neutralName.listeners.click();
    assert.equal(elements.get('component-title').textContent, 'Neutrals');
    assert.equal((elements.get('component-preview').srcdoc.match(/class="ramp-swatch /g) ?? []).length, 11);
    assert.match(elements.get('component-preview').srcdoc, /color.neutrals.50/);
    assert.match(elements.get('component-preview').srcdoc, /#7A8188/);
    fieldCard.children[0].children[1].listeners.click();
    assert.equal(elements.get('add-brand').disabled, false);
    elements.get('add-brand').listeners.click();
    assert.equal(elements.get('brand-list').children.length, SITE_BRANDS.length + 1);
    assert.equal(elements.get('brand-group').open, true);
    assert.equal(elements.get('brand-count').textContent, '(13/24)');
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
    const includeSurfaces = surfaces.children.find(node => node.className === 'advanced-roles').children[1].children[0];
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
    const focusSelect = focusCard.children[1].children[1];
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
    assert.equal(elements.get('brand-count').textContent, '(12/24)');
    submit();
    assert.equal(messages.length, 3, 'a removed source must be reassigned before submission');
    assert.match(elements.get('status').textContent, /Select a ramp shade/);
    neutralName.listeners.focus();
    elements.get('insert-component').listeners.click();
    elements.get('insert-component').listeners.click();
    assert.equal(messages.length, 4, 'ramp insertion is independent of incomplete semantic assignments and blocks duplicates');
    assert.equal(messages[3].type, 'insert-ramp');
    assert.equal(messages[3].brandKey, 'neutrals');
    assert.equal(messages[3].palette.brands.length, 1);
    assert.equal(messages[3].palette.semantics, undefined);
});
