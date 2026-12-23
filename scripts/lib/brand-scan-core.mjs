/**
 * brand:scan core: turns the HTML and CSS of a public page into a brand summary (colours, fonts, logo,
 * icons, links, headlines). Pure functions: no network, no files, so tests drive them with small fixtures.
 * scripts/brand-scan.mjs does the fetching and printing.
 *
 * It measures what a page ships; it is not a browser. Regex-based on purpose (no dependencies): colours and
 * fonts are counted from the real CSS, so a page that builds its CSS in the browser gives a thin result and
 * the report says so.
 *
 * Plain Node (>= 22), ESM. Tooling only: never import this from app/, cms/ or lib/.
 */

// ── Colours ──────────────────────────────────────────────────────────────────────────────────────────────

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const hex2 = (n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');

export const toHex = ({ r, g, b }) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;

/** { h: 0-360, s: 0-1, l: 0-1 } of an { r, g, b } colour (0-255). */
export function toHsl({ r, g, b }) {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === R) h = ((G - B) / d) % 6;
  else if (max === G) h = (B - R) / d + 2;
  else h = (R - G) / d + 4;
  h = (h * 60 + 360) % 360;
  return { h, s, l };
}

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rgb;
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return rgb.map((v) => Math.round((v + m) * 255));
}

function oklchToRgb(L, C, hDeg) {
  const a = C * Math.cos((hDeg * Math.PI) / 180);
  const b = C * Math.sin((hDeg * Math.PI) / 180);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return lin.map((x) => {
    const v = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.abs(x) ** (1 / 2.4) - 0.055;
    return Math.round(clamp(v, 0, 1) * 255);
  });
}

/** Splits the inside of rgb()/hsl()/oklch() into its parts: commas, spaces and the slash all separate. */
const channels = (inner) => inner.split(/[\s,/]+/).filter(Boolean);
const num = (p) => (p === undefined ? NaN : p.endsWith('%') ? parseFloat(p) : parseFloat(p));
const alphaOf = (p) => (p === undefined ? 1 : p.endsWith('%') ? parseFloat(p) / 100 : parseFloat(p));

/**
 * A CSS colour as { r, g, b, a } (0-255, alpha 0-1), or null when it is not a plain colour. Handles
 * #rgb, #rgba, #rrggbb, #rrggbbaa, rgb()/rgba() (comma or space syntax), hsl()/hsla() and oklch().
 */
export function parseColor(input) {
  const s = String(input ?? '').trim().toLowerCase();
  let m = /^#([0-9a-f]{3,8})$/.exec(s);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((x) => x + x).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    };
  }
  m = /^rgba?\(\s*([^)]+)\)$/.exec(s);
  if (m) {
    const p = channels(m[1]);
    if (p.length < 3) return null;
    const ch = (x) => (x.endsWith('%') ? (parseFloat(x) / 100) * 255 : parseFloat(x));
    const [r, g, b] = p.slice(0, 3).map(ch);
    const a = alphaOf(p[3]);
    if ([r, g, b, a].some(Number.isNaN)) return null;
    return { r: clamp(Math.round(r), 0, 255), g: clamp(Math.round(g), 0, 255), b: clamp(Math.round(b), 0, 255), a: clamp(a, 0, 1) };
  }
  m = /^hsla?\(\s*([^)]+)\)$/.exec(s);
  if (m) {
    const p = channels(m[1]);
    if (p.length < 3) return null;
    const h = ((parseFloat(p[0]) % 360) + 360) % 360;
    const sat = num(p[1]) / 100;
    const lig = num(p[2]) / 100;
    const a = alphaOf(p[3]);
    if ([h, sat, lig, a].some(Number.isNaN)) return null;
    const [r, g, b] = hslToRgb(h, clamp(sat, 0, 1), clamp(lig, 0, 1));
    return { r, g, b, a: clamp(a, 0, 1) };
  }
  m = /^oklch\(\s*([^)]+)\)$/.exec(s);
  if (m) {
    const p = channels(m[1]);
    if (p.length < 3) return null;
    const L = p[0].endsWith('%') ? parseFloat(p[0]) / 100 : parseFloat(p[0]);
    const C = parseFloat(p[1]);
    const h = parseFloat(p[2]);
    const a = alphaOf(p[3]);
    if ([L, C, h, a].some(Number.isNaN)) return null;
    const [r, g, b] = oklchToRgb(L, C, h);
    return { r, g, b, a: clamp(a, 0, 1) };
  }
  return null;
}

/** Every colour written in a CSS value, as the raw text ("#fff", "rgb(0 0 0 / .5)", ...). */
export function colorTokens(value) {
  return String(value ?? '').match(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch)\([^)]*\)/g) ?? [];
}

// ── CSS parsing ──────────────────────────────────────────────────────────────────────────────────────────

