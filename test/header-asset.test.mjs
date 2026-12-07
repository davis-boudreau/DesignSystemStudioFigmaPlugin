import test from 'node:test';
import assert from 'node:assert/strict';
import { componentRecipe, COMPONENT_RECIPES } from '../js/component-recipes.js';
import { buildPalette } from '../js/palette-model.js';
import { normalizeConfig } from '../js/studio-config.js';
import { STUDIO_ASSETS } from '../js/studio-assets.js';
import { SITE_BRANDS, SITE_DEFAULTS } from '../js/theme-defaults.js';

const palette = buildPalette({name:'Independent examples', brands:SITE_BRANDS.map(([name,hex])=>({name,hex})), semantics:SITE_DEFAULTS});
const headerRole = palette.semantics.find(role=>role.name==='Header background');
const surfaceRole = palette.semantics.find(role=>role.name==='Surface');
const indexTree = tree => {
    const parts = new Map();
    const visit = part => { parts.set(part.id,part); part.children.forEach(visit); };
    visit(tree);
    return parts;
};

test('Header and Asset generation does not construct the checkout/site shell', () => {
    const checkout = COMPONENT_RECIPES.checkout;
    COMPONENT_RECIPES.checkout = () => { throw new Error('Standalone example attempted to build the full site'); };
    try {
        assert.doesNotThrow(()=>componentRecipe(palette,headerRole,'Light',{kind:'header'}));
        for (const assetKey of Object.keys(STUDIO_ASSETS)) {
            assert.doesNotThrow(()=>componentRecipe(palette,surfaceRole,'Dark',{kind:'asset',assetKey}));
        }
    } finally {
        COMPONENT_RECIPES.checkout = checkout;
    }
});

test('standalone and mini-site headers agree across themes and all visibility combinations', () => {
    for (const theme of ['Light','Dark']) for (const showBag of [false,true]) {
        for (const showMenu of [false,true]) for (const showNavigation of [false,true]) {
            const configuration = normalizeConfig({
                foundations:{spacing:6,fontSize:16,fontFamily:'DM Sans',headingFamily:'DM Serif Display'},
                header:{brand:'NORTH & STUDIO',tagline:'Made for everyday.',showBag,showMenu,showNavigation,breakpoint:600}
            });
            const recipe = componentRecipe(palette,headerRole,theme,{kind:'header',configuration});
            const site = componentRecipe(palette,headerRole,theme,{site:true,configuration});
            const parts = indexTree(recipe.tree), siteParts = indexTree(site.tree);
            assert.deepEqual(parts.get('header'),siteParts.get('header'));
            assert.equal(parts.size<=17,true);
            assert.equal(Object.keys(recipe.styles).length<=14,true);
            assert.ok(Object.keys(recipe.styles).every(id=>parts.has(id)),'No styles from discarded nodes');
            for (const [id,style] of Object.entries(recipe.styles)) {
                if (id!=='card') assert.deepEqual(style,site.styles[id]);
            }
            assert.equal(parts.has('header-bag'),showBag);
            assert.equal(parts.has('header-menu'),showMenu && showNavigation);
            assert.equal(parts.has('site-nav'),showNavigation);
            assert.equal(parts.has('header-tools'),showBag || (showMenu && showNavigation));
            assert.equal(parts.get('header-brand').attributes['aria-label'],'NORTH & STUDIO home');
            assert.match(recipe.html,/NORTH &amp; STUDIO/);
            assert.equal(recipe.styles.header.padding,24);
            assert.equal(recipe.styles.store.fontFamily,'DM Serif Display');
            assert.equal(recipe.styles.store.weight,400);
            assert.equal(recipe.target,'header');
            assert.equal(recipe.styles.header.background.token,headerRole.token);
            assert.equal(parts.get('header').attributes['data-preview-token'],headerRole.token);
        }
    }
});

test('each standalone asset retains only its graphic, caption and configured frame', () => {
    for (const assetKey of Object.keys(STUDIO_ASSETS)) for (const theme of ['Light','Dark']) {
        const configuration = normalizeConfig({foundations:{spacing:6,fontSize:16,fontFamily:'DM Sans',readingMeasure:55}});
        const recipe = componentRecipe(palette,surfaceRole,theme,{kind:'asset',assetKey,configuration});
        const parts = indexTree(recipe.tree);
        assert.deepEqual([...parts.keys()],['card','configured-asset','asset-caption']);
        assert.equal(Object.keys(recipe.styles).length,3);
        assert.equal(recipe.styles.card.padding,24);
        assert.equal(recipe.styles.card.gap,18);
        assert.equal(recipe.styles['asset-caption'].maxInlineSize,'55ch');
        assert.equal(parts.get('asset-caption').text,STUDIO_ASSETS[assetKey].name);
        assert.equal(parts.get('configured-asset').attributes['data-studio-asset'],assetKey);
        assert.match(parts.get('configured-asset').attributes.src,/^data:image\/svg\+xml/);
        assert.equal(recipe.styles.card.background.token,surfaceRole.token);
        assert.equal(recipe.styles.card.background.hex,theme==='Dark'?surfaceRole.hexDark:surfaceRole.hex);
        assert.equal(recipe.styles['configured-asset'].inlineSize,STUDIO_ASSETS[assetKey].kind==='image'?'100%':'24px');
        assert.doesNotMatch(recipe.html,/data-site-screen|data-site-go|data-asset-button/);
    }
    assert.throws(()=>componentRecipe(palette,surfaceRole,'Light',{kind:'asset',assetKey:'__proto__'}),/Unknown Studio asset/);
});
