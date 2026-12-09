import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { expandReferences, previewContextOf, type ExpandContext } from './expandRefs';
import { draftBadgeOf } from '../lib/cms/sharedDraftInfo';
import type { OptiLink } from './shared';
import { linkAttrs, resolveImage, type MediaRef, type UrlValue } from './uliHelpers';
import UliEventsExplorer from '../app/_components/UliEventsExplorer';
import { clock, ymd, zoneName, type UliEventData } from '../app/_components/uliEvents';

/**
 * [ULI] Event: one ULI event. Created as a SHARED block (cms:bulk) in the
 * "ULI Events (demo)" folder and referenced from the events page.
 */
export const UliEventContentType = contentType({
  key: 'UliEvent',
  baseType: '_component',
  displayName: '[ULI] Event',
  description:
    'One ULI event with title, start and end time in its own time zone, venue, region, tags and link. Created as a shared block and referenced from the events page.',
  properties: {
    Title: {
      type: 'string',
      displayName: 'Title',
      description: 'Event title.',
      isLocalized: true,
      sortOrder: 10,
    },
    StartDateTime: {
      type: 'dateTime',
      displayName: 'Start',
      description: 'Start of the event as an exact moment (the local time plus its UTC offset).',
      sortOrder: 20,
    },
    EndDateTime: {
      type: 'dateTime',
      displayName: 'End',
      description: 'End of the event as an exact moment.',
      sortOrder: 30,
    },
    TimeZone: {
      type: 'string',
      displayName: 'Time zone',
      description:
        'IANA time zone of the venue, for example Australia/Brisbane. Times are shown in this zone unless the visitor picks another.',
      sortOrder: 40,
    },
    VenueName: {
      type: 'string',
      displayName: 'Venue name',
      description: 'Venue name, the first line of the location.',
      isLocalized: true,
      sortOrder: 50,
    },
    AddressLines: {
      type: 'array',
      displayName: 'Address lines',
      description: 'Remaining location lines, one per line.',
      items: { type: 'string' },
      isLocalized: true,
      sortOrder: 60,
    },
    Region: {
      type: 'string',
      displayName: 'Region',
      description: 'Region used by the Region filter.',
      enum: [
        { value: 'Americas', displayName: 'Americas' },
        { value: 'AsiaPacific', displayName: 'Asia Pacific' },
        { value: 'Europe', displayName: 'Europe' },
      ],
      sortOrder: 70,
    },
    ExclusiveTag: {
      type: 'string',
      displayName: 'Exclusive tag',
      description: 'Optional green tag, for example ULI Member Exclusive.',
      isLocalized: true,
      sortOrder: 80,
    },
    IsFeatured: {
      type: 'boolean',
      displayName: 'Featured',
      description: 'Featured events can be hidden with the Hide Featured Events checkbox.',
      sortOrder: 90,
    },
    ImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Image',
      description: 'Optional image at the top of the event card, picked from the media library.',
      sortOrder: 100,
    },
    Image: {
      type: 'url',
      displayName: 'Image URL (deprecated)',
      description: 'Deprecated: use the Image media field. Still shown when the media field is empty.',
      sortOrder: 1000,
    },
    Link: {
      type: 'link',
      displayName: 'Event link',
      description: 'Link to the event detail page. The whole card links here.',
      isLocalized: true,
      sortOrder: 110,
    },
  },
});

/** [ULI] Events Explorer: calendar, filters, time-zone picker, cards and pagination. */
export const UliEventsExplorerBlockContentType = contentType({
  key: 'UliEventsExplorerBlock',
  baseType: '_component',
  displayName: '[ULI] Events Explorer',
  description:
    'Events page explorer: day calendar, filters, time-zone picker, event cards and pagination, reading from shared [ULI] Event blocks.',
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    Events: {
      type: 'array',
      displayName: 'Events',
      description: 'The shared [ULI] Event blocks listed on the page.',
      items: { type: 'content', allowedTypes: [UliEventContentType] },
      sortOrder: 10,
    },
    PageSize: {
      type: 'integer',
      displayName: 'Events per page',
      description: 'Number of events per page. ULI uses 10.',
      sortOrder: 20,
    },
    ProgramOptions: {
      type: 'array',
      displayName: 'Programs options',
      description: 'Options of the Programs dropdown (display only, does not filter).',
      items: { type: 'string' },
      isLocalized: true,
      sortOrder: 30,
    },
    TopicOptions: {
      type: 'array',
      displayName: 'Topics options',
      description: 'Options of the Topics dropdown (display only, does not filter).',
      items: { type: 'string' },
      isLocalized: true,
      sortOrder: 40,
    },
    TypeOptions: {
      type: 'array',
      displayName: 'Type options',
      description: 'Options of the Type dropdown (display only, does not filter).',
      items: { type: 'string' },
      isLocalized: true,
      sortOrder: 50,
    },
    ExclusiveEventOptions: {
      type: 'array',
      displayName: 'Exclusive Events options',
      description: 'Options of the Exclusive Events dropdown (filters on the event Exclusive tag).',
      items: { type: 'string' },
      isLocalized: true,
      sortOrder: 60,
    },
  },
});

