/**
 * cms:pages core: the page spec format, its validation against the live content type definitions, the CMS request
 * body it turns into, the decision "create, update, leave alone or refuse", and the reverse (a CMS page back into a
 * spec, for --pull). Pure functions (no network, no files), so tests drive them with definitions taken from the code.
 * scripts/cms-pages.mjs does the reading, the CMS calls and the printing.
 *
 * site/pages/<name>.json
 *   {
 *     "route": "pricing",                  // the URL path below the site's start page; "/" is the start page itself
 *     "name": "Pricing",                   // the page's name in the CMS (optional for "/")
 *     "locale": "en",                      // default: OPTIMIZELY_DEFAULT_LOCALE
 *     "parent": "page:solutions",          // optional: a page: reference or a 32-hex key (default: derived from the route)
 *     "key": "<32 hex>",                   // optional: manage an existing page whose key is not the derived one (--pull writes it)
 *     "properties": { "MetaTitle": "Pricing | Acme", "MetaDescription": "..." },   // the BlankExperience's own fields
 *     "sections": [
 *       { "type": "StdHero", "name": "Hero",
 *         "settings": { "background": "dark", "layout": "centered" },              // the display template's choices
 *         "template": "StdHeroStyles",                                             // default: <type>Styles
 *         "properties": { "Headline": "...", "PrimaryCta": { "url": "page:contact", "text": "Talk to us" },
 *                         "Image": "asset:hero" } },
 *       { "type": "StdCtaBand", "name": "Start today",
 *         "shared": { "key": "<32 hex>", "name": "Home - Start today" },        // a shared block (yarn cms:share makes it)
 *         "properties": { "Heading": "..." } }
 *     ]
 *   }
 *
 * A section with "shared" points at a shared block instead of holding its block: the page stores only the reference,
 * and cms:pages writes the section's properties to the shared block itself (its own versions, published before the
 * page). The block must already exist below ASSET_BASE_FOLDER_ID; yarn cms:share <page id> makes them and writes the
 * "shared" keys into the spec. .cms-state.json records each shared block like a page, so an editor's change to it is
 * refused the same way.
 *
 * Values are plain: text is text, a link is { url, text, target?, title? }, rich text is ONE html string, a list of
 * components is a list of objects. References: "asset:<id>" (an image of site/assets.json), "page:<route>" (a page of
 * this site; "page:/" is the start page) or "cms://content/<key>". Everything is checked against the live definitions
 * before anything is written, so a misspelt field or a style choice that does not exist fails in a dry run.
 *
 * Plain Node (>= 22), ESM. Tooling only: never import this from app/, cms/ or lib/.
 */

import { createHash } from 'node:crypto';
import { hashKey } from './assets-core.mjs';

export const normKey = (k) => String(k ?? '').replace(/-/g, '').toLowerCase();
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const kindOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'a list' : typeof v === 'object' ? 'an object' : `a ${typeof v}`);

// ── Routes and keys ─────────────────────────────────────────────────────────────────────────────────────

const ROUTE_PATTERN = /^[a-z0-9][a-z0-9_-]*(?:\/[a-z0-9][a-z0-9_-]*)*$/;

/** "/pricing/" -> "pricing"; "/" or "" -> ""; an invalid route -> null. */
export function normRoute(input) {
  if (typeof input !== 'string') return null;
  const t = input.trim().replace(/^\/+|\/+$/g, '');
  if (t === '') return '';
  return ROUTE_PATTERN.test(t) ? t : null;
}

/** The key of the page at a route: the start page for "", else derived from the start page and the route. */
export const pageKey = (startKey, route) => (route === '' ? normKey(startKey) : hashKey('page', normKey(startKey), route));

export const parentRouteOf = (route) => (route.includes('/') ? route.slice(0, route.lastIndexOf('/')) : '');
export const segmentOf = (route) => route.slice(route.lastIndexOf('/') + 1);

// ── The spec ────────────────────────────────────────────────────────────────────────────────────────────

const PAGE_KEYS = new Set(['route', 'name', 'locale', 'parent', 'key', 'properties', 'sections']);
const SECTION_KEYS = new Set(['type', 'name', 'template', 'settings', 'properties', 'shared']);

