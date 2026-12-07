import { contentType, getClient, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { ACCESS_LEVELS, REPORT_TYPES, labelOf, longDate } from './uliResearch';
import { mediaOf, type MediaRef } from './uliHelpers';
import UliImage from '../app/_components/UliImage';
import { DEFAULT_LOCALE, localizePath } from '../lib/locales';

/**
 * [ULI] Report List: the latest published research library items, read from
 * Optimizely Graph at request time. Publishing a new [ULI] Research Report adds it
 * here with no page edit; members-only items are labelled from their access level.
 */
export const UliReportListBlockContentType = contentType({
  key: 'UliReportListBlock',
  baseType: '_component',
  displayName: '[ULI] Report List',
  description: 'The latest published research library items, newest first, read automatically from the library.',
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
    MaxItems: {
      type: 'integer',
      displayName: 'Number of items',
      description: 'How many items to show (default 6).',
      minimum: 1,
      maximum: 24,
      sortOrder: 30,
    },
  },
});

const QUERY = /* GraphQL */ `
  query UliReports($host: String, $locale: [String]) {
    UliResearchReport(
      where: { _metadata: { url: { base: { eq: $host } }, locale: { in: $locale } } }
      limit: 100
    ) {
      items {
        Title
        Summary
        ReportType
        AccessLevel
        PublishedOn
        CoverImage {
          url {
            default
          }
        }
        _metadata {
          key
          locale
          url {
            hierarchical
          }
        }
      }
    }
  }
`;

type ReportCard = {
  Title?: string | null;
  Summary?: string | null;
  ReportType?: string | null;
  AccessLevel?: string | null;
  PublishedOn?: string | null;
  CoverImage?: MediaRef;
  _metadata?: { key?: string; locale?: string; url?: { hierarchical?: string | null } | null };
};

/** The report's path in the page's locale ("/research/x/", "/es/research/x/"). */
function hrefOf(path: string | null | undefined, locale: string): string {
  if (!path) return '#';
  const clean = path.replace(/^\/[a-z]{2}(-[A-Za-z]{2})?(?=\/)/, '');
  return localizePath(clean, locale);
}

async function loadReports(locale: string, limit: number): Promise<ReportCard[]> {
  const host = (process.env.DEPLOYED_URL ?? '').replace(/\/$/, '') || undefined;
  try {
    const locales = locale === DEFAULT_LOCALE ? [locale] : [locale, DEFAULT_LOCALE];
    const data = (await getClient().request(QUERY, { host, locale: locales })) as {
      UliResearchReport?: { items?: ReportCard[] };
    };
    // Newest first by publication date (sorted here: PublishedOn is not a Graph sort field).
    // One card per report, preferring the requested locale over the default-locale fallback.
    const byKey = new Map<string, ReportCard>();
    for (const item of data?.UliResearchReport?.items ?? []) {
      const key = item._metadata?.key ?? '';
      const seen = byKey.get(key);
      if (!seen || item._metadata?.locale === locale) byKey.set(key, item);
    }
    return [...byKey.values()]
      .sort((a, b) => Date.parse(b.PublishedOn ?? '') - Date.parse(a.PublishedOn ?? '') || 0)
      .slice(0, limit);
  } catch (err) {
    console.error('[UliReportList] Graph query failed', err);
    return [];
  }
}

type Props = { content: ContentProps<typeof UliReportListBlockContentType> };

export default async function UliReportList({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const locale = (content as { _metadata?: { locale?: string } })._metadata?.locale ?? 'en';
  const reports = await loadReports(locale, content.MaxItems ?? 6);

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

        {reports.length === 0 ? (
          <p className="mt-8 border border-dashed border-uli-grey p-8 text-uli-slate">No published reports yet.</p>
        ) : (
          <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {reports.map((r, i) => {
              const image = mediaOf(r.CoverImage);
              const memberOnly = r.AccessLevel === 'MemberOnly';
              return (
                <li key={r._metadata?.key ?? i} className="group flex flex-col border border-uli-grey bg-white">
                  <a href={hrefOf(r._metadata?.url?.hierarchical, locale)} className="flex h-full flex-col">
                    <div className="relative aspect-[16/9] w-full bg-uli-grey-light">
                      {image ? <UliImage image={image} alt="" sizes="(min-width: 1024px) 360px, 100vw" className="object-cover" /> : null}
                      {memberOnly ? (
                        <span className="absolute left-3 top-3 bg-uli-green-bright px-2 py-1 text-xs font-bold uppercase tracking-[0.7px] text-uli-charcoal">
                          {labelOf(ACCESS_LEVELS, r.AccessLevel)}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-sm font-bold uppercase tracking-[0.7px] text-blue-800">
                        {labelOf(REPORT_TYPES, r.ReportType)}
                      </p>
                      <h3 className="mt-2 text-xl font-normal text-uli-charcoal group-hover:underline">{r.Title}</h3>
                      <p className="mt-3 line-clamp-3 text-uli-slate">{r.Summary}</p>
                      <p className="mt-auto pt-4 text-sm text-uli-slate-2">{longDate(r.PublishedOn)}</p>
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
