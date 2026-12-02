import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { SITE_BRANDS, SITE_BRAND_REFERENCES } from '../js/theme-defaults.js';

const candidates = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean);
let executable;
for (const path of candidates) { try { await access(path); executable = path; break; } catch {} }
if (!executable) throw new Error('Set CHROME_PATH to a Chromium browser executable.');
const profile = resolve('.checks', `browser-${Date.now()}`);
await mkdir(profile, { recursive: true });
const browser = spawn(executable, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const sleep = ms => new Promise(done => setTimeout(done, ms));
let socket;
try {
    let port;
    for (let i = 0; i < 150; i++) {
        try { port = (await readFile(resolve(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; break; } catch { await sleep(100); }
    }
    assert.ok(port, 'Browser debug port available');
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
    await new Promise((done, reject) => { socket.addEventListener('open', done, { once: true }); socket.addEventListener('error', reject, { once: true }); });
    let nextId = 0;
    const pending = new Map(), exceptions = [];
    socket.addEventListener('message', event => {
        const message = JSON.parse(event.data);
        if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails);
        if (pending.has(message.id)) {
            const { done, reject } = pending.get(message.id); pending.delete(message.id);
            if (message.error) reject(new Error(JSON.stringify(message.error))); else done(message.result);
        }
    });
    const send = (method, params = {}) => new Promise((done, reject) => { const id = ++nextId; pending.set(id, { done, reject }); socket.send(JSON.stringify({ id, method, params })); });
    const evaluate = async expression => {
        const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
        if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
        return result.result.value;
    };
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1160, height: 820, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: pathToFileURL(resolve('dist/ui.html')).href });
    let ready = false;
    for (let i = 0; i < 150; i++) {
        ready = await evaluate("document.querySelectorAll('.semantic-card').length === 254");
        if (ready) break; await sleep(100);
    }
    assert.ok(ready, 'All role controls rendered');
    assert.equal(await evaluate("document.querySelector('#brand-list').children.length"), SITE_BRANDS.length);
    const accentReferences = SITE_BRAND_REFERENCES.filter(({ cssName }) => cssName.startsWith('--brand-accent-'));
    const visibleAccents = await evaluate(`Array.from(document.querySelectorAll('#brand-accents li'), item => ({
        hex: item.querySelector('code').textContent,
        visible: item.firstElementChild.getBoundingClientRect().height > 0
    }))`);
    assert.deepEqual(visibleAccents, accentReferences.map(({ hex }) => ({ hex, visible: true })));
    assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth"), true);
    await evaluate("window.previewReports=[]; addEventListener('message',event=>{if(event.data?.type==='sample-theme-ready') previewReports.push(event.data)}); document.querySelector('#edit-theme').dispatchEvent(new Event('change'))");
    for (let i = 0; i < 100; i++) { if (await evaluate('previewReports.length > 0')) break; await sleep(100); }
    assert.equal(await evaluate('previewReports.at(-1)?.background'), 'rgb(243, 246, 250)');
    await writeFile('.checks/preview-Light.png', Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    await evaluate("document.querySelector('#edit-theme').value='Dark'; document.querySelector('#edit-theme').dispatchEvent(new Event('change'))");
    for (let i = 0; i < 100; i++) { if (await evaluate("previewReports.at(-1)?.theme === 'Dark'")) break; await sleep(100); }
    assert.equal(await evaluate('previewReports.at(-1)?.background'), 'rgb(11, 20, 34)');
    assert.equal(await evaluate("document.querySelector('#edit-theme').closest('aside') !== null"), true);
    await evaluate("document.querySelector('#preview-page').value='advanced'; document.querySelector('#preview-page').dispatchEvent(new Event('change'))");
    for (let i = 0; i < 100; i++) { if (await evaluate("previewReports.at(-1)?.page === 'advanced'")) break; await sleep(100); }
    assert.equal(await evaluate('previewReports.at(-1)?.background'), 'rgb(11, 20, 34)');
    assert.match(await evaluate('previewReports.at(-1)?.title'), /Web Design Field Guide/);
    await writeFile('.checks/preview-Advanced.png', Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    await evaluate("document.querySelector('#preview-page').value='basic'; document.querySelector('#preview-page').dispatchEvent(new Event('change'))");
    for (let i = 0; i < 100; i++) { if (await evaluate("previewReports.at(-1)?.page === 'basic'")) break; await sleep(100); }
    assert.equal(await evaluate('previewReports.at(-1)?.theme'), 'Dark');
    await writeFile('.checks/preview-Dark.png', Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    assert.equal(await evaluate(`(() => {
        const card=[...document.querySelectorAll('.semantic-card')].find(card=>card.querySelector('input').value==='Primary action');
        card.closest('details').open=true; const button=card.querySelector('.role-ui-sample button'); button.click();
        return button.getAttribute('aria-expanded')==='true';
    })()`), true);
    assert.deepEqual(exceptions, [], 'No browser script exceptions');
    console.log(`Browser check passed: Basic/Advanced switching preserves the theme, preview toolbar, 254 roles, ${SITE_BRANDS.length} palette colors, interactive cards, and no horizontal overflow.`);
} finally {
    if (socket?.readyState === 1) socket.close();
    browser.kill();
}