export const stripComments = (css) => String(css ?? '').replace(/\/\*[\s\S]*?\*\//g, '');

/**
 * The leaf rules of a stylesheet as { selector, body }. Rules inside @media, @supports and @layer are
 * flattened (the condition is ignored), @font-face comes out with the selector "@font-face".
 */
export function parseRules(css) {
  const rules = [];
  const stack = [];
  let headerStart = 0;
  let inStr = null;
  let paren = 0;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (inStr) {
      if (ch === '\\') i++;
      else if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = ch;
      continue;
    }
    if (ch === '(') {
      paren++;
      continue;
    }
    if (ch === ')') {
      paren = Math.max(0, paren - 1);
      continue;
    }
    if (paren) continue;
    if (ch === '{') {
      if (stack.length) stack[stack.length - 1].hasChild = true;
      stack.push({ header: css.slice(headerStart, i).trim(), bodyStart: i + 1, hasChild: false });
      headerStart = i + 1;
    } else if (ch === '}') {
      const top = stack.pop();
      if (top && !top.hasChild) rules.push({ selector: top.header, body: css.slice(top.bodyStart, i) });
      headerStart = i + 1;
    } else if (ch === ';' && stack.length === 0) {
      headerStart = i + 1;
    }
  }
  return rules;
}

/** The declarations of a rule body as { prop, value } (prop lowercased, "!important" removed). */
export function parseDecls(body) {
  const out = [];
  let depth = 0;
  let inStr = null;
  let start = 0;
  const push = (end) => {
    const text = body.slice(start, end).trim();
    const colon = text.indexOf(':');
    if (colon > 0) {
      out.push({
        prop: text.slice(0, colon).trim().toLowerCase(),
        value: text.slice(colon + 1).replace(/!\s*important\s*$/i, '').trim(),
      });
    }
  };
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (inStr) {
      if (ch === '\\') i++;
      else if (ch === inStr) inStr = null;
    } else if (ch === '"' || ch === "'") inStr = ch;
    else if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ';' && depth === 0) {
      push(i);
      start = i + 1;
    }
  }
  push(body.length);
  return out;
}

/** `@import url(x)` / `@import "x"` targets of a stylesheet, as written. */
export function cssImports(css) {
  return [...stripComments(css).matchAll(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?[^;]*;/gi)].map((m) => m[1]);
}

// ── Fonts ────────────────────────────────────────────────────────────────────────────────────────────────

const GENERIC_FONTS = new Set([
  'inherit', 'initial', 'unset', 'revert', 'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif',
  'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong', '-apple-system', 'blinkmacsystemfont', 'segoe ui',
  'helvetica neue', 'helvetica', 'arial', 'sf mono', 'sfmono-regular', 'menlo', 'monaco', 'consolas', 'courier new', 'courier',
  'liberation mono', 'lucida console', 'apple color emoji', 'segoe ui emoji', 'segoe ui symbol', 'noto color emoji', 'times new roman',
  'georgia', 'tahoma', 'verdana', 'times', 'geneva', 'oxygen', 'ubuntu', 'cantarell', 'fira sans', 'droid sans', 'open sans',
]);