/**
 * The structure of one page spec (not its values: those are checked against the CMS definitions).
 * @returns {{ problems: string[], spec: any }}
 */
export function parsePageSpec(raw, defaultLocale = 'en') {
  const problems = [];
  if (!isObj(raw)) return { problems: ['the spec must be a JSON object'], spec: null };
  for (const k of Object.keys(raw)) if (!PAGE_KEYS.has(k)) problems.push(`unknown key "${k}" (allowed: ${[...PAGE_KEYS].join(', ')})`);

  const route = normRoute(raw.route);
  if (route === null) problems.push('"route" must be lowercase letters, digits, "-" or "_" with "/" between levels, or "/" for the start page');
  const home = route === '';
  if (raw.name !== undefined && (typeof raw.name !== 'string' || !raw.name.trim())) problems.push('"name" must be text');
  if (!home && (typeof raw.name !== 'string' || !raw.name.trim())) problems.push('"name" is required (the page\'s name in the CMS)');
  if (raw.locale !== undefined && (typeof raw.locale !== 'string' || !/^[a-z]{2,3}(-[A-Za-z0-9]+)*$/.test(raw.locale))) problems.push('"locale" must be a language code such as "en" or "sv"');
  if (raw.key !== undefined && !/^[0-9a-f]{32}$/i.test(normKey(raw.key))) problems.push('"key" must be 32 hex characters');
  if (raw.parent !== undefined && home) problems.push('the start page has no parent');
  if (raw.parent !== undefined && !home && !(typeof raw.parent === 'string' && (/^[0-9a-f]{32}$/i.test(normKey(raw.parent)) || /^page:/.test(raw.parent)))) {
    problems.push('"parent" must be "page:<route>" or a 32-hex key');
  }
  if (raw.properties !== undefined && !isObj(raw.properties)) problems.push('"properties" must be an object');
  if (!Array.isArray(raw.sections) || !raw.sections.length) problems.push('"sections" must be a non-empty list');

  const sections = [];
  (Array.isArray(raw.sections) ? raw.sections : []).forEach((s, i) => {
    const where = `sections[${i}]`;
    if (!isObj(s)) {
      problems.push(`${where}: must be an object`);
      return;
    }
    for (const k of Object.keys(s)) if (!SECTION_KEYS.has(k)) problems.push(`${where}: unknown key "${k}" (allowed: ${[...SECTION_KEYS].join(', ')})`);
    if (typeof s.type !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*$/.test(s.type)) problems.push(`${where}: "type" must be a content type key such as "StdHero"`);
    if (s.settings !== undefined && (!isObj(s.settings) || Object.values(s.settings).some((v) => typeof v !== 'string' && typeof v !== 'boolean'))) {
      problems.push(`${where} (${s.type}): "settings" must be an object of choices (text) or switches (true/false)`);
    }
    if (s.properties !== undefined && !isObj(s.properties)) problems.push(`${where} (${s.type}): "properties" must be an object`);
    if (s.template !== undefined && typeof s.template !== 'string') problems.push(`${where} (${s.type}): "template" must be a display template key`);
    let shared = null;
    if (s.shared !== undefined) {
      const ok =
        isObj(s.shared) &&
        Object.keys(s.shared).every((k) => k === 'key' || k === 'name') &&
        /^[0-9a-f]{32}$/i.test(normKey(s.shared.key)) &&
        (s.shared.name === undefined || (typeof s.shared.name === 'string' && s.shared.name.trim() !== ''));
      if (ok) shared = { key: normKey(s.shared.key), name: typeof s.shared.name === 'string' ? s.shared.name.trim() : null };
      else problems.push(`${where} (${s.type}): "shared" must be { "key": "<32 hex>", "name": "..." } (the name is optional): the shared block this section shows`);
    }
    sections.push({
      type: s.type,
      name: typeof s.name === 'string' && s.name.trim() ? s.name.trim() : String(s.type).replace(/^Std/, ''),
      template: s.template,
      settings: isObj(s.settings) ? s.settings : {},
      properties: isObj(s.properties) ? s.properties : {},
      shared,
    });
  });

  if (problems.length) return { problems, spec: null };
  return {
    problems,
    spec: {
      route,
      home,
      name: typeof raw.name === 'string' ? raw.name.trim() : null,
      locale: raw.locale ?? defaultLocale,
      parent: raw.parent ?? null,
      key: raw.key ? normKey(raw.key) : null,
      properties: raw.properties ?? {},
      sections,
    },
  };
}