// ── Resolving the referenced events ─────────────────────────────────────────

type Raw = Record<string, unknown>;
const str = (o: Raw, k: string): string | null => (typeof o[k] === 'string' && o[k] ? (o[k] as string) : null);

/** Map a (Graph-inlined or fetched) UliEvent item to the plain shape the explorer uses. */
function toEventData(o: Raw, fallbackId: string): UliEventData | null {
  const title = str(o, 'Title');
  const start = str(o, 'StartDateTime');
  if (!title || !start) return null;
  const attrs = linkAttrs(o.Link as OptiLink);
  const meta = o._metadata as { key?: string } | undefined;
  return {
    id: meta?.key ?? str(o, '_id') ?? fallbackId,
    title,
    start,
    end: str(o, 'EndDateTime') ?? start,
    timeZone: str(o, 'TimeZone') ?? 'UTC',
    venue: str(o, 'VenueName') ?? '',
    address: Array.isArray(o.AddressLines)
      ? (o.AddressLines as unknown[]).filter((l): l is string => typeof l === 'string')
      : [],
    region: str(o, 'Region') ?? '',
    exclusiveTag: str(o, 'ExclusiveTag'),
    featured: o.IsFeatured === true,
    image: resolveImage(o.ImageMedia as MediaRef, o.Image as UrlValue)?.src ?? null,
    href: attrs.href,
    target: attrs.target,
    rel: attrs.rel,
    draft: draftBadgeOf(o),
  };
}

/**
 * Graph inlines the fields of referenced shared blocks in a `content` array, so
 * most items arrive complete. An item that arrives as a bare reference (only a
 * key) is fetched by key, in the preview/locale context of the parent.
 */
async function resolveEvents(refs: Raw[], ctx: ExpandContext): Promise<UliEventData[]> {
  const resolved = await Promise.all(
    refs.map(async (ref, i) => {
      if (!ref || typeof ref !== 'object') return null;
      if ('StartDateTime' in ref) return toEventData(ref, `event-${i}`);
      const key = (ref._metadata as { key?: string } | undefined)?.key ?? str(ref, 'key');
      if (!key) return null;
      const [item] = await expandReferences<Raw>([{ key }], ctx);
      return item ? toEventData(item, key) : null;
    }),
  );
  return resolved.filter((e): e is UliEventData => e !== null);
}

const EXCLUSIVE_DEFAULT = [
  'Advisory Board Only',
  'Committee Members Only',
  'Full Member Exclusive',
  'Product Council Exclusive',
  'ULI Member Exclusive',
  'ULI NEXT Exclusive',
  'Young Leaders Exclusive',
];

type Props = { content: ContentProps<typeof UliEventsExplorerBlockContentType> };

/** The explorer block. Async: events referenced by key only are fetched here, on the server. */
export default async function UliEventsExplorerBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const refs = (content.Events ?? []) as unknown as Raw[];
  const events = await resolveEvents(refs, previewContextOf(content));
  const exclusive = content.ExclusiveEventOptions?.length ? content.ExclusiveEventOptions : EXCLUSIVE_DEFAULT;

  return (
    <div {...pa(block)}>
      <UliEventsExplorer
        events={events}
        pageSize={content.PageSize ?? 10}
        options={{
          programs: content.ProgramOptions ?? [],
          topics: content.TopicOptions ?? [],
          types: content.TypeOptions ?? [],
          exclusive,
        }}
      />
    </div>
  );
}

/** Standalone rendering of one event (what the editor sees when previewing the shared block). */
export function UliEventPreview({ content }: { content: ContentProps<typeof UliEventContentType> }) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const event = toEventData(content as unknown as Raw, 'preview');
  if (!event) return null;
  return (
    <section {...pa(block)} className="mx-auto max-w-xl border border-uli-grey bg-white p-5">
      <p className="uli-badge inline-block">{ymd(event.start, event.timeZone)}</p>
      <h3 className="mt-3 text-xl font-normal text-uli-charcoal">{event.title}</h3>
      <p className="mt-2 text-sm text-uli-slate">
        {clock(event.start, event.timeZone)} – {clock(event.end, event.timeZone)} ({zoneName(event.start, event.timeZone)})
      </p>
      <p className="mt-1 text-sm text-uli-slate">{[event.venue, ...event.address].filter(Boolean).join(', ')}</p>
    </section>
  );
}
