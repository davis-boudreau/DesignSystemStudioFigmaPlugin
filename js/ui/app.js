import { buildFoundation, buildGenerationPalette, resolvePalette } from "../palette-model.js";
import { MAX_SEMANTIC_ROLES, isAdvancedRole } from "../semantic-roles.js";
import { SITE_BRANDS, SITE_BRAND_REFERENCES, SITE_DEFAULTS, THEMES } from "../theme-defaults.js";
import { SampleColors, sampleContext, sampleSpec, sampleProperty, interactionSpec } from "../sample-spec.js";
import { mountSitePreview } from "./site-preview.js";

const brands = [], roles = [];
const roleGroups = new Map();
let busy = false;
let theme = "Light";
let previewState = null;
let foundation;
let foundationKey;
let updateSite = () => {};
const byId = id => document.getElementById(id);

function setStatus(message, error = false) {
    byId("status").textContent = message;
    byId("status").dataset.error = String(error);
}

function setBusy(value) {
    busy = value;
    byId("palette-fields").disabled = value;
    byId("create-palette").disabled = value;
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
    return {
        name: byId("palette-name").value,
        brands: brands.map(row => ({ name: row.name.value, hex: row.hex.value }))
    };
}

function roleAssignments() {
    return roles.map(row => ({
        name: row.name.value,
        sourceLight: row.sources.Light,
        sourceDark: row.sources.Dark,
        group: row.group,
        advanced: row.advanced
    }));
}

function renderRamp(root, brand) {
    root.replaceChildren();
    const ramp = element("div", "preview-ramp");
    for (const token of brand.ramp) {
        const item = element("div", "preview-shade");
        const swatch = element("div", "preview-swatch");
        swatch.style.background = token.hex;
        swatch.title = `${brand.name} ${token.step}: ${token.hex}`;
        const { r, g, b } = token.rgb;
        item.append(swatch,
            element("span", "shade-step", token.step === 500 ? "500 · Brand" : String(token.step)),
            element("span", "shade-hex", token.hex),
            element("span", "shade-value", `RGB ${r}, ${g}, ${b}`),
            element("span", "shade-value", token.oklchString),
            element("span", "shade-name", token.token));
        ramp.appendChild(item);
    }
    root.append(ramp, element("p", "hint", "500 preserves your brand color"));
}

function renderBrandAccents() {
    const list = byId("brand-accents");
    for (const { cssName, name, hex } of SITE_BRAND_REFERENCES) {
        if (!cssName.startsWith("--brand-accent-")) continue;
        const item = element("li", "brand-accent");
        const swatch = element("span", "brand-accent-swatch");
        swatch.style.backgroundColor = hex;
        swatch.setAttribute("aria-hidden", "true");
        item.append(swatch, element("span", "", name), element("code", "", hex));
        list.appendChild(item);
    }
}

