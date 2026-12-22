// Locale helpers — the single place that turns the CMS-generated locale data
// (lib/locales.generated.ts) into routing logic. Consumed by proxy.ts, the
// [locale] layout and catch-all page, the nav and the LanguageSwitcher.

import { LOCALES, DEFAULT_LOCALE, type Locale } from './locales.generated';

export { LOCALES, DEFAULT_LOCALE };
export type { Locale };

/** Route segments of all non-default locales (e.g. ["fr", "sv", "ko", ...]). */
export const LOCALE_SEGMENTS: string[] = LOCALES.map((l) => l.routeSegment).filter(Boolean);

/** Find a locale by its key. */
export function findLocale(key: string): Locale | undefined {
  return LOCALES.find((l) => l.key === key);
}

/** The default locale's entry (always present: generate-locales writes it even without CMS access). */
export const DEFAULT_LOCALE_ENTRY: Locale =
  findLocale(DEFAULT_LOCALE) ?? { key: DEFAULT_LOCALE, displayName: DEFAULT_LOCALE, routeSegment: '' };

/**
 * The locale for the `[locale]` route segment. proxy.ts rewrites clean URLs to the default locale's
 * key (/vb-demo -> /en/vb-demo) and passes non-default locales through by their route segment
 * (/fr/vb-demo). Anything else (a path the proxy matcher skips, such as /preview-2) is unknown:
 * undefined, so the page can 404.
 *   localeFromSegment('en') -> en, localeFromSegment('fr') -> fr, localeFromSegment('preview-2') -> undefined
 */
export function localeFromSegment(segment: string): Locale | undefined {
  if (segment === DEFAULT_LOCALE) return DEFAULT_LOCALE_ENTRY;
  return LOCALES.find((l) => l.routeSegment && l.routeSegment === segment);
}

/**
 * URL segment for a locale key. Empty string for the default locale (clean URLs)
 * or unknown keys.
 */
export function localeSegment(key: string): string {
  return findLocale(key)?.routeSegment ?? '';
}

/**
 * Prefix a clean path with a locale's route segment. The default locale (empty
 * segment) is returned unchanged so it keeps clean URLs.
 *   localizePath('/vb-demo/', 'fr') -> '/fr/vb-demo/'
 *   localizePath('/vb-demo/', 'en') -> '/vb-demo/'
 *   localizePath('/', 'sv')         -> '/sv/'
 */
export function localizePath(path: string, localeKey: string): string {
  const segment = localeSegment(localeKey);
  if (!segment) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `/${segment}${clean === '/' ? '/' : clean}`;
}

/**
 * Split a pathname into its locale and the clean (locale-less) path. If the
 * first segment isn't a known non-default locale, the path belongs to the
 * default locale.
 *   stripLocale('/fr/vb-demo/') -> { localeKey: 'fr', cleanPath: '/vb-demo/' }
 *   stripLocale('/vb-demo/')    -> { localeKey: 'en', cleanPath: '/vb-demo/' }
 */
export function stripLocale(pathname: string): { localeKey: string; cleanPath: string } {
  const first = pathname.split('/')[1] ?? '';
  const match = LOCALES.find((l) => l.routeSegment && l.routeSegment === first);
  if (!match) return { localeKey: DEFAULT_LOCALE, cleanPath: pathname };
  const cleanPath = pathname.slice(`/${first}`.length) || '/';
  return { localeKey: match.key, cleanPath };
}
