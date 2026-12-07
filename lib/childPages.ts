import { unstable_cache } from 'next/cache';
import { getClient } from '@optimizely/cms-sdk';
import { DEFAULT_LOCALE, localizePath } from './locales';
import { resolveImage, type SgeImageSource, type UrlValue } from '../cms/sgeMedia';

/**
 * The pages directly under a page, for the [SGE] Listing Page
 * (cms/SgeListingPage.tsx). One Optimizely Graph query by parent key
 * (`_metadata.container`), so it finds exactly the direct children, also when the
 * listing page itself is a draft in Visual Builder.
 *
 * Two modes:
 *   public   the published, unexpired children only, cached like the main navigation
 *            (10 seconds, tag 'nav-tree'), so publishing, renaming, moving or reordering a
 *            child shows up as soon as Graph has indexed it. (Graph already hides expired
 *            content from the single key; the expiry check here also covers the cache window.)
 *   preview  with the CMS preview token (Visual Builder edit or preview), the LATEST version
 *            of every child: a saved draft wins over the published version, a page that was
 *            never published is listed, and so is an expired page (stop-publish date passed).
 *            Never cached (the token is per request and expires after five minutes). Cards are
 *            flagged `draft` (not published) and/or `expired`, so the UI can badge them.
 *
 * Each card is built from the child page itself, so editors never fill a list by hand:
 *   title  the page name
 *   text   MetaDescription, else the subheading of the first hero banner
 *   image  OgImageUrl, else the first Media + Text image, else the first hero banner image
 *          (heroes are wide strips, so they are the last choice)
 *   link   the page URL
 *
 * Relative imports only: cms:push bundles this file through cms/SgeListingPage.tsx.
 */

export type ChildSort = 'tree' | 'name' | 'newest';

export type ChildPage = {
  key: string;
  title: string;
  text: string;
  href: string;
  image: SgeImageSource | null;
  /** Preview only: the card shows a version that is not published (a newer draft, or a new page). */
  draft: boolean;
  /** Preview only: the page's stop-publish date has passed, so visitors no longer see it. */
  expired: boolean;
};

type SortableChild = Omit<ChildPage, 'expired'> & {
  sortOrder: number;
  published: number;
  /** Stop-publish time in ms, 0 when the page never expires. Compared with "now" per request. */
  expiresAt: number;
};

const REVALIDATE_SECONDS = 10;
/** Graph rejects a limit above 100; preview returns every version, so it pages. */
const PAGE_SIZE = 100;
const MAX_PAGES = 10;

/** Versions never shown in preview: superseded published versions. */
const SKIP_STATUSES = new Set(['previous']);

const query = (preview: boolean) => /* GraphQL */ `
  fragment ChildPageImage on CompositionComponentNode {
    component {
      __typename
      ... on SgeHeroBanner {
        Subheading
        ImageMedia { url { default } }
        ImageUrl { default }
      }
      ... on SgeMediaText {
        ImageMedia { url { default } }
        ImageUrl { default }
      }
    }
  }

  query ${preview ? 'ChildPagesPreview' : 'ChildPages'}($key: String, $locale: [String], $limit: Int, $skip: Int) {
    _Page(
      where: {
        _metadata: {
          container: { eq: $key }
          ${preview ? '' : 'status: { eq: "Published" }'}
          locale: { in: $locale }
        }
      }
      limit: $limit
      skip: $skip
    ) {
      total
      items {
        _metadata {
          key
          displayName
          sortOrder
          published
          lastModified
          version
          status
          changeset
          url { hierarchical }
          ... on InstanceMetadata { expired }
        }
        ... on BlankExperience { MetaDescription OgImageUrl { default } }
        ... on SgeListingPage { MetaDescription OgImageUrl { default } }
        ... on _IExperience {
          composition {
            nodes {
              ...ChildPageImage
              ... on CompositionStructureNode {
                nodes {
                  ...ChildPageImage
                  ... on CompositionStructureNode {
                    nodes {
                      ...ChildPageImage
                      ... on CompositionStructureNode { nodes { ...ChildPageImage } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`;

const PUBLISHED_QUERY = query(false);
const PREVIEW_QUERY = query(true);

