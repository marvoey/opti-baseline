import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';
import { previewContextOf } from './expandRefs';
import { draftBadgeOf } from '../lib/cms/sharedDraftInfo';
import { DraftBadge } from '../app/_components/DraftBadge';
import { UliPersonContentType } from './UliPerson';
import { UliOrganizationContentType } from './UliOrganization';
import { UliEventContentType } from './UliEventsExplorerBlock';
import { linkAttrs, resolveImage, urlOf } from './uliHelpers';
import type { OptiLink } from './shared';
import {
  ACCESS_LEVELS,
  REPORT_TYPES,
  fileUrl,
  labelOf,
  longDate,
  resolveShared,
  toOrg,
  toPerson,
} from './uliResearch';
import UliImage from '../app/_components/UliImage';
import UliMemberGate from '../app/_components/UliMemberGate';

/**
 * [ULI] Research Report: one item in the research library (Knowledge Finder).
 * A structured, fixed-layout page: the same fields every time, so the library,
 * the website, the chatbot and any other channel read it through the API the
 * same way. Authors, council and sponsors are references to shared items.
 */
export const UliResearchReportContentType = contentType({
  key: 'UliResearchReport',
  baseType: '_page',
  displayName: '[ULI] Research Report',
  description:
    'A research library item (report, case study, article, webinar, podcast or course) with authors, council, sponsors, access level, file and related events.',
  mayContainTypes: [],
  properties: {
    Title: {
      type: 'string',
      displayName: 'Title',
      description: 'Full title as published.',
      isRequired: true,
      isLocalized: true,
      sortOrder: 10,
    },
    Summary: {
      type: 'string',
      displayName: 'Summary',
      description: 'One or two sentences. Shown on cards, in search results and to non-members.',
      isRequired: true,
      isLocalized: true,
      maxLength: 400,
      indexingType: 'searchable',
      sortOrder: 20,
    },
    ReportType: {
      type: 'string',
      displayName: 'Format',
      description: 'What kind of library item this is.',
      isRequired: true,
      enum: REPORT_TYPES,
      sortOrder: 30,
    },
    PublishedOn: {
      type: 'dateTime',
      displayName: 'Publication date',
      description: 'Date the item was first published by ULI (not the CMS publish time).',
      isRequired: true,
      sortOrder: 40,
    },
    AccessLevel: {
      type: 'string',
      displayName: 'Access level',
      description: 'Who can read the full item. Members only shows the summary to everyone else.',
      isRequired: true,
      enum: ACCESS_LEVELS,
      indexingType: 'queryable',
      sortOrder: 50,
    },
    Authors: {
      type: 'array',
      displayName: 'Authors',
      description: 'Shared [ULI] Person items, in byline order.',
      isRequired: true,
      minItems: 1,
      items: { type: 'content', allowedTypes: [UliPersonContentType] },
      sortOrder: 60,
    },
    Council: {
      type: 'array',
      displayName: 'Council',
      description: 'The council that owns this item (one shared [ULI] Organization).',
      maxItems: 1,
      items: { type: 'content', allowedTypes: [UliOrganizationContentType] },
      sortOrder: 70,
    },
    Sponsors: {
      type: 'array',
      displayName: 'Sponsors',
      description: 'Sponsoring or co-publishing organizations (shared [ULI] Organization items).',
      items: { type: 'content', allowedTypes: [UliOrganizationContentType] },
      sortOrder: 80,
    },
    CoverImage: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Cover image',
      description: 'Cover or hero image from the media library.',
      sortOrder: 90,
    },
    ReportFile: {
      type: 'contentReference',
      allowedTypes: ['_media'],
      displayName: 'Report file (PDF)',
      description: 'The downloadable file, uploaded to the media library. Hidden from non-members when the item is members only.',
      sortOrder: 100,
    },
    ExternalMedia: {
      type: 'url',
      displayName: 'Recording or external file URL',
      description: 'Link to a webinar recording or a file kept outside the CMS (for example Azure Blob storage).',
      sortOrder: 110,
    },
    Body: {
      type: 'richText',
      displayName: 'Body',
      description: 'Full text or executive summary. Hidden from non-members when the item is members only.',
      isLocalized: true,
      sortOrder: 120,
    },
    RelatedEvents: {
      type: 'array',
      displayName: 'Related events',
      description: 'Shared [ULI] Event items connected to this report, for example the launch webinar.',
      items: { type: 'content', allowedTypes: [UliEventContentType] },
      sortOrder: 130,
    },
    MetaDescription: {
      type: 'string',
      displayName: 'Meta Description',
      description: 'Search engine description. Falls back to the site default when empty.',
      isLocalized: true,
      sortOrder: 200,
    },
  },
});

