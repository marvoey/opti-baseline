/**
 * CMS helpers shared by cms:pages and cms:assets: versions, publishing, folders, a media upload and the check that
 * a content item really belongs to this site. Built on the client in cms-api.mjs.
 *
 * Plain Node (>= 22), ESM. Tooling only: never import this from app/, cms/ or lib/.
 */

import { CmsError, normKey, requireVars, sleep } from './cms-api.mjs';

/** The two ids a site worktree is made of (written into .env by site:new). */
export function siteKeys() {
  requireVars(['HOME_PAGE_CONTENT_ID', 'ASSET_BASE_FOLDER_ID']);
  return { start: normKey(process.env.HOME_PAGE_CONTENT_ID), assets: normKey(process.env.ASSET_BASE_FOLDER_ID) };
}

/**
 * The versions of one content item in one locale: { all, latest, published }, or null when the item does not exist.
 * Versions come back newest first by version number.
 */
export async function versionsOf(cms, key, locale) {
  const { data, status } = await cms.get(`/v1/content/${key}/versions`, { query: { locales: locale || undefined, pageSize: 100 }, allow: [404] });
  if (status === 404) return null;
  const byNum = (a, b) => Number(b.version) - Number(a.version);
  // No locale (media is not localized): every version counts.
  const all = (data?.items ?? []).filter((v) => !locale || !v.locale || v.locale === locale).sort(byNum);
  return { all, latest: all[0] ?? null, published: all.find((v) => v.status === 'published') ?? null };
}

/**
 * The versions list can lag a moment behind a write (eventual consistency). Polls until `isReady(versions)` holds,
 * backing off 0.7 s, 1.4 s, ... (about 15 s in all), and returns the last answer either way.
 */
export async function versionsWhen(cms, key, locale, isReady) {
  let v = null;
  for (let i = 0; i < 6; i++) {
    if (i) await sleep(700 * i);
    v = await versionsOf(cms, key, locale);
    if (isReady(v)) return v;
  }
  return v;
}

/** Publishes a version. A version created a moment ago can answer 404 for a second or two, so that is retried. */
export async function publishVersion(cms, key, version) {
  for (let attempt = 0; ; attempt++) {
    const res = await cms.post(`/v1/content/${key}/versions/${version}:publish`, {}, { allow: [404] });
    if (res.status !== 404) return res;
    if (attempt >= 5) throw new CmsError(`version ${version} of ${key} was not found to publish (after ${attempt + 1} tries)`, { status: 404 });
    await sleep(700 * (attempt + 1));
  }
}

/**
 * Makes sure a folder (SysContentFolder, not localized) exists under `parent`. Returns { key, created, dry }.
 * In a dry run nothing is written and `created` says whether it would be.
 */
export async function ensureFolder(cms, { key, parent, name }, { dry = false } = {}) {
  const existing = await cms.get(`/v1/content/${key}`, { allow: [404] });
  if (existing.status !== 404) return { key, created: false };
  if (dry) return { key, created: true, dry: true };
  // No locale: a localized folder is rejected.
  await cms.post('/v1/content', { key, contentType: 'SysContentFolder', container: parent, initialVersion: { displayName: name } });
  return { key, created: true };
}

/**
 * Is `key` the site's start page or somewhere below it? Walks the container chain upwards. This is what keeps a
 * script from touching another demo's pages: they share one CMS, each below its own start page.
 */
export async function isInsideSite(cms, key, startKey) {
  let current = normKey(key);
  for (let depth = 0; depth < 15; depth++) {
    if (current === startKey) return true;
    const { data, status } = await cms.get(`/v1/content/${current}`, { allow: [404] });
    if (status === 404 || !data?.container) return false;
    current = normKey(data.container);
  }
  return false;
}

function problemText(body) {
  if (!body) return '';
  if (typeof body === 'string') return body.slice(0, 400);
  const errs = (body.errors ?? []).map((e) => `${e.field ? `[${e.field}] ` : ''}${e.detail ?? e.message ?? JSON.stringify(e)}`).join('; ');
  return [body.title, body.detail, errs].filter(Boolean).join(' - ');
}

/**
 * POSTs a prepared multipart body to /v1/content (a media upload). The JSON client cannot send raw bytes, so this
 * has its own small retry: a refreshed token on 401, backoff on 429 and 5xx.
 */
export async function postMultipart(cms, path, { body, contentType }) {
  let refreshed = false;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${cms.base}${path}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${await cms.getToken(refreshed && attempt > 0)}`, accept: 'application/json', 'content-type': contentType },
      body,
    });
    if (res.status === 401 && !refreshed) {
      refreshed = true;
      continue;
    }
    if ((res.status === 429 || res.status >= 500) && attempt < 4) {
      await sleep(Number(res.headers.get('retry-after')) * 1000 || 700 * 2 ** attempt);
      continue;
    }
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!res.ok) throw new CmsError(`POST ${path} -> ${res.status} ${res.statusText}${problemText(data) ? `: ${problemText(data)}` : ''}`, { status: res.status, body: data, method: 'POST', url: `${cms.base}${path}` });
    return { status: res.status, data };
  }
}
