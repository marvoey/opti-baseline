/**
 * Shared constants and helpers for the ULI demo scripts that build the chapter site
 * (seed-uli-chapter.mjs) and run the bulk archive + redirect demo (demo-bulk.mjs).
 */
import { randomUUID } from 'node:crypto';
import http from 'node:http';
import { deterministicKey, normKey, sleep } from './cms-api.mjs';

/** Fixed keys: re-running a script never creates a second copy. */
export const K = (name) => deterministicKey('uli-chapter', name);

/** Port of the local dev server, and the host of the main site (from DEPLOYED_URL). */
export const PORT = process.env.PORT || '3037';
export const MAIN_HOST = (() => { try { return new URL(process.env.DEPLOYED_URL).host; } catch { return 'uli.optimoey.com'; } })();

export const CHAPTER = {
  appKey: 'uliatlanta',
  name: 'ULI Atlanta',
  /** The chapter's real (primary) host in the CMS: a subdomain of the main site. */
  host: `atlanta.${MAIN_HOST}`,
  /** Its local address: the same front end opened as atlanta.localhost:<port> (the CMS preview host; browsers resolve *.localhost). */
  localHost: `atlanta.localhost:${PORT}`,
  /** Graph indexes the chapter's pages under its real host. */
  graphBase: `https://atlanta.${MAIN_HOST}`,
  startKey: K('page/atlanta-home'),
  eventsPageKey: K('page/events'),
  pastKey: K('page/past-programs'),
  eventsFolderKey: K('folder/atlanta-events'),
  redirectFolderKey: K('folder/redirects'),
};

/** The retired pages the bulk archive demo works on (children of "Past Programs"). */
export const LEGACY = [
  ['2019-spring-forum-recap', '2019 Spring Forum Recap', 'A look back at the 2019 Spring Forum, where local developers and public officials discussed mixed-use growth across the Atlanta region.'],
  ['2020-young-leaders-mixer', '2020 Young Leaders Mixer', 'Highlights from the 2020 Young Leaders Group mixer for early-career professionals in real estate and land use.'],
  ['2021-housing-roundtable', '2021 Housing Roundtable', 'Notes from the 2021 roundtable on attainable housing and the policy tools available to Georgia communities.'],
  ['2022-annual-dinner', '2022 Annual Dinner', 'Photos and remarks from the 2022 ULI Atlanta annual dinner and awards.'],
].map(([slug, title, blurb]) => ({
  slug,
  title,
  blurb,
  key: K(`page/legacy-${slug}`),
  path: `/past-programs/${slug}`,
  redirectKey: K(`redirect/${slug}`),
}));

/** Where every retired page sends visitors. */
export const REDIRECT_TO = '/events';

// \u2500\u2500 Content value helpers \u2500\u2500
export const wrap = (props = {}) => Object.fromEntries(Object.entries(props).map(([k, v]) => [k, { value: v }]));
/** One item of an array-of-component property. */
export const item = (props) => ({ properties: wrap(props) });
export const link = (url, text, target = '_self') => ({ url, text, title: text, target });
export const ref = (key) => ({ reference: `cms://content/${normKey(key)}` });
/** An outline experience from [{displayName, contentType, properties}] (sections directly in the outline). */
export const experience = (nodes) => ({
  layoutType: 'outline',
  nodeType: 'experience',
  nodes: nodes.map((n) => ({
    id: randomUUID(),
    displayName: n.displayName,
    nodeType: 'component',
    component: { contentType: n.contentType, properties: wrap(n.properties) },
  })),
});

