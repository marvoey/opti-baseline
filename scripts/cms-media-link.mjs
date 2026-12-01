/**
 * cms:media:link — point the ULI content at its CMS media.
 *
 * After cms:media has uploaded the images, every block that has a legacy image URL property still holds
 * the old uli.org / Azure URL. This script sets the matching media reference next to it:
 *
 *     <Name> (url, deprecated)  ->  <Name>Media  = cms://content/<media key>
 *
 * for the 7 legacy names Image, BannerImage, BackgroundImage, DesktopImage, MobileImage, PrimaryImage and
 * SecondaryImage, wherever they occur in the composition of a page (nested array items included) and on the
 * shared [ULI] Event blocks. The legacy URL is left in place as the fallback.
 *
 * Targets: the site start page and its BlankExperience children, plus every item in the "ULI Events (demo)"
 * folder. Idempotent: a property that already holds the right reference is not touched, and a page or block
 * with nothing to change gets no new version.
 *
 * Writes: a new draft version per changed item (or the open draft, if there is one), then publishes it.
 *
 * Usage
 *   node --env-file=.env scripts/cms-media-link.mjs --dry     list every change, write nothing
 *   node --env-file=.env scripts/cms-media-link.mjs           apply + publish
 *   --no-publish   leave the new versions as drafts
 *   --only pages|events
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ROOT, assertSiteContext, c, createCms, deterministicKey, fatal, finish, normKey, parseArgs, siteBanner, sleep } from './lib/cms-api.mjs';

const args = parseArgs();
const DRY = Boolean(args.dry);
const PUBLISH = !args['no-publish'];
const LOCALE = process.env.OPTIMIZELY_DEFAULT_LOCALE || 'en';
const LEGACY = ['Image', 'BannerImage', 'BackgroundImage', 'DesktopImage', 'MobileImage', 'PrimaryImage', 'SecondaryImage'];

const map = JSON.parse(readFileSync(join(ROOT, 'scripts/specs/uli-media-map.json'), 'utf8')).images;

/** Set <Name>Media on every `properties` object that has a known legacy URL. Returns the list of changes. */
function link(root) {
  const changes = [];
  const apply = (props, where) => {
    for (const name of LEGACY) {
      const url = props[name]?.value;
      const hit = typeof url === 'string' ? map[url] : null;
      if (!hit) continue;
      const target = `cms://content/${hit.key}`;
      if (props[`${name}Media`]?.value === target) continue;
      props[`${name}Media`] = { value: target };
      changes.push({ where, name, file: hit.name });
    }
  };
  const walk = (node, where) => {
    if (Array.isArray(node)) return node.forEach((n, i) => walk(n, `${where}[${i}]`));
    if (!node || typeof node !== 'object') return;
    if (node.properties && typeof node.properties === 'object') {
      const label = node.component?.contentType ?? node.contentType ?? where;
      apply(node.properties, label);
    }
    for (const [k, v] of Object.entries(node)) walk(v, `${where}.${k}`);
  };
  walk(root, '');
  return changes;
}

async function main() {
  const ctx = assertSiteContext({ write: !DRY });
  const cms = createCms();
  console.log(c.bold(`\ncms:media:link — ${DRY ? 'DRY RUN, no writes' : 'LIVE'}`));
  console.log(siteBanner(ctx) + '\n');

  const versionRows = async (key) => ((await cms.get(`/v1/content/${key}/versions`, { query: { pageSize: 50 }, allow: [404] })).data?.items ?? []).filter((v) => !v.locale || v.locale === LOCALE);
  const newest = (rows) => [...rows].sort((a, b) => Number(b.version) - Number(a.version))[0];
  const waitFor = async (key, ok) => {
    for (let i = 0; i < 12; i++) { const hit = ok(await versionRows(key)); if (hit) return hit; await sleep(700 * (i + 1)); }
    throw new Error(`${key}: the expected version did not appear`);
  };

  // targets
  const start = normKey(process.env.HOME_PAGE_CONTENT_ID);
  const assets = normKey(process.env.ASSET_BASE_FOLDER_ID);
  const targets = [];
  if (args.only !== 'events') {
    targets.push({ key: start, kind: 'page' });
    for (const k of await cms.listAll(`/v1/content/${start}/items`)) if (k.contentType === 'BlankExperience') targets.push({ key: normKey(k.key), kind: 'page' });
  }
  if (args.only !== 'pages') {
    const eventsFolder = deterministicKey('folder', assets, 'ULI Events (demo)');
    for (const k of await cms.listAll(`/v1/content/${eventsFolder}/items`)) targets.push({ key: normKey(k.key), kind: 'event' });
  }
  console.log(`  ${targets.filter((t) => t.kind === 'page').length} page(s) + ${targets.filter((t) => t.kind === 'event').length} shared event block(s), ${Object.keys(map).length} media entries known\n`);

  let changedItems = 0;
  let failures = 0;
  let linked = 0;
  for (const t of targets) {
    try {
      const base = newest(await versionRows(t.key));
      if (!base) { console.log(`  ${c.yellow('!')} ${t.key.slice(0, 8)} has no ${LOCALE} version, skipped`); continue; }
      const full = (await cms.get(`/v1/content/${t.key}/versions/${base.version}`)).data;
      const body = {
        locale: full.locale ?? LOCALE,
        displayName: full.displayName,
        ...(full.routeSegment ? { routeSegment: full.routeSegment } : {}),
        properties: structuredClone(full.properties ?? {}),
        ...(full.composition ? { composition: structuredClone(full.composition) } : {}),
      };
      const changes = link(body.composition ?? { properties: body.properties });
      const label = `${t.kind === 'page' ? 'page ' : 'event'} ${full.displayName.slice(0, 58)}`;
      if (!changes.length) { console.log(`  ${c.dim('=')} ${label.padEnd(70)} ${c.dim('already linked')}`); continue; }
      linked += changes.length;
      console.log(`  ${c.cyan('~')} ${label.padEnd(70)} ${changes.length} reference(s)`);
      if (t.kind === 'page' || DRY) for (const ch of changes) console.log(c.dim(`        ${ch.where}.${ch.name}Media -> ${ch.file}`));
      if (DRY) { changedItems++; continue; }

      let version;
      if (base.status === 'draft') {
        await cms.patch(`/v1/content/${t.key}/versions/${base.version}`, body);
        version = base.version;
      } else {
        await cms.post(`/v1/content/${t.key}/versions`, body);
        version = (await waitFor(t.key, (rows) => { const n = newest(rows); return n && Number(n.version) > Number(base.version) ? n : null; })).version;
      }
      if (PUBLISH) {
        await cms.post(`/v1/content/${t.key}/versions/${version}:publish`, {});
        await waitFor(t.key, (rows) => rows.find((r) => String(r.version) === String(version) && r.status === 'published'));
      }
      console.log(`        ${c.green('✓')} v${base.version} -> v${version}${PUBLISH ? ' published' : ' (draft)'}`);
      changedItems++;
    } catch (e) {
      failures++;
      console.log(`  ${c.red('✗')} ${t.key.slice(0, 8)} ${e instanceof Error ? e.message : e}`);
    }
  }
  console.log(`\n  ${linked} reference(s) in ${changedItems} item(s) ${DRY ? 'would be set' : 'set'}; ${targets.length - changedItems - failures} already up to date${failures ? `; ${failures} FAILED` : ''}`);
  finish('cms:media:link', { failures });
}

main().catch((e) => fatal('cms:media:link', e));
