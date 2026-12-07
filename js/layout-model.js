import { MOBILE_WIDTH } from "./limits.js";

/**
 * @typedef {Object} ComponentLayout
 * @property {"row"|"column"} direction
 * @property {"fill"|"fixed"|"hug"} sizing
 * @property {number} [width] Fixed width in pixels.
 * @property {number} [minWidth] Minimum width for a hug container.
 * @property {boolean} [hidden] Hidden in the fixed native snapshot only.
 * @property {"LEFT"|"CENTER"|"RIGHT"} [textAlign]
 * @property {number} [maxTextCh] Text reading measure, using the selected font's zero glyph.
 * @property {{min:number,max:number,viewportRatio:number}} [responsiveType]
 */

/**
 * @typedef {Object} ComponentNode
 * @property {string} id Stable selector within this model.
 * @property {string} tag
 * @property {string} text
 * @property {Object<string, string|number|boolean>} attributes
 * @property {ComponentNode[]} children
 * @property {Partial<ComponentLayout>} [layout] Authored layout declarations.
 * @property {ComponentLayout} [nativeLayout] Resolved snapshot consumed by Figma.
 */

/** Resolve structure into explicit layout once, before either renderer reads it. */
export function resolveLayoutModel(tree,styles) {
    const visit = part => {
        const attributes=part.attributes, declared=part.layout ?? {};
        const icon=attributes["data-asset-kind"]==="icon";
        const checkbox=part.tag==="input" && attributes.type==="checkbox";
        const choice=part.tag==="label" && part.children.some(child=>child.tag==="input" && child.attributes.type==="checkbox");
        const button=Boolean(attributes["data-button-state"] || attributes["data-asset-button"]);
        const row=["roles","choice"].includes(attributes["data-layout"]) || choice
            || (button && part.children.some(child=>child.attributes["data-asset-kind"]==="icon"));
        part.nativeLayout={direction:row ? "row" : "column",sizing:icon || checkbox ? "fixed" : "fill",
            ...(icon || checkbox ? {width:24} : {}),...(button ? {textAlign:"CENTER"} : {}),...declared};
        const measure=/^(\d+(?:\.\d+)?)ch$/.exec(styles[part.id]?.maxInlineSize ?? "");
        if(measure)part.nativeLayout.maxTextCh=Number(measure[1]);
        for(const child of part.children)visit(child);
        if(part.nativeLayout.sizing==="hug" && part.children.length && part.children.every(child=>child.nativeLayout.hidden))part.nativeLayout.hidden=true;
    };
    visit(tree);
    return tree;
}

/** Evaluate a CSS clamp-style font size for the documented 390px snapshot. */
export function responsiveFontSize(type,foundations,width=MOBILE_WIDTH) {
    const scale=foundations.fontSize/14*(foundations.typeRatio/1.2)**2;
    return Math.max(type.min*scale,Math.min(type.max*scale,width*type.viewportRatio));
}

/** Allocate generic row/column widths without interpreting component IDs. */
export function layoutWidths(part,styles,width) {
    const children=part.children.filter(child=>!child.nativeLayout.hidden);
    const style=styles[part.id] ?? {}, gap=style.gap ?? 8;
    const inner=Math.max(1,width-2*(style.paddingInline ?? style.padding ?? 0));
    const preferred=child=>{
        if(child.nativeLayout.sizing==="fixed")return child.nativeLayout.width;
        if(child.nativeLayout.sizing!=="hug")return null;
        const childStyle=styles[child.id] ?? {}, nested=child.children.filter(part=>!part.nativeLayout.hidden);
        const sizes=nested.map(part=>preferred(part) ?? 24);
        const content=child.nativeLayout.direction==="row" ? sizes.reduce((sum,size)=>sum+size,0)+Math.max(0,sizes.length-1)*(childStyle.gap ?? 8) : Math.max(0,...sizes);
        return Math.max(child.nativeLayout.minWidth ?? 1,content+2*(childStyle.paddingInline ?? childStyle.padding ?? 0));
    };
    const fixed=children.map(preferred);
    const text=part.text && part.nativeLayout.direction==="row" ? 1 : 0;
    const fills=fixed.filter(value=>value===null).length+text;
    const available=inner-fixed.reduce((sum,value)=>sum+(value ?? 0),0)-Math.max(0,children.length+text-1)*gap;
    const share=Math.max(1,available/Math.max(1,fills));
    return {inner,children,widths:children.map((child,index)=>Math.min(inner,fixed[index] ?? (part.nativeLayout.direction==="row" ? share : inner))),textWidth:text ? share : inner};
}