type Props = { content: ContentProps<typeof UliResearchReportContentType> };
type Raw = Record<string, unknown>;

export default async function UliResearchReport({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const ctx = previewContextOf(content);
  const editing = Boolean((content as { __context?: { edit?: boolean } }).__context?.edit);

  const [authorRaw, councilRaw, sponsorRaw, eventRaw] = await Promise.all([
    resolveShared(content.Authors, 'FullName', ctx),
    resolveShared(content.Council, 'Name', ctx),
    resolveShared(content.Sponsors, 'Name', ctx),
    resolveShared(content.RelatedEvents, 'Title', ctx),
  ]);
  const authors = authorRaw.map(toPerson).filter((p) => p !== null);
  const council = councilRaw.map(toOrg).filter((o) => o !== null)[0] ?? null;
  const sponsors = sponsorRaw.map(toOrg).filter((o) => o !== null);
  const events = eventRaw
    .map((e: Raw) => ({
      title: typeof e.Title === 'string' ? e.Title : '',
      start: typeof e.StartDateTime === 'string' ? e.StartDateTime : null,
      draft: draftBadgeOf(e),
      ...linkAttrs(e.Link as OptiLink),
    }))
    .filter((e) => e.title);

  const cover = resolveImage(content.CoverImage);
  const pdf = fileUrl(content.ReportFile);
  const external = urlOf(content.ExternalMedia);
  const memberOnly = content.AccessLevel === 'MemberOnly';
  const meta = (content as { _metadata?: { resolvedCategories?: { key: string; displayName: string | null }[]; categories?: string[] } })._metadata;
  const topics = meta?.resolvedCategories?.length
    ? meta.resolvedCategories.map((t) => ({ key: t.key, label: t.displayName ?? t.key }))
    : (meta?.categories ?? []).map((k) => ({ key: k, label: k }));

  return (
    <main className="w-full">
      {/* Header band */}
      <section className="bg-uli-charcoal px-6 py-12 text-white lg:py-16">
        <div className="mx-auto max-w-6xl">
          <p className="flex flex-wrap items-center gap-3 text-sm font-bold uppercase tracking-[0.7px]">
            <span {...pa('ReportType')} className="text-uli-green-bright">
              {labelOf(REPORT_TYPES, content.ReportType)}
            </span>
            <span aria-hidden="true" className="text-white/40">|</span>
            <span {...pa('AccessLevel')} className={memberOnly ? 'bg-uli-green-bright px-2 py-1 text-uli-charcoal' : 'text-white/80'}>
              {memberOnly ? 'Members only' : 'Free to read'}
            </span>
          </p>
          <h1 {...pa('Title')} className="uli-type-lg mt-5 max-w-4xl">
            {content.Title}
          </h1>
          <p className="mt-6 text-white/80">
            <span {...pa('PublishedOn')}>{longDate(content.PublishedOn)}</span>
            {authors.length ? <span> · By {authors.map((a) => a.name).join(', ')}</span> : null}
          </p>
        </div>
      </section>

      <section className="px-6 py-12 lg:py-16">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* Main column */}
          <div>
            <p {...pa('Summary')} className="uli-type-xs text-uli-slate">
              {content.Summary}
            </p>

            {topics.length ? (
              <ul aria-label="Topics" className="mt-6 flex flex-wrap gap-2">
                {topics.map((t) => (
                  <li key={t.key} className="uli-badge px-2">
                    {t.label}
                  </li>
                ))}
              </ul>
            ) : null}

            <div className="mt-10">
              <UliMemberGate locked={memberOnly} editing={editing} title={content.Title ?? ''}>
                <div {...pa('Body')} className="prose prose-lg max-w-none prose-p:text-uli-slate prose-a:text-blue-800">
                  <RichTextRenderer content={content.Body?.json} />
                </div>
                {pdf || external ? (
                  <div className="mt-8 flex flex-wrap gap-3">
                    {pdf ? (
                      <a {...pa('ReportFile')} href={pdf} className="uli-btn bg-blue-800 text-white hover:bg-blue-700">
                        Download the report (PDF)
                      </a>
                    ) : null}
                    {external ? (
                      <a {...pa('ExternalMedia')} href={external} className="uli-btn border border-blue-800 text-blue-800 hover:bg-blue-50">
                        Watch the recording
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </UliMemberGate>
            </div>
          </div>

          {/* Sidebar */}
          <aside className="space-y-10">
            {cover ? (
              <div {...pa('CoverImage')} className="relative aspect-[4/3] w-full bg-uli-grey-light">
                <UliImage image={cover} alt="" sizes="(min-width: 1024px) 320px, 100vw" className="object-cover" />
              </div>
            ) : null}

            {authors.length ? (
              <div {...pa('Authors')}>
                <h2 className="text-sm font-bold uppercase tracking-[0.7px] text-blue-800">Authors</h2>
                <ul className="mt-4 space-y-4">
                  {authors.map((a) => (
                    <li key={a.key} className="flex items-center gap-3">
                      <div className="relative size-12 shrink-0 overflow-hidden rounded-full bg-uli-green-pale">
                        {a.photo ? <UliImage image={a.photo} alt="" sizes="48px" className="object-cover" /> : null}
                      </div>
                      <div>
                        <p className="font-normal text-uli-charcoal">
                          {a.name}
                          {a.draft ? <DraftBadge draft={a.draft} className="ml-2 align-middle" /> : null}
                        </p>
                        <p className="text-sm text-uli-slate">{[a.title, a.company].filter(Boolean).join(', ')}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {council ? (
              <div {...pa('Council')}>
                <h2 className="text-sm font-bold uppercase tracking-[0.7px] text-blue-800">Council</h2>
                <p className="mt-3 text-uli-charcoal">
                  {council.href ? <a href={council.href} className="underline underline-offset-2">{council.name}</a> : council.name}
                  {council.draft ? <DraftBadge draft={council.draft} className="ml-2 align-middle" /> : null}
                </p>
              </div>
            ) : null}

            {sponsors.length ? (
              <div {...pa('Sponsors')}>
                <h2 className="text-sm font-bold uppercase tracking-[0.7px] text-blue-800">In partnership with</h2>
                <ul className="mt-3 space-y-1 text-uli-charcoal">
                  {sponsors.map((s) => (
                    <li key={s.key}>
                      {s.href ? <a href={s.href} className="underline underline-offset-2">{s.name}</a> : s.name}
                      {s.draft ? <DraftBadge draft={s.draft} className="ml-2 align-middle" /> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {events.length ? (
              <div {...pa('RelatedEvents')}>
                <h2 className="text-sm font-bold uppercase tracking-[0.7px] text-blue-800">Related events</h2>
                <ul className="mt-3 space-y-3">
                  {events.map((e, i) => (
                    <li key={`${e.href}-${i}`}>
                      <a href={e.href} target={e.target} rel={e.rel} className="font-normal text-uli-charcoal underline-offset-2 hover:underline">
                        {e.title}
                      </a>
                      {e.draft ? <DraftBadge draft={e.draft} className="ml-2 align-middle" /> : null}
                      {e.start ? <p className="text-sm text-uli-slate">{longDate(e.start)}</p> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </aside>
        </div>
      </section>
    </main>
  );
}
