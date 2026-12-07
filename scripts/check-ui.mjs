import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { SITE_BRANDS, SITE_BRAND_REFERENCES, SITE_DEFAULTS, defaultColor } from '../js/theme-defaults.js';
import { buttonStates } from '../js/button-states.js';
import { FONT_CATALOG } from '../js/font-catalog.js';
import { compile } from '@tailwindcss/node';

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
    const pending = new Map(), exceptions = [],externalRequests=[];
    socket.addEventListener('message', event => {
        const message = JSON.parse(event.data);
        if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails);
        if(message.method==='Network.requestWillBeSent' && /^https?:/.test(message.params.request.url))externalRequests.push(message.params.request.url);
        if (pending.has(message.id)) {
            const { done, reject } = pending.get(message.id); pending.delete(message.id);
            if (message.error) reject(new Error(JSON.stringify(message.error))); else done(message.result);
        }
    });
    const send = (method, params = {}, sessionId) => new Promise((done, reject) => { const id = ++nextId; pending.set(id, { done, reject }); socket.send(JSON.stringify({ id, method, params, sessionId })); });
    const evaluate = async expression => {
        const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
        if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
        return result.result.value;
    };
    await send('Page.enable'); await send('Runtime.enable');await send('Network.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1160, height: 820, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: pathToFileURL(resolve('dist/ui.html')).href });
    let ready = false;
    for (let i = 0; i < 150; i++) {
        ready = await evaluate("document.querySelectorAll('.semantic-card').length === 254");
        if (ready) break; await sleep(100);
    }
    assert.ok(ready, 'All role controls rendered');
    assert.equal(await evaluate("document.querySelector('#brand-list').children.length"), SITE_BRANDS.length);
    assert.equal(await evaluate("document.querySelector('#brand-group').open"), false);
    assert.equal(await evaluate("document.querySelector('#brand-count').textContent"), '(12/24)');
    assert.equal(await evaluate("document.querySelectorAll('.brand-ramp-disclosure').length"), 0);
    assert.equal(await evaluate("document.querySelectorAll('.section-guide').length"), 15);
    assert.equal(await evaluate("document.querySelector('#add-brand').disabled"), false);
    const brandReferences = [{ name: SITE_BRANDS[0][0], hex: SITE_BRANDS[0][1] }, ...SITE_BRAND_REFERENCES];
    const visibleReferences = await evaluate(`Array.from(document.querySelectorAll('#brand-accents li'), item => ({
        name: item.children[1].textContent,
        hex: item.querySelector('code').textContent,
        visible: item.firstElementChild.getBoundingClientRect().height > 0
    }))`);
    assert.deepEqual(visibleReferences, brandReferences.map(({ name, hex }) => ({ name, hex, visible: true })));
    assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth"), true);
    assert.equal(await evaluate("document.querySelector('#preview-page') === null"), true);
    assert.equal(await evaluate("document.querySelectorAll('.role-shades').length"), 254);
    assert.equal(await evaluate("document.querySelectorAll('.role-shades[open]').length"), 0);
    await evaluate("document.querySelector('#add-brand').click()");
    assert.equal(await evaluate("document.querySelector('#brand-list').children.length"), 13);
    assert.equal(await evaluate("document.querySelector('#brand-group').open"), true);
    assert.equal(await evaluate("document.querySelector('#brand-count').textContent"), '(13/24)');

    const selectRole = async name => evaluate(`(() => {
        const input = [...document.querySelectorAll('.semantic-heading input')].find(input => input.value === ${JSON.stringify(name)});
        for (let parent = input.parentElement; parent; parent = parent.parentElement) if (parent.tagName === 'DETAILS') parent.open = true;
        input.click(); input.scrollIntoView({block:'center'});
        return document.querySelector('#component-title').textContent;
    })()`);
    const frameSessions = new Map();
    const preview = async (title, expression) => {
        for (let i = 0; i < 80; i++) {
            try {
                const targets = await send('Target.getTargets');
                const target = targets.targetInfos.find(target => target.type === 'iframe');
                if (target) {
                    if (!frameSessions.has(target.targetId)) {
                        const { sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true });
                        frameSessions.set(target.targetId, sessionId);
                        await send('Runtime.enable', {}, sessionId);
                        await send('Network.enable',{},sessionId);
                    }
                    const result = await send('Runtime.evaluate', {
                        expression: `document.title === ${JSON.stringify(title)} && (${expression})`, returnByValue: true, userGesture:true,awaitPromise:true }, frameSessions.get(target.targetId));
                    if (result.result?.value) return result.result.value;
                }
            } catch {}
            await sleep(100);
        }
        assert.fail('Component preview not ready: ' + title);
    };
    const groups = [...new Set(SITE_DEFAULTS.map(role => role.group))];
    assert.equal(groups.length, 15);
    for (const group of groups) {
        const role = SITE_DEFAULTS.find(role => role.group === group);
        assert.equal(await selectRole(role.name), role.name);
        assert.equal(await evaluate("document.querySelector('.semantic-card[data-selected=true] input').value"), role.name);
    }
    const clickBrand = async name => {
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1000, y: 150 });
        const previous = await evaluate("document.querySelector('#component-title').textContent");
        const bounds = await evaluate(`(() => {
            const input = [...document.querySelectorAll('input[aria-label="Brand name"]')].find(input => input.value === ${JSON.stringify(name)});
            input.scrollIntoView({block:'center'}); const rect=input.getBoundingClientRect();
            return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
        })()`);
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...bounds });
        assert.equal(await evaluate("document.querySelector('#component-title').textContent"), previous, 'hovering a colour name leaves the preview unchanged');
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...bounds });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...bounds });
        assert.equal(await evaluate("document.querySelector('#component-title').textContent"), name);
    };
    for (const [name, hex] of SITE_BRANDS) {
        await clickBrand(name);
        const ramp = await preview(name, `({ steps: [...document.querySelectorAll('.ramp-step strong')].map(element=>element.textContent),
            original: document.querySelectorAll('.ramp-step')[5].querySelector('span').textContent,
            overview: document.querySelectorAll('.ramp-overview small').length })`);
        assert.deepEqual(ramp, { steps: ['50','100','200','300','400','500 · Original','600','700','800','900','950'], original: hex, overview: 11 });
    }
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1000, y: 150 });
    assert.equal(await evaluate("document.querySelector('#component-title').textContent"), SITE_BRANDS.at(-1)[0], 'click selection persists on the way to insertion');
    await clickBrand('Neutrals');
    await evaluate(`(() => {
        const card=document.querySelector('#brand-list .brand-card'); const hex=card.querySelector('input[aria-label="Brand HEX color"]');
        hex.value='#123456'; hex.dispatchEvent(new Event('input'));
        const name=card.querySelector('input[aria-label="Brand name"]'); name.value='Stone'; name.dispatchEvent(new Event('input'));
    })()`);
    assert.equal(await preview('Stone', "document.querySelectorAll('.ramp-step')[5].querySelector('span').textContent"), '#123456');
    await evaluate("window.rampRequests=[]; addEventListener('message',event=>{if(event.data?.pluginMessage)rampRequests.push(event.data.pluginMessage)}); document.querySelector('#insert-component').click(); document.querySelector('#insert-component').click()");
    for (let i=0;i<30;i++) { if (await evaluate('rampRequests.length > 0')) break; await sleep(100); }
    assert.equal(await evaluate('rampRequests.length'), 1);
    assert.equal(await evaluate('rampRequests[0].type'), 'insert-ramp');
    assert.deepEqual(await evaluate('rampRequests[0].palette.brands'), [{name:'Stone',hex:'#123456'}]);
    assert.equal(await evaluate('rampRequests[0].brandKey'), 'stone');
    await evaluate("window.postMessage({pluginMessage:{type:'success',message:'Inserted Stone ramp'}},'*')");
    for (let i=0;i<30;i++) { if (await evaluate("!document.querySelector('#palette-fields').disabled")) break; await sleep(100); }
    await sleep(200);
    await writeFile('.checks/brand-ramp-preview.png', Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    assert.equal(await selectRole('Control background'), 'Control background');
    assert.equal(await preview('Control background', "!!document.querySelector('form input[type=email]')"), true);
    assert.equal(await preview('Control background', "getComputedStyle(document.querySelector('.part-field')).backgroundColor"), 'rgb(255, 255, 255)');
    assert.deepEqual(await preview('Control background', `(() => {
        const field = document.querySelector('.part-field'); field.value = 'reader@example.com';
        return { value: field.value, prevented: !document.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })) };
    })()`), { value: 'reader@example.com', prevented: true });
    await sleep(200); // Allow the out-of-process frame to paint before capture.
    await writeFile('.checks/component-form-Light.png', Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    await evaluate("document.querySelector('#edit-theme').value='Dark'; document.querySelector('#edit-theme').dispatchEvent(new Event('change'))");
    assert.equal(await preview('Control background', "getComputedStyle(document.querySelector('.part-field')).backgroundColor"), 'rgb(21, 34, 54)');
    await sleep(200);
    await writeFile('.checks/component-form-Dark.png', Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await evaluate("document.querySelector('#edit-theme').value='System'; document.querySelector('#edit-theme').dispatchEvent(new Event('change'))");
    assert.equal(await preview('Control background', "getComputedStyle(document.querySelector('.part-field')).backgroundColor"), 'rgb(255, 255, 255)');
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
    for(let i=0;i<80;i++) { if (await evaluate("document.querySelector('#component-context').textContent.endsWith('Dark')")) break; await sleep(100); }
    assert.equal(await evaluate("document.querySelector('#component-context').textContent.endsWith('Dark')"), true);
    assert.equal(await preview('Control background', "getComputedStyle(document.querySelector('.part-field')).backgroundColor"), 'rgb(21, 34, 54)');
    for (const [name, selector] of [['Primary action','.part-action'], ['Danger background','.part-notice'], ['Checked background','.part-check'], ['Link','.part-link']]) {
        assert.equal(await selectRole(name), name);
        assert.equal(await preview(name, `!!document.querySelector('${selector}')`), true);
    }
    const actionGroups = [...new Set(SITE_DEFAULTS.filter(role=>role.group.endsWith(' action')).map(role=>role.group))];
    assert.equal(actionGroups.length, 8);
    for (const group of actionGroups) for (const theme of ['Light','Dark']) {
        await selectRole(group);
        await evaluate(`document.querySelector('#edit-theme').value=${JSON.stringify(theme)}; document.querySelector('#edit-theme').dispatchEvent(new Event('change'))`);
        const actual = await preview(group, `(() => {
            const hex=value=>'#'+value.match(/\\d+/g).slice(0,3).map(value=>Number(value).toString(16).padStart(2,'0')).join('').toUpperCase();
            return { roles:document.querySelectorAll('[data-button-role]').length,
                states:[...document.querySelectorAll('[data-button-state]')].map(button=>({state:button.dataset.buttonState,disabled:button.disabled,
                    background:hex(getComputedStyle(button).backgroundColor),color:hex(getComputedStyle(button).color),border:hex(getComputedStyle(button).borderTopColor)})) };
        })()`);
        assert.deepEqual(actual, { roles:18, states:buttonStates(group).map(state=>({state:state.state,disabled:state.state==='disabled',
            background:defaultColor(SITE_DEFAULTS.find(role=>role.name===state.background),theme),
            color:defaultColor(SITE_DEFAULTS.find(role=>role.name===state.foreground),theme),
            border:defaultColor(SITE_DEFAULTS.find(role=>role.name===state.border),theme)})) });
        const lesson = await evaluate("document.querySelector('#component-css').textContent");
        const applied = await preview(group, `(() => {
            const stylesheet=document.createElement('style');stylesheet.textContent=${JSON.stringify(lesson)};document.head.append(stylesheet);
            const button=document.querySelector('[data-button-state=default]'),style=getComputedStyle(button);
            const hex=value=>'#'+value.match(/\\d+/g).slice(0,3).map(value=>Number(value).toString(16).padStart(2,'0')).join('').toUpperCase();
            return {background:hex(style.backgroundColor),color:hex(style.color),border:hex(style.borderTopColor)};
        })()`);
        assert.deepEqual(applied, {background:actual.states[0].background,color:actual.states[0].color,border:actual.states[0].border}, 'website-named lesson preserves preview colours');
    }
    await selectRole('Primary action');
    for (const [control, role] of [['background-disabled','Primary disabled'],['foreground-disabled','On primary disabled'],['border-disabled','Primary disabled border']]) {
        const previous = await evaluate("document.querySelector('#component-title').textContent");
        await preview(previous, `(document.querySelector('.part-${control}').click(),true)`);
        for(let i=0;i<30;i++){if(await evaluate(`document.querySelector('#component-title').textContent===${JSON.stringify(role)}`))break;await sleep(100)}
        assert.equal(await evaluate("document.querySelector('#component-title').textContent"), role);
        assert.deepEqual(await preview(role, `({active:document.querySelector('[data-active-role]').dataset.activeRole,tag:document.querySelector('[data-active-role]').tagName,
            disabled:document.querySelector('.part-action-disabled').disabled})`), {active:role,tag:'BUTTON',disabled:true});
        assert.match(await evaluate("document.querySelector('#component-css').textContent"), /\.ds-button--primary:disabled/);
        assert.doesNotMatch(await evaluate("document.querySelector('#component-css').textContent"), /--ds-/);
        assert.match(await evaluate("document.querySelector('#component-tailwind').textContent"), /disabled:bg-primary-disabled/);
    }
    await preview('Primary disabled border', "(document.querySelector('.part-action-disabled').scrollIntoView({block:'center'}),true)");
    await sleep(200);
    await writeFile('.checks/component-buttons-Dark.png', Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
    await selectRole('Surface');
    for (const theme of ['Light', 'Dark']) {
        await evaluate(`document.querySelector('#edit-theme').value=${JSON.stringify(theme)}; document.querySelector('#edit-theme').dispatchEvent(new Event('change'))`);
        assert.equal(await preview('Surface', "!!document.querySelector('header') && !!document.querySelector('main') && !!document.querySelector('footer')"), true);
        const surfaces = await preview('Surface', `Array.from(document.querySelectorAll('[data-surface-role]'), element => ({
            name: element.dataset.surfaceRole,
            hex: '#' + getComputedStyle(element).backgroundColor.match(/\\d+/g).slice(0,3).map(value => Number(value).toString(16).padStart(2,'0')).join('').toUpperCase()
        })).sort((a,b) => a.name.localeCompare(b.name))`);
        assert.deepEqual(surfaces, SITE_DEFAULTS.filter(role => role.group === 'Surfaces').map(role => ({ name: role.name, hex: defaultColor(role, theme) })).sort((a,b) => a.name.localeCompare(b.name)));
        const siteRoleValues = await preview('Surface', `Array.from(document.querySelectorAll('[data-preview-token]'),part=>{
            const target=part.dataset.previewTarget?document.querySelector('.part-'+part.dataset.previewTarget):part;
            const value=getComputedStyle(target,part.dataset.previewPlaceholder==='true'?'::placeholder':null).getPropertyValue(part.dataset.previewProperty);
            const channels=value.match(/^rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/);
            return {name:part.dataset.previewRole,hex:channels?'#'+channels.slice(1).map(value=>Number(value).toString(16).padStart(2,'0')).join('').toUpperCase():value};
        })`);
        for(const actual of siteRoleValues) assert.equal(actual.hex,defaultColor(SITE_DEFAULTS.find(role=>role.name===actual.name),theme),actual.name+' in mini site / '+theme);
        await sleep(200);
        await writeFile(`.checks/component-checkout-${theme}.png`, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    }
    const siteTokens = await preview('Surface', "[...new Set([...document.querySelectorAll('[data-preview-token]')].map(part=>part.dataset.previewToken))].sort()");
    assert.deepEqual(siteTokens, SITE_DEFAULTS.map(role=>'color.semantic.'+role.name.toLowerCase().replaceAll(' ','-')).sort());
    assert.equal(await preview('Surface', "document.querySelectorAll('details').length"), 15);
    const wideHeader = await preview('Surface', `({navigation:getComputedStyle(document.querySelector('.part-site-nav')).display,
        menu:getComputedStyle(document.querySelector('.part-header-menu')).display,
        home:document.querySelector('.part-header-brand').getAttribute('aria-label')})`);
    assert.equal(wideHeader.navigation,'grid');
    assert.equal(wideHeader.menu,'none');
    assert.equal(wideHeader.home,'EVERYDAY / STUDIO home');
    const fluidPreview = await preview('Surface',`(() => {const site=document.querySelector('[data-mobile-site]'),body=getComputedStyle(document.body);
        return {width:site.getBoundingClientRect().width,available:document.documentElement.clientWidth-parseFloat(body.paddingLeft)-parseFloat(body.paddingRight),maximum:getComputedStyle(site).maxInlineSize};})()`);
    assert.ok(fluidPreview.width>390,'mini site expands beyond mobile export width');
    assert.ok(Math.abs(fluidPreview.width-fluidPreview.available)<1,'mini site fills the preview content width');
    assert.equal(fluidPreview.maximum,'none');
    await send('Emulation.setDeviceMetricsOverride',{width:320,height:820,deviceScaleFactor:1,mobile:false});
    await evaluate("document.querySelector('#component-preview').scrollIntoView({block:'center'})");
    const mobileHeader = await preview('Surface',`(() => {
        const menu=document.querySelector('[data-site-menu]'),nav=document.querySelector('.part-site-nav');
        const closed=getComputedStyle(nav).display;
        menu.click();const expanded=menu.getAttribute('aria-expanded'),open=getComputedStyle(nav).display;
        document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
        const escaped={expanded:menu.getAttribute('aria-expanded'),focused:document.activeElement?.className,display:getComputedStyle(menu).display};
        menu.click();document.querySelector('.part-nav-assets').click();
        return {closed,expanded,open,escaped,selected:!document.querySelector('[data-site-screen=assets]').hidden,
            collapsed:menu.getAttribute('aria-expanded')==='false',overflow:document.documentElement.scrollWidth>innerWidth};
    })()`);
    assert.deepEqual(mobileHeader,{closed:'none',expanded:'true',open:'grid',escaped:{expanded:'false',focused:'part-header-menu',display:'flex'},selected:true,collapsed:true,overflow:false});
    await preview('Surface',"(document.querySelector('[data-site-menu]').click(),true)");
    await sleep(150);
    await writeFile('.checks/component-header-mobile.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
    await send('Emulation.setDeviceMetricsOverride',{width:1160,height:820,deviceScaleFactor:1,mobile:false});
    const assetsJourney = await preview('Surface', `(() => {
        document.querySelector('[data-site-go="assets"]').click();
        const toggle=document.querySelector('.part-asset-toggle');toggle.click();
        const saved=toggle.getAttribute('aria-pressed');toggle.click();
        const sizes=['sm','md','lg'].map(size=>document.querySelector('.part-asset-size-'+size).getBoundingClientRect().height);
        const images=[...document.querySelectorAll('img[data-studio-asset]')];
        return {saved,unsaved:toggle.getAttribute('aria-pressed'),sizes,
            buttons:[...document.querySelectorAll('.part-assets-buttons [data-asset-button]')].map(button=>button.dataset.assetButton),
            images:images.map(image=>({local:image.src.startsWith('data:image/svg+xml'),alt:image.hasAttribute('alt')})),
            disabled:document.querySelector('.part-asset-disabled').disabled,
            busy:getComputedStyle(document.querySelector('.part-asset-busy'),'::after').animationName,
            stateCSS:document.querySelector('style').textContent.includes('.ds-button--primary:hover')};
    })()`);
    assert.equal(assetsJourney.saved,'true');
    assert.equal(assetsJourney.unsaved,'false');
    assert.ok(assetsJourney.sizes[0]<assetsJourney.sizes[1] && assetsJourney.sizes[1]<assetsJourney.sizes[2]);
    assert.equal(new Set(assetsJourney.buttons).size,8);
    assert.ok(assetsJourney.images.length>=10 && assetsJourney.images.every(image=>image.local && image.alt));
    assert.equal(assetsJourney.disabled,true);
    assert.equal(assetsJourney.busy,'dss-button-progress');
    assert.equal(assetsJourney.stateCSS,true);
    assert.equal(await preview('Surface',"[...document.querySelectorAll('img[data-studio-asset]')].every(image=>image.complete && image.naturalWidth>0)"),true,'local SVG images render');
    assert.equal(await preview('Surface',`(() => {const status=document.querySelector('.part-asset-status'),before=status.textContent;document.querySelector('.part-asset-busy').click();return status.textContent===before;})()`),true,'busy controls prevent duplicate activation');
    for (const width of [320,390]) {
        await send('Emulation.setDeviceMetricsOverride',{width,height:820,deviceScaleFactor:1,mobile:false});
        assert.equal(await preview('Surface',"document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('[data-site-screen=assets] img')].every(image=>image.getBoundingClientRect().width<=390)"),true);
    }
    await send('Emulation.setDeviceMetricsOverride',{width:1160,height:820,deviceScaleFactor:1,mobile:false});
    await preview('Surface',"(document.querySelector('[data-site-go=assets]').click(),true)");
    await preview('Surface',"(document.querySelector('.part-asset-button-primary').scrollIntoView({block:'start'}),true)");
    await sleep(200);
    await writeFile('.checks/component-assets.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
    await preview('Surface',"(document.querySelector('[data-site-go=shop]').click(),true)");
    const checkoutJourney = await preview('Surface', `(() => {
        document.querySelector('[data-site-action="add"]').click();
        const bag = document.querySelector('.part-overlay-body').textContent;
        document.querySelector('[data-site-go="checkout"]').click();
        document.querySelector('.part-checkout-email').value='alex@example.com';
        document.querySelector('.part-checkout-submit').click();
        return {bag,confirmation:document.querySelector('.part-checkout-confirmation').textContent,valid:document.querySelector('.part-checkout-form').checkValidity()};
    })()`);
    assert.match(checkoutJourney.bag,/1 Everyday Kit/);
    assert.equal(checkoutJourney.valid,true);
    assert.match(checkoutJourney.confirmation,/Order received/);
    assert.deepEqual(await preview('Surface',`({count:document.querySelector('.part-header-bag-count').textContent,
        label:document.querySelector('.part-header-bag').getAttribute('aria-label'),icon:!!document.querySelector('.part-add-bag-icon')})`),
        {count:'1',label:'Shopping bag, 1 item',icon:true});
    await preview('Surface', `(() => { document.querySelector('[data-site-go="guide"]').click();
        const part=[...document.querySelectorAll('[data-preview-role]')].find(part=>part.dataset.previewRole==='Control text');
        part.click();return true; })()`);
    for(let i=0;i<30;i++){if(await evaluate("document.querySelector('#component-title').textContent==='Control text'"))break;await sleep(100)}
    assert.equal(await evaluate("document.querySelector('#component-title').textContent"), 'Control text');
    assert.equal(await preview('Control text', "!!document.querySelector('[data-mobile-site]') && !document.querySelector('[data-site-screen=guide]').hidden"), true);
    await evaluate("document.querySelector('#edit-theme').value='Light';document.querySelector('#edit-theme').dispatchEvent(new Event('change'))");
    assert.equal(await preview('Control text', "document.querySelectorAll('details').length===15 && !!document.querySelector('details[open]')"), true, 'theme switches preserve mini site and reveal selected role');
    for (const width of [320,390]) {
        await send('Emulation.setDeviceMetricsOverride', { width, height:820,deviceScaleFactor:1,mobile:false });
        assert.equal(await preview('Control text', "document.documentElement.scrollWidth<=innerWidth && document.querySelector('[data-mobile-site]').getBoundingClientRect().width<=390"), true);
    }
    await send('Emulation.setDeviceMetricsOverride', {width:1160,height:820,deviceScaleFactor:1,mobile:false});
    await selectRole('Text');
    await evaluate(`document.querySelectorAll('.semantic-heading input').forEach(input=>input.dispatchEvent(new PointerEvent('pointerenter')))`);
    assert.equal(await evaluate("document.querySelector('#component-title').textContent"), 'Text', 'hovering role names does not switch the preview');
    for (const theme of ['Light', 'Dark']) {
        await evaluate(`document.querySelector('#edit-theme').value=${JSON.stringify(theme)}; document.querySelector('#edit-theme').dispatchEvent(new Event('change'))`);
        const textRoles = await preview('Text', `Array.from(document.querySelectorAll('[data-text-role]'), element => ({
            name: element.dataset.textRole,
            hex: '#' + getComputedStyle(element, element.dataset.textRole==='Placeholder' ? '::placeholder' : null).color.match(/\\d+/g).slice(0,3).map(value=>Number(value).toString(16).padStart(2,'0')).join('').toUpperCase()
        })).sort((a,b)=>a.name.localeCompare(b.name))`);
        assert.deepEqual(textRoles, SITE_DEFAULTS.filter(role=>role.group==='Text').map(role=>({name:role.name,hex:defaultColor(role,theme)})).sort((a,b)=>a.name.localeCompare(b.name)));
        for (const { name } of textRoles) {
            const inspected = await preview('Text', `(() => {
                const part=[...document.querySelectorAll('[data-text-role]')].find(element=>element.dataset.textRole===${JSON.stringify(name)});
                const before=document.querySelector('.preview-inspector').textContent;
                part.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));
                if(document.querySelector('.preview-inspector').textContent!==before)throw new Error('Hover changed the inspector');
                part.dispatchEvent(new FocusEvent('focus'));
                return document.querySelector('.preview-inspector').textContent;
            })()`);
            assert.ok(inspected.startsWith(name + ' · ' + theme));
            assert.ok(inspected.includes('color: ' + defaultColor(SITE_DEFAULTS.find(role=>role.name===name),theme)));
            assert.match(inspected, /background:.*\nfont-size:.*font-weight:.*line-height:/);
        }
        await sleep(200);
        await writeFile(`.checks/component-shipping-${theme}.png`, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    }
    await preview('Text', `(() => {
        document.querySelector('.part-instructions').value='Gate code 2048';
        document.querySelector('.part-inverse-copy').click(); return true;
    })()`);
    for(let i=0;i<30;i++){if(await evaluate("document.querySelector('#component-title').textContent==='Text inverse'"))break;await sleep(100)}
    assert.equal(await evaluate("document.querySelector('#component-title').textContent"), 'Text inverse');
    assert.equal(await evaluate("document.querySelector('.semantic-card[data-selected=true] input').value"), 'Text inverse');
    assert.equal(await preview('Text inverse', "document.querySelector('.part-instructions').value"), 'Gate code 2048', 'click inspection preserves the live card');
    assert.equal(await preview('Text inverse', "document.querySelectorAll('[data-selected-text]').length"), 1);
    // Verify the next preview reflects the latest edited assignment, independently of Dark.
    await selectRole('Text muted');
    await evaluate(`(() => {
        const card=[...document.querySelectorAll('.semantic-card')].find(card=>card.querySelector('input').value==='Text muted');
        const select=card.querySelector('select'); select.value='color.brand-3.500';select.dispatchEvent(new Event('change'));
    })()`);
    assert.equal(await preview('Text muted', "getComputedStyle(document.querySelector('.part-muted')).color"), 'rgb(59, 130, 246)');
    assert.match(await preview('Text muted', "document.querySelector('.preview-inspector').textContent"), /color: #3B82F6/);
    await selectRole('Focus');
    for (const theme of ['Light', 'Dark']) {
        await evaluate(`document.querySelector('#edit-theme').value=${JSON.stringify(theme)}; document.querySelector('#edit-theme').dispatchEvent(new Event('change'))`);
        const borders = await preview('Focus', `Array.from(document.querySelectorAll('[data-border-role]'), element => ({
            name: element.dataset.borderRole,
            hex: '#' + getComputedStyle(element).getPropertyValue(element.dataset.previewProperty).match(/\\d+/g).slice(0,3).map(value=>Number(value).toString(16).padStart(2,'0')).join('').toUpperCase()
        })).sort((a,b)=>a.name.localeCompare(b.name))`);
        assert.deepEqual(borders, SITE_DEFAULTS.filter(role=>role.group==='Borders and focus').map(role=>({name:role.name,hex:defaultColor(role,theme)})).sort((a,b)=>a.name.localeCompare(b.name)));
        assert.deepEqual(await preview('Focus', `(() => {
            const marker=document.querySelector('.active-marker'); const style=getComputedStyle(marker);
            return { role:document.querySelector('[data-active-role]').dataset.activeRole, colour:style.borderTopColor, line:style.borderTopStyle };
        })()`), {role:'Focus',colour:'rgb(243, 115, 39)',line:'dotted'});
        assert.match(await preview('Focus', "document.querySelector('.preview-inspector').textContent"), /Focus.*\noutline-color:/);
        await preview('Focus', "(document.querySelector('.part-focus-target').scrollIntoView({block:'center'}), true)");
        await sleep(200);
        await writeFile(`.checks/component-address-${theme}.png`, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    }
    await preview('Focus', "(document.querySelector('.part-address-focus').click(), true)");
    for(let i=0;i<30;i++){if(await evaluate("document.querySelector('#component-title').textContent==='Border focus'"))break;await sleep(100)}
    assert.equal(await evaluate("document.querySelector('#component-title').textContent"), 'Border focus');
    assert.match(await evaluate("document.querySelector('#component-css').textContent"), /--border-focus/);
    assert.equal(await preview('Border focus', "document.querySelector('[data-active-role]').dataset.activeRole"), 'Border focus');
    await selectRole('Control background');
    await evaluate(`(() => {
        const card = [...document.querySelectorAll('.semantic-card')].find(card => card.querySelector('input').value === 'Control background');
        card.querySelector('.role-shades').open = true;
    })()`);
    for (let i = 0; i < 30; i++) { if (await evaluate("document.querySelectorAll('.role-ramp-step').length > 0")) break; await sleep(100); }
    assert.equal(await evaluate("document.querySelectorAll('.role-ramp-step').length"), 13 * 11);
    await evaluate(`document.querySelector('.role-ramp-step[aria-label^="Brand 3 / 700"]').click()`);
    assert.equal(await evaluate("document.querySelector('.role-ramp-step[aria-label^=\"Brand 3 / 700\"]').getAttribute('aria-pressed')"), 'true');
    assert.equal(await evaluate("document.querySelector('.semantic-card[data-selected=true] select').value"), 'color.brand-3.700');
    assert.match(await evaluate("document.querySelector('#component-css').textContent"), /--control-background: var\(--brand-3-700\)/);
    assert.match(await evaluate("document.querySelector('#component-css').textContent"), /@media \(width >= 40rem\)/);
    assert.match(await evaluate("document.querySelector('#component-tailwind').textContent"), /@theme inline/);
    assert.match(await evaluate("document.querySelector('#component-tailwind').textContent"), /--color-control-background: var\(--control-background\)/);
    const responsive = await preview('Control background', `({width:innerWidth,padding:getComputedStyle(document.querySelector('.part-card')).paddingLeft})`);
    assert.ok(responsive.width < 640, 'preview starts below sm');
    assert.equal(responsive.padding, responsive.width >= 640 ? '24px' : '16px');
    await evaluate("window.pluginRequests=[]; addEventListener('message',event=>{if(event.data?.pluginMessage)pluginRequests.push(event.data.pluginMessage)}); document.querySelector('#insert-component').click()");
    for(let i=0;i<30;i++) { if (await evaluate('pluginRequests.length > 0')) break; await sleep(100); }
    assert.equal(await evaluate('pluginRequests.at(-1).type'), 'insert-component');
    assert.equal(await evaluate('pluginRequests.at(-1).roleToken'), 'color.semantic.control-background');
    assert.equal(await evaluate('pluginRequests.at(-1).theme'), 'Dark');
    await send('Emulation.setDeviceMetricsOverride', { width: 760, height: 820, deviceScaleFactor: 1, mobile: false });
    for (let i=0;i<30;i++) {
        const size = await preview('Control background', "({width:innerWidth,padding:getComputedStyle(document.querySelector('.part-card')).paddingLeft})");
        if (size.width >= 640 && size.padding === '24px') break;
        await sleep(100);
    }
    const wide = await preview('Control background', "({width:innerWidth,padding:getComputedStyle(document.querySelector('.part-card')).paddingLeft})");
    assert.ok(wide.width >= 640, 'single-column preview crosses sm');
    assert.equal(wide.padding, '24px');
    assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth"), true);
    assert.deepEqual(await evaluate("[...document.querySelectorAll('#palette-fields > .config-section > summary')].map(summary=>summary.textContent)"),
        ['Foundations','Semantic colours','Components','Assets','Layouts']);
    const acknowledge=async()=>{
        await evaluate("window.postMessage({pluginMessage:{type:'success',message:'Checked'}},'*')");
        for(let i=0;i<30;i++){if(await evaluate("!document.querySelector('#palette-fields').disabled"))return;await sleep(100)}
    };
    const configure=async(id,value)=>evaluate(`(() => {const field=document.getElementById(${JSON.stringify(id)});
        ${typeof value==='boolean'?'field.checked':'field.value'}=${JSON.stringify(value)};field.dispatchEvent(new Event('change'));return document.querySelector('#component-title').textContent;})()`);
    const insertion=async()=>{
        await evaluate("window.pluginRequests=[];document.querySelector('#insert-component').click()");
        for(let i=0;i<30;i++){if(await evaluate('pluginRequests.length>0'))break;await sleep(100)}
        return evaluate('pluginRequests.at(-1)');
    };
    await acknowledge();
    await send('Emulation.setDeviceMetricsOverride',{width:1160,height:820,deviceScaleFactor:1,mobile:false});
    await evaluate("document.querySelector('#foundations-section').open=false;document.querySelector('#semantic-section').open=false;document.querySelector('#components-section').open=true");
    for(const [id,value]of [['button-variant','Success'],['button-state','focus'],['button-radius',16],['button-paddingX',24],['button-paddingY',10],['button-icon','check'],['foundation-spacing',6],['foundation-fontSize',16],['foundation-fontFamily','Roboto']])await configure(id,value);
    const configuredButton=await preview('Success focus',`(() => {const button=document.querySelector('.part-action-focus'),style=getComputedStyle(button);
        return {radius:style.borderRadius,padding:style.paddingLeft,states:document.querySelectorAll('[data-button-state]').length,icon:!!document.querySelector('[data-studio-asset=check]'),font:getComputedStyle(document.body).fontFamily};})()`);
    assert.equal(configuredButton.radius,'16px');assert.equal(configuredButton.padding,'24px');assert.equal(configuredButton.states,1);assert.equal(configuredButton.icon,true);assert.match(configuredButton.font,/Roboto/);
    for (const size of ['sm','md','lg']) {
        await configure('button-size',size);
        await preview('Success focus',`Math.abs(parseFloat(getComputedStyle(document.querySelector('.part-action-focus')).minHeight)-${{sm:38.4,md:48,lg:58.56}[size]})<.01`);
        const lesson = await evaluate("document.querySelector('#component-css').textContent");
        const tailwind = await evaluate("document.querySelector('#component-tailwind').textContent");
        const markup = tailwind.match(/<button[\s\S]*?<\/button>/)[0];
        const compiler = await compile(tailwind,{base:resolve('.'),onDependency(){}});
        const classes = [...markup.matchAll(/class="([^"]+)"/g)].flatMap(match=>match[1].split(' '));
        const compiled = compiler.build(classes);
        for (const [format,css,html] of [
            ['CSS',lesson,markup.replace(/class="[^"]+"/,'class="ds-button--success"')],
            ['Tailwind',compiled,markup]
        ]) {
            const parity = await preview('Success focus',`(async () => {
                const properties=['paddingTop','paddingLeft','borderRadius','minHeight','fontSize','fontFamily','lineHeight','letterSpacing','gap'];
                const values=element=>Object.fromEntries(properties.map(key=>[key,getComputedStyle(element)[key]]));
                const expected=values(document.querySelector('.part-action-focus'));
                const frame=document.createElement('iframe');
                const loaded=new Promise(resolve=>frame.onload=resolve);
                frame.srcdoc=${JSON.stringify('<!doctype html><style>'+css+'</style>'+html)};
                document.body.append(frame);await loaded;
                const actual=values(frame.contentDocument.querySelector('button'));
                frame.remove();return {expected,actual};
            })()`);
            assert.deepEqual(parity.actual,parity.expected,`${format} lesson matches ${size} preview geometry and font settings`);
        }
    }
    await configure('button-size','md');
    assert.equal(await evaluate("document.querySelector('#component-title').textContent"),'Success button · focus');
    await evaluate("document.querySelector('#components-section').scrollIntoView({block:'start'})");
    await writeFile('.checks/configuration-buttons.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
    const buttonRequest=await insertion();
    assert.equal(buttonRequest.exampleKind,'button');assert.equal(buttonRequest.configuration.button.radius,16);assert.equal(buttonRequest.configuration.foundations.spacing,6);
    await acknowledge();
    await configure('asset-choice','heart');
    assert.equal(await preview('Surface',"document.querySelectorAll('img[data-studio-asset]').length===1 && !!document.querySelector('[data-studio-asset=heart]') && !document.querySelector('.part-header')"),true);
    const assetRequest=await insertion();assert.equal(assetRequest.exampleKind,'asset');assert.equal(assetRequest.assetKey,'heart');
    await acknowledge();
    for (const key of ['weekend-kit','site-concept','heart']) {
        await configure('asset-choice',key);
        const asset=await preview('Surface',`(() => {
            const image=document.querySelector('[data-studio-asset=${key}]');
            if(!image)return false;
            const card=document.querySelector('.part-card');
            return {count:document.querySelectorAll('[data-studio-asset]').length,
                fits:image.getBoundingClientRect().width<=card.getBoundingClientRect().width,
                font:getComputedStyle(document.querySelector('.part-asset-caption')).fontFamily,
                site:!!document.querySelector('[data-site-screen]')};
        })()`);
        assert.equal(asset.count,1);assert.equal(asset.fits,true);assert.match(asset.font,/Roboto/);assert.equal(asset.site,false);
    }
    await configure('header-brand','NORTH / STUDIO');await configure('header-tagline','Made for everyday.');await configure('header-showBag',false);await configure('header-breakpoint',600);
    assert.equal(await preview('Header background',"document.querySelector('.part-store').textContent==='NORTH / STUDIO' && !document.querySelector('.part-header-bag') && !document.querySelector('.part-main')"),true);
    const headerRequest=await insertion();assert.equal(headerRequest.exampleKind,'header');assert.equal(headerRequest.configuration.header.brand,'NORTH / STUDIO');assert.equal(headerRequest.configuration.header.showBag,false);
    const directHeader=await preview('Header background',`(() => {
        const card=document.querySelector('.part-card'),menu=document.querySelector('.part-header-menu'),nav=document.querySelector('.part-site-nav');
        card.style.inlineSize='320px';
        const narrow=getComputedStyle(menu).display!=='none' && getComputedStyle(nav).display==='none';
        menu.click();
        const opened=menu.getAttribute('aria-expanded')==='true' && getComputedStyle(nav).display==='grid';
        document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
        const closed=menu.getAttribute('aria-expanded')==='false';
        card.style.inlineSize='900px';
        const wide=getComputedStyle(menu).display==='none' && getComputedStyle(nav).display==='grid';
        const width=document.querySelector('.part-header').getBoundingClientRect().width;
        const fills=width>390 && Math.abs(width-card.clientWidth)<1;
        card.style.removeProperty('inline-size');
        return {narrow,opened,closed,wide,fills};
    })()`);
    assert.deepEqual(directHeader,{narrow:true,opened:true,closed:true,wide:true,fills:true});
    await acknowledge();
    await configure('button-radius',999);
    assert.equal(await evaluate("document.querySelector('#insert-component').disabled && document.querySelector('#status').dataset.error==='true'"),true);
    await configure('button-radius',16);
    assert.equal(await evaluate("document.querySelector('#insert-component').disabled"),false);
    assert.equal(await evaluate("Boolean(document.querySelector('#typography-section').compareDocumentPosition(document.querySelector('#brands-title')) & Node.DOCUMENT_POSITION_FOLLOWING)"),true,'Typography precedes Brand palette');
    for(const [id,value]of [['foundation-headingFamily','Inter'],['foundation-typeRatio',1.25],['foundation-headingLeading',1.1],['foundation-bodyTracking',.01],['foundation-headingTracking',-.03],['foundation-headingWeight',700],['foundation-readingMeasure',55],['foundation-lineHeight',1.6]])await configure(id,value);
    const assertTypography=async title=>{
        const typography=await preview(title,`({body:getComputedStyle(document.body).fontFamily,size:getComputedStyle(document.body).fontSize,
            leading:getComputedStyle(document.body).lineHeight,tracking:getComputedStyle(document.body).letterSpacing,
            heading:getComputedStyle(document.querySelector('h2')).fontFamily,weight:getComputedStyle(document.querySelector('h2')).fontWeight,
            measure:getComputedStyle(document.documentElement).getPropertyValue('--reading-measure').trim()})`);
        assert.match(typography.body,/Roboto/);assert.equal(typography.size,'16px');assert.equal(typography.leading,'25.6px');
        assert.equal(typography.tracking,'0.16px');assert.match(typography.heading,/Inter/);assert.equal(typography.weight,'700');assert.equal(typography.measure,'55ch');
    };
    await assertTypography('Success focus');
    for(const name of ['Text','Surface','Control background','Primary action','Link']) {await selectRole(name);await assertTypography(name)}
    await evaluate("document.querySelector('#preview-header').click()");
    assert.match(await preview('Header background',"getComputedStyle(document.querySelector('.part-store')).fontFamily"),/Inter/);
    assert.match(await preview('Header background',"getComputedStyle(document.querySelector('.part-secure')).fontFamily"),/Roboto/);
    await evaluate("document.querySelector('#preview-asset').click()");
    assert.match(await preview('Surface',"getComputedStyle(document.querySelector('.part-asset-caption')).fontFamily"),/Roboto/);
    await evaluate("document.querySelector('#foundations-section').open=true;document.querySelector('#brand-group').open=true");
    await clickBrand('Stone');await assertTypography('Stone');
    await selectRole('Text');
    await evaluate("document.querySelector('#brand-group').open=false;document.querySelector('#typography-section').scrollIntoView({block:'start'})");
    await writeFile('.checks/configuration-typography.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
    assert.deepEqual(await evaluate("[...document.querySelectorAll('#foundation-fontFamily optgroup')].map(group=>({name:group.label,count:group.querySelectorAll('option').length}))"),
        [{name:'Sans-serif',count:9},{name:'Serif',count:8}]);
    await configure('foundation-headingFamily','inherit');
    for(const font of FONT_CATALOG) {
        await configure('foundation-fontFamily',font.family);
        if(font.weights.includes(700))await configure('foundation-headingWeight',700);
        const actual=await preview('Text',`(async()=>{
            const family=${JSON.stringify(font.family)};
            if(!getComputedStyle(document.body).fontFamily.includes(family))return false;
            await document.fonts.load('400 16px "'+family+'"');await document.fonts.ready;
            return {loaded:[...document.fonts].some(face=>face.family.includes(family) && face.status==='loaded'),data:document.querySelector('style').textContent.includes('data:font/woff2;base64,')};
        })()`);
        assert.equal(actual.loaded,true,font.family+' is actually loaded');assert.equal(actual.data,true);
        assert.deepEqual(await evaluate("[...document.querySelector('#foundation-headingWeight').options].map(option=>Number(option.value))"),font.weights);
    }
    await configure('foundation-fontFamily','DM Sans');await configure('foundation-headingFamily','DM Serif Display');
    assert.equal(await evaluate("document.querySelector('#foundation-headingWeight').value"),'400');
    assert.match(await evaluate("document.querySelector('#font-weight-note').textContent"),/Regular \(400\) only/);
    assert.match(await evaluate("document.querySelector('#font-license-text').textContent"),/SIL OPEN FONT LICENSE Version 1.1/);
    assert.match(await preview('Text',"getComputedStyle(document.querySelector('h2')).fontFamily"),/DM Serif Display.*Georgia/);
    await preview('Text',"document.fonts.ready.then(()=>true)");
    await writeFile('.checks/configuration-dm-fonts.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
    for(const [id,value] of [['foundation-fontFamily','Inter'],['foundation-headingFamily','inherit'],['foundation-fontSize',12],['foundation-typeRatio',1.2],['foundation-readingMeasure',45]])await configure(id,value);
    await selectRole('Text');
    const reading=await preview('Text',`(async () => {
        await document.fonts.ready;
        const paragraph=document.querySelector('[data-text-role="Text"]'),style=getComputedStyle(paragraph);
        const zero=document.createElement('span');zero.textContent='0';
        Object.assign(zero.style,{fontFamily:style.fontFamily,fontSize:style.fontSize,fontWeight:style.fontWeight,letterSpacing:'0',position:'absolute'});
        document.body.append(zero);const expected=zero.getBoundingClientRect().width*45;zero.remove();
        return {measure:parseFloat(style.maxInlineSize),expected};
    })()`);
    assert.ok(Math.abs(reading.measure-reading.expected)<1,'CSS reading measure uses the selected font zero glyph');
    await selectRole('Surface');
    const responsiveType=await preview('Surface',`({size:parseFloat(getComputedStyle(document.querySelector('.part-heading')).fontSize),viewport:innerWidth,weight:getComputedStyle(document.querySelector('.part-action')).fontWeight})`);
    assert.ok(Math.abs(responsiveType.size-Math.max(30*12/14,Math.min(38*12/14,responsiveType.viewport*.08)))<.01);
    assert.equal(responsiveType.weight,'700');
    await configure('foundation-fontFamily','DM Serif Text');
    assert.equal(await preview('Surface',"getComputedStyle(document.querySelector('.part-action')).fontWeight"),'400');
    await configure('foundation-fontFamily','Inter');
    for (const [name,label,target] of [['Surface','Card surface','order'],['Primary action','Main action','action'],['Heading','Section heading','heading'],['Header background','Page header','header']]) {
        await acknowledge();await selectRole(name);
        await evaluate(`(() => {const input=document.querySelector('.semantic-card[data-selected=true] input');
            input.value=${JSON.stringify(label)};input.dispatchEvent(new Event('input'));})()`);
        const identity=await preview(name,`(() => {const part=document.querySelector('.part-${target}');
            return {token:part.dataset.previewToken,label:part.dataset.previewLabel};})()`);
        const token='color.semantic.'+name.toLowerCase().replaceAll(' ','-');
        assert.deepEqual(identity,{token,label});
        assert.equal(await evaluate("document.querySelector('#component-title').textContent"),label);
        const request=await insertion();
        assert.equal(request.roleToken,token);
        const role=request.palette.semantics.find(role=>role.id===token);
        assert.equal(role.name,name);assert.equal(role.displayName,label);
        await acknowledge();
        if(name==='Header background') {
            await evaluate("document.querySelector('#preview-header').click()");
            assert.equal(await preview(name,"!!document.querySelector('.part-header') && !document.querySelector('.part-main')"),true);
        }
        await evaluate(`(() => {const input=[...document.querySelectorAll('.semantic-heading input')].find(input=>input.value===${JSON.stringify(label)});
            input.value=${JSON.stringify(name)};input.dispatchEvent(new Event('input'));})()`);
    }
    await evaluate("document.querySelector('#add-semantic').click()");
    for(const mode of ['Light','Dark']) {
        await evaluate(`document.querySelector('#edit-theme').value=${JSON.stringify(mode)};document.querySelector('#edit-theme').dispatchEvent(new Event('change'))`);
        await evaluate(`(() => {const card=[...document.querySelectorAll('.semantic-card')].find(card=>card.querySelector('input').value==='Role 1');
            const select=card.querySelector('select');select.value='color.brand-1.500';select.dispatchEvent(new Event('change'));})()`);
    }
    await evaluate("(() => {const input=document.querySelector('.semantic-card[data-selected=true] input');input.value='Personal highlight';input.dispatchEvent(new Event('input'));})()");
    await preview('Role 1',"document.querySelector('.part-card').dataset.activeRole==='Role 1'");
    assert.equal(await evaluate("document.querySelector('#component-title').textContent"),'Personal highlight');
    const customRequest=await insertion();assert.equal(customRequest.roleToken,'color.semantic.role-1');
    await acknowledge();
    await evaluate("document.querySelector('.semantic-card[data-selected=true] button[aria-label=\"Remove semantic role\"]').click()");
    await preview('Background',"!!document.querySelector('.part-header')");
    assert.equal(await evaluate("document.querySelectorAll('.semantic-card').length"),254);
    await evaluate("(() => {const input=document.querySelector('#create-variables');input.checked=false;input.dispatchEvent(new Event('change'));})()");
    const projectRequest=await insertion();assert.equal(projectRequest.createVariables,false);
    await acknowledge();
    await evaluate("(() => {const input=document.querySelector('#create-variables');input.checked=true;input.dispatchEvent(new Event('change'));})()");
    await send('Emulation.setDeviceMetricsOverride',{width:320,height:820,deviceScaleFactor:1,mobile:false});
    assert.equal(await evaluate("document.documentElement.scrollWidth<=innerWidth"),true);
    assert.deepEqual(exceptions, [], 'No browser script exceptions');
    assert.deepEqual(externalRequests,[],'previews load fonts without external network requests');
    console.log('Browser check passed: all 254 mini-site role colours in both themes, navigation/checkout, 390px layouts, role dropdowns, contextual cards, System theme, CSS, and insertion requests.');
} finally {
    if (socket?.readyState === 1) socket.close();
    browser.kill();
}
