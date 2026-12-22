import { cache } from 'react';
import { getClient, type PreviewParams } from '@optimizely/cms-sdk';
import type { Locale } from '@/lib/locales';
import type { Site } from '@/lib/site';

/**
 * The one place the app reads content from Optimizely Graph.
 *
 * Every function takes the Site and locale as arguments instead of reading request headers, so a
 * result depends only on its arguments. Each is cached for the length of one request (React
 * cache), so a layout, generateMetadata and the page share one Graph round trip. Caching across
 * requests (with revalidation on publish) is a later phase and only needs to change this file.
 *
 * The SDK config and content type registry are set up by cms/registry.ts, which every root layout
 * imports (app/_components/RootDocument.tsx).
 */

/**
 * A content item as Graph returns it (Graph always sends `__typename`). Only `_metadata` is read
 * here; the rest goes to <OptimizelyComponent>.
 */
export type CmsContent = {
  __typename: string;
  _metadata?: { key?: string | null; locale?: string | null; displayName?: string | null; types?: string[] };
  [property: string]: unknown;
};

/** The parts of the SDK's Graph client this module uses. Tests pass a fake. */
export type GraphReader = Pick<ReturnType<typeof getClient>, 'getContentByPath' | 'getContent' | 'request'>;

// ── Pages ────────────────────────────────────────────────────────────────────

/**
 * The page for a locale and slug on a site, or null.
 *
 * Graph files default-locale pages under the site's start page without a prefix ("/vb-demo/") and
 * pages elsewhere in the tree with one ("/en/vb-demo/"). Other locales always carry their route
 * segment ("/fr/vb-demo/"). The lookup, in order:
 *
 *   Default locale:  /<slug>/, then /<default key>/<slug>/
 *   Other locales:   /<segment>/<slug>/ (a translation with the same slug)
 *                    then the default-locale page at /<slug>/ and its translation by key
 *                      (a translation with its own slug: the URL /fr/about-us/ for /fr/a-propos/,
 *                      which is what the language switcher links to, since it keeps the path)
 *                    then that default-locale page itself (not translated yet: render, don't 404)
 *
 * Path lookups are scoped to the site's origin, so a shared path such as "/" resolves to THIS
 * site's page. A lookup by key needs no origin: the key is unique across sites.
 */
export async function findPage(
  client: GraphReader,
  site: Pick<Site, 'origin' | 'defaultLocale'>,
  locale: Pick<Locale, 'key' | 'routeSegment'>,
  slug: readonly string[],
): Promise<CmsContent | null> {
  const host = site.origin;
  const cleanPath = slug.length ? `/${slug.join('/')}/` : '/';
  const isDefault = locale.key === site.defaultLocale;
  const prefixedPath = `/${isDefault ? locale.key : locale.routeSegment}${cleanPath}`;
  const atPath = async (path: string): Promise<CmsContent | null> =>
    ((await client.getContentByPath(path, { host })) ?? [])[0] ?? null;

  if (isDefault) return (await atPath(cleanPath)) ?? (await atPath(prefixedPath));

  const sameSlug = await atPath(prefixedPath);
  if (sameSlug) return sameSlug;

  const defaultPage = await atPath(cleanPath);
  const key = defaultPage?._metadata?.key;
  if (!defaultPage || !key) return defaultPage;

  const translation = await client.getContent({ key, locale: locale.key }).catch((err: unknown) => {
    // Graph's Locales enum lists only languages that have content. A language with none yet
    // (enabled in the CMS, nothing published) is rejected as unknown: that just means no translation.
    if (!isUnknownGraphLocale(err)) console.warn(`[content] translation lookup failed for ${key} (${locale.key})`, err);
    return null;
  });
  return (translation as CmsContent | null) ?? defaultPage;
}

/** Graph's answer when a query names a locale it has no content in: `Value "fr" does not exist in "Locales" enum.` */
function isUnknownGraphLocale(err: unknown): boolean {
  return err instanceof Error && /does not exist in "Locales" enum/.test(err.message);
}

// React cache compares arguments by identity, so the cached function takes plain strings.
const loadPage = cache(
  (origin: string | undefined, defaultLocale: string, localeKey: string, routeSegment: string, slugPath: string) =>
    findPage(
      getClient(),
      { origin, defaultLocale },
      { key: localeKey, routeSegment },
      slugPath ? slugPath.split('/') : [],
    ),
);

/** The page for a locale and slug on a site, or null. See findPage. */
export function getPage(site: Site, locale: Locale, slug: readonly string[]): Promise<CmsContent | null> {
  return loadPage(site.origin, site.defaultLocale, locale.key, locale.routeSegment, slug.join('/'));
}

// ── Navigation ───────────────────────────────────────────────────────────────

/** A published page as the nav needs it (lib/navTree.ts builds the tree). */
export type NavPage = {
  _metadata: {
    displayName: string | null;
    sortOrder: number | null;
    url: { hierarchical: string | null } | null;
  };
};

/** Graph rejects a limit above 100, so large trees are fetched in pages. */
const NAV_PAGE_SIZE = 100;
const NAV_MAX_PAGES = 10;

const NAV_QUERY = /* GraphQL */ `
  query NavTree($host: String, $locale: [String], $limit: Int, $skip: Int) {
    _Page(
      where: {
        _metadata: {
          status: { eq: "Published" }
          locale: { in: $locale }
          url: { base: { eq: $host } }
        }
      }
      orderBy: { _metadata: { sortOrder: ASC } }
      limit: $limit
      skip: $skip
    ) {
      total
      items {
        _metadata {
          displayName
          sortOrder
          url {
            hierarchical
          }
        }
      }
    }
  }
`;

/** Every published page of a site in one locale, in CMS sort order. */
export async function findNavPages(
  client: GraphReader,
  origin: string | undefined,
  localeKey: string,
): Promise<NavPage[]> {
  const pages: NavPage[] = [];
  for (let page = 0; page < NAV_MAX_PAGES; page++) {
    const data = (await client.request(NAV_QUERY, {
      host: origin,
      locale: [localeKey],
      limit: NAV_PAGE_SIZE,
      skip: page * NAV_PAGE_SIZE,
    })) as { _Page?: { total?: number; items?: NavPage[] } } | undefined;
    pages.push(...(data?._Page?.items ?? []));
    if (pages.length >= (data?._Page?.total ?? 0)) break;
  }
  return pages;
}

const loadNavPages = cache((origin: string | undefined, localeKey: string) =>
  findNavPages(getClient(), origin, localeKey),
);

/** Every published page of a site in one locale, in CMS sort order. */
export function getNavPages(site: Site, locale: Pick<Locale, 'key'>): Promise<NavPage[]> {
  return loadNavPages(site.origin, locale.key);
}

// ── Preview ──────────────────────────────────────────────────────────────────

/** The draft the CMS preview URL points at (key, version, locale and preview token in `params`). */
export function getPreview(params: PreviewParams) {
  return getClient().getPreviewContent(params);
}
