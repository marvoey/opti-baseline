/**
 * cms:pages: build this site's pages from JSON specs in site/pages/ and publish them in one batch.
 * The spec format is in scripts/lib/pages-core.mjs; images come from site/assets.json (yarn cms:assets).
 *
 *   yarn cms:pages --dry                 check every spec against the live content types and say what would happen
 *   yarn cms:pages                       create, update and publish (all or nothing: one mistake writes nothing)
 *   yarn cms:pages home pricing          only these pages (a file name or a route)
 *   yarn cms:pages --pull pricing        write the CMS page at a route (or a 32-hex key) into site/pages/pricing.json
 *
 * Options
 *   --dry               validate and plan only; make no writes (do this first)
 *   --force             overwrite a page that was edited in the CMS, or that holds content cms:pages did not write
 *   --no-publish        leave created and updated pages as drafts
 *   --wait [seconds]    after publishing, wait once (default 90 s) and check Graph shows every new version
 *   --dir <folder>      the specs (default site/pages)
 *   --pull <route|key>  turn a CMS page into a spec file (add --out <name>, --locale <code>, --force to overwrite a file)
 *   --json              the report as JSON
 *
 * Safeguards
 *  - Every value is checked against the live definitions first: an unknown field, a wrong shape or a style choice
 *    that does not exist is a problem, and then nothing at all is written.
 *  - Pages are only ever read or written below this site's start page (HOME_PAGE_CONTENT_ID).
 *  - A page that an editor changed in the CMS since the last run (site/pages/.cms-state.json remembers the version
 *    and modification time) is refused, so nobody's edits are overwritten silently. --pull brings the edits into
 *    the file; --force overwrites them.
 *  - Writes only from a site worktree (the CMS guard refuses main and cleanup/*).
 *
 * After a publish Graph needs about 90 seconds before a page answers. Do not poll: check once, then yarn cms:e2e.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

import { ROOT, assertSiteContext, c, createCms, fatal, graphQuery, normKey, parseArgs, pool, siteBanner, sleep } from './lib/cms-api.mjs';
import { assetKeyMap, parseAssetsSpec } from './lib/assets-core.mjs';
import { isInsideSite, publishVersion, siteKeys, versionsOf, versionsWhen } from './lib/cms-content.mjs';
import {
  buildPage,
  decidePage,
  hashPage,
  makeContext,
  missingDefinitions,
  normRoute,
  orderPages,
  pageKey,
  parentOf,
  parsePageSpec,
  parseState,
  serialiseState,
  specFromVersion,
  stateKey,
} from './lib/pages-core.mjs';

const args = parseArgs();
const DRY = Boolean(args.dry);
const FORCE = Boolean(args.force);
const PULL = args.pull !== undefined;
const SHOULD_PUBLISH = !args['no-publish'];
const JSON_MODE = Boolean(args.json);
const LOCALE = process.env.OPTIMIZELY_DEFAULT_LOCALE || 'en';
const PAGES_DIR = resolve(ROOT, typeof args.dir === 'string' ? args.dir : 'site/pages');
const STATE_FILE = join(PAGES_DIR, '.cms-state.json');
const out = (...a) => {
  if (!JSON_MODE) console.log(...a);
};

const icon = { create: c.green('+'), 'add-locale': c.green('+'), update: c.yellow('~'), 'update-draft': c.yellow('~'), publish: c.cyan('^'), unchanged: c.dim('='), refuse: c.red('!'), failed: c.red('x') };
const shown = (route) => (route === '' ? '/' : route);

/** A plan row as the JSON report shows it: without the spec objects and the CMS answers behind it. */
function forReport(row) {
  const copy = { ...row };
  delete copy.entry;
  delete copy.existing;
  return copy;
}

// ── Reading ─────────────────────────────────────────────────────────────────────────────────────────────

function readState() {
  return existsSync(STATE_FILE) ? parseState(readFileSync(STATE_FILE, 'utf8')) : parseState('');
}
function saveState(state) {
  mkdirSync(PAGES_DIR, { recursive: true });
  writeFileSync(STATE_FILE, serialiseState(state));
}

