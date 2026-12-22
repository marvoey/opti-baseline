/**
 * The Content-Security-Policy that lets the CMS show /preview inside its own page.
 *
 * Visual Builder and on-page editing load the preview in an iframe, and a browser refuses to frame
 * a page whose `frame-ancestors` does not name the page that frames it. Without this header the
 * editor shows a blank frame on any host that sends a frame policy, and works only by accident on
 * hosts that send none. The policy is plain (a relative import in next.config.ts, no `@/` alias,
 * no Next imports) so the config can load it.
 *
 * Allowed to frame the preview:
 *   - this site itself ('self')
 *   - every Optimizely-hosted CMS (*.cms.optimizely.com)
 *   - the CMS this site is configured for (OPTIMIZELY_CMS_URL), for a custom CMS domain
 *
 * Only /preview gets it. Published pages are left frameable by anyone, as before.
 */
const OPTIMIZELY_CMS_HOSTS = 'https://*.cms.optimizely.com';

/** The origin of a URL, or undefined when it is empty, not a URL, or not http(s). */
export function originOf(url: string | undefined): string | undefined {
  if (!url?.trim()) return undefined;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.origin : undefined;
  } catch {
    return undefined;
  }
}

/** The `Content-Security-Policy` value for /preview. */
export function previewContentSecurityPolicy(cmsUrl: string | undefined): string {
  const sources = ["'self'", OPTIMIZELY_CMS_HOSTS];
  const configured = originOf(cmsUrl);
  // An Optimizely-hosted CMS is covered by the wildcard already.
  if (configured && !/^https:\/\/[^/]+\.cms\.optimizely\.com$/.test(configured)) sources.push(configured);
  return `frame-ancestors ${sources.join(' ')}`;
}