type MediaField = { url?: { default?: string | null } | null } | null;
type Component = {
  __typename?: string;
  Subheading?: string | null;
  ImageMedia?: MediaField;
  ImageUrl?: UrlValue;
};
type Node = { component?: Component | null; nodes?: Node[] | null };
type GraphChild = {
  _metadata?: {
    key?: string | null;
    displayName?: string | null;
    sortOrder?: number | null;
    published?: string | null;
    lastModified?: string | null;
    version?: string | null;
    status?: string | null;
    changeset?: string | null;
    url?: { hierarchical?: string | null } | null;
    /** Stop-publish date (InstanceMetadata). In the CMS it applies to every version of the page. */
    expired?: string | null;
  } | null;
  MetaDescription?: string | null;
  OgImageUrl?: UrlValue;
  composition?: { nodes?: Node[] | null } | null;
};
type GraphResponse = { _Page?: { total?: number | null; items?: GraphChild[] | null } } | undefined;

/** Every component in a composition, in page order (sections, rows and columns are walked). */
function componentsOf(nodes: Node[] | null | undefined): Component[] {
  const out: Component[] = [];
  for (const node of nodes ?? []) {
    if (node.component) out.push(node.component);
    if (node.nodes) out.push(...componentsOf(node.nodes));
  }
  return out;
}

const imageOf = (c: Component | undefined) => (c ? resolveImage(c.ImageMedia, c.ImageUrl) : null);

/** An image URL typed by an editor (OgImageUrl): CMS media is resized, anything else is shown as is. */
function ogImage(value: UrlValue): SgeImageSource | null {
  const src = (typeof value === 'string' ? value : value?.default ?? '').trim();
  if (!src) return null;
  const cmsAsset = /\/(globalassets|siteassets)\//.test(src);
  return { src, width: null, height: null, legacy: !cmsAsset };
}

/** "/en/a/b/" or "/a/b/" -> "/a/b/" (drops the default-locale prefix, as the main navigation does). */
function cleanPath(path: string): string {
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === DEFAULT_LOCALE) parts.shift();
  return parts.length ? `/${parts.join('/')}/` : '/';
}

const time = (iso: string | null | undefined) => (iso ? Date.parse(iso) || 0 : 0);
const isPublished = (page: GraphChild) => page._metadata?.status?.toLowerCase() === 'published';
const isExpiredAt = (expiresAt: number, now: number) => expiresAt > 0 && expiresAt <= now;

/**
 * @param publishedAt  when the page was (last) published; for a draft this comes from the
 *                     page's published version, so "Newest first" keeps a stable order.
 * @param expiresAt    stop-publish time in ms (0 = never); for a draft this comes from any
 *                     version of the page, since the CMS applies expiry to all versions.
 * @param allowNoUrl   preview only: list a never-published page even if Graph has no URL for it yet.
 */
function toChild(
  page: GraphChild,
  locale: string,
  publishedAt: number,
  expiresAt: number,
  allowNoUrl = false,
): SortableChild | null {
  const meta = page._metadata;
  const path = meta?.url?.hierarchical;
  if (!meta?.key || (!path && !allowNoUrl)) return null;
  const components = componentsOf(page.composition?.nodes);
  const hero = components.find((c) => c.__typename === 'SgeHeroBanner');
  const mediaText = components.find((c) => c.__typename === 'SgeMediaText' && imageOf(c));
  return {
    key: meta.key,
    title: meta.displayName?.trim() || path || 'Untitled page',
    text: page.MetaDescription?.trim() || hero?.Subheading?.trim() || '',
    href: path ? localizePath(cleanPath(path), locale) : '#',
    image: ogImage(page.OgImageUrl) ?? imageOf(mediaText) ?? imageOf(hero),
    draft: !isPublished(page),
    sortOrder: meta.sortOrder ?? 0,
    published: publishedAt,
    expiresAt,
  };
}

/**
 * Preview: Graph returns every version of every child (published, drafts, superseded
 * versions, expired pages). Keep one per page: the most recently saved version, ignoring
 * superseded published versions and versions that belong to a project (changeset) other
 * than the common draft.
 */
function latestVersions(items: GraphChild[], locale: string): SortableChild[] {
  const byKey = new Map<string, GraphChild[]>();
  for (const item of items) {
    const meta = item._metadata;
    if (!meta?.key) continue;
    if (SKIP_STATUSES.has(meta.status?.toLowerCase() ?? '')) continue;
    if (meta.changeset && meta.changeset !== 'default') continue;
    byKey.set(meta.key, [...(byKey.get(meta.key) ?? []), item]);
  }

  const out: SortableChild[] = [];
  for (const versions of byKey.values()) {
    const latest = versions.reduce((a, b) => {
      const byTime = time(b._metadata?.lastModified) - time(a._metadata?.lastModified);
      if (byTime) return byTime > 0 ? b : a;
      return Number(b._metadata?.version) > Number(a._metadata?.version) ? b : a;
    });
    const live = versions.find(isPublished);
    const publishedAt = time(live?._metadata?.published) || time(latest._metadata?.lastModified);
    // Expiry is set on the page, not per version: take it from the latest version, else any.
    const expiresAt = time(latest._metadata?.expired) || Math.max(0, ...versions.map((v) => time(v._metadata?.expired)));
    // A draft of a published page has the same URL; borrow it if Graph left the draft's empty.
    const withUrl =
      latest._metadata?.url?.hierarchical || !live
        ? latest
        : { ...latest, _metadata: { ...latest._metadata, url: live._metadata?.url } };
    const child = toChild(withUrl, locale, publishedAt, expiresAt, true);
    if (child) out.push(child);
  }
  return out;
}