/** Parents before children, the start page first, then by route: the order pages must be created in. */
export function orderPages(specs) {
  const depth = (s) => (s.route === '' ? -1 : s.route.split('/').length);
  return [...specs].sort((a, b) => depth(a) - depth(b) || a.route.localeCompare(b.route) || a.locale.localeCompare(b.locale));
}

// ── References ──────────────────────────────────────────────────────────────────────────────────────────

/** "asset:hero", "page:pricing" or "cms://content/<key>" -> { kind, ... }; anything else -> null. */
export function parseRef(v) {
  if (typeof v !== 'string') return null;
  let m = /^asset:([a-z0-9][a-z0-9-]*)$/.exec(v);
  if (m) return { kind: 'asset', id: m[1] };
  m = /^page:(.*)$/.exec(v);
  if (m) return { kind: 'page', route: normRoute(m[1]) };
  m = /^cms:\/\/content\/([0-9a-fA-F]{32})$/.exec(v);
  if (m) return { kind: 'cms', key: m[1].toLowerCase() };
  return null;
}

/**
 * The context the value checks need. `typeDef` and `templateDef` look up live definitions (already fetched),
 * `assets` maps asset id -> key, `knownRoutes` are the routes of the pages in this run.
 */
export function makeContext({ typeDef, templateDef, assets = {}, startKey, knownRoutes = new Set(), routeKeys = {} }) {
  const start = normKey(startKey);
  // A page made by an editor has a random key (its spec says so with "key"); every other page has the derived one.
  const keyOfRoute = (route) => routeKeys[route] ?? pageKey(start, route);
  return { typeDef, templateDef, assets, startKey: start, knownRoutes, keyOfRoute, problems: [], warnings: [], assetRefs: new Set(), pageRefs: new Set() };
}

/** The key a reference stands for, or null after recording a problem. */
function refKey(ref, ctx, path) {
  if (ref.kind === 'cms') return ref.key;
  if (ref.kind === 'asset') {
    if (!ctx.assets[ref.id]) {
      ctx.problems.push(`${path}: asset:${ref.id} is not in site/assets.json`);
      return null;
    }
    ctx.assetRefs.add(ref.id);
    return ctx.assets[ref.id];
  }
  if (ref.route === null) {
    ctx.problems.push(`${path}: "page:" must be followed by a route such as page:pricing, or page:/ for the start page`);
    return null;
  }
  ctx.pageRefs.add(ref.route);
  if (ref.route !== '' && !ctx.knownRoutes.has(ref.route)) ctx.warnings.push(`${path}: page:${ref.route} is not in site/pages, so it has to exist in the CMS already`);
  return ctx.keyOfRoute(ref.route);
}

// ── Values ──────────────────────────────────────────────────────────────────────────────────────────────

const LINK_KEYS = new Set(['url', 'text', 'target', 'title']);
const LINK_TARGETS = ['_blank', '_self', '_parent', '_top'];

