import { headers } from 'next/headers';

// Matches "localhost" or "127.0.0.1", with or without a trailing ":<port>".
const LOCALHOST_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

/** Normalises DEPLOYED_URL to a bare origin (no path or trailing slash); undefined if unset or not an http(s) URL. */
function canonicalOrigin(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.origin : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Canonical site origin used to scope Optimizely Graph lookups by hostname
 * (`_metadata.url.base`). Optimizely indexes each site's content under its own
 * base, so multiple sites can share a path like "/" — passing the right host
 * disambiguates them.
 *
 * When DEPLOYED_URL is set it is ALWAYS used, whatever host the request came in
 * on. Content is indexed under one canonical domain (never "localhost"), so
 * every domain attached to the deployment (a Vercel alias, a custom domain,
 * local dev) resolves the same content. Only when DEPLOYED_URL is unset does it
 * fall back to the incoming request's host. Shared by the content route and the
 * site chrome so page content and global navigation always resolve to the SAME
 * site.
 *
 * DEPLOYED_URL must be the domain the CMS site's hostname is set to, i.e. the
 * `_metadata.url.base` Graph reports for this site's content.
 */
export async function siteOrigin(): Promise<string | undefined> {
  // Read the request headers first, even when DEPLOYED_URL wins below, so the
  // page keeps rendering per request exactly as before.
  const h = await headers();

  const deployedUrl = canonicalOrigin(process.env.DEPLOYED_URL);
  if (deployedUrl) return deployedUrl;

  const host = h.get('host');
  if (!host) return undefined;

  const isLocalhost = LOCALHOST_HOST.test(host);

  // x-forwarded-proto wins behind a proxy; locally there's none, so default http
  // for loopback hosts and https everywhere else.
  const proto = h.get('x-forwarded-proto') ?? (isLocalhost ? 'http' : 'https');
  return `${proto}://${host}`;
}