/**
 * Preview requests carry the editor's preview token as a Bearer credential. The SDK's own
 * preview-token path sends only that header, so a small auth resolver is used instead to
 * also send `cg-include-expired: true`: Graph then returns expired pages explicitly rather
 * than by a server-side default. A per-request client, since the token is per request.
 */
const previewClient = (previewToken: string) =>
  getClient({
    auth: () => ({ Authorization: `Bearer ${previewToken}`, 'cg-include-expired': 'true' }),
  });

async function requestAll(gql: string, parentKey: string, locale: string, previewToken?: string) {
  const client = previewToken ? previewClient(previewToken) : getClient();
  const items: GraphChild[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const data = (await client.request(
      gql,
      { key: parentKey, locale: [locale], limit: PAGE_SIZE, skip: page * PAGE_SIZE },
      undefined,
      // Never let Graph's edge cache serve a token-scoped answer.
      previewToken ? false : undefined,
    )) as GraphResponse;
    const batch = data?._Page?.items ?? [];
    items.push(...batch);
    if (!batch.length || items.length >= (data?._Page?.total ?? 0)) break;
  }
  return items;
}

const fetchPublishedChildPages = unstable_cache(
  async (parentKey: string, locale: string): Promise<SortableChild[]> => {
    const items = await requestAll(PUBLISHED_QUERY, parentKey, locale);
    const children = items
      .map((page) => toChild(page, locale, time(page._metadata?.published), time(page._metadata?.expired)))
      .filter((c): c is SortableChild => c !== null);
    // Not translated yet: list the default-locale children rather than nothing.
    if (!children.length && locale !== DEFAULT_LOCALE) return fetchPublishedChildPages(parentKey, DEFAULT_LOCALE);
    return children;
  },
  ['sge-child-pages'],
  { revalidate: REVALIDATE_SECONDS, tags: ['nav-tree', 'child-pages'] },
);

async function fetchPreviewChildPages(parentKey: string, locale: string, previewToken: string): Promise<SortableChild[]> {
  const children = latestVersions(await requestAll(PREVIEW_QUERY, parentKey, locale, previewToken), locale);
  if (!children.length && locale !== DEFAULT_LOCALE) return fetchPreviewChildPages(parentKey, DEFAULT_LOCALE, previewToken);
  return children;
}

/**
 * The direct children of a page, sorted and trimmed. Never throws: on a Graph failure
 * the list is just empty (the rest of the page still renders).
 *
 * Pass `previewToken` (the CMS preview token of the current request) to list the latest
 * draft of every child, expired pages included, instead of the published, live ones.
 */
export async function getChildPages(
  parentKey: string,
  {
    locale = DEFAULT_LOCALE,
    sort = 'tree',
    max,
    previewToken,
  }: { locale?: string; sort?: ChildSort; max?: number | null; previewToken?: string | null } = {},
): Promise<ChildPage[]> {
  if (!parentKey) return [];
  try {
    const now = Date.now();
    const children = previewToken
      ? await fetchPreviewChildPages(parentKey, locale, previewToken)
      : (await fetchPublishedChildPages(parentKey, locale)).filter((c) => !isExpiredAt(c.expiresAt, now));
    const byName = (a: SortableChild, b: SortableChild) => a.title.localeCompare(b.title);
    if (sort === 'name') children.sort(byName);
    else if (sort === 'newest') children.sort((a, b) => b.published - a.published || byName(a, b));
    else children.sort((a, b) => a.sortOrder - b.sortOrder || byName(a, b));
    const limited = max && max > 0 ? children.slice(0, max) : children;
    return limited.map((c) => ({
      key: c.key,
      title: c.title,
      text: c.text,
      href: c.href,
      image: c.image,
      draft: c.draft,
      expired: isExpiredAt(c.expiresAt, now),
    }));
  } catch (err) {
    console.error(`[childPages] failed to load the ${previewToken ? 'preview' : 'published'} child pages of`, parentKey, err);
    return [];
  }
}
