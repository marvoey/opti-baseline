/**
 * cms:share runner: turns the core blocks placed on one experience page into shared blocks and points the page at
 * them. The command is scripts/cms-share.ts, which passes in the core block keys (the Std* blocks of
 * cms/stdRegistry.ts); the decisions are in scripts/lib/share-core.mjs.
 *
 * Order, so a failure never leaves the page pointing at something that is not there:
 *   1. checks (this site, an experience page, published with no newer draft, the spec in sync), nothing written
 *   2. the folders, then each shared block: created (or a new version), published, read back
 *   3. a new version of the page with those sections pointing at their shared blocks, published, read back
 *   4. the page's spec in site/pages (when it has one) gets "shared" on those sections, and .cms-state.json records
 *      the page and the blocks, so yarn cms:pages --dry says "unchanged" afterwards
 * Running it again is safe: keys are derived, sections that are already shared are left alone.
 *
 * Plain Node (>= 22), ESM. Tooling only: never import this from app/, cms/ or lib/.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { ROOT, assertSiteContext, c, createCms, fatal, normKey, parseArgs, siteBanner } from './cms-api.mjs';
import { ensureFolder, isInsideSite, publishVersion, siteKeys, versionsOf, versionsWhen } from './cms-content.mjs';
import { blockStateKey, buildPage, hashBlock, hashPage, makeContext, pageKey, parsePageSpec, stateKey } from './pages-core.mjs';
import { loadAssetKeys, loadDefinitions, loadPageSpecs, readPagesState, savePagesState } from './pages-io.mjs';
import { SHARED_FOLDER, markShared, planShare, publishedProblem, shareComposition, sharedFolderKeys, specMatchesNodes, specSyncProblem } from './share-core.mjs';

const USAGE = 'Usage: yarn cms:share <page id> [--dry] [--locale <code>]   (the page id is its content key: 32 hex characters, dashes allowed)';
const shown = (route) => (route === '' ? '/' : route);

/** @param {{ coreBlocks: Set<string> }} options */
export async function runShare({ coreBlocks }) {
  try {
    await main(coreBlocks);
  } catch (err) {
    fatal('cms:share', err);
  }
}

