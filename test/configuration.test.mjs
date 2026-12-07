import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CONFIGURATION_FIELDS, configurationFieldId } from '../js/configuration-fields.js';
import { renderConfigurationControls } from '../js/configuration-markup.js';
import { normalizeConfig, DEFAULT_CONFIG } from '../js/studio-config.js';
import { COMPONENTS, getComponent } from '../js/components/index.js';
import { componentRecipe } from '../js/component-recipes.js';
import { buildPalette } from '../js/palette-model.js';
import { SITE_BRANDS, SITE_DEFAULTS } from '../js/theme-defaults.js';
import { BADGE_FIELDS, BADGE_COMPONENT } from '../Documentation/templates/badge.js';

const template = await readFile('ui.html','utf8');
const palette = buildPalette({name:'Registry',brands:SITE_BRANDS.map(([name,hex])=>({name,hex})),semantics:SITE_DEFAULTS});

test('shared field definitions preserve settings defaults and enforce every boundary', () => {
    assert.deepEqual(normalizeConfig(),{
        foundations:{spacing:4,fontSize:14,lineHeight:1.5,fontFamily:'Inter',headingFamily:'inherit',typeRatio:1.2,headingLeading:1.18,bodyTracking:0,headingTracking:-.02,headingWeight:700,readingMeasure:65},
        button:{variant:'Primary',size:'md',radius:8,paddingX:16,paddingY:8,icon:'none',state:'default'},
        header:{brand:'EVERYDAY / STUDIO',tagline:'Fewer things. Better choices.',showBag:true,showNavigation:true,showMenu:true,breakpoint:350}
    });
    assert.deepEqual(normalizeConfig(),DEFAULT_CONFIG);
    for (const field of CONFIGURATION_FIELDS) {
        const input=value=>({[field.group]:{[field.key]:value}});
        if (field.type==='number') {
            for (const value of [field.min,field.max]) assert.equal(normalizeConfig(input(value))[field.group][field.key],value);
            for (const value of [field.min-.001,field.max+.001,NaN,Infinity,'4',null]) assert.throws(()=>normalizeConfig(input(value)),field.key);
        } else if (field.type==='select') {
            for (const [value] of field.choices) assert.equal(normalizeConfig(input(value))[field.group][field.key],value);
            for (const value of ['__proto__','',null,{}]) assert.throws(()=>normalizeConfig(input(value)),field.key);
        } else if (field.type==='checkbox') {
            assert.equal(normalizeConfig(input(false))[field.group][field.key],false);
            assert.throws(()=>normalizeConfig(input('false')));
        } else {
            assert.equal(normalizeConfig(input('A'.repeat(field.maxLength)))[field.group][field.key].length,field.maxLength);
            for (const value of ['', ' ', 'A'.repeat(field.maxLength+1),null,8]) assert.throws(()=>normalizeConfig(input(value)));
        }
    }
    assert.equal(normalizeConfig({foundations:{headingFamily:'DM Serif Display'}}).foundations.headingWeight,400);
    assert.throws(()=>normalizeConfig({foundations:{headingFamily:'DM Serif Display',headingWeight:700}}),/Regular/);
});

test('generated controls match validation metadata and retain unique stable IDs', () => {
    const html=renderConfigurationControls(template);
    assert.doesNotMatch(html,/<!-- configuration:/);
    const ids=[...html.matchAll(/id="([^"]+)"/g)].map(match=>match[1]);
    assert.equal(new Set(ids).size,ids.length);
    for (const field of CONFIGURATION_FIELDS) {
        const id=configurationFieldId(field);
        const tag=html.match(new RegExp('<(?:input|select) id="'+id+'"[^>]*>'))?.[0];
        assert.ok(tag,id);
        if(field.type==='number') for(const attribute of ['min','max','step']) assert.ok(tag.includes(`${attribute}="${field[attribute]}"`),id);
        if(field.type==='text') assert.ok(tag.includes(`maxlength="${field.maxLength}"`),id);
        if(field.type==='select' && !field.special) {
            const options=html.match(new RegExp('<select id="'+id+'">([\\s\\S]*?)</select>'))[1];
            assert.equal([...options.matchAll(/<option /g)].length,field.choices.length);
        }
    }
    assert.throws(()=>renderConfigurationControls(template.replace('<!-- configuration:button -->','')),/Missing configuration panel/);
    assert.throws(()=>renderConfigurationControls(template+'<!-- configuration:button -->'),/Duplicate/);
    assert.throws(()=>renderConfigurationControls(template+'<!-- configuration:unknown -->'),/Unknown/);
});

test('registry owns preview selection and rejects mismatched component roles', () => {
    const config=normalizeConfig();
    assert.equal(new Set(COMPONENTS.map(component=>component.id)).size,COMPONENTS.length);
    assert.equal(getComponent('__proto__'),undefined);
    for(const component of COMPONENTS) {
        const role=palette.semantics.find(role=>role.name===component.selectedRole(config));
        assert.doesNotThrow(()=>component.validate({role,config,assetKey:'heart'}));
        const wrong=palette.semantics.find(role=>role.name==='Text');
        assert.throws(()=>component.validate({role:wrong,config,assetKey:'heart'}));
        assert.ok(template.includes(`id="${component.previewButton}"`));
    }
});

test('documented Badge template adds settings and a complete example without dispatcher changes', () => {
    CONFIGURATION_FIELDS.push(...BADGE_FIELDS);
    COMPONENTS.push(BADGE_COMPONENT);
    try {
        const config=normalizeConfig({badge:{radius:20}});
        assert.equal(normalizeConfig().badge.radius,8);
        assert.throws(()=>normalizeConfig({badge:{radius:33}}));
        const html=renderConfigurationControls(template.replace('<!-- configuration:button -->','<!-- configuration:button --><!-- configuration:badge -->'));
        assert.match(html,/id="badge-radius" type="number" min="0" max="32" step="1" value="8"/);
        const role=palette.semantics.find(role=>role.name===BADGE_COMPONENT.selectedRole(config));
        for(const theme of ['Light','Dark']) {
            const recipe=componentRecipe(palette,role,theme,{kind:'badge',configuration:config});
            assert.equal(recipe.styles.card.radius,20);
            assert.equal(recipe.styles.card.background.token,role.token);
            assert.equal(recipe.tree.children[0].text,'New collection');
            assert.match(recipe.learningCSS,/border-radius: 1.25rem/);
            assert.match(recipe.html,/data-active-role="Surface"/);
            assert.deepEqual(Object.keys(recipe.styles),['card']);
        }
    } finally {
        COMPONENTS.pop();
        CONFIGURATION_FIELDS.splice(-BADGE_FIELDS.length);
    }
});
