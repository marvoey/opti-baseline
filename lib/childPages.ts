import { unstable_cache } from 'next/cache';
import { getClient } from '@optimizely/cms-sdk';
import { DEFAULT_LOCALE, localizePath } from './locales';
import { resolveImage, type SgeImageSource, type UrlValue } from '../cms/sgeMedia';

/**
 * The published pages directly under a page, for the [SGE] Listing Page
 * (cms/SgeListingPage.tsx). One Optimizely Graph query by parent key
 * (`_metadata.container`), so it finds exactly the direct children, also when the
 * listing page itself is a draft in Visual Builder.
 *
 * Each card is built from the child page itself, so editors never fill a list by hand:
 *   title  the page name
 *   text   MetaDescription, else the subheading of the first hero banner
 *   image  OgImageUrl, else the first Media + Text image, else the first hero banner image
 *          (heroes are wide strips, so they are the last choice)
 *   link   the page URL
 *
 * Cached like the main navigation (10 seconds, tag 'nav-tree'), so publishing,
 * renaming, moving or reordering a child shows up as soon as Graph has indexed it.
 * Relative imports only: cms:push bundles this file through cms/SgeListingPage.tsx.
 */

export type ChildSort = 'tree' | 'name' | 'newest';

export type ChildPage = {
  key: string;
  title: string;
  text: string;
  href: string;
  image: SgeImageSource | null;
};

const REVALIDATE_SECONDS = 10;
/** Graph rejects a limit above 100. */
const LIMIT = 100;

const QUERY = /* GraphQL */ `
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

  query ChildPages($key: String, $locale: [String], $limit: Int) {
    _Page(
      where: {
        _metadata: {
          container: { eq: $key }
          status: { eq: "Published" }
          locale: { in: $locale }
        }
      }
      limit: $limit
    ) {
      items {
        _metadata {
          key
          displayName
          sortOrder
          published
          url { hierarchical }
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
    url?: { hierarchical?: string | null } | null;
  } | null;
  MetaDescription?: string | null;
  OgImageUrl?: UrlValue;
  composition?: { nodes?: Node[] | null } | null;
};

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

function toChild(page: GraphChild, locale: string): (ChildPage & { sortOrder: number; published: number }) | null {
  const meta = page._metadata;
  const path = meta?.url?.hierarchical;
  if (!meta?.key || !path) return null;
  const components = componentsOf(page.composition?.nodes);
  const hero = components.find((c) => c.__typename === 'SgeHeroBanner');
  const mediaText = components.find((c) => c.__typename === 'SgeMediaText' && imageOf(c));
  return {
    key: meta.key,
    title: meta.displayName?.trim() || path,
    text: page.MetaDescription?.trim() || hero?.Subheading?.trim() || '',
    href: localizePath(cleanPath(path), locale),
    image: ogImage(page.OgImageUrl) ?? imageOf(mediaText) ?? imageOf(hero),
    sortOrder: meta.sortOrder ?? 0,
    published: meta.published ? Date.parse(meta.published) || 0 : 0,
  };
}

const fetchChildPages = unstable_cache(
  async (parentKey: string, locale: string): Promise<(ChildPage & { sortOrder: number; published: number })[]> => {
    const data = (await getClient().request(QUERY, { key: parentKey, locale: [locale], limit: LIMIT })) as
      | { _Page?: { items?: GraphChild[] } }
      | undefined;
    const children = (data?._Page?.items ?? [])
      .map((page) => toChild(page, locale))
      .filter((c): c is NonNullable<typeof c> => c !== null);
    // Not translated yet: list the default-locale children rather than nothing.
    if (!children.length && locale !== DEFAULT_LOCALE) return fetchChildPages(parentKey, DEFAULT_LOCALE);
    return children;
  },
  ['sge-child-pages'],
  { revalidate: REVALIDATE_SECONDS, tags: ['nav-tree', 'child-pages'] },
);

/**
 * The direct children of a page, sorted and trimmed. Never throws: on a Graph failure
 * the list is just empty (the rest of the page still renders).
 */
export async function getChildPages(
  parentKey: string,
  { locale = DEFAULT_LOCALE, sort = 'tree', max }: { locale?: string; sort?: ChildSort; max?: number | null } = {},
): Promise<ChildPage[]> {
  if (!parentKey) return [];
  try {
    const children = [...(await fetchChildPages(parentKey, locale))];
    const byName = (a: ChildPage, b: ChildPage) => a.title.localeCompare(b.title);
    if (sort === 'name') children.sort(byName);
    else if (sort === 'newest') children.sort((a, b) => b.published - a.published || byName(a, b));
    else children.sort((a, b) => a.sortOrder - b.sortOrder || byName(a, b));
    const limited = max && max > 0 ? children.slice(0, max) : children;
    return limited.map((c) => ({ key: c.key, title: c.title, text: c.text, href: c.href, image: c.image }));
  } catch (err) {
    console.error('[childPages] failed to load the child pages of', parentKey, err);
    return [];
  }
}