/** "__Inter_5d3b04" and "Inter Fallback" are how a build tool names a loaded font: back to "Inter". */
export function cleanFamily(raw) {
  let f = String(raw ?? '').trim().replace(/^["']|["']$/g, '').trim();
  const next = /^__(.+?)_(?:Fallback_)?[0-9a-f]{6,}$/i.exec(f);
  if (next) f = next[1].replace(/_/g, ' ');
  f = f.replace(/\s+fallback$/i, '').replace(/\s+(?:override|adjusted)$/i, '');
  return f;
}

/** Splits a font-family list on top-level commas. */
function splitList(value) {
  const parts = [];
  let depth = 0;
  let inStr = null;
  let cur = '';
  for (const ch of value) {
    if (inStr) {
      cur += ch;
      if (ch === inStr) inStr = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = ch;
      cur += ch;
    } else if (ch === '(') {
      depth++;
      cur += ch;
    } else if (ch === ')') {
      depth--;
      cur += ch;
    } else if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** The first family of a font-family value that is a real typeface (not a generic or system font), or null. */
export function firstTypeface(value) {
  for (const part of splitList(value)) {
    const name = cleanFamily(part);
    if (!name || name.startsWith('var(') || name.startsWith('--')) continue;
    if (!GENERIC_FONTS.has(name.toLowerCase())) return name;
  }
  return null;
}

const fontSource = (url) => {
  if (/fonts\.gstatic\.com|fonts\.googleapis\.com/i.test(url)) return 'google';
  if (/typekit\.net|adobe\.com\/fonts/i.test(url)) return 'adobe';
  return 'self-hosted';
};

// ── CSS analysis ─────────────────────────────────────────────────────────────────────────────────────────

const ROOT_SELECTOR = /(^|,)\s*(:root|html|body|\*|:host)\s*(,|$)/;
const HEADING_SELECTOR = /(^|[\s,>+~])h[1-6]\b|heading|display|headline/i;
const MONO_SELECTOR = /(^|[\s,>+~])(code|pre|kbd|samp)\b|mono/i;

const roleOfProp = (prop) => {
  if (prop === 'background' || prop === 'background-color' || prop === 'background-image') return 'bg';
  if (prop === 'color' || prop === 'fill' || prop === 'stroke' || prop === 'text-decoration-color' || prop === 'caret-color') return 'text';
  if (prop.startsWith('border') || prop.startsWith('outline')) return 'border';
  return 'other';
};

const VAR_REF = /var\(\s*(--[\w-]+)\s*(?:,\s*((?:[^()]|\([^)]*\))*))?\)/g;

/**
 * Counts colours, resolves CSS variables and collects fonts over one or more stylesheets.
 * @param {string[]} sheets CSS texts
 */
export function analyzeCss(sheets) {
  /** @type {Map<string,{value:string, root:boolean}>} */
  const vars = new Map();
  const decls = [];
  const faces = [];

  for (const sheet of sheets) {
    for (const rule of parseRules(stripComments(sheet))) {
      const list = parseDecls(rule.body);
      if (rule.selector.toLowerCase() === '@font-face') {
        const get = (p) => list.find((d) => d.prop === p)?.value ?? '';
        const family = cleanFamily(get('font-family'));
        const urls = [...get('src').matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)].map((m) => m[1]);
        const formats = [...get('src').matchAll(/format\(\s*["']?([^"')]+)["']?\s*\)/gi)].map((m) => m[1].toLowerCase());
        if (family) faces.push({ family, weight: get('font-weight') || '400', style: get('font-style') || 'normal', urls, formats });
        continue;
      }
      if (rule.selector.startsWith('@')) continue;
      const root = ROOT_SELECTOR.test(rule.selector);
      for (const d of list) {
        if (d.prop.startsWith('--')) {
          const known = vars.get(d.prop);
          if (!known || (root && !known.root)) vars.set(d.prop, { value: d.value, root });
        } else decls.push({ ...d, selector: rule.selector });
      }
    }
  }

  const rawVar = (name, depth = 0) => {
    const v = vars.get(name)?.value;
    if (v === undefined || depth > 4) return null;
    const alias = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(v);
    if (alias) return rawVar(alias[1], depth + 1) ?? alias[2] ?? null;
    return v;
  };
  const varRefs = new Map();
  const expand = (value, count) => {
    let out = value;
    for (let pass = 0; pass < 3 && out.includes('var('); pass++) {
      out = out.replace(VAR_REF, (_m, name, fallback) => {
        if (count) varRefs.set(name, (varRefs.get(name) ?? 0) + 1);
        return rawVar(name) ?? fallback ?? '';
      });
    }
    return out;
  };

  const colors = new Map();
  const families = new Map();
  const note = (hex, role) => {
    const c = colors.get(hex) ?? { hex, total: 0, bg: 0, text: 0, border: 0, other: 0 };
    c.total++;
    c[role]++;
    colors.set(hex, c);
  };
  const noteFamily = (name, selector) => {
    const f = families.get(name) ?? { family: name, uses: 0, body: 0, heading: 0, mono: 0 };
    f.uses++;
    if (ROOT_SELECTOR.test(selector)) f.body++;
    if (HEADING_SELECTOR.test(selector)) f.heading++;
    if (MONO_SELECTOR.test(selector)) f.mono++;
    families.set(name, f);
  };

  for (const d of decls) {
    if (d.prop === 'font-family' || d.prop === 'font') {
      let value = expand(d.value, false);
      if (d.prop === 'font') {
        const m = /(?:^|\s)\d*\.?\d+(?:px|rem|em|%|pt)(?:\/\S+)?\s+(.+)$/.exec(value);
        if (!m) continue;
        value = m[1];
      }
      const name = firstTypeface(value);
      if (name) noteFamily(name, d.selector);
      continue;
    }
    if (!/(color|background|border|outline|fill|stroke|shadow)/.test(d.prop)) continue;
    const role = roleOfProp(d.prop);
    for (const token of colorTokens(expand(d.value, true))) {
      const c = parseColor(token);
      if (c && c.a >= 0.9) note(toHex(c), role);
    }
  }

  // Fonts named in custom properties (--font-heading: "Inter", sans-serif), whether or not a rule uses them.
  const fontVars = [];
  for (const [name, { value }] of vars) {
    if (!/(font|family|typeface)/i.test(name) || /(size|weight|style|line|height|spacing|variation|feature)/i.test(name)) continue;
    const family = firstTypeface(expand(value, false));
    if (family) fontVars.push({ name, family });
  }

  // Colour variables with a meaningful name, whether or not the CSS refers to them.
  const tokens = [];
  for (const [name, { value }] of vars) {
    if (name.startsWith('--tw-') || !/(brand|primary|accent|secondary|cta|highlight|theme)/i.test(name)) continue;
    const c = parseColor(colorTokens(expand(value, false))[0] ?? '');
    if (c && c.a >= 0.9) tokens.push({ name, hex: toHex(c), refs: varRefs.get(name) ?? 0 });
  }
  tokens.sort((a, b) => b.refs - a.refs || a.name.localeCompare(b.name));

  return { colors: [...colors.values()], tokens, families: [...families.values()], fontVars, faces, ruleCount: decls.length, varCount: vars.size };
}

/** @typedef {{ hex: string, total: number, bg: number, text: number, border: number, other: number, h: number, s: number, l: number, kind: 'brand' | 'neutral' }} RankedColor */

/**
 * A colour with its HSL attached, plus what kind of colour it is.
 * @returns {RankedColor}
 */
function describeColor(c) {
  const rgb = parseColor(c.hex);
  const hsl = toHsl(rgb);
  const kind = hsl.s < 0.18 || hsl.l > 0.97 || hsl.l < 0.02 ? 'neutral' : 'brand';
  return { ...c, h: Math.round(hsl.h), s: +hsl.s.toFixed(2), l: +hsl.l.toFixed(2), kind };
}

/**
 * Colours split into brand colours and neutrals, most used first.
 * @param {{ colors: { hex: string, total: number, bg: number, text: number, border: number, other: number }[] }} analysis
 * @param {{ brand?: number, neutral?: number }} [limits]
 * @returns {{ brand: RankedColor[], neutrals: RankedColor[], distinct: number }}
 */
export function rankColors(analysis, { brand = 8, neutral = 6 } = {}) {
  const all = analysis.colors.map(describeColor).sort((a, b) => b.total - a.total || a.hex.localeCompare(b.hex));
  return {
    brand: all.filter((c) => c.kind === 'brand').slice(0, brand),
    neutrals: all.filter((c) => c.kind === 'neutral').slice(0, neutral),
    distinct: all.length,
  };
}

const hueDistance = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

/** WCAG contrast of a colour against white (1 to 21). Text colours on a white page need 4.5. */
export function contrastOnWhite({ r, g, b }) {
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return 1.05 / (lum + 0.05);
}

/**
 * A starting point for site/theme.css, never the final word: Mark checks it against the site.
 *  darkest = header and footer background (blue-950), primary = links and buttons on a white page (blue-800),
 *  accent = the bright highlight, surface = the pale section background.
 * Primary has to be readable as text on white (contrast 4.5), which is what separates it from a neon accent.
 */
export function suggestPalette(analysis, ranked = rankColors(analysis, { brand: 40, neutral: 40 })) {
  const pool = [...ranked.brand, ...ranked.neutrals];
  const MIN_USES = 5; // below this a colour is noise (a sale badge on a monochrome shop)
  const out = {};

  // Very dark first (a navy header), then merely dark (a forest-green one). Pure black is rarely the brand.
  const dark = (max) => pool.filter((c) => c.l <= max && c.hex !== '#000000').sort((a, b) => b.total - a.total);
  const darkest = dark(0.13)[0] ?? dark(0.25)[0];
  if (darkest) out.darkest = { hex: darkest.hex, why: `most used very dark colour (${darkest.total} uses, ${darkest.bg} as a background)` };

  const readable = ranked.brand
    .filter((c) => c.total >= MIN_USES && c.l >= 0.15 && c.s >= 0.3 && contrastOnWhite(parseColor(c.hex)) >= 4.5 && c.hex !== darkest?.hex)
    .sort((a, b) => b.text + b.bg - (a.text + a.bg) || b.total - a.total);
  // A variable named like a brand colour counts only when it is one: not white, grey or black.
  const isBrandHex = (hex) => {
    const rgb = parseColor(hex);
    const hsl = toHsl(rgb);
    return hsl.s >= 0.3 && hsl.l >= 0.15 && hsl.l <= 0.75 && contrastOnWhite(rgb) >= 4.5;
  };
  const namedPrimary = analysis.tokens.find((t) => /primary|brand/i.test(t.name) && isBrandHex(t.hex));
  const primaryHex = namedPrimary ? namedPrimary.hex : readable[0]?.hex;
  if (primaryHex) {
    out.primary = {
      hex: primaryHex,
      why: namedPrimary ? `CSS variable ${namedPrimary.name}` : 'most used saturated colour that is readable on white',
    };
  }

  const primary = primaryHex ? toHsl(parseColor(primaryHex)) : null;
  const bright = ranked.brand
    .filter((c) => c.total >= MIN_USES && c.hex !== primaryHex && c.hex !== darkest?.hex && c.s >= 0.55 && c.l >= 0.4 && c.l <= 0.8)
    .sort((a, b) => b.total - a.total);
  // Another hue, or a clearly lighter tone of the primary's own hue (a neon next to a forest green).
  const accent = bright.find((c) => !primary || hueDistance(c.h, primary.h) >= 25 || Math.abs(c.l - primary.l) >= 0.2) ?? bright[0];
  if (accent) out.accent = { hex: accent.hex, why: `most used bright colour (${accent.total} uses)` };

  const surfaces = pool.filter((c) => c.l >= 0.9 && c.l < 0.995 && c.bg > 0).sort((a, b) => b.bg - a.bg);
  if (surfaces[0]) out.surface = { hex: surfaces[0].hex, why: `most used pale background (${surfaces[0].bg} uses)` };
  return out;
}

/** Fonts for the report: the body, heading and mono families, every @font-face family and where it is loaded from. */
export function summarizeFonts(analysis) {
  const byFamily = new Map();
  for (const f of analysis.faces) {
    const entry = byFamily.get(f.family) ?? { family: f.family, weights: new Set(), formats: new Set(), source: 'self-hosted', example: null };
    entry.weights.add(f.weight);
    f.formats.forEach((x) => entry.formats.add(x));
    if (f.urls[0]) {
      entry.source = fontSource(f.urls[0]);
      entry.example ??= f.urls[0];
    }
    byFamily.set(f.family, entry);
  }
  const best = (key) => [...analysis.families].filter((f) => f[key] > 0).sort((a, b) => b[key] - a[key] || b.uses - a.uses)[0]?.family ?? null;
  const varFor = (re) => analysis.fontVars.find((v) => re.test(v.name))?.family ?? null;
  const overall = [...analysis.families].sort((a, b) => b.uses - a.uses);
  return {
    body: best('body') ?? varFor(/body|text|base|sans|primary/i) ?? overall[0]?.family ?? null,
    heading: best('heading') ?? varFor(/head|display|title/i),
    mono: best('mono') ?? varFor(/mono|code/i),
    families: overall.slice(0, 8).map((f) => ({ family: f.family, uses: f.uses })),
    faces: [...byFamily.values()].map((f) => ({ ...f, weights: [...f.weights].sort(), formats: [...f.formats] })).slice(0, 12),
  };
}

// ── HTML ─────────────────────────────────────────────────────────────────────────────────────────────────

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '\u00a9', reg: '\u00ae', mdash: '\u2014', ndash: '\u2013', rsquo: '\u2019', lsquo: '\u2018' };

export const decodeEntities = (s) =>
  String(s ?? '')
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_m, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);

