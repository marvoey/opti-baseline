import type { MetadataRoute } from 'next';

/**
 * Whether search engines may list this deployment. Demo sites are built with a prospect's content,
 * so the answer is NO unless a deployment sets ALLOW_INDEXING=true (exactly that, any case).
 *
 * How "no" works:
 *   - every response carries `X-Robots-Tag: noindex, ...` (indexingHeaders, applied by next.config.ts);
 *   - robots.txt stays OPEN to crawlers on purpose (robotsFor). A crawler that is blocked from a
 *     page never sees its noindex, so a blocked URL can still be listed bare. Letting it fetch the
 *     page and read the header is what reliably keeps it out;
 *   - robots.txt offers no sitemap, and /sitemap.xml is empty (app/sitemap.ts).
 *
 * The header is set from next.config.ts, which Next reads when the app is built, so set
 * ALLOW_INDEXING before `yarn build` (on Vercel: as a project environment variable) and redeploy
 * after changing it.
 *
 * Plain on purpose (no `@/` imports): next.config.ts imports this file, and it cannot resolve the alias.
 */

/** True only when ALLOW_INDEXING is `true`. */
export function indexingAllowed(env: Record<string, string | undefined> = process.env): boolean {
  return env.ALLOW_INDEXING?.trim().toLowerCase() === 'true';
}

/** noarchive and nosnippet too: prospect content should not sit in a search cache or snippet. */
export const NOINDEX_VALUE = 'noindex, nofollow, noarchive, nosnippet';

/** One entry of next.config.ts `headers()`. */
export type HeaderRule = { source: string; headers: { key: string; value: string }[] };

/**
 * The header rules for next.config.ts.
 *   - Indexing off: every path is noindex.
 *   - Always: /preview and /docs are noindex. /preview is only ever opened by the CMS editor, /docs is
 *     internal developer documentation; neither must ever be
 *     listed, even on a site that allows indexing.
 */
export function indexingHeaders(allowed: boolean): HeaderRule[] {
  const noindex = [{ key: 'X-Robots-Tag', value: NOINDEX_VALUE }];
  const rules: HeaderRule[] = [
    { source: '/preview/:path*', headers: noindex },
    { source: '/docs/:path*', headers: noindex },
  ];
  if (!allowed) rules.unshift({ source: '/:path*', headers: noindex });
  return rules;
}

/**
 * robots.txt for a site. Crawling is open (see above), except the editor surfaces. The sitemap is
 * listed only when indexing is allowed and the site's origin is known. The paths end with a slash
 * because the site's URLs do (trailingSlash), and so that a CMS page such as /preview-2 stays open.
 */
export function robotsFor(origin: string | undefined, allowed: boolean): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin/', '/preview/'] },
    ...(allowed && origin ? { sitemap: `${origin}/sitemap.xml` } : {}),
  };
}
