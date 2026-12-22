import type { Locale } from '@/lib/locales';
import { segmentsOf } from '@/lib/navTree';
import { isNoindex } from '@/lib/seo';

/**
 * Where a page lives in each language, and the hreflang map built from that. Pure.
 *
 * Used twice, so the two never disagree: the sitemap (lib/sitemap.ts) lists the alternates of each
 * URL, and the page's own <head> (generateMetadata in the catch-all) emits the same links.
 */

/**
 * The public URL path of a page, the one the site serves it at (and puts in its canonical tag):
 * Graph's "/en/elsewhere/" is served at "/elsewhere/", "/es/contact/" stays, and the start page is
 * "/" or "/es/". Always ends with a slash (trailingSlash in next.config.ts).
 */
export function publicPath(graphPath: string, locale: Pick<Locale, 'routeSegment'>, defaultLocaleKey: string): string {
  const segments = segmentsOf(graphPath, locale, defaultLocaleKey);
  const clean = segments.length ? `/${segments.join('/')}/` : '/';
  return locale.routeSegment ? `/${locale.routeSegment}${clean}` : clean;
}

/**
 * The hreflang map for one page: locale key -> URL, plus "x-default" (the default language's
 * version, for visitors whose language the site does not have). Undefined for a page that exists
 * in one language only: search engines want alternates only where there is an alternative.
 */
export function languageAlternates(
  urlByLocale: Readonly<Record<string, string>>,
  defaultLocaleKey: string,
): Record<string, string> | undefined {
  if (Object.keys(urlByLocale).length < 2) return undefined;
  const languages: Record<string, string> = { ...urlByLocale };
  const fallback = urlByLocale[defaultLocaleKey];
  if (fallback) languages['x-default'] = fallback;
  return languages;
}

/** One published language version of a page, as lib/cms/content.ts returns it. */
export type PageVersion = {
  _metadata: { locale: string | null; url: { hierarchical: string | null } | null };
  /** The editor's Robots Directives. Only the page types that have the field return it. */
  RobotsDirectives?: string | null;
};

/**
 * The hreflang links for a page's <head>, from all its published versions. Relative paths: the root
 * layout's metadataBase turns them into absolute URLs.
 *
 * Left out of the map: a version in a language the site has not enabled, a version without a URL,
 * and a noindex version (a search engine must not be pointed at a page it is told to skip).
 *
 * Undefined, so no tags at all, when the page being served is not itself one of the versions: a
 * language with no translation yet shows the default-language page, and a page that says "this is
 * not the same page as /es/x/" must not claim to be the Spanish one.
 */
export function pageAlternates(
  versions: readonly PageVersion[],
  locales: readonly Locale[],
  currentLocaleKey: string,
  defaultLocaleKey: string,
): Record<string, string> | undefined {
  const urlByLocale: Record<string, string> = {};
  for (const version of versions) {
    const locale = locales.find((l) => l.key === version._metadata.locale);
    const path = version._metadata.url?.hierarchical;
    if (!locale || !path || isNoindex(version.RobotsDirectives)) continue;
    urlByLocale[locale.key] = publicPath(path, locale, defaultLocaleKey);
  }
  if (!(currentLocaleKey in urlByLocale)) return undefined;
  return languageAlternates(urlByLocale, defaultLocaleKey);
}
