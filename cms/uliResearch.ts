// Helpers for the ULI research model (report, people, organizations). Kept as `.ts`
// so the `./cms/**/*.tsx` push glob does not scan it: it defines no content type.
import { expandReferences, type ExpandContext } from './expandRefs';
import { linkAttrs, mediaOf, resolveImage, type MediaRef, type UliImageSource } from './uliHelpers';
import type { OptiLink } from './shared';
import { draftBadgeOf, type DraftBadgeData } from '../lib/cms/sharedDraftInfo';

type Raw = Record<string, unknown>;
const str = (o: Raw, k: string): string | null => (typeof o[k] === 'string' && o[k] ? (o[k] as string) : null);
const keyOf = (o: Raw): string | null =>
  (o._metadata as { key?: string } | undefined)?.key ?? str(o, 'key') ?? null;

/**
 * Items of a `content` array that references shared items. Graph usually inlines
 * the referenced fields; an item that arrives as a bare reference (only a key) is
 * fetched by key in the parent's preview/locale context. Order is kept.
 */
export async function resolveShared(refs: unknown, probe: string, ctx: ExpandContext): Promise<Raw[]> {
  const list = Array.isArray(refs) ? (refs as Raw[]) : [];
  const out = await Promise.all(
    list.map(async (ref) => {
      if (!ref || typeof ref !== 'object') return null;
      if (probe in ref) return ref;
      const key = keyOf(ref);
      if (!key) return null;
      const [item] = await expandReferences<Raw>([{ key }], ctx);
      return item ?? null;
    }),
  );
  return out.filter((x): x is Raw => x !== null);
}

// `draft` is set only in the CMS preview, when the shared item is shown in an unpublished version.
export type PersonData = { key: string; name: string; title: string; company: string; photo: UliImageSource | null; draft: DraftBadgeData | null };
export type OrgData = { key: string; name: string; type: string; href: string | null; draft: DraftBadgeData | null };

export function toPerson(o: Raw, i: number): PersonData | null {
  const name = str(o, 'FullName');
  if (!name) return null;
  return {
    key: keyOf(o) ?? `person-${i}`,
    name,
    title: str(o, 'JobTitle') ?? '',
    company: str(o, 'Company') ?? '',
    photo: resolveImage(o.Photo as MediaRef),
    draft: draftBadgeOf(o),
  };
}

export function toOrg(o: Raw, i: number): OrgData | null {
  const name = str(o, 'Name');
  if (!name) return null;
  const attrs = linkAttrs(o.Website as OptiLink);
  return {
    key: keyOf(o) ?? `org-${i}`,
    name,
    type: str(o, 'OrganizationType') ?? '',
    href: attrs.href !== '#' ? attrs.href : null,
    draft: draftBadgeOf(o),
  };
}

/** URL of a referenced file (PDF etc.), or null when empty or unresolved. */
export function fileUrl(ref: unknown): string | null {
  return mediaOf(ref as MediaRef)?.src ?? null;
}

/** "December 1, 2026" (UTC, so server and browser agree). */
export function longDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

export const REPORT_TYPES = [
  { value: 'ResearchReport', displayName: 'Research report' },
  { value: 'CaseStudy', displayName: 'Case study' },
  { value: 'Article', displayName: 'Article' },
  { value: 'Webinar', displayName: 'Webinar' },
  { value: 'Podcast', displayName: 'Podcast' },
  { value: 'Course', displayName: 'Course' },
];

export const ACCESS_LEVELS = [
  { value: 'Public', displayName: 'Public' },
  { value: 'MemberOnly', displayName: 'Members only' },
];

export const labelOf = (list: { value: string; displayName: string }[], value: string | null | undefined) =>
  list.find((x) => x.value === value)?.displayName ?? value ?? '';