/** CMS helpers that cope with its eventual consistency (a new version is listed before it can be read or published). */
export function makeHelpers(cms) {
  const versions = async (key) => (await cms.get(`/v1/content/${key}/versions`, { query: { pageSize: 50 }, allow: [404] })).data?.items ?? [];
  const newest = (rows) => [...rows].sort((a, b) => Number(b.version) - Number(a.version))[0];

  async function waitNewest(key, pred = () => true) {
    for (let i = 0; i < 14; i++) {
      const hit = newest((await versions(key)).filter(pred));
      if (hit) return hit;
      await sleep(600 * (i + 1));
    }
    throw new Error(`${key}: no matching version appeared`);
  }

  async function readable(key, version) {
    for (let i = 0; i < 15; i++) {
      if ((await cms.get(`/v1/content/${key}/versions/${version}`, { allow: [404] })).status === 200) return;
      await sleep(800 * (i + 1));
    }
    throw new Error(`${key} v${version}: listed but never readable (delete it permanently and re-run)`);
  }

  async function publish(key, version) {
    await readable(key, version);
    for (let attempt = 0; ; attempt++) {
      const r = await cms.post(`/v1/content/${key}/versions/${version}:publish`, {}, { allow: [404, 409] });
      if (r.ok) break;
      if (attempt >= 4) throw new Error(`${key} v${version}: publish kept failing (${r.status})`);
      await sleep(900 * (attempt + 1));
    }
    await waitNewest(key, (r) => String(r.version) === String(version) && r.status === 'published');
  }

  /** { exists, published, draft } for a content key. */
  async function state(key) {
    const rows = await versions(key);
    return { exists: rows.length > 0, published: rows.find((r) => r.status === 'published'), draft: rows.find((r) => r.status === 'draft') };
  }

  async function ensureFolder(key, name, parent, { dry = false } = {}) {
    if ((await cms.get(`/v1/content/${key}`, { allow: [404] })).status !== 404) return false;
    if (dry) return true;
    // SysContentFolder is not localized: no locale.
    await cms.post('/v1/content', { key, contentType: 'SysContentFolder', container: normKey(parent), initialVersion: { displayName: name } });
    return true;
  }

  /** Create an item (or its first version) and publish it. Returns the published version. */
  async function createAndPublish(key, body) {
    const s = await state(key);
    if (!s.exists) await cms.post('/v1/content', { key, ...body });
    const v = await waitNewest(key, (r) => r.status !== 'published' && r.status !== 'previous');
    await publish(key, v.version);
    return v.version;
  }

  /** Publish a new version of an existing item (copying its content), with changes applied. */
  async function publishNewVersion(key, base, changes = {}) {
    await cms.post(`/v1/content/${key}/versions`, {
      locale: base.locale ?? 'en',
      displayName: base.displayName,
      routeSegment: base.routeSegment, // keep the URL: without it the CMS derives a new one from the name
      properties: base.properties,
      ...(base.composition ? { composition: base.composition } : {}),
      ...changes,
    });
    const v = await waitNewest(key, (r) => r.status !== 'published' && r.status !== 'previous');
    await publish(key, v.version);
    return v.version;
  }

  /** The latest published (or newest) version's full content. */
  async function current(key) {
    const rows = await versions(key);
    const pick = rows.find((r) => r.status === 'published') ?? newest(rows);
    if (!pick) return null;
    return (await cms.get(`/v1/content/${key}/versions/${pick.version}`)).data;
  }

  return { versions, newest, waitNewest, readable, publish, state, ensureFolder, createAndPublish, publishNewVersion, current };
}

/** A HEAD-style request to the local dev server with a chosen Host header (WSL cannot resolve *.localhost). */
export function localRequest(path, host, port = process.env.PORT || '3037') {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path, method: 'GET', headers: { host, 'user-agent': 'uli-demo-check' } }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (d) => (body += d));
      res.on('end', () => resolve({ status: res.statusCode, location: res.headers.location ?? null, body }));
    });
    req.setTimeout(30000, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
    req.end();
  });
}

/** GET a path of the deployed site, without following redirects. */
async function deployedRequest(origin, path) {
  const res = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(30000), headers: { 'cache-control': 'no-cache', 'user-agent': 'uli-demo-check' } });
  return { status: res.status, location: res.headers.get('location'), body: await res.text() };
}

/**
 * Where to run the demo: "local" (the dev server on this laptop: localhost:<port> and
 * atlanta.localhost:<port>) or "deployed" (uli.optimoey.com and atlanta.uli.optimoey.com).
 * Chosen with --target <local|deployed>, or DEMO_TARGET in .env; local when neither is set.
 */
export function resolveTarget(args = {}) {
  const mode = String(args.target ?? process.env.DEMO_TARGET ?? 'local').trim().toLowerCase();
  if (mode !== 'local' && mode !== 'deployed') throw new Error(`--target / DEMO_TARGET must be "local" or "deployed" (got "${mode}")`);
  const sites =
    mode === 'local'
      ? { global: { host: `localhost:${PORT}`, origin: `http://localhost:${PORT}` }, chapter: { host: CHAPTER.localHost, origin: `http://${CHAPTER.localHost}` } }
      : { global: { host: MAIN_HOST, origin: `https://${MAIN_HOST}` }, chapter: { host: CHAPTER.host, origin: `https://${CHAPTER.host}` } };
  /** GET a path on one of the two sites ("global" or "chapter") of the chosen target. */
  const request = (site, path) => (mode === 'local' ? localRequest(path, sites[site].host) : deployedRequest(sites[site].origin, path));
  return { mode, sites, request };
}
