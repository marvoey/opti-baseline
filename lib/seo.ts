import type { Metadata } from 'next';
import { DEFAULT_LOCALE } from '@/lib/locales';
import { siteConfigFor } from '@/lib/siteConfig';

/** A `url` property as Graph delivers it (an object), or a plain string when set by hand. */
export type UrlValue =
  | string
  | { default?: string | null; base?: string | null; internal?: string | null }
  | null
  | undefined;

/** Resolve a string from a `url` property ('' when empty). */
export function urlOf(value: UrlValue): string {
  if (!value) return '';
  if (typeof value === 'string') return value.trim();
  return (value.default ?? value.internal ?? '').trim();
}

/** Stands in for the site when checking that a path stays on it. Never requested; ".invalid" cannot resolve. */
const SITE_STAND_IN = 'https://site.invalid';

/**
 * Editor-supplied URL (canonical, OG image) -> a value that is safe to put in a meta tag:
 * an absolute http(s) URL or a site-relative path. Anything else (javascript:, data:, protocol-
 * relative "//host", garbage) becomes '' so the caller falls back to its default.
 *
 * "Site-relative" is decided by the URL parser, not by looking for "//": a browser (and Next, when it
 * resolves the path against metadataBase) also reads "/\host" and "/<tab>/host" as "//host", so
 * a path only counts when it still lands on the same origin once resolved.
 */
export function safeUrl(value: UrlValue): string {
  const url = urlOf(value);
  if (!url) return '';
  if (url.startsWith('/')) {
    try {
      return new URL(url, SITE_STAND_IN).origin === SITE_STAND_IN ? url : '';
    } catch {
      return '';
    }
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

/** True when an editor's Robots Directives text says "noindex" (so the page is left out of the sitemap). */
export function isNoindex(value: string | null | undefined): boolean {
  return (value ?? '').toLowerCase().split(',').some((t) => t.trim() === 'noindex');
}

/** "noindex, nofollow" (the editor's free text) -> Next's robots object. Unknown tokens are ignored. */
export function parseRobots(value: string | undefined): Metadata['robots'] {
  const tokens = (value ?? '').toLowerCase().split(',').map((t) => t.trim());
  const robots: { index?: boolean; follow?: boolean } = {};
  if (tokens.includes('noindex')) robots.index = false;
  else if (tokens.includes('index')) robots.index = true;
  if (tokens.includes('nofollow')) robots.follow = false;
  else if (tokens.includes('follow')) robots.follow = true;
  return Object.keys(robots).length ? robots : undefined;
}

/**
 * Site-wide default metadata, set by the root layouts, in the page's language (CMS pages override it
 * in the catch-all's generateMetadata). `metadataBase` turns relative image/canonical paths into the absolute URLs
 * that social crawlers require. openGraph/twitter are replaced, not merged, by a child route,
 * so pages that set their own must repeat the image.
 */
export function defaultMetadata(origin: string | undefined, localeKey: string = DEFAULT_LOCALE): Metadata {
  const siteConfig = siteConfigFor(localeKey);
  const { ogImage, twitterSite } = siteConfig;
  return {
    metadataBase: parseOrigin(origin),
    title: siteConfig.title,
    description: siteConfig.description,
    openGraph: {
      type: 'website',
      siteName: siteConfig.name,
      title: siteConfig.title,
      description: siteConfig.description,
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      site: twitterSite || undefined,
      title: siteConfig.title,
      description: siteConfig.description,
      images: [ogImage.url],
    },
  };
}

/** `new URL(origin)` that returns undefined instead of throwing on a malformed Host header. */
export function parseOrigin(origin: string | undefined): URL | undefined {
  if (!origin) return undefined;
  try {
    return new URL(origin);
  } catch {
    return undefined;
  }
}

/**
 * BCP-47 tag ("en", "sv-SE") -> Open Graph locale ("en_US", "sv_SE"). Facebook and LinkedIn expect
 * language_TERRITORY, so a bare language gets its most likely territory (Intl "maximize": fr -> FR).
 * Returns undefined for a tag Intl cannot parse, so the tag is simply omitted.
 */
export function ogLocale(tag: string | undefined): string | undefined {
  if (!tag) return undefined;
  try {
    const { language, region } = new Intl.Locale(tag).maximize();
    return region ? `${language}_${region}` : undefined;
  } catch {
    return undefined;
  }
}