async function main(coreBlocks) {
  const args = parseArgs();
  const DRY = Boolean(args.dry);
  const DEFAULT_LOCALE = process.env.OPTIMIZELY_DEFAULT_LOCALE || 'en';
  const LOCALE = typeof args.locale === 'string' ? args.locale : DEFAULT_LOCALE;
  const PAGES_DIR = resolve(ROOT, 'site/pages');
  const STATE_FILE = join(PAGES_DIR, '.cms-state.json');
  const target = args._[0] !== undefined ? normKey(args._[0]) : '';
  if (!/^[0-9a-f]{32}$/.test(target)) throw new Error(USAGE);

  const site = assertSiteContext({ write: !DRY });
  const keys = siteKeys();
  const cms = createCms();

  // ── 1. Checks ───────────────────────────────────────────────────────────────────────────────────────────────
  const meta = await cms.get(`/v1/content/${target}`, { allow: [404] });
  if (meta.status === 404) throw new Error(`there is no content item ${target}`);
  if (meta.data.contentType !== 'BlankExperience') throw new Error(`${target} is a ${meta.data.contentType}, not an experience page (BlankExperience)`);
  if (!(await isInsideSite(cms, target, keys.start))) throw new Error(`${target} is not below this site's start page: cms:share only touches this site's pages`);
  const versions = await versionsOf(cms, target, LOCALE);
  const notReady = publishedProblem(versions, LOCALE);
  if (notReady) throw new Error(notReady);
  const published = versions.published;
  const pageName = published.displayName || target;

  console.log(c.bold(`\ncms:share "${pageName}" ${target} [${LOCALE}]`) + c.dim(`  v${published.version}`) + (DRY ? c.yellow('  [DRY RUN - no writes]') : ''));
  console.log(siteBanner(site));

  // The page's spec, if it has one: it must agree with the CMS before it is changed.
  const loaded = loadPageSpecs({ dir: PAGES_DIR, locale: DEFAULT_LOCALE });
  const routeKeys = Object.fromEntries(loaded.specs.filter((s) => s.key).map((s) => [s.route, s.key]));
  const spec = loaded.specs.find((s) => (s.key ?? pageKey(keys.start, s.route)) === target && s.locale === LOCALE) ?? null;
  const unreadable = loaded.problems.filter((p) => !p.startsWith('no page specs'));
  if (!spec && unreadable.length) {
    throw new Error(`site/pages has specs that do not parse, so it is not clear whether one describes this page: ${unreadable.slice(0, 3).join('; ')}`);
  }
  let ctx = null;
  let built = null;
  const state = readPagesState(STATE_FILE);
  if (spec) {
    const defs = await loadDefinitions(cms, [spec]);
    ctx = makeContext({ ...defs, assets: loadAssetKeys(keys.assets).keys, startKey: keys.start, knownRoutes: new Set(loaded.specs.map((s) => s.route)), routeKeys });
    built = buildPage(spec, ctx);
    if (built.problems.length) throw new Error(`site/pages/${spec.file} does not pass the checks (yarn cms:pages --dry says why): ${built.problems[0]}`);
    const recorded = state.pages[stateKey(spec.route, spec.locale)];
    const outOfSync = specSyncProblem({ recorded: recorded?.key === target ? recorded : null, published, hash: hashPage(built.page), file: `site/pages/${spec.file}`, route: spec.route });
    if (outOfSync) throw new Error(outOfSync);
    const mismatch = specMatchesNodes(spec, published.composition?.nodes);
    if (mismatch) throw new Error(`site/pages/${spec.file} does not match the page: ${mismatch}. Run yarn cms:pages --pull ${shown(spec.route)} --force first`);
  }

  // What converts, and what each shared block is.
  const plan = planShare({ nodes: published.composition?.nodes, coreBlocks, pageKey: target, pageName });
  const folders = sharedFolderKeys(keys.assets, target);
  for (const item of plan.convert) {
    // From the spec when there is one, so the block holds exactly what cms:pages would write.
    if (built) item.properties = built.page.composition.nodes[item.index].component.properties;
    const existing = await cms.get(`/v1/content/${item.key}`, { allow: [404] });
    if (existing.status === 404) {
      item.mode = 'create';
      continue;
    }
    // Left by an earlier run that stopped before the page was written: reuse it.
    if (existing.data.contentType !== item.type) throw new Error(`${item.key} exists but is a ${existing.data.contentType}, not a ${item.type}`);
    if (!(await isInsideSite(cms, item.key, keys.assets))) throw new Error(`${item.key} exists but is not in this site's asset folder`);
    const v = await versionsOf(cms, item.key, LOCALE);
    item.mode = v?.latest ? 'new version' : 'add language';
    item.before = Number(v?.latest?.version ?? 0);
  }

  for (const item of plan.convert) {
    console.log(`  ${c.green('+')} ${item.sectionName.padEnd(26)} ${item.type.padEnd(15)} ${c.dim(`-> shared block "${item.name}" ${item.key} (${item.mode})`)}`);
  }
  for (const s of plan.skipped) console.log(`  ${c.dim('=')} ${String(s.name).padEnd(26)} ${c.dim(`stays: ${s.reason}`)}`);
  console.log(c.dim(`  folder "${SHARED_FOLDER}/${pageName}" -> ${folders.page}`));
  if (spec) console.log(c.dim(`  site/pages/${spec.file}: in sync; the shared sections get "shared" and .cms-state.json records the blocks`));
  else console.log(c.yellow(`  ! no spec in site/pages for this page: afterwards, yarn cms:pages --pull ${target} writes one`));
  const others = (meta.data.locales ?? []).filter((l) => l !== LOCALE);
  if (others.length) console.log(c.yellow(`  ! the page also has ${others.join(', ')}: those versions keep their inline blocks (run again with --locale <code>)`));

  if (!plan.convert.length) {
    console.log(c.dim('\n  Nothing to share: no core block is placed inline on this page.\n'));
    return;
  }
  if (DRY) {
    console.log(`\n  ${plan.convert.length} section(s) to share, ${plan.skipped.length} left as they are. Dry run only: run without --dry to write.\n`);
    return;
  }

  // ── 2. Folders and shared blocks ────────────────────────────────────────────────────────────────────────────
  await ensureFolder(cms, { key: folders.root, parent: keys.assets, name: SHARED_FOLDER });
  await ensureFolder(cms, { key: folders.page, parent: folders.root, name: pageName });
  for (const item of plan.convert) {
    const body = { displayName: item.name, properties: item.properties };
    if (item.mode === 'create') {
      await cms.post('/v1/content', { key: item.key, contentType: item.type, container: folders.page, initialVersion: { ...body, locale: LOCALE } });
    } else {
      await cms.post(`/v1/content/${item.key}/versions`, { ...body, locale: LOCALE });
    }
    const before = item.before ?? 0;
    const v = await versionsWhen(cms, item.key, LOCALE, (x) => Boolean(x?.latest) && Number(x.latest.version) > before);
    if (!v?.latest || Number(v.latest.version) <= before) throw new Error(`shared block ${item.key} was written, but no new version was found. The page is unchanged; run the command again`);
    await publishVersion(cms, item.key, v.latest.version);
    const after = await versionsWhen(cms, item.key, LOCALE, (x) => String(x?.latest?.version) === String(v.latest.version) && x.latest.status === 'published');
    if (after?.latest?.status !== 'published') throw new Error(`shared block ${item.key} v${v.latest.version} is not published. The page is unchanged; run the command again`);
    item.version = after.latest.version;
    item.lastModified = after.latest.lastModified;
    console.log(`  ${c.green('v')} ${item.sectionName.padEnd(26)} shared block ${item.mode === 'create' ? 'created' : 'updated'} and published v${item.version}`);
  }

  // ── 3. The page ─────────────────────────────────────────────────────────────────────────────────────────────
  const composition = shareComposition(published.composition, plan.convert);
  const before = Number(versions.latest.version);
  await cms.post(`/v1/content/${target}/versions`, {
    displayName: published.displayName,
    ...(published.routeSegment ? { routeSegment: published.routeSegment } : {}),
    properties: published.properties ?? {},
    composition,
    locale: LOCALE,
  });
  const v = await versionsWhen(cms, target, LOCALE, (x) => Boolean(x?.latest) && Number(x.latest.version) > before);
  if (!v?.latest || Number(v.latest.version) <= before) throw new Error('the page was written, but no new version was found: check it in the CMS (the shared blocks exist; running again reuses them)');
  await publishVersion(cms, target, v.latest.version);
  const after = await versionsWhen(cms, target, LOCALE, (x) => String(x?.latest?.version) === String(v.latest.version) && x.latest.status === 'published');
  const stored = after?.latest;
  if (stored?.status !== 'published') throw new Error(`page v${v.latest.version} is not published: check it in the CMS`);
  const storedNodes = stored.composition?.nodes ?? [];
  for (const item of plan.convert) {
    const ref = String(storedNodes[item.index]?.component?.reference ?? '').replace(/^cms:\/\/content\//, '').toLowerCase();
    if (ref !== item.key) throw new Error(`read-back: section ${item.index + 1} "${item.sectionName}" of v${stored.version} does not point at ${item.key}`);
  }
  console.log(`  ${c.green('v')} ${'page'.padEnd(26)} v${stored.version} published: ${plan.convert.length} section(s) now point at shared blocks`);

  // ── 4. The spec and the state ───────────────────────────────────────────────────────────────────────────────
  if (spec) {
    const file = join(PAGES_DIR, spec.file);
    const updated = markShared(JSON.parse(readFileSync(file, 'utf8')), plan.convert);
    writeFileSync(file, JSON.stringify(updated, null, 2) + '\n');
    const reparsed = parsePageSpec(updated, DEFAULT_LOCALE);
    const rebuilt = reparsed.spec ? buildPage(reparsed.spec, ctx) : null;
    if (!rebuilt || rebuilt.problems.length) {
      console.log(c.yellow(`  ! site/pages/${spec.file} was updated but does not pass the checks, so it is not recorded: ${[...reparsed.problems, ...(rebuilt?.problems ?? [])][0]}`));
    } else {
      state.pages[stateKey(spec.route, spec.locale)] = { key: target, route: shown(spec.route), locale: spec.locale, hash: hashPage(rebuilt.page), version: stored.version, lastModified: stored.lastModified, published: true };
      for (const block of rebuilt.page.blocks) {
        const item = plan.convert.find((x) => x.key === block.key);
        if (item) state.blocks[blockStateKey(block.key, LOCALE)] = { key: block.key, locale: LOCALE, page: shown(spec.route), section: block.section, hash: hashBlock(block), version: item.version, lastModified: item.lastModified, published: true };
      }
      savePagesState(PAGES_DIR, STATE_FILE, state);
      console.log(`  ${c.green('v')} ${`site/pages/${spec.file}`.padEnd(26)} ${plan.convert.length} section(s) marked "shared"; .cms-state.json updated (yarn cms:pages --dry: unchanged)`);
    }
  }
  console.log(c.dim('\n  Graph needs about 90 seconds after a publish. Wait once, then: yarn cms:e2e --wait 120 --no-refs  (do not poll in a loop).\n'));
}
