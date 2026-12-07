// Runs inside the isolated preview iframe. Keep dependencies inside this function.
export function initializePreview(settings) {
    document.addEventListener('submit',event=>event.preventDefault());
    document.querySelectorAll('a').forEach(link=>link.addEventListener('click',event=>event.preventDefault()));
    const check=document.querySelector('.part-check'); if(check)check.indeterminate=settings.indeterminate;
    document.querySelectorAll('[data-indeterminate="true"]').forEach(check=>check.indeterminate=true);
    const marker=document.createElement('div');marker.className='active-marker';marker.setAttribute('aria-hidden','true');document.body.append(marker);
    const graphic=part=>part.dataset.previewTarget?document.querySelector('.part-'+part.dataset.previewTarget):part;
    const menuButton=document.querySelector('[data-site-menu]'),siteHeader=document.querySelector('.part-header');
    const setMenu=open=>{
        if(!menuButton)return;
        menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Close navigation':'Open navigation');
        siteHeader.dataset.menuOpen=String(open);
    };
    menuButton?.addEventListener('click',event=>{event.stopPropagation();setMenu(menuButton.getAttribute('aria-expanded')!=='true')});
    document.addEventListener('keydown',event=>{if(event.key==='Escape' && menuButton?.getAttribute('aria-expanded')==='true'){setMenu(false);menuButton.focus()}});
    const showView=page=>{
        setMenu(false);
        document.querySelectorAll('[data-site-screen]').forEach(screen=>screen.hidden=screen.dataset.siteScreen!==page);
        document.querySelectorAll('[data-site-go]').forEach(button=>{if(button.dataset.siteGo===page)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current')});
    };
    const reveal=part=>{
        let object=graphic(part);for(let parent=object;parent;parent=parent.parentElement){if(parent.tagName==='DETAILS')parent.open=true;if(parent.dataset.siteScreen)showView(parent.dataset.siteScreen)}
    };
    let active=[...document.querySelectorAll('[data-preview-token]')].find(part=>part.dataset.previewToken===settings.roleToken)??document.querySelector('[data-active-role]');
    if(active)reveal(active);
    const mark=part=>{
        if(!part)return;active=part;
        document.querySelectorAll('[data-active-role]').forEach(element=>element.removeAttribute('data-active-role'));
        const object=graphic(part);marker.hidden=object.getClientRects().length===0;object.setAttribute('data-active-role',part.dataset.previewRole??settings.roleName);
        const rect=object.getBoundingClientRect();Object.assign(marker.style,{left:(rect.left+scrollX-7)+'px',top:(rect.top+scrollY-7)+'px',width:(rect.width+14)+'px',height:(rect.height+14)+'px'});
    };
    mark(active);addEventListener('resize',()=>mark(active));addEventListener('scroll',()=>mark(active));
    new ResizeObserver(()=>mark(active)).observe(document.querySelector('.part-card'));
    document.querySelectorAll('[data-site-go]').forEach(button=>button.addEventListener('click',event=>{event.stopPropagation();showView(button.dataset.siteGo);scrollTo(0,0);mark(active)}));
    let bagCount=0;
    document.querySelectorAll('[data-asset-button]').forEach(button=>button.addEventListener('click',event=>{
        if(button.closest('[data-site-screen="assets"]')){
            event.stopPropagation();
            if(button.disabled || button.getAttribute('aria-busy')==='true' || button.getAttribute('aria-disabled')==='true')return;
            if(button.hasAttribute('data-asset-toggle'))button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
            document.querySelector('.part-asset-status').textContent=button.hasAttribute('data-asset-toggle')?(button.getAttribute('aria-pressed')==='true'?'Saved for later.':'Removed from saved items.'):button.textContent+' selected.';
        }
    }));
    document.querySelectorAll('[data-site-action="add"]').forEach(button=>button.addEventListener('click',event=>{event.stopPropagation();bagCount++;document.querySelector('.part-overlay-body').textContent=bagCount+' Everyday Kit'+(bagCount===1?'':'s')+' in your bag. Free delivery included.';
        const label=[...button.childNodes].find(node=>node.nodeType===Node.TEXT_NODE);if(label)label.textContent='Added to bag · '+bagCount;
        const count=document.querySelector('.part-header-bag-count');if(count)count.textContent=String(bagCount);
        document.querySelector('.part-header-bag')?.setAttribute('aria-label','Shopping bag, '+bagCount+' item'+(bagCount===1?'':'s'));
    }));
    document.querySelectorAll('[data-site-form="checkout"]').forEach(form=>form.addEventListener('submit',event=>{event.preventDefault();document.querySelector('.part-checkout-confirmation').textContent='Order received. Your confirmation is ready.'}));
    document.querySelector('.part-checkout-submit')?.addEventListener('click',event=>{
        event.preventDefault();event.stopPropagation();
        if(document.querySelector('.part-checkout-form').reportValidity())document.querySelector('.part-checkout-confirmation').textContent='Order received. Your confirmation is ready.';
    });
    const parts=[...document.querySelectorAll('[data-preview-role]')];
    if(parts.length){
        const inspector=document.createElement('aside'); inspector.className='preview-inspector';
        inspector.setAttribute('role','status'); inspector.setAttribute('aria-live','polite'); document.body.append(inspector);
        const hex=value=>{const rgb=value.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);return rgb?'#'+rgb.slice(1,4).map(value=>Number(value).toString(16).padStart(2,'0')).join('').toUpperCase():value};
        const inspect=(part,interaction)=>{
            const style=getComputedStyle(graphic(part),part.dataset.previewPlaceholder==='true'?'::placeholder':null);
            let region=graphic(part), background=getComputedStyle(region).backgroundColor;
            while(background==='rgba(0, 0, 0, 0)' && region.parentElement){region=region.parentElement;background=getComputedStyle(region).backgroundColor}
            const property=part.dataset.previewProperty, value=hex(style.getPropertyValue(property));
            inspector.textContent=(part.dataset.previewLabel??part.dataset.previewRole)+' · '+settings.theme+'\n'+property+': '+value+'; background: '+hex(background)+'\nfont-size: '+style.fontSize+'; font-weight: '+style.fontWeight+'; line-height: '+style.lineHeight;
            if(interaction==='click'){
                reveal(part);
                document.title=part.dataset.previewRole;
                parts.forEach(element=>{element.removeAttribute('data-selected-text');element.removeAttribute('data-selected-surface');element.removeAttribute('data-selected-border')});
                part.setAttribute(part.hasAttribute('data-text-role')?'data-selected-text':part.hasAttribute('data-border-role')?'data-selected-border':'data-selected-surface','true');
                mark(part);
            }
            parent.postMessage({type:'component-role-inspect',token:part.dataset.previewToken,interaction,previewRevision:settings.previewRevision},'*');
        };
        parts.forEach(part=>{
            part.addEventListener('focus',()=>inspect(part,'focus'));
            part.addEventListener('click',event=>{event.stopPropagation();inspect(part,'click')});
            part.addEventListener('keydown',event=>{if(event.key==='Enter' || (event.key===' ' && part.tagName!=='INPUT')){event.preventDefault();inspect(part,'click')}});
        });
        inspect(active??parts[0],'initial');
    }
}
