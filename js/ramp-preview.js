const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

export function brandRampSnippet(brand, configuration, fontCSS = "") {
    const config=normalizeConfig(configuration),f=config.foundations,scale=f.fontSize/14;
    const foundations = `:root {\n  --space-unit: 4px;\n${brand.ramp.map(token => `  ${websitePrimitiveName(token)}: ${token.hex};`).join("\n")}\n}`;
    const css = `${foundations}\n* { box-sizing: border-box; }
body { margin: 0; padding: 20px; font: 12px/1.5 Inter, system-ui, sans-serif; background: #FFFFFF; color: #182230; }
h2 { font-size: 20px; margin: 0 0 4px; }
p { margin: 0 0 16px; color: #475467; }
.ramp-overview { display: grid; grid-template-columns: repeat(11, minmax(0, 1fr)); margin-bottom: 20px; }
.ramp-overview span { height: 64px; background: var(--shade); }
.ramp-overview small { display: block; text-align: center; padding-top: 4px; font-size: 9px; }
.ramp-overview div { display: flex; flex-direction: column; }
.ramp-details { overflow-x: auto; }
.ramp-steps { display: grid; grid-template-columns: repeat(11, 132px); }
.ramp-step { text-align: center; }
.ramp-swatch { height: 72px; background: var(--shade); }
.ramp-step span { display: block; margin: 6px 4px 0; font: 10px/1.5 ui-monospace, monospace; overflow-wrap: anywhere; }
.ramp-step strong { display: block; margin-top: 6px; }
${brand.ramp.map(token => `.shade-${token.step} { --shade: var(${websitePrimitiveName(token)}); }`).join("\n")}
@media (width >= 40rem) {
  body { padding: calc(var(--space-unit) * 6); }
}
${typographyCSS(config)}
.brand-ramp-preview h2 { font-size:${20*scale*(f.typeRatio/1.2)**2}px; }
.ramp-step span { font-family:var(--font-body); font-size:${10*scale}px; line-height:var(--body-leading); }
.ramp-overview small { font-size:${9*scale}px; }`;
    const tailwindCSS = `@import "tailwindcss";\n\n${foundations}\n\n@theme inline {\n  --spacing: var(--space-unit);\n${brand.ramp.map(token => `  --color-${websitePrimitiveName(token).slice(2)}: var(${websitePrimitiveName(token)});`).join("\n")}\n}\n\n/* Example: <div class="bg-${websitePrimitiveName(brand.ramp[5]).slice(2)} p-4 sm:p-6">Brand colour</div> */`;
    const html = `<section class="brand-ramp-preview"><h2>${escape(brand.name)}</h2><p>${escape(brand.hex)} · Original at 500. Scroll the details to explore every shade.</p>
<div class="ramp-overview" aria-label="All eleven shades">${brand.ramp.map(token => `<div><span class="shade-${token.step}"></span><small>${token.step}</small></div>`).join("")}</div>
<div class="ramp-details"><div class="ramp-steps">${brand.ramp.map(token => `<div class="ramp-step"><div class="ramp-swatch shade-${token.step}"></div><strong>${token.step === 500 ? "500 · Original" : token.step}</strong><span>${token.hex}</span><span>RGB ${token.rgb.r}, ${token.rgb.g}, ${token.rgb.b}</span><span>${token.oklchString}</span><span>${escape(token.token)}</span></div>`).join("")}</div></div></section>`;
    const document = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(brand.name)}</title><style>${fontCSS}\n${css}</style></head><body>${html}</body></html>`;
    return { css, html, document, tailwindCSS };
}
import { websitePrimitiveName } from "./website-token-names.js";
import { normalizeConfig, typographyCSS } from "./studio-config.js";

