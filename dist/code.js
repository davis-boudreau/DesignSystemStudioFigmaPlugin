(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __typeError = (msg) => {
    throw TypeError(msg);
  };
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
  var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
  var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
  var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
  var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);

  // js/color-engine.js
  var ColorEngine = class {
    /**
     * HEX -> RGB
     */
    static hexToRgb(hex) {
      if (typeof hex !== "string" || !/^#[0-9a-f]{6}$/i.test(hex)) {
        throw new Error("Enter a six-digit HEX color, for example #3B82F6.");
      }
      const clean = hex.replace("#", "");
      const value = parseInt(clean, 16);
      return {
        r: value >> 16 & 255,
        g: value >> 8 & 255,
        b: value & 255
      };
    }
    /**
     * RGB -> HEX
     */
    static rgbToHex(r, g, b) {
      return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
    }
    /**
     * RGB -> Linear RGB
     */
    static srgbToLinear(value) {
      value /= 255;
      if (value <= 0.04045) {
        return value / 12.92;
      }
      return Math.pow(
        (value + 0.055) / 1.055,
        2.4
      );
    }
    /**
     * Linear RGB -> sRGB
     */
    static linearToSrgb(value) {
      if (value <= 31308e-7) {
        value *= 12.92;
      } else {
        value = 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
      }
      return Math.round(
        Math.max(0, Math.min(1, value)) * 255
      );
    }
    /**
     * RGB -> OKLab
     */
    static rgbToOklab(rgb) {
      const r = this.srgbToLinear(rgb.r);
      const g = this.srgbToLinear(rgb.g);
      const b = this.srgbToLinear(rgb.b);
      const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
      const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
      const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
      const lRoot = Math.cbrt(l);
      const mRoot = Math.cbrt(m);
      const sRoot = Math.cbrt(s);
      return {
        L: 0.2104542553 * lRoot + 0.793617785 * mRoot - 0.0040720468 * sRoot,
        a: 1.9779984951 * lRoot - 2.428592205 * mRoot + 0.4505937099 * sRoot,
        b: 0.0259040371 * lRoot + 0.7827717662 * mRoot - 0.808675766 * sRoot
      };
    }
    /**
     * OKLab -> RGB
     */
    static oklabToLinearRgb({ L, a, b }) {
      const l = Math.pow(
        L + 0.3963377774 * a + 0.2158037573 * b,
        3
      );
      const m = Math.pow(
        L - 0.1055613458 * a - 0.0638541728 * b,
        3
      );
      const s = Math.pow(
        L - 0.0894841775 * a - 1.291485548 * b,
        3
      );
      const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
      const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
      const blue = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
      return {
        r,
        g,
        b: blue
      };
    }
    static oklabToRgb(lab) {
      const rgb = this.oklabToLinearRgb(lab);
      return { r: this.linearToSrgb(rgb.r), g: this.linearToSrgb(rgb.g), b: this.linearToSrgb(rgb.b) };
    }
    static isWithinSRGB({ L, C, H }) {
      const radians = H * Math.PI / 180;
      const rgb = this.oklabToLinearRgb({ L, a: C * Math.cos(radians), b: C * Math.sin(radians) });
      return Object.values(rgb).every((channel) => Number.isFinite(channel) && channel >= -1e-7 && channel <= 1 + 1e-7);
    }
    static clampChroma(color) {
      const mapped = { L: Math.max(0, Math.min(1, color.L)), C: color.C < 1e-7 ? 0 : color.C, H: color.H };
      if (this.isWithinSRGB(mapped)) return mapped;
      let low = 0, high = mapped.C;
      for (let i = 0; i < 24; i++) {
        const C = (low + high) / 2;
        if (this.isWithinSRGB(__spreadProps(__spreadValues({}, mapped), { C }))) low = C;
        else high = C;
      }
      return __spreadProps(__spreadValues({}, mapped), { C: low });
    }
    /**
     * RGB -> OKLCH
     */
    static rgbToOklch(rgb) {
      const lab = this.rgbToOklab(rgb);
      const C = Math.sqrt(
        lab.a * lab.a + lab.b * lab.b
      );
      let H = Math.atan2(
        lab.b,
        lab.a
      ) * 180 / Math.PI;
      if (H < 0) {
        H += 360;
      }
      return {
        L: lab.L,
        C,
        H
      };
    }
    /**
     * OKLCH -> RGB
     */
    static oklchToRgb({ L, C, H }) {
      const radians = H * Math.PI / 180;
      const lab = {
        L,
        a: C * Math.cos(radians),
        b: C * Math.sin(radians)
      };
      return this.oklabToRgb(lab);
    }
    /**
     * HEX -> OKLCH
     */
    static hexToOklch(hex) {
      return this.rgbToOklch(
        this.hexToRgb(hex)
      );
    }
    /**
     * OKLCH -> HEX
     */
    static oklchToHex(oklch) {
      const rgb = this.oklchToRgb(oklch);
      return this.rgbToHex(
        rgb.r,
        rgb.g,
        rgb.b
      );
    }
    /**
     * Output CSS OKLCH string
     */
    static formatOklch(o) {
      return `oklch(${(o.L * 100).toFixed(1)}% ${o.C.toFixed(3)} ${o.H.toFixed(1)})`;
    }
  };

  // js/ramp-generator.js
  var STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  var TINT = { 50: 0.95, 100: 0.88, 200: 0.72, 300: 0.48, 400: 0.25 };
  var SHADE = { 600: 0.84, 700: 0.72, 800: 0.58, 900: 0.43, 950: 0.28 };
  var CHROMA = { 50: 0.05, 100: 0.1, 200: 0.25, 300: 0.5, 400: 0.8, 500: 1, 600: 0.92, 700: 0.82, 800: 0.7, 900: 0.55, 950: 0.4 };
  var RampGenerator = class {
    static generate(baseHex, family = "primary") {
      const base = ColorEngine.hexToOklch(baseHex);
      base.L = Math.max(0, Math.min(1, base.L));
      return STEPS.map((step) => {
        const token = this.generateStep(step, family, base);
        if (step === 500) {
          token.hex = baseHex.toUpperCase();
          token.rgb = ColorEngine.hexToRgb(token.hex);
        }
        return token;
      });
    }
    static generateStep(step, family, base) {
      const L = step < 500 ? base.L + (1 - base.L) * TINT[step] : step > 500 ? base.L * SHADE[step] : base.L;
      const oklch = ColorEngine.clampChroma({ L, C: base.C * CHROMA[step], H: base.H });
      const rgb = ColorEngine.oklchToRgb(oklch);
      return {
        step,
        token: `color.${family}.${step}`,
        cssVariable: `--ds-${family}-${step}`,
        hex: ColorEngine.rgbToHex(rgb.r, rgb.g, rgb.b),
        rgb,
        oklch,
        oklchString: ColorEngine.formatOklch(oklch)
      };
    }
  };

  // js/limits.js
  var MAX_BRAND_COLORS = 24;
  var MOBILE_WIDTH = 390;

  // js/semantic-roles.js
  var MAX_SEMANTIC_ROLES = 512;
  var group = (name, entries) => entries.map(([role, step]) => ({ name: role, step, group: name }));
  var actions = ["Primary", "Secondary", "Accent", "Destructive", "Success", "Warning", "Outline", "Text"];
  var roles = [
    ...group("Surfaces", [
      ["Background", 50],
      ["Surface", 50],
      ["Surface muted", 100],
      ["Surface raised", 50],
      ["Surface overlay", 50],
      ["Surface inverse", 900],
      ["Surface hover", 100],
      ["Surface active", 200],
      ["Surface selected", 100],
      ["Surface disabled", 100],
      ["Header background", 50],
      ["Main background", 50],
      ["Footer background", 50]
    ]),
    ...group("Text", [
      ["Text", 900],
      ["Text muted", 700],
      ["Text subtle", 600],
      ["Text inverse", 50],
      ["Text disabled", 400],
      ["Text selected", 900],
      ["Placeholder", 500],
      ["Heading", 950]
    ]),
    ...group("Borders and focus", [
      ["Border", 200],
      ["Border subtle", 100],
      ["Border strong", 500],
      ["Border hover", 400],
      ["Border active", 600],
      ["Border focus", 500],
      ["Border selected", 600],
      ["Border disabled", 100],
      ["Border inverse", 700],
      ["Focus", 400],
      ["Focus ring inner", 50],
      ["Focus ring outer", 600],
      ["Divider", 200]
    ]),
    ...actions.flatMap((action) => {
      const label = action === "Text" ? "Text action" : action;
      return group(`${action} action`, [
        [`${action} action`, action === "Outline" || action === "Text" ? 50 : 500],
        [`${label} hover`, 600],
        [`${label} active`, 700],
        [`${label} focus`, 500],
        [`${label} selected`, 700],
        [`${label} disabled`, 200],
        [`On ${action.toLowerCase()}`, action === "Outline" || action === "Text" ? 700 : 50],
        [`On ${action.toLowerCase()} hover`, 50],
        [`On ${action.toLowerCase()} active`, 50],
        [`On ${action.toLowerCase()} focus`, 50],
        [`On ${action.toLowerCase()} selected`, 50],
        [`On ${action.toLowerCase()} disabled`, 400],
        [`${action} action border`, 500],
        [`${action} hover border`, 600],
        [`${action} active border`, 700],
        [`${action} focus border`, 500],
        [`${action} selected border`, 700],
        [`${action} disabled border`, 200]
      ]);
    }),
    ...group("Links", [
      ["Link", 600],
      ["Link hover", 700],
      ["Link active", 800],
      ["Link focus", 600],
      ["Link visited", 700],
      ["Link disabled", 400]
    ]),
    ...group("Form controls", [
      ["Control background", 50],
      ["Control hover background", 100],
      ["Control active background", 100],
      ["Control focus background", 50],
      ["Control disabled background", 100],
      ["Control readonly background", 100],
      ["Control text", 900],
      ["Control disabled text", 400],
      ["Control readonly text", 700],
      ["Control placeholder", 500],
      ["Control label", 900],
      ["Control helper text", 700],
      ["Control border", 300],
      ["Control hover border", 400],
      ["Control active border", 600],
      ["Control focus border", 500],
      ["Control disabled border", 200],
      ["Control readonly border", 200],
      ["Control invalid background", 50],
      ["Control invalid border", 600],
      ["Control invalid text", 700],
      ["Control valid background", 50],
      ["Control valid border", 600],
      ["Control valid text", 700],
      ["Control required indicator", 600],
      ["Control caret", 700]
    ]),
    ...group("Selection", [
      ["Selection background", 100],
      ["Selection text", 900],
      ["Selection border", 600],
      ["Checked background", 600],
      ["Checked mark", 50],
      ["Checked border", 600],
      ["Checked hover background", 700],
      ["Checked active background", 800],
      ["Checked disabled background", 200],
      ["Checked disabled mark", 400],
      ["Indeterminate background", 600],
      ["Indeterminate mark", 50],
      ["Unchecked background", 50],
      ["Unchecked border", 400],
      ["Unchecked hover border", 600],
      ["Unchecked disabled border", 200]
    ]),
    ...["Success", "Warning", "Danger", "Info"].flatMap((status) => group("Feedback", [
      [`${status} background`, 50],
      [`${status} surface`, 100],
      [`${status} text`, 800],
      [`${status} border`, 400],
      [`${status} icon`, 600],
      [`${status} emphasis`, 600],
      [`On ${status.toLowerCase()} emphasis`, 50]
    ]))
  ];
  var priorities = /* @__PURE__ */ new Map([
    ["Surfaces", ["Background", "Surface", "Surface muted", "Surface raised", "Header background", "Main background", "Footer background", "Surface overlay", "Surface inverse", "Surface hover", "Surface active", "Surface selected", "Surface disabled"]],
    ["Text", ["Text", "Heading", "Text muted", "Text subtle", "Text inverse", "Placeholder", "Text selected", "Text disabled"]],
    ["Borders and focus", ["Border", "Focus", "Border strong", "Border subtle", "Divider", "Border focus", "Focus ring outer", "Focus ring inner", "Border hover", "Border active", "Border selected", "Border inverse", "Border disabled"]],
    ["Links", ["Link", "Link hover", "Link focus", "Link active", "Link visited", "Link disabled"]],
    ["Form controls", ["Control label", "Control background", "Control text", "Control border", "Control placeholder", "Control helper text", "Control required indicator", "Control caret", "Control focus background", "Control focus border", "Control invalid background", "Control invalid text", "Control invalid border", "Control hover background", "Control hover border", "Control active background", "Control active border", "Control valid background", "Control valid text", "Control valid border", "Control readonly background", "Control readonly text", "Control readonly border", "Control disabled background", "Control disabled text", "Control disabled border"]],
    ["Selection", ["Checked background", "Checked mark", "Checked border", "Unchecked background", "Unchecked border", "Selection background", "Selection text", "Selection border", "Indeterminate background", "Indeterminate mark", "Checked hover background", "Checked active background", "Unchecked hover border", "Checked disabled background", "Checked disabled mark", "Unchecked disabled border"]],
    ["Feedback", ["Danger", "Warning", "Success", "Info"].flatMap((status) => ["background", "text", "border", "icon", "emphasis", "on-emphasis", "surface"].map((part) => part === "on-emphasis" ? `On ${status.toLowerCase()} emphasis` : `${status} ${part}`))]
  ]);
  for (const action of actions) {
    const label = action === "Text" ? "Text action" : action;
    const foreground = `On ${action.toLowerCase()}`;
    priorities.set(`${action} action`, [
      `${action} action`,
      foreground,
      `${action} action border`,
      ...["hover", "focus", "active", "selected", "disabled"].flatMap((state) => [
        `${label} ${state}`,
        `${foreground} ${state}`,
        `${action} ${state} border`
      ])
    ]);
  }
  function orderSemanticRoles(values) {
    const groups = /* @__PURE__ */ new Map();
    for (const role of values) {
      if (!groups.has(role.group)) groups.set(role.group, []);
      groups.get(role.group).push(role);
    }
    return [...groups].flatMap(([group2, entries]) => {
      var _a;
      const order = (_a = priorities.get(group2)) != null ? _a : [];
      const rank = (role) => {
        const index = order.indexOf(role.name);
        return index < 0 ? Infinity : index;
      };
      return entries.slice().sort((a, b) => rank(a) - rank(b));
    });
  }
  var SEMANTIC_ROLES = orderSemanticRoles(roles);
  var essential = /* @__PURE__ */ new Map([
    ["Surfaces", ["Background", "Surface", "Surface muted", "Surface raised", "Header background", "Main background", "Footer background"]],
    ["Text", ["Text", "Heading", "Text muted", "Text subtle", "Placeholder"]],
    ["Borders and focus", ["Border", "Focus", "Border strong", "Border subtle", "Divider"]],
    ["Links", ["Link", "Link hover", "Link focus", "Link active"]],
    ["Form controls", priorities.get("Form controls").slice(0, 13)],
    ["Selection", priorities.get("Selection").slice(0, 8)],
    ["Feedback", ["Danger", "Warning", "Success", "Info"].flatMap((status) => ["background", "text", "border"].map((part) => `${status} ${part}`))]
  ]);
  for (const action of actions) {
    const label = action === "Text" ? "Text action" : action;
    essential.set(`${action} action`, [
      `${action} action`,
      `On ${action.toLowerCase()}`,
      `${action} action border`,
      ...["hover", "focus", "active"].flatMap((state) => [`${label} ${state}`, `On ${action.toLowerCase()} ${state}`])
    ]);
  }
  var catalogNames = new Set(SEMANTIC_ROLES.map((role) => `${role.group}:${role.name}`));
  function isAdvancedRole(role) {
    var _a;
    return catalogNames.has(`${role.group}:${role.name}`) && !((_a = essential.get(role.group)) == null ? void 0 : _a.includes(role.name));
  }

  // js/site-theme.json
  var site_theme_default = {
    Light: {
      "brand-white": "#FFFFFF",
      "brand-blue": "#004780",
      "brand-dark-grey": "#495965",
      "brand-accent-teal": "#00BADC",
      "brand-accent-turquoise": "#5FC5BF",
      "brand-accent-orange": "#F37327",
      "brand-accent-blue": "#2B71B9",
      "brand-accent-green": "#CBDB2A",
      "brand-accent-fuchsia": "#EF426F",
      "brand-accent-light-blue": "#57B7E7",
      "brand-accent-yellow": "#FFEF00",
      "primary-50": "#F4F9FF",
      "primary-100": "#B7D5F7",
      "primary-200": "#89B0DB",
      "primary-300": "#5E8CBD",
      "primary-400": "#34699F",
      "primary-500": "#004780",
      "primary-600": "#0D3C68",
      "primary-700": "#093156",
      "primary-800": "#012648",
      "primary-900": "#031C35",
      "primary-950": "#0A121B",
      "secondary-50": "#F5F9FC",
      "secondary-100": "#CED7DE",
      "secondary-200": "#AAB6BF",
      "secondary-300": "#8896A0",
      "secondary-400": "#687782",
      "secondary-500": "#495965",
      "secondary-600": "#3C4A54",
      "secondary-700": "#2F3B44",
      "secondary-800": "#232D34",
      "secondary-900": "#181F24",
      "secondary-950": "#0F1214",
      "accent-50": "#F7FCE0",
      "accent-100": "#EDF8B0",
      "accent-200": "#E4F191",
      "accent-300": "#DCEA73",
      "accent-400": "#D3E354",
      "accent-500": "#CBDB2A",
      "accent-600": "#A1AE30",
      "accent-700": "#798311",
      "accent-800": "#535A10",
      "accent-900": "#303509",
      "accent-950": "#111301",
      "neutral-50": "#F7F9FA",
      "neutral-100": "#DCE0E4",
      "neutral-200": "#C2C7CC",
      "neutral-300": "#A9AFB5",
      "neutral-400": "#91989E",
      "neutral-500": "#7A8188",
      "neutral-600": "#62686F",
      "neutral-700": "#4C5156",
      "neutral-800": "#363A3E",
      "neutral-900": "#222528",
      "neutral-950": "#111213",
      background: "#F3F6FA",
      surface: "#FFFFFF",
      "surface-muted": "#EDF2F7",
      text: "#14253A",
      "text-muted": "#53657A",
      border: "#C5D0DD",
      primary: "#004780",
      "on-primary": "#FFFFFF",
      "primary-hover": "#093156",
      secondary: "#2F3B44",
      "on-secondary": "#FFFFFF",
      accent: "#CBDB2A",
      "on-accent": "#14253A",
      success: "#15803D",
      warning: "#A85C00",
      danger: "#B91C1C",
      focus: "#9D5700",
      "header-background": "#FFFFFF",
      "main-background": "#F3F6FA",
      "footer-background": "#FFFFFF",
      "control-border": "#C5D0DD",
      "success-50": "#ECFEEF",
      "success-100": "#BBE8C3",
      "success-200": "#93CE9F",
      "success-300": "#6DB47D",
      "success-400": "#469A5C",
      "success-500": "#15803D",
      "success-600": "#066A2F",
      "success-700": "#125227",
      "success-800": "#093D1B",
      "success-900": "#052911",
      "success-950": "#08150B",
      "warning-50": "#FFF7F1",
      "warning-100": "#FED3B1",
      "warning-200": "#EBB488",
      "warning-300": "#D59662",
      "warning-400": "#BF793B",
      "warning-500": "#A85C00",
      "warning-600": "#864D13",
      "warning-700": "#6B3B08",
      "warning-800": "#512A02",
      "warning-900": "#361B01",
      "warning-950": "#1A0F06",
      "danger-50": "#FFF6F5",
      "danger-100": "#FDCBC4",
      "danger-200": "#FA9F93",
      "danger-300": "#EB7468",
      "danger-400": "#D34D43",
      "danger-500": "#B91C1C",
      "danger-600": "#9B0F12",
      "danger-700": "#7E0409",
      "danger-800": "#610104",
      "danger-900": "#440203",
      "danger-950": "#200A08",
      "button-focus": "#B86C20",
      "button-primary-source": "#004780",
      "button-primary-bg": "#004780",
      "button-primary-text": "#FFFFFF",
      "button-primary-hover": "#003B6A",
      "button-primary-active": "#003158",
      "button-primary-hover-text": "#FFFFFF",
      "button-primary-active-text": "#FFFFFF",
      "button-secondary-source": "#495965",
      "button-secondary-bg": "#495965",
      "button-secondary-text": "#FFFFFF",
      "button-secondary-hover": "#3D4A54",
      "button-secondary-active": "#323D46",
      "button-secondary-hover-text": "#FFFFFF",
      "button-secondary-active-text": "#FFFFFF",
      "button-accent-source": "#CBDB2A",
      "button-accent-bg": "#CBDB2A",
      "button-accent-text": "#101820",
      "button-accent-hover": "#A8B623",
      "button-accent-active": "#8C971D",
      "button-accent-hover-text": "#101820",
      "button-accent-active-text": "#101820",
      "button-outline-source": "#004780",
      "button-outline-text": "#004780",
      "button-outline-border": "#004780",
      "button-outline-hover": "#003B6A",
      "button-outline-active": "#003158",
      "button-outline-hover-text": "#FFFFFF",
      "button-outline-active-text": "#FFFFFF",
      "button-text-source": "#004780",
      "button-text-text": "#004780",
      "button-text-hover": "#003B6A",
      "button-text-active": "#003158",
      "button-text-hover-text": "#FFFFFF",
      "button-text-active-text": "#FFFFFF",
      "state-default-50": "#F4F9FF",
      "state-default-100": "#B7D5F7",
      "state-default-200": "#89B0DB",
      "state-default-300": "#5E8CBD",
      "state-default-400": "#34699F",
      "state-default-500": "#004780",
      "state-default-600": "#0D3C68",
      "state-default-700": "#093156",
      "state-default-800": "#012648",
      "state-default-900": "#031C35",
      "state-default-950": "#0A121B",
      "state-hover-50": "#F4F9FF",
      "state-hover-100": "#BACFE6",
      "state-hover-200": "#8AA5C2",
      "state-hover-300": "#5E7C9E",
      "state-hover-400": "#345679",
      "state-hover-500": "#093156",
      "state-hover-600": "#082B4B",
      "state-hover-700": "#072440",
      "state-hover-800": "#071E35",
      "state-hover-900": "#081829",
      "state-hover-950": "#0C1218",
      "state-focus-50": "#FFF7F1",
      "state-focus-100": "#FAD2B2",
      "state-focus-200": "#E5B288",
      "state-focus-300": "#CE9361",
      "state-focus-400": "#B67539",
      "state-focus-500": "#9D5700",
      "state-focus-600": "#7E4912",
      "state-focus-700": "#653808",
      "state-focus-800": "#4C2803",
      "state-focus-900": "#341A02",
      "state-focus-950": "#1A0F06",
      "state-active-50": "#F4F9FF",
      "state-active-100": "#B7D5F7",
      "state-active-200": "#89B0DB",
      "state-active-300": "#5E8CBD",
      "state-active-400": "#34699F",
      "state-active-500": "#004780",
      "state-active-600": "#0D3C68",
      "state-active-700": "#093156",
      "state-active-800": "#012648",
      "state-active-900": "#031C35",
      "state-active-950": "#0A121B",
      "state-selected-50": "#F4F9FF",
      "state-selected-100": "#B7D5F7",
      "state-selected-200": "#89B0DB",
      "state-selected-300": "#5E8CBD",
      "state-selected-400": "#34699F",
      "state-selected-500": "#004780",
      "state-selected-600": "#0D3C68",
      "state-selected-700": "#093156",
      "state-selected-800": "#012648",
      "state-selected-900": "#031C35",
      "state-selected-950": "#0A121B",
      "state-disabled-50": "#F4F9FF",
      "state-disabled-100": "#B7D5F7",
      "state-disabled-200": "#89B0DB",
      "state-disabled-300": "#5E8CBD",
      "state-disabled-400": "#34699F",
      "state-disabled-500": "#004780",
      "state-disabled-600": "#0D3C68",
      "state-disabled-700": "#093156",
      "state-disabled-800": "#012648",
      "state-disabled-900": "#031C35",
      "state-disabled-950": "#0A121B",
      "state-loading-50": "#F4F9FF",
      "state-loading-100": "#B7D5F7",
      "state-loading-200": "#89B0DB",
      "state-loading-300": "#5E8CBD",
      "state-loading-400": "#34699F",
      "state-loading-500": "#004780",
      "state-loading-600": "#0D3C68",
      "state-loading-700": "#093156",
      "state-loading-800": "#012648",
      "state-loading-900": "#031C35",
      "state-loading-950": "#0A121B",
      "state-invalid-50": "#FFF6F5",
      "state-invalid-100": "#FDCBC4",
      "state-invalid-200": "#FA9F93",
      "state-invalid-300": "#EB7468",
      "state-invalid-400": "#D34D43",
      "state-invalid-500": "#B91C1C",
      "state-invalid-600": "#9B0F12",
      "state-invalid-700": "#7E0409",
      "state-invalid-800": "#610104",
      "state-invalid-900": "#440203",
      "state-invalid-950": "#200A08",
      "state-success-50": "#ECFEEF",
      "state-success-100": "#BBE8C3",
      "state-success-200": "#93CE9F",
      "state-success-300": "#6DB47D",
      "state-success-400": "#469A5C",
      "state-success-500": "#15803D",
      "state-success-600": "#066A2F",
      "state-success-700": "#125227",
      "state-success-800": "#093D1B",
      "state-success-900": "#052911",
      "state-success-950": "#08150B",
      "state-readonly-50": "#F7F8F9",
      "state-readonly-100": "#F5F7FA",
      "state-readonly-200": "#F3F6F9",
      "state-readonly-300": "#F1F5F9",
      "state-readonly-400": "#EFF3F8",
      "state-readonly-500": "#EDF2F7",
      "state-readonly-600": "#BBBFC3",
      "state-readonly-700": "#8B8F92",
      "state-readonly-800": "#5E6164",
      "state-readonly-900": "#353739",
      "state-readonly-950": "#111212",
      "button-primary-state-default-50": "#F4F9FF",
      "button-primary-state-default-100": "#B7D5F7",
      "button-primary-state-default-200": "#89B0DB",
      "button-primary-state-default-300": "#5E8CBD",
      "button-primary-state-default-400": "#34699F",
      "button-primary-state-default-500": "#004780",
      "button-primary-state-default-600": "#0D3C68",
      "button-primary-state-default-700": "#093156",
      "button-primary-state-default-800": "#012648",
      "button-primary-state-default-900": "#031C35",
      "button-primary-state-default-950": "#0A121B",
      "button-primary-state-hover-50": "#F4F9FF",
      "button-primary-state-hover-100": "#B7D2EF",
      "button-primary-state-hover-200": "#88AACF",
      "button-primary-state-hover-300": "#5C84AD",
      "button-primary-state-hover-400": "#325F8B",
      "button-primary-state-hover-500": "#003B6A",
      "button-primary-state-hover-600": "#00325C",
      "button-primary-state-hover-700": "#012A4D",
      "button-primary-state-hover-800": "#03223E",
      "button-primary-state-hover-900": "#051A2F",
      "button-primary-state-hover-950": "#0B121A",
      "button-primary-state-focus-50": "#FFF7F1",
      "button-primary-state-focus-100": "#FDD7BA",
      "button-primary-state-focus-200": "#F1BB8F",
      "button-primary-state-focus-300": "#DFA06C",
      "button-primary-state-focus-400": "#CC8648",
      "button-primary-state-focus-500": "#B86C20",
      "button-primary-state-focus-600": "#98560F",
      "button-primary-state-focus-700": "#784101",
      "button-primary-state-focus-800": "#563009",
      "button-primary-state-focus-900": "#391D03",
      "button-primary-state-focus-950": "#1A0F06",
      "button-primary-state-active-50": "#F4F9FE",
      "button-primary-state-active-100": "#B7CFE8",
      "button-primary-state-active-200": "#87A5C4",
      "button-primary-state-active-300": "#5A7DA0",
      "button-primary-state-active-400": "#2F567B",
      "button-primary-state-active-500": "#003158",
      "button-primary-state-active-600": "#012B4D",
      "button-primary-state-active-700": "#022442",
      "button-primary-state-active-800": "#041E36",
      "button-primary-state-active-900": "#06182A",
      "button-primary-state-active-950": "#0C1219",
      "button-primary-state-selected-50": "#FFF7F1",
      "button-primary-state-selected-100": "#FDD7BA",
      "button-primary-state-selected-200": "#F1BB8F",
      "button-primary-state-selected-300": "#DFA06C",
      "button-primary-state-selected-400": "#CC8648",
      "button-primary-state-selected-500": "#B86C20",
      "button-primary-state-selected-600": "#98560F",
      "button-primary-state-selected-700": "#784101",
      "button-primary-state-selected-800": "#563009",
      "button-primary-state-selected-900": "#391D03",
      "button-primary-state-selected-950": "#1A0F06",
      "button-primary-state-disabled-50": "#F4F9FF",
      "button-primary-state-disabled-100": "#B7D5F7",
      "button-primary-state-disabled-200": "#89B0DB",
      "button-primary-state-disabled-300": "#5E8CBD",
      "button-primary-state-disabled-400": "#34699F",
      "button-primary-state-disabled-500": "#004780",
      "button-primary-state-disabled-600": "#0D3C68",
      "button-primary-state-disabled-700": "#093156",
      "button-primary-state-disabled-800": "#012648",
      "button-primary-state-disabled-900": "#031C35",
      "button-primary-state-disabled-950": "#0A121B",
      "button-primary-state-loading-50": "#F4F9FF",
      "button-primary-state-loading-100": "#B7D5F7",
      "button-primary-state-loading-200": "#89B0DB",
      "button-primary-state-loading-300": "#5E8CBD",
      "button-primary-state-loading-400": "#34699F",
      "button-primary-state-loading-500": "#004780",
      "button-primary-state-loading-600": "#0D3C68",
      "button-primary-state-loading-700": "#093156",
      "button-primary-state-loading-800": "#012648",
      "button-primary-state-loading-900": "#031C35",
      "button-primary-state-loading-950": "#0A121B",
      "button-secondary-state-default-50": "#F5F9FC",
      "button-secondary-state-default-100": "#CED7DE",
      "button-secondary-state-default-200": "#AAB6BF",
      "button-secondary-state-default-300": "#8896A0",
      "button-secondary-state-default-400": "#687782",
      "button-secondary-state-default-500": "#495965",
      "button-secondary-state-default-600": "#3C4A54",
      "button-secondary-state-default-700": "#2F3B44",
      "button-secondary-state-default-800": "#232D34",
      "button-secondary-state-default-900": "#181F24",
      "button-secondary-state-default-950": "#0F1214",
      "button-secondary-state-hover-50": "#F6F9FB",
      "button-secondary-state-hover-100": "#CCD4DA",
      "button-secondary-state-hover-200": "#A5AFB7",
      "button-secondary-state-hover-300": "#808C95",
      "button-secondary-state-hover-400": "#5E6A74",
      "button-secondary-state-hover-500": "#3D4A54",
      "button-secondary-state-hover-600": "#333E47",
      "button-secondary-state-hover-700": "#29323A",
      "button-secondary-state-hover-800": "#1F272D",
      "button-secondary-state-hover-900": "#171C21",
      "button-secondary-state-hover-950": "#101214",
      "button-secondary-state-focus-50": "#FFF7F1",
      "button-secondary-state-focus-100": "#FDD7BA",
      "button-secondary-state-focus-200": "#F1BB8F",
      "button-secondary-state-focus-300": "#DFA06C",
      "button-secondary-state-focus-400": "#CC8648",
      "button-secondary-state-focus-500": "#B86C20",
      "button-secondary-state-focus-600": "#98560F",
      "button-secondary-state-focus-700": "#784101",
      "button-secondary-state-focus-800": "#563009",
      "button-secondary-state-focus-900": "#391D03",
      "button-secondary-state-focus-950": "#1A0F06",
      "button-secondary-state-active-50": "#F6F9FB",
      "button-secondary-state-active-100": "#C9D0D6",
      "button-secondary-state-active-200": "#A0A9B0",
      "button-secondary-state-active-300": "#79838B",
      "button-secondary-state-active-400": "#545F68",
      "button-secondary-state-active-500": "#323D46",
      "button-secondary-state-active-600": "#2A343C",
      "button-secondary-state-active-700": "#232B32",
      "button-secondary-state-active-800": "#1C2228",
      "button-secondary-state-active-900": "#151A1E",
      "button-secondary-state-active-950": "#101213",
      "button-secondary-state-selected-50": "#FFF7F1",
      "button-secondary-state-selected-100": "#FDD7BA",
      "button-secondary-state-selected-200": "#F1BB8F",
      "button-secondary-state-selected-300": "#DFA06C",
      "button-secondary-state-selected-400": "#CC8648",
      "button-secondary-state-selected-500": "#B86C20",
      "button-secondary-state-selected-600": "#98560F",
      "button-secondary-state-selected-700": "#784101",
      "button-secondary-state-selected-800": "#563009",
      "button-secondary-state-selected-900": "#391D03",
      "button-secondary-state-selected-950": "#1A0F06",
      "button-secondary-state-disabled-50": "#F5F9FC",
      "button-secondary-state-disabled-100": "#CED7DE",
      "button-secondary-state-disabled-200": "#AAB6BF",
      "button-secondary-state-disabled-300": "#8896A0",
      "button-secondary-state-disabled-400": "#687782",
      "button-secondary-state-disabled-500": "#495965",
      "button-secondary-state-disabled-600": "#3C4A54",
      "button-secondary-state-disabled-700": "#2F3B44",
      "button-secondary-state-disabled-800": "#232D34",
      "button-secondary-state-disabled-900": "#181F24",
      "button-secondary-state-disabled-950": "#0F1214",
      "button-secondary-state-loading-50": "#F5F9FC",
      "button-secondary-state-loading-100": "#CED7DE",
      "button-secondary-state-loading-200": "#AAB6BF",
      "button-secondary-state-loading-300": "#8896A0",
      "button-secondary-state-loading-400": "#687782",
      "button-secondary-state-loading-500": "#495965",
      "button-secondary-state-loading-600": "#3C4A54",
      "button-secondary-state-loading-700": "#2F3B44",
      "button-secondary-state-loading-800": "#232D34",
      "button-secondary-state-loading-900": "#181F24",
      "button-secondary-state-loading-950": "#0F1214",
      "button-accent-state-default-50": "#F7FCE0",
      "button-accent-state-default-100": "#EDF8B0",
      "button-accent-state-default-200": "#E4F191",
      "button-accent-state-default-300": "#DCEA73",
      "button-accent-state-default-400": "#D3E354",
      "button-accent-state-default-500": "#CBDB2A",
      "button-accent-state-default-600": "#A1AE30",
      "button-accent-state-default-700": "#798311",
      "button-accent-state-default-800": "#535A10",
      "button-accent-state-default-900": "#303509",
      "button-accent-state-default-950": "#111301",
      "button-accent-state-hover-50": "#F7FCE3",
      "button-accent-state-hover-100": "#E6F0B2",
      "button-accent-state-hover-200": "#D6E290",
      "button-accent-state-hover-300": "#C6D370",
      "button-accent-state-hover-400": "#B7C54E",
      "button-accent-state-hover-500": "#A8B623",
      "button-accent-state-hover-600": "#869129",
      "button-accent-state-hover-700": "#666F12",
      "button-accent-state-hover-800": "#474E11",
      "button-accent-state-hover-900": "#2B2F04",
      "button-accent-state-hover-950": "#111303",
      "button-accent-state-focus-50": "#FFF7F1",
      "button-accent-state-focus-100": "#FDD7BA",
      "button-accent-state-focus-200": "#F1BB8F",
      "button-accent-state-focus-300": "#DFA06C",
      "button-accent-state-focus-400": "#CC8648",
      "button-accent-state-focus-500": "#B86C20",
      "button-accent-state-focus-600": "#98560F",
      "button-accent-state-focus-700": "#784101",
      "button-accent-state-focus-800": "#563009",
      "button-accent-state-focus-900": "#391D03",
      "button-accent-state-focus-950": "#1A0F06",
      "button-accent-state-active-50": "#F7FBE6",
      "button-accent-state-active-100": "#E0E8B4",
      "button-accent-state-active-200": "#CAD48F",
      "button-accent-state-active-300": "#B5C06C",
      "button-accent-state-active-400": "#A0AB49",
      "button-accent-state-active-500": "#8C971D",
      "button-accent-state-active-600": "#717A05",
      "button-accent-state-active-700": "#575E12",
      "button-accent-state-active-800": "#3E4304",
      "button-accent-state-active-900": "#272A01",
      "button-accent-state-active-950": "#111305",
      "button-accent-state-selected-50": "#FFF7F1",
      "button-accent-state-selected-100": "#FDD7BA",
      "button-accent-state-selected-200": "#F1BB8F",
      "button-accent-state-selected-300": "#DFA06C",
      "button-accent-state-selected-400": "#CC8648",
      "button-accent-state-selected-500": "#B86C20",
      "button-accent-state-selected-600": "#98560F",
      "button-accent-state-selected-700": "#784101",
      "button-accent-state-selected-800": "#563009",
      "button-accent-state-selected-900": "#391D03",
      "button-accent-state-selected-950": "#1A0F06",
      "button-accent-state-disabled-50": "#F7FCE0",
      "button-accent-state-disabled-100": "#EDF8B0",
      "button-accent-state-disabled-200": "#E4F191",
      "button-accent-state-disabled-300": "#DCEA73",
      "button-accent-state-disabled-400": "#D3E354",
      "button-accent-state-disabled-500": "#CBDB2A",
      "button-accent-state-disabled-600": "#A1AE30",
      "button-accent-state-disabled-700": "#798311",
      "button-accent-state-disabled-800": "#535A10",
      "button-accent-state-disabled-900": "#303509",
      "button-accent-state-disabled-950": "#111301",
      "button-accent-state-loading-50": "#F7FCE0",
      "button-accent-state-loading-100": "#EDF8B0",
      "button-accent-state-loading-200": "#E4F191",
      "button-accent-state-loading-300": "#DCEA73",
      "button-accent-state-loading-400": "#D3E354",
      "button-accent-state-loading-500": "#CBDB2A",
      "button-accent-state-loading-600": "#A1AE30",
      "button-accent-state-loading-700": "#798311",
      "button-accent-state-loading-800": "#535A10",
      "button-accent-state-loading-900": "#303509",
      "button-accent-state-loading-950": "#111301",
      "button-outline-state-default-50": "#F4F9FF",
      "button-outline-state-default-100": "#B7D5F7",
      "button-outline-state-default-200": "#89B0DB",
      "button-outline-state-default-300": "#5E8CBD",
      "button-outline-state-default-400": "#34699F",
      "button-outline-state-default-500": "#004780",
      "button-outline-state-default-600": "#0D3C68",
      "button-outline-state-default-700": "#093156",
      "button-outline-state-default-800": "#012648",
      "button-outline-state-default-900": "#031C35",
      "button-outline-state-default-950": "#0A121B",
      "button-outline-state-hover-50": "#F4F9FF",
      "button-outline-state-hover-100": "#B7D2EF",
      "button-outline-state-hover-200": "#88AACF",
      "button-outline-state-hover-300": "#5C84AD",
      "button-outline-state-hover-400": "#325F8B",
      "button-outline-state-hover-500": "#003B6A",
      "button-outline-state-hover-600": "#00325C",
      "button-outline-state-hover-700": "#012A4D",
      "button-outline-state-hover-800": "#03223E",
      "button-outline-state-hover-900": "#051A2F",
      "button-outline-state-hover-950": "#0B121A",
      "button-outline-state-focus-50": "#FFF7F1",
      "button-outline-state-focus-100": "#FDD7BA",
      "button-outline-state-focus-200": "#F1BB8F",
      "button-outline-state-focus-300": "#DFA06C",
      "button-outline-state-focus-400": "#CC8648",
      "button-outline-state-focus-500": "#B86C20",
      "button-outline-state-focus-600": "#98560F",
      "button-outline-state-focus-700": "#784101",
      "button-outline-state-focus-800": "#563009",
      "button-outline-state-focus-900": "#391D03",
      "button-outline-state-focus-950": "#1A0F06",
      "button-outline-state-active-50": "#F4F9FE",
      "button-outline-state-active-100": "#B7CFE8",
      "button-outline-state-active-200": "#87A5C4",
      "button-outline-state-active-300": "#5A7DA0",
      "button-outline-state-active-400": "#2F567B",
      "button-outline-state-active-500": "#003158",
      "button-outline-state-active-600": "#012B4D",
      "button-outline-state-active-700": "#022442",
      "button-outline-state-active-800": "#041E36",
      "button-outline-state-active-900": "#06182A",
      "button-outline-state-active-950": "#0C1219",
      "button-outline-state-selected-50": "#FFF7F1",
      "button-outline-state-selected-100": "#FDD7BA",
      "button-outline-state-selected-200": "#F1BB8F",
      "button-outline-state-selected-300": "#DFA06C",
      "button-outline-state-selected-400": "#CC8648",
      "button-outline-state-selected-500": "#B86C20",
      "button-outline-state-selected-600": "#98560F",
      "button-outline-state-selected-700": "#784101",
      "button-outline-state-selected-800": "#563009",
      "button-outline-state-selected-900": "#391D03",
      "button-outline-state-selected-950": "#1A0F06",
      "button-outline-state-disabled-50": "#F4F9FF",
      "button-outline-state-disabled-100": "#B7D5F7",
      "button-outline-state-disabled-200": "#89B0DB",
      "button-outline-state-disabled-300": "#5E8CBD",
      "button-outline-state-disabled-400": "#34699F",
      "button-outline-state-disabled-500": "#004780",
      "button-outline-state-disabled-600": "#0D3C68",
      "button-outline-state-disabled-700": "#093156",
      "button-outline-state-disabled-800": "#012648",
      "button-outline-state-disabled-900": "#031C35",
      "button-outline-state-disabled-950": "#0A121B",
      "button-outline-state-loading-50": "#F4F9FF",
      "button-outline-state-loading-100": "#B7D5F7",
      "button-outline-state-loading-200": "#89B0DB",
      "button-outline-state-loading-300": "#5E8CBD",
      "button-outline-state-loading-400": "#34699F",
      "button-outline-state-loading-500": "#004780",
      "button-outline-state-loading-600": "#0D3C68",
      "button-outline-state-loading-700": "#093156",
      "button-outline-state-loading-800": "#012648",
      "button-outline-state-loading-900": "#031C35",
      "button-outline-state-loading-950": "#0A121B",
      "button-text-state-default-50": "#F4F9FF",
      "button-text-state-default-100": "#B7D5F7",
      "button-text-state-default-200": "#89B0DB",
      "button-text-state-default-300": "#5E8CBD",
      "button-text-state-default-400": "#34699F",
      "button-text-state-default-500": "#004780",
      "button-text-state-default-600": "#0D3C68",
      "button-text-state-default-700": "#093156",
      "button-text-state-default-800": "#012648",
      "button-text-state-default-900": "#031C35",
      "button-text-state-default-950": "#0A121B",
      "button-text-state-hover-50": "#F4F9FF",
      "button-text-state-hover-100": "#B7D2EF",
      "button-text-state-hover-200": "#88AACF",
      "button-text-state-hover-300": "#5C84AD",
      "button-text-state-hover-400": "#325F8B",
      "button-text-state-hover-500": "#003B6A",
      "button-text-state-hover-600": "#00325C",
      "button-text-state-hover-700": "#012A4D",
      "button-text-state-hover-800": "#03223E",
      "button-text-state-hover-900": "#051A2F",
      "button-text-state-hover-950": "#0B121A",
      "button-text-state-focus-50": "#FFF7F1",
      "button-text-state-focus-100": "#FDD7BA",
      "button-text-state-focus-200": "#F1BB8F",
      "button-text-state-focus-300": "#DFA06C",
      "button-text-state-focus-400": "#CC8648",
      "button-text-state-focus-500": "#B86C20",
      "button-text-state-focus-600": "#98560F",
      "button-text-state-focus-700": "#784101",
      "button-text-state-focus-800": "#563009",
      "button-text-state-focus-900": "#391D03",
      "button-text-state-focus-950": "#1A0F06",
      "button-text-state-active-50": "#F4F9FE",
      "button-text-state-active-100": "#B7CFE8",
      "button-text-state-active-200": "#87A5C4",
      "button-text-state-active-300": "#5A7DA0",
      "button-text-state-active-400": "#2F567B",
      "button-text-state-active-500": "#003158",
      "button-text-state-active-600": "#012B4D",
      "button-text-state-active-700": "#022442",
      "button-text-state-active-800": "#041E36",
      "button-text-state-active-900": "#06182A",
      "button-text-state-active-950": "#0C1219",
      "button-text-state-selected-50": "#FFF7F1",
      "button-text-state-selected-100": "#FDD7BA",
      "button-text-state-selected-200": "#F1BB8F",
      "button-text-state-selected-300": "#DFA06C",
      "button-text-state-selected-400": "#CC8648",
      "button-text-state-selected-500": "#B86C20",
      "button-text-state-selected-600": "#98560F",
      "button-text-state-selected-700": "#784101",
      "button-text-state-selected-800": "#563009",
      "button-text-state-selected-900": "#391D03",
      "button-text-state-selected-950": "#1A0F06",
      "button-text-state-disabled-50": "#F4F9FF",
      "button-text-state-disabled-100": "#B7D5F7",
      "button-text-state-disabled-200": "#89B0DB",
      "button-text-state-disabled-300": "#5E8CBD",
      "button-text-state-disabled-400": "#34699F",
      "button-text-state-disabled-500": "#004780",
      "button-text-state-disabled-600": "#0D3C68",
      "button-text-state-disabled-700": "#093156",
      "button-text-state-disabled-800": "#012648",
      "button-text-state-disabled-900": "#031C35",
      "button-text-state-disabled-950": "#0A121B",
      "button-text-state-loading-50": "#F4F9FF",
      "button-text-state-loading-100": "#B7D5F7",
      "button-text-state-loading-200": "#89B0DB",
      "button-text-state-loading-300": "#5E8CBD",
      "button-text-state-loading-400": "#34699F",
      "button-text-state-loading-500": "#004780",
      "button-text-state-loading-600": "#0D3C68",
      "button-text-state-loading-700": "#093156",
      "button-text-state-loading-800": "#012648",
      "button-text-state-loading-900": "#031C35",
      "button-text-state-loading-950": "#0A121B"
    },
    Dark: {
      background: "#0B1422",
      surface: "#152236",
      "surface-muted": "#20324B",
      text: "#EEF4FC",
      "text-muted": "#B8C8DB",
      border: "#60748D",
      primary: "#5E8CBD",
      "on-primary": "#14253A",
      "primary-hover": "#89B0DB",
      secondary: "#8896A0",
      "on-secondary": "#14253A",
      accent: "#DCEA73",
      "on-accent": "#14253A",
      success: "#4ADE80",
      warning: "#FBBF24",
      danger: "#FCA5A5",
      focus: "#FBBF24",
      "header-background": "#152236",
      "main-background": "#0B1422",
      "footer-background": "#152236",
      "control-border": "#60748D",
      "success-50": "#EBFEEF",
      "success-100": "#BFFFCE",
      "success-200": "#A2F8B9",
      "success-300": "#87F0A5",
      "success-400": "#6AE792",
      "success-500": "#4ADE80",
      "success-600": "#2CB361",
      "success-700": "#098945",
      "success-800": "#0F5F30",
      "success-900": "#0A391C",
      "success-950": "#041609",
      "warning-50": "#FFF8EA",
      "warning-100": "#FFEDCA",
      "warning-200": "#FDE2AD",
      "warning-300": "#FBD78D",
      "warning-400": "#FBCC66",
      "warning-500": "#FBBF24",
      "warning-600": "#C6982D",
      "warning-700": "#98720D",
      "warning-800": "#694F0E",
      "warning-900": "#3E2E08",
      "warning-950": "#181002",
      "danger-50": "#FFF6F6",
      "danger-100": "#FDE7E6",
      "danger-200": "#FCD7D7",
      "danger-300": "#FEC6C6",
      "danger-400": "#FCB6B6",
      "danger-500": "#FCA5A5",
      "danger-600": "#CC8181",
      "danger-700": "#9E5F60",
      "danger-800": "#714041",
      "danger-900": "#462424",
      "danger-950": "#1A0E0E",
      "button-primary-source": "#004780",
      "button-primary-bg": "#004780",
      "button-primary-text": "#FFFFFF",
      "button-primary-hover": "#003B6A",
      "button-primary-active": "#003158",
      "button-primary-hover-text": "#FFFFFF",
      "button-primary-active-text": "#FFFFFF",
      "button-secondary-source": "#495965",
      "button-secondary-bg": "#495965",
      "button-secondary-text": "#FFFFFF",
      "button-secondary-hover": "#3D4A54",
      "button-secondary-active": "#323D46",
      "button-secondary-hover-text": "#FFFFFF",
      "button-secondary-active-text": "#FFFFFF",
      "button-accent-source": "#CBDB2A",
      "button-accent-bg": "#CBDB2A",
      "button-accent-text": "#101820",
      "button-accent-hover": "#A8B623",
      "button-accent-active": "#8C971D",
      "button-accent-hover-text": "#101820",
      "button-accent-active-text": "#101820",
      "button-outline-source": "#004780",
      "button-outline-text": "#FFFFFF",
      "button-outline-border": "#004780",
      "button-outline-hover": "#003B6A",
      "button-outline-active": "#003158",
      "button-outline-hover-text": "#FFFFFF",
      "button-outline-active-text": "#FFFFFF",
      "button-text-source": "#004780",
      "button-text-text": "#FFFFFF",
      "button-text-hover": "#003B6A",
      "button-text-active": "#003158",
      "button-text-hover-text": "#FFFFFF",
      "button-text-active-text": "#FFFFFF",
      "state-default-50": "#F4F9FF",
      "state-default-100": "#CEE4FB",
      "state-default-200": "#AECEF0",
      "state-default-300": "#92B7E0",
      "state-default-400": "#78A2CF",
      "state-default-500": "#5E8CBD",
      "state-default-600": "#49719C",
      "state-default-700": "#36577B",
      "state-default-800": "#243F5B",
      "state-default-900": "#14283C",
      "state-default-950": "#0C1219",
      "state-hover-50": "#F4F9FF",
      "state-hover-100": "#DBEBFD",
      "state-hover-200": "#C2DCFA",
      "state-hover-300": "#AECEF0",
      "state-hover-400": "#9BBFE6",
      "state-hover-500": "#89B0DB",
      "state-hover-600": "#6B8DB2",
      "state-hover-700": "#4F6B8A",
      "state-hover-800": "#354B64",
      "state-hover-900": "#1E2D3F",
      "state-hover-950": "#0D1218",
      "state-focus-50": "#FFF8EA",
      "state-focus-100": "#FFEDCA",
      "state-focus-200": "#FDE2AD",
      "state-focus-300": "#FBD78D",
      "state-focus-400": "#FBCC66",
      "state-focus-500": "#FBBF24",
      "state-focus-600": "#C6982D",
      "state-focus-700": "#98720D",
      "state-focus-800": "#694F0E",
      "state-focus-900": "#3E2E08",
      "state-focus-950": "#181002",
      "state-active-50": "#F4F9FF",
      "state-active-100": "#CEE4FB",
      "state-active-200": "#AECEF0",
      "state-active-300": "#92B7E0",
      "state-active-400": "#78A2CF",
      "state-active-500": "#5E8CBD",
      "state-active-600": "#49719C",
      "state-active-700": "#36577B",
      "state-active-800": "#243F5B",
      "state-active-900": "#14283C",
      "state-active-950": "#0C1219",
      "state-selected-50": "#F4F9FF",
      "state-selected-100": "#CEE4FB",
      "state-selected-200": "#AECEF0",
      "state-selected-300": "#92B7E0",
      "state-selected-400": "#78A2CF",
      "state-selected-500": "#5E8CBD",
      "state-selected-600": "#49719C",
      "state-selected-700": "#36577B",
      "state-selected-800": "#243F5B",
      "state-selected-900": "#14283C",
      "state-selected-950": "#0C1219",
      "state-disabled-50": "#F4F9FF",
      "state-disabled-100": "#CEE4FB",
      "state-disabled-200": "#AECEF0",
      "state-disabled-300": "#92B7E0",
      "state-disabled-400": "#78A2CF",
      "state-disabled-500": "#5E8CBD",
      "state-disabled-600": "#49719C",
      "state-disabled-700": "#36577B",
      "state-disabled-800": "#243F5B",
      "state-disabled-900": "#14283C",
      "state-disabled-950": "#0C1219",
      "state-loading-50": "#F4F9FF",
      "state-loading-100": "#CEE4FB",
      "state-loading-200": "#AECEF0",
      "state-loading-300": "#92B7E0",
      "state-loading-400": "#78A2CF",
      "state-loading-500": "#5E8CBD",
      "state-loading-600": "#49719C",
      "state-loading-700": "#36577B",
      "state-loading-800": "#243F5B",
      "state-loading-900": "#14283C",
      "state-loading-950": "#0C1219",
      "state-invalid-50": "#FFF6F6",
      "state-invalid-100": "#FDE7E6",
      "state-invalid-200": "#FCD7D7",
      "state-invalid-300": "#FEC6C6",
      "state-invalid-400": "#FCB6B6",
      "state-invalid-500": "#FCA5A5",
      "state-invalid-600": "#CC8181",
      "state-invalid-700": "#9E5F60",
      "state-invalid-800": "#714041",
      "state-invalid-900": "#462424",
      "state-invalid-950": "#1A0E0E",
      "state-success-50": "#EBFEEF",
      "state-success-100": "#BFFFCE",
      "state-success-200": "#A2F8B9",
      "state-success-300": "#87F0A5",
      "state-success-400": "#6AE792",
      "state-success-500": "#4ADE80",
      "state-success-600": "#2CB361",
      "state-success-700": "#098945",
      "state-success-800": "#0F5F30",
      "state-success-900": "#0A391C",
      "state-success-950": "#041609",
      "state-readonly-50": "#F5F9FF",
      "state-readonly-100": "#C2CEDE",
      "state-readonly-200": "#95A4B8",
      "state-readonly-300": "#6B7C93",
      "state-readonly-400": "#44566E",
      "state-readonly-500": "#20324B",
      "state-readonly-600": "#1B2B41",
      "state-readonly-700": "#172537",
      "state-readonly-800": "#131E2E",
      "state-readonly-900": "#101823",
      "state-readonly-950": "#0F1216",
      "button-primary-state-default-50": "#F4F9FF",
      "button-primary-state-default-100": "#B7D5F7",
      "button-primary-state-default-200": "#89B0DB",
      "button-primary-state-default-300": "#5E8CBD",
      "button-primary-state-default-400": "#34699F",
      "button-primary-state-default-500": "#004780",
      "button-primary-state-default-600": "#0D3C68",
      "button-primary-state-default-700": "#093156",
      "button-primary-state-default-800": "#012648",
      "button-primary-state-default-900": "#031C35",
      "button-primary-state-default-950": "#0A121B",
      "button-primary-state-hover-50": "#F4F9FF",
      "button-primary-state-hover-100": "#B7D2EF",
      "button-primary-state-hover-200": "#88AACF",
      "button-primary-state-hover-300": "#5C84AD",
      "button-primary-state-hover-400": "#325F8B",
      "button-primary-state-hover-500": "#003B6A",
      "button-primary-state-hover-600": "#00325C",
      "button-primary-state-hover-700": "#012A4D",
      "button-primary-state-hover-800": "#03223E",
      "button-primary-state-hover-900": "#051A2F",
      "button-primary-state-hover-950": "#0B121A",
      "button-primary-state-focus-50": "#FFF7F1",
      "button-primary-state-focus-100": "#FDD7BA",
      "button-primary-state-focus-200": "#F1BB8F",
      "button-primary-state-focus-300": "#DFA06C",
      "button-primary-state-focus-400": "#CC8648",
      "button-primary-state-focus-500": "#B86C20",
      "button-primary-state-focus-600": "#98560F",
      "button-primary-state-focus-700": "#784101",
      "button-primary-state-focus-800": "#563009",
      "button-primary-state-focus-900": "#391D03",
      "button-primary-state-focus-950": "#1A0F06",
      "button-primary-state-active-50": "#F4F9FE",
      "button-primary-state-active-100": "#B7CFE8",
      "button-primary-state-active-200": "#87A5C4",
      "button-primary-state-active-300": "#5A7DA0",
      "button-primary-state-active-400": "#2F567B",
      "button-primary-state-active-500": "#003158",
      "button-primary-state-active-600": "#012B4D",
      "button-primary-state-active-700": "#022442",
      "button-primary-state-active-800": "#041E36",
      "button-primary-state-active-900": "#06182A",
      "button-primary-state-active-950": "#0C1219",
      "button-primary-state-selected-50": "#FFF7F1",
      "button-primary-state-selected-100": "#FDD7BA",
      "button-primary-state-selected-200": "#F1BB8F",
      "button-primary-state-selected-300": "#DFA06C",
      "button-primary-state-selected-400": "#CC8648",
      "button-primary-state-selected-500": "#B86C20",
      "button-primary-state-selected-600": "#98560F",
      "button-primary-state-selected-700": "#784101",
      "button-primary-state-selected-800": "#563009",
      "button-primary-state-selected-900": "#391D03",
      "button-primary-state-selected-950": "#1A0F06",
      "button-primary-state-disabled-50": "#F4F9FF",
      "button-primary-state-disabled-100": "#B7D5F7",
      "button-primary-state-disabled-200": "#89B0DB",
      "button-primary-state-disabled-300": "#5E8CBD",
      "button-primary-state-disabled-400": "#34699F",
      "button-primary-state-disabled-500": "#004780",
      "button-primary-state-disabled-600": "#0D3C68",
      "button-primary-state-disabled-700": "#093156",
      "button-primary-state-disabled-800": "#012648",
      "button-primary-state-disabled-900": "#031C35",
      "button-primary-state-disabled-950": "#0A121B",
      "button-primary-state-loading-50": "#F4F9FF",
      "button-primary-state-loading-100": "#B7D5F7",
      "button-primary-state-loading-200": "#89B0DB",
      "button-primary-state-loading-300": "#5E8CBD",
      "button-primary-state-loading-400": "#34699F",
      "button-primary-state-loading-500": "#004780",
      "button-primary-state-loading-600": "#0D3C68",
      "button-primary-state-loading-700": "#093156",
      "button-primary-state-loading-800": "#012648",
      "button-primary-state-loading-900": "#031C35",
      "button-primary-state-loading-950": "#0A121B",
      "button-secondary-state-default-50": "#F5F9FC",
      "button-secondary-state-default-100": "#CED7DE",
      "button-secondary-state-default-200": "#AAB6BF",
      "button-secondary-state-default-300": "#8896A0",
      "button-secondary-state-default-400": "#687782",
      "button-secondary-state-default-500": "#495965",
      "button-secondary-state-default-600": "#3C4A54",
      "button-secondary-state-default-700": "#2F3B44",
      "button-secondary-state-default-800": "#232D34",
      "button-secondary-state-default-900": "#181F24",
      "button-secondary-state-default-950": "#0F1214",
      "button-secondary-state-hover-50": "#F6F9FB",
      "button-secondary-state-hover-100": "#CCD4DA",
      "button-secondary-state-hover-200": "#A5AFB7",
      "button-secondary-state-hover-300": "#808C95",
      "button-secondary-state-hover-400": "#5E6A74",
      "button-secondary-state-hover-500": "#3D4A54",
      "button-secondary-state-hover-600": "#333E47",
      "button-secondary-state-hover-700": "#29323A",
      "button-secondary-state-hover-800": "#1F272D",
      "button-secondary-state-hover-900": "#171C21",
      "button-secondary-state-hover-950": "#101214",
      "button-secondary-state-focus-50": "#FFF7F1",
      "button-secondary-state-focus-100": "#FDD7BA",
      "button-secondary-state-focus-200": "#F1BB8F",
      "button-secondary-state-focus-300": "#DFA06C",
      "button-secondary-state-focus-400": "#CC8648",
      "button-secondary-state-focus-500": "#B86C20",
      "button-secondary-state-focus-600": "#98560F",
      "button-secondary-state-focus-700": "#784101",
      "button-secondary-state-focus-800": "#563009",
      "button-secondary-state-focus-900": "#391D03",
      "button-secondary-state-focus-950": "#1A0F06",
      "button-secondary-state-active-50": "#F6F9FB",
      "button-secondary-state-active-100": "#C9D0D6",
      "button-secondary-state-active-200": "#A0A9B0",
      "button-secondary-state-active-300": "#79838B",
      "button-secondary-state-active-400": "#545F68",
      "button-secondary-state-active-500": "#323D46",
      "button-secondary-state-active-600": "#2A343C",
      "button-secondary-state-active-700": "#232B32",
      "button-secondary-state-active-800": "#1C2228",
      "button-secondary-state-active-900": "#151A1E",
      "button-secondary-state-active-950": "#101213",
      "button-secondary-state-selected-50": "#FFF7F1",
      "button-secondary-state-selected-100": "#FDD7BA",
      "button-secondary-state-selected-200": "#F1BB8F",
      "button-secondary-state-selected-300": "#DFA06C",
      "button-secondary-state-selected-400": "#CC8648",
      "button-secondary-state-selected-500": "#B86C20",
      "button-secondary-state-selected-600": "#98560F",
      "button-secondary-state-selected-700": "#784101",
      "button-secondary-state-selected-800": "#563009",
      "button-secondary-state-selected-900": "#391D03",
      "button-secondary-state-selected-950": "#1A0F06",
      "button-secondary-state-disabled-50": "#F5F9FC",
      "button-secondary-state-disabled-100": "#CED7DE",
      "button-secondary-state-disabled-200": "#AAB6BF",
      "button-secondary-state-disabled-300": "#8896A0",
      "button-secondary-state-disabled-400": "#687782",
      "button-secondary-state-disabled-500": "#495965",
      "button-secondary-state-disabled-600": "#3C4A54",
      "button-secondary-state-disabled-700": "#2F3B44",
      "button-secondary-state-disabled-800": "#232D34",
      "button-secondary-state-disabled-900": "#181F24",
      "button-secondary-state-disabled-950": "#0F1214",
      "button-secondary-state-loading-50": "#F5F9FC",
      "button-secondary-state-loading-100": "#CED7DE",
      "button-secondary-state-loading-200": "#AAB6BF",
      "button-secondary-state-loading-300": "#8896A0",
      "button-secondary-state-loading-400": "#687782",
      "button-secondary-state-loading-500": "#495965",
      "button-secondary-state-loading-600": "#3C4A54",
      "button-secondary-state-loading-700": "#2F3B44",
      "button-secondary-state-loading-800": "#232D34",
      "button-secondary-state-loading-900": "#181F24",
      "button-secondary-state-loading-950": "#0F1214",
      "button-accent-state-default-50": "#F7FCE0",
      "button-accent-state-default-100": "#EDF8B0",
      "button-accent-state-default-200": "#E4F191",
      "button-accent-state-default-300": "#DCEA73",
      "button-accent-state-default-400": "#D3E354",
      "button-accent-state-default-500": "#CBDB2A",
      "button-accent-state-default-600": "#A1AE30",
      "button-accent-state-default-700": "#798311",
      "button-accent-state-default-800": "#535A10",
      "button-accent-state-default-900": "#303509",
      "button-accent-state-default-950": "#111301",
      "button-accent-state-hover-50": "#F7FCE3",
      "button-accent-state-hover-100": "#E6F0B2",
      "button-accent-state-hover-200": "#D6E290",
      "button-accent-state-hover-300": "#C6D370",
      "button-accent-state-hover-400": "#B7C54E",
      "button-accent-state-hover-500": "#A8B623",
      "button-accent-state-hover-600": "#869129",
      "button-accent-state-hover-700": "#666F12",
      "button-accent-state-hover-800": "#474E11",
      "button-accent-state-hover-900": "#2B2F04",
      "button-accent-state-hover-950": "#111303",
      "button-accent-state-focus-50": "#FFF7F1",
      "button-accent-state-focus-100": "#FDD7BA",
      "button-accent-state-focus-200": "#F1BB8F",
      "button-accent-state-focus-300": "#DFA06C",
      "button-accent-state-focus-400": "#CC8648",
      "button-accent-state-focus-500": "#B86C20",
      "button-accent-state-focus-600": "#98560F",
      "button-accent-state-focus-700": "#784101",
      "button-accent-state-focus-800": "#563009",
      "button-accent-state-focus-900": "#391D03",
      "button-accent-state-focus-950": "#1A0F06",
      "button-accent-state-active-50": "#F7FBE6",
      "button-accent-state-active-100": "#E0E8B4",
      "button-accent-state-active-200": "#CAD48F",
      "button-accent-state-active-300": "#B5C06C",
      "button-accent-state-active-400": "#A0AB49",
      "button-accent-state-active-500": "#8C971D",
      "button-accent-state-active-600": "#717A05",
      "button-accent-state-active-700": "#575E12",
      "button-accent-state-active-800": "#3E4304",
      "button-accent-state-active-900": "#272A01",
      "button-accent-state-active-950": "#111305",
      "button-accent-state-selected-50": "#FFF7F1",
      "button-accent-state-selected-100": "#FDD7BA",
      "button-accent-state-selected-200": "#F1BB8F",
      "button-accent-state-selected-300": "#DFA06C",
      "button-accent-state-selected-400": "#CC8648",
      "button-accent-state-selected-500": "#B86C20",
      "button-accent-state-selected-600": "#98560F",
      "button-accent-state-selected-700": "#784101",
      "button-accent-state-selected-800": "#563009",
      "button-accent-state-selected-900": "#391D03",
      "button-accent-state-selected-950": "#1A0F06",
      "button-accent-state-disabled-50": "#F7FCE0",
      "button-accent-state-disabled-100": "#EDF8B0",
      "button-accent-state-disabled-200": "#E4F191",
      "button-accent-state-disabled-300": "#DCEA73",
      "button-accent-state-disabled-400": "#D3E354",
      "button-accent-state-disabled-500": "#CBDB2A",
      "button-accent-state-disabled-600": "#A1AE30",
      "button-accent-state-disabled-700": "#798311",
      "button-accent-state-disabled-800": "#535A10",
      "button-accent-state-disabled-900": "#303509",
      "button-accent-state-disabled-950": "#111301",
      "button-accent-state-loading-50": "#F7FCE0",
      "button-accent-state-loading-100": "#EDF8B0",
      "button-accent-state-loading-200": "#E4F191",
      "button-accent-state-loading-300": "#DCEA73",
      "button-accent-state-loading-400": "#D3E354",
      "button-accent-state-loading-500": "#CBDB2A",
      "button-accent-state-loading-600": "#A1AE30",
      "button-accent-state-loading-700": "#798311",
      "button-accent-state-loading-800": "#535A10",
      "button-accent-state-loading-900": "#303509",
      "button-accent-state-loading-950": "#111301",
      "button-outline-state-default-50": "#F8F8F8",
      "button-outline-state-default-100": "#FAFAFA",
      "button-outline-state-default-200": "#FBFBFB",
      "button-outline-state-default-300": "#FCFCFC",
      "button-outline-state-default-400": "#FEFEFE",
      "button-outline-state-default-500": "#FFFFFF",
      "button-outline-state-default-600": "#C9C9C9",
      "button-outline-state-default-700": "#969696",
      "button-outline-state-default-800": "#656565",
      "button-outline-state-default-900": "#393939",
      "button-outline-state-default-950": "#121212",
      "button-outline-state-hover-50": "#F4F9FF",
      "button-outline-state-hover-100": "#B7D2EF",
      "button-outline-state-hover-200": "#88AACF",
      "button-outline-state-hover-300": "#5C84AD",
      "button-outline-state-hover-400": "#325F8B",
      "button-outline-state-hover-500": "#003B6A",
      "button-outline-state-hover-600": "#00325C",
      "button-outline-state-hover-700": "#012A4D",
      "button-outline-state-hover-800": "#03223E",
      "button-outline-state-hover-900": "#051A2F",
      "button-outline-state-hover-950": "#0B121A",
      "button-outline-state-focus-50": "#FFF7F1",
      "button-outline-state-focus-100": "#FDD7BA",
      "button-outline-state-focus-200": "#F1BB8F",
      "button-outline-state-focus-300": "#DFA06C",
      "button-outline-state-focus-400": "#CC8648",
      "button-outline-state-focus-500": "#B86C20",
      "button-outline-state-focus-600": "#98560F",
      "button-outline-state-focus-700": "#784101",
      "button-outline-state-focus-800": "#563009",
      "button-outline-state-focus-900": "#391D03",
      "button-outline-state-focus-950": "#1A0F06",
      "button-outline-state-active-50": "#F4F9FE",
      "button-outline-state-active-100": "#B7CFE8",
      "button-outline-state-active-200": "#87A5C4",
      "button-outline-state-active-300": "#5A7DA0",
      "button-outline-state-active-400": "#2F567B",
      "button-outline-state-active-500": "#003158",
      "button-outline-state-active-600": "#012B4D",
      "button-outline-state-active-700": "#022442",
      "button-outline-state-active-800": "#041E36",
      "button-outline-state-active-900": "#06182A",
      "button-outline-state-active-950": "#0C1219",
      "button-outline-state-selected-50": "#FFF7F1",
      "button-outline-state-selected-100": "#FDD7BA",
      "button-outline-state-selected-200": "#F1BB8F",
      "button-outline-state-selected-300": "#DFA06C",
      "button-outline-state-selected-400": "#CC8648",
      "button-outline-state-selected-500": "#B86C20",
      "button-outline-state-selected-600": "#98560F",
      "button-outline-state-selected-700": "#784101",
      "button-outline-state-selected-800": "#563009",
      "button-outline-state-selected-900": "#391D03",
      "button-outline-state-selected-950": "#1A0F06",
      "button-outline-state-disabled-50": "#F8F8F8",
      "button-outline-state-disabled-100": "#FAFAFA",
      "button-outline-state-disabled-200": "#FBFBFB",
      "button-outline-state-disabled-300": "#FCFCFC",
      "button-outline-state-disabled-400": "#FEFEFE",
      "button-outline-state-disabled-500": "#FFFFFF",
      "button-outline-state-disabled-600": "#C9C9C9",
      "button-outline-state-disabled-700": "#969696",
      "button-outline-state-disabled-800": "#656565",
      "button-outline-state-disabled-900": "#393939",
      "button-outline-state-disabled-950": "#121212",
      "button-outline-state-loading-50": "#F8F8F8",
      "button-outline-state-loading-100": "#FAFAFA",
      "button-outline-state-loading-200": "#FBFBFB",
      "button-outline-state-loading-300": "#FCFCFC",
      "button-outline-state-loading-400": "#FEFEFE",
      "button-outline-state-loading-500": "#FFFFFF",
      "button-outline-state-loading-600": "#C9C9C9",
      "button-outline-state-loading-700": "#969696",
      "button-outline-state-loading-800": "#656565",
      "button-outline-state-loading-900": "#393939",
      "button-outline-state-loading-950": "#121212",
      "button-text-state-default-50": "#F8F8F8",
      "button-text-state-default-100": "#FAFAFA",
      "button-text-state-default-200": "#FBFBFB",
      "button-text-state-default-300": "#FCFCFC",
      "button-text-state-default-400": "#FEFEFE",
      "button-text-state-default-500": "#FFFFFF",
      "button-text-state-default-600": "#C9C9C9",
      "button-text-state-default-700": "#969696",
      "button-text-state-default-800": "#656565",
      "button-text-state-default-900": "#393939",
      "button-text-state-default-950": "#121212",
      "button-text-state-hover-50": "#F4F9FF",
      "button-text-state-hover-100": "#B7D2EF",
      "button-text-state-hover-200": "#88AACF",
      "button-text-state-hover-300": "#5C84AD",
      "button-text-state-hover-400": "#325F8B",
      "button-text-state-hover-500": "#003B6A",
      "button-text-state-hover-600": "#00325C",
      "button-text-state-hover-700": "#012A4D",
      "button-text-state-hover-800": "#03223E",
      "button-text-state-hover-900": "#051A2F",
      "button-text-state-hover-950": "#0B121A",
      "button-text-state-focus-50": "#FFF7F1",
      "button-text-state-focus-100": "#FDD7BA",
      "button-text-state-focus-200": "#F1BB8F",
      "button-text-state-focus-300": "#DFA06C",
      "button-text-state-focus-400": "#CC8648",
      "button-text-state-focus-500": "#B86C20",
      "button-text-state-focus-600": "#98560F",
      "button-text-state-focus-700": "#784101",
      "button-text-state-focus-800": "#563009",
      "button-text-state-focus-900": "#391D03",
      "button-text-state-focus-950": "#1A0F06",
      "button-text-state-active-50": "#F4F9FE",
      "button-text-state-active-100": "#B7CFE8",
      "button-text-state-active-200": "#87A5C4",
      "button-text-state-active-300": "#5A7DA0",
      "button-text-state-active-400": "#2F567B",
      "button-text-state-active-500": "#003158",
      "button-text-state-active-600": "#012B4D",
      "button-text-state-active-700": "#022442",
      "button-text-state-active-800": "#041E36",
      "button-text-state-active-900": "#06182A",
      "button-text-state-active-950": "#0C1219",
      "button-text-state-selected-50": "#FFF7F1",
      "button-text-state-selected-100": "#FDD7BA",
      "button-text-state-selected-200": "#F1BB8F",
      "button-text-state-selected-300": "#DFA06C",
      "button-text-state-selected-400": "#CC8648",
      "button-text-state-selected-500": "#B86C20",
      "button-text-state-selected-600": "#98560F",
      "button-text-state-selected-700": "#784101",
      "button-text-state-selected-800": "#563009",
      "button-text-state-selected-900": "#391D03",
      "button-text-state-selected-950": "#1A0F06",
      "button-text-state-disabled-50": "#F8F8F8",
      "button-text-state-disabled-100": "#FAFAFA",
      "button-text-state-disabled-200": "#FBFBFB",
      "button-text-state-disabled-300": "#FCFCFC",
      "button-text-state-disabled-400": "#FEFEFE",
      "button-text-state-disabled-500": "#FFFFFF",
      "button-text-state-disabled-600": "#C9C9C9",
      "button-text-state-disabled-700": "#969696",
      "button-text-state-disabled-800": "#656565",
      "button-text-state-disabled-900": "#393939",
      "button-text-state-disabled-950": "#121212",
      "button-text-state-loading-50": "#F8F8F8",
      "button-text-state-loading-100": "#FAFAFA",
      "button-text-state-loading-200": "#FBFBFB",
      "button-text-state-loading-300": "#FCFCFC",
      "button-text-state-loading-400": "#FEFEFE",
      "button-text-state-loading-500": "#FFFFFF",
      "button-text-state-loading-600": "#C9C9C9",
      "button-text-state-loading-700": "#969696",
      "button-text-state-loading-800": "#656565",
      "button-text-state-loading-900": "#393939",
      "button-text-state-loading-950": "#121212"
    }
  };

  // js/theme-defaults.js
  var THEMES = ["Light", "Dark"];
  var SITE_BRAND_REFERENCES = Object.entries(site_theme_default.Light).filter(([name]) => name.startsWith("brand-")).map(([cssName, hex]) => {
    const words = cssName.slice("brand-".length).replaceAll("-", " ");
    return { name: words[0].toUpperCase() + words.slice(1), hex, cssName: `--${cssName}` };
  });
  var SITE_BRANDS = [
    ["Neutrals", site_theme_default.Light["neutral-500"]],
    ["Brand 1", site_theme_default.Light["brand-blue"]],
    ["Brand 2", site_theme_default.Light["brand-dark-grey"]],
    ...SITE_BRAND_REFERENCES.filter(({ cssName }) => !["--brand-blue", "--brand-dark-grey"].includes(cssName)).map(({ name, hex }) => [name, hex])
  ];
  var keyOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  var siteToken = (hex) => `color.site.${hex.slice(1).toLowerCase()}`;
  function defaultColor(role, theme) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i;
    const values = __spreadValues(__spreadValues({}, site_theme_default.Light), site_theme_default[theme]);
    const dark = theme === "Dark";
    const name = role.name.toLowerCase();
    const key = keyOf(name);
    if (values[key]) return values[key];
    const neutral = (step) => {
      var _a2;
      return (_a2 = values[`neutral-${dark ? 1e3 - step : step}`]) != null ? _a2 : values[dark ? "surface-muted" : "surface"];
    };
    if (role.group.endsWith(" action")) {
      const variant = role.group.replace(" action", "").toLowerCase();
      const family = variant === "destructive" ? "danger" : ["outline", "text"].includes(variant) ? "primary" : variant;
      if (name.includes("disabled")) return name.startsWith("on ") ? values["text-muted"] : values["border"];
      if (name.startsWith("on ")) return (_a = values[`on-${family}`]) != null ? _a : dark ? values.text : values.surface;
      if (["outline", "text"].includes(variant) && name === `${variant} action`) return values.surface;
      if (name.includes("hover")) return (_c = (_b = values[`${family}-hover`]) != null ? _b : values[`button-${variant}-hover`]) != null ? _c : values[family];
      if (name.includes("active") || name.includes("selected")) return (_e = (_d = values[`button-${variant}-active`]) != null ? _d : values[`${family}-700`]) != null ? _e : values[family];
      return (_f = values[family]) != null ? _f : values.primary;
    }
    if (role.group === "Feedback") {
      const status = name.replace(/^on /, "").split(" ")[0];
      const family = status === "info" ? "primary" : status;
      if (name.startsWith("on ")) return (_g = values[`on-${family}`]) != null ? _g : dark ? values.background : values.surface;
      return (_h = values[`${family}-${dark ? 1e3 - role.step : role.step}`]) != null ? _h : values[family];
    }
    if (role.group === "Form controls") {
      if (name.includes("invalid") || name.includes("required")) return name.includes("background") ? values[`danger-${dark ? 900 : 50}`] : values.danger;
      if (name.includes("valid")) return name.includes("background") ? values[`success-${dark ? 900 : 50}`] : values.success;
      if (name.includes("focus")) return name.includes("background") ? values.surface : values.focus;
      if (name.includes("border")) return values["control-border"];
      if (name.includes("background")) return name.includes("disabled") || name.includes("readonly") ? values["surface-muted"] : values.surface;
      if (name.includes("placeholder") || name.includes("helper") || name.includes("disabled")) return values["text-muted"];
      return values.text;
    }
    if (role.group === "Links") return values[name.includes("hover") || name.includes("active") ? "primary-hover" : name.includes("disabled") ? "text-muted" : "primary"];
    if (role.group === "Text") return name.includes("inverse") ? values.surface : name.includes("muted") || name.includes("subtle") || name.includes("disabled") || name === "placeholder" ? values["text-muted"] : values.text;
    if (role.group === "Surfaces") return name.includes("inverse") ? values.text : values["surface-muted"];
    if (role.group === "Borders and focus") return name.includes("focus") ? values.focus : values.border;
    if (role.group === "Selection") {
      if (name.includes("disabled")) return values[name.includes("mark") ? "text-muted" : "border"];
      if (name.includes("mark")) return values["on-primary"];
      if (name.includes("text")) return values.text;
      if (name.includes("unchecked") && name.includes("background")) return values.surface;
      return values.primary;
    }
    return neutral((_i = role.step) != null ? _i : 500);
  }
  var SITE_DEFAULTS = SEMANTIC_ROLES.map((role) => __spreadProps(__spreadValues({}, role), {
    sourceLight: siteToken(defaultColor(role, "Light")),
    sourceDark: siteToken(defaultColor(role, "Dark"))
  }));
  var SITE_SOURCES = new Map(SEMANTIC_ROLES.flatMap((role) => THEMES.map((theme) => {
    const hex = defaultColor(role, theme);
    return [siteToken(hex), { token: siteToken(hex), hex }];
  })));

  // js/role-identity.js
  function semanticIdentity(role) {
    if (typeof role.name !== "string" || !role.name.trim() || role.name.trim().length > 40) throw new Error("Give each role a canonical name of 1\u201340 characters.");
    const key = keyOf(role.name.trim());
    if (!key) throw new Error("Use a letter or number in canonical role names.");
    const id = `color.semantic.${key}`;
    if (role.id !== void 0 && role.id !== id) throw new Error("Keep a role's canonical name and identity together; edit its display label instead.");
    const displayName = role.displayName === void 0 ? role.name : role.displayName;
    if (typeof displayName !== "string" || !displayName.trim() || displayName.trim().length > 40) throw new Error("Give each semantic role a display label of 1\u201340 characters.");
    return { id, displayName: displayName.trim() };
  }
  var roleLabel = (role) => {
    var _a;
    return (_a = role.displayName) != null ? _a : role.name;
  };

  // js/palette-model.js
  function namedColor(value, kind) {
    if (!value || typeof value.name !== "string" || !value.name.trim() || value.name.trim().length > 40) {
      throw new Error(`Give each ${kind} a name of 1\u201340 characters.`);
    }
    if (typeof value.hex !== "string" || !/^#[0-9a-f]{6}$/i.test(value.hex)) {
      throw new Error(`Enter a six-digit HEX color for ${value.name}.`);
    }
    const name = value.name.trim();
    const key = keyOf(name);
    if (!key) throw new Error(`Use at least one letter or number in ${kind} names.`);
    return { name, key, hex: value.hex.toUpperCase() };
  }
  function buildFoundation(input) {
    var _a;
    if (!input || typeof input.name !== "string" || !input.name.trim() || input.name.trim().length > 100) {
      throw new Error("Enter a palette name of 1\u2013100 characters.");
    }
    if (!Array.isArray(input.brands) || !input.brands.length || input.brands.length > MAX_BRAND_COLORS) {
      throw new Error(`Add between 1 and ${MAX_BRAND_COLORS} brand colors.`);
    }
    if (input.anchors !== void 0 && (!Array.isArray(input.anchors) || input.anchors.length > 12)) {
      throw new Error("Use up to 12 UI anchors.");
    }
    const brands = input.brands.map((value) => namedColor(value, "brand color"));
    const anchors = ((_a = input.anchors) != null ? _a : []).map((value) => namedColor(value, "UI anchor"));
    for (const group2 of [brands, anchors]) {
      if (new Set(group2.map((value) => value.key)).size !== group2.length) {
        throw new Error("Use distinct names within brand colors and UI anchors.");
      }
    }
    for (const brand of brands) brand.ramp = RampGenerator.generate(brand.hex, brand.key);
    for (const anchor of anchors) anchor.token = `color.ui.${anchor.key}`;
    const sources = new Map([...SITE_SOURCES, ...brands.flatMap((brand) => brand.ramp.map((token) => [token.token, token]))]);
    return { name: input.name.trim(), brands, anchors, sources };
  }
  function resolvePalette({ name, brands, anchors, sources }, assignments = []) {
    if (!Array.isArray(assignments) || assignments.length > MAX_SEMANTIC_ROLES) {
      throw new Error(`Use up to ${MAX_SEMANTIC_ROLES} semantic color roles.`);
    }
    const semantics = orderSemanticRoles(assignments.map((role) => {
      var _a, _b, _c;
      const source = sources.get((_a = role == null ? void 0 : role.sourceLight) != null ? _a : role == null ? void 0 : role.source);
      if (!source) throw new Error(`Select a ramp shade for ${(role == null ? void 0 : role.name) || "each semantic role"}.`);
      const darkSource = sources.get((_c = (_b = role.sourceDark) != null ? _b : role.source) != null ? _c : role.sourceLight);
      if (!darkSource) throw new Error(`Select a Dark shade for ${role.name}.`);
      const named = namedColor({ name: role.name, hex: source.hex }, "semantic role");
      const group2 = typeof role.group === "string" && role.group.trim() ? role.group.trim().slice(0, 40) : "Custom";
      return __spreadProps(__spreadValues(__spreadValues({}, named), semanticIdentity(__spreadProps(__spreadValues({}, role), { name: named.name }))), {
        group: group2,
        advanced: role.advanced === true || isAdvancedRole({ name: named.name, group: group2 }),
        token: `color.semantic.${named.key}`,
        source: source.token,
        sourceLight: source.token,
        sourceDark: darkSource.token,
        hexDark: darkSource.hex
      });
    }));
    if (new Set(semantics.map((role) => role.key)).size !== semantics.length) {
      throw new Error("Use distinct semantic role names.");
    }
    const tokenNames = [...brands.flatMap((brand) => brand.ramp.map((token) => token.token)), ...anchors.map((anchor) => anchor.token), ...semantics.map((role) => role.token)];
    if (new Set(tokenNames).size !== tokenNames.length) throw new Error("A brand name conflicts with a reserved UI or semantic token path.");
    return {
      name,
      brands,
      anchors,
      semantics,
      tokens: [
        ...brands.flatMap((brand) => brand.ramp),
        ...[...new Set(semantics.flatMap((role) => [role.sourceLight, role.sourceDark]))].filter((token) => SITE_SOURCES.has(token)).map((token) => SITE_SOURCES.get(token)),
        ...anchors.map((anchor) => ({ token: anchor.token, hex: anchor.hex }))
      ]
    };
  }
  function buildPalette(input) {
    return resolvePalette(buildFoundation(input), input.semantics);
  }
  function buildGenerationPalette(input) {
    var _a;
    const included = (_a = input == null ? void 0 : input.includeAdvancedGroups) != null ? _a : [];
    if (!Array.isArray(included) || included.some((group2) => typeof group2 !== "string")) {
      throw new Error("Choose the categories whose advanced roles should be generated.");
    }
    const groups = new Set(included);
    if (!Array.isArray(input == null ? void 0 : input.semantics)) return buildPalette(input);
    const semantics = input.semantics.filter((role) => {
      const name = typeof (role == null ? void 0 : role.name) === "string" ? role.name.trim() : "";
      const group2 = typeof (role == null ? void 0 : role.group) === "string" ? role.group.trim().slice(0, 40) : "";
      const advanced = (role == null ? void 0 : role.advanced) === true || isAdvancedRole({ name, group: group2 });
      return !advanced || groups.has(group2);
    });
    return buildPalette(__spreadProps(__spreadValues({}, input), { semantics }));
  }

  // js/layout-model.js
  function resolveLayoutModel(tree, styles) {
    const visit = (part) => {
      var _a, _b, _c;
      const attributes = part.attributes, declared = (_a = part.layout) != null ? _a : {};
      const icon = attributes["data-asset-kind"] === "icon";
      const checkbox = part.tag === "input" && attributes.type === "checkbox";
      const choice = part.tag === "label" && part.children.some((child) => child.tag === "input" && child.attributes.type === "checkbox");
      const button3 = Boolean(attributes["data-button-state"] || attributes["data-asset-button"]);
      const row = ["roles", "choice"].includes(attributes["data-layout"]) || choice || button3 && part.children.some((child) => child.attributes["data-asset-kind"] === "icon");
      part.nativeLayout = __spreadValues(__spreadValues(__spreadValues({
        direction: row ? "row" : "column",
        sizing: icon || checkbox ? "fixed" : "fill"
      }, icon || checkbox ? { width: 24 } : {}), button3 ? { textAlign: "CENTER" } : {}), declared);
      const measure = /^(\d+(?:\.\d+)?)ch$/.exec((_c = (_b = styles[part.id]) == null ? void 0 : _b.maxInlineSize) != null ? _c : "");
      if (measure) part.nativeLayout.maxTextCh = Number(measure[1]);
      for (const child of part.children) visit(child);
      if (part.nativeLayout.sizing === "hug" && part.children.length && part.children.every((child) => child.nativeLayout.hidden)) part.nativeLayout.hidden = true;
    };
    visit(tree);
    return tree;
  }
  function responsiveFontSize(type, foundations, width = MOBILE_WIDTH) {
    const scale = foundations.fontSize / 14 * (foundations.typeRatio / 1.2) ** 2;
    return Math.max(type.min * scale, Math.min(type.max * scale, width * type.viewportRatio));
  }
  function layoutWidths(part, styles, width) {
    var _a, _b, _c, _d;
    const children = part.children.filter((child) => !child.nativeLayout.hidden);
    const style = (_a = styles[part.id]) != null ? _a : {}, gap = (_b = style.gap) != null ? _b : 8;
    const inner = Math.max(1, width - 2 * ((_d = (_c = style.paddingInline) != null ? _c : style.padding) != null ? _d : 0));
    const preferred = (child) => {
      var _a2, _b2, _c2, _d2, _e;
      if (child.nativeLayout.sizing === "fixed") return child.nativeLayout.width;
      if (child.nativeLayout.sizing !== "hug") return null;
      const childStyle = (_a2 = styles[child.id]) != null ? _a2 : {}, nested = child.children.filter((part2) => !part2.nativeLayout.hidden);
      const sizes = nested.map((part2) => {
        var _a3;
        return (_a3 = preferred(part2)) != null ? _a3 : 24;
      });
      const content = child.nativeLayout.direction === "row" ? sizes.reduce((sum, size) => sum + size, 0) + Math.max(0, sizes.length - 1) * ((_b2 = childStyle.gap) != null ? _b2 : 8) : Math.max(0, ...sizes);
      return Math.max((_c2 = child.nativeLayout.minWidth) != null ? _c2 : 1, content + 2 * ((_e = (_d2 = childStyle.paddingInline) != null ? _d2 : childStyle.padding) != null ? _e : 0));
    };
    const fixed = children.map(preferred);
    const text2 = part.text && part.nativeLayout.direction === "row" ? 1 : 0;
    const fills = fixed.filter((value) => value === null).length + text2;
    const available = inner - fixed.reduce((sum, value) => sum + (value != null ? value : 0), 0) - Math.max(0, children.length + text2 - 1) * gap;
    const share = Math.max(1, available / Math.max(1, fills));
    return { inner, children, widths: children.map((child, index) => {
      var _a2;
      return Math.min(inner, (_a2 = fixed[index]) != null ? _a2 : part.nativeLayout.direction === "row" ? share : inner);
    }), textWidth: text2 ? share : inner };
  }

  // js/figma/text-metrics.js
  function createTextMetrics() {
    const cache = /* @__PURE__ */ new Map();
    return (characters, font, size, available) => {
      const key = `${font.family}/${font.style}/${size}`;
      if (!cache.has(key)) {
        const probe = figma.createText();
        try {
          probe.fontName = font;
          probe.fontSize = size;
          probe.textAutoResize = "WIDTH_AND_HEIGHT";
          probe.characters = "0";
          cache.set(key, probe.width);
        } finally {
          probe.remove();
        }
      }
      return Math.min(available, Math.max(1, characters * cache.get(key)));
    };
  }

  // js/sample-spec.js
  var examples = /* @__PURE__ */ new Map([
    ["Surfaces", ["Order summary", "2 items \xB7 $64.00", "Everyday mini site"]],
    ["Text", ["Delivery by Friday", "Tracking arrives by email.", "Shipping details"]],
    ["Borders and focus", ["Shipping address", "42 Market Street", "Checkout address card"]],
    ["Primary action", ["Place order", "Submit the checkout form.", "Checkout"]],
    ["Secondary action", ["Save for later", "Keep this cart for another visit.", "Shopping cart"]],
    ["Accent action", ["Apply offer", "Use a 15% member discount.", "Member rewards"]],
    ["Destructive action", ["Delete workspace", "Permanently remove shared files.", "Workspace settings"]],
    ["Success action", ["Mark as resolved", "Close the support ticket.", "Support inbox"]],
    ["Warning action", ["Continue offline", "Changes will sync when you reconnect.", "Connection warning"]],
    ["Outline action", ["View invoice", "Open a PDF of the receipt.", "Billing history"]],
    ["Text action", ["Clear filters", "Show all catalog items again.", "Catalog filters"]],
    ["Links", ["Track shipment \u2192", "Open the carrier\u2019s tracking page.", "Order confirmation"]],
    ["Form controls", ["Email address", "name@example.com", "Receipt delivery"]],
    ["Selection", ["Email me order updates", "Get notified when the order ships.", "Notification preferences"]],
    ["Feedback", ["Order received", "Your confirmation email is on its way.", "Checkout status"]]
  ]);
  var feedback = /* @__PURE__ */ new Map([
    ["success", ["Order received", "Your confirmation email is on its way."]],
    ["warning", ["Delivery may be delayed", "Severe weather could add one business day."]],
    ["danger", ["Payment declined", "Check your card details or try another card."]],
    ["info", ["Order shipped", "Follow your package from the order details."]]
  ]);
  function sampleContext(group2) {
    var _a, _b;
    return (_b = (_a = examples.get(group2)) == null ? void 0 : _a[2]) != null ? _b : "Custom component";
  }
  function assignedColor(role, theme) {
    return { hex: theme === "Dark" ? role.hexDark : role.hex, token: role.token };
  }
  var _roles;
  var SampleColors = class {
    constructor(roles2) {
      __privateAdd(this, _roles);
      __privateSet(this, _roles, new Map(roles2.map((role) => [role.name.toLowerCase(), role])));
    }
    role(name) {
      return __privateGet(this, _roles).get(name.toLowerCase());
    }
    color(name, theme) {
      const role = this.role(name);
      return role ? assignedColor(role, theme) : { hex: defaultColor({ name, group: "Surfaces", step: 500 }, theme) };
    }
  };
  _roles = new WeakMap();
  function sampleSpec(role, colors, theme) {
    var _a, _b, _c;
    const own = assignedColor(role, theme);
    const name = role.name.toLowerCase();
    const get = (name2) => colors.color(name2, theme);
    const [label, body3] = (_a = examples.get(role.group)) != null ? _a : ["Project overview", "3 tasks remaining"];
    const spec = {
      kind: "card",
      label,
      body: body3,
      background: get("Surface"),
      foreground: get("Text"),
      border: get("Border"),
      accent: get("Primary action"),
      disabled: name.includes("disabled"),
      role: own
    };
    if (role.group.endsWith(" action")) {
      const action = role.group.replace(" action", "");
      spec.kind = "button";
      const state = (_b = name.match(/\b(hover|active|focus|selected|disabled)\b/)) == null ? void 0 : _b[1];
      const prefix = action === "Text" ? "Text action" : action;
      spec.background = get(state ? `${prefix} ${state}` : role.group);
      spec.foreground = get(`On ${action.toLowerCase()}${state ? ` ${state}` : ""}`);
      spec.border = get(state ? `${action} ${state} border` : `${role.group} border`);
      if (name.startsWith("on ")) spec.foreground = own;
      else if (name.includes("border")) spec.border = own;
      else spec.background = own;
    } else if (role.group === "Text" || role.group === "Links") {
      spec.kind = role.group === "Links" ? "link" : "card";
      spec.foreground = own;
      if (name.includes("inverse")) spec.background = get("Surface inverse");
    } else if (role.group === "Borders and focus") {
      spec.border = own;
    } else if (role.group === "Form controls") {
      spec.kind = "input";
      spec.background = get("Control background");
      spec.foreground = get("Control text");
      spec.border = get("Control border");
      if (name.includes("invalid")) spec.body = "Enter a valid email address.";
      if (name.includes("valid") && !name.includes("invalid")) spec.body = "Email address verified.";
      if (name.includes("helper")) spec.body = "We\u2019ll send your receipt to this address.";
      if (name.includes("required")) spec.label += " *";
      if (name.includes("background")) spec.background = own;
      else if (name.includes("border") || name.includes("caret")) spec.border = own;
      else spec.foreground = own;
    } else if (role.group === "Selection") {
      spec.kind = "checkbox";
      spec.checked = !name.includes("unchecked");
      spec.indeterminate = name.includes("indeterminate");
      spec.background = get(spec.checked ? "Checked background" : "Unchecked background");
      spec.foreground = get("Checked mark");
      if (name.includes("mark") || name.includes("text")) spec.foreground = own;
      else if (name.includes("border")) spec.border = own;
      else spec.background = own;
    } else if (role.group === "Feedback") {
      const status = name.replace(/^on /, "").split(" ")[0];
      spec.kind = "alert";
      [spec.label, spec.body] = (_c = feedback.get(status)) != null ? _c : feedback.get("info");
      spec.background = get(`${status} background`);
      spec.foreground = get(`${status} text`);
      spec.border = get(`${status} border`);
      if (name.includes("text") || name.startsWith("on ")) spec.foreground = own;
      else if (name.includes("border")) spec.border = own;
      else if (name.includes("icon")) spec.accent = own;
      else spec.background = own;
    } else spec.background = own;
    return spec;
  }
  function sampleProperty(spec) {
    if (spec.foreground === spec.role) return "color";
    if (spec.border === spec.role) return "border-color";
    if (spec.accent === spec.role) return "color (status icon)";
    return "background-color";
  }
  function interactionSpec(role, colors, theme, state) {
    let candidate;
    if (role.group.endsWith(" action") && role.name === role.group) {
      const prefix = role.group === "Text action" ? "Text action" : role.group.replace(" action", "");
      candidate = `${prefix} ${state}`;
    } else {
      const names = {
        Surface: `Surface ${state}`,
        Border: `Border ${state}`,
        Link: `Link ${state}`,
        "Control background": `Control ${state} background`,
        "Checked background": `Checked ${state} background`
      };
      candidate = names[role.name];
    }
    const related = candidate ? colors.role(candidate) : void 0;
    return sampleSpec(related && related.name === candidate ? related : role, colors, theme);
  }

  // js/website-token-names.js
  var stableFoundations = Object.entries(site_theme_default.Light).filter(([name, hex]) => /^(brand-|(?:primary|secondary|accent|neutral|success|warning|danger)-\d+$)/.test(name) && (!site_theme_default.Dark[name] || site_theme_default.Dark[name] === hex));
  var foundationNames = new Map(stableFoundations);
  var rampFamilies = { "brand-1": "primary", "brand-2": "secondary", neutrals: "neutral", "accent-green": "accent" };
  function websitePrimitiveName(token) {
    var _a;
    const match = !token.token.startsWith("color.site.") && token.token.match(/^color\.(.+)\.(\d+)$/);
    if (match) {
      const [, family, step] = match;
      const original2 = `${(_a = rampFamilies[family]) != null ? _a : family}-${step}`;
      if (foundationNames.get(original2) === token.hex) return `--${original2}`;
      if (step === "500") {
        const brand = stableFoundations.find(([name, hex]) => name.startsWith("brand-") && hex === token.hex);
        if (brand) return `--${brand[0]}`;
      }
      const generated = `${family}-${step}`;
      return `--${foundationNames.has(generated) ? "custom-" : ""}${generated}`;
    }
    const original = stableFoundations.find(([, hex]) => hex === token.hex);
    return original ? `--${original[0]}` : null;
  }
  function websiteRoleName(role) {
    var _a;
    if (!role.group.endsWith(" action")) return `--${role.key}`;
    const variant = role.group.replace(/ action$/, "").toLowerCase();
    const state = (_a = role.name.toLowerCase().match(/\b(hover|active|focus|selected|disabled)\b/)) == null ? void 0 : _a[1];
    const part = role.name.startsWith("On ") ? state ? `${state}-text` : "text" : role.name.endsWith(" border") ? state ? `${state}-border` : "border" : state != null ? state : "bg";
    return `--button-${variant}-${part}`;
  }
  function websiteTokenSheet(palette, semanticVariables, selectedRole) {
    var _a;
    const primitives = new Map(palette.tokens.map((token) => [token.token, token]));
    const roles2 = palette.semantics.filter((role) => semanticVariables.has(`--${role.key}`));
    const names = new Map(roles2.map((role) => [`--${role.key}`, websiteRoleName(role)]));
    names.set("--spacing", "--space-unit");
    const foundation = /* @__PURE__ */ new Map();
    const sourceValue = (source) => {
      const token = primitives.get(source);
      const name = websitePrimitiveName(token);
      if (!name) return token.hex;
      foundation.set(name, token.hex);
      return `var(${name})`;
    };
    const aliases = (theme) => roles2.map((role) => `  ${websiteRoleName(role)}: ${sourceValue(role[`source${theme}`])};`).join("\n");
    const light = aliases("Light"), dark = aliases("Dark");
    const brand = (_a = palette.brands.find((brand2) => brand2.key !== "neutrals")) != null ? _a : palette.brands[0];
    const example = brand.ramp.find((token) => token.step === 500);
    const exampleName = websitePrimitiveName(example);
    foundation.set(exampleName, example.hex);
    const spaces = [1, 2, 4, 6, 8, 10, 12, 16, 20, 24];
    const known = (name) => name.slice(2) in site_theme_default.Light || name.slice(2) in site_theme_default.Dark || /^--button-(primary|secondary|accent|outline|text)-(bg|text|border|hover|active|hover-text|active-text)$/.test(name);
    const extensions = [.../* @__PURE__ */ new Set([...foundation.keys(), ...roles2.map(websiteRoleName)])].filter((name) => !known(name));
    const root = `:root {
  --space-unit: 4px;
${spaces.map((step) => `  --space-${step}: calc(var(--space-unit) * ${step});`).join("\n")}
${[...foundation].map(([name, hex]) => `  ${name}: ${hex};`).join("\n")}
}`;
    const extensionNote = extensions.length ? `
/* Additional roles/custom ramp steps extend the supplied token system:
   ${extensions.join(", ")} */` : "";
    const css = `/* Basic/Advanced website tokens; values reflect current editor assignments. */
${root}${extensionNote}

:root, [data-theme="light"] {
${light}
}
[data-theme="dark"] {
${dark}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
${dark.split("\n").map((line) => `  ${line}`).join("\n")}
  }
}`;
    const rewrite = (text2) => {
      let result = text2.replace(/--[a-z0-9-]+/g, (name) => {
        var _a2;
        return (_a2 = names.get(name)) != null ? _a2 : name;
      });
      for (const step of spaces) result = result.replaceAll(`calc(var(--space-unit) * ${step})`, `var(--space-${step})`);
      if (selectedRole == null ? void 0 : selectedRole.group.endsWith(" action")) result = result.replaceAll(".button-example", `.ds-button--${selectedRole.group.replace(/ action$/, "").toLowerCase()}`);
      return result;
    };
    const bridge = [
      "  --spacing: var(--space-unit);",
      ...[...foundation].map(([name]) => `  --color-${name.slice(2)}: var(${name});`),
      ...roles2.map((role) => `  --color-${role.key}: var(${websiteRoleName(role)});`)
    ].join("\n");
    const alternative = (selectedRole == null ? void 0 : selectedRole.sourceLight.startsWith("color.site.")) || (selectedRole == null ? void 0 : selectedRole.sourceDark.startsWith("color.site.")) ? `

/* Alternative assignment: select ${brand.name.replace(/\*\//g, "")} / 500 in the editor.
   ${websiteRoleName(selectedRole)}: var(${exampleName}); */` : "";
    return { css, bridge, alternative, rewrite };
  }

  // js/css-tokens.js
  var primitiveVariable = (token) => `--ds-${token.replace(/^color\./, "").replaceAll(".", "-")}`;
  function cssTokenSheet(palette, semanticVariables, selectedRole, website = false) {
    var _a, _b;
    if (website) return websiteTokenSheet(palette, semanticVariables, selectedRole);
    const primitives = new Map(palette.tokens.map((token) => [token.token, token]));
    const semantics = new Map(palette.semantics.map((role) => [`--${role.key}`, role]));
    const usedRoles = [...semanticVariables.keys()].map((key) => semantics.get(key)).filter(Boolean);
    const sources = new Set(usedRoles.flatMap((role) => [role.sourceLight, role.sourceDark]));
    const brand = (_b = (_a = palette.brands.find((brand2) => brand2.ramp.some((token) => sources.has(token.token)))) != null ? _a : palette.brands.find((brand2) => brand2.key !== "neutrals")) != null ? _b : palette.brands[0];
    const exampleSteps = brand.ramp.filter((token) => [500, 700].includes(token.step));
    for (const token of exampleSteps) sources.add(token.token);
    const foundation = [...sources].map((token) => primitives.get(token)).filter(Boolean);
    const root = `:root {
  --spacing: 0.25rem; /* 4px: p-4 = 1rem, p-6 = 1.5rem */
${foundation.map((token) => `  ${primitiveVariable(token.token)}: ${token.hex};`).join("\n")}
}`;
    const aliases = (theme) => usedRoles.map((role) => `  --${role.key}: var(${primitiveVariable(role[`source${theme}`])});`).join("\n");
    const light = aliases("Light"), dark = aliases("Dark");
    const css = `/* 1. Foundation tokens: custom brand/step and preserved site colours */
${root}

/* 2. Semantic aliases: component intent stays stable across themes */
:root, [data-theme="light"] {
${light}
}
[data-theme="dark"] {
${dark}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
${dark.split("\n").map((line) => `  ${line}`).join("\n")}
  }
}`;
    const bridge = [
      ...foundation.filter((token) => !token.token.startsWith("color.site.")).map((token) => `  --color-${token.token.slice("color.".length).replaceAll(".", "-")}: var(${primitiveVariable(token.token)});`),
      ...usedRoles.map((role) => `  --color-${role.key}: var(--${role.key});`)
    ];
    const source = selectedRole == null ? void 0 : selectedRole.sourceLight;
    const siteDefault = (source == null ? void 0 : source.startsWith("color.site.")) || (selectedRole == null ? void 0 : selectedRole.sourceDark.startsWith("color.site."));
    const alternative = siteDefault ? `

/* Brand-step alternative: select ${brand.name.replace(/\*\//g, "")} / 500 in the editor
   to use this assignment. Current site-default aliases above are preserved.
   --${selectedRole.key}: var(${primitiveVariable(exampleSteps[0].token)}); */` : "";
    return { css, bridge: bridge.join("\n"), alternative };
  }
  function responsiveCardCSS() {
    return `/* Mobile first: w-full max-w-[30rem] p-4 sm:p-6 */
.part-card {
  box-sizing: border-box;
  inline-size: 100%;
  max-inline-size: 30rem;
  min-inline-size: 0;
  padding: calc(var(--spacing) * 4);
  overflow-wrap: anywhere;
}
.part-card input, .part-card button {
  box-sizing: border-box;
  max-inline-size: 100%;
  min-inline-size: 0;
}
@media (width >= 40rem) { /* Tailwind's default sm breakpoint */
  .part-card { padding: calc(var(--spacing) * 6); }
}`;
  }
  function tailwindExample(tokens, role, property, tag, placeholder = false, options = {}) {
    var _a, _b, _c;
    const prefix = placeholder ? "placeholder:text" : property === "background-color" ? "bg" : property === "border-color" ? "border" : property === "outline-color" ? "outline" : property === "caret-color" ? "caret" : "text";
    const setup = property === "border-color" ? "border " : property === "outline-color" ? "outline-3 outline-offset-2 " : "";
    const classes = (_a = options.classes) != null ? _a : `${setup}${prefix}-${role.key}`;
    const attributes = (_b = options.attributes) != null ? _b : "";
    const element = tag === "input" || tag === "hr" ? `<${tag} class="${classes}"${attributes}>` : `<${tag} class="${classes}"${attributes}>${(_c = options.content) != null ? _c : "..."}</${tag}>`;
    return `/* Tailwind v4 build input; compile with Tailwind.
   Custom brand ramps use the 50\u2013950 convention. */
@import "tailwindcss";

${tokens.css}

@theme inline {
${tokens.bridge}
}

/* Example markup:
<div class="w-full max-w-[30rem] p-4 sm:p-6">
  ${element}
</div>
*/`;
  }

  // js/button-states.js
  var BUTTON_STATES = ["default", "hover", "active", "focus", "selected", "disabled"];
  function buttonStates(group2) {
    const variant = group2.replace(/ action$/, "");
    const prefix = variant === "Text" ? "Text action" : variant;
    return BUTTON_STATES.map((state) => ({
      state,
      id: state === "default" ? "action" : `action-${state}`,
      background: state === "default" ? group2 : `${prefix} ${state}`,
      foreground: `On ${variant.toLowerCase()}${state === "default" ? "" : ` ${state}`}`,
      border: state === "default" ? `${group2} border` : `${variant} ${state} border`
    }));
  }
  var stateSelector = (state) => ({ default: "", hover: ":hover", active: ":active", focus: ":focus-visible", selected: '[aria-pressed="true"]', disabled: ":disabled" })[state];
  var stateModifier = (state) => ({ default: "", hover: "hover:", active: "active:", focus: "focus-visible:", selected: "aria-pressed:", disabled: "disabled:" })[state];

  // js/font-catalog.js
  var FONT_CATALOG = [
    ["DM Sans", "sans-serif", "dmsans"],
    ["Inter", "sans-serif", "inter"],
    ["Roboto", "sans-serif", "roboto"],
    ["Open Sans", "sans-serif", "opensans"],
    ["Lato", "sans-serif", "lato"],
    ["Montserrat", "sans-serif", "montserrat"],
    ["Poppins", "sans-serif", "poppins"],
    ["Source Sans 3", "sans-serif", "sourcesans3"],
    ["Noto Sans", "sans-serif", "notosans"],
    ["DM Serif Display", "serif", "dmserifdisplay", [400]],
    ["DM Serif Text", "serif", "dmseriftext", [400]],
    ["Merriweather", "serif", "merriweather"],
    ["Lora", "serif", "lora"],
    ["Source Serif 4", "serif", "sourceserif4"],
    ["Libre Baskerville", "serif", "librebaskerville"],
    ["Noto Serif", "serif", "notoserif"],
    ["Playfair Display", "serif", "playfairdisplay"]
  ].map(([family, category, id, weights = [400, 700]]) => ({
    family,
    category,
    id,
    weights,
    license: "OFL-1.1",
    source: `https://github.com/google/fonts/tree/main/ofl/${id}`
  }));
  var fontEntry = (family) => FONT_CATALOG.find((font) => font.family === family);
  function fontStack(family) {
    const font = fontEntry(family);
    if (!font) throw new Error("Choose a font from the open-source font catalogue.");
    return `"${font.family}",${font.category === "serif" ? 'Georgia,"Times New Roman",serif' : "system-ui,sans-serif"}`;
  }
  var headingFont = (foundations) => foundations.headingFamily === "inherit" ? foundations.fontFamily : foundations.headingFamily;

  // js/components/button.js
  var assetButtonWeight = (foundations) => fontEntry(foundations.fontFamily).weights.includes(700) ? 700 : 400;
  var BUTTON_VARIANTS = ["Primary", "Secondary", "Accent", "Destructive", "Success", "Warning", "Outline", "Text"];
  var BUTTON_SIZES = {
    sm: { padding: 6.4, size: 14, minHeight: 38.4 },
    md: { padding: 8, size: 16, minHeight: 48 },
    lg: { padding: 9.76, size: 18, minHeight: 58.56 }
  };
  var node = (id, tag, text2 = "", children = [], attributes = {}) => ({ id, tag, text: text2, children, attributes });
  var heading = (text2) => node("heading", "h2", text2);
  var body = (text2) => node("body", "p", text2);
  var button = (text2, id) => node(id, "button", text2, [], { type: "button" });
  function resolveButtonGeometry(settings, foundations, size = settings.size) {
    const dimensions = BUTTON_SIZES[size];
    const factor = dimensions.padding / BUTTON_SIZES.md.padding;
    return {
      radius: settings.radius,
      padding: settings.paddingY * factor,
      paddingInline: settings.paddingX * factor,
      minHeight: dimensions.minHeight,
      size: dimensions.size * foundations.fontSize / 14,
      gap: 8 * foundations.spacing / 4
    };
  }
  function createButtonModel({ role, spec, colors, theme, config }) {
    const tree = createButtonTree(role.group);
    const model = styleButtonRecipe(tree, role, spec, colors, theme, config);
    return __spreadProps(__spreadValues({}, model), { tree, styles: __spreadValues({
      card: { background: colors.color("Surface", theme), color: colors.color("Text", theme), border: colors.color("Border", theme), padding: 24, gap: 14, radius: 16 },
      heading: { size: 22 },
      summary: { background: colors.color("Surface muted", theme), padding: 16, gap: 8, radius: 8 },
      support: { color: colors.color("Text muted", theme), size: 12 }
    }, model.styles) });
  }
  var createButtonTree = (group2 = "Primary action") => node("card", "section", "", [
    heading("Ready to check out?"),
    body("Your cart \xB7 2 items"),
    node("summary", "section", "", [node("item", "p", "Everyday essentials"), node("total", "strong", "$64.00")]),
    node("state-guide", "p", "Compare six button states. Click Background, Text, or Border to inspect its token."),
    ...buttonStates(group2).map((state) => node(`state-${state.state}`, "section", "", [
      node(`state-label-${state.state}`, "h3", state.state[0].toUpperCase() + state.state.slice(1)),
      node(state.id, "button", "", [node(`label-${state.state}`, "span", "Place order")], __spreadValues({
        type: "button",
        "data-button-state": state.state,
        disabled: state.state === "disabled"
      }, state.state === "selected" ? { "aria-pressed": "true" } : {})),
      node(`roles-${state.state}`, "div", "", [
        button("Background", `background-${state.state}`),
        button("Text", `foreground-${state.state}`),
        button("Border", `border-${state.state}`)
      ], { "data-layout": "roles" })
    ], { "data-button-card": state.state })),
    node("support", "p", "Secure checkout \xB7 Free returns within 30 days")
  ]);
  function styleButtonRecipe(tree, role, spec, colors, theme, config) {
    var _a;
    const index = /* @__PURE__ */ new Map();
    const visit = (part) => {
      index.set(part.id, part);
      part.children.forEach(visit);
    };
    visit(tree);
    const find = (id) => index.get(id);
    const styles = {}, actionInspection = {};
    const set = (id, values) => {
      styles[id] = __spreadValues(__spreadValues({}, styles[id]), values);
    };
    const color = (name2) => colors.color(name2, theme);
    const name = role.name.toLowerCase();
    let actionState, target, property;
    const states = buttonStates(role.group);
    actionState = (_a = states.find((state) => [state.background, state.foreground, state.border].includes(role.name))) != null ? _a : states[0];
    target = actionState.id;
    for (const state of states) {
      set(state.id, __spreadValues({
        background: color(state.background),
        color: color(state.foreground),
        border: color(state.border),
        borderStyle: "solid",
        borderWidth: 1
      }, resolveButtonGeometry(config.button, config.foundations)));
      set(`label-${state.state}`, { color: color(state.foreground) });
      set(`state-${state.state}`, { gap: 8 });
      set(`roles-${state.state}`, { gap: 8 });
      set(`state-label-${state.state}`, { size: 13 });
      find(`label-${state.state}`).text = spec.label;
      actionInspection[state.id] = state.background;
      actionInspection[`label-${state.state}`] = state.foreground;
      find(`label-${state.state}`).attributes["data-preview-target"] = state.id;
      for (const [part, roleName] of [["background", state.background], ["foreground", state.foreground], ["border", state.border]]) {
        const id = `${part}-${state.state}`;
        actionInspection[id] = roleName;
        find(id).attributes["data-preview-target"] = state.id;
        find(id).attributes["data-button-role"] = roleName;
        set(id, { background: color("Surface muted"), color: color("Text"), border: color("Border"), borderStyle: "solid", borderWidth: 1, padding: 6, size: 11, radius: 4 });
      }
    }
    set(states.find((state) => state.state === "focus").id, { outline: color("Focus"), outlineStyle: "solid", outlineWidth: 3, outlineOffset: 2 });
    find("heading").text = sampleContext(role.group);
    find("support").text = spec.body;
    const context = {
      "Destructive action": ["Acme workspace \xB7 4 members", "Shared files and access", "Admin"],
      "Success action": ["Support ticket #1048", "Customer reply received", "Open"],
      "Warning action": ["You're currently offline", "3 changes waiting to sync", "Pending"],
      "Outline action": ["Invoice #1048", "Monthly subscription", "$64.00"],
      "Text action": ["Browse the catalogue", "Category: Everyday essentials", "12 results"],
      "Accent action": ["Member rewards", "Your next order", "15% off"]
    }[role.group];
    if (context) {
      find("body").text = context[0];
      find("item").text = context[1];
      find("total").text = context[2];
    }
    property = name.startsWith("on ") ? "color" : name.includes("border") ? "border-color" : "background-color";
    return { styles, inspection: actionInspection, state: actionState, target, property };
  }
  function buttonLesson(role, actionState, geometry, foundations) {
    const usedVariables = [];
    let productionCSS, utilityOptions;
    const base = buttonStates(role.group)[0];
    const declarations = (state) => `  background-color: var(--${keyOf(state.background)});
  color: var(--${keyOf(state.foreground)});
  border-color: var(--${keyOf(state.border)});`;
    for (const roleName of [base.background, base.foreground, base.border]) {
      const key = `--${keyOf(roleName)}`;
      if (!usedVariables.includes(key)) usedVariables.push(key);
    }
    productionCSS = `

/* Apply these tokens to a real button, not just the labelled state sample. */
.button-example {
${declarations(base)}
  border-width: 1px;
  border-style: solid;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${geometry.gap}px;
  box-sizing: border-box;
  inline-size: 100%;
  min-height: ${geometry.minHeight}px;
  padding: ${geometry.padding}px ${geometry.paddingInline}px;
  border-radius: ${geometry.radius}px;
  font-family: var(--font-body);
  font-size: ${geometry.size}px;
  line-height: ${foundations.lineHeight};
  letter-spacing: ${foundations.bodyTracking}em;
}`;
    if (actionState.state !== "default") {
      const guard = ["hover", "active", "focus"].includes(actionState.state) ? ":not(:disabled)" : "";
      productionCSS += `
.button-example${stateSelector(actionState.state)}${guard} {
${declarations(actionState)}${actionState.state === "disabled" ? "\n  cursor: not-allowed;" : actionState.state === "focus" ? "\n  outline: 3px solid var(--focus);\n  outline-offset: 2px;" : ""}
}`;
    }
    const classes = (state) => `bg-${keyOf(state.background)} text-${keyOf(state.foreground)} border-${keyOf(state.border)}`.split(" ");
    utilityOptions = {
      classes: [
        `border flex items-center justify-center gap-[${geometry.gap}px] w-full box-border px-[${geometry.paddingInline}px] py-[${geometry.padding}px] rounded-[${geometry.radius}px] min-h-[${geometry.minHeight}px] text-[${geometry.size}px] leading-[${foundations.lineHeight}] tracking-[${foundations.bodyTracking}em] [font-family:var(--font-body)]`,
        ...classes(base),
        ...actionState.state === "default" ? [] : classes(actionState).map((token) => stateModifier(actionState.state) + token),
        ...actionState.state === "focus" ? ["focus-visible:outline-3 focus-visible:outline-focus focus-visible:outline-offset-2"] : []
      ].join(" "),
      attributes: actionState.state === "disabled" ? " disabled" : actionState.state === "selected" ? ' aria-pressed="true"' : ""
    };
    return { css: productionCSS, utilityOptions, variables: usedVariables };
  }

  // js/reference-assets.js
  var referenceArtwork = '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" viewBox="0 0 960 720"><rect width="960" height="720" fill="#EDF2F7"/>\n  <circle cx="818" cy="114" r="100" fill="#CBDB2A" opacity=".55"/>\n  <rect x="56" y="64" width="848" height="592" rx="28" fill="#FFFFFF" stroke="#C5D0DD" stroke-width="2"/>\n  <path d="M58 126H902" stroke="#C5D0DD" stroke-width="2"/>\n  <circle cx="94" cy="96" r="9" fill="#004780"/>\n  <circle cx="124" cy="96" r="9" fill="#2F3B44"/>\n  <circle cx="154" cy="96" r="9" fill="#CBDB2A"/>\n  <rect x="96" y="166" width="48" height="40" rx="8" fill="#004780"/>\n  <path d="M168 186H346M678 186H734M762 186H852" stroke="#14253A" stroke-width="10" stroke-linecap="round" opacity=".55"/>\n  <rect x="96" y="246" width="768" height="238" rx="16" fill="#EDF2F7"/>\n  <path d="M128 290H380M128 328H346" stroke="#004780" stroke-width="20" stroke-linecap="round"/>\n  <path d="M128 372H394M128 398H350" stroke="#14253A" stroke-width="9" stroke-linecap="round" opacity=".45"/>\n  <rect x="128" y="430" width="126" height="24" rx="6" fill="#004780"/>\n  <rect x="274" y="430" width="108" height="24" rx="6" fill="#2F3B44"/>\n  <rect x="512" y="274" width="316" height="180" rx="12" fill="#FFFFFF"/>\n  <rect x="536" y="298" width="124" height="132" rx="8" fill="#004780"/>\n  <rect x="676" y="298" width="128" height="56" rx="8" fill="#CBDB2A"/>\n  <rect x="676" y="370" width="128" height="60" rx="8" fill="#2F3B44"/>\n  <rect x="96" y="512" width="240" height="98" rx="12" fill="#EDF2F7"/><rect x="116" y="532" width="32" height="32" rx="8" fill="#004780"/><path d="M168 546H310" stroke="#14253A" stroke-width="9" stroke-linecap="round" opacity=".45"/><rect x="360" y="512" width="240" height="98" rx="12" fill="#EDF2F7"/><rect x="380" y="532" width="32" height="32" rx="8" fill="#2F3B44"/><path d="M432 546H574" stroke="#14253A" stroke-width="9" stroke-linecap="round" opacity=".45"/><rect x="624" y="512" width="240" height="98" rx="12" fill="#EDF2F7"/><rect x="644" y="532" width="32" height="32" rx="8" fill="#CBDB2A"/><path d="M696 546H838" stroke="#14253A" stroke-width="9" stroke-linecap="round" opacity=".45"/></svg>';
  var referenceMenu = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false">\r\n              <path class="menu-bars" d="M4 6h16M4 12h16M4 18h16"/>\r\n              \r\n            </svg>';
  var referenceButtonCSS = `.ds-button {\r
  display: inline-flex; align-items: center; justify-content: center;\r
  gap: .5em; min-height: var(--button-min-height);\r
  padding: var(--button-pad-y) var(--button-pad-x);\r
  border: var(--button-border-width) solid transparent;\r
  border-radius: var(--button-radius);\r
  font: inherit; font-weight: var(--button-font-weight);\r
  cursor: pointer; text-align: center;\r
  transition: background-color var(--button-motion), border-color var(--button-motion);\r
}\r
/* Size variants scale the same foundation dimensions. */\r
.ds-button--sm { min-height: calc(var(--button-min-height) * .8); padding: calc(var(--button-pad-y) * .8) calc(var(--button-pad-x) * .8); font-size: .875rem; }\r
.ds-button--lg { min-height: calc(var(--button-min-height) * 1.22); padding: calc(var(--button-pad-y) * 1.22) calc(var(--button-pad-x) * 1.22); font-size: 1.125rem; }\r
/* Primary variant and its interactive states. */\r
.ds-button--primary { background: var(--button-primary-bg); color: var(--button-primary-text); border-color: var(--button-primary-border); }\r
.ds-button--primary:hover:not(:disabled) { background: var(--button-primary-hover); color: var(--button-primary-hover-text); }\r
.ds-button--primary:active:not(:disabled) { background: var(--button-primary-active); color: var(--button-primary-active-text); }\r
/* Secondary variant and its interactive states. */\r
.ds-button--secondary { background: var(--button-secondary-bg); color: var(--button-secondary-text); border-color: var(--button-secondary-border); }\r
.ds-button--secondary:hover:not(:disabled) { background: var(--button-secondary-hover); color: var(--button-secondary-hover-text); }\r
.ds-button--secondary:active:not(:disabled) { background: var(--button-secondary-active); color: var(--button-secondary-active-text); }\r
/* Accent variant and its interactive states. */\r
.ds-button--accent { background: var(--button-accent-bg); color: var(--button-accent-text); border-color: var(--button-accent-border); }\r
.ds-button--accent:hover:not(:disabled) { background: var(--button-accent-hover); color: var(--button-accent-hover-text); }\r
.ds-button--accent:active:not(:disabled) { background: var(--button-accent-active); color: var(--button-accent-active-text); }\r
/* Outline variant and its interactive states. */\r
.ds-button--outline { background: var(--button-outline-bg); color: var(--button-outline-text); border-color: var(--button-outline-border); }\r
.ds-button--outline:hover:not(:disabled) { background: var(--button-outline-hover); color: var(--button-outline-hover-text); }\r
.ds-button--outline:active:not(:disabled) { background: var(--button-outline-active); color: var(--button-outline-active-text); }\r
/* Text variant and its interactive states. */\r
.ds-button--text { background: var(--button-text-bg); color: var(--button-text-text); border-color: var(--button-text-border); }\r
.ds-button--text:hover:not(:disabled) { background: var(--button-text-hover); color: var(--button-text-hover-text); }\r
.ds-button--text:active:not(:disabled) { background: var(--button-text-active); color: var(--button-text-active-text); }\r
/* Real keyboard focus, not just the preview simulation. */\r
.ds-button:focus-visible { outline: var(--button-focus-width) solid var(--button-focus); outline-offset: 3px; }\r
/* Native disabled attribute prevents activation. */\r
.ds-button:disabled { opacity: .55; cursor: not-allowed; }\r
/* aria-pressed is only for persistent toggle buttons. */\r
.ds-button[aria-pressed="true"] { box-shadow: 0 0 0 2px var(--button-focus); }\r
/* aria-busy requires JavaScript behaviour and status announcements. */\r
.ds-button[aria-busy="true"] { cursor: progress; }\r
/* Honour user reduced-motion preferences. */\r
@media (prefers-reduced-motion: reduce) { .ds-button { transition: none; } }\r
\r
:root { --button-progress-animation: dss-button-progress; }\r
/* State best practices: colour + shape/text; hover/pressed cues preserve geometry.\r
   Focus outlines remain defined by the component's focus tokens.\r
   Toggle buttons keep their label and expose aria-pressed=true/false.\r
   Busy controls need a visible label, status announcements and duplicate-action protection in application code. */\r
:is(.ds-button, .button) { display: inline-flex; align-items: center; justify-content: center; gap: .5em; text-decoration: none; text-underline-offset: .2em; text-decoration-thickness: .1em; }\r
:is(.ds-button, .button):hover:not(:disabled):not([aria-disabled="true"]):not([aria-busy="true"]), :is(.ds-button, .button)[data-preview-state="hover"]:not(:disabled):not([aria-disabled="true"]):not([aria-busy="true"]) { text-decoration-line: underline; }\r
:is(.ds-button, .button):active:not(:disabled):not([aria-disabled="true"]):not([aria-busy="true"]), :is(.ds-button, .button)[data-preview-state="active"]:not(:disabled):not([aria-disabled="true"]):not([aria-busy="true"]) { box-shadow: inset 0 0 0 2px currentColor; }\r
:is(.ds-button, .button)[aria-pressed]::before { content: ""; display: inline-block; flex: none; width: .4em; height: .7em; border: solid currentColor; border-width: 0 .125em .125em 0; transform: rotate(45deg); margin-inline: .125em; }\r
:is(.ds-button, .button)[aria-pressed="false"]::before { visibility: hidden; }\r
:is(.ds-button, .button)[aria-busy="true"] { opacity: 1; cursor: progress; }\r
:is(.ds-button, .button)[aria-busy="true"]::after { content: ""; display: inline-block; flex: none; width: 1em; height: 1em; box-sizing: border-box; border: .125em solid currentColor; border-inline-end-color: transparent; border-radius: 50%; animation: var(--button-progress-animation, dss-button-progress) 1s linear infinite; }\r
@keyframes dss-button-progress { to { transform: rotate(360deg); } }\r
@media (prefers-reduced-motion: reduce) { :is(.ds-button, .button)[aria-busy="true"]::after { animation: none; } }\r
@media (forced-colors: active) { :is(.ds-button, .button):active:not(:disabled):not([aria-disabled="true"]):not([aria-busy="true"]):not(:focus-visible), :is(.ds-button, .button)[data-preview-state="active"]:not(:disabled):not([aria-disabled="true"]):not([aria-busy="true"]):not(:focus-visible) { outline: 2px solid ButtonText; outline-offset: -4px; } }\r`;

  // js/studio-assets.js
  var svg = (paths) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  var STUDIO_ASSETS = {
    "site-concept": { name: "Website concept", kind: "image", width: 960, height: 720, svg: referenceArtwork },
    "weekend-kit": {
      name: "The Weekend Kit: tote and travel pouch",
      kind: "image",
      width: 640,
      height: 480,
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" rx="28" fill="#EDF2F7"/><ellipse cx="320" cy="405" rx="240" ry="24" fill="#C5D0DD"/><path d="M120 155h250l25 240H95z" fill="#004780"/><path d="M175 165v-35a70 70 0 01140 0v35" fill="none" stroke="#495965" stroke-width="18"/><rect x="310" y="275" width="235" height="120" rx="18" fill="#CBDB2A"/><path d="M335 295h185" stroke="#495965" stroke-width="8" stroke-linecap="round"/><path d="M180 255h120M195 280h90" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round"/></svg>'
    },
    menu: { name: "Menu", kind: "icon", width: 24, height: 24, svg: referenceMenu },
    bag: { name: "Shopping bag", kind: "icon", width: 24, height: 24, svg: svg('<path d="M5 7h14l1 14H4z"/><path d="M9 8V6a3 3 0 016 0v2"/>') },
    arrow: { name: "Arrow right", kind: "icon", width: 24, height: 24, svg: svg('<path d="M4 12h16m-6-6 6 6-6 6"/>') },
    check: { name: "Check", kind: "icon", width: 24, height: 24, svg: svg('<path d="m5 12 4 4L19 6"/>') },
    heart: { name: "Heart", kind: "icon", width: 24, height: 24, svg: svg('<path d="M20 5a5 5 0 00-8 1 5 5 0 00-8-1C-1 10 7 17 12 21c5-4 13-11 8-16z"/>') },
    delivery: { name: "Delivery", kind: "icon", width: 24, height: 24, svg: svg('<path d="M1 4h13v13H1zM14 8h5l4 5v4h-9"/><circle cx="5" cy="18" r="3"/><circle cx="18" cy="18" r="3"/>') }
  };
  function assetSVG(key, colors, theme, foreground = "Text") {
    const asset = STUDIO_ASSETS[key];
    if (!asset) throw new Error(`Unknown Studio asset: ${key}`);
    const replacements = {
      "#EDF2F7": "Surface muted",
      "#C5D0DD": "Border",
      "#FFFFFF": "Surface",
      "#004780": "Primary action",
      "#495965": "Secondary action",
      "#2F3B44": "Secondary action",
      "#CBDB2A": "Accent action",
      "#14253A": "Text"
    };
    return asset.svg.replace(/currentColor|#[0-9a-f]{6}/gi, (value) => {
      var _a;
      return colors.color(value === "currentColor" ? foreground : (_a = replacements[value.toUpperCase()]) != null ? _a : foreground, theme).hex;
    });
  }
  function imageAsset(id, key, colors, theme, decorative = false, foreground = "Text") {
    const asset = STUDIO_ASSETS[key];
    return { id, tag: "img", text: "", children: [], attributes: __spreadValues({
      "data-studio-asset": key,
      "data-asset-kind": asset.kind,
      src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(assetSVG(key, colors, theme, foreground))}`,
      alt: decorative ? "" : asset.name,
      width: asset.width,
      height: asset.height
    }, decorative ? { "aria-hidden": "true" } : {}) };
  }
  function applyButtonAsset(part, variant, colors, theme, styles, size = "md", extra = {}) {
    const base = `${variant} action`, lower = variant.toLowerCase();
    Object.assign(part.attributes, __spreadValues({
      class: `ds-button ds-button--${lower}${size === "md" ? "" : ` ds-button--${size}`}`,
      "data-asset-button": lower,
      "data-asset-size": size
    }, extra));
    styles[part.id] = __spreadValues(__spreadProps(__spreadValues({}, styles[part.id]), {
      background: colors.color(base, theme),
      color: colors.color(`On ${lower}`, theme),
      border: colors.color(`${base} border`, theme),
      borderWidth: 1,
      borderStyle: "solid",
      radius: 8
    }), BUTTON_SIZES[size]);
    return part;
  }
  function assetButtonCSS(palette) {
    const names = new Map(palette.semantics.map((role) => [websiteRoleName(role), `--${role.key}`]));
    names.set("--button-focus", "--focus");
    const rewrite = (css) => css.replace(/--[a-z0-9-]+/g, (name) => {
      var _a;
      return (_a = names.get(name)) != null ? _a : name;
    }).replaceAll(":hover:not(:disabled)", ':hover:not(:disabled):not([aria-busy="true"]):not([aria-disabled="true"])').replaceAll(":active:not(:disabled)", ':active:not(:disabled):not([aria-busy="true"]):not([aria-disabled="true"])');
    const extensions = BUTTON_VARIANTS.map((variant) => {
      const lower = variant.toLowerCase(), prefix = variant === "Text" ? "text-action" : lower;
      return `.ds-button--${lower} { background-color: var(--${lower}-action); color: var(--on-${lower}); border-color: var(--${lower}-action-border); }
${["hover", "active", "focus", "selected", "disabled"].map((state) => {
        const selector = { hover: ":hover", active: ":active", focus: ":focus-visible", selected: '[aria-pressed="true"]', disabled: ":disabled" }[state];
        return `.ds-button--${lower}${selector}${state === "disabled" ? "" : ':not(:disabled):not([aria-busy="true"])'} { background-color:var(--${prefix}-${state}); color:var(--on-${lower}-${state}); border-color:var(--${lower}-${state}-border); }`;
      }).join("\n")}`;
    }).join("\n");
    return `/* Reused Basic/Advanced button system; semantic values come from the Studio. */
:root { --button-pad-x:16px; --button-pad-y:8px; --button-min-height:48px; --button-radius:8px; --button-border-width:1px; --button-font-weight:600; --button-focus-width:3px; --button-motion:150ms; }
${rewrite(referenceButtonCSS)}
${extensions}
/* Component classes take precedence over per-node fallback paint declarations. */
.ds-button.ds-button { display:inline-flex; flex-direction:row; align-items:center; justify-content:center; gap:var(--button-gap,.5em); min-height:var(--button-min-height); padding:var(--button-pad-y) var(--button-pad-x); font-size:1rem; font-weight:var(--button-font-weight); border-radius:var(--button-radius); }
.ds-button.ds-button--sm { min-height:calc(var(--button-min-height)*.8); padding:calc(var(--button-pad-y)*.8) calc(var(--button-pad-x)*.8); font-size:.875rem; }
.ds-button.ds-button--lg { min-height:calc(var(--button-min-height)*1.22); padding:calc(var(--button-pad-y)*1.22) calc(var(--button-pad-x)*1.22); font-size:1.125rem; }
.ds-button[aria-busy="true"] { pointer-events:none; }
`;
  }

  // js/components/header.js
  var node2 = (id, tag, text2 = "", children = [], attributes = {}) => ({ id, tag, text: text2, children, attributes });
  function surfaceAttributes(name, colors) {
    var _a, _b, _c, _d;
    return {
      "data-surface-role": name,
      "data-preview-role": name,
      "data-preview-label": (_b = (_a = colors.role(name)) == null ? void 0 : _a.displayName) != null ? _b : name,
      "data-preview-token": (_d = (_c = colors.role(name)) == null ? void 0 : _c.token) != null ? _d : "",
      "data-preview-property": "background-color",
      "data-preview-placeholder": "false",
      tabindex: "0"
    };
  }
  function createHeaderModel(colors, theme) {
    var _a;
    const store = node2("store", "strong", "EVERYDAY / STUDIO");
    const tagline = node2("secure", "span", "Fewer things. Better choices.");
    const tree = node2("header", "header", "", [], surfaceAttributes("Header background", colors));
    const styles = { header: {
      background: colors.color("Header background", theme),
      color: colors.color("Text", theme),
      border: colors.color("Border", theme),
      padding: 16,
      gap: 14,
      radius: 0
    } };
    const set = (id, value) => {
      styles[id] = __spreadValues(__spreadValues({}, styles[id]), value);
    };
    const nav = node2("site-nav", "nav", "", ["shop", "checkout", "guide", "assets"].map((page) => node2(
      `nav-${page}`,
      "button",
      page[0].toUpperCase() + page.slice(1),
      [],
      { type: "button", "data-site-go": page }
    )), { id: "site-navigation", "aria-label": "Main navigation" });
    set("site-nav", { gap: 8 });
    nav.attributes["data-layout"] = "roles";
    for (const page of ["shop", "checkout", "guide", "assets"]) set(`nav-${page}`, { background: colors.color("Surface", theme), color: colors.color("Text", theme), border: colors.color("Border", theme), padding: 8, radius: 8 });
    set("store", { size: 13, color: colors.color("Heading", theme) });
    set("secure", { size: 11, color: colors.color("Text muted", theme) });
    const brand = node2("header-brand", "button", "", [store], { type: "button", "data-site-go": "shop", "aria-label": "Everyday Studio home" });
    const bag = node2("header-bag", "button", "", [
      imageAsset("header-bag-icon", "bag", colors, theme, true),
      node2("header-bag-count", "span", "0", [], { "aria-live": "polite", "aria-atomic": "true" })
    ], { type: "button", "data-site-go": "checkout", "aria-label": "Shopping bag, 0 items" });
    const menu = node2(
      "header-menu",
      "button",
      "",
      [imageAsset("header-menu-icon", "menu", colors, theme, true)],
      { type: "button", "aria-label": "Open navigation", "aria-controls": "site-navigation", "aria-expanded": "false", "data-site-menu": "true" }
    );
    const tools = node2("header-tools", "div", "", [bag, menu]);
    tree.children = [node2("header-top", "div", "", [brand, tools]), tagline, nav];
    tree.children[0].layout = { direction: "row" };
    tools.layout = { direction: "row", sizing: "hug" };
    bag.layout = { direction: "row", sizing: "hug" };
    bag.children[1].layout = { sizing: "fixed", width: 12 };
    menu.layout = { direction: "row", sizing: "hug", minWidth: 44 };
    for (const id of ["header-top", "header-tools", "header-brand", "header-bag", "header-menu"]) set(id, { gap: 8 });
    for (const id of ["header-bag", "header-menu"]) set(id, { background: colors.color("Surface", theme), color: colors.color("Text", theme), border: colors.color("Border", theme), borderWidth: 1, radius: 8, padding: 8, minHeight: 44 });
    for (const style of Object.values(styles)) if (style.border) {
      style.borderStyle = "solid";
      (_a = style.borderWidth) != null ? _a : style.borderWidth = 1;
    }
    return { tree, styles };
  }
  function applyHeaderSettings(tree, settings) {
    const parts = /* @__PURE__ */ new Map();
    const visit = (part) => {
      parts.set(part.id, part);
      part.children.forEach(visit);
    };
    visit(tree);
    const store = parts.get("store"), tagline = parts.get("secure");
    const brand = parts.get("header-brand"), tools = parts.get("header-tools");
    if (store) store.text = settings.brand;
    if (tagline) tagline.text = settings.tagline;
    if (brand) brand.attributes["aria-label"] = `${settings.brand} home`;
    if (tools) {
      tools.children = tools.children.filter((part) => part.id === "header-bag" ? settings.showBag : part.id === "header-menu" ? settings.showMenu && settings.showNavigation : true);
      if (!tools.children.length) {
        const top = parts.get("header-top");
        top.children = top.children.filter((part) => part.id !== "header-tools");
      }
    }
    const header = parts.get("header");
    if (header && !settings.showNavigation) header.children = header.children.filter((part) => part.id !== "site-nav");
    const menu = parts.get("header-menu");
    if (menu) menu.layout = __spreadProps(__spreadValues({}, menu.layout), { hidden: settings.breakpoint <= MOBILE_WIDTH });
    const navigation = parts.get("site-nav");
    if (navigation) {
      navigation.layout = __spreadProps(__spreadValues({}, navigation.layout), { hidden: settings.showMenu && settings.breakpoint > MOBILE_WIDTH });
      for (const item of navigation.children) item.layout = __spreadProps(__spreadValues({}, item.layout), { textAlign: "CENTER" });
    }
  }
  function createHeaderExample(colors, theme) {
    const header = createHeaderModel(colors, theme);
    return {
      tree: node2("card", "article", "", [header.tree], __spreadProps(__spreadValues({}, surfaceAttributes("Background", colors)), {
        "data-mobile-site": "true",
        "data-mobile-family": "checkout"
      })),
      styles: __spreadValues({ card: {
        background: colors.color("Background", theme),
        color: colors.color("Text", theme),
        border: colors.color("Border", theme),
        borderWidth: 1,
        borderStyle: "solid",
        padding: 0,
        gap: 0,
        radius: 24
      } }, header.styles),
      target: "header",
      property: "background-color"
    };
  }

  // js/components/asset.js
  var node3 = (id, tag, text2 = "", children = [], attributes = {}) => ({ id, tag, text: text2, children, attributes });
  function createAssetCard(key, colors, theme) {
    if (!Object.prototype.hasOwnProperty.call(STUDIO_ASSETS, key)) throw new Error(`Unknown Studio asset: ${key}`);
    const asset = STUDIO_ASSETS[key];
    const image = asset.kind === "image";
    return node3(`asset-${image ? "image" : "icon"}-card-${key}`, image ? "figure" : "div", "", [
      imageAsset(`asset-${image ? "image" : "icon"}-${key}`, key, colors, theme),
      node3(image ? `asset-caption-${key}` : `asset-icon-label-${key}`, image ? "figcaption" : "span", asset.name)
    ]);
  }
  function createAssetExample(key, colors, theme) {
    const tree = createAssetCard(key, colors, theme);
    const asset = STUDIO_ASSETS[key];
    tree.id = "card";
    tree.tag = "article";
    tree.attributes["data-mobile-site"] = "true";
    tree.children[0].id = "configured-asset";
    tree.children[1].id = "asset-caption";
    tree.children[1].tag = "p";
    return { tree, styles: {
      card: { background: colors.color("Surface", theme), color: colors.color("Text", theme), padding: 16, gap: 12, radius: 12 },
      "configured-asset": { inlineSize: asset.kind === "image" ? "100%" : "24px", aspectRatio: `${asset.width} / ${asset.height}` }
    }, target: "card", property: "background-color" };
  }
  function createAssetLibrary(colors, theme) {
    const styles = {};
    const set = (id, value) => {
      styles[id] = __spreadValues(__spreadValues({}, styles[id]), value);
    };
    const assetButton = (id, label, variant = "Primary", size = "md", attributes = {}) => applyButtonAsset(node3(id, "button", label, [], { type: "button" }), variant, colors, theme, styles, size, attributes);
    const assets = node3("screen-assets", "section", "", [
      node3("assets-heading", "h2", "Your asset library"),
      node3("assets-intro", "p", "Build with consistent buttons, local illustrations, and a shared icon set."),
      node3("assets-buttons", "section", "", [
        node3("assets-buttons-title", "h3", "Buttons"),
        node3("assets-buttons-copy", "p", "Eight variants. Three sizes. Keyboard focus, pressed, busy, and disabled states."),
        ...BUTTON_VARIANTS.map((variant) => assetButton(`asset-button-${variant.toLowerCase()}`, `${variant} action`, variant)),
        ...["sm", "md", "lg"].map((size) => assetButton(`asset-size-${size}`, { sm: "Small button", md: "Medium button", lg: "Large button" }[size], "Primary", size)),
        assetButton("asset-toggle", "Save for later", "Secondary", "md", { "aria-pressed": "false", "data-asset-toggle": "true" }),
        assetButton("asset-busy", "Saving your preferences", "Primary", "md", { "aria-busy": "true", "aria-disabled": "true" }),
        assetButton("asset-disabled", "Currently unavailable", "Secondary", "md", { disabled: true }),
        node3("asset-status", "p", "Try a variant or save this item for later.", [], { role: "status", "aria-live": "polite" })
      ]),
      node3("assets-images", "section", "", [
        node3("assets-images-title", "h3", "Images"),
        node3("assets-images-copy", "p", "Local SVG artwork scales cleanly and becomes editable vectors in Figma."),
        ...Object.entries(STUDIO_ASSETS).filter(([, asset]) => asset.kind === "image").map(([key]) => createAssetCard(key, colors, theme))
      ]),
      node3("assets-icons", "section", "", [
        node3("assets-icons-title", "h3", "Icons"),
        node3("assets-icons-copy", "p", "24px icons with consistent strokes. Pair icons with clear labels."),
        ...Object.entries(STUDIO_ASSETS).filter(([, asset]) => asset.kind === "icon").map(([key]) => createAssetCard(key, colors, theme))
      ])
    ], { "data-site-screen": "assets", hidden: true });
    for (const id of ["screen-assets", "assets-buttons", "assets-images", "assets-icons"]) set(id, { gap: 16 });
    for (const [key, asset] of Object.entries(STUDIO_ASSETS)) if (asset.kind === "image") set(`asset-image-card-${key}`, { gap: 8 });
    return { tree: assets, styles };
  }

  // js/mobile-site.js
  var node4 = (id, tag, text2 = "", children = [], attributes = {}) => ({ id, tag, text: text2, children, attributes });
  var walk = (root, visit) => {
    visit(root);
    for (const child of root.children) walk(child, visit);
  };
  function mobileSiteModel(palette, selected, theme, recipeFor) {
    var _a, _b, _c, _d;
    const colors = new SampleColors(palette.semantics);
    const surface = (_a = palette.semantics.find((role) => role.name === "Surface")) != null ? _a : palette.semantics.find((role) => role.group === "Surfaces");
    const shell = recipeFor(surface != null ? surface : selected);
    const tree = JSON.parse(JSON.stringify(shell.tree));
    const styles = __spreadValues({}, shell.styles);
    const find = (id) => {
      let result;
      walk(tree, (part) => {
        if (part.id === id) result = part;
      });
      return result;
    };
    const set = (id, value) => {
      styles[id] = __spreadValues(__spreadValues({}, styles[id]), value);
    };
    tree.attributes["data-mobile-site"] = "true";
    tree.attributes["data-mobile-family"] = "checkout";
    set("card", { padding: 0, gap: 0, radius: 24 });
    set("main", { padding: 16, gap: 20 });
    set("footer", { padding: 20, gap: 8 });
    set("heading", { size: 34 });
    find("heading").layout = { responsiveType: { min: 30, max: 38, viewportRatio: 0.08 } };
    find("heading").text = "Good things. Everyday.";
    find("body").text = "Thoughtful essentials for wherever life takes you.";
    find("order-title").text = "The Weekend Kit";
    find("item").text = "Pack a little lighter. Go a little further.";
    find("subtotal").text = "Everyday essentials \xB7 2 pieces";
    find("total").text = "$64.00 \xB7 Free delivery";
    find("delivery-title").text = "Find your everyday";
    find("delivery-selected").text = "Sandstone \xB7 Selected";
    find("delivery-hover").text = "Ocean \xB7 Hover state";
    find("delivery-active").text = "Forest \xB7 Active state";
    find("delivery-disabled").text = "Rose \xB7 Coming soon";
    find("overlay-title").text = "Your bag";
    find("overlay-body").text = "Make room for something good. Your bag is empty.";
    find("inverse-title").text = "Made to go further.";
    find("inverse-body").text = "Free shipping. Easy returns. Thoughtful by design.";
    find("footer-title").text = "Everyday, considered.";
    find("support").text = "Quality essentials. A lighter footprint.";
    const art = node4("product-art", "div", "", [imageAsset("product-image", "weekend-kit", colors, theme), node4("art-caption", "p", "THE WEEKEND EDIT / 01")]);
    set("product-art", { background: colors.color("Primary action", theme), color: colors.color("On primary", theme), padding: 24, gap: 12, radius: 14 });
    set("art-wordmark", { size: 28 });
    set("art-caption", { size: 11 });
    find("order").children.unshift(art);
    const add = find("action");
    add.text = "Add to bag \xB7 $64";
    add.attributes["data-site-action"] = "add";
    find("overlay").children.push(node4("bag-checkout", "button", "Go to checkout", [], { type: "button", "data-site-go": "checkout" }));
    set("bag-checkout", { background: colors.color("Primary action", theme), color: colors.color("On primary", theme), padding: 12, radius: 8 });
    find("main").children = find("main").children.filter((part) => part.id !== "action");
    find("order").children.push(add);
    applyButtonAsset(add, "Primary", colors, theme, styles, "lg");
    add.children.push(imageAsset("add-bag-icon", "bag", colors, theme, true, "On primary"));
    applyButtonAsset(find("bag-checkout"), "Primary", colors, theme, styles);
    const header = createHeaderModel(colors, theme);
    tree.children = tree.children.map((part) => part.id === "header" ? header.tree : part);
    Object.assign(styles, header.styles);
    const shop = node4("screen-shop", "section", "", find("main").children, { "data-site-screen": "shop" });
    const checkout = node4("screen-checkout", "section", "", [
      node4("checkout-title", "h2", "Delivery, sorted."),
      node4("checkout-intro", "p", "A few details, then you're on your way."),
      node4("checkout-form", "form", "", [
        node4("checkout-name-label", "label", "Your name", [], { for: "checkout-name" }),
        node4("checkout-name", "input", "", [], { id: "checkout-name", type: "text", value: "Alex Morgan", required: true }),
        node4("checkout-email-label", "label", "Email address", [], { for: "checkout-email" }),
        node4("checkout-email", "input", "", [], { id: "checkout-email", type: "email", placeholder: "you@example.com", required: true }),
        node4("checkout-submit", "button", "Place order", [], { type: "submit" }),
        node4("checkout-confirmation", "p", "Your details stay with this preview.", [], { "role": "status", "aria-live": "polite" })
      ], { "data-site-form": "checkout" })
    ], { "data-site-screen": "checkout", hidden: true });
    for (const id of ["checkout-name", "checkout-email"]) set(id, { background: colors.color("Control background", theme), color: colors.color("Control text", theme), border: colors.color("Control border", theme), padding: 12, radius: 8 });
    set("checkout-submit", { background: colors.color("Primary action", theme), color: colors.color("On primary", theme), padding: 12, radius: 8 });
    set("checkout-confirmation", { color: colors.color("Text muted", theme), size: 12 });
    for (const id of ["screen-shop", "screen-checkout", "screen-guide", "checkout-form"]) set(id, { gap: 16 });
    const guide = node4("screen-guide", "section", "", [
      node4("guide-heading", "h2", "The UI field guide"),
      node4("guide-intro", "p", "Real components. Every semantic role. Open a category, then click an element to see its tokens.")
    ], { "data-site-screen": "guide", hidden: true });
    const groups = /* @__PURE__ */ new Map();
    for (const role of palette.semantics) {
      if (!groups.has(role.group)) groups.set(role.group, []);
      groups.get(role.group).push(role);
    }
    let sequence = 0;
    for (const [group2, roles2] of groups) {
      const section = node4(`guide-group-${sequence}`, "details", "", [node4(`guide-title-${sequence}`, "summary", `${group2} (${roles2.length})`)]);
      set(section.id, { gap: 16 });
      if (group2 === "Surfaces") section.children.push(node4("guide-surfaces-link", "button", "Explore the page surfaces in Shop", [], { type: "button", "data-site-go": "shop" }));
      else {
        const first = recipeFor(roles2[0]);
        const complete = ["shipping", "address", "action"].includes(first.family);
        for (const role of complete ? [roles2[0]] : roles2) {
          const recipe = recipeFor(role), prefix = `site-${sequence++}-`;
          const part = JSON.parse(JSON.stringify(recipe.tree));
          const rename = (id) => prefix + id;
          const occurrences = /* @__PURE__ */ new Map();
          walk(part, (element) => {
            var _a2;
            const old = element.id;
            if (old === "choice") element.attributes["data-layout"] = "choice";
            if (old.startsWith("roles-")) element.attributes["data-layout"] = "roles";
            element.attributes["data-ui-part"] = old;
            const occurrence = (_a2 = occurrences.get(old)) != null ? _a2 : 0;
            occurrences.set(old, occurrence + 1);
            element.id = rename(old) + (occurrence ? `-${occurrence}` : "");
            if (occurrence && recipe.styles[old]) styles[element.id] = recipe.styles[old];
            if (element.attributes.id) element.attributes.id = rename(element.attributes.id);
            if (element.attributes.for) element.attributes.for = rename(element.attributes.for);
            if (element.attributes["data-preview-target"]) element.attributes["data-preview-target"] = rename(element.attributes["data-preview-target"]);
            delete element.attributes["data-active-role"];
          });
          part.attributes["data-mobile-family"] = recipe.family;
          if (recipe.indeterminate) walk(part, (element) => {
            if (element.attributes["data-ui-part"] === "check") element.attributes["data-indeterminate"] = "true";
          });
          for (const [id, value] of Object.entries(recipe.styles)) styles[rename(id)] = value;
          if (!complete) {
            let target2;
            walk(part, (element) => {
              if (element.id === rename(recipe.target)) target2 = element;
            });
            Object.assign(target2.attributes, {
              "data-preview-role": role.name,
              "data-preview-label": (_b = role.displayName) != null ? _b : role.name,
              "data-preview-token": role.token,
              "data-preview-property": recipe.property,
              "data-preview-placeholder": String(role.name.toLowerCase().includes("placeholder")),
              tabindex: "0"
            });
            if (recipe.property === "caret-color") styles[target2.id] = __spreadProps(__spreadValues({}, styles[target2.id]), { "caret-color": { token: role.token, hex: theme === "Dark" ? role.hexDark : role.hex } });
          }
          section.children.push(part);
        }
      }
      guide.children.push(section);
      sequence++;
    }
    applyButtonAsset(checkout.children[2].children.find((part) => part.id === "checkout-submit"), "Primary", colors, theme, styles);
    const assets = createAssetLibrary(colors, theme);
    Object.assign(styles, assets.styles);
    find("main").children = [shop, checkout, guide, assets.tree];
    for (const style of Object.values(styles)) if (style.border) {
      (_c = style.borderStyle) != null ? _c : style.borderStyle = "solid";
      (_d = style.borderWidth) != null ? _d : style.borderWidth = 1;
    }
    let target, property;
    walk(tree, (part) => {
      var _a2;
      delete part.attributes["data-active-role"];
      if (part.attributes["data-preview-token"] === selected.token && !target) {
        target = (_a2 = part.attributes["data-preview-target"]) != null ? _a2 : part.id;
        property = part.attributes["data-preview-property"];
      }
    });
    return { tree, styles, target: target != null ? target : "card", property: property != null ? property : "background-color" };
  }

  // js/configuration-fields.js
  var choices = (values) => values.map((value) => [value, value]);
  var fonts = choices(FONT_CATALOG.map((font) => font.family));
  var icons = Object.entries(STUDIO_ASSETS).filter(([, asset]) => asset.kind === "icon").map(([key, asset]) => [key, asset.name]);
  var CONFIGURATION_FIELDS = [
    { group: "foundations", key: "fontFamily", panel: "typography", label: "Body font", type: "select", default: "Inter", choices: fonts, special: "body-font", error: "Choose a font from the open-source font catalogue." },
    { group: "foundations", key: "headingFamily", panel: "typography", label: "Heading font", type: "select", default: "inherit", choices: [["inherit", "Use body font"], ...fonts], special: "heading-font", error: "Choose a supported heading font." },
    { group: "foundations", key: "fontSize", panel: "typography", label: "Body size (px)", type: "number", default: 14, min: 12, max: 20, step: 1 },
    { group: "foundations", key: "typeRatio", panel: "typography", label: "Type scale ratio", type: "number", default: 1.2, min: 1, max: 1.6, step: 1e-3 },
    { group: "foundations", key: "lineHeight", panel: "typography", label: "Body line height", type: "number", default: 1.5, min: 1.2, max: 2, step: 0.1 },
    { group: "foundations", key: "headingLeading", panel: "typography", label: "Heading line height", type: "number", default: 1.18, min: 1, max: 1.6, step: 0.01 },
    { group: "foundations", key: "bodyTracking", panel: "typography", label: "Body letter spacing (em)", type: "number", default: 0, min: -0.02, max: 0.1, step: 5e-3 },
    { group: "foundations", key: "headingTracking", panel: "typography", label: "Heading letter spacing (em)", type: "number", default: -0.02, min: -0.08, max: 0.1, step: 5e-3 },
    { group: "foundations", key: "headingWeight", panel: "typography", label: "Heading weight", type: "select", default: 700, choices: [[400, "Regular \xB7 400"], [700, "Bold \xB7 700"]], special: "heading-weight", error: "Choose Regular or Bold for headings." },
    { group: "foundations", key: "readingMeasure", panel: "typography", label: "Reading width (characters)", type: "number", default: 65, min: 45, max: 90, step: 1 },
    { group: "foundations", key: "spacing", panel: "spacing", label: "Spacing unit (px)", type: "number", default: 4, min: 2, max: 8, step: 1 },
    { group: "button", key: "variant", panel: "button", label: "Variant", type: "select", default: "Primary", choices: choices(BUTTON_VARIANTS) },
    { group: "button", key: "size", panel: "button", label: "Size", type: "select", default: "md", choices: Object.keys(BUTTON_SIZES).map((key) => [key, { sm: "Small", md: "Medium", lg: "Large" }[key]]) },
    { group: "button", key: "radius", panel: "button", label: "Radius (px)", type: "number", default: 8, min: 0, max: 32, step: 1 },
    { group: "button", key: "paddingX", panel: "button", label: "Horizontal padding (px)", type: "number", default: 16, min: 4, max: 32, step: 1 },
    { group: "button", key: "paddingY", panel: "button", label: "Vertical padding (px)", type: "number", default: 8, min: 4, max: 24, step: 1 },
    { group: "button", key: "icon", panel: "button", label: "Icon", type: "select", default: "none", choices: [["none", "No icon"], ...icons], error: "Choose an available button icon." },
    { group: "button", key: "state", panel: "button", label: "Preview state", type: "select", default: "default", choices: BUTTON_STATES.map((state) => [state, state[0].toUpperCase() + state.slice(1)]) },
    { group: "header", key: "brand", panel: "header", label: "Brand name", type: "text", default: "EVERYDAY / STUDIO", maxLength: 80 },
    { group: "header", key: "tagline", panel: "header", label: "Tagline", type: "text", default: "Fewer things. Better choices.", maxLength: 80 },
    { group: "header", key: "breakpoint", panel: "header", label: "Inline navigation from (px)", type: "number", default: 350, min: 280, max: 1200, step: 1 },
    { group: "header", key: "showNavigation", panel: "header", label: "Show navigation", type: "checkbox", default: true },
    { group: "header", key: "showMenu", panel: "header", label: "Collapse navigation on small screens", type: "checkbox", default: true },
    { group: "header", key: "showBag", panel: "header", label: "Show shopping bag", type: "checkbox", default: true }
  ];
  function configurationDefaults() {
    var _a, _b;
    const result = {};
    for (const field of CONFIGURATION_FIELDS) {
      (_b = result[_a = field.group]) != null ? _b : result[_a] = {};
      result[field.group][field.key] = field.default;
    }
    return result;
  }

  // js/studio-config.js
  var DEFAULT_CONFIG = configurationDefaults();
  function validateField(field, value) {
    var _a;
    if (field.type === "number") {
      if (typeof value !== "number" || !Number.isFinite(value) || value < field.min || value > field.max) {
        throw new Error(field.group + ": " + field.key + " must be between " + field.min + " and " + field.max + ".");
      }
    } else if (field.type === "select") {
      if (!field.choices.some(([choice]) => choice === value)) throw new Error((_a = field.error) != null ? _a : "Choose a valid " + field.label.toLowerCase() + ".");
    } else if (field.type === "checkbox") {
      if (typeof value !== "boolean") throw new Error("Invalid " + field.group + " visibility setting.");
    } else if (field.type === "text") {
      if (typeof value !== "string" || !value.trim() || value.length > field.maxLength) {
        throw new Error(field.group + ": " + field.key + " must contain 1 to " + field.maxLength + " characters.");
      }
    } else throw new Error("Unsupported configuration field type: " + field.type);
  }
  function normalizeConfig(value = {}) {
    var _a, _b;
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid Studio settings.");
    const result = configurationDefaults();
    for (const group2 of Object.keys(result)) {
      if (value[group2] !== void 0 && (!value[group2] || typeof value[group2] !== "object" || Array.isArray(value[group2]))) throw new Error("Invalid " + group2 + " settings.");
    }
    for (const field of CONFIGURATION_FIELDS) {
      const supplied = (_a = value[field.group]) == null ? void 0 : _a[field.key];
      const setting = supplied === void 0 ? field.default : supplied;
      validateField(field, setting);
      result[field.group][field.key] = setting;
    }
    const heading3 = fontEntry(headingFont(result.foundations));
    if (((_b = value.foundations) == null ? void 0 : _b.headingWeight) === void 0 && !heading3.weights.includes(result.foundations.headingWeight)) result.foundations.headingWeight = heading3.weights[0];
    if (!heading3.weights.includes(result.foundations.headingWeight)) throw new Error(heading3.family + " supports Regular (400) only.");
    return result;
  }
  function typographyCSS(config) {
    const f = config.foundations, scale = f.fontSize / 14, ratio = f.typeRatio / 1.2;
    return `:root { --font-body:${fontStack(f.fontFamily)}; --font-heading:${f.headingFamily === "inherit" ? "var(--font-body)" : fontStack(f.headingFamily)};
  --font-size-base:${f.fontSize}px; --type-ratio:${f.typeRatio}; --body-leading:${f.lineHeight}; --heading-leading:${f.headingLeading};
  --body-letter-spacing:${f.bodyTracking}em; --heading-letter-spacing:${f.headingTracking}em; --heading-tracking:${f.headingTracking}em; --heading-weight:${f.headingWeight}; --reading-measure:${f.readingMeasure}ch;
  --text-h3:${16 * scale * ratio}px; --text-hero-min:${30 * scale * ratio ** 2}px; --text-hero-max:${38 * scale * ratio ** 2}px; }
body { font-family:var(--font-body); font-size:var(--font-size-base); line-height:var(--body-leading); letter-spacing:var(--body-letter-spacing); font-synthesis:none; }
:is(h1,h2,h3), [data-mobile-site] :is(h1,h2,h3) { font-family:var(--font-heading); font-weight:var(--heading-weight); line-height:var(--heading-leading); letter-spacing:var(--heading-letter-spacing); }
[data-mobile-site] .part-store { font-family:var(--font-heading); font-weight:var(--heading-weight); letter-spacing:var(--heading-letter-spacing); }
button,input,[data-button-state] { font-family:var(--font-body); line-height:var(--body-leading); letter-spacing:var(--body-letter-spacing); }
p { max-inline-size:var(--reading-measure); }`;
  }
  function configurationCSS(config, website = false) {
    const f = config.foundations, b = config.button;
    return `:root { ${website ? "--space-unit" : "--spacing"}:${f.spacing}px; --button-radius:${b.radius}px; --button-pad-x:${b.paddingX}px; --button-pad-y:${b.paddingY}px; --button-gap:${resolveButtonGeometry(b, f).gap}px; --button-font-weight:${assetButtonWeight(f)}; }
${typographyCSS(config)}
[data-button-state] { font-size:${{ sm: 14, md: 16, lg: 18 }[b.size] * f.fontSize / 14}px; }
.ds-button.ds-button { font-size:${16 * f.fontSize / 14}px; }
.ds-button.ds-button--sm { font-size:${14 * f.fontSize / 14}px; }
.ds-button.ds-button--lg { font-size:${18 * f.fontSize / 14}px; }
${!config.header.showMenu ? "[data-mobile-site] .part-site-nav { display:grid; }" : ""}`;
  }

  // js/configured-recipes.js
  function configureRecipe(tree, styles, config, kind, colors, theme, role, target, property) {
    const walk2 = (part, visit) => {
      visit(part);
      part.children.forEach((child) => walk2(child, visit));
    };
    const find = (id) => {
      let found;
      walk2(tree, (part) => {
        if (part.id === id) found = part;
      });
      return found;
    };
    const f = config.foundations, b = config.button;
    for (const style of Object.values(styles)) {
      for (const key of ["padding", "gap"]) if (style[key] !== void 0) style[key] *= f.spacing / 4;
      if (style.size !== void 0) style.size *= f.fontSize / 14;
    }
    walk2(tree, (part) => {
      var _a, _b, _c;
      if (/^h[123]$/.test(part.tag) || part.id === "store") {
        const level = part.id === "store" ? 3 : Number(part.tag.slice(1));
        const style = (_a = styles[part.id]) != null ? _a : {};
        styles[part.id] = __spreadProps(__spreadValues({}, style), {
          size: ((_b = style.size) != null ? _b : { 1: 28, 2: 22, 3: 16 }[level] * f.fontSize / 14) * (f.typeRatio / 1.2) ** (4 - level),
          fontFamily: f.headingFamily === "inherit" ? f.fontFamily : f.headingFamily,
          weight: f.headingWeight,
          leading: f.headingLeading,
          tracking: f.headingTracking
        });
      }
      if (part.tag === "p") styles[part.id] = __spreadProps(__spreadValues({}, styles[part.id]), { maxInlineSize: `${f.readingMeasure}ch` });
      if (part.attributes["data-asset-button"] || part.attributes["data-button-state"]) {
        Object.assign(styles[part.id], resolveButtonGeometry(b, f, (_c = part.attributes["data-asset-size"]) != null ? _c : b.size));
        if (part.attributes["data-asset-button"]) styles[part.id].weight = assetButtonWeight(f);
      }
    });
    applyHeaderSettings(tree, config.header);
    if (kind === "button") {
      tree.children = tree.children.filter((part) => ["heading", "state-guide", `state-${b.state}`].includes(part.id));
      if (find("heading")) find("heading").text = `${b.variant} button \xB7 ${b.state}`;
      if (find("state-guide")) find("state-guide").text = `Showing the ${b.state} state. Change Preview state to compare. Click Background, Text, or Border to inspect its token.`;
      const button3 = find(b.state === "default" ? "action" : `action-${b.state}`);
      if (button3 && b.icon !== "none") button3.children.unshift(imageAsset("configured-button-icon", b.icon, colors, theme, true, `On ${b.variant.toLowerCase()}${b.state === "default" ? "" : " " + b.state}`));
    }
    if (kind) {
      walk2(tree, (part) => delete part.attributes["data-active-role"]);
      const chosen = find(target);
      if (chosen) chosen.attributes["data-active-role"] = role.name;
    }
    return { tree, target, property };
  }

  // js/components/index.js
  var COMPONENTS = [
    {
      id: "button",
      label: "Buttons",
      sectionLabel: "Components \u2192 Buttons",
      family: "action",
      settingsGroup: "button",
      previewButton: "preview-button",
      selectedRole: (config) => buttonStates(`${config.button.variant} action`).find((state) => state.state === config.button.state).background,
      title: (config) => `${config.button.variant} button \xB7 ${config.button.state}`,
      build: createButtonModel,
      validate({ role, config }) {
        if (role.group !== `${config.button.variant} action`) throw new Error("Button role and variant must match.");
        const state = buttonStates(role.group).find((state2) => state2.state === config.button.state);
        if (![state.background, state.foreground, state.border].includes(role.name)) throw new Error("Button role and preview state must match.");
      }
    },
    {
      id: "header",
      label: "Header",
      sectionLabel: "Layouts \u2192 Header",
      family: "site",
      settingsGroup: "header",
      previewButton: "preview-header",
      selectedRole: () => "Header background",
      title: () => "Header",
      build: ({ colors, theme }) => createHeaderExample(colors, theme),
      validate({ role }) {
        if (role.name !== "Header background") throw new Error("Choose Header background for a header layout.");
      }
    },
    {
      id: "asset",
      label: "Images and icons",
      sectionLabel: "Assets",
      family: "site",
      previewButton: "preview-asset",
      selectedRole: () => "Surface",
      title: (_, assetKey) => STUDIO_ASSETS[assetKey].name,
      build: ({ colors, theme, assetKey }) => createAssetExample(assetKey, colors, theme),
      validate({ role, assetKey }) {
        if (!Object.prototype.hasOwnProperty.call(STUDIO_ASSETS, assetKey)) throw new Error("Choose an available asset before inserting.");
        if (role.name !== "Surface") throw new Error("Choose Surface for an asset preview.");
      }
    }
  ];
  var getComponent = (id) => COMPONENTS.find((component) => component.id === id);

  // js/component-recipes.js
  var node5 = (id, tag, text2 = "", children = [], attributes = {}) => ({ id, tag, text: text2, children, attributes });
  var heading2 = (text2) => node5("heading", "h2", text2);
  var body2 = (text2) => node5("body", "p", text2);
  var button2 = (text2, id = "action") => node5(id, "button", text2, [], { type: "button" });
  var CHECKOUT_SURFACES = {
    card: "Background",
    header: "Header background",
    main: "Main background",
    footer: "Footer background",
    order: "Surface",
    summary: "Surface muted",
    raised: "Surface raised",
    overlay: "Surface overlay",
    inverse: "Surface inverse",
    "delivery-hover": "Surface hover",
    "delivery-active": "Surface active",
    "delivery-selected": "Surface selected",
    "delivery-disabled": "Surface disabled"
  };
  var SHIPPING_TEXT = {
    heading: "Heading",
    body: "Text",
    muted: "Text muted",
    subtle: "Text subtle",
    "inverse-copy": "Text inverse",
    "disabled-copy": "Text disabled",
    instructions: "Placeholder",
    "selected-copy": "Text selected"
  };
  var ADDRESS_BORDERS = {
    "address-default": "Border",
    "address-subtle": "Border subtle",
    card: "Border strong",
    "address-hover": "Border hover",
    "address-active": "Border active",
    "address-focus": "Border focus",
    "address-selected": "Border selected",
    "address-disabled": "Border disabled",
    "address-inverse": "Border inverse",
    "focus-target": "Focus",
    "ring-inner": "Focus ring inner",
    "ring-outer": "Focus ring outer",
    divider: "Divider"
  };
  var ACTIVE_COLOR = "#F37327";
  var COMPONENT_RECIPES = {
    address: () => node5("card", "article", "", [
      heading2("Shipping address"),
      body2("Checkout \xB7 Step 2 of 3"),
      node5("address-default", "section", "", [node5("recipient", "strong", "Alex Morgan"), node5("street", "p", "42 Market Street, Halifax")]),
      node5("address-subtle", "aside", "Leave parcels with reception if I'm out."),
      node5("options-title", "h3", "Saved addresses"),
      button2("Home \xB7 Hover state", "address-hover"),
      button2("Use current location \xB7 Active state", "address-active"),
      node5("address-selected", "section", "Home address \xB7 Selected for delivery"),
      node5("address-disabled", "section", "Office address \xB7 Unavailable", [], { "aria-disabled": "true" }),
      node5("address-label", "label", "Street address \xB7 Focus state", [], { for: "street-address" }),
      node5("address-focus", "input", "", [], { type: "text", id: "street-address", value: "42 Market Street" }),
      node5("divider", "hr"),
      node5("address-inverse", "aside", "Your delivery details are kept private."),
      button2("Continue to delivery \xB7 Focus outline", "focus-target"),
      node5("ring-outer", "section", "", [button2("Save this address \xB7 Two-part focus ring", "ring-inner")])
    ]),
    shipping: () => node5("card", "article", "", [
      node5("shipping-header", "header", "", [heading2("Shipping details"), node5("muted", "p", "Order #1048 \xB7 Standard delivery")]),
      node5("shipping-main", "main", "", [
        body2("Alex Morgan \xB7 42 Market Street, Halifax"),
        node5("subtle", "p", "Tracking last updated today at 9:41 AM."),
        node5("instructions-label", "label", "Delivery instructions", [], { for: "instructions" }),
        node5("instructions", "input", "", [], { id: "instructions", type: "text", placeholder: "Add a safe place for your parcel" }),
        node5("selected-label", "p", "Your saved delivery note"),
        node5("selected-copy", "p", "Leave with reception if I'm out."),
        node5("disabled-copy", "p", "Address changes are unavailable after dispatch.", [], { "aria-disabled": "true" })
      ]),
      node5("shipping-footer", "footer", "", [node5("inverse-area", "aside", "", [
        node5("inverse-copy", "p", "Need help with your delivery? Our team is here for you.")
      ])])
    ]),
    checkout: () => node5("card", "article", "", [
      node5("header", "header", "", [node5("store", "strong", "Everyday Store"), node5("secure", "p", "Secure checkout")]),
      node5("main", "main", "", [
        heading2("Checkout"),
        body2("Review your order and choose your delivery."),
        node5("order", "section", "", [
          node5("order-title", "h3", "Order summary"),
          node5("item", "p", "Everyday essentials \xB7 2 items"),
          node5("summary", "section", "", [node5("subtotal", "p", "Subtotal $64.00 \xB7 Shipping included"), node5("total", "strong", "Total $64.00")])
        ]),
        node5("raised", "section", "", [
          node5("delivery-title", "h3", "Delivery options"),
          button2("Standard delivery \xB7 Selected", "delivery-selected"),
          button2("Express delivery \xB7 Hover preview", "delivery-hover"),
          button2("Collect in store \xB7 Active preview", "delivery-active"),
          node5("delivery-disabled", "button", "Next-day delivery \xB7 Unavailable", [], { type: "button", disabled: true })
        ]),
        node5("overlay", "aside", "", [node5("overlay-title", "h3", "Delivery details"), node5("overlay-body", "p", "Your parcel will arrive by Friday. Leave it with reception if you're out.")]),
        node5("inverse", "aside", "", [node5("inverse-title", "strong", "Need a hand?"), node5("inverse-body", "p", "Our checkout team is here to help.")]),
        button2("Continue to payment")
      ]),
      node5("footer", "footer", "", [node5("footer-title", "strong", "Everyday Store"), node5("support", "p", "Secure payment \xB7 Free returns within 30 days")])
    ]),
    form: () => node5("card", "form", "", [
      heading2("Where should we send your receipt?"),
      body2("Keep your order details in one place."),
      node5("label", "label", "Email address", [], { for: "email" }),
      node5("field", "input", "", [], { id: "email", type: "email", placeholder: "name@example.com", value: "alex@example.com" }),
      node5("helper", "p", "We'll only use this for your receipt."),
      node5("choice", "label", "Email me order updates", [node5("check", "input", "", [], { type: "checkbox", checked: true })]),
      button2("Save delivery preferences")
    ]),
    selection: () => node5("card", "form", "", [
      heading2("Notification preferences"),
      body2("Choose how we keep you informed about your order."),
      node5("choice", "label", "Email me order updates", [node5("check", "input", "", [], { type: "checkbox", checked: true })]),
      body2("You can change your preferences at any time."),
      button2("Save preferences")
    ]),
    feedback: () => node5("card", "section", "", [
      heading2("Order status"),
      body2("Your latest checkout update."),
      node5("notice", "section", "", [
        node5("icon", "span", "\u25CF"),
        node5("notice-title", "h3", "Order received"),
        node5("notice-body", "p", "Your confirmation email is on its way.")
      ], { role: "status" }),
      button2("View order")
    ]),
    action: createButtonTree,
    link: () => node5("card", "section", "", [
      heading2("Your order is on its way"),
      body2("Order #1048 \xB7 Arriving Friday"),
      node5("summary", "section", "", [node5("item", "p", "Everyday essentials"), node5("total", "strong", "$64.00")]),
      node5("link", "a", "Track shipment \u2192", [], { href: "#tracking" }),
      node5("support", "p", "Tracking updates may take a few hours.")
    ]),
    surface: () => node5("card", "section", "", [
      heading2("Order summary"),
      body2("Review your order before checking out."),
      node5("summary", "section", "", [node5("item", "p", "Everyday essentials \xB7 2 items"), node5("total", "strong", "$64.00")]),
      node5("support", "p", "Delivery by Friday \xB7 Shipping included"),
      button2("Continue to payment")
    ])
  };
  var escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  function recipeHTML(tree) {
    const attributes = Object.entries(tree.attributes).filter(([key, value]) => key !== "class" && value !== false).map(([key, value]) => value === true ? ` ${key}` : ` ${key}="${escape(value)}"`).join("");
    const start = `<${tree.tag} class="part-${tree.id}${tree.attributes.class ? " " + escape(tree.attributes.class) : ""}"${attributes}>`;
    return ["input", "hr", "img"].includes(tree.tag) ? start : `${start}${tree.children.map(recipeHTML).join("")}${escape(tree.text)}</${tree.tag}>`;
  }
  function componentRecipe(palette, role, theme, options = {}) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    const config = normalizeConfig(options.configuration);
    const colors = new SampleColors(palette.semantics);
    const spec = sampleSpec(role, colors, theme);
    const name = role.name.toLowerCase();
    const component = !options.standalone ? getComponent(options.kind) : void 0;
    const family = (_a = component == null ? void 0 : component.family) != null ? _a : !options.standalone && (options.site || role.group === "Surfaces") ? "site" : role.group === "Borders and focus" ? "address" : role.group === "Text" ? "shipping" : role.group === "Surfaces" ? "checkout" : role.group === "Form controls" ? "form" : role.group === "Selection" ? "selection" : role.group === "Feedback" ? "feedback" : role.group.endsWith(" action") ? "action" : role.group === "Links" ? "link" : "surface";
    let tree = component || ["site", "action"].includes(family) ? null : COMPONENT_RECIPES[family](role.group);
    let nodeIndex;
    const find = (id) => {
      if (!nodeIndex) {
        nodeIndex = /* @__PURE__ */ new Map();
        const visit = (part) => {
          nodeIndex.set(part.id, part);
          part.children.forEach(visit);
        };
        visit(tree);
      }
      return nodeIndex.get(id);
    };
    const styles = {};
    const set = (id, values) => {
      styles[id] = __spreadValues(__spreadValues({}, styles[id]), values);
    };
    const color = (roleName) => colors.color(roleName, theme);
    set("card", { background: color("Surface"), color: color("Text"), border: color("Border"), padding: 24, gap: 14, radius: 16 });
    set("heading", { size: 22 });
    set("summary", { background: color("Surface muted"), padding: 16, gap: 8, radius: 8 });
    set("support", { color: color("Text muted"), size: 12 });
    set("helper", { color: color("Control helper text"), size: 12 });
    set("field", { background: color("Control background"), color: color("Control text"), border: color("Control border"), padding: 12, radius: 6 });
    set("action", { background: color("Primary action"), color: color("On primary"), border: color("Primary action border"), padding: 12, radius: 6 });
    set("check", { background: color("Checked background"), color: color("Checked mark"), border: color("Checked border"), padding: 4, radius: 4 });
    set("link", { color: spec.foreground });
    let target = "card", property = "background-color", paint2 = "background";
    let actionState;
    const actionInspection = {};
    if (component || family === "action") {
      const definition = component != null ? component : getComponent("button");
      const model = definition.build({ palette, role, theme, colors, spec, config, assetKey: options.assetKey });
      tree = model.tree;
      for (const id of Object.keys(styles)) delete styles[id];
      Object.assign(styles, model.styles);
      Object.assign(actionInspection, (_b = model.inspection) != null ? _b : {});
      actionState = model.state;
      target = model.target;
      property = model.property;
    } else if (family === "site") {
      const model = mobileSiteModel(palette, role, theme, (sampleRole) => componentRecipe(palette, sampleRole, theme, { standalone: true }));
      tree = model.tree;
      Object.assign(styles, model.styles);
      target = model.target;
      property = model.property;
    } else if (family === "address") {
      for (const [id, roleName] of Object.entries(ADDRESS_BORDERS)) {
        const outline = roleName === "Focus";
        set(id, {
          background: color(id === "address-inverse" ? "Surface inverse" : "Surface"),
          color: color(id === "address-inverse" ? "Text inverse" : id === "address-disabled" ? "Text muted" : "Text"),
          padding: id === "card" ? 24 : id === "divider" ? 0 : id === "ring-outer" ? 3 : 12,
          gap: 8,
          radius: id === "card" ? 16 : id === "divider" ? 0 : 6,
          [outline ? "outline" : "border"]: color(roleName),
          [outline ? "outlineWidth" : "borderWidth"]: ["Border strong", "Focus", "Focus ring outer"].includes(roleName) ? 3 : 1,
          [outline ? "outlineStyle" : "borderStyle"]: "solid"
        });
        find(id).attributes["data-border-role"] = roleName;
      }
      set("focus-target", { outlineOffset: 2 });
      set("divider", { height: 1 });
      target = (_c = Object.keys(ADDRESS_BORDERS).find((id) => ADDRESS_BORDERS[id] === role.name)) != null ? _c : "address-default";
      property = role.name === "Focus" ? "outline-color" : "border-color";
    } else if (family === "shipping") {
      for (const [id, roleName] of Object.entries(SHIPPING_TEXT)) {
        set(id, { color: color(roleName), size: id === "heading" ? 22 : ["muted", "subtle", "disabled-copy"].includes(id) ? 12 : 14 });
        find(id).attributes["data-text-role"] = roleName;
        find(id).attributes.tabindex = "0";
      }
      set("instructions", { background: color("Control background"), border: color("Control border"), padding: 12, radius: 6 });
      set("selected-copy", { background: color("Selection background"), padding: 10, radius: 4 });
      set("inverse-area", { background: color("Surface inverse"), padding: 16, radius: 8 });
      set("shipping-header", { gap: 4 });
      set("shipping-main", { gap: 12 });
      target = (_d = Object.keys(SHIPPING_TEXT).find((id) => SHIPPING_TEXT[id] === role.name)) != null ? _d : "body";
      property = "color";
      find(target).attributes["data-selected-text"] = "true";
    } else if (family === "checkout") {
      for (const [id, roleName] of Object.entries(CHECKOUT_SURFACES)) {
        const state = id.startsWith("delivery-");
        set(id, {
          background: color(roleName),
          color: color(id === "inverse" ? "Text inverse" : state && id === "delivery-disabled" ? "Text muted" : "Text"),
          border: color("Border"),
          padding: id === "card" ? 0 : 16,
          gap: id === "card" ? 0 : 10,
          radius: ["card", "header", "main", "footer"].includes(id) ? 0 : 8
        });
        find(id).attributes["data-surface-role"] = roleName;
      }
      target = (_e = Object.keys(CHECKOUT_SURFACES).find((id) => CHECKOUT_SURFACES[id] === role.name)) != null ? _e : "card";
      find(target).attributes["data-selected-surface"] = "true";
    } else if (family === "form") {
      target = name.includes("label") || name.includes("required") ? "label" : name.includes("helper") ? "helper" : "field";
      property = name.includes("caret") ? "caret-color" : name.includes("placeholder") ? "color" : name.includes("border") ? "border-color" : name.includes("background") ? "background-color" : "color";
      if (name.includes("placeholder")) {
        find("field").attributes.value = "";
      }
      if (name.includes("readonly")) find("field").attributes.readonly = true;
      if (name.includes("invalid")) find("field").attributes["aria-invalid"] = "true";
      if (name.includes("invalid") || name.includes("valid") || name.includes("helper")) find("helper").text = spec.body;
      if (name.includes("required")) find("label").text += " *";
    } else if (family === "selection") {
      target = name.includes("text") ? "choice" : "check";
      property = name.includes("border") ? "border-color" : name.includes("mark") || name.includes("text") ? "color" : "background-color";
      find("check").attributes.checked = spec.checked;
    } else if (family === "feedback") {
      set("notice", { background: spec.background, color: spec.foreground, border: spec.border, padding: 16, gap: 8, radius: 8 });
      set("icon", { color: spec.accent });
      find("notice-title").text = spec.label;
      find("notice-body").text = spec.body;
      target = name.includes("icon") ? "icon" : "notice";
      property = name.includes("text") || name.startsWith("on ") || name.includes("icon") ? "color" : name.includes("border") ? "border-color" : "background-color";
    } else if (family === "link") {
      target = "link";
      property = "color";
    }
    if (name.includes("inverse") && !["checkout", "shipping", "address", "site"].includes(family)) set("card", { background: color("Surface inverse"), color: color("Text inverse") });
    paint2 = property === "background-color" ? "background" : property === "outline-color" ? "outline" : property === "border-color" ? "border" : "color";
    const own = { hex: theme === "Dark" ? role.hexDark : role.hex, token: role.token };
    set(target, { [paint2]: own });
    if (spec.disabled && !["checkout", "shipping", "address", "action", "site"].includes(family)) {
      find(target).attributes.disabled = true;
      set(target, { opacity: 0.55 });
    }
    find(target).attributes["data-active-role"] = role.name;
    const inspectRoles = family === "action" ? actionInspection : family === "address" ? ADDRESS_BORDERS : family === "shipping" ? SHIPPING_TEXT : family === "checkout" ? CHECKOUT_SURFACES : {};
    for (const [id, roleName] of Object.entries(inspectRoles)) {
      const assigned = colors.role(roleName);
      const attributes = find(id).attributes;
      attributes["data-preview-role"] = (_f = assigned == null ? void 0 : assigned.name) != null ? _f : roleName;
      attributes["data-preview-label"] = (_h = (_g = assigned == null ? void 0 : assigned.displayName) != null ? _g : assigned == null ? void 0 : assigned.name) != null ? _h : roleName;
      attributes["data-preview-token"] = (_i = assigned == null ? void 0 : assigned.token) != null ? _i : "";
      attributes["data-preview-property"] = family === "action" ? roleName.startsWith("On ") ? "color" : roleName.endsWith(" border") ? "border-color" : "background-color" : family === "address" ? roleName === "Focus" ? "outline-color" : "border-color" : family === "shipping" ? "color" : "background-color";
      attributes["data-preview-placeholder"] = String(id === "instructions");
      attributes.tabindex = "0";
    }
    if (!options.standalone) {
      const configured = configureRecipe(tree, styles, config, component == null ? void 0 : component.id, colors, theme, role, target, property);
      tree = configured.tree;
      target = configured.target;
      property = configured.property;
      nodeIndex = void 0;
    }
    if (component) {
      for (const id of Object.keys(styles)) if (!find(id)) delete styles[id];
    }
    const customProperty = `--${keyOf(role.name)}`;
    resolveLayoutModel(tree, styles);
    const cssVariables = /* @__PURE__ */ new Map([["--background", color("Background").hex], ["--text", color("Text").hex], [customProperty, own.hex]]);
    const cssLines = Object.entries(styles).filter(([id]) => find(id)).map(([id, style]) => {
      const rules = Object.entries(style).map(([key, value]) => {
        var _a2, _b2;
        const keyMap = {
          background: "background-color",
          border: "border-color",
          outline: "outline-color",
          size: "font-size",
          radius: "border-radius",
          borderWidth: "border-width",
          borderStyle: "border-style",
          outlineWidth: "outline-width",
          outlineStyle: "outline-style",
          outlineOffset: "outline-offset",
          minHeight: "min-height",
          paddingInline: "padding-inline",
          inlineSize: "inline-size",
          aspectRatio: "aspect-ratio",
          maxInlineSize: "max-inline-size",
          fontFamily: "font-family",
          weight: "font-weight",
          leading: "line-height",
          tracking: "letter-spacing"
        };
        const cssKey = (_a2 = keyMap[key]) != null ? _a2 : key;
        let cssValue = key === "fontFamily" ? "var(--font-heading)" : key === "tracking" ? `${value}em` : typeof value === "number" && !["opacity", "weight", "leading"].includes(key) ? ["padding", "paddingInline", "gap"].includes(key) ? value === 0 ? "0" : `calc(var(--spacing) * ${value / config.foundations.spacing})` : ["size", "radius"].includes(key) ? `${value / 16}rem` : `${value}px` : value;
        if (typeof value === "object") {
          if ((_b2 = value.token) == null ? void 0 : _b2.startsWith("color.semantic.")) {
            const variable = `--${value.token.slice("color.semantic.".length)}`;
            cssVariables.set(variable, value.hex);
            cssValue = `var(${variable})`;
          } else cssValue = value.hex;
        }
        return `  ${cssKey}: ${cssValue};`;
      });
      return `.part-${id} {
${rules.join("\n")}
}`;
    });
    const targetSelector = `.part-${target}${name.includes("placeholder") ? "::placeholder" : ""}`;
    cssLines.push(`${targetSelector} { ${property}: var(${customProperty}); }`);
    if (!["address", "action", "site"].includes(family) && (property === "outline-color" || name.includes("focus"))) cssLines.push(`.part-${target} { outline: 3px solid var(${customProperty}); outline-offset: 2px; }`);
    const selectedRules = [
      cssLines.find((rule) => rule.startsWith(`.part-${target} {`)),
      targetSelector !== `.part-${target}` || property === "caret-color" ? [...cssLines].reverse().find((rule) => rule.startsWith(`${targetSelector} {`)) : "",
      options.kind === "asset" ? cssLines.find((rule) => rule.startsWith(".part-configured-asset {")) : ""
    ].filter(Boolean).join("\n");
    const usedVariables = [...new Set([...selectedRules.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((match) => match[1]))];
    let productionCSS = "";
    let utilityOptions;
    if (actionState) {
      const lesson = buttonLesson(role, actionState, styles[target], config.foundations);
      productionCSS = lesson.css;
      const selectedButton = find(target);
      const icon = selectedButton.children.find((part) => part.attributes["data-asset-kind"] === "icon");
      utilityOptions = __spreadProps(__spreadValues({}, lesson.utilityOptions), { content: (icon ? recipeHTML(icon) : "") + escape(spec.label) });
      usedVariables.push(...lesson.variables.filter((key) => !usedVariables.includes(key)));
    }
    const learningTokens = cssTokenSheet(palette, new Map(usedVariables.map((key) => [key, cssVariables.get(key)])), role, true);
    const tokens = cssTokenSheet(palette, cssVariables, role);
    const responsive = family === "site" ? `/* Mobile first: w-full; page sections own their spacing. */
.part-card { box-sizing: border-box; inline-size: 100%; max-inline-size: none; min-inline-size: 0; padding: 0; overflow-wrap: anywhere; }
.part-card input, .part-card button { box-sizing: border-box; inline-size: 100%; min-inline-size: 0; }
` : responsiveCardCSS();
    const learningCSS = `/* ${role.name.replace(/\*\//g, "")} \xB7 ${theme} preview; set data-theme="light" or "dark" */
${learningTokens.css}

/* Consume the website token in the selected component */
${learningTokens.rewrite(selectedRules + productionCSS + "\n\n" + responsive)}${learningTokens.alternative}`;
    const tailwindCSS = tailwindExample(learningTokens, role, property, find(target).tag, name.includes("placeholder"), utilityOptions) + (actionState ? "\n" + configurationCSS(config, true) : "");
    const baseCSS = `* { box-sizing: border-box; }
body { margin: 0; padding: 24px; font: 14px/1.5 Inter, system-ui, sans-serif; background: var(--background, ${color("Background").hex}); color: var(--text, ${color("Text").hex}); }
h2,h3,p { margin: 0; }
.part-card, .part-summary, .part-notice { display: flex; flex-direction: column; gap: 12px; }
.part-card { max-width: 480px; margin: auto; }
.part-card, .part-field, .part-action, .part-notice, .part-summary { border: 1px solid transparent; }
input,button { font: inherit; }
.part-field, .part-action { width: 100%; }
.part-action { cursor: pointer; }
.part-action:active { transform: translateY(1px); }
.part-choice { display: flex; gap: 8px; align-items: center; }
.part-check { appearance: none; width: 20px; height: 20px; border: 2px solid; display: inline-grid; place-items: center; flex: none; }
.part-check:checked::after { content: '\u2713'; color: inherit; line-height: 1; }
.part-check:indeterminate::after { content: '\u2212'; color: inherit; }
a { text-decoration: underline; }
`;
    const checkoutCSS = family === "checkout" ? `
.part-header, .part-main, .part-footer, .part-order, .part-raised, .part-overlay, .part-inverse { display: flex; flex-direction: column; }
.part-card { overflow: hidden; border-radius: 12px; }
.part-raised button { font: inherit; text-align: left; border: 1px solid; cursor: pointer; }
.part-raised button:disabled { cursor: not-allowed; }

` : "";
    const shippingCSS = family === "shipping" ? `
.part-shipping-header, .part-shipping-main, .part-shipping-footer { display: flex; flex-direction: column; }
.part-instructions { font: inherit; width: 100%; border: 1px solid; }
.part-instructions::placeholder { color: var(--placeholder); opacity: 1; }

` : "";
    const inspectorCSS = `
[data-preview-role] { cursor: pointer; }
[data-preview-role]:focus-visible { box-shadow: 0 0 0 1px ${color("Focus").hex}; }
.preview-inspector { position: sticky; bottom: 0; margin-top: 20px; padding: 12px; border: 1px solid #60748D; border-radius: 8px; background: ${color("Surface").hex}; color: ${color("Text").hex}; font: 11px/1.5 ui-monospace, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
`;
    const addressCSS = family === "address" ? `
.part-address-default { display: flex; flex-direction: column; }
.part-card button, .part-address-focus { font: inherit; text-align: left; width: 100%; }
.part-divider { width: 100%; margin: 8px 0; border-width: 1px 0 0; }
` : "";
    const activeCSS = `
.active-marker { position: absolute; z-index: 2; border: 2px dotted ${ACTIVE_COLOR}; border-radius: 8px; pointer-events: none; }
.preview-inspector { z-index: 3; }
`;
    const actionCSS = family === "action" ? `
[data-button-card] { display: flex; flex-direction: column; }
[data-button-state] { font: inherit; display: flex; justify-content: center; align-items: center; width: 100%; cursor: pointer; }
[data-button-state]:disabled { cursor: not-allowed; opacity: 1; }
[data-button-card] > div { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
[data-button-role] { font: inherit; font-size: 0.6875rem; cursor: pointer; }
.part-state-guide { font-size: 0.75rem; }
` : "";
    const inspected = family === "site" || Object.keys(inspectRoles).length;
    const settingsCSS = configurationCSS(config);
    const siteCSS = family === "site" ? ((_j = options.siteCSS) != null ? _j : "").replace("(min-width:350px)", `(min-width:${config.header.breakpoint}px)`) + "\n" + (options.kind === "asset" ? "" : assetButtonCSS(palette)) : "";
    const css = `${tokens.css}
${baseCSS}${cssLines.join("\n")}${checkoutCSS}${shippingCSS}${addressCSS}${actionCSS}${inspected ? inspectorCSS : ""}${activeCSS}
${responsive}
${siteCSS}
${settingsCSS}`;
    const websiteTokens = cssTokenSheet(palette, cssVariables, role, true);
    const siteBaseCSS = `${websiteTokens.css}
${websiteTokens.rewrite(baseCSS + cssLines.join("\n") + checkoutCSS + shippingCSS + addressCSS + actionCSS + (inspected ? inspectorCSS : "") + activeCSS + "\n" + responsive)}`;
    const websiteCSS = `${siteBaseCSS}
${websiteTokens.rewrite(siteCSS)}
${configurationCSS(config, true)}`;
    return { family, tree, styles, target, property, config, css, websiteCSS, siteBaseCSS, buttonCSS: family === "site" ? websiteTokens.rewrite(assetButtonCSS(palette)) + "\n" + configurationCSS(config, true) : "", learningCSS: learningCSS + "\n" + configurationCSS(config, true), tailwindCSS, html: recipeHTML(tree), role, theme, indeterminate: spec.indeterminate === true };
  }

  // js/figma/variable-engine.js
  function toFigmaColor(hex) {
    const { r, g, b } = ColorEngine.hexToRgb(hex);
    return { r: r / 255, g: g / 255, b: b / 255 };
  }
  function variableName(token) {
    return token.replace(/\./g, "/");
  }
  function ensureModes(collection) {
    for (const theme of THEMES) {
      if (!collection.modes.some((mode) => mode.name === theme)) collection.addMode(theme);
    }
  }
  var _api, _collections, _variablesByCollection, _PaletteVariables_instances, createCollection_fn, validateTypes_fn, writeCollection_fn;
  var _PaletteVariables = class _PaletteVariables {
    constructor(api, collections, variables) {
      __privateAdd(this, _PaletteVariables_instances);
      __privateAdd(this, _api);
      __privateAdd(this, _collections);
      __privateAdd(this, _variablesByCollection, /* @__PURE__ */ new Map());
      __privateSet(this, _api, api);
      __privateSet(this, _collections, collections);
      for (const variable of variables) {
        const id = variable.variableCollectionId;
        if (!__privateGet(this, _variablesByCollection).has(id)) __privateGet(this, _variablesByCollection).set(id, /* @__PURE__ */ new Map());
        __privateGet(this, _variablesByCollection).get(id).set(variable.name, variable);
      }
    }
    static async load(api) {
      const [collections, variables] = await Promise.all([
        api.getLocalVariableCollectionsAsync(),
        api.getLocalVariablesAsync()
      ]);
      return new _PaletteVariables(api, collections, variables);
    }
    writePalette(palette) {
      const entries = [...palette.tokens, ...palette.semantics];
      let light = __privateGet(this, _collections).find((collection) => collection.name === palette.name);
      __privateMethod(this, _PaletteVariables_instances, validateTypes_fn).call(this, light, entries);
      light != null ? light : light = __privateMethod(this, _PaletteVariables_instances, createCollection_fn).call(this, palette.name, "Light");
      try {
        ensureModes(light);
      } catch (error) {
        if (!/limited to\s+\d+\s+modes?\s+only|mode limit|maximum.*modes/i.test(error.message)) throw error;
        const darkName = `${palette.name} / Dark`;
        const existingDark = __privateGet(this, _collections).find((collection) => collection.name === darkName);
        __privateMethod(this, _PaletteVariables_instances, validateTypes_fn).call(this, existingDark, entries);
        const dark = existingDark != null ? existingDark : __privateMethod(this, _PaletteVariables_instances, createCollection_fn).call(this, darkName, "Dark");
        return __spreadProps(__spreadValues(__spreadValues({}, __privateMethod(this, _PaletteVariables_instances, writeCollection_fn).call(this, light, ["Light"], palette)), __privateMethod(this, _PaletteVariables_instances, writeCollection_fn).call(this, dark, ["Dark"], palette)), {
          split: true
        });
      }
      return __spreadProps(__spreadValues({}, __privateMethod(this, _PaletteVariables_instances, writeCollection_fn).call(this, light, THEMES, palette)), { split: false });
    }
  };
  _api = new WeakMap();
  _collections = new WeakMap();
  _variablesByCollection = new WeakMap();
  _PaletteVariables_instances = new WeakSet();
  createCollection_fn = function(name, theme) {
    const collection = __privateGet(this, _api).createVariableCollection(name);
    collection.renameMode(collection.defaultModeId, theme);
    return collection;
  };
  validateTypes_fn = function(collection, entries) {
    const existing = __privateGet(this, _variablesByCollection).get(collection == null ? void 0 : collection.id);
    for (const { token } of entries) {
      const variable = existing == null ? void 0 : existing.get(variableName(token));
      if (variable && variable.resolvedType !== "COLOR") {
        throw new Error(`Existing variable is not a color: ${token}`);
      }
    }
  };
  writeCollection_fn = function(collection, themes, palette) {
    const existing = __privateGet(this, _variablesByCollection).get(collection.id);
    const variables = /* @__PURE__ */ new Map();
    const modeIds = new Map(themes.map((theme) => {
      var _a;
      const mode = collection.modes.find((mode2) => mode2.name === theme);
      return [theme, (_a = mode == null ? void 0 : mode.modeId) != null ? _a : collection.defaultModeId];
    }));
    const getColor = (token) => {
      var _a;
      const name = variableName(token);
      return (_a = existing == null ? void 0 : existing.get(name)) != null ? _a : __privateGet(this, _api).createVariable(name, collection, "COLOR");
    };
    for (const { token, hex } of palette.tokens) {
      const variable = getColor(token);
      const color = toFigmaColor(hex);
      for (const id of modeIds.values()) variable.setValueForMode(id, color);
      variables.set(token, variable);
    }
    for (const role of palette.semantics) {
      const variable = getColor(role.token);
      for (const [theme, id] of modeIds) {
        const source = variables.get(role[`source${theme}`]);
        variable.setValueForMode(id, __privateGet(this, _api).createVariableAlias(source));
      }
      variables.set(role.token, variable);
    }
    return Object.fromEntries([...modeIds].map(([theme, modeId]) => [theme, { collection, modeId, variables }]));
  };
  var PaletteVariables = _PaletteVariables;

  // js/figma/canvas-nodes.js
  var PADDING = 16;
  var WIDTH = MOBILE_WIDTH;
  var CONTENT = WIDTH - PADDING * 2;
  var CARD_WIDTH = CONTENT;
  var FONT = { family: "Inter", style: "Regular" };
  var TEXT_LINE_HEIGHT = 150;
  var TEXT_TRACKING = 0;
  function configureTypography(settings) {
    var _a, _b, _c;
    FONT.family = (_a = settings == null ? void 0 : settings.fontFamily) != null ? _a : "Inter";
    TEXT_LINE_HEIGHT = ((_b = settings == null ? void 0 : settings.lineHeight) != null ? _b : 1.5) * 100;
    TEXT_TRACKING = ((_c = settings == null ? void 0 : settings.bodyTracking) != null ? _c : 0) * 100;
  }
  function paint(hex, variable) {
    const fill = { type: "SOLID", color: toFigmaColor(hex) };
    return variable ? figma.variables.setBoundVariableForPaint(fill, "color", variable) : fill;
  }
  function themedPaint(value, variables) {
    return paint(value.hex, variables.get(value.token));
  }
  function stack(node6, direction, width, spacing) {
    node6.layoutMode = direction;
    node6.resize(width, 100);
    node6.primaryAxisSizingMode = direction === "VERTICAL" ? "AUTO" : "FIXED";
    node6.counterAxisSizingMode = direction === "VERTICAL" ? "FIXED" : "AUTO";
    node6.itemSpacing = spacing;
  }
  function frame(parent2, name, direction, width, spacing = 12) {
    const node6 = figma.createFrame();
    parent2.appendChild(node6);
    node6.name = name;
    stack(node6, direction, width, spacing);
    if (parent2.layoutMode === "VERTICAL") node6.layoutAlign = "STRETCH";
    if (parent2.layoutMode === "HORIZONTAL") node6.layoutGrow = 1;
    node6.primaryAxisAlignItems = "MIN";
    node6.counterAxisAlignItems = "MIN";
    node6.fills = [];
    node6.clipsContent = false;
    return node6;
  }
  var DEFAULT_TEXT = paint("#182230");
  function text(parent2, content, size = 14, width = CONTENT, fill = DEFAULT_TEXT, name = "Label") {
    const node6 = figma.createText();
    parent2.appendChild(node6);
    node6.fontName = FONT;
    node6.fontSize = size;
    node6.lineHeight = { unit: "PERCENT", value: TEXT_LINE_HEIGHT };
    node6.letterSpacing = { unit: "PERCENT", value: TEXT_TRACKING };
    node6.resize(width, 24);
    node6.textAutoResize = "HEIGHT";
    node6.characters = content;
    node6.name = name;
    node6.fills = [fill];
    if (parent2.layoutMode === "VERTICAL") node6.layoutAlign = "STRETCH";
    return node6;
  }
  function swatch(parent2, hex, width, height, variable, outlined = true) {
    const node6 = figma.createRectangle();
    parent2.appendChild(node6);
    node6.name = "Color swatch";
    node6.resize(width, height);
    node6.fills = [paint(hex, variable)];
    if (outlined) {
      node6.cornerRadius = 6;
      node6.strokes = [paint("#D0D5DD")];
      node6.strokeWeight = 1;
      node6.strokeAlign = "INSIDE";
    }
    return node6;
  }
  function applyMode(node6, binding) {
    if (binding) node6.setExplicitVariableModeForCollection(binding.collection, binding.modeId);
  }

  // samples/mobile-site.css
  var mobile_site_default = `/* Everyday mini site. Layout is independent of the plugin's css/studio.css.
   Colours are injected from the live design-system assignments. */
:root { --space-unit: 4px; --font-body: Inter, ui-sans-serif, system-ui, sans-serif; }
html { scroll-behavior: smooth; }
body { margin: 0; padding: 12px; font-family: var(--font-body); }
[data-mobile-site], [data-mobile-site] * { box-sizing: border-box; min-inline-size: 0; }
[data-mobile-site] { inline-size: 100%; max-inline-size: none; padding: 0 !important; margin-inline: auto; overflow: clip; border-radius: 24px; container-type:inline-size; }
[data-mobile-site] :is(header, main, footer, section, article, aside, form, nav, div, details) { inline-size: 100%; }
[data-mobile-site] :is(header, main, footer, section, article, aside, form, nav, div) { display: flex; flex-direction: column; }
[data-mobile-site] [hidden] { display: none !important; }
[data-mobile-site] :is(h2,h3,p,strong,label,input,button,a,summary) { max-inline-size: 100%; overflow-wrap: anywhere; }
[data-mobile-site] :is(h2,h3,p) { margin: 0; }
[data-mobile-site] h2 { letter-spacing: -0.045em; line-height: 1.12; }
[data-mobile-site] h3 { font-size: var(--text-h3,1rem); line-height: 1.3; letter-spacing: -0.02em; }
[data-mobile-site] :is(button,input) { inline-size: 100%; font: inherit; min-block-size: 44px; }
:where([data-mobile-site]) button { cursor: pointer; border: 1px solid transparent; }
[data-mobile-site] button:disabled { cursor: not-allowed; }
:where([data-mobile-site]) input { border: 1px solid; }
[data-mobile-site] input::placeholder { color: inherit; opacity: 1; }
[data-mobile-site] [data-ui-part="instructions"]::placeholder { color: var(--placeholder); }
[data-mobile-site] [data-layout="roles"] { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); }
[data-mobile-site] [data-layout="choice"] { flex-direction: row; align-items: center; }
[data-mobile-site] [data-layout="choice"] input { inline-size: 20px; min-block-size: 20px; }
[data-mobile-site] [data-ui-part="check"] { appearance: none; inline-size: 20px; block-size: 20px; min-block-size: 20px; border-width: 2px; border-style: solid; display: grid; place-items: center; }
[data-mobile-site] [data-ui-part="check"]:checked::after { content: "\\2713"; }
[data-mobile-site] [data-ui-part="check"]:indeterminate::after { content: "\\2212"; }
[data-mobile-site] .part-store { letter-spacing: 0.04em; font-size: 0.6875rem; font-weight:800; overflow-wrap:normal; word-break:normal; }
[data-mobile-site] .part-heading { font-size: clamp(var(--text-hero-min,1.875rem), 8vw, var(--text-hero-max,2.375rem)); }
[data-mobile-site] .part-product-art { min-block-size: 190px; justify-content: center; text-align: center; transform: none; }
[data-mobile-site] img[data-asset-kind="image"] { display:block; inline-size:100%; block-size:auto; border-radius:12px; }
[data-mobile-site] img[data-asset-kind="icon"] { display:block; inline-size:24px; block-size:24px; flex:none; }
[data-mobile-site] .part-site-nav { grid-template-columns:repeat(4,minmax(0,1fr)); }
[data-mobile-site] .part-screen-assets :is(figure,figcaption) { margin:0; inline-size:100%; }
[data-mobile-site] .part-screen-assets figure { display:flex; flex-direction:column; gap:8px; }
[data-mobile-site] .part-screen-assets figcaption { font-size:.75rem; }
[data-mobile-site] .part-assets-icons > div { flex-direction:row; align-items:center; gap:12px; padding-block:12px; }
[data-mobile-site] .part-art-wordmark { letter-spacing: -0.06em; font-weight: 800; }
[data-mobile-site] .part-art-caption { letter-spacing: 0.12em; }
[data-mobile-site] .part-header { border-block-end: 1px solid var(--border); }
[data-mobile-site] .part-header-top { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:12px; }
[data-mobile-site] .part-header-brand { display:flex; flex-direction:column; align-items:flex-start; justify-content:center; gap:4px; border:0; padding:0; text-align:start; background:transparent; color:inherit; }
[data-mobile-site] .part-header-brand :is(strong,span) { text-align:start; }
[data-mobile-site] .part-header > .part-secure { display:block; inline-size:100%; margin-block-start:-8px; }
[data-mobile-site] .part-header-tools { inline-size:auto; display:flex; flex-direction:row; gap:8px; }
[data-mobile-site] :is(.part-header-bag,.part-header-menu) { display:flex; flex-direction:row; align-items:center; justify-content:center; inline-size:auto; gap:4px; padding:8px; min-inline-size:44px; }
[data-mobile-site] .part-header-bag-count { font-size:.6875rem; font-weight:700; }
[data-mobile-site] .part-site-nav { display:none; grid-template-columns:1fr; gap:6px; }
[data-mobile-site] .part-header[data-menu-open="true"] .part-site-nav { display:grid; }
[data-mobile-site] .part-header button:focus-visible { outline:3px solid var(--focus); outline-offset:2px; }
[data-mobile-site] .part-site-nav button { text-align:start; min-block-size:44px; }
@container (min-width:350px) {
  [data-mobile-site] .part-store { font-size:.8125rem; letter-spacing:.09em; }
  [data-mobile-site] .part-header-menu { display:none; }
  [data-mobile-site] .part-site-nav { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); }
  [data-mobile-site] .part-site-nav button { text-align:center; }
}
[data-mobile-site] nav button[aria-current="page"] { text-decoration: underline; text-underline-offset: 5px; font-weight: 700; }
[data-mobile-site] .part-footer { border-block-start: 1px solid var(--border); }
[data-mobile-site] details > summary { cursor: pointer; padding-block: 16px; font-weight: 650; border-block-end: 1px solid var(--border); }
[data-mobile-site] details[open] > summary { margin-block-end: 16px; }
[data-mobile-site] [data-mobile-family]:not([data-mobile-site]) { display: flex; flex-direction: column; margin-block-end: 20px; }
[data-mobile-site] [data-preview-role]:focus-visible { outline-offset: 3px; }
.preview-inspector { inline-size:100%; max-inline-size:none; margin-inline:auto; }
@media (width >= 40rem) { body { padding: 20px; } }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`;

  // js/project-model.js
  var PROJECT_VERSION = 1;

  // js/figma/recipe-renderer.js
  function storeSource(node6, key, value) {
    if (value.length <= 2e4) return node6.setPluginData(key, value);
    const count = Math.ceil(value.length / 2e4);
    node6.setPluginData(key, JSON.stringify({ version: 1, chunks: count, prefix: key + ":" }));
    for (let index = 0; index < count; index++) node6.setPluginData(`${key}:${index}`, value.slice(index * 2e4, (index + 1) * 2e4));
  }
  async function insertComponent(palette, role, theme, binding, options = {}) {
    var _a, _b, _c, _d, _e, _f;
    const page = figma.currentPage;
    await page.loadAsync();
    const recipe = componentRecipe(palette, role, theme, __spreadProps(__spreadValues({}, options), { siteCSS: mobile_site_default }));
    const variables = (_a = binding == null ? void 0 : binding.variables) != null ? _a : /* @__PURE__ */ new Map();
    const center = figma.viewport.center;
    let root;
    try {
      let render = function(part, parent2, width, inherited) {
        var _a2, _b2, _c2, _d2, _e2, _f2, _g, _h, _i, _j, _k, _l;
        if (part.nativeLayout.hidden) return;
        const style = __spreadValues(__spreadValues({}, inherited), recipe.styles[part.id]);
        if (part.nativeLayout.responsiveType) style.size = responsiveFontSize(part.nativeLayout.responsiveType, recipe.config.foundations);
        const horizontal = part.nativeLayout.direction === "row";
        const container = frame(parent2, `Component / ${part.id}`, horizontal ? "HORIZONTAL" : "VERTICAL", width, (_a2 = style.gap) != null ? _a2 : 8);
        if (part.nativeLayout.sizing !== "fill") {
          container.layoutGrow = 0;
          container.layoutAlign = "INHERIT";
        }
        if (part.id === recipe.target) selected = container;
        container.itemSpacing = (_b2 = style.gap) != null ? _b2 : 8;
        if (part.attributes["data-preview-token"]) container.setPluginData("semantic-role", part.attributes["data-preview-token"]);
        const padding = (_c2 = style.padding) != null ? _c2 : 0;
        container.paddingTop = container.paddingBottom = container.paddingLeft = container.paddingRight = padding;
        if (style.paddingInline !== void 0) container.paddingLeft = container.paddingRight = style.paddingInline;
        container.cornerRadius = (_d2 = style.radius) != null ? _d2 : 0;
        if (style.minHeight) container.minHeight = style.minHeight;
        if (style.background) container.fills = [themedPaint(style.background, variables)];
        if (style.border || style.outline) {
          container.strokes = [themedPaint((_e2 = style.border) != null ? _e2 : style.outline, variables)];
          container.strokeWeight = style.border ? (_f2 = style.borderWidth) != null ? _f2 : 1 : (_g = style.outlineWidth) != null ? _g : 3;
          container.strokeAlign = style.border ? "INSIDE" : "OUTSIDE";
          if (style.border && style.outline) focusRings.push({ container, style });
        }
        if (style.opacity) container.opacity = style.opacity;
        const layout = layoutWidths(part, recipe.styles, width);
        const { inner } = layout;
        const typography = {
          color: style.color,
          size: style.size,
          fontFamily: style.fontFamily,
          weight: style.weight,
          leading: style.leading,
          tracking: style.tracking,
          textAlign: (_h = part.nativeLayout.textAlign) != null ? _h : inherited.textAlign
        };
        layout.children.forEach((child, index) => render(child, container, layout.widths[index], typography));
        let content = part.text;
        if (part.tag === "input") content = part.attributes.type === "checkbox" ? recipe.indeterminate ? "\u2212" : part.attributes.checked ? "\u2713" : " " : part.attributes.value || part.attributes.placeholder;
        if (content) {
          const size = (_i = style.size) != null ? _i : recipe.config.foundations.fontSize;
          const font = { family: (_j = style.fontFamily) != null ? _j : recipe.config.foundations.fontFamily, style: style.weight === 700 ? "Bold" : "Regular" };
          const measure = part.nativeLayout.maxTextCh;
          const labelWidth = measure ? readingWidth(measure, font, size, layout.textWidth) : layout.textWidth;
          const label2 = text(container, content, size, labelWidth, themedPaint(style.color, variables), `${(_k = part.attributes["data-preview-role"]) != null ? _k : part.id} / Text`);
          label2.fontName = font;
          if (style.leading !== void 0) label2.lineHeight = { unit: "PERCENT", value: style.leading * 100 };
          if (style.tracking !== void 0) label2.letterSpacing = { unit: "PERCENT", value: style.tracking * 100 };
          if (measure && labelWidth < layout.textWidth) label2.layoutAlign = "INHERIT";
          if (horizontal) label2.layoutGrow = 1;
          if (part.tag === "a") label2.textDecoration = "UNDERLINE";
          label2.textAlignHorizontal = (_l = typography.textAlign) != null ? _l : "LEFT";
        }
        if (part.tag === "img" && part.attributes["data-studio-asset"]) {
          const svg2 = decodeURIComponent(part.attributes.src.split(",").slice(1).join(","));
          const graphic = figma.createNodeFromSvg(svg2);
          container.appendChild(graphic);
          graphic.name = `Asset / ${part.attributes["data-studio-asset"]}`;
          graphic.setPluginData("asset-graphic", part.attributes["data-studio-asset"]);
          const graphicWidth = part.attributes["data-asset-kind"] === "icon" ? Math.min(24, inner) : inner;
          graphic.rescale(graphicWidth / graphic.width);
          if (part.attributes["data-asset-kind"] === "image") graphic.layoutAlign = "STRETCH";
          container.setPluginData("studio-asset", part.attributes["data-studio-asset"]);
        }
        if (style.height !== void 0) {
          container.primaryAxisSizingMode = "FIXED";
          container.resize(width, style.height);
        }
      };
      const component = getComponent(options.kind);
      const label = component ? component.title(recipe.config, options.assetKey) : roleLabel(role);
      root = frame(page, `${label} / ${theme} / ${(_b = options.kind) != null ? _b : recipe.family}`, "VERTICAL", MOBILE_WIDTH, 24);
      applyMode(root, binding);
      root.setPluginData("component-recipe", JSON.stringify({ version: 1, projectVersion: PROJECT_VERSION, family: recipe.family, kind: options.kind, assetKey: options.assetKey, configuration: recipe.config, roleId: role.id, roleToken: role.token, displayName: roleLabel(role), theme }));
      storeSource(root, "component-css", recipe.websiteCSS);
      storeSource(root, "component-html", recipe.html);
      root.setPluginData("component-selected-css", recipe.learningCSS);
      root.setPluginData("component-tailwind", recipe.tailwindCSS);
      let selected;
      const focusRings = [];
      const readingWidth = createTextMetrics();
      render(recipe.tree, root, MOBILE_WIDTH, { color: recipe.styles.card.color });
      const cssBlock = frame(root, `CSS / ${role.name}`, "VERTICAL", MOBILE_WIDTH, 12);
      cssBlock.paddingTop = cssBlock.paddingBottom = cssBlock.paddingLeft = cssBlock.paddingRight = 16;
      cssBlock.fills = [paint("#F8FAFC")];
      cssBlock.cornerRadius = 12;
      text(cssBlock, `Active: ${roleLabel(role)}`, 18, 358, paint(ACTIVE_COLOR), "Active role");
      text(cssBlock, `${theme} \xB7 ${recipe.property}`, 12, 358, paint("#475467"), "CSS context");
      text(cssBlock, recipe.learningCSS, 12, 358, paint("#182230"), "CSS block");
      text(cssBlock, "Tailwind v4 \xB7 Optional build example", 16, 358, paint("#475467"), "Tailwind heading");
      text(cssBlock, recipe.tailwindCSS, 12, 358, paint("#182230"), "Tailwind block");
      for (const { container, style } of focusRings) {
        const ring = figma.createFrame();
        container.appendChild(ring);
        ring.layoutPositioning = "ABSOLUTE";
        ring.name = "Focus ring / Button";
        ring.fills = [];
        ring.strokes = [themedPaint(style.outline, variables)];
        ring.strokeWeight = (_c = style.outlineWidth) != null ? _c : 3;
        ring.strokeAlign = "CENTER";
        const offset = Math.min(((_d = style.outlineOffset) != null ? _d : 0) + ring.strokeWeight / 2, (MOBILE_WIDTH - container.width) / 2);
        ring.resize(container.width + offset * 2, container.height + offset * 2);
        ring.x = ring.y = -offset;
        ring.cornerRadius = ((_e = container.cornerRadius) != null ? _e : 0) + offset;
        ring.locked = true;
      }
      const active = figma.createFrame();
      selected.appendChild(active);
      active.layoutPositioning = "ABSOLUTE";
      active.name = `Active / ${role.name}`;
      active.fills = [];
      active.strokes = [paint(ACTIVE_COLOR)];
      active.strokeWeight = 2;
      active.strokeAlign = "INSIDE";
      active.dashPattern = [1, 3];
      active.cornerRadius = ((_f = selected.cornerRadius) != null ? _f : 0) + 7;
      const inset = Math.min(4, Math.max(0, selected.width / 8));
      active.resize(selected.width - inset * 2, Math.max(1, selected.height - inset * 2));
      active.x = active.y = inset;
      active.locked = true;
      const existing = page.children.filter((node6) => node6.id !== root.id);
      root.x = existing.length ? Math.max(...existing.map((node6) => node6.x + node6.width)) + 80 : center.x - root.width / 2;
      root.y = center.y;
      page.selection = [root];
      figma.viewport.scrollAndZoomIntoView([root]);
      return root;
    } catch (error) {
      root == null ? void 0 : root.remove();
      throw error;
    }
  }

  // js/ramp-preview.js
  var escape2 = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  function brandRampSnippet(brand, configuration, fontCSS = "") {
    const config = normalizeConfig(configuration), f = config.foundations, scale = f.fontSize / 14;
    const foundations = `:root {
  --space-unit: 4px;
${brand.ramp.map((token) => `  ${websitePrimitiveName(token)}: ${token.hex};`).join("\n")}
}`;
    const css = `${foundations}
* { box-sizing: border-box; }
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
${brand.ramp.map((token) => `.shade-${token.step} { --shade: var(${websitePrimitiveName(token)}); }`).join("\n")}
@media (width >= 40rem) {
  body { padding: calc(var(--space-unit) * 6); }
}
${typographyCSS(config)}
.brand-ramp-preview h2 { font-size:${20 * scale * (f.typeRatio / 1.2) ** 2}px; }
.ramp-step span { font-family:var(--font-body); font-size:${10 * scale}px; line-height:var(--body-leading); }
.ramp-overview small { font-size:${9 * scale}px; }`;
    const tailwindCSS = `@import "tailwindcss";

${foundations}

@theme inline {
  --spacing: var(--space-unit);
${brand.ramp.map((token) => `  --color-${websitePrimitiveName(token).slice(2)}: var(${websitePrimitiveName(token)});`).join("\n")}
}

/* Example: <div class="bg-${websitePrimitiveName(brand.ramp[5]).slice(2)} p-4 sm:p-6">Brand colour</div> */`;
    const html = `<section class="brand-ramp-preview"><h2>${escape2(brand.name)}</h2><p>${escape2(brand.hex)} \xB7 Original at 500. Scroll the details to explore every shade.</p>
<div class="ramp-overview" aria-label="All eleven shades">${brand.ramp.map((token) => `<div><span class="shade-${token.step}"></span><small>${token.step}</small></div>`).join("")}</div>
<div class="ramp-details"><div class="ramp-steps">${brand.ramp.map((token) => `<div class="ramp-step"><div class="ramp-swatch shade-${token.step}"></div><strong>${token.step === 500 ? "500 \xB7 Original" : token.step}</strong><span>${token.hex}</span><span>RGB ${token.rgb.r}, ${token.rgb.g}, ${token.rgb.b}</span><span>${token.oklchString}</span><span>${escape2(token.token)}</span></div>`).join("")}</div></div></section>`;
    const document2 = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape2(brand.name)}</title><style>${fontCSS}
${css}</style></head><body>${html}</body></html>`;
    return { css, html, document: document2, tailwindCSS };
  }

  // js/figma/brand-board.js
  var NO_VARIABLES = /* @__PURE__ */ new Map();
  var LABEL = paint("#182230");
  var DETAIL = paint("#475467");
  function overview(parent2, title, colors, variables) {
    if (!colors.length) return;
    const section = frame(parent2, title, "VERTICAL", CONTENT, 32);
    text(section, title, 22);
    for (let offset = 0; offset < colors.length; offset++) {
      const row = frame(section, `${title} / ${offset + 1}`, "VERTICAL", CONTENT, 16);
      for (const color of colors.slice(offset, offset + 1)) {
        const card = frame(row, color.name, "VERTICAL", CARD_WIDTH, 12);
        swatch(card, color.hex, CARD_WIDTH, 112, variables.get(color.token));
        text(card, color.name, 18, CARD_WIDTH, LABEL, "Color name");
        text(card, color.hex, 14, CARD_WIDTH, DETAIL, "HEX value");
        text(card, color.token, 13, CARD_WIDTH, DETAIL, "Token name");
      }
    }
    return section;
  }
  function renderRamp(parent2, brand, variables) {
    const family = frame(parent2, `${brand.name} / Ramp`, "VERTICAL", CONTENT, 12);
    text(family, `${brand.name} \xB7 ${brand.hex}`, 18);
    const width = CONTENT / brand.ramp.length;
    const strip = frame(family, "Shades 50\u2013950", "HORIZONTAL", CONTENT, 0);
    strip.cornerRadius = 8;
    strip.clipsContent = true;
    strip.strokes = [paint("#D0D5DD")];
    strip.strokeWeight = 1;
    strip.strokeAlign = "INSIDE";
    const details = frame(family, "Shade details", "VERTICAL", CONTENT, 16);
    for (const { step, hex, rgb, oklch, token } of brand.ramp) {
      const tile = swatch(strip, hex, width, 84, variables.get(token), false);
      tile.name = `Shade ${step}`;
      const column = frame(details, token, "VERTICAL", CONTENT, 4);
      const labelWidth = CONTENT - 12;
      column.paddingLeft = column.paddingRight = 6;
      const labels = [
        [step === 500 ? "500 \xB7 Brand" : String(step), 14, LABEL, "Shade step"],
        [hex, 12, LABEL, "HEX value"],
        [`RGB ${rgb.r}, ${rgb.g}, ${rgb.b}`, 10, DETAIL, "RGB value"],
        [`OKLCH
${(oklch.L * 100).toFixed(1)}% ${oklch.C.toFixed(3)} ${oklch.H.toFixed(1)}\xB0`, 10, DETAIL, "OKLCH value"],
        [token, 10, DETAIL, "Token name"]
      ];
      for (const [value, size, fill, name] of labels) {
        text(column, value, size, labelWidth, fill, name).textAlignHorizontal = "CENTER";
      }
    }
  }
  async function insertBrandRamp(brand, binding, configuration) {
    var _a;
    const page = figma.currentPage;
    await page.loadAsync();
    const center = figma.viewport.center;
    let board;
    try {
      board = frame(page, `${brand.name} / Colour ramp`, "VERTICAL", WIDTH, 12);
      board.paddingTop = board.paddingBottom = board.paddingLeft = board.paddingRight = PADDING;
      board.fills = [paint("#FFFFFF")];
      applyMode(board, binding);
      renderRamp(board, brand, (_a = binding == null ? void 0 : binding.variables) != null ? _a : NO_VARIABLES);
      const snippet = brandRampSnippet(brand, configuration);
      board.setPluginData("color-ramp", JSON.stringify({ version: 1, brandKey: brand.key, hex: brand.hex }));
      board.setPluginData("component-css", snippet.css);
      board.setPluginData("component-html", snippet.html);
      board.setPluginData("component-tailwind", snippet.tailwindCSS);
      const existing = page.children.filter((node6) => node6.id !== board.id);
      board.x = existing.length ? existing.reduce((right, node6) => Math.max(right, node6.x + node6.width), -Infinity) + 80 : center.x - WIDTH / 2;
      board.y = center.y;
      page.selection = [board];
      figma.viewport.scrollAndZoomIntoView([board]);
      return board;
    } catch (error) {
      board == null ? void 0 : board.remove();
      throw error;
    }
  }
  function populateBrandBoard(board, page, palette, binding, center) {
    var _a;
    const variables = (_a = binding == null ? void 0 : binding.variables) != null ? _a : NO_VARIABLES;
    board.paddingTop = board.paddingBottom = board.paddingLeft = board.paddingRight = PADDING;
    board.fills = [paint("#FFFFFF")];
    applyMode(board, binding);
    const existing = page.children.filter((node6) => node6.id !== board.id);
    board.x = existing.length ? existing.reduce((right, node6) => Math.max(right, node6.x + node6.width), -Infinity) + 80 : center.x - WIDTH / 2;
    board.y = center.y;
    text(board, palette.name, 32, CONTENT, LABEL, "Palette title");
    text(board, "Brand colors, UI anchors, and 50\u2013950 color ramps. The supplied brand color is shade 500.", 14, CONTENT, DETAIL, "Palette description");
    const brandSection = overview(board, "Brand palette", palette.brands.map((brand) => __spreadProps(__spreadValues({}, brand), { token: `color.${brand.key}.500` })), variables);
    const ramps = frame(brandSection, "Color ramps", "VERTICAL", CONTENT, 40);
    text(ramps, "Color ramps", 22);
    for (const brand of palette.brands) renderRamp(ramps, brand, variables);
    overview(board, "UI anchors", palette.anchors, variables);
    board.setPluginData("color-token-board", "1");
  }

  // js/figma/sample-components.js
  var SAMPLE_WIDTH = CARD_WIDTH - 48;
  var SAMPLE_CONTENT = SAMPLE_WIDTH - 32;
  function sampleComponent(parent2, role, colors, theme, variables, expanded) {
    const spec = expanded ? interactionSpec(role, colors, theme, "hover") : sampleSpec(role, colors, theme);
    const node6 = figma.createComponent();
    parent2.appendChild(node6);
    node6.name = `State=${expanded ? "Expanded" : "Default"}`;
    stack(node6, "VERTICAL", SAMPLE_WIDTH, 12);
    node6.paddingTop = node6.paddingBottom = node6.paddingLeft = node6.paddingRight = 16;
    node6.cornerRadius = 12;
    node6.fills = [themedPaint(spec.background, variables)];
    node6.strokes = [themedPaint(spec.border, variables)];
    node6.strokeWeight = 2;
    node6.opacity = spec.disabled ? 0.55 : 1;
    const foreground = themedPaint(spec.foreground, variables);
    const title = text(node6, spec.label, 18, SAMPLE_CONTENT, foreground, "Title");
    if (spec.kind === "checkbox") {
      title.characters = `${spec.indeterminate ? "\u229F" : spec.checked ? "\u2611" : "\u2610"} ${spec.label}`;
    }
    const body3 = spec.body;
    text(node6, body3, 14, SAMPLE_CONTENT, foreground, "Body");
    if (spec.kind === "link") title.textDecoration = "UNDERLINE";
    if (spec.kind === "alert") {
      const marker = swatch(node6, spec.accent.hex, 24, 24, variables.get(spec.accent.token));
      marker.name = "Status indicator";
    }
    if (expanded) {
      const detail = `${role.name}
This sample uses the assigned ${theme.toLowerCase()} color. Click to collapse.`;
      text(node6, detail, 13, SAMPLE_CONTENT, foreground, "Details");
    }
    const hint = spec.disabled ? "Disabled sample" : "Click or hover to explore";
    text(node6, hint, 11, SAMPLE_CONTENT, foreground, "Interaction hint");
    return node6;
  }
  async function interactiveSample(parent2, page, role, colors, theme, variables, binding, index) {
    const normal = sampleComponent(page, role, colors, theme, variables, false);
    const expanded = sampleComponent(page, role, colors, theme, variables, true);
    const set = figma.combineAsVariants([normal, expanded], page);
    normal.layoutAlign = expanded.layoutAlign = "STRETCH";
    set.name = `Samples / ${role.group} / ${role.name} / ${theme}`;
    set.layoutMode = "VERTICAL";
    set.resize(SAMPLE_WIDTH + 32, 100);
    set.primaryAxisSizingMode = "AUTO";
    set.counterAxisSizingMode = "FIXED";
    set.itemSpacing = 24;
    set.paddingTop = set.paddingBottom = set.paddingLeft = set.paddingRight = 16;
    set.x = WIDTH * 2 + 240 + (theme === "Dark" ? 960 : 0);
    set.y = index * 560;
    applyMode(set, binding);
    if (!role.name.toLowerCase().includes("disabled")) {
      const change = (target) => ({ type: "NODE", destinationId: target.id, navigation: "CHANGE_TO", transition: null });
      await normal.setReactionsAsync([
        { trigger: { type: "ON_CLICK" }, actions: [change(expanded)] },
        { trigger: { type: "ON_HOVER" }, actions: [change(expanded)] }
      ]);
      await expanded.setReactionsAsync([
        { trigger: { type: "ON_CLICK" }, actions: [change(normal)] }
      ]);
    }
    const instance = normal.createInstance();
    parent2.appendChild(instance);
    instance.layoutAlign = "STRETCH";
    instance.name = `Sample / ${role.name}`;
    return instance;
  }

  // js/figma/category-sheet.js
  var NO_VARIABLES2 = /* @__PURE__ */ new Map();
  async function populateCategory(page, group2, roles2, colors, bindings) {
    var _a, _b;
    const rolePositions = new Map(roles2.map((role, index) => [role, index]));
    const boards = [];
    const toggles = [];
    for (const theme of THEMES) {
      const binding = bindings == null ? void 0 : bindings[theme];
      const themeVariables = (_a = binding == null ? void 0 : binding.variables) != null ? _a : NO_VARIABLES2;
      const background = colors.color("Background", theme);
      const foreground = themedPaint(colors.color("Text", theme), themeVariables);
      const surface = themedPaint(colors.color("Surface", theme), themeVariables);
      const board = frame(page, `${group2} / ${theme}`, "VERTICAL", WIDTH, 48);
      boards.push(board);
      board.x = theme === "Light" ? 0 : WIDTH + 80;
      board.y = 0;
      board.paddingTop = board.paddingBottom = board.paddingLeft = board.paddingRight = PADDING;
      board.fills = [themedPaint(background, themeVariables)];
      applyMode(board, binding);
      const header = frame(board, "Section header", "VERTICAL", CONTENT, 16);
      text(header, `${group2} \xB7 ${theme}`, 32, CONTENT, foreground, "Category heading");
      text(header, sampleContext(group2), 16, CONTENT, foreground, "Example context");
      const toggle = frame(header, "Navigation / Theme switch", "VERTICAL", CONTENT, 8);
      text(toggle, `Switch to ${theme === "Light" ? "Dark" : "Light"} \u2192`, 16, CONTENT, foreground, "Theme switch label");
      toggles.push(toggle);
      for (const advanced of [false, true]) {
        const entries = roles2.filter((role) => role.advanced === advanced);
        if (!entries.length) continue;
        const section = frame(board, `Roles / ${advanced ? "Advanced" : "Typical"}`, "VERTICAL", CONTENT, 32);
        text(section, `${advanced ? "Advanced" : "Typical"} roles (${entries.length})`, 24, CONTENT, foreground, "Section heading");
        let row;
        for (let index = 0; index < entries.length; index++) {
          row = frame(section, `Layout / Role row ${String(index + 1).padStart(2, "0")}`, "VERTICAL", CONTENT, 16);
          const role = entries[index];
          const card = frame(row, `Role / ${role.name}`, "VERTICAL", CARD_WIDTH, 16);
          card.paddingTop = card.paddingBottom = card.paddingLeft = card.paddingRight = 24;
          card.cornerRadius = 12;
          card.fills = [surface];
          const width = CARD_WIDTH - 48;
          text(card, (_b = role.displayName) != null ? _b : role.name, 18, width, foreground, "Role name");
          const metadata = frame(card, "Token details", "VERTICAL", width, 8);
          text(metadata, theme === "Dark" ? role.hexDark : role.hex, 12, width, foreground, "HEX value");
          text(metadata, role.token, 12, width, foreground, "Token name");
          text(metadata, `Source: ${role[`source${theme}`]}`, 11, width, foreground, "Source reference");
          text(metadata, `CSS \xB7 ${sampleProperty(sampleSpec(role, colors, theme))}`, 11, width, foreground, "CSS property");
          await interactiveSample(card, page, role, colors, theme, themeVariables, binding, rolePositions.get(role));
        }
      }
    }
    for (let index = 0; index < toggles.length; index++) await toggles[index].setReactionsAsync([
      { trigger: { type: "ON_CLICK" }, actions: [{ type: "NODE", navigation: "NAVIGATE", destinationId: boards[1 - index].id, transition: null }] }
    ]);
  }

  // js/figma/canvas-engine.js
  async function loadCanvasFont(settings) {
    configureTypography(settings);
    const required = [__spreadValues({}, FONT)];
    if (settings) required.push({ family: settings.headingFamily === "inherit" ? settings.fontFamily : settings.headingFamily, style: settings.headingWeight === 700 ? "Bold" : "Regular" });
    if (settings) required.push({ family: settings.fontFamily, style: assetButtonWeight(settings) === 700 ? "Bold" : "Regular" });
    const unique = [...new Map(required.map((font) => [font.family + "/" + font.style, font])).values()];
    const available = await figma.listAvailableFontsAsync();
    for (const font of unique) if (!available.some((item) => item.fontName.family === font.family && item.fontName.style === font.style)) {
      throw new Error(`${font.family} ${font.style} is not available in this Figma file. Enable or install this family in Figma, or choose another font.`);
    }
    await Promise.all(unique.map((font) => figma.loadFontAsync(font)));
  }
  async function createSheets(palette, bindings, progress) {
    const originalPage = figma.currentPage;
    const viewportCenter = figma.viewport.center;
    const pages = [];
    const colors = new SampleColors(palette.semantics);
    const groups = /* @__PURE__ */ new Map();
    for (const role of palette.semantics) {
      if (!groups.has(role.group)) groups.set(role.group, []);
      groups.get(role.group).push(role);
    }
    let board;
    try {
      for (const [group2, roles2] of groups) {
        progress(`Creating ${group2} samples (${pages.length + 1}/${groups.size})\u2026`);
        const page = figma.createPage();
        pages.push(page);
        page.name = `${palette.name} / ${group2}`;
        page.setPluginData("semantic-category", group2);
        await page.loadAsync();
        await populateCategory(page, group2, roles2, colors, bindings);
      }
      await originalPage.loadAsync();
      board = frame(originalPage, `${palette.name} / Color tokens`, "VERTICAL", WIDTH, 64);
      populateBrandBoard(board, originalPage, palette, bindings == null ? void 0 : bindings.Light, viewportCenter);
      text(board, `${pages.length} semantic category pages created. Each has Light/Dark UI samples. Open a category page and Present its Light frame to try the interactions.`, 16, CONTENT);
      if (figma.currentPage.id === originalPage.id) {
        originalPage.selection = [board];
        figma.viewport.scrollAndZoomIntoView([board]);
      }
      return { board, pages };
    } catch (error) {
      for (const page of pages) page.remove();
      if (board) board.remove();
      throw error;
    }
  }

  // js/figma/code.js
  figma.showUI(__html__, { width: 1160, height: 820, themeColors: true });
  function post(type, message, data) {
    figma.ui.postMessage(__spreadValues({ type, message }, data));
  }
  var busy = false;
  figma.ui.onmessage = async (message) => {
    var _a, _b;
    if (!["create-palette", "insert-component", "insert-ramp"].includes(message == null ? void 0 : message.type) || busy) return;
    busy = true;
    try {
      const inserting = message.type === "insert-component";
      const insertingRamp = message.type === "insert-ramp";
      const palette = insertingRamp ? buildPalette(__spreadProps(__spreadValues({}, message.palette), { semantics: [], anchors: [] })) : inserting ? buildPalette(message.palette) : buildGenerationPalette(message.palette);
      const role = inserting ? palette.semantics.find((role2) => role2.token === message.roleToken) : null;
      if (inserting && (!role || !["Light", "Dark"].includes(message.theme))) throw new Error("Select a valid role and theme before inserting an example.");
      const configuration = normalizeConfig(message.configuration);
      const component = getComponent(message.exampleKind);
      const kind = (_a = component == null ? void 0 : component.id) != null ? _a : null;
      component == null ? void 0 : component.validate({ role, config: configuration, assetKey: message.assetKey });
      const brand = insertingRamp ? palette.brands.find((brand2) => brand2.key === message.brandKey) : null;
      if (insertingRamp && (!brand || palette.brands.length !== 1 || !["Light", "Dark"].includes(message.theme))) throw new Error("Select a valid colour and theme before inserting a ramp.");
      await loadCanvasFont(inserting || insertingRamp ? configuration.foundations : void 0);
      const bindings = message.createVariables === true ? (await PaletteVariables.load(figma.variables)).writePalette(palette) : null;
      if (insertingRamp) {
        const node6 = await insertBrandRamp(brand, bindings == null ? void 0 : bindings[message.theme], configuration);
        post("success", `Inserted ${brand.name} ramp (11 shades) on the current page.`, { payload: { nodeId: node6.id } });
        figma.notify(`Inserted ${brand.name} ramp`);
        return;
      }
      if (inserting) {
        const node6 = await insertComponent(palette, role, message.theme, bindings == null ? void 0 : bindings[message.theme], { site: message.exampleKind === "site", kind, assetKey: message.assetKey, configuration });
        post("success", `Inserted ${roleLabel(role)} example (${message.theme}) on the current page.`, { payload: { nodeId: node6.id } });
        figma.notify(`Inserted ${roleLabel(role)} example`);
        return;
      }
      const { board, pages } = await createSheets(
        palette,
        bindings,
        (message2) => post("progress", message2)
      );
      const description = `Created ${palette.brands.length} brand ramp${palette.brands.length === 1 ? "" : "s"} and ${palette.semantics.length} semantic colors`;
      const modeNote = (bindings == null ? void 0 : bindings.split) ? " Themes use separate variable collections for this file\u2019s mode limit." : "";
      post("success", `${description}; ${pages.length} category pages with Light/Dark samples.${modeNote}`, {
        payload: { nodeId: board.id, pages: pages.length, tokens: palette.tokens.length + palette.semantics.length }
      });
      figma.notify(description);
    } catch (error) {
      post("error", message.type === "insert-ramp" ? "Could not insert ramp" : message.type === "insert-component" ? "Could not insert example" : "Could not create palette", { details: (_b = error == null ? void 0 : error.message) != null ? _b : String(error) });
    } finally {
      busy = false;
    }
  };
})();
