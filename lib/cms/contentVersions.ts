/**
 * Look up a content item's current DRAFT version via the Optimizely CMS SaaS
 * Content Management API — the only way to discover a *referenced* item's
 * in-progress version, since Optimizely Graph can only resolve a draft when
 * given an exact version id (see cms/expandRefs.ts).
 *
 * Server-only: uses the OAuth client-credentials (OPTIMIZELY_CMS_CLIENT_ID /
 * _SECRET), same as lib/cms/contentTypes.ts. Unlike that file, credentials are
 * REQUIRED here — this lookup only runs during edit-mode preview, where a
 * silent fallback to published content would misrepresent a draft as
 * complete, so a missing/invalid credential throws instead of failing soft.
 *
 * API shape (see cms-openapi.json -> paths['/content/{key}/versions']):
 *   token: POST {base}/oauth/token                                  (grant_type=client_credentials)
 *   list:  GET  {base}/v1/content/{key}/versions?statuses=draft     -> { items, totalCount }
 */

const DEFAULT_GATEWAY = 'https://api.cms.optimizely.com';

const MISSING_CREDENTIALS_MESSAGE =
  'Set OPTIMIZELY_CMS_CLIENT_ID and OPTIMIZELY_CMS_CLIENT_SECRET in .env to resolve ' +
  'draft content references in preview (create an API Client in CMS admin → ' +
  'Settings → API Clients).';

type ContentVersionListItem = {
  version: string;
  status: string;
  lastModified: string;
};

function readCredentials(): { clientId: string; clientSecret: string } {
  const clientId = process.env.OPTIMIZELY_CMS_CLIENT_ID?.trim();
  const clientSecret = process.env.OPTIMIZELY_CMS_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error(MISSING_CREDENTIALS_MESSAGE);
  }
  return { clientId, clientSecret };
}

function apiBase(): string {
  return (process.env.OPTIMIZELY_CMS_API_URL || DEFAULT_GATEWAY).replace(/\/$/, '');
}

async function getAccessToken(base: string, clientId: string, clientSecret: string): Promise<string> {
  const res = await fetch(`${base}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Token request failed (${res.status}). Check OPTIMIZELY_CMS_CLIENT_ID / _SECRET.`);
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new Error('Token endpoint returned no access_token.');
  return data.access_token;
}

/**
 * Returns the version id of the newest DRAFT version of `key` (optionally
 * scoped to `locale`), or `null` if the item has no in-progress draft.
 *
 * Throws only when credentials are missing/invalid or the token request
 * fails — a genuine "no draft exists" or "key not found" resolves to `null`
 * so callers can fall back to published content for that one reference.
 */
export async function fetchLatestDraftVersion(key: string, locale?: string): Promise<string | null> {
  const { clientId, clientSecret } = readCredentials();
  const base = apiBase();
  const token = await getAccessToken(base, clientId, clientSecret);

  const url = new URL(`${base}/v1/content/${encodeURIComponent(key)}/versions`);
  url.searchParams.set('statuses', 'draft');
  url.searchParams.set('pageSize', '5');
  if (locale) url.searchParams.set('locales', locale);

  try {
    const res = await fetch(url, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;

    const page = (await res.json()) as { items?: ContentVersionListItem[] };
    const drafts = (page.items ?? []).filter((v) => v.status === 'draft');
    if (drafts.length === 0) return null;

    drafts.sort((a, b) => b.lastModified.localeCompare(a.lastModified));
    return drafts[0].version;
  } catch {
    return null;
  }
}
