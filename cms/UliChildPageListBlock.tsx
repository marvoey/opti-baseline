import { contentType, getClient, type ContentProps } from '@optimizely/cms-sdk';
import { getContext, getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { ArrowRightIcon } from '../app/_components/UliIcons';
import { DEFAULT_LOCALE, localizePath } from '../lib/locales';

/**
 * [ULI] Child Page List: the published pages directly under the page this block sits on,
 * in content tree order, read from Optimizely Graph at request time (Past Programs on the
 * ULI Atlanta chapter site). Publishing a child page adds it here with no edit to this
 * page; a child that is unpublished or expired (yarn demo:bulk archive) drops off by itself.
 *
 * The page being rendered is put in the SDK request context (setContext({ currentContent }))
 * by the catch-all route and the preview routes; the block reads its key from there.
 */
export const UliChildPageListBlockContentType = contentType({
  key: 'UliChildPageListBlock',
  baseType: '_component',
  displayName: '[ULI] Child Page List',
  description:
    'Lists the published pages under this page, in content tree order. Pages that are unpublished or expired drop off automatically.',
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      isLocalized: true,
      sortOrder: 10,
    },
    Intro: {
      type: 'string',
      displayName: 'Intro',
      isLocalized: true,
      sortOrder: 20,
    },
    EmptyText: {
      type: 'string',
      displayName: 'Text when there are no pages',
      description: 'Shown when no page is published under this page, for example after the old pages are archived.',
      isLocalized: true,
      sortOrder: 30,
    },
  },
});

const QUERY = /* GraphQL */ `
  query UliChildPages($parent: String, $locale: [String]) {
    _Page(
      where: { _metadata: { container: { eq: $parent }, locale: { in: $locale }, status: { eq: "Published" } } }
      orderBy: { _metadata: { sortOrder: ASC } }
      limit: 100
    ) {
      items {
        _metadata {
          key
          locale
          displayName
          sortOrder
          url {
            default
          }
        }
        ... on BlankExperience {
          MetaDescription
        }
      }
    }
  }
`;

type ChildPage = {
  MetaDescription?: string | null;
  _metadata?: {
    key?: string;
    locale?: string;
    displayName?: string | null;
    sortOrder?: number | null;
    url?: { default?: string | null } | null;
  };
};

type PageMeta = { _metadata?: { key?: string; locale?: string } };

/** The child's path in the page's locale ("/past-programs/x/", "/es/past-programs/x/"). */
function hrefOf(path: string | null | undefined, locale: string): string {
  if (!path) return '#';
  const clean = path.replace(/^\/[a-z]{2}(-[A-Za-z]{2})?(?=\/)/, '');
  return localizePath(clean, locale);
}

async function loadChildren(parentKey: string, locale: string): Promise<ChildPage[]> {
  try {
    const locales = locale === DEFAULT_LOCALE ? [locale] : [locale, DEFAULT_LOCALE];
    const data = (await getClient().request(QUERY, { parent: parentKey.replace(/-/g, ''), locale: locales })) as {
      _Page?: { items?: ChildPage[] };
    };
    // One entry per page, preferring the requested locale over the default-locale fallback.
    const byKey = new Map<string, ChildPage>();
    for (const item of data?._Page?.items ?? []) {
      const key = item._metadata?.key ?? '';
      const seen = byKey.get(key);
      if (!seen || item._metadata?.locale === locale) byKey.set(key, item);
    }
    return [...byKey.values()].sort(
      (a, b) =>
        (a._metadata?.sortOrder ?? 0) - (b._metadata?.sortOrder ?? 0) ||
        (a._metadata?.displayName ?? '').localeCompare(b._metadata?.displayName ?? ''),
    );
  } catch (err) {
    console.error('[UliChildPageList] Graph query failed', err);
    return [];
  }
}

type Props = { content: ContentProps<typeof UliChildPageListBlockContentType> };

export default async function UliChildPageList({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const page = getContext()?.currentContent as PageMeta | undefined;
  const locale = page?._metadata?.locale ?? (content as PageMeta)._metadata?.locale ?? DEFAULT_LOCALE;
  const children = page?._metadata?.key ? await loadChildren(page._metadata.key, locale) : [];

  return (
    <section {...pa(block)} className="px-6 py-12 lg:py-16">
      <div className="mx-auto max-w-6xl">
        {content.Heading ? (
          <h2 {...pa('Heading')} className="uli-type-md text-uli-charcoal">
            {content.Heading}
          </h2>
        ) : null}
        {content.Intro ? (
          <p {...pa('Intro')} className="mt-4 max-w-3xl text-lg text-uli-slate">
            {content.Intro}
          </p>
        ) : null}

        {children.length === 0 ? (
          <p {...pa('EmptyText')} className="mt-8 border border-dashed border-uli-grey p-8 text-uli-slate">
            {content.EmptyText || 'No pages are published under this page.'}
          </p>
        ) : (
          <ul className="mt-10 grid gap-6 sm:grid-cols-2">
            {children.map((child, i) => (
              <li key={child._metadata?.key ?? i} className="group border border-uli-grey bg-white">
                <a href={hrefOf(child._metadata?.url?.default, locale)} className="flex h-full flex-col p-6">
                  <h3 className="text-xl font-normal text-uli-charcoal group-hover:underline">
                    {child._metadata?.displayName}
                  </h3>
                  {child.MetaDescription ? (
                    <p className="mt-3 line-clamp-3 text-uli-slate">{child.MetaDescription}</p>
                  ) : null}
                  <span className="mt-auto inline-flex items-center gap-2 pt-4 font-bold text-blue-800">
                    Read more
                    <ArrowRightIcon className="size-4" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
