import { readFile, writeFile, mkdir } from 'node:fs/promises';

// Preserve the supplied site's artwork and button behaviour without importing
// its hard-coded theme values over the Studio's current token assignments.
export async function extractPreviewAssets() {
    const html = await readFile('samples/site.html', 'utf8');
    const css = await readFile('samples/advanced-tokens.css', 'utf8');
    const image = html.match(/<img src="data:image\/svg\+xml;charset=utf-8,([^"]+)"/);
    const menu = html.match(/<svg class="menu-icon"[\s\S]*?<\/svg>/);
    const start = css.indexOf('.ds-button {');
    const end = css.indexOf('\n', css.indexOf('@media (forced-colors: active)', start));
    if (!image || !menu || start < 0 || end < 0) throw new Error('Reference preview assets could not be located.');
    const artwork = decodeURIComponent(image[1]);
    const menuSVG = menu[0].replace('class="menu-icon"', 'xmlns="http://www.w3.org/2000/svg"')
        .replace(/<path class="menu-close"[^>]*\/>/, '');
    await mkdir('samples/assets', { recursive: true });
    await Promise.all([
        writeFile('samples/assets/site-concept.svg', artwork),
        writeFile('js/reference-assets.js', '// Generated from the Basic artwork and Advanced button system by the build.\n' +
            `export const referenceArtwork = ${JSON.stringify(artwork)};\nexport const referenceMenu = ${JSON.stringify(menuSVG)};\nexport const referenceButtonCSS = ${JSON.stringify(css.slice(start,end))};\n`)
    ]);
}
