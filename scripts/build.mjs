import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
process.chdir(root);

// Figma loads a standalone sandbox script and a self-contained iframe.
const bundle = { absWorkingDir: root, bundle: true, write: false, format: 'iife', target: 'es2017' };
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
const html = template
  .replace(stylesheet, () => `<style>${css}</style>`)
  .replace(script, () => `<script>${ui.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
if (/(?:src|href)="\.\//.test(html)) throw new Error('UI assets were not fully inlined.');

await mkdir('dist', { recursive: true });
await Promise.all([
  writeFile('dist/code.js', main.outputFiles[0].contents),
  writeFile('dist/ui.html', html)
]);
console.log('Built dist/code.js and dist/ui.html. Import manifest.json in Figma.');
