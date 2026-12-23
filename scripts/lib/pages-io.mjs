/**
 * Reading the files cms:pages and cms:share work from: the page specs in site/pages, .cms-state.json, the image keys of
 * site/assets.json, and the live definitions the specs are checked against. Moved out of scripts/cms-pages.mjs so both
 * commands read them the same way.
 *
 * Plain Node (>= 22), ESM. Tooling only: never import this from app/, cms/ or lib/.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

import { ROOT, pool } from './cms-api.mjs';
import { assetKeyMap, parseAssetsSpec } from './assets-core.mjs';
import { missingDefinitions, normRoute, parsePageSpec, parseState, serialiseState, stateKey } from './pages-core.mjs';

const shown = (route) => (route === '' ? '/' : route);

export function readPagesState(file) {
  return existsSync(file) ? parseState(readFileSync(file, 'utf8')) : parseState('');
}

export function savePagesState(dir, file, state) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, serialiseState(state));
}

/** The keys `asset:<id>` stands for ({ id -> key }) and the way back ({ key -> id }). */
export function loadAssetKeys(assetsRoot) {
  const file = resolve(ROOT, 'site/assets.json');
  if (!existsSync(file)) return { keys: {}, ids: {} };
  try {
    const { images } = parseAssetsSpec(JSON.parse(readFileSync(file, 'utf8')));
    const keys = assetKeyMap(assetsRoot, images);
    return { keys, ids: Object.fromEntries(Object.entries(keys).map(([id, key]) => [key, id])) };
  } catch {
    return { keys: {}, ids: {} };
  }
}

/**
 * The page specs in `dir`, parsed. `wanted` limits them to file names or routes (empty: all of them).
 * @returns {{ problems: string[], specs: any[] }}
 */
export function loadPageSpecs({ dir, locale, wanted = [] }) {
  const problems = [];
  const specs = [];
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json') && !f.startsWith('.')).sort() : [];
  if (!files.length) problems.push(`no page specs in ${dir} (a spec is site/pages/<name>.json)`);
  for (const file of files) {
    let raw;
    try {
      raw = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    } catch (err) {
      problems.push(`${file}: not valid JSON (${err instanceof Error ? err.message : err})`);
      continue;
    }
    const parsed = parsePageSpec(raw, locale);
    problems.push(...parsed.problems.map((p) => `${file}: ${p}`));
    if (parsed.spec) specs.push({ ...parsed.spec, file });
  }
  const seen = new Map();
  for (const s of specs) {
    const id = stateKey(s.route, s.locale);
    if (seen.has(id)) problems.push(`${s.file}: the same page and language as ${seen.get(id)} (${shown(s.route)} [${s.locale}])`);
    else seen.set(id, s.file);
  }
  const chosen = wanted.length ? specs.filter((s) => wanted.some((w) => w === basename(s.file, '.json') || w === s.file || normRoute(w) === s.route)) : specs;
  if (wanted.length && !chosen.length) problems.push(`nothing matches ${wanted.join(', ')}`);
  return { problems, specs: chosen };
}

/** Fetches the content types and display templates the specs refer to (and the item types inside them). */
export async function loadDefinitions(cms, specs) {
  const typeDefs = new Map();
  const tplDefs = new Map();
  for (let pass = 0; pass < 4; pass++) {
    const missing = missingDefinitions(specs, typeDefs, tplDefs);
    if (!missing.types.length && !missing.templates.length) break;
    await pool(missing.types, 6, async (k) => {
      const r = await cms.get(`/v1/contenttypes/${encodeURIComponent(k)}`, { allow: [404] });
      typeDefs.set(k, r.status === 404 ? null : r.data);
    });
    await pool(missing.templates, 6, async (k) => {
      const r = await cms.get(`/v1/displaytemplates/${encodeURIComponent(k)}`, { allow: [404] });
      tplDefs.set(k, r.status === 404 ? null : r.data);
    });
  }
  return { typeDef: (k) => typeDefs.get(k) ?? undefined, templateDef: (k) => tplDefs.get(k) ?? undefined };
}
