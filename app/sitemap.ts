// Side effect: configures the Graph client. Layouts import this, but a sitemap route has no layout.
import '@/cms/registry';
import type { MetadataRoute } from 'next';
import { getSitemapPages } from '@/lib/cms/content';
import { indexingAllowed } from '@/lib/indexing';
import { LOCALES } from '@/lib/locales';
import { resolveSite } from '@/lib/site';
import { buildSitemap } from '@/lib/sitemap';

// Per request: the pages listed depend on the host the request came in on.
export const dynamic = 'force-dynamic';

/**
 * /sitemap.xml: this site's published pages in every enabled locale (the site is picked by the
 * request host, so each demo on the shared CMS lists only its own pages). Empty unless the
 * deployment allows indexing (ALLOW_INDEXING=true, see lib/indexing.ts). If Graph fails the request
 * fails, rather than serving a partial sitemap that a crawler would take as complete.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexingAllowed()) return [];
  const site = await resolveSite();
  if (!site.origin) return [];

  const groups = await Promise.all(
    LOCALES.map(async (locale) => ({ locale, pages: await getSitemapPages(site, locale) })),
  );
  return buildSitemap(groups, site.origin, site.defaultLocale);
}
