import { createProject, projectPalette, createViewState, addProjectBrand, addProjectRole, selectProjectRole, selectProjectBrand, reconcileSelection } from "../project-model.js";
import { roleLabel } from "../role-identity.js";
import { buildFoundation, buildGenerationPalette, resolvePalette } from "../palette-model.js";
import { MAX_SEMANTIC_ROLES } from "../semantic-roles.js";
import { SITE_BRANDS, SITE_BRAND_REFERENCES, THEMES } from "../theme-defaults.js";
import { sampleContext } from "../sample-spec.js";
import { componentRecipe as createRecipe, componentDocument } from "../component-recipes.js";
import mobileSiteCSS from "../../samples/mobile-site.css";
import { MAX_BRAND_COLORS } from "../limits.js";
import { sectionGuide } from "./section-guide.js";
import { brandRampSnippet } from "../ramp-preview.js";
import { initializeConfiguration } from "./configuration.js";
import { getComponent, componentForSettings } from "../components/index.js";
import { previewFontCSS } from "./font-preview.js";

const project = createProject();
const view = createViewState();
// Rows retain DOM references; their model records own editable palette values.
const brands = [], roles = [];
const roleGroups = new Map();
let busy = false;
let theme = "Light";
let previewState = null;
let foundation;
let foundationKey;
let configurationPanel;
const selectedComponentKind = () => view.selection.type === "role" ? getComponent(view.selection.exampleKind)?.id : undefined;
let previewRevision=0;
const byId = id => document.getElementById(id);
const componentRecipe = (palette, role, theme, site = false) => createRecipe(palette,role,theme,{site,siteCSS:mobileSiteCSS,
    configuration:configurationPanel?.value,kind:selectedComponentKind(),assetKey:configurationPanel?.assetKey});

function setStatus(message, error = false) {
    byId("status").textContent = message;
    byId("status").dataset.error = String(error);
}

function setBusy(value) {
    busy = value;
    byId("palette-fields").disabled = value;
    byId("create-palette").disabled = value;
    byId("insert-component").disabled = value || !previewState;
    byId("create-palette").textContent = value ? "Creating…" : "Create in Figma";
}

function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
}

function input(type, value, label) {
    const node = element("input");
    node.type = type;
    node.value = value;
    node.setAttribute("aria-label", label);
    return node;
}

function removeButton(label, action) {
    const button = element("button", "remove", "×");
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.addEventListener("click", action);
    return button;
}

function foundationInput() {
    const {semantics,includeAdvancedGroups,...input} = projectPalette(project);
    return input;
}

function roleAssignments() {
    return projectPalette(project).semantics;
}

function selectRoleForEdit(row) {
    const kind=view.selection.roleId===row.model.id ? view.selection.exampleKind : undefined;
    selectProjectRole(project,view,row.model.id,kind);
}

function renderBrandReferences() {
    const list = byId("brand-accents");
    const references = [{ name: SITE_BRANDS[0][0], hex: SITE_BRANDS[0][1] }, ...SITE_BRAND_REFERENCES];
    for (const { name, hex } of references) {
        const item = element("li", "brand-accent");
        const swatch = element("span", "brand-accent-swatch");
        swatch.style.backgroundColor = hex;
        swatch.setAttribute("aria-hidden", "true");
        item.append(swatch, element("span", "", name), element("code", "", hex));
        list.appendChild(item);
    }
}

