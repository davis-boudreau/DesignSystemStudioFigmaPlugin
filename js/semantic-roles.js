// Editable starter roles. Shade defaults are suggestions, not contrast guarantees.
export const MAX_SEMANTIC_ROLES = 512;

const group = (name, entries) => entries.map(([role, step]) => ({ name: role, step, group: name }));
const actions = ["Primary", "Secondary", "Accent", "Destructive", "Success", "Warning", "Outline", "Text"];

const roles = [
    ...group("Surfaces", [
        ["Background", 50], ["Surface", 50], ["Surface muted", 100], ["Surface raised", 50],
        ["Surface overlay", 50], ["Surface inverse", 900], ["Surface hover", 100],
        ["Surface active", 200], ["Surface selected", 100], ["Surface disabled", 100],
        ["Header background", 50], ["Main background", 50], ["Footer background", 50]
    ]),
    ...group("Text", [
        ["Text", 900], ["Text muted", 700], ["Text subtle", 600], ["Text inverse", 50],
        ["Text disabled", 400], ["Text selected", 900], ["Placeholder", 500], ["Heading", 950]
    ]),
    ...group("Borders and focus", [
        ["Border", 200], ["Border subtle", 100], ["Border strong", 500],
        ["Border hover", 400], ["Border active", 600], ["Border focus", 500],
        ["Border selected", 600], ["Border disabled", 100], ["Border inverse", 700],
        ["Focus", 400], ["Focus ring inner", 50], ["Focus ring outer", 600], ["Divider", 200]
    ]),
    ...actions.flatMap(action => {
        const label = action === "Text" ? "Text action" : action;
        return group(`${action} action`, [
        [`${action} action`, action === "Outline" || action === "Text" ? 50 : 500],
        [`${label} hover`, 600], [`${label} active`, 700], [`${label} focus`, 500],
        [`${label} selected`, 700], [`${label} disabled`, 200],
        [`On ${action.toLowerCase()}`, action === "Outline" || action === "Text" ? 700 : 50],
        [`On ${action.toLowerCase()} hover`, 50], [`On ${action.toLowerCase()} active`, 50],
        [`On ${action.toLowerCase()} focus`, 50], [`On ${action.toLowerCase()} selected`, 50],
        [`On ${action.toLowerCase()} disabled`, 400],
        [`${action} action border`, 500], [`${action} hover border`, 600],
        [`${action} active border`, 700], [`${action} focus border`, 500],
        [`${action} selected border`, 700], [`${action} disabled border`, 200]
    ]); }),
    ...group("Links", [
        ["Link", 600], ["Link hover", 700], ["Link active", 800],
        ["Link focus", 600], ["Link visited", 700], ["Link disabled", 400]
    ]),
    ...group("Form controls", [
        ["Control background", 50], ["Control hover background", 100], ["Control active background", 100],
        ["Control focus background", 50], ["Control disabled background", 100], ["Control readonly background", 100],
        ["Control text", 900], ["Control disabled text", 400], ["Control readonly text", 700],
        ["Control placeholder", 500], ["Control label", 900], ["Control helper text", 700],
        ["Control border", 300], ["Control hover border", 400], ["Control active border", 600],
        ["Control focus border", 500], ["Control disabled border", 200], ["Control readonly border", 200],
        ["Control invalid background", 50], ["Control invalid border", 600], ["Control invalid text", 700],
        ["Control valid background", 50], ["Control valid border", 600], ["Control valid text", 700],
        ["Control required indicator", 600], ["Control caret", 700]
    ]),
    ...group("Selection", [
        ["Selection background", 100], ["Selection text", 900], ["Selection border", 600],
        ["Checked background", 600], ["Checked mark", 50], ["Checked border", 600],
        ["Checked hover background", 700], ["Checked active background", 800],
        ["Checked disabled background", 200], ["Checked disabled mark", 400],
        ["Indeterminate background", 600], ["Indeterminate mark", 50],
        ["Unchecked background", 50], ["Unchecked border", 400],
        ["Unchecked hover border", 600], ["Unchecked disabled border", 200]
    ]),
    ...["Success", "Warning", "Danger", "Info"].flatMap(status => group("Feedback", [
        [`${status} background`, 50], [`${status} surface`, 100], [`${status} text`, 800],
        [`${status} border`, 400], [`${status} icon`, 600], [`${status} emphasis`, 600],
        [`On ${status.toLowerCase()} emphasis`, 50]
    ]))
];