function wrapLink(val, path, ctx) {
  if (!isObj(val)) return void ctx.problems.push(`${path}: a link is { "url": "...", "text": "..." }, got ${kindOf(val)}`);
  for (const k of Object.keys(val)) if (!LINK_KEYS.has(k)) return void ctx.problems.push(`${path}: a link has url, text, target and title, not "${k}"`);
  if (typeof val.url !== 'string' || !val.url.trim()) return void ctx.problems.push(`${path}: a link needs a "url"`);
  if (val.text !== undefined && typeof val.text !== 'string') return void ctx.problems.push(`${path}.text: must be text`);
  if (val.title !== undefined && typeof val.title !== 'string') return void ctx.problems.push(`${path}.title: must be text`);
  if (val.target !== undefined && !LINK_TARGETS.includes(val.target)) return void ctx.problems.push(`${path}.target: must be one of ${LINK_TARGETS.join(', ')}`);
  let url = val.url.trim();
  const ref = parseRef(url);
  if (ref) {
    const key = refKey(ref, ctx, `${path}.url`);
    if (!key) return undefined;
    url = `cms://content/${key}`;
  } else if (/^\//.test(url)) {
    ctx.warnings.push(`${path}.url: "${url}" is a path: the CMS resolves it on its default site, not this one. Use page:<route> for a page of this site.`);
  } else if (!/^(https?:\/\/\S+|mailto:\S+|tel:\S+|#\S*)$/i.test(url)) {
    ctx.problems.push(`${path}.url: "${url}" is not a web address, mailto:, tel:, #anchor, page:<route> or asset:<id>`);
    return undefined;
  }
  return { value: { url, ...(val.text !== undefined ? { text: val.text } : {}), ...(val.target !== undefined ? { target: val.target } : {}), ...(val.title !== undefined ? { title: val.title } : {}) } };
}

function wrapValue(p, val, path, ctx) {
  const bad = (msg) => void ctx.problems.push(`${path}: ${msg}`);
  switch (p.type) {
    case 'string': {
      if (typeof val !== 'string') return bad(`expected text, got ${kindOf(val)}`);
      if (p.enum?.length) {
        const allowed = p.enum.map((e) => e?.value ?? e);
        if (!allowed.includes(val)) return bad(`"${val}" is not one of ${allowed.join(', ')}`);
      }
      if (typeof p.maxLength === 'number' && val.length > p.maxLength) return bad(`${val.length} characters, the field takes ${p.maxLength}`);
      return { value: val };
    }
    case 'richText':
      if (typeof val !== 'string') return bad(`rich text is one HTML string, got ${kindOf(val)}`);
      if (/[\r\n]/.test(val)) return bad('rich text must be one continuous HTML string without line breaks (write <p>one</p><p>two</p>)');
      return { value: { html: val } };
    case 'link':
      return wrapLink(val, path, ctx);
    case 'url':
      if (typeof val !== 'string') return bad(`expected a web address, got ${kindOf(val)}`);
      try {
        new URL(val);
      } catch {
        return bad(`"${val}" is not a complete web address (https://...)`);
      }
      return { value: val };
    case 'contentReference': {
      const ref = parseRef(val);
      if (!ref) return bad(`expected asset:<id>, page:<route> or cms://content/<key>, got ${typeof val === 'string' ? `"${val}"` : kindOf(val)}`);
      const key = refKey(ref, ctx, path);
      return key ? { value: `cms://content/${key}` } : undefined;
    }
    case 'boolean':
      return typeof val === 'boolean' ? { value: val } : bad(`expected true or false, got ${kindOf(val)}`);
    case 'integer':
      return Number.isInteger(val) ? { value: val } : bad(`expected a whole number, got ${kindOf(val)}`);
    case 'number':
    case 'float':
      return typeof val === 'number' && Number.isFinite(val) ? { value: val } : bad(`expected a number, got ${kindOf(val)}`);
    case 'dateTime':
      return typeof val === 'string' && !Number.isNaN(Date.parse(val)) ? { value: val } : bad('expected a date and time such as "2026-12-22T10:00:00Z"');
    case 'json':
      return { value: val };
    case 'array': {
      if (!Array.isArray(val)) return bad(`expected a list, got ${kindOf(val)}`);
      const itemType = p.items?.type;
      if (itemType === 'component') {
        const key = typeof p.items.contentType === 'string' ? p.items.contentType : p.items.contentType?.key;
        const items = [];
        val.forEach((item, i) => {
          if (!isObj(item)) return bad(`[${i}] must be an object of ${key} fields`);
          items.push({ properties: wrapProps(key, item, `${path}[${i}]`, ctx) });
        });
        return { value: items };
      }
      if (itemType === 'string' || itemType === 'contentReference') {
        const items = val.map((x, i) => wrapValue({ type: itemType }, x, `${path}[${i}]`, ctx)?.value);
        return items.every((x) => x !== undefined) ? { value: items } : undefined;
      }
      return bad(`a list of ${itemType ?? 'unknown items'} is not supported by cms:pages`);
    }
    default:
      return bad(`properties of type "${p.type}" are not supported by cms:pages: set it in the CMS`);
  }
}

/** Plain values -> the CMS's wrapped form, checked against the definition of `typeKey`. */
export function wrapProps(typeKey, values, path, ctx) {
  const def = ctx.typeDef(typeKey);
  if (!def) {
    ctx.problems.push(`${path}: content type "${typeKey}" does not exist in the CMS (yarn cms:push adds missing types)`);
    return {};
  }
  const known = Object.keys(def.properties ?? {});
  const out = {};
  for (const [name, val] of Object.entries(values)) {
    const p = def.properties?.[name];
    const here = `${path}.${name}`;
    if (!p) {
      ctx.problems.push(`${here}: ${typeKey} has no property "${name}" (it has: ${known.join(', ') || 'none'})`);
      continue;
    }
    if (val === null || val === undefined) continue;
    const wrapped = wrapValue(p, val, here, ctx);
    if (wrapped !== undefined) out[name] = wrapped;
  }
  for (const [name, p] of Object.entries(def.properties ?? {})) {
    if (p.isRequired && !(name in out)) ctx.problems.push(`${path}.${name}: required by ${typeKey}`);
  }
  return out;
}

/** A section's style choices checked against its display template. */
function checkSettings(settings, tpl, tplKey, path, ctx) {
  for (const [name, choice] of Object.entries(settings)) {
    const setting = tpl.settings?.[name];
    if (!setting) {
      ctx.problems.push(`${path}: ${tplKey} has no setting "${name}" (it has: ${Object.keys(tpl.settings ?? {}).join(', ') || 'none'})`);
    } else if (setting.choices && !(String(choice) in setting.choices)) {
      ctx.problems.push(`${path}: "${choice}" is not a choice of ${tplKey}.${name} (choices: ${Object.keys(setting.choices).join(', ')})`);
    }
  }
}

// ── The page ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Validates a parsed spec against the definitions in `ctx` and builds what the CMS takes.
 * `page.properties` and `page.composition` are the wrapped values; hash them with hashPage().
 */
export function buildPage(spec, baseCtx) {
  const ctx = { ...baseCtx, problems: [], warnings: [], assetRefs: new Set(), pageRefs: new Set() };
  const where = `${spec.route === '' ? '/' : spec.route} [${spec.locale}]`;
  const nodes = [];
  const blocks = [];

  spec.sections.forEach((s, i) => {
    const path = `sections[${i}] ${s.type}`;
    const def = ctx.typeDef(s.type);
    if (def && !(def.compositionBehaviors ?? []).includes('sectionEnabled')) {
      ctx.problems.push(`${path}: ${s.type} cannot be a section of a page (its composition behaviours are ${(def.compositionBehaviors ?? []).join(', ') || 'none'}; a section needs sectionEnabled)`);
    }
    const tplKey = s.template ?? `${s.type}Styles`;
    const tpl = ctx.templateDef(tplKey);
    let displaySettings;
    if (tpl) {
      if (tpl.contentType && tpl.contentType !== s.type) ctx.problems.push(`${path}: display template ${tplKey} belongs to ${tpl.contentType}`);
      checkSettings(s.settings, tpl, tplKey, path, ctx);
      displaySettings = { displayTemplate: tplKey, settings: s.settings };
    } else if (s.template) {
      ctx.problems.push(`${path}: display template "${s.template}" does not exist in the CMS`);
    } else if (Object.keys(s.settings).length) {
      ctx.problems.push(`${path}: "settings" given, but ${s.type} has no display template ${tplKey}`);
    }
    const properties = wrapProps(s.type, s.properties, path, ctx);
    let component = { contentType: s.type, properties };
    if (s.shared) {
      // A shared block: the page only points at it, and the fields are written to the block (page.blocks).
      if (blocks.some((b) => b.key === s.shared.key)) ctx.problems.push(`${path}: shared block ${s.shared.key} is used by another section of this page too`);
      blocks.push({ key: s.shared.key, contentType: s.type, displayName: s.shared.name, properties, locale: spec.locale, route: spec.route, section: s.name });
      component = { reference: `cms://content/${s.shared.key}` };
    }
    nodes.push({
      nodeType: 'component',
      displayName: s.name,
      ...(displaySettings ? { displaySettings } : {}),
      component,
    });
  });

  const heroes = spec.sections.filter((s) => s.type === 'StdHero').length;
  if (heroes === 0) ctx.warnings.push(`${where}: no StdHero section, so the page has no h1 unless a section of your own type provides one`);
  if (heroes > 1) ctx.warnings.push(`${where}: ${heroes} StdHero sections, so the page has ${heroes} h1 headings (one is right)`);

  const properties = wrapProps('BlankExperience', spec.properties, 'properties', ctx);
  const page = {
    key: spec.key ?? pageKey(ctx.startKey, spec.route),
    route: spec.route,
    home: spec.route === '',
    locale: spec.locale,
    displayName: spec.name,
    routeSegment: spec.route === '' ? undefined : segmentOf(spec.route),
    properties,
    composition: { nodeType: 'experience', layoutType: 'outline', nodes },
    assetRefs: ctx.assetRefs,
    pageRefs: ctx.pageRefs,
    blocks,
  };
  return { problems: ctx.problems.map((p) => `${where}: ${p}`), warnings: ctx.warnings, page };
}

/** Which parent a page goes below: { key } or { route } to look up; null for the start page. */
export function parentOf(spec, startKey, keyOfRoute = (route) => pageKey(startKey, route)) {
  if (spec.route === '') return null;
  if (spec.parent) {
    const ref = parseRef(spec.parent);
    if (ref?.kind === 'page' && ref.route !== null) return { key: keyOfRoute(ref.route), route: ref.route };
    return { key: normKey(spec.parent), route: null };
  }
  const route = parentRouteOf(spec.route);
  return { key: keyOfRoute(route), route };
}

/** Types and templates that still have to be fetched before a spec can be checked, given what is known. */
export function missingDefinitions(specs, typeDefs, templateDefs) {
  const types = new Set(['BlankExperience']);
  const templates = new Set();
  const addItemTypes = (def) => {
    for (const p of Object.values(def?.properties ?? {})) {
      if (p.type === 'array' && p.items?.type === 'component') types.add(typeof p.items.contentType === 'string' ? p.items.contentType : p.items.contentType?.key);
    }
  };
  for (const spec of specs) {
    for (const s of spec.sections) {
      types.add(s.type);
      templates.add(s.template ?? `${s.type}Styles`);
    }
  }
  for (let pass = 0; pass < 4; pass++) for (const k of [...types]) if (typeDefs.has(k)) addItemTypes(typeDefs.get(k));
  return { types: [...types].filter((k) => k && !typeDefs.has(k)), templates: [...templates].filter((k) => !templateDefs.has(k)) };
}

// ── Hashing and state ───────────────────────────────────────────────────────────────────────────────────

/** JSON with sorted object keys, so equal content always serialises the same. */
export function stableStringify(v) {
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  if (isObj(v)) return `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${stableStringify(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}

/** What the CMS would be sent, as a short hash: if it is unchanged since the last run, there is nothing to do. */
export function hashPage(page) {
  return createHash('sha256')
    .update(stableStringify({ displayName: page.displayName, routeSegment: page.routeSegment, properties: page.properties, composition: page.composition }))
    .digest('hex')
    .slice(0, 16);
}

/** The same for a shared block: its type, name and fields. The page's hash only holds the reference to it. */
export function hashBlock(block) {
  return createHash('sha256')
    .update(stableStringify({ contentType: block.contentType, displayName: block.displayName ?? null, properties: block.properties }))
    .digest('hex')
    .slice(0, 16);
}

export const stateKey = (route, locale) => `${route === '' ? '/' : route}|${locale}`;
export const blockStateKey = (key, locale) => `${normKey(key)}|${locale}`;

export function parseState(text) {
  try {
    const s = JSON.parse(text);
    if (isObj(s) && isObj(s.pages)) return { version: 1, pages: s.pages, blocks: isObj(s.blocks) ? s.blocks : {} };
  } catch {
    /* no state yet, or not readable: start empty */
  }
  return { version: 1, pages: {}, blocks: {} };
}

/** Sorted keys; "blocks" only when there are shared blocks, so a state file without them looks as it always did. */
export function serialiseState(state) {
  const sorted = (obj) => Object.fromEntries(Object.keys(obj ?? {}).sort().map((k) => [k, obj[k]]));
  const blocks = sorted(state.blocks);
  return JSON.stringify({ version: 1, pages: sorted(state.pages), ...(Object.keys(blocks).length ? { blocks } : {}) }, null, 2) + '\n';
}

// ── What to do with a page ──────────────────────────────────────────────────────────────────────────────

const isEmptyExperience = (version) => !(version?.composition?.nodes ?? []).length;

/**
 * Decides what cms:pages does with one page.
 *  - `existing` null: the content item does not exist.
 *  - `existing.latest` null: the item exists but has no version in this locale.
 *  - `recorded`: what the last cms:pages run stored for this page: { version, lastModified, hash }.
 * Returns { action, reason }: create | add-locale | update | update-draft | publish | unchanged | refuse.
 * The safeguard: a page that was edited in the CMS since the last run (a different version or modification time),
 * or that holds content cms:pages never wrote, is refused unless `force`.
 */
export function decidePage({ existing, recorded, hash, force = false, shouldPublish = true }) {
  if (!existing) return { action: 'create', reason: 'not in the CMS yet' };
  const latest = existing.latest;
  if (!latest) return { action: 'add-locale', reason: 'the page exists, but not in this language' };
  const open = latest.status === 'draft' || latest.status === 'ready';
  const update = (reason) => ({ action: open ? 'update-draft' : 'update', reason });

  if (recorded) {
    const untouched = String(recorded.version) === String(latest.version) && recorded.lastModified === latest.lastModified;
    if (untouched) {
      if (recorded.hash !== hash) return update('the spec changed');
      if (open && shouldPublish) return { action: 'publish', reason: `v${latest.version} matches the spec but is not published` };
      return { action: 'unchanged', reason: `v${latest.version} matches the spec` };
    }
    if (!force) {
      const by = latest.lastModifiedBy ? ` by ${latest.lastModifiedBy}` : '';
      return {
        action: 'refuse',
        reason: `changed in the CMS since the last cms:pages run (v${recorded.version} -> v${latest.version}${by}, ${latest.lastModified ?? 'unknown time'}). yarn cms:pages --pull <page> brings those edits into the file; --force overwrites them`,
      };
    }
    return update('overwriting changes made in the CMS (--force)');
  }

  if (isEmptyExperience(latest)) return update('the page is empty: taking it over');
  if (!force) {
    return {
      action: 'refuse',
      reason: 'the page already has content that cms:pages did not write. yarn cms:pages --pull <page> turns it into a spec file; --force overwrites it',
    };
  }
  return update('overwriting existing content (--force)');
}

/**
 * Decides what cms:pages does with one shared block, like decidePage. Differences: a block that does not exist is
 * `missing` (cms:pages does not make shared blocks; yarn cms:share does), and a block cms:pages has no record of is
 * refused unless `force`, whatever it holds.
 * Returns { action, reason }: missing | add-locale | update | update-draft | publish | unchanged | refuse.
 */
export function decideBlock({ existing, recorded, hash, force = false, shouldPublish = true }) {
  if (!existing) return { action: 'missing', reason: 'not in the CMS: yarn cms:share <page id> makes shared blocks' };
  if (!existing.latest) return { action: 'add-locale', reason: 'the shared block exists, but not in this language' };
  if (!recorded && !force) {
    return { action: 'refuse', reason: 'cms:pages has no record of this shared block. yarn cms:pages --pull <page> records it; --force overwrites it' };
  }
  if (!recorded) return { action: existing.latest.status === 'draft' || existing.latest.status === 'ready' ? 'update-draft' : 'update', reason: 'overwriting the shared block (--force)' };
  return decidePage({ existing, recorded, hash, force, shouldPublish });
}

// ── The reverse: a CMS page as a spec ───────────────────────────────────────────────────────────────────

/**
 * A stored value back to the plain form of a spec. `maps` turns keys back into names: { assetIds: key -> id,
 * routes: key -> route }.
 */
export function unwrapValue(value, maps) {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) return value.map((item) => (isObj(item) && isObj(item.properties) ? unwrapProps(item.properties, maps) : unwrapValue(item, maps)));
  if (isObj(value)) {
    if (typeof value.html === 'string' && Object.keys(value).length === 1) return value.html;
    if (typeof value.url === 'string') {
      const { url, text, target, title } = value;
      return { url: unwrapRef(url, maps), ...(text ? { text } : {}), ...(target ? { target } : {}), ...(title ? { title } : {}) };
    }
    return value;
  }
  if (typeof value === 'string') return unwrapRef(value, maps);
  return value;
}

function unwrapRef(text, maps) {
  const m = /^cms:\/\/content\/([0-9a-fA-F]{32})$/.exec(text);
  if (!m) return text;
  const key = m[1].toLowerCase();
  if (maps.assetIds?.[key]) return `asset:${maps.assetIds[key]}`;
  if (maps.routes && key in maps.routes) return `page:${maps.routes[key] === '' ? '/' : maps.routes[key]}`;
  return text;
}

/** { Prop: { value } } -> { Prop: plain }, leaving out properties that are not set. */
export function unwrapProps(props, maps) {
  const out = {};
  for (const [name, p] of Object.entries(props ?? {})) {
    const v = isObj(p) && 'value' in p ? unwrapValue(p.value, maps) : undefined;
    if (v !== undefined && !(Array.isArray(v) && !v.length)) out[name] = v;
  }
  return out;
}

/**
 * The top-level nodes of a stored composition as spec sections. A node either holds its component inline or points at
 * a separate content item (a shared block, or what the editor leaves behind when it saves a page); `resolved` maps
 * such keys to { contentType, properties, shared?, displayName? }. With `shared` (a block in this site's asset folder)
 * the section keeps pointing at it: "shared": { key, name }. Anything other than a component (sections with rows and columns) cannot be written
 * as a spec: it is returned in `unsupported`, and the pull is refused rather than lose it.
 */
export function nodesToSections(nodes, resolved, maps) {
  const sections = [];
  const unsupported = [];
  for (const [i, node] of (nodes ?? []).entries()) {
    if (node.nodeType !== 'component') {
      unsupported.push(`node ${i + 1} "${node.displayName ?? node.nodeType}" is a ${node.nodeType}`);
      continue;
    }
    let component = node.component;
    let sharedKey = null;
    if (component?.reference) {
      const key = String(component.reference).replace(/^cms:\/\/content\//, '').toLowerCase();
      component = resolved.get(key);
      if (!component) {
        unsupported.push(`node ${i + 1} "${node.displayName ?? ''}" points at ${key}, which could not be read`);
        continue;
      }
      // A shared block of this site stays a shared section; anything else the page points at is written inline.
      if (component.shared) sharedKey = key;
    }
    if (!component?.contentType) {
      unsupported.push(`node ${i + 1} "${node.displayName ?? ''}" has no component`);
      continue;
    }
    const tpl = node.displaySettings?.displayTemplate;
    sections.push({
      type: component.contentType,
      ...(node.displayName ? { name: node.displayName } : {}),
      ...(tpl && tpl !== `${component.contentType}Styles` ? { template: tpl } : {}),
      ...(sharedKey ? { shared: { key: sharedKey, ...(component.displayName ? { name: component.displayName } : {}) } } : {}),
      ...(node.displaySettings?.settings && Object.keys(node.displaySettings.settings).length ? { settings: node.displaySettings.settings } : {}),
      properties: unwrapProps(component.properties, maps),
    });
  }
  return { sections, unsupported };
}

/** The spec file for a stored page version. `derivedKey` is what the route would give: a different key is written out. */
export function specFromVersion({ version, route, key, derivedKey, resolved, maps }) {
  const { sections, unsupported } = nodesToSections(version.composition?.nodes, resolved, maps);
  const spec = {
    route: route === '' ? '/' : route,
    ...(version.displayName ? { name: version.displayName } : {}),
    locale: version.locale,
    ...(key !== derivedKey ? { key } : {}),
    ...(Object.keys(version.properties ?? {}).length ? { properties: unwrapProps(version.properties, maps) } : {}),
    sections,
  };
  return { spec, unsupported };
}
