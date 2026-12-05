/**
 * sge-pages — build and publish Seneca (Sge) pages as BlankExperience compositions from a
 * JSON spec (scripts/specs/sge-pages-*.json). Used instead of the Page Builder agent, whose
 * CMS tools are not available in every Mark context.
 *
 *   homepage: true   -> a new version of the existing start page (HOME_PAGE_CONTENT_ID)
 *   otherwise        -> a BlankExperience child of `parent` (a path in the same spec run, or
 *                       the start page), with routeSegment = last segment of `path`
 *
 * Every block is a sectionEnabled component placed straight in the experience outline.
 * A block with "shared": "<key>" references an existing shared block instead of embedding one.
 * Optional per page: "key" (32 hex), "parent" (content key), "properties" (page-level fields such as
 * MetaDescription). Pages are created in spec order, which sets their order in the menu.
 * The start page keeps its CMS display name unless its entry has "renameHome": true.
 * "contentType" (default BlankExperience) creates the page as another experience type, for example
 * SgeListingPage. An existing page keeps its type: a different contentType is reported as an error.
 *
 * Idempotent: content keys and composition node ids are deterministic, and a page whose
 * published composition already matches the spec is left alone (no new version).
 *
 * Usage
 *   node --env-file=.env scripts/sge-pages.mjs --spec scripts/specs/sge-pages-home.json [--dry] [--no-publish] [--only /path] [--explain]
 */

import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

import {
  ROOT,
  assertSiteContext,
  c,
  createCms,
  deterministicKey,
  fatal,
  finish,
  normKey,
  parseArgs,
  siteBanner,
  sleep,
} from './lib/cms-api.mjs';

const args = parseArgs();
const DRY = Boolean(args.dry);
const PUBLISH = !args['no-publish'];
const ONLY = args.only ? String(args.only) : null;

/* ------------------------------------------------------------- values */

const isPlainObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Wrap one property value for the API. Embedded component items {properties:{...}} are wrapped recursively. */
function wrapValue(v) {
  if (Array.isArray(v)) {
    return v.map((item) => (isPlainObject(item) && isPlainObject(item.properties) ? { properties: wrapProps(item.properties) } : item));
  }
  return v;
}
const wrapProps = (props = {}) => Object.fromEntries(Object.entries(props).map(([k, v]) => [k, { value: wrapValue(v) }]));