function loadAssetKeys(assetsRoot) {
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

function loadSpecs({ ignoreFilter = false } = {}) {
  const problems = [];
  const specs = [];
  const files = existsSync(PAGES_DIR) ? readdirSync(PAGES_DIR).filter((f) => f.endsWith('.json') && !f.startsWith('.')).sort() : [];
  if (!files.length) problems.push(`no page specs in ${PAGES_DIR} (a spec is site/pages/<name>.json)`);
  for (const file of files) {
    let raw;
    try {
      raw = JSON.parse(readFileSync(join(PAGES_DIR, file), 'utf8'));
    } catch (err) {
      problems.push(`${file}: not valid JSON (${err instanceof Error ? err.message : err})`);
      continue;
    }
    const parsed = parsePageSpec(raw, LOCALE);
    problems.push(...parsed.problems.map((p) => `${file}: ${p}`));
    if (parsed.spec) specs.push({ ...parsed.spec, file });
  }
  const seen = new Map();
  for (const s of specs) {
    const id = stateKey(s.route, s.locale);
    if (seen.has(id)) problems.push(`${s.file}: the same page and language as ${seen.get(id)} (${shown(s.route)} [${s.locale}])`);
    else seen.set(id, s.file);
  }
  const wanted = ignoreFilter ? [] : args._.map(String);
  const chosen = wanted.length ? specs.filter((s) => wanted.some((w) => w === basename(s.file, '.json') || w === s.file || normRoute(w) === s.route)) : specs;
  if (wanted.length && !chosen.length) problems.push(`nothing matches ${wanted.join(', ')}`);
  return { problems, specs: chosen };
}

/** Fetches the content types and display templates the specs refer to (and the item types inside them). */
async function loadDefinitions(cms, specs) {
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

// ── Push ────────────────────────────────────────────────────────────────────────────────────────────────

async function exists(cms, key, cache) {
  if (!cache.has(key)) cache.set(key, cms.get(`/v1/content/${key}`, { allow: [404] }).then((r) => (r.status === 404 ? null : r.data)));
  return cache.get(key);
}

async function push(cms, site, keys) {
  const state = readState();
  const loaded = loadSpecs();
  const problems = [...loaded.problems];
  const warnings = [];
  const specs = orderPages(loaded.specs);
  const assets = loadAssetKeys(keys.assets);
  const defs = await loadDefinitions(cms, specs);
  const routeKeys = Object.fromEntries(specs.filter((s) => s.key).map((s) => [s.route, s.key]));
  const keyOfRoute = (route) => routeKeys[route] ?? pageKey(keys.start, route);
  const base = makeContext({ ...defs, assets: assets.keys, startKey: keys.start, knownRoutes: new Set(specs.map((s) => s.route)), routeKeys });

  const entries = specs.map((spec) => {
    const built = buildPage(spec, base);
    problems.push(...built.problems.map((p) => `${spec.file}: ${p}`));
    warnings.push(...built.warnings.map((w) => `${spec.file}: ${w}`));
    return { spec, page: built.page, hash: built.problems.length ? null : hashPage(built.page) };
  });

  out(c.bold(`\ncms:pages - ${entries.length} page(s) from ${PAGES_DIR.replace(`${ROOT}\\`, '').replace(`${ROOT}/`, '')}${DRY ? c.yellow('  [DRY RUN - no writes]') : ''}`));
  out(siteBanner(site));

  // What the CMS already has: images, pages we link to, parents, the pages themselves.
  const seen = new Map();
  const missingOk = DRY ? warnings : problems; // not created yet is expected in a dry run before cms:assets
  const batchKeys = new Set(entries.map((e) => e.page.key));
  const refsChecked = new Set();
  for (const e of entries) {
    for (const id of e.page.assetRefs) {
      const key = assets.keys[id];
      if (refsChecked.has(key)) continue;
      refsChecked.add(key);
      if (!(await exists(cms, key, seen))) missingOk.push(`asset:${id} is not in the CMS yet: run yarn cms:assets${DRY ? ' before the real run' : ''}`);
    }
    for (const route of e.page.pageRefs) {
      const key = keyOfRoute(route);
      if (route === '' || batchKeys.has(key) || refsChecked.has(key)) continue;
      refsChecked.add(key);
      if (!(await exists(cms, key, seen))) problems.push(`${e.spec.file}: page:${route} is not in the CMS and not in this run`);
    }
  }

  const plan = [];
  for (const e of entries) {
    const row = { route: e.spec.route, locale: e.spec.locale, key: e.page.key, file: e.spec.file, sections: e.page.composition.nodes.length, entry: e };
    plan.push(row);
    if (!e.hash) {
      row.action = 'invalid';
      continue;
    }
    const meta = await exists(cms, e.page.key, seen);
    if (meta) {
      if (meta.contentType !== 'BlankExperience') problems.push(`${e.spec.file}: ${e.page.key} is a ${meta.contentType}, not a BlankExperience`);
      else if (!(await isInsideSite(cms, e.page.key, keys.start))) problems.push(`${e.spec.file}: ${e.page.key} is not below this site's start page: cms:pages never touches pages of another site`);
    } else {
      const parent = parentOf(e.spec, keys.start, keyOfRoute);
      if (parent && parent.key !== keys.start && !batchKeys.has(parent.key)) {
        const parentMeta = await exists(cms, parent.key, seen);
        if (!parentMeta) missingOk.push(`${e.spec.file}: the parent page ${parent.route === null ? parent.key : `"${parent.route}"`} is not in the CMS and not in this run`);
        else if (!(await isInsideSite(cms, parent.key, keys.start))) problems.push(`${e.spec.file}: the parent ${parent.key} is not below this site's start page`);
      }
      row.parent = parent;
    }
    const existing = meta ? await versionsOf(cms, e.page.key, e.spec.locale) : null;
    const recorded = state.pages[stateKey(e.spec.route, e.spec.locale)];
    const decision = decidePage({ existing, recorded: recorded?.key === e.page.key ? recorded : null, hash: e.hash, force: FORCE, shouldPublish: SHOULD_PUBLISH });
    Object.assign(row, decision, { existing });
  }

  for (const row of plan) {
    const mark = icon[row.action] ?? c.red('x');
    out(`  ${mark} ${shown(row.route).padEnd(26)} ${`[${row.locale}]`.padEnd(6)} ${String(row.action ?? 'invalid').padEnd(12)} ${c.dim(`${row.sections} section(s)${row.reason ? ` - ${row.reason}` : ''}`)}`);
  }
  if (warnings.length) {
    out(c.yellow(`\n${warnings.length} warning(s):`));
    [...new Set(warnings)].slice(0, 25).forEach((w) => out(`  ${c.yellow('!')} ${w}`));
  }
  const refused = plan.filter((r) => r.action === 'refuse');
  if (problems.length) {
    out(c.red(`\n${problems.length} problem(s) - nothing was written:`));
    [...new Set(problems)].slice(0, 40).forEach((p) => out(`  ${c.red('x')} ${p}`));
    process.exitCode = 1;
    if (JSON_MODE) console.log(JSON.stringify({ problems, warnings }, null, 2));
    return;
  }

  const todo = plan.filter((r) => ['create', 'add-locale', 'update', 'update-draft', 'publish'].includes(r.action));
  const count = (a) => plan.filter((r) => r.action === a).length;
  const summary = `${count('create') + count('add-locale')} to create · ${count('update') + count('update-draft')} to update · ${count('publish')} to publish · ${count('unchanged')} unchanged · ${refused.length} refused`;
  if (refused.length) process.exitCode = 1;
  if (DRY) {
    out(`\n  ${summary}\n  Dry run only: run without --dry to write.${refused.length ? ' Refused pages are skipped; see the reasons above.' : ''}\n`);
    if (JSON_MODE) console.log(JSON.stringify({ dry: true, pages: plan.map(forReport), warnings }, null, 2));
    return;
  }

  // Write, parents first. One page at a time: later pages may link to earlier ones.
  const done = [];
  const failed = [];
  for (const row of todo) {
    const { spec, page } = row.entry;
    try {
      const result = await writePage(cms, row, keys);
      state.pages[stateKey(page.route, page.locale)] = { key: page.key, route: shown(page.route), locale: page.locale, hash: row.entry.hash, ...result.record };
      saveState(state);
      row.version = result.version;
      row.done = true;
      done.push(row);
      out(`  ${icon[row.action]} ${shown(page.route).padEnd(26)} ${result.message}`);
    } catch (err) {
      row.action = 'failed';
      row.reason = err instanceof Error ? err.message : String(err);
      failed.push(row);
      out(`  ${icon.failed} ${shown(spec.route).padEnd(26)} FAILED: ${row.reason}`);
    }
  }
  out(`\n  ${done.length} written · ${count('unchanged')} unchanged · ${refused.length} refused · ${failed.length} failed`);
  const base_ = (process.env.DEPLOYED_URL || '').replace(/\/$/, '');
  if (base_) for (const row of done) out(c.dim(`    ${base_}${row.route === '' ? '/' : `/${row.route}/`}  (v${row.version})`));

  const published = SHOULD_PUBLISH ? done : [];
  if (published.length && args.wait !== undefined && !failed.length) await waitAndCheck(published);
  else if (published.length) out(c.dim('\n  Graph needs about 90 seconds after a publish. Wait once, then: yarn cms:e2e --wait 120 --no-refs  (do not poll in a loop).'));

  if (JSON_MODE) console.log(JSON.stringify({ pages: plan.map(forReport), warnings, failed: failed.map((f) => f.route) }, null, 2));
  if (failed.length) process.exitCode = 1;
}

/** Creates or updates one page and publishes it; returns what to remember about it. */
async function writePage(cms, row, keys) {
  const { spec, page } = row.entry;
  const before = Number(row.existing?.latest?.version ?? 0);
  const body = {
    displayName: page.displayName ?? row.existing?.latest?.displayName ?? shown(page.route),
    ...(page.routeSegment ? { routeSegment: page.routeSegment } : {}),
    properties: page.properties,
    composition: page.composition,
  };
  let target;
  if (row.action === 'create') {
    const parent = row.parent?.key ?? keys.start;
    await cms.post('/v1/content', { key: page.key, contentType: 'BlankExperience', container: parent, initialVersion: { ...body, locale: spec.locale } });
  } else if (row.action === 'update' || row.action === 'add-locale') {
    await cms.post(`/v1/content/${page.key}/versions`, { ...body, locale: spec.locale });
  } else if (row.action === 'update-draft') {
    await cms.patch(`/v1/content/${page.key}/versions/${row.existing.latest.version}`, body);
    target = row.existing.latest.version;
  } else if (row.action === 'publish') {
    target = row.existing.latest.version;
  }
  if (!target) {
    const v = await versionsWhen(cms, page.key, spec.locale, (x) => Boolean(x?.latest) && Number(x.latest.version) > before);
    target = v?.latest && Number(v.latest.version) > before ? v.latest.version : null;
    if (!target) throw new Error('written, but no new version was found');
  }
  if (SHOULD_PUBLISH) await publishVersion(cms, page.key, target);

  // Read it back from the versions list (the same source later runs compare with).
  const after = await versionsWhen(
    cms,
    page.key,
    spec.locale,
    (x) => String(x?.latest?.version) === String(target) && (!SHOULD_PUBLISH || x.latest.status === 'published'),
  );
  const stored = after?.latest;
  if (!stored || String(stored.version) !== String(target)) throw new Error(`version ${target} was written but could not be read back`);
  if (SHOULD_PUBLISH && stored.status !== 'published') throw new Error(`version ${target} is ${stored.status}, not published`);
  const nodes = stored.composition?.nodes ?? [];
  const planned = page.composition.nodes.map((n) => n.displaySettings?.displayTemplate ?? null);
  const got = nodes.map((n) => n.displaySettings?.displayTemplate ?? null);
  if (nodes.length !== planned.length || JSON.stringify(planned) !== JSON.stringify(got)) {
    throw new Error(`read-back differs: expected ${planned.length} section(s) [${planned.join(', ')}], found ${nodes.length} [${got.join(', ')}]`);
  }
  return {
    version: stored.version,
    message: `${{ create: 'created', 'add-locale': 'language added', update: 'updated', 'update-draft': 'draft updated', publish: 'published' }[row.action]}${SHOULD_PUBLISH ? ' and published' : ' (draft)'} v${stored.version}, ${nodes.length} section(s)`,
    record: { version: stored.version, lastModified: stored.lastModified, published: stored.status === 'published' },
  };
}

/** Wait once for Graph's indexing delay, then check every page's new version is the one Graph serves. */
async function waitAndCheck(rows) {
  const seconds = typeof args.wait === 'string' && Number(args.wait) > 0 ? Number(args.wait) : 90;
  out(c.dim(`\n  Waiting ${seconds} s once for Graph to index the new versions...`));
  await sleep(seconds * 1000);
  const keys = rows.map((r) => r.entry.page.key);
  const data = await graphQuery(
    'query($keys:[String!]){ _Content(where:{_metadata:{key:{in:$keys}}}, limit: 100){ items{ _metadata{ key version locale status } } } }',
    { keys },
  );
  const items = data._Content.items;
  let bad = 0;
  for (const r of rows) {
    const hit = items.find((i) => normKey(i._metadata.key) === r.entry.page.key && i._metadata.locale === r.locale);
    const ok = hit && String(hit._metadata.version) === String(r.version);
    if (!ok) bad++;
    out(`  ${ok ? c.green('v') : c.yellow('!')} ${shown(r.route).padEnd(26)} ${ok ? `Graph serves v${r.version}` : `Graph has ${hit ? `v${hit._metadata.version}` : 'nothing'}, expected v${r.version}: wait a little, check again once (do not poll); if it stays, publish the page again`}`);
  }
  if (bad) process.exitCode = 1;
  else out(c.dim('  Next: yarn cms:e2e --wait 120 --no-refs  (renders every published page on the local dev server)'));
}

// ── Pull ────────────────────────────────────────────────────────────────────────────────────────────────

async function routeOfKey(cms, key, keys, locale) {
  const segments = [];
  let current = key;
  for (let depth = 0; depth < 8; depth++) {
    if (current === keys.start) return segments.reverse().join('/');
    const meta = await cms.get(`/v1/content/${current}`, { allow: [404] });
    if (meta.status === 404) return null;
    const v = await versionsOf(cms, current, locale);
    const seg = v?.latest?.routeSegment;
    if (!seg) return null;
    segments.push(seg);
    current = normKey(meta.data.container);
  }
  return null;
}

/** The page at a route below the start page, found by walking the children and matching route segments (editors' pages have random keys). */
async function keyOfRoute(cms, route, keys, locale) {
  let current = keys.start;
  for (const segment of route.split('/').filter(Boolean)) {
    const kids = await cms.listAll(`/v1/content/${current}/items`);
    const hits = await pool(kids, 6, async (kid) => {
      const v = await versionsOf(cms, normKey(kid.key), locale);
      return v?.latest?.routeSegment === segment ? normKey(kid.key) : null;
    });
    current = hits.find(Boolean);
    if (!current) return null;
  }
  return current;
}

async function pull(cms, keys) {
  const target = typeof args.pull === 'string' ? args.pull : args._[0];
  if (!target) throw new Error('Usage: yarn cms:pages --pull <route or 32-hex key>   (/ is the start page)');
  const locale = typeof args.locale === 'string' ? args.locale : LOCALE;
  const asKey = /^[0-9a-f]{32}$/i.test(normKey(target)) ? normKey(target) : null;
  const wantedRoute = asKey ? null : normRoute(target);
  if (!asKey && wantedRoute === null) throw new Error(`"${target}" is neither a route nor a 32-hex key`);

  const key = asKey ?? (await keyOfRoute(cms, wantedRoute, keys, locale));
  if (!key) throw new Error(`no page at "${shown(wantedRoute)}" below this site's start page in "${locale}"`);
  if (!(await isInsideSite(cms, key, keys.start))) throw new Error(`${key} is not below this site's start page (or does not exist): cms:pages only reads this site's pages`);
  const route = wantedRoute ?? (await routeOfKey(cms, key, keys, locale));
  if (route === null) throw new Error('could not work out the route of that page: it has no route segment on its way up to the start page');

  const versions = await versionsOf(cms, key, locale);
  const version = versions?.published ?? versions?.latest;
  if (!version) throw new Error(`the page has no version in "${locale}"`);
  out(c.bold(`\ncms:pages --pull ${shown(route)} [${locale}]`) + c.dim(`  v${version.version} (${version.status})`));
  if (versions.latest && versions.published && versions.latest.version !== versions.published.version) {
    out(c.yellow(`  ! there is a newer ${versions.latest.status} v${versions.latest.version}; pulling the published v${version.version}`));
  }

  // Blocks an editor saved are separate content items the page points at.
  const resolved = new Map();
  for (const node of version.composition?.nodes ?? []) {
    const ref = node.component?.reference;
    if (!ref) continue;
    const refKey = String(ref).replace(/^cms:\/\/content\//, '').toLowerCase();
    const v = await versionsOf(cms, refKey, locale);
    const item = v?.published ?? v?.latest;
    if (item) resolved.set(refKey, { contentType: item.contentType, properties: item.properties ?? {} });
  }

  // Keys back to names: images of site/assets.json and pages of site/pages.
  const assets = loadAssetKeys(keys.assets);
  const routes = { [keys.start]: '', [key]: route };
  for (const s of loadSpecs({ ignoreFilter: true }).specs) routes[pageKey(keys.start, s.route)] = s.route;
  const derivedKey = pageKey(keys.start, route);
  const { spec, unsupported } = specFromVersion({ version: { ...version, locale }, route, key, derivedKey, resolved, maps: { assetIds: assets.ids, routes } });
  if (unsupported.length) {
    out(c.red('\n  This page cannot be written as a spec without losing something:'));
    unsupported.forEach((u) => out(`   ${c.red('x')} ${u}`));
    out('  cms:pages builds pages from top-level sections only. Leave this page to the editors.');
    process.exitCode = 1;
    return;
  }

  const slug = route === '' ? 'home' : route.replaceAll('/', '-');
  const name = typeof args.out === 'string' ? args.out.replace(/\.json$/, '') : `${slug}${locale === LOCALE ? '' : `.${locale}`}`;
  const file = join(PAGES_DIR, `${name}.json`);
  if (existsSync(file) && !FORCE) throw new Error(`${file.replace(`${ROOT}\\`, '')} exists. Use --force to overwrite it with what is in the CMS, or --out <name> for another file.`);
  mkdirSync(PAGES_DIR, { recursive: true });
  writeFileSync(file, JSON.stringify(spec, null, 2) + '\n');
  out(`  ${c.green('v')} wrote ${file.replace(`${ROOT}\\`, '')}  (${spec.sections.length} section(s))`);

  // Remember what we pulled, so the next push sees "unchanged" until the file is edited.
  const parsed = parsePageSpec(spec, LOCALE);
  const defs = await loadDefinitions(cms, parsed.spec ? [parsed.spec] : []);
  const built = parsed.spec ? buildPage(parsed.spec, makeContext({ ...defs, assets: assets.keys, startKey: keys.start, knownRoutes: new Set(Object.values(routes)), routeKeys: { [route]: key } })) : null;
  if (built && !built.problems.length) {
    const state = readState();
    state.pages[stateKey(route, locale)] = { key, route: shown(route), locale, hash: hashPage(built.page), version: version.version, lastModified: version.lastModified, published: version.status === 'published' };
    saveState(state);
    out(c.dim('  recorded as the last known state: yarn cms:pages --dry now says "unchanged" until you edit the file.'));
  } else {
    out(c.yellow('  ! the pulled spec does not pass the checks, so it is not recorded as in sync:'));
    [...(parsed.problems ?? []), ...(built?.problems ?? [])].slice(0, 10).forEach((p) => out(`    ${p}`));
  }
}

async function main() {
  const site = assertSiteContext({ write: !DRY && !PULL, quiet: JSON_MODE });
  const keys = siteKeys();
  const cms = createCms();
  if (PULL) return pull(cms, keys);
  return push(cms, site, keys);
}

main().catch((err) => fatal('cms:pages', err));
