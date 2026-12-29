import { cache } from 'react';
import { getClient, type PreviewParams } from '@optimizely/cms-sdk';
import type { PageVersion } from '@/lib/languageUrls';
import type { Locale } from '@/lib/locales';
import { reportWarning, traced, withReporting } from '@/lib/monitoring';
import { isPreviewNotFound } from '@/lib/preview';
import type { Site } from '@/lib/site';
import { readFxConfig } from '@/lib/fx/config';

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
  _metadata?: {
    key?: string | null;
    locale?: string | null;
    displayName?: string | null;
    types?: string[];
    url?: { default?: string | null } | null;
    /** The CMS content variation this item is, or empty for the original. */
    variation?: string | null;
  };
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
  options: { variations?: boolean } = {},
): Promise<CmsContent | null> {
  const host = site.origin;
  const cleanPath = slug.length ? `/${slug.join('/')}/` : '/';
  const isDefault = locale.key === site.defaultLocale;
  const prefixedPath = `/${isDefault ? locale.key : locale.routeSegment}${cleanPath}`;
  const atPath = async (path: string): Promise<CmsContent | null> => {
    if (!options.variations) return ((await client.getContentByPath(path, { host })) ?? [])[0] ?? null;
    return withVariations((await client.getContentByPath(path, { host, variation: { include: 'ALL' } })) ?? []);
  };

  if (isDefault) return (await atPath(cleanPath)) ?? (await atPath(prefixedPath));

  const sameSlug = await atPath(prefixedPath);
  if (sameSlug) return sameSlug;

  const defaultPage = await atPath(cleanPath);
  const key = defaultPage?._metadata?.key;
  if (!defaultPage || !key) return defaultPage;

  const translation = await client.getContent({ key, locale: locale.key }).catch((err: unknown) => {
    // Graph's Locales enum lists only languages that have content. A language with none yet
    // (enabled in the CMS, nothing published) is rejected as unknown: that just means no translation.
    if (!isUnknownGraphLocale(err)) reportWarning('content.translation', err, { key, locale: locale.key });
    return null;
  });
  return (translation as CmsContent | null) ?? defaultPage;
}

// The CMS variations fetched along with a page (see withVariations). A WeakMap keeps them off the content
// object, which goes to <OptimizelyComponent> as it is.
const variationsByPage = new WeakMap<CmsContent, CmsContent[]>();

/**
 * From the items Graph returns for a path with `variation: { include: ALL }`: the original (the item with
 * no variation), with the variations remembered for pageVariations(). A path with only variations and no
 * published original is null, as it is without variations: a variation is never shown by accident.
 */
function withVariations(items: CmsContent[]): CmsContent | null {
  const original = items.find((item) => !item._metadata?.variation) ?? null;
  const variations = items.filter((item) => item._metadata?.variation);
  if (original && variations.length) variationsByPage.set(original, variations);
  return original;
}

/**
 * The CMS variations of a page that getPage fetched with it. Empty when variations were not asked for
 * (Feature Experimentation is off), the page has none, or it was found by key (an untranslated page's
 * translation: the SDK's key lookup has no variation option).
 */
export function pageVariations(page: CmsContent): CmsContent[] {
  return variationsByPage.get(page) ?? [];
}

/** Graph's answer when a query names a locale it has no content in: `Value "fr" does not exist in "Locales" enum.` */
function isUnknownGraphLocale(err: unknown): boolean {
  return err instanceof Error && /does not exist in "Locales" enum/.test(err.message);
}

// React cache compares arguments by identity, so the cached function takes plain strings.
const loadPage = cache(
  (
    origin: string | undefined,
    defaultLocale: string,
    localeKey: string,
    routeSegment: string,
    slugPath: string,
    variations: boolean,
  ) =>
    // A failed read is logged with the page it was for, then thrown on to the error page.
    withReporting('content.page', { path: slugPath ? `/${slugPath}/` : '/', locale: localeKey, host: origin }, () =>
      findPage(
        getClient(),
        { origin, defaultLocale },
        { key: localeKey, routeSegment },
        slugPath ? slugPath.split('/') : [],
        { variations },
      ),
    ),
);

/**
 * The page for a locale and slug on a site, or null. See findPage. With Feature Experimentation on
 * (OPTIMIZELY_FX_SDK_KEY set), the page's CMS variations come along in the same query (pageVariations);
 * which one a visitor sees is decided in lib/fx/pageVariation.ts.
 */