/** Deterministic UUID-shaped id, so re-runs keep the same composition node ids. */
function stableId(...parts) {
  const h = createHash('sha1').update(parts.join('|')).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

function buildComposition(pageKey, page) {
  return {
    nodeType: 'experience',
    layoutType: 'outline',
    displayName: page.displayName,
    nodes: page.blocks.map((block, i) => ({
      id: stableId(pageKey, String(i), block.contentType ?? 'shared', block.name ?? ''),
      displayName: block.name ?? block.contentType,
      nodeType: 'component',
      component: block.shared
        ? { reference: `cms://content/${normKey(block.shared)}` }
        : { contentType: block.contentType, properties: wrapProps(block.properties) },
    })),
  };
}

/** Strings as the CMS stores them: <br> is saved as <br />, %20 in links is decoded, whitespace between tags dropped. */
function normString(s) {
  let out = s.replace(/<br\s*\/?>/gi, '<br>').replace(/>\s+</g, '><').trim();
  try {
    out = decodeURI(out);
  } catch {
    /* keep as is */
  }
  return out;
}

/**
 * The parts of a composition that matter for "is it already in this state". Ignores what the CMS
 * adds or reformats on save: key order, empty {} for unset fields, and the string forms above.
 */
function fingerprint(comp) {
  const strip = (v) => {
    if (typeof v === 'string') return normString(v);
    if (Array.isArray(v)) return v.map(strip);
    if (isPlainObject(v)) {
      const out = {};
      for (const k of Object.keys(v).sort()) {
        if (v[k] === null || v[k] === undefined) continue;
        if (isPlainObject(v[k]) && Object.keys(v[k]).length === 0) continue;
        out[k] = strip(v[k]);
      }
      return out;
    }
    return v;
  };
  return JSON.stringify(
    (comp?.nodes ?? []).map((n) => strip({ id: n.id, displayName: n.displayName, component: n.component })),
  );
}

/* ----------------------------------------------------------- versions */

async function versionsOf(cms, key, locale) {
  const { data, status } = await cms.get(`/v1/content/${key}/versions`, { query: { locales: locale, pageSize: 100 }, allow: [404] });
  if (status === 404) return null;
  // Personalization variations (v.variation set, e.g. "Fall") are separate versions of the same page:
  // never pick one as the page's latest version, or a variation draft would be overwritten and published.
  const items = (data?.items ?? []).filter((v) => (!v.locale || v.locale === locale) && !v.variation);
  const byNum = (a, b) => Number(b.version) - Number(a.version);
  return {
    latest: [...items].sort(byNum)[0] ?? null,
    published: items.filter((v) => v.status === 'published').sort(byNum)[0] ?? null,
  };
}

async function latestWhen(cms, key, locale, isReady) {
  let v = null;
  for (let i = 0; i < 8; i++) {
    if (i) await sleep(700 * i);
    v = await versionsOf(cms, key, locale);
    if (isReady(v)) return v;
  }
  return v;
}

/* --------------------------------------------------------------- main */

async function main() {
  if (!args.spec) throw new Error('--spec <file> is required');
  const ctx = assertSiteContext({ write: !DRY });
  const spec = JSON.parse(readFileSync(resolve(ROOT, String(args.spec)), 'utf8'));
  const locale = spec.site?.locale ?? 'en';
  const home = normKey(process.env.HOME_PAGE_CONTENT_ID);
  if (!home) throw new Error('HOME_PAGE_CONTENT_ID is not set in .env');
  if (spec.site?.parent_container_key && normKey(spec.site.parent_container_key) !== home) {
    throw new Error(`spec parent_container_key ${spec.site.parent_container_key} differs from HOME_PAGE_CONTENT_ID ${home}`);
  }

  console.log(`\nsge-pages — ${spec.pages.length} page(s)${DRY ? c.yellow('  [DRY RUN — no writes]') : ''}`);
  console.log(siteBanner(ctx));

  const cms = createCms();
  const keyByPath = new Map([['/', home]]);
  let failures = 0;

  for (const page of spec.pages) {
    const path = page.path === '/' ? '/' : `/${String(page.path).replace(/^\/+|\/+$/g, '')}`;
    const segments = path.split('/').filter(Boolean);
    const isHome = Boolean(page.homepage) || path === '/';
    const parentPath = segments.length > 1 ? `/${segments.slice(0, -1).join('/')}` : '/';
    const parentKey = page.parent ? normKey(page.parent) : keyByPath.get(parentPath);
    const key = isHome ? home : normKey(page.key) || deterministicKey('sge-page', home, path);
    keyByPath.set(path, key);
    if (ONLY && path !== ONLY) continue;

    const label = `${path.padEnd(42)}`;
    try {
      if (!isHome && !parentKey) throw new Error(`parent ${parentPath} is not in the CMS yet (build it first, or give "parent")`);
      for (const b of page.blocks) {
        if (b.shared) {
          const r = await cms.get(`/v1/content/${normKey(b.shared)}`, { allow: [404] });
          if (r.status === 404) throw new Error(`shared block ${b.shared} (${b.name}) does not exist`);
        } else if (!b.contentType) {
          throw new Error(`block "${b.name}" has neither contentType nor shared`);
        }
      }

      const composition = buildComposition(key, page);
      const pageProps = page.properties ? { properties: wrapProps(page.properties) } : {};
      const meta = await cms.get(`/v1/content/${key}`, { allow: [404] });
      const exists = meta.status !== 404;
      if (isHome && !exists) throw new Error(`start page ${key} not found`);
      if (exists && page.contentType && meta.data?.contentType && meta.data.contentType !== page.contentType) {
        throw new Error(`exists as ${meta.data.contentType}, spec says ${page.contentType} (a page cannot change type)`);
      }

      if (!exists) {
        if (DRY) {
          console.log(`  + ${label} would-create under ${parentKey} · ${page.blocks.length} blocks${PUBLISH ? ' + publish' : ''}`);
          continue;
        }
        await cms.post('/v1/content', {
          key,
          contentType: page.contentType ?? 'BlankExperience',
          container: parentKey,
          initialVersion: { displayName: page.displayName, locale, routeSegment: segments.at(-1), composition, ...pageProps },
        });
        const v = await latestWhen(cms, key, locale, (x) => Boolean(x?.latest));
        if (!v?.latest) throw new Error('created but no version found');
        if (PUBLISH) await cms.post(`/v1/content/${key}/versions/${v.latest.version}:publish`, {});
        console.log(`  + ${label} created ${key} · v${v.latest.version}${PUBLISH ? ' published' : ' draft'}`);
        continue;
      }

      const vers = await versionsOf(cms, key, locale);
      const current = vers?.latest ? (await cms.get(`/v1/content/${key}/versions/${vers.latest.version}`)).data : null;
      const propsSame = Object.entries(page.properties ?? {}).every(
        ([k, v]) => JSON.stringify(current?.properties?.[k]?.value ?? null) === JSON.stringify(v),
      );
      // A new version without routeSegment gets one derived from the display name, so check it too.
      const routeSame = isHome || current?.routeSegment === segments.at(-1);
      const nameSame = !isHome || !page.renameHome || current?.displayName === page.displayName;
      const same = current && fingerprint(current.composition) === fingerprint(composition) && propsSame && routeSame && nameSame;
      if (!same && args.explain && current) {
        const a = fingerprint(current.composition);
        const b = fingerprint(composition);
        const at = [...a].findIndex((ch, i) => ch !== b[i]);
        console.log(c.dim(`    differs: route ${routeSame ? 'ok' : `${current.routeSegment} -> ${segments.at(-1)}`} · props ${propsSame ? 'ok' : 'differ'} · composition ${a === b ? 'ok' : `at ${at}: cms «${a.slice(at - 40, at + 60)}» spec «${b.slice(at - 40, at + 60)}»`}`));
      }
      const isPublished = vers?.latest?.status === 'published';

      if (same && (isPublished || !PUBLISH)) {
        console.log(`  = ${label} unchanged · v${vers.latest.version} ${vers.latest.status}`);
        continue;
      }
      if (DRY) {
        const what = same ? 'publish-only' : isHome ? 'would-update start page' : 'would-update';
        console.log(`  ~ ${label} ${what} · ${page.blocks.length} blocks${PUBLISH ? ' + publish' : ''}`);
        continue;
      }

      let version = vers.latest.version;
      if (!same) {
        const displayName = isHome && !page.renameHome ? current?.displayName ?? page.displayName : page.displayName;
        const route = isHome ? {} : { routeSegment: segments.at(-1) };
        if (isPublished || vers.latest.status === 'previous') {
          await cms.post(`/v1/content/${key}/versions`, { locale, displayName, composition, ...pageProps, ...route });
          const v = await latestWhen(cms, key, locale, (x) => x?.latest && x.latest.version !== version);
          version = v.latest.version;
        } else {
          await cms.patch(`/v1/content/${key}/versions/${version}`, { displayName, composition, ...pageProps, ...route });
        }
      }
      if (PUBLISH) await cms.post(`/v1/content/${key}/versions/${version}:publish`, {});

      // Read back: the published (or draft) version must carry the same composition.
      const check = (await cms.get(`/v1/content/${key}/versions/${version}`)).data;
      const ok = fingerprint(check?.composition) === fingerprint(composition) && (isHome || check?.routeSegment === segments.at(-1));
      if (!ok) failures++;
      console.log(`  ~ ${label} ${same ? 'published' : 'updated'} ${key} · v${version}${PUBLISH ? ' published' : ' draft'}${ok ? '' : c.red(' · read-back differs')}`);
    } catch (err) {
      failures++;
      console.log(`  ${c.red('✗')} ${label} ${err.message}`);
      if (err.body) console.log(c.dim(`    ${JSON.stringify(err.body).slice(0, 600)}`));
    }
  }

  console.log('');
  finish('sge-pages', { failures });
}

main().catch((err) => fatal('sge-pages', err));
