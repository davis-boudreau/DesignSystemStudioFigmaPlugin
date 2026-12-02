import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
await mkdir('dist', { recursive: true });
const [ui, css] = await Promise.all([
  build({ entryPoints: ['js/app.js'], bundle: true, write: false, format: 'iife', target: 'es2017', loader: { '.html': 'text', '.css': 'text' } }),
  readFile('css/studio.css', 'utf8'),
]);
const template = await readFile('ui.html', 'utf8');
const html = template
  .replace(/<link\s+rel="stylesheet"\s+href="\.\/css\/studio\.css">/, () => `<style>${css}</style>`)
  .replace(/<script\s+type="module"\s+src="\.\/js\/app\.js">\s*<\/script>/,
    () => `<script>${ui.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
if (html === template || /(?:src|href)="\.\//.test(html)) {
  throw new Error('UI assets were not fully inlined');
}
await writeFile('dist/ui.html', html);
await build({ entryPoints: ['js/code.js'], outfile: 'dist/code.js', bundle: true, format: 'iife', target: 'es2017' });
console.log('Built dist/code.js and dist/ui.html. Import manifest.json in Figma.');
