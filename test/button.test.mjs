import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { compile } from '@tailwindcss/node';
import { componentRecipe } from '../js/component-recipes.js';
import { BUTTON_VARIANTS } from '../js/components/button.js';
import { buttonStates } from '../js/button-states.js';
import { buildPalette } from '../js/palette-model.js';
import { normalizeConfig } from '../js/studio-config.js';
import { SITE_BRANDS, SITE_DEFAULTS } from '../js/theme-defaults.js';

const palette = buildPalette({name:'Button lessons', brands:SITE_BRANDS.map(([name,hex])=>({name,hex})), semantics:SITE_DEFAULTS});

test('button lessons preserve configured geometry for every variant, state, size and theme', () => {
    for (const variant of BUTTON_VARIANTS) for (const state of buttonStates(`${variant} action`)) {
        for (const size of ['sm','md','lg']) for (const theme of ['Light','Dark']) {
            const configuration = normalizeConfig({
                foundations:{fontFamily:'DM Sans', fontSize:16, spacing:6, lineHeight:1.6, bodyTracking:.025},
                button:{variant, state:state.state, size, radius:16, paddingX:24, paddingY:10, icon:'check'}
            });
            const role = palette.semantics.find(role=>role.name===state.background);
            const recipe = componentRecipe(palette, role, theme, {kind:'button', configuration});
            const actual = recipe.styles[state.id];
            // Independently specified expectations protect the resolver's size multipliers.
            const [factor, minimum, font] = {sm:[.8,38.4,16], md:[1,48,128/7], lg:[1.22,58.56,144/7]}[size];
            assert.equal(actual.padding,10*factor);
            assert.equal(actual.paddingInline,24*factor);
            assert.equal(actual.minHeight,minimum);
            assert.equal(actual.size,font);
            assert.equal(actual.gap,12);
            assert.ok(recipe.learningCSS.includes(`padding: ${actual.padding}px ${actual.paddingInline}px;`));
            assert.ok(recipe.learningCSS.includes('border-radius: 16px;'));
            assert.ok(recipe.learningCSS.includes(`min-height: ${minimum}px;`));
            assert.ok(recipe.tailwindCSS.includes(`px-[${actual.paddingInline}px] py-[${actual.padding}px]`));
            assert.ok(recipe.tailwindCSS.includes(`text-[${font}px]`));
            assert.match(recipe.tailwindCSS,/--font-body:"DM Sans"/);
            assert.match(recipe.tailwindCSS,/<img[^>]+data-studio-asset="check"/);
            assert.doesNotMatch(recipe.learningCSS + recipe.tailwindCSS,/undefined|NaN/);
        }
    }
});

test('Tailwind compiles button geometry and state utilities for all sizes and states', async () => {
    for (const size of ['sm','md','lg']) for (const state of buttonStates('Primary action')) {
        const configuration = normalizeConfig({button:{size,state:state.state,radius:16,paddingX:24,paddingY:10}});
        const role = palette.semantics.find(role=>role.name===state.background);
        const recipe = componentRecipe(palette,role,'Light',{kind:'button',configuration});
        const markup = recipe.tailwindCSS.match(/<button[^>]*class="([^"]+)"/)[1];
        const compiler = await compile(recipe.tailwindCSS,{base:resolve('.'),onDependency(){}});
        const css = compiler.build(markup.split(' '));
        assert.match(css,/border-radius: 16px/);
        assert.match(css,/padding-inline:/);
        assert.match(css,/min-height:/);
        assert.doesNotMatch(css,/@theme|@import "tailwindcss"/);
        if (state.state==='focus') assert.match(css,/:focus-visible/);
        if (state.state==='disabled') assert.match(css,/:disabled/);
        if (state.state==='selected') assert.match(css,/aria-pressed/);
    }
});
