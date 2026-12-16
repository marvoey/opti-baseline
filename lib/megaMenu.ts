import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { getClient } from '@optimizely/cms-sdk';
import { DEFAULT_LOCALE } from '@/lib/locales';
import { siteOrigin } from '@/lib/siteHost';

/**
 * Header mega menu, read from the CMS.
 *
 * The menus are [NER] Mega Menu shared blocks placed, in order, in the Content area of the page
 * "Site navigation" (/site-navigation/). Each menu has a label, a main link and groups of links
 * ([NER] Menu Group > [NER] Menu Link). A group heading can link to an overview page, so a menu only
 * lists the most important links and the overview lists the rest. This file fetches that page from
 * Optimizely Graph with its own query (so the menu > group > link depth does not depend on the SDK's
 * generated fragments), scoped to this site's host like every other content lookup.
 *
 * Editing a menu in the CMS updates the header within REVALIDATE_SECONDS (or immediately via
 * revalidateTag('mega-menu')). When the page is missing or Graph fails, the list is empty and
 * MainNav falls back to the content-tree nav.
 */

export type MegaLink = { label: string; description: string; href: string; external: boolean };
export type MegaGroup = { heading: string; link: MegaLink | null; links: MegaLink[] };
export type MegaMenu = { label: string; top: MegaLink | null; groups: MegaGroup[] };

const NAV_PATH = '/site-navigation/';
const REVALIDATE_SECONDS = 60;

const QUERY = /* GraphQL */ `
  query MegaMenu($host: String, $locale: [String], $path: String) {
    Page(
      where: {
        _metadata: {
          status: { eq: "Published" }
          locale: { in: $locale }
          url: { base: { eq: $host }, default: { eq: $path } }
        }
      }
      limit: 1
    ) {
      items {
        Content {
          __typename
          ... on NerMegaMenu {
            Label
            TopLink { text target url { default } }
            Groups {
              __typename
              ... on NerMenuGroup {
                Heading
                HeadingLink { text target url { default } }
                Links {
                  __typename
                  ... on NerMenuLink {
                    Label
                    Description
                    Link { text target url { default } }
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

type GLink = { text?: string | null; target?: string | null; url?: { default?: string | null } | null } | null;
type GMenuLink = { __typename?: string; Label?: string | null; Description?: string | null; Link?: GLink };
type GGroup = { __typename?: string; Heading?: string | null; HeadingLink?: GLink; Links?: (GMenuLink | null)[] | null };
type GMenu = { __typename?: string; Label?: string | null; TopLink?: GLink; Groups?: (GGroup | null)[] | null };

function toLink(label: string | null | undefined, link: GLink, description = ''): MegaLink | null {
  const href = link?.url?.default?.trim();
  const text = (label || link?.text || '').trim();
  if (!href || !text) return null;
  return { label: text, description: description.trim(), href, external: /^https?:\/\//i.test(href) };
}

function shape(items: (GMenu | null)[]): MegaMenu[] {
  return items
    .filter((m): m is GMenu => Boolean(m && m.__typename === 'NerMegaMenu' && m.Label))
    .map((m) => ({
      label: m.Label!.trim(),
      top: toLink(m.TopLink?.text, m.TopLink ?? null),
      groups: (m.Groups ?? [])
        .filter((g): g is GGroup => Boolean(g))
        .map((g) => ({
          heading: (g.Heading ?? '').trim(),
          link: toLink(g.Heading, g.HeadingLink ?? null),
          links: (g.Links ?? [])
            .map((l) => (l ? toLink(l.Label, l.Link ?? null, l.Description ?? '') : null))
            .filter((l): l is MegaLink => Boolean(l)),
        }))
        .filter((g) => g.links.length > 0),
    }));
}

const fetchMenus: (host: string | undefined, locale: string) => Promise<MegaMenu[]> = unstable_cache(
  async (host: string | undefined, locale: string): Promise<MegaMenu[]> => {
    const data = (await getClient().request(QUERY, { host, locale: [locale], path: NAV_PATH })) as
      | { Page?: { items?: { Content?: (GMenu | null)[] | null }[] } }
      | undefined;
    const menus = shape(data?.Page?.items?.[0]?.Content ?? []);
    if (!menus.length && locale !== DEFAULT_LOCALE) return fetchMenus(host, DEFAULT_LOCALE);
    return menus;
  },
  ['mega-menu'],
  { revalidate: REVALIDATE_SECONDS, tags: ['mega-menu'] },
);

/** The header menus for a locale. Never throws: on a Graph failure the list is empty. */
export const getMegaMenus = cache(async (locale: string = DEFAULT_LOCALE): Promise<MegaMenu[]> => {
  try {
    return await fetchMenus(await siteOrigin(), locale);
  } catch (err) {
    console.error('[megaMenu] failed to load the menus', err);
    return [];
  }
});
