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

/**
 * True when the page being shown is in another language than the URL asks for: the language has no
 * translation of it yet, so the default-language page is served instead (lib/cms/content.ts, findPage).
 * An unknown content language (no `_metadata.locale`) counts as "not a fallback".
 */
export function isLanguageFallback(contentLocale: string | null | undefined, routeLocaleKey: string): boolean {
  return Boolean(contentLocale) && contentLocale!.toLowerCase() !== routeLocaleKey.toLowerCase();
}

/**
 * The canonical path of the page served for a route (the editor's own CanonicalUrl, when set, wins
 * over this): the URL asked for, with one exception. A language with no translation yet shows the
 * default-language page at /sv/about/, and that is the same page as /about/, so it names /about/ as
 * the original. Otherwise a search engine sees two URLs with identical text, each claiming to be the
 * original, and has to guess which to keep.
 *
 * The fallback page is always the default-language page at the same slug (see findPage), and the
 * default language is served without a prefix, so its path is the slug alone.
 *   canonicalPath(sv, 'sv', ['about']) -> '/sv/about/'  (a Swedish page: its own URL)
 *   canonicalPath(sv, 'en', ['about']) -> '/about/'     (no Swedish page yet: the English one)
 */
export function canonicalPath(
  routeLocale: Pick<Locale, 'key' | 'routeSegment'>,
  contentLocale: string | null | undefined,
  slug: readonly string[],
): string {
  const clean = slug.length ? `/${slug.join('/')}/` : '/';
  if (isLanguageFallback(contentLocale, routeLocale.key) || !routeLocale.routeSegment) return clean;
  return `/${routeLocale.routeSegment}${clean}`;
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
