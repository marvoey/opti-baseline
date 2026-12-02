/**
 * cms:add-props — additive property update for content types that ALREADY exist in the CMS.
 *
 * cms:push only creates MISSING types; cms:align reports a property that exists in code but not in the
 * CMS as DRIFT and points at "a targeted PATCH". This is that PATCH, made safe:
 *
 *   ADDS      properties defined in code that the CMS type does not have yet        (non-breaking)
 *   UPDATES   displayName / description / sortOrder of properties that already exist (non-breaking, no data impact)
 *   REFUSES   any other difference (type, format, allowedTypes, ...): those are breaking and need a
 *             deliberate update with the breaking-change flag. They are reported, never sent.
 *   NEVER     removes a property or touches a type that is not defined in code.
 *
 * The PATCH sends EVERY property of the type in full (existing ones as the CMS returned them, plus the
 * additions), so it is safe whether the API deep-merges or replaces the properties map (same approach as
 * cms:align --fix-allowed). After writing, the type is read back and the additions are verified.
 *
 * Usage
 *   node --env-file=.env scripts/cms-add-props.mjs --only UliCommitmentsBlock [--dry]
 *   node --env-file=.env scripts/cms-add-props.mjs                      # every type that has additions
 *
 * Needs the site context (.env SITE_BRANCH matches the checked-out branch); refuses to write from main.
 */

import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { findMetaData, readFromPath } from '@optimizely/cms-cli/dist/service/utils.js';
import { mapContentToManifest } from '@optimizely/cms-cli/dist/mapper/contentToPackage.js';

import { ROOT, assertSiteContext, c, createCms, fatal, finish, ok, parseArgs, siteBanner, subsetDiff } from './lib/cms-api.mjs';

const args = parseArgs();
const DRY = Boolean(args.dry);
const only = typeof args.only === 'string' ? new Set(args.only.split(',').map((s) => s.trim()).filter(Boolean)) : null;
const META_KEYS = ['displayName', 'description', 'sortOrder'];

/** Local type definitions, loaded the same way cms:align and cms:push load them. */
async function loadLocalTypes() {
  const configFilePath = resolve(ROOT, 'optimizely.config.mjs');
  const { componentPaths } = await readFromPath(pathToFileURL(configFilePath).href);
  const realLog = console.log;
  console.log = () => {}; // the CLI prints one line per type found
  try {
    const { contentTypes } = await findMetaData(componentPaths, pathToFileURL(dirname(configFilePath)).href);
    return mapContentToManifest(contentTypes);
  } finally {
    console.log = realLog;
  }
}

const clone = (v) => JSON.parse(JSON.stringify(v ?? {}));
const omit = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

async function main() {
  const ctx = assertSiteContext({ write: !DRY, allowMain: Boolean(args['allow-main']) });
  const cms = createCms();
  console.log(c.bold(`\ncms:add-props — ${DRY ? 'DRY RUN, no writes' : 'LIVE'}`));
  console.log(siteBanner(ctx) + '\n');

  const all = await loadLocalTypes();
  const locals = only ? all.filter((t) => only.has(t.key)) : all;
  if (only) {
    const unknown = [...only].filter((k) => !all.some((t) => t.key === k));
    if (unknown.length) throw new Error(`--only references types not defined in code: ${unknown.join(', ')}`);
  }

  let failures = 0;
  let touched = 0;
  for (const local of locals) {
    const got = await cms.get(`/v1/contenttypes/${encodeURIComponent(local.key)}`, { allow: [404] });
    if (got.status === 404) {
      console.log(`  ${c.yellow('!')} ${local.key.padEnd(28)} not in the CMS yet (run cms:push)`);
      continue;
    }
    const remote = got.data;
    const lp = local.properties ?? {};
    const rp = remote.properties ?? {};

    const added = Object.keys(lp).filter((n) => !(n in rp));
    const metaChanged = [];
    const blocked = [];
    for (const n of Object.keys(lp).filter((k) => k in rp)) {
      const meta = Object.fromEntries(META_KEYS.filter((k) => lp[n][k] !== undefined && lp[n][k] !== rp[n][k]).map((k) => [k, lp[n][k]]));
      if (Object.keys(meta).length) metaChanged.push([n, meta]);
      const other = subsetDiff(omit(lp[n], META_KEYS), rp[n], n);
      if (other.length) blocked.push(...other.map((d) => `${d.path}: code ${JSON.stringify(d.want)} vs CMS ${JSON.stringify(d.have)}`));
    }

    if (!added.length && !metaChanged.length && !blocked.length) {
      if (only) console.log(`  ${ok(local.key.padEnd(28))} ${c.dim('properties already in sync')}`);
      continue;
    }
    if (only === null && !added.length && !metaChanged.length) {
      // a type with only breaking differences: report, do not act
    }

    console.log(`  ${c.cyan('~')} ${local.key}`);
    for (const n of added) console.log(`      + ${n}  (${lp[n].type}${lp[n].allowedTypes ? ` -> ${lp[n].allowedTypes.join('|')}` : ''})`);
    for (const [n, m] of metaChanged) console.log(`      ~ ${n}  ${Object.entries(m).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('; ')}`);
    for (const b of blocked) {
      console.log(c.red(`      ! NOT touched (breaking or non-metadata difference): ${b}`));
      failures++;
    }
    if (!added.length && !metaChanged.length) continue;
    if (DRY) continue;

    const properties = clone(rp);
    for (const n of added) properties[n] = lp[n];
    for (const [n, m] of metaChanged) properties[n] = { ...properties[n], ...m };
    await cms.patch(`/v1/contenttypes/${encodeURIComponent(local.key)}`, { properties });

    const after = (await cms.get(`/v1/contenttypes/${encodeURIComponent(local.key)}`)).data;
    const missing = added.filter((n) => !after.properties?.[n]);
    const lost = Object.keys(rp).filter((n) => !after.properties?.[n]);
    if (missing.length || lost.length) {
      console.log(c.red(`      ✗ read-back problem: missing ${missing.join(',') || '-'} | lost ${lost.join(',') || '-'}`));
      failures++;
    } else {
      console.log(c.green(`      ✓ PATCHed and verified (${added.length} added, ${metaChanged.length} metadata updated, ${Object.keys(rp).length} existing kept)`));
      touched++;
    }
  }

  console.log(`\n  ${DRY ? 'would change' : 'changed'} ${DRY ? '(see above)' : touched + ' type(s)'}`);
  finish('cms:add-props', { failures });
}

main().catch((e) => fatal('cms:add-props', e));
