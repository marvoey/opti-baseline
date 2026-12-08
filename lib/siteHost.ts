import { headers } from 'next/headers';

// Matches "localhost" or "127.0.0.1", with or without a trailing ":<port>".
const LOCALHOST_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;
// "atlanta.localhost:3037" is the local address of a chapter site served by this same front end.
// The chapter's pages are indexed in Graph under its real address, "atlanta.<main host>"
// (atlanta.uli.optimoey.com), so a <name>.localhost request is scoped to that, the same way plain
// localhost is scoped to DEPLOYED_URL. Browsers resolve *.localhost to loopback by themselves.
const LOCAL_SUBDOMAIN = /^([a-z0-9-]+)\.localhost(:\d+)?$/i;

/**
 * Canonical site origin used to scope Optimizely Graph lookups by hostname
 * (`_metadata.url.base`). Optimizely indexes each site's content under its own
 * base, so multiple sites can share a path like "/" — passing the right host
 * disambiguates them.
 *
 * Derived from the incoming request so the app always scopes to the host it's
 * actually being served on. Content is indexed under the real deployed domain,
 * not "localhost" — so in local dev (where the request host is always
 * localhost/127.0.0.1) we scope to DEPLOYED_URL instead, so dev can resolve the
 * same content as production. Shared by the content route and the site chrome
 * so page content and global navigation always resolve to the SAME site.
 */
export async function siteOrigin(): Promise<string | undefined> {
  const h = await headers();
  const host = h.get('host');
  if (!host) return undefined;
  const sub = LOCAL_SUBDOMAIN.exec(host);
  if (sub) {
    const deployed = process.env.DEPLOYED_URL;
    if (deployed) {
      try {
        const u = new URL(deployed);
        return `${u.protocol}//${sub[1]}.${u.host}`;
      } catch {
        // malformed DEPLOYED_URL: fall through to the plain local origin
      }
    }
    return `http://${host}`;
  }

  const isLocalhost = LOCALHOST_HOST.test(host);
  if (isLocalhost) {
    const deployedUrl = process.env.DEPLOYED_URL;
    if (deployedUrl) return deployedUrl;
  }

  // x-forwarded-proto wins behind a proxy; locally there's none, so default http
  // for loopback hosts and https everywhere else.
  const proto = h.get('x-forwarded-proto') ?? (isLocalhost ? 'http' : 'https');
  return `${proto}://${host}`;
}
