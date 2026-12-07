import { createButtonModel } from "./button.js";
import { createHeaderExample } from "./header.js";
import { createAssetExample } from "./asset.js";
import { buttonStates } from "../button-states.js";
import { STUDIO_ASSETS } from "../studio-assets.js";

// Ordinary definitions, shared by UI selection, model construction and Figma
// request validation. No discovery, framework or platform API is needed here.
export const COMPONENTS = [
    {
        id:"button", label:"Buttons", sectionLabel:"Components → Buttons", family:"action", settingsGroup:"button", previewButton:"preview-button",
        selectedRole: config => buttonStates(`${config.button.variant} action`).find(state=>state.state===config.button.state).background,
        title: config => `${config.button.variant} button · ${config.button.state}`,
        build: createButtonModel,
        validate({role,config}) {
            if (role.group !== `${config.button.variant} action`) throw new Error("Button role and variant must match.");
            const state = buttonStates(role.group).find(state=>state.state===config.button.state);
            if (![state.background,state.foreground,state.border].includes(role.name)) throw new Error("Button role and preview state must match.");
        }
    },
    {
        id:"header", label:"Header", sectionLabel:"Layouts → Header", family:"site", settingsGroup:"header", previewButton:"preview-header",
        selectedRole: () => "Header background", title: () => "Header",
        build: ({colors,theme}) => createHeaderExample(colors,theme),
        validate({role}) {
            if (role.name !== "Header background") throw new Error("Choose Header background for a header layout.");
        }
    },
    {
        id:"asset", label:"Images and icons", sectionLabel:"Assets", family:"site", previewButton:"preview-asset",
        selectedRole: () => "Surface", title: (_,assetKey) => STUDIO_ASSETS[assetKey].name,
        build: ({colors,theme,assetKey}) => createAssetExample(assetKey,colors,theme),
        validate({role,assetKey}) {
            if (!Object.prototype.hasOwnProperty.call(STUDIO_ASSETS,assetKey)) throw new Error("Choose an available asset before inserting.");
            if (role.name !== "Surface") throw new Error("Choose Surface for an asset preview.");
        }
    }
];

export const getComponent = id => COMPONENTS.find(component=>component.id === id);
export const componentForSettings = group => COMPONENTS.find(component=>component.settingsGroup && component.settingsGroup === group);
