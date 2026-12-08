/**
 * Redirect map for retired pages, read from Optimizely Graph.
 *
 * Editors publish [ULI] Redirect items (old path -> new path). proxy.ts calls lookupRedirect() on
 * every page request and answers a match with a real 301/302. The whole map (a few KB: one small
 * item per retired page) is cached in memory for CACHE_MS, so Graph is queried at most once per
 * window per server instance, not once per request.
 *
 * Plain fetch only (no SDK, no next/*): it must stay light enough to run inside the proxy. It fails
 * open: when Graph is slow or down, the last known map is used (or none), and pages keep serving.
 */

export type RedirectEntry = { to: string; status: 301 | 302 };

const CACHE_MS = 5_000;
const TIMEOUT_MS = 2_000;
const PAGE_SIZE = 100;
const MAX_PAGES = 10;

const QUERY = /* GraphQL */ `
  query UliRedirects($limit: Int, $skip: Int) {
    UliRedirect(limit: $limit, skip: $skip) {
      items {
        FromPath
        ToPath
        StatusCode
      }
    }
  }
`;

let cache: { at: number; map: Map<string, RedirectEntry> } | null = null;
let inflight: Promise<Map<string, RedirectEntry>> | null = null;

/** "/Past-Programs/Old/?utm=1" -> "/past-programs/old" (lower case, no query, no trailing slash). */
export function normalizePath(path: string): string {
  let p = path.split('?')[0].split('#')[0].trim().toLowerCase();
  if (!p.startsWith('/')) p = `/${p}`;
  return p.length > 1 ? p.replace(/\/+$/, '') : p;
}

async function load(): Promise<Map<string, RedirectEntry>> {
  const map = new Map<string, RedirectEntry>();
  const key = process.env.OPTIMIZELY_GRAPH_SINGLE_KEY;
  if (!key) return map;
  const gateway = (process.env.OPTIMIZELY_GRAPH_GATEWAY || 'https://cg.optimizely.com/content/v2').replace(/\/$/, '');
  const url = `${gateway}${gateway.includes('?') ? '&' : '?'}auth=${encodeURIComponent(key)}`;

  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: QUERY, variables: { limit: PAGE_SIZE, skip: page * PAGE_SIZE } }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: 'no-store',
    });
    const json = (await res.json().catch(() => null)) as {
      data?: { UliRedirect?: { items?: { FromPath?: string; ToPath?: string; StatusCode?: string }[] } };
    } | null;
    const items = json?.data?.UliRedirect?.items;
    // The type is not in the Graph schema until the first [ULI] Redirect is published: no map, no error.
    if (!items) break;
    for (const it of items) {
      if (!it.FromPath || !it.ToPath) continue;
      map.set(normalizePath(it.FromPath), { to: it.ToPath.trim(), status: it.StatusCode === '302' ? 302 : 301 });
    }
    if (items.length < PAGE_SIZE) break;
  }
  return map;
}

/** The redirect for a clean path (no language prefix), or null. */
export async function lookupRedirect(path: string): Promise<RedirectEntry | null> {
  const key = normalizePath(path);
  try {
    if (!cache || Date.now() - cache.at > CACHE_MS) {
      inflight ??= load();
      try {
        cache = { at: Date.now(), map: await inflight };
      } finally {
        inflight = null;
      }
    }
  } catch (err) {
    console.error('[redirects] could not refresh the redirect map; using the last known one', err);
  }
  return cache?.map.get(key) ?? null;
}
