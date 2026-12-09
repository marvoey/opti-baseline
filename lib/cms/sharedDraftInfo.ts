/**
 * The "this shared block is a draft" marker, without any SDK import, so Server and
 * Client components can both read it. Set by lib/cms/sharedDrafts.ts (preview only).
 */

export const SHARED_DRAFT_FIELD = '__sharedDraft';

/** What the preview shows instead of the published version of one shared block. */
export type SharedDraftInfo = {
  key: string;
  /** The version shown (a draft or another unpublished state). */
  version: string;
  /** Graph status of that version, usually "Draft". */
  status: string;
  /** The published version Graph had inlined, or null when unknown or never published. */
  publishedVersion: string | null;
  name: string | null;
  type: string | null;
};

/** Plain, serializable badge data (safe to pass to Client components). */
export type DraftBadgeData = { label: string; title: string };

/** The draft marker on an item, when the preview swapped in an unpublished version. */
export function sharedDraftOf(item: unknown): SharedDraftInfo | null {
  if (!item || typeof item !== 'object') return null;
  const info = (item as Record<string, unknown>)[SHARED_DRAFT_FIELD];
  return info && typeof info === 'object' ? (info as SharedDraftInfo) : null;
}

/** Short label: "Draft", or the status Graph reports for other unpublished states. */
export function sharedDraftLabel(info: SharedDraftInfo): string {
  return info.status === 'Draft' ? 'Draft' : info.status.replace(/([a-z])([A-Z])/g, '$1 $2');
}

/** Tooltip text: which version is shown and what is live. */
export function sharedDraftTitle(info: SharedDraftInfo): string {
  const what = info.name ? `Shared block "${info.name}"` : 'This shared block';
  const live = info.publishedVersion ? `published version is ${info.publishedVersion}` : 'not the published version';
  return `${what}: showing unpublished version ${info.version} (${live}). Publish the shared block to make it live.`;
}

/** Badge data for an item, or null when it is not a swapped-in draft. */
export function draftBadgeOf(item: unknown): DraftBadgeData | null {
  const info = sharedDraftOf(item);
  return info ? { label: sharedDraftLabel(info), title: sharedDraftTitle(info) } : null;
}
