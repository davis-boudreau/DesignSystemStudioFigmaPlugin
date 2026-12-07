import { renderConfigurationControls } from "../js/configuration-markup.js";
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extractPreviewAssets } from './extract-preview-assets.mjs';
import { buildFonts } from './build-fonts.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
process.chdir(root);
await extractPreviewAssets();
await buildFonts();

// Figma loads a standalone sandbox script and a self-contained iframe.
const bundle = { absWorkingDir: root, bundle: true, write: false, format: 'iife', target: 'es2017', loader: { '.html':'text', '.css':'text' } };
const [main, ui, css, template] = await Promise.all([
  build({ ...bundle, entryPoints: ['js/figma/code.js'] }),
  build({
    ...bundle,
    entryPoints: ['js/ui/app.js'],
    loader: { '.html': 'text', '.css': 'text' }
  }),
  readFile('css/studio.css', 'utf8'),
  readFile('ui.html', 'utf8')
]);

const stylesheet = /<link\s+rel="stylesheet"\s+href="\.\/css\/studio\.css">/;
const script = /<script\s+type="module"\s+src="\.\/js\/ui\/app\.js">\s*<\/script>/;
if (!stylesheet.test(template) || !script.test(template)) {
  throw new Error('UI template must reference the stylesheet and UI entry point.');
}
const html = renderConfigurationControls(template)
  .replace(stylesheet, () => `<style>${css}</style>`)
  .replace(script, () => `<script>${ui.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
if (/(?:src|href)="\.\//.test(html)) throw new Error('UI assets were not fully inlined.');

await mkdir('dist', { recursive: true });
await Promise.all([
  writeFile('dist/code.js', main.outputFiles[0].contents),
  writeFile('dist/ui.html', html)
]);
console.log('Built dist/code.js and dist/ui.html. Import manifest.json in Figma.');

// A standalone development copy of the mini site, sharing the same semantic tree.
const [{ buildPalette }, { SITE_BRANDS, SITE_DEFAULTS }, { componentRecipe, componentDocument }, siteCSS] = await Promise.all([
  import('../js/palette-model.js'), import('../js/theme-defaults.js'), import('../js/component-recipes.js'), readFile('samples/mobile-site.css','utf8')
]);
const palette = buildPalette({name:'Everyday Studio', brands:SITE_BRANDS.map(([name,hex])=>({name,hex})), semantics:SITE_DEFAULTS});
const siteRecipe = componentRecipe(palette,palette.semantics.find(role=>role.name==='Surface'),'Light',{site:true,siteCSS});
const siteHTML = componentDocument(siteRecipe).replace(/<style>[\s\S]*?<\/style>/, '<link rel="stylesheet" href="../assets/fonts/fonts.css"><link rel="stylesheet" href="mobile-site-tokens.css"><link rel="stylesheet" href="mobile-site.css">');
await Promise.all([writeFile('samples/mobile-site.html',siteHTML),writeFile('samples/mobile-site-tokens.css',siteRecipe.siteBaseCSS + '\n' + siteRecipe.buttonCSS)]);
