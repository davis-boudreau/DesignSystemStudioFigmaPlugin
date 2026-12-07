import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { FONT_CATALOG } from '../js/font-catalog.js';

const base='assets/fonts';
const headers={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'};
async function get(url) {const response=await fetch(url,{headers,signal:AbortSignal.timeout(30000)});if(!response.ok)throw new Error(`${response.status}: ${url}`);return response;}
const commit=(await (await get('https://api.github.com/repos/google/fonts/commits/main')).json()).sha;
const manifest={version:1,upstreamCommit:commit,subsets:['latin','latin-ext'],families:[]};
for(const font of FONT_CATALOG) {
    const directory=`${base}/${font.id}`;await mkdir(directory,{recursive:true});
    const licenseURL=`https://raw.githubusercontent.com/google/fonts/${commit}/ofl/${font.id}/OFL.txt`;
    const license=await (await get(licenseURL)).text();
    if(!license.includes('SIL OPEN FONT LICENSE Version 1.1'))throw new Error(`Unexpected licence: ${font.family}`);
    const cssURL=`https://fonts.googleapis.com/css2?family=${encodeURIComponent(font.family).replaceAll('%20','+')}:wght@${font.weights.join(';')}&display=swap`;
    const css=await (await get(cssURL)).text();
    const faces=[];
    for(const match of css.matchAll(/\/\*\s*(latin(?:-ext)?)\s*\*\/\s*@font-face\s*\{([^}]+)\}/g)) {
        const [,subset,rule]=match,weight=Number(rule.match(/font-weight:\s*(\d+)/)?.[1]);
        const url=rule.match(/src:\s*url\(([^)]+\.woff2)\)/)?.[1];
        if(!font.weights.includes(weight) || !url)continue;
        let face=faces.find(face=>face.url===url);
        if(face){face.weights.push(weight);continue;}
        const bytes=Buffer.from(await (await get(url)).arrayBuffer());
        if(bytes.subarray(0,4).toString()!=='wOF2')throw new Error(`Invalid WOFF2: ${font.family}`);
        const filename=`${subset}-${weight}.woff2`;
        await writeFile(`${directory}/${filename}`,bytes);
        faces.push({subset,weights:[weight],file:`${font.id}/${filename}`,url,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,
            unicodeRange:rule.match(/unicode-range:\s*([^;]+);/)?.[1]});
    }
    if(!font.weights.every(weight=>faces.some(face=>face.subset==='latin' && face.weights.includes(weight))))throw new Error(`Missing Latin weights: ${font.family}`);
    await writeFile(`${directory}/OFL.txt`,license);
    manifest.families.push({...font,licenseURL,cssURL,faces});
    console.log(`${font.family}: ${faces.length} font files, OFL verified`);
}
await writeFile(`${base}/manifest.json`,JSON.stringify(manifest,null,2)+'\n');
console.log(`Saved ${manifest.families.length} families to ${base}.`);
