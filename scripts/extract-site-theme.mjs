import { readFile, writeFile } from 'node:fs/promises';

// Preserve the supplied stylesheet as the source for its literal color defaults.
const css = await readFile(new URL('../samples/tokens.css', import.meta.url), 'utf8');
const themes = { Light: {}, Dark: {} };
for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = match[1].replace(/\/\*[\s\S]*?\*\//g, '').trim();
    const theme = selector === ':root' ? 'Light' : selector === '[data-theme="dark"]' ? 'Dark' : null;
    if (!theme) continue;
    for (const color of match[2].matchAll(/--([a-z0-9-]+)\s*:\s*(#[a-f0-9]{6})\s*;/gi)) {
        themes[theme][color[1]] = color[2].toUpperCase();
    }
}
await writeFile(new URL('../js/site-theme.json', import.meta.url), JSON.stringify(themes, null, 2) + '\n');