export function getPage(site: Site, locale: Locale, slug: readonly string[]): Promise<CmsContent | null> {
  const variations = readFxConfig() !== null;
  return loadPage(site.origin, site.defaultLocale, locale.key, locale.routeSegment, slug.join('/'), variations);
}

// ── Language versions of a page (hreflang)

const VERSIONS_QUERY = /* GraphQL */ `
  query PageVersions($key: String!) {
    _Page(where: { _metadata: { key: { eq: $key }, status: { eq: "Published" } } }, limit: 100) {
      items {
        _metadata {
          locale
          url {
            hierarchical
          }
        }
        ... on BlankExperience {
          RobotsDirectives
        }
        ... on Page {
          RobotsDirectives
        }
      }
    }
  }
`;

/**
 * Every published language version of one page, by its key, in one request. Unlike a path lookup
 * this needs no site origin (a key is unique across sites) and no locale list: Graph answers with
 * the languages the page actually exists in, so the `Locales` enum is never involved.
 */
export async function findPageVersions(client: GraphReader, key: string): Promise<PageVersion[]> {
  const data = (await client.request(VERSIONS_QUERY, { key })) as { _Page?: { items?: PageVersion[] } } | undefined;
  return data?._Page?.items ?? [];
}

const loadPageVersions = cache((key: string) =>
  traced('app.content.versions', { key }, () => findPageVersions(getClient(), key)).catch((err: unknown) => {
    // The hreflang links are a bonus: a Graph hiccup here must not take the page down with it.
    reportWarning('content.versions', err, { key });
    return [] as PageVersion[];
  }),
);

/** Every published language version of a page, for its hreflang links. Empty when the lookup fails. */
export function getPageVersions(key: string): Promise<PageVersion[]> {
  return loadPageVersions(key);
}

// ── CMS variations of a page (the FX panel in /preview) ──

const VARIATION_NAMES_QUERY = /* GraphQL */ `
  query PageVariationNames($key: String!) {
    _Content(
      where: { _metadata: { key: { eq: $key }, status: { eq: "Published" } } }
      variation: { include: ALL }
      limit: 100
    ) {
      items {
        _metadata {
          variation
        }
      }
    }
  }
`;

/**
 * The names of a page's published CMS variations (any language), each once, sorted. The original page has
 * no variation name and is left out.
 */
export async function findVariationNames(client: GraphReader, key: string): Promise<string[]> {
  const data = (await client.request(VARIATION_NAMES_QUERY, { key })) as
    | { _Content?: { items?: { _metadata?: { variation?: string | null } | null }[] } }
    | undefined;
  const names = (data?._Content?.items ?? []).map((item) => item._metadata?.variation?.trim() ?? '').filter(Boolean);
  return [...new Set(names)].sort();
}

