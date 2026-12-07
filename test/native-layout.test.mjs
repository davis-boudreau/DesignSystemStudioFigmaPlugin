import test from 'node:test';
import assert from 'node:assert/strict';
import { launch, descendants } from '../test-support/figma-mock.mjs';
import { resolveLayoutModel, layoutWidths } from '../js/layout-model.js';
import { normalizeConfig } from '../js/studio-config.js';
import { componentDocument } from '../js/preview/document.js';
import { SITE_BRANDS, SITE_DEFAULTS } from '../js/theme-defaults.js';

const input={name:'Layout contract',brands:SITE_BRANDS.map(([name,hex])=>({name,hex})),semantics:SITE_DEFAULTS};
const node=(id,attributes={},children=[],text='')=>({id,tag:'div',text,attributes,children});

test('layout allocation follows declarations and recomputes after composition without ID conventions', () => {
    const button=node('arbitrary-button',{'data-asset-button':'primary'},[],'Save');
    const styles={'arbitrary-button':{padding:8,gap:8}};
    resolveLayoutModel(button,styles);
    assert.equal(button.nativeLayout.direction,'column');
    button.children.push(node('any-icon',{'data-asset-kind':'icon'}));
    resolveLayoutModel(button,styles);
    assert.equal(button.nativeLayout.direction,'row');
    const layout=layoutWidths(button,styles,200);
    assert.deepEqual(layout.widths,[24]);
    assert.equal(layout.textWidth,152);
    const row=node('anything',{},[node('fixed'),node('fill')]);
    row.layout={direction:'row'};row.children[0].layout={sizing:'fixed',width:44};
    resolveLayoutModel(row,{});
    assert.deepEqual(layoutWidths(row,{},200).widths,[44,148]);
});

test('native reading measure uses a measured zero glyph and removes temporary measurement nodes', async () => {
    const app=launch();
    const configuration=normalizeConfig({foundations:{fontSize:12,readingMeasure:45}});
    await app.figma.ui.onmessage({type:'insert-component',palette:input,roleToken:'color.semantic.text',theme:'Light',configuration,createVariables:false});
    assert.equal(app.messages.at(-1).type,'success');
    const layers=descendants(app.page.children[0]),body=layers.find(layer=>layer.name==='Text / Text');
    assert.ok(Math.abs(body.width-297)<.001);
    assert.equal(body.layoutAlign,'INHERIT');
    assert.ok(body.width<body.parent.width);
    assert.equal(app.page.children.length,1,'No measurement probes remain on the page');
    assert.equal(new Set(app.measurements.map(item=>item.font.family+'/'+item.font.style+'/'+item.size)).size,app.measurements.length,'Glyph widths are cached');
});

test('native asset buttons use supported Bold or Regular consistently with their exported CSS', async () => {
    for(const [fontFamily,weight,style] of [['Inter',700,'Bold'],['DM Serif Text',400,'Regular']]) {
        const app=launch(),configuration=normalizeConfig({foundations:{fontFamily}});
        await app.figma.ui.onmessage({type:'insert-component',palette:input,roleToken:'color.semantic.surface',theme:'Light',configuration,exampleKind:'site',createVariables:false});
        assert.equal(app.messages.at(-1).type,'success');
        const root=app.page.children[0],button=descendants(root).find(layer=>layer.name==='Component / action');
        const text=descendants(button).find(layer=>layer.type==='TEXT');
        assert.equal(text.fontName.family,fontFamily);assert.equal(text.fontName.style,style);
        assert.match(root.pluginData['component-selected-css'],new RegExp('--button-font-weight:'+weight));
        assert.equal(button.layoutMode,'HORIZONTAL');
        assert.equal(button.children.find(layer=>layer.pluginData?.['studio-asset']==='bag').width,24);
    }
});

test('native header visibility and hero typography resolve the 390px snapshot', async () => {
    for(const [breakpoint,menu,nav] of [[350,false,true],[600,true,false]]) {
        const app=launch(),configuration=normalizeConfig({header:{breakpoint}});
        await app.figma.ui.onmessage({type:'insert-component',palette:input,roleToken:'color.semantic.surface',theme:'Light',configuration,exampleKind:'site',createVariables:false});
        assert.equal(app.messages.at(-1).type,'success');
        const layers=descendants(app.page.children[0]);
        assert.equal(layers.some(layer=>layer.name==='Component / header-menu'),menu);
        assert.equal(layers.some(layer=>layer.name==='Component / site-nav'),nav);
        assert.ok(Math.abs(layers.find(layer=>layer.name==='heading / Text').fontSize-31.2)<.001);
    }
});

test('preview data and authored scripts remain inside one offline script/style boundary', () => {
    const html=componentDocument({role:{name:'</script><script>bad()</script>',token:'role'},theme:'Light',
        indeterminate:false,css:'/* </style><script>bad()</script> */',html:'<article class="part-card"></article>'},42);
    const outsideStyle=html.replace(/<style>[\s\S]*?<\/style>/,'');
    assert.equal((outsideStyle.match(/<script>/g) ?? []).length,1);
    assert.equal((html.match(/<style>/g) ?? []).length,1);
    assert.match(html,/previewRevision/);
    assert.doesNotMatch(outsideStyle,/<script>bad\(\)/);
});