function refresh() {
    for (const row of roles) {
        const included = !row.advanced || roleGroups.get(row.group).includeAdvanced.checked;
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
        brands.forEach((row, index) => {
            const brand = foundation.brands[index];
            if (row.renderedBrand === brand) return;
            renderRamp(row.preview, brand);
            row.renderedBrand = brand;
        });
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
            row.chip.setAttribute("aria-label", selected ? `${row.name.value}: ${selected.hex}` : "Unassigned color");
        }
        const complete = resolvePalette(foundation, roleAssignments());
        previewState = { palette: complete, theme };
        const colors = new SampleColors(complete.semantics);
        for (const row of roles) renderSample(row, colors.role(row.name.value.trim()), colors, theme);
        updateSite();
        const selected = roles.filter(row => !row.advanced || roleGroups.get(row.group).includeAdvanced.checked).length;
        if (!busy) setStatus(`${complete.brands.length} ramps · ${selected} of ${complete.semantics.length} roles selected for Figma`);
    } catch (error) {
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

function addBrand(name, hex, update = true) {
    if (brands.length >= 12) return setStatus("Use up to 12 brand colors.", true);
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
    const preview = element("div", "brand-ramp");
    const row = { container, name: nameInput, hex: hexInput, preview };
    picker.addEventListener("input", () => { hexInput.value = picker.value.toUpperCase(); refresh(); });
    hexInput.addEventListener("input", () => {
        if (/^#[0-9a-f]{6}$/i.test(hexInput.value)) picker.value = hexInput.value;
        if (row.renderedBrand?.hex !== hexInput.value.toUpperCase()) {
            preview.replaceChildren();
            row.renderedBrand = undefined;
        }
        refresh();
    });
    nameInput.addEventListener("input", refresh);
    controls.append(picker, nameInput, hexInput, removeButton("Remove brand color", () => {
        brands.splice(brands.indexOf(row), 1);
        container.remove();
        refresh();
    }));
    container.append(controls, preview);
    byId("brand-list").appendChild(container);
    brands.push(row);
    if (update) refresh();
}

function addRole(name, source = "", group = "Custom", update = true, darkSource = source) {
    if (roles.length >= MAX_SEMANTIC_ROLES) return setStatus(`Use up to ${MAX_SEMANTIC_ROLES} semantic roles.`, true);
    if (!roleGroups.has(group)) {
        const details = element("details", "role-group");
        const summary = element("summary", "", group);
        const list = element("div", "color-list");
        const advanced = element("details", "advanced-roles");
        const advancedSummary = element("summary", "", "Advanced roles");
        const advancedList = element("div", "color-list");
        const includeAdvanced = input("checkbox", "", `Include advanced roles for ${group}`);
        includeAdvanced.checked = false;
        includeAdvanced.addEventListener("change", refresh);
        const includeLabel = element("label", "checkbox advanced-generation");
        includeLabel.append(includeAdvanced, element("span", "", "Include advanced roles in Figma output"));
        advanced.open = false;
        advanced.append(advancedSummary, includeLabel, advancedList);
        details.append(summary, list, advanced);
        byId("semantic-list").appendChild(details);
        roleGroups.set(group, { details, list, summary, advanced, advancedList, advancedSummary, includeAdvanced });
    }
    const container = element("div", "semantic-card");
    const controls = element("div", "semantic-heading");
    const nameInput = input("text", name, "Semantic role name");
    nameInput.maxLength = 40;
    nameInput.required = true;
    const chip = element("span", "semantic-chip");
    const hex = element("span", "semantic-hex");
    const select = element("select");
    select.required = true;
    select.setAttribute("aria-label", "Source ramp shade");
    const sample = element("div", "role-ui-sample");
    const property = element("div", "sample-property");
    const row = { container, name: nameInput, select, chip, hex, sources: { Light: source, Dark: darkSource }, defaults: { Light: source, Dark: darkSource }, sample, property, group, advanced: isAdvancedRole({ name, group }) };
    for (const control of [nameInput, select]) control.addEventListener("invalid", () => {
        roleGroups.get(group).details.open = true;
        if (row.advanced) roleGroups.get(group).advanced.open = true;
    });
    select.addEventListener("change", () => { row.sources[theme] = select.value; refresh(); });
    nameInput.addEventListener("input", refresh);
    controls.append(chip, nameInput, hex, removeButton("Remove semantic role", () => {
        roles.splice(roles.indexOf(row), 1);
        container.remove();
        updateGroup(group);
        refresh();
    }));
    container.append(controls, select, sample, property);
    roleGroups.get(group)[row.advanced ? "advancedList" : "list"].appendChild(container);
    roles.push(row);
    updateGroup(group);
    if (group === "Custom") roleGroups.get(group).details.open = true;
    if (update) refresh();
}

function renderSample(row, role, colors, theme) {
    const spec = sampleSpec(role, colors, theme);
    const sample = row.sample;
    row.property.textContent = `CSS · ${sampleProperty(spec)}`;
    sample.replaceChildren();
    sample.style.background = spec.background.hex;
    sample.style.color = spec.foreground.hex;
    sample.style.borderColor = spec.border.hex;
    sample.style.opacity = spec.disabled ? ".55" : "1";
    const content = spec.kind === "input" ? input("text", "", spec.label)
        : spec.kind === "checkbox" ? input("checkbox", "", spec.label)
        : element("button", "", spec.label);
    content.disabled = spec.disabled;
    content.type = spec.kind === "checkbox" ? "checkbox" : spec.kind === "input" ? "text" : "button";
    content.style.background = spec.background.hex;
    content.style.color = spec.foreground.hex;
    content.style.borderColor = spec.border.hex;
    if (spec.kind === "input") {
        sample.append(element("div", "sample-label", spec.label));
        content.placeholder = "name@example.com";
    }
    if (spec.kind === "checkbox") {
        content.checked = spec.checked;
        content.indeterminate = spec.indeterminate;
    }
    if (spec.kind === "link") content.style.textDecoration = "underline";
    const apply = value => {
        content.style.background = value.background.hex;
        content.style.color = value.foreground.hex;
        content.style.borderColor = value.border.hex;
    };
    if (!spec.disabled) {
        content.addEventListener("pointerenter", () => apply(interactionSpec(role, colors, theme, "hover")));
        content.addEventListener("pointerleave", () => apply(spec));
        content.addEventListener("pointerdown", () => apply(interactionSpec(role, colors, theme, "active")));
        content.addEventListener("pointerup", () => apply(interactionSpec(role, colors, theme, "hover")));
        const focus = colors.role("Focus");
        const outline = focus?.name === "Focus" ? colors.color("Focus", theme).hex : spec.border.hex;
        content.addEventListener("focus", () => { content.style.outline = `3px solid ${outline}`; });
        content.addEventListener("blur", () => { content.style.outline = ""; });
    }
    content.addEventListener("click", () => {
        if (content.type === "button") {
            const expanded = content.getAttribute("aria-expanded") === "true";
            content.setAttribute("aria-expanded", String(!expanded));
            body.textContent = expanded ? spec.body : `${role.name}: ${theme === "Dark" ? role.hexDark : role.hex} — this sample follows your assigned color.`;
        }
    });
    const body = element("div", "", spec.body);
    if (spec.kind === "checkbox") {
        const label = element("label", "sample-checkbox");
        label.append(content, element("span", "", spec.label));
        sample.append(label, body);
    } else {
        if (spec.kind === "alert") {
            const icon = element("span", "sample-status-icon", "●");
            icon.style.color = spec.accent.hex;
            icon.setAttribute("aria-hidden", "true");
            sample.append(icon);
        }
        sample.append(content, body);
    }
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
    let nextBrand = 1, nextRole = 1;
    byId("edit-theme").value = "Light";
    byId("edit-theme").addEventListener("change", () => { theme = byId("edit-theme").value; refresh(); });
    byId("preview-page").value = "basic";
    updateSite = mountSitePreview(byId("site-preview"), () => previewState, byId("preview-page"));
    byId("add-brand").addEventListener("click", () => {
        let name;
        do { name = `Brand ${nextBrand++}`; } while (brands.some(row => row.name.value.trim().toLowerCase() === name.toLowerCase()));
        addBrand(name, "#3B82F6");
    });
    byId("add-semantic").addEventListener("click", () => addRole(`Role ${nextRole++}`));
    byId("palette-name").addEventListener("input", refresh);
    byId("palette-form").addEventListener("submit", event => {
        event.preventDefault();
        if (busy) return;
        try {
            const includeAdvancedGroups = [...roleGroups].filter(([, group]) => group.includeAdvanced.checked).map(([name]) => name);
            const palette = buildGenerationPalette({ ...foundationInput(), semantics: roleAssignments(), includeAdvancedGroups });
            palette.includeAdvancedGroups = includeAdvancedGroups;
            setBusy(true);
            setStatus("Creating frames, swatches, and semantic colours…");
            // Figma forwards the pluginMessage payload to the main sandbox.
            parent.postMessage({ pluginMessage: {
                type: "create-palette", palette, createVariables: byId("create-variables").checked
            } }, "*");
        } catch (error) {
            setBusy(false);
            setStatus(error.message, true);
        }
    });
    window.onmessage = event => {
        const message = event.data?.pluginMessage;
        if (message?.type === "progress") { setStatus(message.message); return; }
        if (message?.type !== "success" && message?.type !== "error") return;
        setBusy(false);
        setStatus([message.message, message.details].filter(Boolean).join(": "), message.type === "error");
    };
    renderBrandAccents();
    for (const [name, hex] of SITE_BRANDS) addBrand(name, hex, false);
    for (const role of SITE_DEFAULTS) {
        addRole(role.name, role.sourceLight, role.group, false, role.sourceDark);
    }
    refresh();
});