/** The value of an attribute in a start tag, or null. */
export function attr(tag, name) {
  const m = new RegExp(`[\\s"']${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return m ? decodeEntities(m[1] ?? m[2] ?? m[3]) : null;
}

export function absolute(href, base) {
  if (!href) return null;
  const h = String(href).trim();
  if (/^(data:|javascript:|mailto:|tel:|#)/i.test(h)) return null;
  try {
    return new URL(h, base).href;
  } catch {
    return null;
  }
}

/** Visible text of an HTML fragment: tags removed, entities decoded, whitespace collapsed. */
export const textOf = (html) =>
  decodeEntities(String(html ?? '').replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();

const tagsOf = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map((m) => ({ tag: m[0], index: m.index }));

export function extractMeta(html, base) {
  const meta = {};
  for (const { tag } of tagsOf(html, 'meta')) {
    const key = (attr(tag, 'name') ?? attr(tag, 'property') ?? '').toLowerCase();
    const content = attr(tag, 'content');
    if (key && content !== null && !(key in meta)) meta[key] = content;
  }
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const icons = [];
  let manifest = null;
  let canonical = null;
  for (const { tag } of tagsOf(html, 'link')) {
    const rel = (attr(tag, 'rel') ?? '').toLowerCase();
    const href = absolute(attr(tag, 'href'), base);
    if (!href) continue;
    if (/\b(icon|apple-touch-icon|mask-icon)\b/.test(rel)) icons.push({ rel, href, sizes: attr(tag, 'sizes'), type: attr(tag, 'type') });
    else if (rel === 'manifest') manifest = href;
    else if (rel === 'canonical') canonical = href;
  }
  const org = jsonLdOrganization(html, base);
  return {
    title: title ? textOf(title[1]) : null,
    description: meta.description ?? meta['og:description'] ?? null,
    themeColor: meta['theme-color'] ?? null,
    siteName: meta['og:site_name'] ?? meta['application-name'] ?? org?.name ?? null,
    ogImage: absolute(meta['og:image'], base),
    twitterSite: meta['twitter:site'] ?? null,
    lang: (/<html[^>]*\slang\s*=\s*["']?([\w-]+)/i.exec(html) ?? [])[1] ?? null,
    canonical,
    manifest,
    icons,
    organization: org,
  };
}

function jsonLdOrganization(html, base) {
  for (const m of html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let data;
    try {
      data = JSON.parse(m[1]);
    } catch {
      continue;
    }
    const nodes = [data, ...(Array.isArray(data) ? data : []), ...(data?.['@graph'] ?? [])].filter(Boolean);
    for (const n of nodes) {
      const type = [n['@type']].flat().join(' ');
      if (!/Organization|Corporation|WebSite|LocalBusiness/i.test(type)) continue;
      const logo = typeof n.logo === 'string' ? n.logo : n.logo?.url ?? n.logo?.contentUrl ?? null;
      if (logo || n.name) return { name: n.name ?? null, logo: absolute(logo, base), sameAs: [n.sameAs ?? []].flat().slice(0, 6) };
    }
  }
  return null;
}

/** Stylesheet URLs a page loads (not print-only ones), in document order. */
export function findStylesheetLinks(html, base) {
  const out = [];
  for (const { tag } of tagsOf(html, 'link')) {
    const rel = (attr(tag, 'rel') ?? '').toLowerCase();
    const isSheet = /\bstylesheet\b/.test(rel) || (/\bpreload\b/.test(rel) && (attr(tag, 'as') ?? '').toLowerCase() === 'style');
    if (!isSheet || (attr(tag, 'media') ?? '').toLowerCase() === 'print') continue;
    const href = absolute(attr(tag, 'href'), base);
    if (href && !out.includes(href)) out.push(href);
  }
  return out;
}

export const inlineStyles = (html) => [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);

function regionOf(html, tag) {
  const open = new RegExp(`<${tag}\\b[^>]*>`, 'i').exec(html);
  if (!open) return null;
  const close = html.toLowerCase().indexOf(`</${tag}>`, open.index);
  return html.slice(open.index, close === -1 ? open.index + 20000 : close + tag.length + 3);
}

/**
 * The site header: the <header> element, else the element with role="banner", else the first <nav> (with a little
 * before it, where a logo often sits), else the start of the body. Not every site has a <header>.
 */
export function siteHeader(html) {
  const header = regionOf(html, 'header');
  if (header) return header;
  const role = /<(\w+)\b[^>]*role\s*=\s*["']banner["'][^>]*>/i.exec(html);
  if (role) return html.slice(role.index, role.index + 12000);
  const nav = /<nav\b/i.exec(html);
  if (nav) {
    const from = Math.max(0, nav.index - 1500);
    const close = html.toLowerCase().indexOf('</nav>', nav.index);
    return html.slice(from, close === -1 ? nav.index + 12000 : close + 500);
  }
  const body = /<body\b[^>]*>/i.exec(html);
  return html.slice(body ? body.index : 0, (body ? body.index : 0) + 12000);
}

/** The inline <svg> that starts at `from`, with nested svgs balanced, or null. */
export function balancedSvg(html, from) {
  const re = /<svg\b|<\/svg>/gi;
  re.lastIndex = from;
  let depth = 0;
  let m;
  while ((m = re.exec(html))) {
    if (m[0][1] === '/') {
      depth--;
      if (depth === 0) return html.slice(from, m.index + 6);
    } else depth++;
    if (m.index - from > 120000) return null;
  }
  return null;
}

/** A standalone svg file for an inline svg: xmlns added, and a sprite <use> resolved to its <symbol>. */
export function standaloneSvg(markup, html) {
  let svg = markup;
  const use = /<use\b[^>]*(?:xlink:)?href\s*=\s*["']#([^"']+)["'][^>]*>/i.exec(svg);
  const hasShapes = /<(path|circle|rect|polygon|polyline|ellipse|line|g|text)\b/i.test(svg);
  if (use && !hasShapes) {
    const id = use[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const sym = new RegExp(`<symbol\\b[^>]*\\bid\\s*=\\s*["']${id}["'][^>]*>([\\s\\S]*?)</symbol>`, 'i').exec(html);
    if (!sym) return { svg: null, needsSprite: true };
    const viewBox = attr(sym[0], 'viewBox') ?? attr(svg, 'viewBox');
    svg = `<svg${viewBox ? ` viewBox="${viewBox}"` : ''}>${sym[1]}</svg>`;
  }
  if (!/<svg\b[^>]*\sxmlns\s*=/i.test(svg)) svg = svg.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  return { svg, needsSprite: false };
}

function isHomeLink(href, base) {
  if (!href) return false;
  const u = absolute(href, base);
  if (!u) return /^#?$/.test(href.trim()) ? false : false;
  const url = new URL(u);
  const host = (h) => h.replace(/^www\./, '');
  return host(url.hostname) === host(new URL(base).hostname) && /^\/(?:index\.html?|[a-z]{2}(?:-[a-z]{2})?)?\/?$/i.test(url.pathname);
}

const LOGO_WORD = /logo|brand|wordmark/i;

/**
 * Where the site's logo might be, best first: { kind: 'svg'|'img', source, score, url?, svg?, alt }.
 * Empty when nothing looks like one (then ask for the file).
 */
export function findLogoCandidates(html, base) {
  const out = [];
  const seen = new Set();
  const add = (c) => {
    const id = c.kind === 'svg' ? `svg:${c.svg?.length}:${(c.svg ?? '').slice(0, 80)}` : `img:${c.url}`;
    if (seen.has(id) || (c.kind === 'img' && !c.url && !c.dataUrl)) return;
    seen.add(id);
    out.push(c);
  };
  const header = siteHeader(html);
  const headerStart = html.indexOf(header.slice(0, 200));

  // 1. A link to the home page that holds an image or an inline svg (what nearly every header does).
  for (const a of header.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const attrs = a[1];
    const label = `${attr(` ${attrs}`, 'class') ?? ''} ${attr(` ${attrs}`, 'id') ?? ''} ${attr(` ${attrs}`, 'aria-label') ?? ''}`;
    const home = isHomeLink(attr(` ${attrs}`, 'href'), base);
    if (!home && !LOGO_WORD.test(label)) continue;
    const inner = a[2];
    const img = /<img\b[^>]*>/i.exec(inner);
    const svgAt = inner.search(/<svg\b/i);
    const score = (home ? 10 : 6) + (LOGO_WORD.test(label) ? 3 : 0);
    if (svgAt !== -1 && (img === null || svgAt < img.index)) {
      // A logo is often a mark and a wordmark, two svgs in one link: list them all, the largest (usually the wordmark) first.
      const markups = [];
      for (let at = svgAt; at !== -1 && at < inner.length; ) {
        const markup = balancedSvg(inner, at);
        if (!markup) break;
        markups.push(markup);
        const next = inner.slice(at + markup.length).search(/<svg\b/i);
        at = next === -1 ? -1 : at + markup.length + next;
      }
      markups.sort((a, b) => b.length - a.length).forEach((markup, i) => {
        const { svg, needsSprite } = standaloneSvg(markup, html);
        const part = markups.length > 1 ? `, part ${i + 1} of ${markups.length}` : '';
        add({ kind: 'svg', source: `header link to the home page${part}`, score: score - i * 0.5, svg, needsSprite, alt: attr(markup, 'aria-label') ?? textOf(markup) ?? '' });
      });
    } else if (img) {
      const src = attr(img[0], 'src') ?? attr(img[0], 'data-src') ?? (attr(img[0], 'srcset') ?? '').split(/\s+/)[0];
      add({ kind: 'img', source: 'header link to the home page', score, url: absolute(src, base), dataUrl: /^data:/i.test(src ?? '') ? src : null, alt: attr(img[0], 'alt') ?? '' });
    }
  }

  // 2. Organization logo in the page's structured data.
  const org = jsonLdOrganization(html, base);
  if (org?.logo) add({ kind: 'img', source: 'structured data (JSON-LD logo)', score: 5, url: org.logo, alt: org.name ?? '' });

  // 3. Any image that calls itself a logo.
  for (const { tag, index } of tagsOf(html, 'img')) {
    const words = `${attr(tag, 'class') ?? ''} ${attr(tag, 'id') ?? ''} ${attr(tag, 'src') ?? ''} ${attr(tag, 'alt') ?? ''}`;
    if (!LOGO_WORD.test(words)) continue;
    const src = attr(tag, 'src') ?? attr(tag, 'data-src');
    const inHeader = headerStart !== -1 && index >= headerStart && index < headerStart + header.length;
    add({ kind: 'img', source: 'image named like a logo', score: 3 + (inHeader ? 1 : 0), url: absolute(src, base), dataUrl: /^data:/i.test(src ?? '') ? src : null, alt: attr(tag, 'alt') ?? '' });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 4);
}

/** Visible links of an HTML region as { text, href }, deduplicated. */
export function extractLinks(region, base, { max = 40 } = {}) {
  const out = [];
  const seen = new Set();
  for (const a of region.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = absolute(attr(` ${a[1]}`, 'href'), base);
    if (!href) continue;
    let text = textOf(a[2]);
    if (!text) text = decodeEntities(/<img\b[^>]*\salt\s*=\s*["']([^"']*)["']/i.exec(a[2])?.[1] ?? attr(` ${a[1]}`, 'aria-label') ?? '').trim();
    if (!text || text.length > 60) continue;
    const id = `${text}|${href}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ text, href, cls: attr(` ${a[1]}`, 'class') ?? '' });
    if (out.length >= max) break;
  }
  return out;
}

/** Header links, header buttons and footer link groups. Unstructured by nature: Mark reads them, they are not a menu. */
export function extractNavigation(html, base) {
  const header = siteHeader(html);
  const headerLinks = extractLinks(header, base, { max: 30 });
  const buttons = headerLinks.filter((l) => /(^|[\s_-])(btn|button|cta)\b/i.test(l.cls)).map(({ text, href }) => ({ text, href }));
  // Styles, scripts and icons would only bury the text in front of each list.
  const footer = (regionOf(html, 'footer') ?? '').replace(/<(style|script|svg|noscript)\b[\s\S]*?<\/\1>/gi, '');
  const groups = [];
  let previousEnd = 0;
  for (const list of footer.matchAll(/<ul\b[\s\S]*?<\/ul>/gi)) {
    // The heading is the last bit of text between the previous list and this one that is not itself a link.
    const before = footer.slice(Math.max(previousEnd, list.index - 600), list.index).replace(/<a\b[\s\S]*?<\/a>/gi, ' ');
    previousEnd = list.index + list[0].length;
    const lastText = before
      .replace(/<[^>]+>/g, '\n')
      .split('\n')
      .map((t) => decodeEntities(t).trim())
      .filter(Boolean)
      .pop();
    const links = extractLinks(list[0], base, { max: 14 }).map(({ text, href }) => ({ text, href }));
    if (links.length) groups.push({ heading: lastText && lastText.length <= 40 ? lastText : '', links });
    if (groups.length >= 8) break;
  }
  const legal = extractLinks(footer, base, { max: 80 })
    .filter((l) => /privacy|terms|cookie|legal|imprint|accessib/i.test(l.text))
    .map(({ text, href }) => ({ text, href }))
    .slice(0, 6);
  return { header: headerLinks.map(({ text, href }) => ({ text, href })), buttons, footer: groups, legal };
}

/** The page's headings, for mapping sections to blocks. */
export function extractOutline(html) {
  const take = (tag, n) =>
    [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'gi'))]
      .map((m) => textOf(m[1]))
      .filter((t) => t && t.length <= 140)
      .slice(0, n);
  return { h1: take('h1', 3), h2: take('h2', 16), h3: take('h3', 10) };
}

/** Words on the page without scripts and markup; a client-rendered page has few. */
export const visibleTextLength = (html) => textOf(html.replace(/<head[\s\S]*?<\/head>/i, '')).length;

export function looksBlocked(status, html) {
  if (status === 401 || status === 403 || status === 429 || status === 503) return true;
  return html.length < 40000 && /(just a moment|attention required|cf-chl|access denied|captcha|are you a human|enable javascript and cookies)/i.test(html);
}

// ── Report ───────────────────────────────────────────────────────────────────────────────────────────────

const pct = (n) => `${Math.round(n * 100)}%`;

/** The text report Mark reads. About 60-80 lines: short on purpose. */
export function formatReport(r) {
  const L = [];
  const row = (label, value) => value && L.push(`  ${label.padEnd(12)} ${value}`);
  L.push(`brand:scan ${r.url}${r.finalUrl && r.finalUrl !== r.url ? `  (went to ${r.finalUrl})` : ''}`);
  L.push(`  HTTP ${r.status} · ${r.htmlKB} KB html · ${r.sheets.read}/${r.sheets.found} stylesheets read${r.sheets.failed ? `, ${r.sheets.failed} failed` : ''} · ${r.ms} ms`);
  for (const w of r.warnings) L.push(`  ! ${w}`);

  L.push('', 'Site');
  row('title', r.meta.title);
  row('description', r.meta.description);
  row('site name', r.meta.siteName);
  row('language', r.meta.lang);
  row('theme-color', r.meta.themeColor);
  row('og:image', r.meta.ogImage);

  L.push('', 'Colours (suggestion for site/theme.css; check it against the site)');
  const s = r.palette.suggestion;
  if (Object.keys(s).length) {
    if (s.darkest) L.push(`  darkest  ${s.darkest.hex}  blue-950, header and footer   (${s.darkest.why})`);
    if (s.primary) L.push(`  primary  ${s.primary.hex}  blue-800, links and buttons   (${s.primary.why})`);
    if (s.accent) L.push(`  accent   ${s.accent.hex}  highlight                    (${s.accent.why})`);
    if (s.surface) L.push(`  surface  ${s.surface.hex}  pale section background      (${s.surface.why})`);
    if (!s.primary && !s.accent) L.push('  no distinct brand colour: the site looks monochrome. Use the darkest as the primary and say so.');
  } else L.push('  no brand colours found in the CSS this page ships');
  if (r.palette.tokens.length) {
    L.push('  named CSS variables:');
    for (const t of r.palette.tokens.slice(0, 10)) L.push(`    ${t.name.padEnd(28)} ${t.hex}${t.refs ? `  (used ${t.refs}x)` : ''}`);
  }
  if (r.palette.brand.length) {
    L.push('  most used brand colours (uses: background / text / border):');
    for (const c of r.palette.brand) L.push(`    ${c.hex}  ${String(c.total).padStart(4)}   ${c.bg} / ${c.text} / ${c.border}   hsl ${c.h} ${pct(c.s)} ${pct(c.l)}`);
  }
  if (r.palette.neutrals.length) L.push(`  neutrals: ${r.palette.neutrals.map((c) => `${c.hex} (${c.total})`).join(', ')}`);

  L.push('', 'Fonts');
  row('body', r.fonts.body);
  row('headings', r.fonts.heading);
  row('mono', r.fonts.mono);
  for (const f of r.fonts.faces.slice(0, 6)) L.push(`  loaded: ${f.family} (${f.source}; weights ${f.weights.join(', ')}${f.formats.length ? `; ${f.formats.join(', ')}` : ''})`);
  if (!r.fonts.faces.length && !r.fonts.body) L.push('  none found');

  L.push('', 'Logo and icons');
  if (r.logos.length) {
    r.logos.forEach((l, i) => L.push(`  ${i === 0 ? 'best' : 'also'}: ${l.kind}${l.svg ? ` (inline, ${l.svg.length} bytes)` : l.url ? `  ${l.url}` : ''}  [${l.source}]${l.needsSprite ? '  needs its sprite sheet' : ''}`));
  } else L.push('  no logo found: ask for the file');
  const best = r.meta.icons.find((i) => /svg/.test(i.type ?? '')) ?? r.meta.icons.find((i) => /\.ico/.test(i.href)) ?? r.meta.icons[0];
  if (best) L.push(`  favicon: ${best.href}${r.meta.icons.length > 1 ? `  (+${r.meta.icons.length - 1} more)` : ''}`);
  else L.push('  favicon: none declared (try /favicon.ico)');

  L.push('', 'Navigation (as found, unstructured)');
  if (r.nav.header.length) L.push(`  header: ${r.nav.header.slice(0, 14).map((l) => l.text).join(' | ')}`);
  if (r.nav.buttons.length) L.push(`  header buttons: ${r.nav.buttons.map((l) => l.text).join(' | ')}`);
  for (const g of r.nav.footer.slice(0, 5)) L.push(`  footer ${g.heading ? `"${g.heading}"` : '(no heading)'}: ${g.links.slice(0, 8).map((l) => l.text).join(' | ')}`);
  if (r.nav.legal.length) L.push(`  legal: ${r.nav.legal.map((l) => l.text).join(' | ')}`);
  if (!r.nav.header.length && !r.nav.footer.length) L.push('  none found in the HTML');

  L.push('', 'Headlines');
  if (r.outline.h1.length) L.push(`  h1: ${r.outline.h1.join(' | ')}`);
  if (r.outline.h2.length) L.push(`  h2: ${r.outline.h2.slice(0, 10).join(' | ')}`);
  if (!r.outline.h1.length && !r.outline.h2.length) L.push('  none found in the HTML');
  return L.join('\n');
}
