import { BUTTON_VARIANTS, BUTTON_SIZES } from "./components/button.js";
import { BUTTON_STATES } from "./button-states.js";
import { FONT_CATALOG } from "./font-catalog.js";
import { STUDIO_ASSETS } from "./studio-assets.js";

const choices = values => values.map(value => [value, value]);
const fonts = choices(FONT_CATALOG.map(font => font.family));
const icons = Object.entries(STUDIO_ASSETS).filter(([,asset]) => asset.kind === "icon").map(([key,asset]) => [key,asset.name]);

// Each field supplies its default, HTML control, and platform-independent bounds.
// panel controls placement in ui.html; group/key identify the saved setting.
export const CONFIGURATION_FIELDS = [
    {group:"foundations",key:"fontFamily",panel:"typography",label:"Body font",type:"select",default:"Inter",choices:fonts,special:"body-font",error:"Choose a font from the open-source font catalogue."},
    {group:"foundations",key:"headingFamily",panel:"typography",label:"Heading font",type:"select",default:"inherit",choices:[["inherit","Use body font"],...fonts],special:"heading-font",error:"Choose a supported heading font."},
    {group:"foundations",key:"fontSize",panel:"typography",label:"Body size (px)",type:"number",default:14,min:12,max:20,step:1},
    {group:"foundations",key:"typeRatio",panel:"typography",label:"Type scale ratio",type:"number",default:1.2,min:1,max:1.6,step:.001},
    {group:"foundations",key:"lineHeight",panel:"typography",label:"Body line height",type:"number",default:1.5,min:1.2,max:2,step:.1},
    {group:"foundations",key:"headingLeading",panel:"typography",label:"Heading line height",type:"number",default:1.18,min:1,max:1.6,step:.01},
    {group:"foundations",key:"bodyTracking",panel:"typography",label:"Body letter spacing (em)",type:"number",default:0,min:-.02,max:.1,step:.005},
    {group:"foundations",key:"headingTracking",panel:"typography",label:"Heading letter spacing (em)",type:"number",default:-.02,min:-.08,max:.1,step:.005},
    {group:"foundations",key:"headingWeight",panel:"typography",label:"Heading weight",type:"select",default:700,choices:[[400,"Regular · 400"],[700,"Bold · 700"]],special:"heading-weight",error:"Choose Regular or Bold for headings."},
    {group:"foundations",key:"readingMeasure",panel:"typography",label:"Reading width (characters)",type:"number",default:65,min:45,max:90,step:1},
    {group:"foundations",key:"spacing",panel:"spacing",label:"Spacing unit (px)",type:"number",default:4,min:2,max:8,step:1},
    {group:"button",key:"variant",panel:"button",label:"Variant",type:"select",default:"Primary",choices:choices(BUTTON_VARIANTS)},
    {group:"button",key:"size",panel:"button",label:"Size",type:"select",default:"md",choices:Object.keys(BUTTON_SIZES).map(key=>[key,{sm:"Small",md:"Medium",lg:"Large"}[key]])},
    {group:"button",key:"radius",panel:"button",label:"Radius (px)",type:"number",default:8,min:0,max:32,step:1},
    {group:"button",key:"paddingX",panel:"button",label:"Horizontal padding (px)",type:"number",default:16,min:4,max:32,step:1},
    {group:"button",key:"paddingY",panel:"button",label:"Vertical padding (px)",type:"number",default:8,min:4,max:24,step:1},
    {group:"button",key:"icon",panel:"button",label:"Icon",type:"select",default:"none",choices:[["none","No icon"],...icons],error:"Choose an available button icon."},
    {group:"button",key:"state",panel:"button",label:"Preview state",type:"select",default:"default",choices:BUTTON_STATES.map(state=>[state,state[0].toUpperCase()+state.slice(1)])},
    {group:"header",key:"brand",panel:"header",label:"Brand name",type:"text",default:"EVERYDAY / STUDIO",maxLength:80},
    {group:"header",key:"tagline",panel:"header",label:"Tagline",type:"text",default:"Fewer things. Better choices.",maxLength:80},
    {group:"header",key:"breakpoint",panel:"header",label:"Inline navigation from (px)",type:"number",default:350,min:280,max:1200,step:1},
    {group:"header",key:"showNavigation",panel:"header",label:"Show navigation",type:"checkbox",default:true},
    {group:"header",key:"showMenu",panel:"header",label:"Collapse navigation on small screens",type:"checkbox",default:true},
    {group:"header",key:"showBag",panel:"header",label:"Show shopping bag",type:"checkbox",default:true}
];

export const configurationFieldId = field => `${field.group === "foundations" ? "foundation" : field.group}-${field.key}`;

export function configurationDefaults() {
    const result = {};
    for (const field of CONFIGURATION_FIELDS) {
        result[field.group] ??= {};
        result[field.group][field.key] = field.default;
    }
    return result;
}
