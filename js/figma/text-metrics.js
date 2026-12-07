/** Measure the selected font's zero glyph once per insertion/font/size. */
export function createTextMetrics() {
    const cache=new Map();
    return (characters,font,size,available) => {
        const key=`${font.family}/${font.style}/${size}`;
        if(!cache.has(key)) {
            const probe=figma.createText();
            try {
                probe.fontName=font;probe.fontSize=size;
                probe.textAutoResize="WIDTH_AND_HEIGHT";
                probe.characters="0";
                cache.set(key,probe.width);
            } finally {probe.remove()}
        }
        return Math.min(available,Math.max(1,characters*cache.get(key)));
    };
}
