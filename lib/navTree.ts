import { cache } from 'react';
import { DEFAULT_LOCALE_ENTRY, localizePath, type Locale } from '@/lib/locales';
import { getNavPages, type NavPage } from '@/lib/cms/content';
import { reportError } from '@/lib/monitoring';
import type { Site } from '@/lib/site';

/**
 * Main navigation derived from the CMS content tree.
 *
 * Takes every published page of the site in the active locale (lib/cms/content.ts) and rebuilds the
 * hierarchy from the pages' URLs: `/products/widgets/` is a child of `/products/`. Order follows
 * the CMS sort order (the order pages are arranged in the content tree), then name. Labels are the
 * page display names.
 *
 * Read fresh on every request, so publishing, renaming, moving or reordering a page in the CMS
 * shows on the next page load.
 */

export type NavNode = {
  label: string;
  /** Locale-aware href, ready for <Link>. */
  href: string;
  children: NavNode[];
};

export type NavTree = {
  /** The site start page (shown as the first nav item). */
  home: { label: string; href: string } | null;
  /** Top-level pages directly under the start page, with their descendants. */
  items: NavNode[];
};

/** "/en/a/b/" or "/fr/a/b/" or "/a/b/" -> ["a", "b"] (drops the locale prefix if present). */
export function segmentsOf(path: string, locale: Pick<Locale, 'routeSegment'>, defaultLocaleKey: string): string[] {
  const parts = path.split('/').filter(Boolean);
  if (parts[0] && (parts[0] === defaultLocaleKey || (locale.routeSegment && parts[0] === locale.routeSegment))) {
    parts.shift();
  }
  return parts;
}

type Flat = { segments: string[]; label: string; sortOrder: number };
type SortableNode = NavNode & { sortOrder: number };

/** Build the nav tree from a site's published pages in one locale. Pure. */
export function buildTree(pages: NavPage[], locale: Locale, defaultLocaleKey: string): NavTree {
  const flat: Flat[] = [];
  for (const page of pages) {
    const path = page._metadata.url?.hierarchical;
    if (!path) continue;
    flat.push({
      segments: segmentsOf(path, locale, defaultLocaleKey),
      label: page._metadata.displayName?.trim() || path,
      sortOrder: page._metadata.sortOrder ?? 0,
    });
  }

  const hrefOf = (segments: string[]) =>
    localizePath(segments.length ? `/${segments.join('/')}/` : '/', locale.key);

  const homeEntry = flat.find((f) => f.segments.length === 0);
  const nodes = new Map<string, SortableNode>();
  const key = (segments: string[]) => segments.join('/');

  for (const f of flat) {
    if (f.segments.length === 0) continue;
    nodes.set(key(f.segments), { label: f.label, href: hrefOf(f.segments), children: [], sortOrder: f.sortOrder });
  }

  // Attach each page to its nearest published ancestor; orphans (a folder with
  // no page of its own in between) go to the top level.
  const roots: SortableNode[] = [];
  for (const f of flat) {
    const node = nodes.get(key(f.segments));
    if (!node) continue;
    let parent: SortableNode | undefined;
    for (let n = f.segments.length - 1; n > 0 && !parent; n--) {
      parent = nodes.get(key(f.segments.slice(0, n)));
    }
    (parent ? parent.children : roots).push(node);
  }

  const sort = (list: SortableNode[]): NavNode[] => {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
    for (const n of list) sort(n.children as SortableNode[]);
    return list;
  };

  return {
    home: homeEntry ? { label: homeEntry.label, href: hrefOf([]) } : null,
    items: sort(roots),
  };
}

/**
 * The nav tree for a site and locale. A locale with no published pages yet shows the default-locale
 * tree rather than no nav. Never throws: on a Graph failure the nav is just empty.
 */
export const getNavTree = cache(async (site: Site, locale: Locale): Promise<NavTree> => {
  try {
    const pages = await getNavPages(site, locale);
    if (!pages.length && locale.key !== site.defaultLocale) {
      return buildTree(await getNavPages(site, DEFAULT_LOCALE_ENTRY), DEFAULT_LOCALE_ENTRY, site.defaultLocale);
    }
    return buildTree(pages, locale, site.defaultLocale);
  } catch (err) {
    reportError('navTree', err, { locale: locale.key, host: site.origin });
    return { home: null, items: [] };
  }
});