/** See findVariationNames. Not cached: the preview panel wants what was published a moment ago. */
export function getVariationNames(key: string): Promise<string[]> {
  return withReporting('content.variations', { key }, () => findVariationNames(getClient(), key));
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

// Only traced here: getNavTree (lib/navTree.ts) catches a failure and logs it.
const loadNavPages = cache((origin: string | undefined, localeKey: string) =>
  traced('app.content.nav', { locale: localeKey, host: origin }, () => findNavPages(getClient(), origin, localeKey)),
);

/** Every published page of a site in one locale, in CMS sort order. */
export function getNavPages(site: Site, locale: Pick<Locale, 'key'>): Promise<NavPage[]> {
  return loadNavPages(site.origin, locale.key);
}

// ── Sitemap ──────────────────────────────────────────────────────────────────

/** A published page as the sitemap needs it (lib/sitemap.ts builds the entries). */
export type SitemapPage = {
  _metadata: {
    key: string | null;
    url: { hierarchical: string | null } | null;
    lastModified: string | null;
  };
  /** The editor's Robots Directives. Only the page types that have the field return it. */
  RobotsDirectives?: string | null;
};

/** Graph rejects a limit above 100. A sitemap file may hold 50,000 URLs; 5,000 per locale is plenty for a demo. */
const SITEMAP_PAGE_SIZE = 100;
const SITEMAP_MAX_PAGES = 50;

const SITEMAP_QUERY = /* GraphQL */ `
  query SitemapPages($host: String, $locale: [String], $limit: Int, $skip: Int) {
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
          key
          url {
            hierarchical
          }
          lastModified
        }
        ... on BlankExperience {
          RobotsDirectives
        }
        ... on Page {
          RobotsDirectives
        }
      }
    }
  }
`;

/** Every published page of a site in one locale (own translations only, not language fallbacks). */
export async function findSitemapPages(
  client: GraphReader,
  origin: string | undefined,
  localeKey: string,
): Promise<SitemapPage[]> {
  const pages: SitemapPage[] = [];
  for (let page = 0; page < SITEMAP_MAX_PAGES; page++) {
    const data = (await client.request(SITEMAP_QUERY, {
      host: origin,
      locale: [localeKey],
      limit: SITEMAP_PAGE_SIZE,
      skip: page * SITEMAP_PAGE_SIZE,
    })) as { _Page?: { total?: number; items?: SitemapPage[] } } | undefined;
    const items = data?._Page?.items ?? [];
    pages.push(...items);
    if (!items.length || pages.length >= (data?._Page?.total ?? 0)) break;
  }
  return pages;
}

const loadSitemapPages = cache((origin: string | undefined, localeKey: string) =>
  withReporting('content.sitemap', { locale: localeKey, host: origin }, () =>
    findSitemapPages(getClient(), origin, localeKey),
  ),
);

/** Every published page of a site in one locale, for the sitemap. */
export function getSitemapPages(site: Site, locale: Pick<Locale, 'key'>): Promise<SitemapPage[]> {
  return loadSitemapPages(site.origin, locale.key);
}
// ── Preview ──────────────────────────────────────────────────────────────────

/** The part of the SDK's Graph client the preview reads. Tests pass a fake. */
export type PreviewReader = Pick<ReturnType<typeof getClient>, 'getPreviewContent'>;

/**
 * How long to wait before each new attempt when Graph has not indexed the version the CMS points
 * at (300 ms, then 600 ms, 1 s and 1.5 s: up to 3.4 s in all, five attempts).
 */
export const PREVIEW_RETRY_DELAYS_MS: readonly number[] = [300, 600, 1000, 1500];

/**
 * The draft the CMS preview URL points at (key, version, locale and preview token in `params`).
 *
 * Two things the SDK does not do on its own, both found against a live CMS:
 *
 * - Graph indexes a save a moment after the CMS reports it, so a read right after a save can fail
 *   with "could not be found". That failure is retried with a short back-off (see
 *   PREVIEW_RETRY_DELAYS_MS); any other error is thrown at once.
 * - Media (images, video, files) is locale-neutral: Graph indexes it with locale "" and the CMS
 *   sends `loc=` empty, or, on some versions, the editor's own locale. The SDK's stored query
 *   treats an empty locale as "not set" and finds nothing, so media is read with `stored: false`
 *   and `loc: ''`. A page is read as the CMS asked; if that finds nothing, the locale-neutral
 *   read gets its turn, which covers media sent with a locale.
 *
 * Graph stores keys without hyphens, so a hyphenated key is normalised.
 */
export async function fetchPreview(
  client: PreviewReader,
  params: PreviewParams,
  { delays = PREVIEW_RETRY_DELAYS_MS, sleep = defaultSleep }: { delays?: readonly number[]; sleep?: (ms: number) => Promise<void> } = {},
): Promise<CmsContent> {
  const key = String(params.key ?? '').replace(/-/g, '');
  const asSent = { ...params, key } as PreviewParams;
  const neutral = { ...params, key, loc: '' } as PreviewParams;

  const readOnce = async (): Promise<CmsContent> => {
    if (!params.loc) return (await client.getPreviewContent(neutral, { stored: false })) as CmsContent;
    try {
      return (await client.getPreviewContent(asSent)) as CmsContent;
    } catch (err) {
      if (!isPreviewNotFound(err)) throw err;
      try {
        return (await client.getPreviewContent(neutral, { stored: false })) as CmsContent;
      } catch {
        throw err; // not media either: report the first failure
      }
    }
  };

  for (let attempt = 0; ; attempt++) {
    try {
      return await readOnce();
    } catch (err) {
      if (!isPreviewNotFound(err) || attempt >= delays.length) throw err;
      await sleep(delays[attempt]);
    }
  }
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The draft the CMS preview URL points at. See fetchPreview. */
export function getPreview(params: PreviewParams): Promise<CmsContent> {
  // The preview token is not part of what is logged or traced.
  return withReporting('content.preview', { key: params.key, version: params.ver, locale: params.loc }, () =>
    fetchPreview(getClient(), params),
  );
}