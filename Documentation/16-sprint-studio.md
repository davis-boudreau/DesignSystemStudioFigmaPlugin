# Sprint 1: Studio Stylesheet

[`css/studio.css`](./studio.css)

This stylesheet is designed specifically for the Sprint 1 plugin architecture and follows the visual patterns used by Tailwind CSS, Adobe Spectrum, Fluent UI, and Radix Colors.

Features:

- ✅ Responsive Layout
- ✅ Horizontal Color Ramp
- ✅ Highlighted 500 Base Token
- ✅ Accessibility Badges
- ✅ Token Inspector
- ✅ Professional Design-System Look
- ✅ Figma Plugin Friendly

## Implementation

```css
/* ============================================================
   Design System Studio
   Sprint 1 Stylesheet
   ------------------------------------------------------------
   Inspired By:
   - Tailwind CSS Documentation
   - Adobe Spectrum
   - Fluent UI
   - Radix Colors

   Notes:
   - 500 = Base Color
   - Responsive Layout
   - Design Token First
   ============================================================ */

:root {

    --surface: #ffffff;
    --surface-subtle: #f8fafc;

    --border: #e2e8f0;

    --text-primary: #0f172a;
    --text-secondary: #64748b;

    --radius-sm: 6px;
    --radius-md: 10px;
    --radius-lg: 14px;

    --shadow-sm:
        0 1px 2px rgba(0,0,0,.05);

    --shadow-md:
        0 4px 12px rgba(0,0,0,.08);

    --transition:
        0.15s ease;

}

/* ============================================================
   RESET
   ============================================================ */

*,
*::before,
*::after {

    box-sizing: border-box;

}

body {

    margin: 0;

    padding: 1rem;

    background:
        var(--surface-subtle);

    color:
        var(--text-primary);

    font-family:
        Inter,
        Segoe UI,
        Roboto,
        Helvetica,
        Arial,
        sans-serif;

}

/* ============================================================
   APP SHELL
   ============================================================ */

.app {

    display: flex;

    flex-direction: column;

    gap: 1rem;

}

.header {

    display: flex;

    flex-direction: column;

    gap: .5rem;

}

.header h1 {

    margin: 0;

    font-size: 1.5rem;

    font-weight: 700;

}

.header p {

    margin: 0;

    color: var(--text-secondary);

}

/* ============================================================
   CONTROLS
   ============================================================ */

.controls {

    display: flex;

    flex-wrap: wrap;

    gap: .75rem;

    align-items: center;

    padding: 1rem;

    border-radius: var(--radius-lg);

    background: white;

    box-shadow: var(--shadow-sm);

}

.controls input[type="color"] {

    width: 70px;

    height: 42px;

    cursor: pointer;

    border: none;

    background: transparent;

}

button {

    border: 1px solid var(--border);

    background: white;

    cursor: pointer;

    border-radius: var(--radius-sm);

    padding: .6rem 1rem;

    font-size: .875rem;

    transition: var(--transition);

}

button:hover {

    background: #f1f5f9;

}

button.primary {

    background: #0f172a;

    color: white;

    border-color: #0f172a;

}

button.primary:hover {

    opacity: .92;

}

/* ============================================================
   MAIN CONTENT
   ============================================================ */

.layout {

    display: grid;

    grid-template-columns:
        1fr
        320px;

    gap: 1rem;

}

/* ============================================================
   COLOR RAMP
   ============================================================ */

.ramp {

    display: grid;

    grid-template-columns:
        repeat(11, 1fr);

    gap: 0;

    overflow: hidden;

    border-radius: var(--radius-lg);

    box-shadow: var(--shadow-md);

    background: white;

}

/* ============================================================
   TOKEN CARD
   ============================================================ */

.token-card {

    border-right:
        1px solid var(--border);

    background: white;

    transition:
        transform .15s ease;

}

.token-card:hover {

    transform:
        translateY(-2px);

}

.token-card:last-child {

    border-right: none;

}

/* ============================================================
   SWATCH
   ============================================================ */

.swatch {

    height: 180px;

    position: relative;

    display: flex;

    align-items: flex-start;

    justify-content: flex-end;

    padding: .5rem;

}

.step {

    font-size: .75rem;

    font-weight: 700;

    padding: .25rem .5rem;

    border-radius: 999px;

    background:
        rgba(255,255,255,.35);

    backdrop-filter:
        blur(4px);

}

/* ============================================================
   BASE TOKEN
   ============================================================ */

.base-token {

    position: relative;

}

.base-token::before {

    content: "BASE";

    position: absolute;

    top: 8px;

    left: 8px;

    z-index: 5;

    background: #0f172a;

    color: white;

    font-size: .65rem;

    font-weight: 700;

    padding: .25rem .5rem;

    border-radius: 999px;

}

/* ============================================================
   TOKEN DETAILS
   ============================================================ */

.token-details {

    padding: .75rem;

    font-size: .70rem;

    font-family:
        Consolas,
        Monaco,
        monospace;

    display: flex;

    flex-direction: column;

    gap: .35rem;

}

.token-name {

    font-weight: 700;

    word-break: break-word;

}

/* ============================================================
   INSPECTOR
   ============================================================ */

.inspector {

    background: white;

    border-radius: var(--radius-lg);

    padding: 1rem;

    box-shadow: var(--shadow-md);

    position: sticky;

    top: 1rem;

}

.inspector h2 {

    margin-top: 0;

}

.inspector p {

    margin: .5rem 0;

}

.inspector hr {

    border: 0;

    height: 1px;

    background: var(--border);

    margin: 1rem 0;

}

/* ============================================================
   BADGES
   ============================================================ */

.badge {

    display: inline-flex;

    align-items: center;

    justify-content: center;

    border-radius: 999px;

    padding: .25rem .5rem;

    font-size: .75rem;

    font-weight: 600;

}

.badge-success {

    color: #166534;

    background: #dcfce7;

}

.badge-warning {

    color: #92400e;

    background: #fef3c7;

}

.badge-error {

    color: #991b1b;

    background: #fee2e2;

}

/* ============================================================
   EXPORT PANEL
   ============================================================ */

.export-panel {

    display: flex;

    flex-wrap: wrap;

    gap: .5rem;

}

/* ============================================================
   RESPONSIVE
   ============================================================ */

@media (max-width: 1400px) {

    .ramp {

        grid-template-columns:
            repeat(6, 1fr);

    }

}

@media (max-width: 960px) {

    .layout {

        grid-template-columns:
            1fr;

    }

    .inspector {

        position: static;

    }

    .ramp {

        grid-template-columns:
            repeat(4, 1fr);

    }

}

@media (max-width: 768px) {

    .ramp {

        grid-template-columns:
            repeat(3, 1fr);

    }

}

@media (max-width: 480px) {

    .ramp {

        grid-template-columns:
            repeat(2, 1fr);

    }

    .controls {

        flex-direction: column;

        align-items: stretch;

    }

    button {

        width: 100%;

    }

}
```

## Expected HTML Structure

This CSS expects the following layout from `ui.html`:

```html
<div class="app">

    <div class="header"></div>

    <div class="controls"></div>

    <div class="layout">

        <div id="ramp" class="ramp"></div>

        <div
            id="inspector"
            class="inspector">
        </div>

    </div>

</div>
```

## Sprint 1 Status

Completed:

- ✅ `color-engine.js`
- ✅ `ramp-generator.js`
- ✅ `contrast-engine.js`
- ✅ `clipboard.js`
- ✅ `app.js`
- ✅ `studio.css`

Remaining:

- 🔲 `ui.html` (complete plugin UI)
- 🔲 `code.js` (Figma integration layer)
- 🔲 `manifest.json` (final review)

Once `ui.html` is generated, you'll have the first fully connected Sprint 1 front-end ready for Figma testing.