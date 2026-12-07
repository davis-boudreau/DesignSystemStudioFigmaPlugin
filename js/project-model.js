import { buildPalette } from "./palette-model.js";
import { normalizeConfig } from "./studio-config.js";
import { semanticIdentity } from "./role-identity.js";
import { SITE_BRANDS, SITE_DEFAULTS, keyOf } from "./theme-defaults.js";
import { STUDIO_ASSETS } from "./studio-assets.js";
import { getComponent } from "./components/index.js";

export const PROJECT_VERSION = 1;

/** Adapt project records to the established palette/renderer API. No DOM values. */
export function projectPalette(project) {
    return {
        name:project.palette.name,
        brands:project.palette.brands.map(({name,hex})=>({name,hex})),
        anchors:project.palette.anchors.map(({name,hex})=>({name,hex})),
        semantics:project.palette.semantics.map(role=>({
            id:role.id,name:role.name,displayName:role.displayName,group:role.group,advanced:role.advanced,
            sourceLight:role.sources.Light,sourceDark:role.sources.Dark
        })),
        includeAdvancedGroups:[...project.palette.includeAdvancedGroups]
    };
}

/** Validate a v1 snapshot or migrate an unversioned, legacy palette/settings object. */
export function loadProject(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid Studio project.");
    if (input.version !== undefined && input.version !== PROJECT_VERSION) throw new Error(`Unsupported Studio project version: ${input.version}`);
    const versioned = input.version === PROJECT_VERSION;
    const raw = input.palette ?? input;
    if(!raw || typeof raw!=="object" || Array.isArray(raw) || (raw.semantics!==undefined && !Array.isArray(raw.semantics)))throw new Error("Invalid project palette.");
    if((raw.semantics ?? []).some(role=>!role || typeof role!=="object" || Array.isArray(role)))throw new Error("Invalid project role.");
    if (versioned && (!raw || !Array.isArray(raw.semantics))) throw new Error("Invalid project palette.");
    if(versioned && raw.semantics.some(role=>!role || !role.sources || typeof role.sources.Light!=="string" || typeof role.sources.Dark!=="string"))throw new Error("Every project role needs Light and Dark shade references.");
    const assignments = (raw.semantics ?? []).map(role=>({
        ...role,sourceLight:role.sources?.Light ?? role.sourceLight ?? role.source,
        sourceDark:role.sources?.Dark ?? role.sourceDark ?? role.source ?? role.sourceLight
    }));
    const palette = buildPalette({...raw,semantics:assignments});
    if(versioned && assignments.some(role=>typeof role.id!=="string"))throw new Error("Every project role needs a stable identity.");
    const originals = new Map(assignments.map(role=>[role.id ?? `color.semantic.${keyOf(role.name.trim())}`,role]));
    const included = raw.includeAdvancedGroups ?? [];
    if (!Array.isArray(included) || included.some(group=>typeof group !== "string")) throw new Error("Invalid advanced-role categories.");
    const brandIds = raw.brands.map((brand,index)=>versioned ? brand.id : `brand-${index+1}`);
    if (brandIds.some(id=>typeof id !== "string" || !/^brand-[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id.slice(6))) || Number(id.slice(6))>=Number.MAX_SAFE_INTEGER) || new Set(brandIds).size !== brandIds.length) throw new Error("Use distinct, valid brand identities.");
    const nextBrandId = Math.max(0,...brandIds.map(id=>Number(id.slice(6))))+1;
    if (input.nextBrandId !== undefined && (!Number.isSafeInteger(input.nextBrandId) || input.nextBrandId < nextBrandId)) throw new Error("Invalid next brand identity.");
    const assetKey = input.assetKey ?? "weekend-kit";
    if (!Object.prototype.hasOwnProperty.call(STUDIO_ASSETS,assetKey)) throw new Error("Choose an available project asset.");
    const themeChoice = input.themeChoice ?? "Light";
    if (!["Light","Dark","System"].includes(themeChoice)) throw new Error("Invalid project theme.");
    const createVariables = input.createVariables === undefined ? true : input.createVariables;
    if (typeof createVariables !== "boolean") throw new Error("Invalid variable-generation setting.");
    return {
        version:PROJECT_VERSION,nextBrandId:input.nextBrandId ?? nextBrandId,
        palette:{name:palette.name,
            brands:palette.brands.map((brand,index)=>({id:brandIds[index],name:brand.name,hex:brand.hex})),
            anchors:palette.anchors.map(({name,hex})=>({name,hex})),
            semantics:palette.semantics.map(role=>{
                const original=originals.get(role.id);
                if(original?.defaults && ["Light","Dark"].some(theme=>typeof original.defaults[theme]!=="string"))throw new Error("Invalid original shade references.");
                return {id:role.id,name:role.name,displayName:role.displayName,group:role.group,advanced:role.advanced,
                    sources:{Light:role.sourceLight,Dark:role.sourceDark},
                    defaults:{Light:original?.defaults?.Light ?? role.sourceLight,Dark:original?.defaults?.Dark ?? role.sourceDark}};
            }),includeAdvancedGroups:[...new Set(included)]},
        configuration:normalizeConfig(input.configuration),assetKey,themeChoice,createVariables
    };
}

export function createProject() {
    return loadProject({name:"Brand colors",brands:SITE_BRANDS.map(([name,hex])=>({name,hex})),semantics:SITE_DEFAULTS});
}

// Serialization is an explicit boundary for future save/load features. No storage
// or automatic writes occur here, and invalid drafts cannot become saved projects.
export const serializeProject = project => JSON.stringify(loadProject(project),null,2);
export const parseProject = text => loadProject(JSON.parse(text));

export function addProjectBrand(project,name,hex) {
    if(!Number.isSafeInteger(project.nextBrandId+1))throw new Error("No more brand identities are available.");
    const brand={id:`brand-${project.nextBrandId++}`,name,hex};
    project.palette.brands.push(brand);
    return brand;
}

export function addProjectRole(project,name,source,group,darkSource=source) {
    const role={name,...semanticIdentity({name}),group,advanced:false,
        sources:{Light:source,Dark:darkSource},defaults:{Light:source,Dark:darkSource}};
    if(project.palette.semantics.some(existing=>existing.id===role.id))throw new Error("Use a distinct canonical role name.");
    project.palette.semantics.push(role);
    return role;
}

export const createViewState = () => ({selection:{type:"none"}});

export function selectProjectRole(project,view,roleId,exampleKind) {
    const role=project.palette.semantics.find(role=>role.id===roleId);
    if (!role) throw new Error("Select an existing role.");
    const kind=exampleKind ?? (role.group==="Surfaces" ? "site" : "component");
    const component=getComponent(kind);
    if(!component && !["site","component"].includes(kind))throw new Error("Select a registered component or contextual example.");
    component?.validate({role,config:project.configuration,assetKey:project.assetKey});
    view.selection={type:"role",roleId,exampleKind:kind};
}

export function selectProjectBrand(project,view,brandId) {
    if(!project.palette.brands.some(brand=>brand.id===brandId))throw new Error("Select an existing brand.");
    view.selection={type:"brand",brandId};
}

export function reconcileSelection(project,view) {
    const {selection}=view;
    if(selection.type==="brand" && project.palette.brands.some(brand=>brand.id===selection.brandId))return;
    if(selection.type==="role" && project.palette.semantics.some(role=>role.id===selection.roleId))return;
    if(project.palette.semantics.length)selectProjectRole(project,view,project.palette.semantics[0].id);
    else view.selection={type:"none"};
}
