// Copy this file to js/components/badge.js. It uses only supported model fields.
// Import BADGE_FIELDS into configuration-fields.js and spread it into the list.
// Import BADGE_COMPONENT into components/index.js and add it to COMPONENTS.
// Add a configuration:badge marker and preview-badge button inside ui.html.
// Optional node.layout declares direction (row/column), sizing (fill/fixed/hug),
// fixed width and textAlign. nativeLayout is resolved automatically afterwards.
// Keep root id "card" for the common responsive preview frame.

export const BADGE_FIELDS = [
    {group:"badge",key:"radius",panel:"badge",label:"Badge radius (px)",type:"number",default:8,min:0,max:32,step:1}
];

export const BADGE_COMPONENT = {
    id:"badge", label:"Badge", sectionLabel:"Components → Badge", family:"surface",
    settingsGroup:"badge", previewButton:"preview-badge",
    selectedRole: () => "Surface",
    title: () => "Badge",
    validate({role}) {
        if (role.name !== "Surface") throw new Error("Choose Surface for the badge example.");
    },
    build({colors,theme,config}) {
        return {
            tree: {id:"card",tag:"article",text:"",attributes:{},children:[
                {id:"badge-label",tag:"span",text:"New collection",attributes:{},children:[]}
            ]},
            styles: {card:{background:colors.color("Surface",theme),color:colors.color("Text",theme),
                border:colors.color("Border",theme),borderWidth:1,borderStyle:"solid",
                radius:config.badge.radius,padding:8}},
            target:"card",property:"background-color"
        };
    }
};