function refresh() {
    byId("brand-count").textContent = `(${brands.length}/${MAX_BRAND_COLORS})`;
    byId("add-brand").disabled = brands.length >= MAX_BRAND_COLORS;
    for (const row of roles) {
        const included = !row.advanced || project.palette.includeAdvancedGroups.includes(row.group);
        row.name.required = included;
        row.select.required = included;
    }
    try {
        // Role edits and theme switches reuse the same ramps.
        const candidate = foundationInput();
        const key = JSON.stringify(candidate);
        if (key !== foundationKey) {
            foundation = buildFoundation(candidate);
            foundationKey = key;
        }
        // Keep semantic assignments attached when a brand is renamed.
        brands.forEach((row, index) => {
            const key = foundation.brands[index].key;
            if (row.key && row.key !== key) {
                const previous = `color.${row.key}.`;
                for (const role of roles) {
                    for (const mode of THEMES) {
                        if (role.sources[mode].startsWith(previous)) role.sources[mode] = `color.${key}.${role.sources[mode].slice(previous.length)}`;
                    }
                }
            }
            row.key = key;
        });
        const { sources } = foundation;
        reconcileSelection(project,view);
        const selectedBrandRow = brands.find(row=>row.model.id===view.selection.brandId);
        const selectedRow = roles.find(row=>row.model.id===view.selection.roleId);
        for (const row of brands) row.container.dataset.selected = String(row === selectedBrandRow);
        for (const row of roles) {
            if (row.optionBrands !== foundation.brands || row.optionTheme !== theme) {
                renderShadeOptions(row, foundation, theme);
                row.optionBrands = foundation.brands;
                row.optionTheme = theme;
            }
            const selected = sources.get(row.sources[theme]);
            row.select.value = selected ? row.sources[theme] : "";
            row.chip.style.background = selected ? selected.hex : "transparent";
            row.hex.textContent = selected ? selected.hex : "Select a shade";
            row.shadeSummary.textContent = `Colour ramp and steps · ${selected ? selected.hex : "Choose a shade"}`;
            row.container.dataset.selected = String(!selectedBrandRow && row === selectedRow);
            row.chip.setAttribute("aria-label", selected ? `${row.model.displayName}: ${selected.hex}` : "Unassigned color");
            if (row.shades.open) renderRoleRamps(row);
        }
        if (selectedBrandRow) {
            const brand = foundation.brands[brands.indexOf(selectedBrandRow)];
            previewState = { kind: "ramp", brand, theme };
        } else {
            const complete = resolvePalette(foundation, roleAssignments());
            const role = complete.semantics.find(role => role.id === selectedRow?.model.id);
            previewState = role ? { kind: "component", exampleKind: view.selection.exampleKind, palette: complete, role, theme } : null;
        }
        renderComponentPreview();
        const selected = roles.filter(row => !row.advanced || project.palette.includeAdvancedGroups.includes(row.group)).length;
        if (!busy) setStatus(`${foundation.brands.length} ramps · ${selected} of ${roles.length} roles selected for Figma`);
    } catch (error) {
        previewState = null;
        byId("insert-component").disabled = true;
        if (!busy) setStatus(error.message, true);
    }
}

function renderShadeOptions(row, { brands, sources }, theme) {
    row.select.replaceChildren();
    const placeholder = element("option", "", "Choose a ramp shade…");
    placeholder.value = "";
    placeholder.disabled = true;
    row.select.appendChild(placeholder);
    const siteDefault = row.defaults[theme];
    if (siteDefault && sources.has(siteDefault)) {
        const option = element("option", "", `Site default · ${sources.get(siteDefault).hex}`);
        option.value = siteDefault;
        row.select.appendChild(option);
    }
    for (const brand of brands) {
        const group = element("optgroup");
        group.label = brand.name;
        for (const token of brand.ramp) {
            const option = element("option", "", `${brand.name} / ${token.step} · ${token.hex}`);
            option.value = token.token;
            group.appendChild(option);
        }
        row.select.appendChild(group);
    }
}

function renderRoleRamps(row) {
    if (!foundation) return;
    if (row.rampFoundation !== foundation) {
        row.rampList.replaceChildren();
        row.rampButtons = [];
        for (const brand of foundation.brands) {
            const family = element("div", "role-ramp-family");
            const steps = element("div", "role-ramp-steps");
            family.append(element("div", "role-ramp-name", brand.name), steps);
            for (const token of brand.ramp) {
                const button = element("button", "role-ramp-step", String(token.step));
                button.type = "button";
                button.style.background = token.hex;
                button.style.color = token.oklch.L > .65 ? "#101828" : "#FFFFFF";
                button.title = `${brand.name} / ${token.step} · ${token.hex}`;
                button.setAttribute("aria-label", button.title);
                button.addEventListener("click", () => { selectRoleForEdit(row); row.sources[theme] = token.token; refresh(); });
                steps.appendChild(button);
                row.rampButtons.push({ button, token: token.token });
            }
            row.rampList.appendChild(family);
        }
        row.rampFoundation = foundation;
    }
    for (const { button, token } of row.rampButtons) button.setAttribute("aria-pressed", String(token === row.sources[theme]));
}

