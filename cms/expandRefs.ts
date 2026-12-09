import { getClient } from '@optimizely/cms-sdk';
import { fetchSharedVersion, latestVersions } from '../lib/cms/sharedDrafts';
import { SHARED_DRAFT_FIELD, type SharedDraftInfo } from '../lib/cms/sharedDraftInfo';

/** A content reference as delivered by Graph: `{ key, url }` (no item props). */
type ContentRef = { key?: string | null } | null | undefined;

/** Preview/locale context extracted from the parent content. */
export type ExpandContext = {
  edit?: boolean;
  previewToken?: string;
  locale?: string;
};

/**
 * Pull the preview context off a parent content object so referenced items can
 * be fetched in the same mode (draft-in-preview vs published) and locale.
 */
export function previewContextOf(content: unknown): ExpandContext {
  const c = content as {
    __context?: { edit?: boolean; preview_token?: string };
    _metadata?: { locale?: string };
  };
  return {
    edit: c.__context?.edit,
    previewToken: c.__context?.preview_token,
    locale: c._metadata?.locale,
  };
}

/**
 * Expand an array of content references into their full content items.
 *
 * A `contentReference` (or array-of-contentReference) property is delivered by
 * Graph as `{ key, url }` only — NOT the referenced item's properties (see
 * graph/createQuery.js: contentReference selects `{ key url }`). To render the
 * target (e.g. a Service or a Quick Care Card) each reference must be fetched by
 * key. `getClient().getContent(...)` returns the item with its properties
 * de-aliased (removeTypePrefix), so the result is renderable as `content`.
 *
 * With a preview token (the CMS preview, in edit or preview mode), fetches the NEWEST
 * version in the parent's locale: Graph is asked which version that is first (a key
 * alone matches every version, in no useful order), and an unpublished one is marked
 * with `__sharedDraft` so the block can label it (lib/cms/sharedDraftInfo.ts).
 * Otherwise fetches the latest PUBLISHED version. Unresolvable refs are dropped;
 * order is preserved.
 *
 * Named `.ts` (not `.tsx`) so the optimizely.config.mjs `./cms/**\/*.tsx` push
 * glob never scans it — it defines no content type.
 */
export async function expandReferences<T = unknown>(
  refs: ContentRef[] | null | undefined,
  ctx?: ExpandContext,
): Promise<T[]> {
  const keys = (refs ?? []).map((r) => r?.key).filter((k): k is string => !!k);
  if (keys.length === 0) return [];
  const client = getClient();
  const locale = ctx?.locale;
  const previewToken = ctx?.previewToken;

  if (previewToken) {
    // Newest version per key, in the parent's locale first, then any locale (a block not
    // translated yet still renders on a partially translated page).
    const latest = locale ? await latestVersions(keys, locale, previewToken) : new Map();
    const missing = keys.filter((k) => !latest.has(k));
    if (missing.length) for (const [k, v] of await latestVersions(missing, null, previewToken)) latest.set(k, v);

    const items = await Promise.all(
      keys.map(async (key) => {
        const l = latest.get(key);
        if (!l) return null;
        const item = await fetchSharedVersion(key, l.version, previewToken);
        if (item && l.status !== 'Published') {
          const info: SharedDraftInfo = {
            key,
            version: l.version,
            status: l.status,
            publishedVersion: null,
            name: (item._metadata as { displayName?: string } | undefined)?.displayName ?? null,
            type: (item.__typename as string | undefined) ?? null,
          };
          item[SHARED_DRAFT_FIELD] = info;
        }
        return item;
      }),
    );
    return items.filter(Boolean) as T[];
  }

  // Published site: `{ key, locale }` filters published content to that locale branch so
  // translated blocks render on a localized page; `{ key }` alone is NOT locale-filtered
  // (SDK priority rules).
  const fetchOne = async (key: string) => {
    const item = await client.getContent({ key, locale }).catch(() => null);
    // Fall back to the default-locale (or any published) branch when this block
    // hasn't been translated yet — so a partially translated page still renders
    // every block instead of dropping the untranslated ones.
    if (!item && locale) {
      return client.getContent({ key }).catch(() => null);
    }
    return item;
  };

  const items = await Promise.all(keys.map(fetchOne));
  return items.filter(Boolean) as T[];
}
