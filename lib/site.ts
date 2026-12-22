import { cache } from 'react';
import { headers } from 'next/headers';
import { DEFAULT_LOCALE } from '@/lib/locales';

/**
 * The site a request belongs to. All demo sites share one CMS instance, and Optimizely Graph files
 * each site's content under its own origin (`_metadata.url.base`), so several sites can have a page
 * at "/". Data functions in lib/cms/content.ts take a Site instead of reading request headers
 * themselves: only resolveSite() touches headers().
 */
export type Site = {
  /**
   * The origin this site's content is filed under in Graph, e.g. "https://main.optimoey.com".
   * Undefined only when the request has no Host header.
   */
  origin: string | undefined;
  /** The Host header the request came in on, e.g. "localhost:3045". */
  requestHost: string | undefined;
  /** The default locale key (served on clean URLs, without a prefix). */
  defaultLocale: string;
};

// "localhost" or "127.0.0.1", with or without ":<port>".
const LOCALHOST_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;

/**
 * Work out the site from request values. Pure, so it can be tested without a request.
 *
 * Content is filed under the real deployed domain, never "localhost", so on localhost the origin is
 * DEPLOYED_URL (local dev then shows the same content as production). Elsewhere it is the request's
 * own origin; x-forwarded-proto wins behind a proxy (first value when it is a list), otherwise
 * http for loopback hosts and https for everything else.
 */
export function siteFromRequest(
  host: string | null | undefined,
  forwardedProto: string | null | undefined,
  deployedUrl: string | undefined,
): Site {
  const site: Site = { origin: undefined, requestHost: host || undefined, defaultLocale: DEFAULT_LOCALE };
  if (!host) return site;

  const isLocalhost = LOCALHOST_HOST.test(host);
  if (isLocalhost && deployedUrl?.trim()) {
    return { ...site, origin: deployedUrl.trim().replace(/\/+$/, '') };
  }
  const proto = forwardedProto?.split(',')[0]?.trim() || (isLocalhost ? 'http' : 'https');
  return { ...site, origin: `${proto}://${host}` };
}

/** The site for the current request. Cached per request, so layouts and pages share one result. */
export const resolveSite = cache(async (): Promise<Site> => {
  const h = await headers();
  return siteFromRequest(h.get('host'), h.get('x-forwarded-proto'), process.env.DEPLOYED_URL);
});
