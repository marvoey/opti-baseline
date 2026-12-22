import type { MetadataRoute } from 'next';
import type { SitemapPage } from '@/lib/cms/content';
import type { Locale } from '@/lib/locales';
import { languageAlternates, publicPath } from '@/lib/languageUrls';
import { isNoindex } from '@/lib/seo';

/** One locale's published pages, as lib/cms/content.ts returns them. */
export type LocalePages = { locale: Locale; pages: SitemapPage[] };

type Entry = MetadataRoute.Sitemap[number];

/**
 * The sitemap entries for a site, from its published pages in each locale. Pure.
 *
 * - Pages whose Robots Directives say noindex are left out, as are pages without a URL.
 * - A URL appears once.
 * - A page that exists in more than one locale (same key) lists all its versions as alternates, the
 *   hreflang links search engines use to show the right language, plus x-default for the default
 *   locale's version. A page in one locale only gets none.
 */
export function buildSitemap(groups: LocalePages[], origin: string, defaultLocaleKey: string): MetadataRoute.Sitemap {
  const entries: Entry[] = [];
  const seen = new Set<string>();
  /** page key -> locale key -> URL */
  const versions = new Map<string, Map<string, string>>();
  const keyOfEntry = new Map<Entry, string>();

  for (const { locale, pages } of groups) {
    for (const page of pages) {
      const graphPath = page._metadata.url?.hierarchical;
      if (!graphPath || isNoindex(page.RobotsDirectives)) continue;

      const url = `${origin}${publicPath(graphPath, locale, defaultLocaleKey)}`;
      if (seen.has(url)) continue;
      seen.add(url);

      const modified = page._metadata.lastModified ? new Date(page._metadata.lastModified) : undefined;
      const entry: Entry = { url, ...(modified && !Number.isNaN(modified.getTime()) ? { lastModified: modified } : {}) };
      entries.push(entry);

      const key = page._metadata.key;
      if (key) {
        keyOfEntry.set(entry, key);
        const byLocale = versions.get(key) ?? new Map<string, string>();
        byLocale.set(locale.key, url);
        versions.set(key, byLocale);
      }
    }
  }

  for (const entry of entries) {
    const byLocale = versions.get(keyOfEntry.get(entry) ?? '');
    const languages = byLocale && languageAlternates(Object.fromEntries(byLocale), defaultLocaleKey);
    if (languages) entry.alternates = { languages };
  }
  return entries;
}
