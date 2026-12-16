import { unstable_cache } from 'next/cache';
import { getClient } from '@optimizely/cms-sdk';

/**
 * Customer stories for the Customer Stories listing (LogStoryListingBlock).
 *
 * A story is any published BlankExperience below the listing page whose composition holds a
 * LogStoryHeaderBlock: the header carries the title, excerpt, photo, brand and topics. One Graph query
 * (paged by 100) per host, listing path and locale, cached for REVALIDATE_SECONDS or until
 * revalidateTag('log-stories').
 */

export type StoryCard = {
  key: string;
  href: string;
  title: string;
  excerpt: string;
  image: string | null;
  topics: string[];
  brand: string | null;
  date: string | null;
  order: number | null;
};

const REVALIDATE_SECONDS = 60;
const PAGE_SIZE = 100;

const QUERY = /* GraphQL */ `
  query LogStories($host: String, $prefix: String, $locale: [Locales], $limit: Int, $skip: Int) {
    BlankExperience(
      where: { _metadata: { status: { eq: "Published" }, url: { base: { eq: $host }, hierarchical: { startsWith: $prefix } } } }
      locale: $locale
      limit: $limit
      skip: $skip
    ) {
      total
      items {
        _metadata { key published url { hierarchical default } }
        composition {
          nodes {
            ... on CompositionComponentNode {
              component {
                __typename
                ... on LogStoryHeaderBlock {
                  Title
                  Excerpt
                  Topics
                  Brand
                  PublishDate
                  ListOrder
                  Image { url { default } }
                }
              }
            }
          }
        }
      }
    }
  }
`;

type Header = {
  __typename: string;
  Title?: string | null;
  Excerpt?: string | null;
  Topics?: (string | null)[] | null;
  Brand?: string | null;
  PublishDate?: string | null;
  ListOrder?: number | null;
  Image?: { url?: { default?: string | null } | null } | null;
};
type Item = {
  _metadata: { key: string; published: string | null; url: { hierarchical: string | null; default: string | null } | null };
  composition?: { nodes?: ({ component?: Header | null } | null)[] | null } | null;
};

function toCards(items: Item[], prefix: string): StoryCard[] {
  const cards: StoryCard[] = [];
  for (const it of items) {
    const path = it._metadata.url?.hierarchical ?? it._metadata.url?.default;
    if (!path || path === prefix) continue; // the listing page itself
    const header = it.composition?.nodes?.map((n) => n?.component).find((c) => c?.__typename === 'LogStoryHeaderBlock');
    if (!header?.Title) continue;
    cards.push({
      key: it._metadata.key,
      href: path,
      title: header.Title,
      excerpt: header.Excerpt ?? '',
      image: header.Image?.url?.default ?? null,
      topics: (header.Topics ?? []).filter((t): t is string => !!t),
      brand: header.Brand ?? null,
      date: header.PublishDate ?? it._metadata.published,
      order: typeof header.ListOrder === 'number' ? header.ListOrder : null,
    });
  }
  // Numbered stories first (lowest first), then newest first, then by title.
  return cards.sort(
    (a, b) =>
      (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER) ||
      (b.date ?? '').localeCompare(a.date ?? '') ||
      a.title.localeCompare(b.title),
  );
}

const fetchStories = unstable_cache(
  async (host: string | undefined, prefix: string, locale: string): Promise<StoryCard[]> => {
    const client = getClient();
    const items: Item[] = [];
    for (let page = 0; page < 10; page++) {
      const data = (await client.request(QUERY, { host, prefix, locale: [locale], limit: PAGE_SIZE, skip: page * PAGE_SIZE })) as
        | { BlankExperience?: { total?: number; items?: Item[] } }
        | undefined;
      items.push(...(data?.BlankExperience?.items ?? []));
      if (items.length >= (data?.BlankExperience?.total ?? 0)) break;
    }
    return toCards(items, prefix);
  },
  ['log-stories'],
  { revalidate: REVALIDATE_SECONDS, tags: ['log-stories'] },
);

/** Stories below `prefix` (the listing page path, with slashes). Never throws: an error gives an empty list. */
export async function getStories(host: string | undefined, prefix: string, locale: string): Promise<StoryCard[]> {
  try {
    return await fetchStories(host, prefix, locale);
  } catch (err) {
    console.error('[logStories] failed to load customer stories', err);
    return [];
  }
}