function addBrand(name, hex, update = true, model) {
    if (brands.length >= MAX_BRAND_COLORS) return setStatus(`Use up to ${MAX_BRAND_COLORS} brand colors.`, true);
    model ??= addProjectBrand(project,name,hex);
    const container = element("div", "brand-card");
    const controls = element("div", "color-row");
    const picker = input("color", hex, "Brand color picker");
    const nameInput = input("text", name, "Brand name");
    nameInput.maxLength = 40;
    nameInput.required = true;
    const hexInput = input("text", hex, "Brand HEX color");
    hexInput.className = "hex";
    hexInput.maxLength = 7;
    hexInput.pattern = "#[0-9A-Fa-f]{6}";
    hexInput.required = true;
    for (const control of [nameInput, hexInput]) control.addEventListener("invalid", () => { byId("brand-group").open = true; });
    const row = { model, container, name: nameInput, hex: hexInput };
    const selectBrand = () => { selectProjectBrand(project,view,model.id); refresh(); };
    nameInput.addEventListener("focus", selectBrand);
    nameInput.addEventListener("click", selectBrand);
    picker.addEventListener("input", () => { selectProjectBrand(project,view,model.id); model.hex = hexInput.value = picker.value.toUpperCase(); refresh(); });
    hexInput.addEventListener("input", () => {
        if (/^#[0-9a-f]{6}$/i.test(hexInput.value)) picker.value = hexInput.value;
        model.hex = hexInput.value;
        selectProjectBrand(project,view,model.id);
        refresh();
    });
    nameInput.addEventListener("input", () => { model.name=nameInput.value; refresh(); });
    controls.append(picker, nameInput, hexInput, removeButton("Remove brand color", () => {
        project.palette.brands.splice(project.palette.brands.indexOf(model),1);
        brands.splice(brands.indexOf(row), 1);
        container.remove();
        refresh();
    }));
    container.append(controls);
    byId("brand-list").appendChild(container);
    brands.push(row);
    if (update) {
        byId("brand-group").open = true;
        refresh();
    }
}

function addRole(name, source = "", group = "Custom", update = true, darkSource = source, model) {
    if (roles.length >= MAX_SEMANTIC_ROLES) return setStatus(`Use up to ${MAX_SEMANTIC_ROLES} semantic roles.`, true);
    model ??= addProjectRole(project,name,source,group,darkSource);
    if (!roleGroups.has(group)) {
        const details = element("details", "role-group");
        const summary = element("summary", "", group);
        const guide = element("p", "section-guide", sectionGuide(group));
        const list = element("div", "color-list");
        const advanced = element("details", "advanced-roles");
        const advancedSummary = element("summary", "", "Advanced roles");
        const advancedList = element("div", "color-list");
        const includeAdvanced = input("checkbox", "", `Include advanced roles for ${group}`);
        includeAdvanced.checked = project.palette.includeAdvancedGroups.includes(group);
        includeAdvanced.addEventListener("change", () => {
            const included=new Set(project.palette.includeAdvancedGroups);
            if(includeAdvanced.checked)included.add(group);else included.delete(group);
            project.palette.includeAdvancedGroups=[...included];refresh();
        });
        const includeLabel = element("label", "checkbox advanced-generation");
        includeLabel.append(includeAdvanced, element("span", "", "Include advanced roles in Figma output"));
        advanced.open = false;
        advanced.append(advancedSummary, includeLabel, advancedList);
        details.append(summary, guide, list, advanced);
        byId("semantic-list").appendChild(details);
        roleGroups.set(group, { details, list, summary, advanced, advancedList, advancedSummary, includeAdvanced });
    }
    const container = element("div", "semantic-card");
    const controls = element("div", "semantic-heading");
    const nameInput = input("text", model.displayName, "Semantic role label");
    nameInput.title = "Display label; stable token: " + model.id;
    nameInput.maxLength = 40;
    nameInput.required = true;
    const chip = element("span", "semantic-chip");
    const hex = element("span", "semantic-hex");
    const select = element("select");
    select.required = true;
    select.setAttribute("aria-label", "Source ramp shade");
    const shades = element("details", "role-shades");
    const shadeSummary = element("summary", "", "Colour ramp and steps");
    const rampList = element("div", "role-ramp-list");
    shades.append(shadeSummary, select, rampList);
    const row = { model, container, name: nameInput, select, chip, hex, shades, shadeSummary, rampList, sources: model.sources, defaults: model.defaults, group, advanced: model.advanced };
    shades.addEventListener("toggle", () => { if (shades.open) renderRoleRamps(row); });
    const selectRole = () => { selectProjectRole(project,view,model.id); refresh(); };
    nameInput.addEventListener("click", selectRole);
    nameInput.addEventListener("focus", selectRole);
    for (const control of [nameInput, select]) control.addEventListener("invalid", () => {
        roleGroups.get(group).details.open = true;
        shades.open = true;
        if (row.advanced) roleGroups.get(group).advanced.open = true;
    });
    select.addEventListener("change", () => { selectRoleForEdit(row); row.sources[theme] = select.value; refresh(); });
    nameInput.addEventListener("input", () => { model.displayName=nameInput.value; refresh(); });
    controls.append(chip, nameInput, hex, removeButton("Remove semantic role", () => {
        project.palette.semantics.splice(project.palette.semantics.indexOf(model),1);
        roles.splice(roles.indexOf(row), 1);
        container.remove();
        updateGroup(group);
        refresh();
    }));
    container.append(controls, shades);
    roleGroups.get(group)[row.advanced ? "advancedList" : "list"].appendChild(container);
    roles.push(row);
    updateGroup(group);
    if (group === "Custom") roleGroups.get(group).details.open = true;
    if (update) refresh();
}

function renderComponentPreview() {
    byId("insert-component").disabled = busy || !previewState;
    if (!previewState) return;
    if (previewState.kind === "ramp") {
        byId("insert-component").textContent = "Insert ramp in Figma";
        const { brand } = previewState;
        const snippet = brandRampSnippet(brand,configurationPanel?.value,previewFontCSS(configurationPanel.value));
        byId("component-title").textContent = brand.name;
        byId("component-context").textContent = "Colour ramp · 11 shades · 50–950";
        byId("component-property").textContent = "500 keeps your original colour. Insert this ramp on the current page.";
        byId("component-preview").srcdoc = snippet.document;
        byId("component-css").textContent = snippet.css;
        byId("component-tailwind").textContent = snippet.tailwindCSS;
        byId("component-html").textContent = snippet.html;
        return;
    }
    const { palette, role, theme } = previewState;
    byId("insert-component").textContent = selectedComponentKind() ? `Insert ${selectedComponentKind()} + CSS in Figma` : "Insert card + CSS in Figma";
    const recipe = componentRecipe(palette, role, theme, previewState.exampleKind === "site");
    const component=getComponent(selectedComponentKind());
    byId("component-title").textContent = component ? component.title(configurationPanel.value,configurationPanel.assetKey) : roleLabel(role);
    byId("component-context").textContent = (component ? component.sectionLabel : previewState.exampleKind === "site" ? "Everyday mini site" : sampleContext(role.group)) + " · " + theme;
    byId("component-property").textContent = `${roleLabel(role)} · ${recipe.property}: ${theme === "Dark" ? role.hexDark : role.hex} · ${theme}`;
    byId("component-preview").srcdoc = componentDocument(recipe,++previewRevision,previewFontCSS(configurationPanel.value));
    byId("component-css").textContent = recipe.learningCSS;
    byId("component-tailwind").textContent = recipe.tailwindCSS;
    byId("component-html").textContent = recipe.html;
}

function updateGroup(group) {
    const section = roleGroups.get(group);
    const advancedCount = section.advancedList.children.length;
    const count = section.list.children.length + advancedCount;
    section.summary.textContent = `${group} (${count}) · ${sampleContext(group)}`;
    section.advancedSummary.textContent = `Advanced roles (${advancedCount})`;
    section.advanced.hidden = advancedCount === 0;
}

document.addEventListener("DOMContentLoaded", () => {
    const selectConfiguration=kind=>{
        const component=getComponent(kind);
        if(!component)return;
        const name=component.selectedRole(configurationPanel.value);
        const row=roles.find(row=>row.model.name===name);
        if(!row){setStatus(`Restore the ${name} semantic role to preview this ${kind}.`,true);return;}
        selectProjectRole(project,view,row.model.id,kind);refresh();
    };
    configurationPanel=initializeConfiguration((value,group)=>{
        const component=componentForSettings(group);
        if(component)selectConfiguration(component.id);else refresh();
    },selectConfiguration,message=>{setStatus(message,true);byId("insert-component").disabled=true;},project);
    let nextBrand = 1, nextRole = 1;
    byId("edit-theme").value = project.themeChoice;
    project.palette.name=byId("palette-name").value;
    project.createVariables=byId("create-variables").checked;
    byId("create-variables").addEventListener("change",()=>{project.createVariables=byId("create-variables").checked});
    const systemTheme = window.matchMedia?.("(prefers-color-scheme: dark)");
    const updateTheme = () => {
        const choice = project.themeChoice = byId("edit-theme").value;
        theme = choice === "System" ? systemTheme?.matches ? "Dark" : "Light" : choice;
        refresh();
    };
    byId("edit-theme").addEventListener("change", updateTheme);
    systemTheme?.addEventListener("change", () => { if (project.themeChoice === "System") updateTheme(); });
    byId("insert-component").addEventListener("click", () => {
        if (busy || !previewState) return;
        if(!configurationPanel.valid){setStatus("Correct the configuration settings before inserting.",true);return;}
        if (previewState.kind === "ramp") {
            const { brand, theme } = previewState;
            const palette = { name: project.palette.name, brands: [{ name: brand.name, hex: brand.hex }] };
            setBusy(true);
            setStatus(`Inserting ${brand.name} ramp…`);
            parent.postMessage({ pluginMessage: { type: "insert-ramp", palette, brandKey: brand.key, theme,
                configuration:configurationPanel.value,createVariables: project.createVariables } }, "*");
            return;
        }
        const { role, theme } = previewState;
        setBusy(true);
        setStatus(`Inserting ${roleLabel(role)} example…`);
        parent.postMessage({ pluginMessage: { type: "insert-component", palette: { ...foundationInput(), semantics: roleAssignments() },
            roleToken: role.token, theme, exampleKind:previewState.exampleKind,
            configuration:configurationPanel.value,assetKey:configurationPanel.assetKey,createVariables: project.createVariables } }, "*");
    });
    byId("add-brand").addEventListener("click", () => {
        let name;
        do { name = `Brand ${nextBrand++}`; } while (project.palette.brands.some(brand => brand.name.trim().toLowerCase() === name.toLowerCase()));
        addBrand(name, "#3B82F6");
    });
    byId("add-semantic").addEventListener("click", () => {
        let name;
        do {name=`Role ${nextRole++}`}while(project.palette.semantics.some(role=>role.name===name));
        addRole(name);
    });
    byId("palette-name").addEventListener("input", () => {project.palette.name=byId("palette-name").value;refresh()});
    byId("palette-form").addEventListener("submit", event => {
        event.preventDefault();
        if (busy) return;
        try {
            const includeAdvancedGroups = project.palette.includeAdvancedGroups;
            const palette = buildGenerationPalette({ ...foundationInput(), semantics: roleAssignments(), includeAdvancedGroups });
            palette.includeAdvancedGroups = includeAdvancedGroups;
            setBusy(true);
            setStatus("Creating frames, swatches, and semantic colours…");
            // Figma forwards the pluginMessage payload to the main sandbox.
            parent.postMessage({ pluginMessage: {
                type: "create-palette", palette, createVariables: project.createVariables
            } }, "*");
        } catch (error) {
            setBusy(false);
            setStatus(error.message, true);
        }
    });
    window.onmessage = event => {
        if (event.data?.type === "component-role-inspect") {
            if(event.data.previewRevision!==previewRevision)return;
            if (!["initial", "focus", "click"].includes(event.data.interaction)) return;
            if (event.source !== byId("component-preview").contentWindow || previewState?.kind !== "component") return;
            const role = previewState.palette.semantics.find(role => role.token === event.data.token);
            if (!role || (previewState.exampleKind !== "site" && role.group !== previewState.role.group)) return;
            const component=getComponent(selectedComponentKind());
            if(component) {
                try {component.validate({role,config:project.configuration,assetKey:project.assetKey})}
                catch {return}
            }
            const recipe = componentRecipe(previewState.palette, role, theme, previewState.exampleKind === "site");
            byId("component-property").textContent = `${roleLabel(role)} · ${recipe.property}: ${theme === "Dark" ? role.hexDark : role.hex} · ${theme}`;
            if (event.data.interaction === "click" && !busy) {
                selectProjectRole(project,view,role.id,view.selection.exampleKind);
                previewState.role = role;
                for (const row of roles) row.container.dataset.selected = String(row.model.id === view.selection.roleId);
                byId("component-title").textContent = roleLabel(role);
                byId("component-css").textContent = recipe.learningCSS;
                byId("component-tailwind").textContent = recipe.tailwindCSS;
                byId("component-html").textContent = recipe.html;
            }
            return;
        }
        const message = event.data?.pluginMessage;
        if (message?.type === "progress") { setStatus(message.message); return; }
        if (message?.type !== "success" && message?.type !== "error") return;
        setBusy(false);
        setStatus([message.message, message.details].filter(Boolean).join(": "), message.type === "error");
    };
    renderBrandReferences();
    for (const brand of project.palette.brands) addBrand(brand.name,brand.hex,false,brand);
    for (const role of project.palette.semantics) {
        addRole(role.name,role.sources.Light,role.group,false,role.sources.Dark,role);
    }
    refresh();
});
