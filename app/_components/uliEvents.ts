import type { DraftBadgeData } from '@/lib/cms/sharedDraftInfo';
/**
 * Pure helpers for the ULI events explorer: event shape, time-zone formatting,
 * month grid and filtering. No React, no next/*, so the server block
 * (cms/UliEventsExplorerBlock.tsx) and the client explorer share them.
 *
 * All formatting goes through Intl with an explicit locale and time zone and
 * is assembled from parts, so the server and the browser print the same text
 * (no locale- or ICU-dependent narrow spaces, which would break hydration).
 */

export type UliEventData = {
  id: string;
  title: string;
  /** ISO date-time (an exact instant). */
  start: string;
  end: string;
  /** IANA zone of the venue, e.g. Australia/Brisbane. */
  timeZone: string;
  venue: string;
  address: string[];
  /** Americas | AsiaPacific | Europe */
  region: string;
  exclusiveTag: string | null;
  featured: boolean;
  image: string | null;
  href: string;
  target?: string;
  rel?: string;
  /** Set only in the CMS preview, when the event is shown in an unpublished version. */
  draft?: DraftBadgeData | null;
};

export const REGION_FILTERS = ['Global', 'Americas', 'Asia Pacific', 'Europe'] as const;
export const REGION_VALUE: Record<string, string> = {
  Americas: 'Americas',
  'Asia Pacific': 'AsiaPacific',
  Europe: 'Europe',
};
export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Zones offered by the display time-zone picker. Offsets are computed for a reference date. */
export const TIME_ZONES: { group: string; zones: { id: string; city: string }[] }[] = [
  {
    group: 'Americas',
    zones: [
      { id: 'America/Los_Angeles', city: 'Pacific Time (US & Canada)' },
      { id: 'America/Denver', city: 'Mountain Time (US & Canada)' },
      { id: 'America/Chicago', city: 'Central Time (US & Canada)' },
      { id: 'America/New_York', city: 'Eastern Time (US & Canada)' },
      { id: 'America/Sao_Paulo', city: 'Brasilia' },
    ],
  },
  {
    group: 'Europe',
    zones: [
      { id: 'Europe/London', city: 'London' },
      { id: 'Europe/Paris', city: 'Paris, Berlin, Madrid' },
      { id: 'Europe/Athens', city: 'Athens, Helsinki' },
    ],
  },
  {
    group: 'Asia Pacific',
    zones: [
      { id: 'Asia/Kolkata', city: 'Mumbai, New Delhi' },
      { id: 'Asia/Bangkok', city: 'Bangkok, Jakarta' },
      { id: 'Asia/Shanghai', city: 'Hong Kong, Beijing' },
      { id: 'Asia/Kuala_Lumpur', city: 'Singapore, Manila' },
      { id: 'Asia/Tokyo', city: 'Tokyo, Seoul' },
      { id: 'Australia/Brisbane', city: 'Brisbane' },
      { id: 'Australia/Sydney', city: 'Sydney, Melbourne' },
      { id: 'Pacific/Auckland', city: 'Auckland' },
    ],
  },
];

type FormatOptions = Intl.DateTimeFormatOptions;

function partsOf(iso: string, timeZone: string, options: FormatOptions): Intl.DateTimeFormatPart[] | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone, ...options }).formatToParts(date);
  } catch {
    return null; // unknown time zone id
  }
}
const pick = (parts: Intl.DateTimeFormatPart[], type: string) => parts.find((p) => p.type === type)?.value ?? '';

/** Calendar day (YYYY-MM-DD) of an instant in a zone. */
export function ymd(iso: string, timeZone: string): string {
  const p = partsOf(iso, timeZone, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return p ? `${pick(p, 'year')}-${pick(p, 'month')}-${pick(p, 'day')}` : '';
}

/** Wall-clock time, e.g. "4:00 PM". */
export function clock(iso: string, timeZone: string): string {
  const p = partsOf(iso, timeZone, { hour: 'numeric', minute: '2-digit', hour12: true });
  return p ? `${pick(p, 'hour')}:${pick(p, 'minute')} ${pick(p, 'dayPeriod')}` : '';
}

/** Short zone name at that instant, e.g. "GMT+10" or "EST". */
export function zoneName(iso: string, timeZone: string): string {
  const p = partsOf(iso, timeZone, { timeZoneName: 'short' });
  return p ? pick(p, 'timeZoneName') : timeZone;
}

/** "(GMT+11:00) Sydney, Melbourne" for the display zone picker, using a reference instant. */
export function zoneOptionLabel(id: string, city: string, refIso: string): string {
  const p = partsOf(refIso, id, { timeZoneName: 'longOffset' });
  const raw = p ? pick(p, 'timeZoneName') : 'GMT';
  return `(${raw === 'GMT' ? 'GMT+00:00' : raw}) ${city}`;
}

/** 42 cells (6 weeks, Monday first) for a month; month is 0-11. */
export function monthGrid(year: number, month: number): { ymd: string; day: number; inMonth: boolean }[] {
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(Date.UTC(year, month, 1 - offset + i));
    return { ymd: d.toISOString().slice(0, 10), day: d.getUTCDate(), inMonth: d.getUTCMonth() === month };
  });
}

export type Filters = {
  /** Region filter active (Global counts as active, like the source's default chip). */
  regionChosen: boolean;
  region: string;
  exclusive: string;
  /** YYYY-MM-DD or ''. */
  day: string;
  hideFeatured: boolean;
};

export const DEFAULT_FILTERS: Filters = { regionChosen: true, region: 'Global', exclusive: '', day: '', hideFeatured: false };
export const NO_FILTERS: Filters = { regionChosen: false, region: 'Global', exclusive: '', day: '', hideFeatured: false };

export function activeFilterCount(f: Filters): number {
  return (f.regionChosen ? 1 : 0) + (f.exclusive ? 1 : 0) + (f.day ? 1 : 0) + (f.hideFeatured ? 1 : 0);
}

/** Apply the filters. `displayTz` ('' = each event's own zone) decides which calendar day an event falls on. */
export function filterEvents(events: UliEventData[], f: Filters, displayTz: string): UliEventData[] {
  return events.filter((e) => {
    if (f.regionChosen && f.region !== 'Global' && REGION_VALUE[f.region] !== e.region) return false;
    if (f.exclusive && e.exclusiveTag !== f.exclusive) return false;
    if (f.hideFeatured && e.featured) return false;
    if (f.day && ymd(e.start, displayTz || e.timeZone) !== f.day) return false;
    return true;
  });
}
