/**
 * Mints a fresh CMS preview token for one content version, server side.
 *
 * The preview_token the CMS puts in a /preview URL lives five minutes. To show a draft
 * to someone later (app/preview/share/[token]) we ask the CMS REST API for a new one:
 *   token: POST {base}/oauth/token                                 (client credentials)
 *   urls:  GET  {base}/v1/content/{key}/versions/{ver}/previews    -> { items: [{ application, url }] }
 * The API returns one URL per CMS application (the CMS is shared by every demo site), so
 * we keep the one that belongs to THIS site and read preview_token from its query string.
 *
 * Server-only: uses OPTIMIZELY_CMS_CLIENT_ID / _SECRET. Fails soft (typed result).
 */

const DEFAULT_GATEWAY = 'https://api.cms.optimizely.com';
// CMS preview tokens are valid for five minutes; reuse one for less than that so a
// render that starts with a cached token still finishes inside its lifetime.
const PREVIEW_TOKEN_REUSE_MS = 3 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;

export type MintPreviewTokenResult =
  | { ok: true; previewToken: string }
  | { ok: false; reason: 'missing-credentials' | 'not-found' | 'error'; message: string };

type PreviewItem = { application?: string; url?: string };

let accessToken: { value: string; expiresAt: number } | undefined;
const previewTokens = new Map<string, { value: string; expiresAt: number }>();

function apiBase(): string {
  return (process.env.OPTIMIZELY_CMS_API_URL || DEFAULT_GATEWAY).replace(/\/$/, '');
}

async function getAccessToken(base: string, clientId: string, clientSecret: string): Promise<string> {
  if (accessToken && accessToken.expiresAt > Date.now()) return accessToken.value;
  const res = await fetch(`${base}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Token request failed (${res.status}). Check OPTIMIZELY_CMS_CLIENT_ID / _SECRET.`);
  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) throw new Error('Token endpoint returned no access_token.');
  const lifetimeMs = (typeof data.expires_in === 'number' ? data.expires_in : 300) * 1000;
  accessToken = { value: data.access_token, expiresAt: Date.now() + Math.max(lifetimeMs - 60_000, 0) };
  return data.access_token;
}

/** Hosts that identify this site's CMS application, best match first. */
function ownHosts(): string[] {
  const hosts: string[] = [];
  try {
    if (process.env.DEPLOYED_URL) hosts.push(new URL(process.env.DEPLOYED_URL).host);
  } catch {
    // ignore a malformed DEPLOYED_URL
  }
  hosts.push(`localhost:${process.env.PORT?.trim() || '3009'}`);
  return hosts;
}

function tokenFromUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    return new URL(url).searchParams.get('preview_token') || undefined;
  } catch {
    return undefined;
  }
}

function hostOf(url: string | undefined): string | undefined {
  try {
    return url ? new URL(url).host : undefined;
  } catch {
    return undefined;
  }
}

function pickPreviewToken(items: PreviewItem[]): string | undefined {
  for (const host of ownHosts()) {
    const match = items.find((item) => hostOf(item.url) === host && tokenFromUrl(item.url));
    if (match) return tokenFromUrl(match.url);
  }
  // This site's application is not listed (hostnames changed?). Any token still opens the version.
  return items.map((item) => tokenFromUrl(item.url)).find(Boolean);
}

export async function mintPreviewToken(target: { key: string; ver: string }): Promise<MintPreviewTokenResult> {
  const clientId = process.env.OPTIMIZELY_CMS_CLIENT_ID?.trim();
  const clientSecret = process.env.OPTIMIZELY_CMS_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return {
      ok: false,
      reason: 'missing-credentials',
      message: 'OPTIMIZELY_CMS_CLIENT_ID and OPTIMIZELY_CMS_CLIENT_SECRET are required to mint preview tokens.',
    };
  }

  const cacheKey = `${target.key}:${target.ver}`;
  const cached = previewTokens.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return { ok: true, previewToken: cached.value };

  try {
    const base = apiBase();
    const token = await getAccessToken(base, clientId, clientSecret);
    const url = new URL(
      `${base}/v1/content/${encodeURIComponent(target.key)}/versions/${encodeURIComponent(target.ver)}/previews`,
    );
    url.searchParams.set('pageSize', '100');
    const res = await fetch(url, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (res.status === 404) {
      return { ok: false, reason: 'not-found', message: `Version ${target.ver} of ${target.key} was not found.` };
    }
    if (res.status === 401) accessToken = undefined;
    if (!res.ok) throw new Error(`previews request failed (${res.status}).`);

    const page = (await res.json()) as { items?: PreviewItem[] };
    const previewToken = pickPreviewToken(page.items ?? []);
    if (!previewToken) throw new Error('The CMS returned no preview URL with a preview_token.');

    if (previewTokens.size > 100) {
      for (const [k, v] of previewTokens) if (v.expiresAt <= Date.now()) previewTokens.delete(k);
    }
    previewTokens.set(cacheKey, { value: previewToken, expiresAt: Date.now() + PREVIEW_TOKEN_REUSE_MS });
    return { ok: true, previewToken };
  } catch (err) {
    return { ok: false, reason: 'error', message: err instanceof Error ? err.message : String(err) };
  }
}