// Core colors and foreground/background pairs come first, followed by states.
const priorities = new Map([
    ["Surfaces", ["Background", "Surface", "Surface muted", "Surface raised", "Header background", "Main background", "Footer background", "Surface overlay", "Surface inverse", "Surface hover", "Surface active", "Surface selected", "Surface disabled"]],
    ["Text", ["Text", "Heading", "Text muted", "Text subtle", "Text inverse", "Placeholder", "Text selected", "Text disabled"]],
    ["Borders and focus", ["Border", "Focus", "Border strong", "Border subtle", "Divider", "Border focus", "Focus ring outer", "Focus ring inner", "Border hover", "Border active", "Border selected", "Border inverse", "Border disabled"]],
    ["Links", ["Link", "Link hover", "Link focus", "Link active", "Link visited", "Link disabled"]],
    ["Form controls", ["Control label", "Control background", "Control text", "Control border", "Control placeholder", "Control helper text", "Control required indicator", "Control caret", "Control focus background", "Control focus border", "Control invalid background", "Control invalid text", "Control invalid border", "Control hover background", "Control hover border", "Control active background", "Control active border", "Control valid background", "Control valid text", "Control valid border", "Control readonly background", "Control readonly text", "Control readonly border", "Control disabled background", "Control disabled text", "Control disabled border"]],
    ["Selection", ["Checked background", "Checked mark", "Checked border", "Unchecked background", "Unchecked border", "Selection background", "Selection text", "Selection border", "Indeterminate background", "Indeterminate mark", "Checked hover background", "Checked active background", "Unchecked hover border", "Checked disabled background", "Checked disabled mark", "Unchecked disabled border"]],
    ["Feedback", ["Danger", "Warning", "Success", "Info"].flatMap(status => ["background", "text", "border", "icon", "emphasis", "on-emphasis", "surface"].map(part => part === "on-emphasis" ? `On ${status.toLowerCase()} emphasis` : `${status} ${part}`))]
]);

for (const action of actions) {
    const label = action === "Text" ? "Text action" : action;
    const foreground = `On ${action.toLowerCase()}`;
    priorities.set(`${action} action`, [
        `${action} action`, foreground, `${action} action border`,
        ...["hover", "focus", "active", "selected", "disabled"].flatMap(state => [
            `${label} ${state}`, `${foreground} ${state}`, `${action} ${state} border`
        ])
    ]);
}

export function orderSemanticRoles(values) {
    const groups = new Map();
    for (const role of values) {
        if (!groups.has(role.group)) groups.set(role.group, []);
        groups.get(role.group).push(role);
    }
    return [...groups].flatMap(([group, entries]) => {
        const order = priorities.get(group) ?? [];
        const rank = role => { const index = order.indexOf(role.name); return index < 0 ? Infinity : index; };
        return entries.slice().sort((a, b) => rank(a) - rank(b));
    });
}

export const SEMANTIC_ROLES = orderSemanticRoles(roles);

const essential = new Map([
    ["Surfaces", ["Background", "Surface", "Surface muted", "Surface raised", "Header background", "Main background", "Footer background"]],
    ["Text", ["Text", "Heading", "Text muted", "Text subtle", "Placeholder"]],
    ["Borders and focus", ["Border", "Focus", "Border strong", "Border subtle", "Divider"]],
    ["Links", ["Link", "Link hover", "Link focus", "Link active"]],
    ["Form controls", priorities.get("Form controls").slice(0, 13)],
    ["Selection", priorities.get("Selection").slice(0, 8)],
    ["Feedback", ["Danger", "Warning", "Success", "Info"].flatMap(status => ["background", "text", "border"].map(part => `${status} ${part}`))]
]);
for (const action of actions) {
    const label = action === "Text" ? "Text action" : action;
    essential.set(`${action} action`, [
        `${action} action`, `On ${action.toLowerCase()}`, `${action} action border`,
        ...["hover", "focus", "active"].flatMap(state => [`${label} ${state}`, `On ${action.toLowerCase()} ${state}`])
    ]);
}

const catalogNames = new Set(SEMANTIC_ROLES.map(role => `${role.group}:${role.name}`));
export function isAdvancedRole(role) {
    // Keep custom/renamed roles visible instead of guessing their importance.
    return catalogNames.has(`${role.group}:${role.name}`) && !essential.get(role.group)?.includes(role.name);
}
