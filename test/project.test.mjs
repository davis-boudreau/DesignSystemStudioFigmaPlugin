import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, loadProject, serializeProject, parseProject, projectPalette, addProjectRole, addProjectBrand,
    createViewState, selectProjectRole, selectProjectBrand, reconcileSelection } from '../js/project-model.js';
import { buildPalette } from '../js/palette-model.js';
import { componentRecipe } from '../js/component-recipes.js';
import { SITE_BRANDS, SITE_DEFAULTS } from '../js/theme-defaults.js';

test('v1 projects round-trip labels, both theme assignments, settings and generation preferences', () => {
    const project=createProject();
    const surface=project.palette.semantics.find(role=>role.name==='Surface');
    surface.displayName='Card surface';
    surface.sources.Light='color.brand-1.200';
    surface.sources.Dark='color.brand-2.800';
    project.configuration.button.radius=20;
    project.configuration.foundations.fontFamily='DM Sans';
    project.assetKey='heart';project.themeChoice='System';project.createVariables=false;
    project.palette.includeAdvancedGroups=['Surfaces','Text'];
    const restored=parseProject(serializeProject(project));
    assert.deepEqual(restored,project);
    assert.equal(restored.version,1);
    restored.palette.semantics[0].displayName='Changed copy';
    assert.notEqual(restored.palette.semantics[0].displayName,project.palette.semantics[0].displayName);
});

test('unversioned palettes migrate without changing established token paths or aliases', () => {
    const legacy={name:'Legacy',brands:SITE_BRANDS.map(([name,hex])=>({name,hex})),semantics:SITE_DEFAULTS,
        anchors:[{name:'Legacy anchor',hex:'#123456'}]};
    const before=buildPalette(legacy),project=loadProject(legacy),after=buildPalette(projectPalette(project));
    assert.equal(project.version,1);
    assert.deepEqual(after,before);
    assert.deepEqual(project.palette.anchors,[{name:'Legacy anchor',hex:'#123456'}]);
    assert.ok(project.palette.semantics.every(role=>role.id.startsWith('color.semantic.') && role.displayName===role.name));
});

test('renaming all built-in labels preserves identities, categories, tokens and contextual targets', () => {
    const project=createProject();
    const before=buildPalette(projectPalette(project));
    project.palette.semantics.forEach((role,index)=>{role.displayName=`Label ${index+1}`});
    const after=buildPalette(projectPalette(project));
    for(let index=0;index<before.semantics.length;index++) {
        const old=before.semantics[index],renamed=after.semantics[index];
        assert.deepEqual({...renamed,displayName:old.displayName},old);
    }
    for(const name of ['Surface','Heading','Border focus','Primary action','Control background','Link','Danger text']) {
        const old=before.semantics.find(role=>role.name===name),renamed=after.semantics.find(role=>role.id===old.id);
        for(const theme of ['Light','Dark']) {
            const original=componentRecipe(before,old,theme,{standalone:true});
            const recipe=componentRecipe(after,renamed,theme,{standalone:true});
            assert.equal(recipe.target,original.target);
            assert.equal(recipe.family,original.family);
            assert.deepEqual(recipe.styles,original.styles);
        }
    }
    const surface=after.semantics.find(role=>role.name==='Surface');
    const recipe=componentRecipe(after,surface,'Light',{standalone:true});
    assert.equal(recipe.target,'order');
    assert.equal(recipe.styles.order.background.token,'color.semantic.surface');
});

test('custom display labels never shadow built-in identity lookup or change their own tokens', () => {
    const project=createProject();
    const custom=addProjectRole(project,'Customer badge','color.brand-1.500','Custom');
    custom.displayName='Surface';
    const palette=buildPalette(projectPalette(project));
    const builtin=palette.semantics.find(role=>role.name==='Surface');
    const resolved=palette.semantics.find(role=>role.id===custom.id);
    assert.equal(resolved.token,'color.semantic.customer-badge');
    assert.equal(builtin.token,'color.semantic.surface');
    const recipe=componentRecipe(palette,builtin,'Light',{standalone:true});
    assert.equal(recipe.styles.order.background.token,builtin.token);
    assert.throws(()=>addProjectRole(project,'Customer badge','','Custom'),/distinct/);
    custom.displayName='Étiquette';
    assert.equal(parseProject(serializeProject(project)).palette.semantics.at(-1).displayName,'Étiquette');
});

test('explicit selection survives edits, rejects incompatible components and reconciles removals', () => {
    const project=createProject(),view=createViewState();
    const surface=project.palette.semantics.find(role=>role.name==='Surface');
    selectProjectRole(project,view,surface.id);
    surface.displayName='Card';
    assert.deepEqual(view.selection,{type:'role',roleId:surface.id,exampleKind:'site'});
    assert.throws(()=>selectProjectRole(project,view,surface.id,'button'),/variant/);
    assert.throws(()=>selectProjectRole(project,view,surface.id,'unknown'),/registered/);
    assert.throws(()=>selectProjectRole(project,view,'missing'));
    const brand=project.palette.brands[0];
    selectProjectBrand(project,view,brand.id);
    brand.name='Renamed neutrals';
    assert.equal(view.selection.brandId,brand.id);
    project.palette.brands.shift();reconcileSelection(project,view);
    assert.equal(view.selection.type,'role');
    selectProjectRole(project,view,surface.id);
    project.palette.semantics=project.palette.semantics.filter(role=>role.id!==surface.id);
    reconcileSelection(project,view);
    assert.notEqual(view.selection.roleId,surface.id);
    const added=addProjectBrand(project,'New colour','#123456');
    assert.notEqual(added.id,brand.id);
    project.palette.semantics=[];reconcileSelection(project,view);
    assert.deepEqual(view.selection,{type:'none'});
});

test('serialization rejects invalid drafts, identity edits and unsupported versions', () => {
    const invalid=[
        project=>{project.version=2},
        project=>{project.palette.semantics='invalid'},
        project=>{project.palette.semantics[0]=null},
        project=>{project.palette.semantics[0].name='Different canonical name'},
        project=>{delete project.palette.semantics[0].id},
        project=>{delete project.palette.semantics[0].sources.Dark},
        project=>{project.palette.semantics[0].sources.Light='not-a-token'},
        project=>{project.palette.semantics[0].displayName=' '},
        project=>{project.palette.brands[0].hex='bad'},
        project=>{project.palette.brands[1].id=project.palette.brands[0].id},
        project=>{project.palette.includeAdvancedGroups='Surfaces'},
        project=>{project.configuration.button.radius=99},
        project=>{project.assetKey='__proto__'},
        project=>{project.themeChoice='Unknown'},
        project=>{project.createVariables='true'},
        project=>{project.nextBrandId=1}
    ];
    for(const corrupt of invalid) {
        const project=createProject();corrupt(project);
        assert.throws(()=>serializeProject(project));
    }
    assert.throws(()=>parseProject('not JSON'));
});
