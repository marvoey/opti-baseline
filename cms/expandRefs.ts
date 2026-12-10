import { getClient } from '@optimizely/cms-sdk';
import { fetchLatestDraftVersion } from '@/lib/cms/contentVersions';

/** A content reference as delivered by Graph: `{ key, url }` (no item props). */
type ContentRef = { key?: string | null } | null | undefined;

/** `_metadata` shape every Graph content-type fragment includes (the SDK's
 * `IContentMetadata` base fragment) but its own `ContentProperty` inference
 * doesn't type (see cms/expandRefs.ts's `withLatestDrafts` doc comment) — cast
 * to this to read it, the same way the rest of this codebase already casts
 * `(block as any).key` for these same array items. */
type ContentMetadata = { key?: string | null; locale?: string | null } | null | undefined;

/** Preview/locale context extracted from the parent content. */
export type ExpandContext = {
  edit?: boolean;
  previewToken?: string;
  locale?: string;
  /** The parent content's own key — guards against a synthetic/inline array
   * item whose `_metadata.key` happens to echo the parent's, which would
   * otherwise cause a draft re-fetch to wrongly resolve the parent itself. */
  parentKey?: string;
};

/**
 * Pull the preview context off a parent content object so referenced items can
 * be fetched in the same mode (draft-in-preview vs published) and locale.
 */
export function previewContextOf(content: unknown): ExpandContext {
  const c = content as {
    __context?: { edit?: boolean; preview_token?: string };
    _metadata?: { key?: string; locale?: string };
  };
  return {
    edit: c.__context?.edit,
    previewToken: c.__context?.preview_token,
    locale: c._metadata?.locale,
    parentKey: c._metadata?.key,
  };
}

/**
 * Resolve one content item by key, preferring its current DRAFT in edit-mode
 * preview.
 *
 * `GraphClient.getContent()` always resolves PUBLISHED content — passing a
 * preview token to it does not unlock draft resolution (see the SDK's own doc
 * comment on that method). Graph can only return a draft when given the exact
 * version id, and an item's own draft version isn't discoverable through Graph
 * at all, since it belongs to an independent content item with its own
 * version history. So in edit-mode preview, the key's current draft version is
 * looked up via the CMS Content Management API
 * (lib/cms/contentVersions.ts's `fetchLatestDraftVersion`, which REQUIRES
 * OPTIMIZELY_CMS_CLIENT_ID/_SECRET and throws — rather than degrading to
 * published — if they're missing, since silently showing published content
 * while editing a draft would be misleading) and, when one exists, fetched via
 * `getPreviewContent()` (the same draft-resolution path app/preview/page.tsx
 * uses for the root content). Items with no in-progress draft, and all items
 * outside edit-mode preview, fall back to `getContent()` (published).
 */
async function fetchDraftOrPublished(key: string, locale: string | undefined, ctx: ExpandContext | undefined) {
  const client = getClient();
  const usePreview = !!(ctx?.edit && ctx.previewToken);

  const fetchPublished = () => {
    const item = client.getContent({ key, locale }).catch(() => null);
    // Fall back to the default-locale (or any published) branch when this item
    // hasn't been translated yet — so a partially translated page still renders
    // every block instead of dropping the untranslated ones.
    return item.then((resolved) => (!resolved && locale ? client.getContent({ key }).catch(() => null) : resolved));
  };

  if (!usePreview) return fetchPublished();

  const draftVersion = await fetchLatestDraftVersion(key, locale);
  if (!draftVersion) return fetchPublished();

  return client
    .getPreviewContent({ preview_token: ctx!.previewToken!, key, ver: draftVersion, loc: locale ?? '', ctx: 'edit' })
    .catch(() => null);
}

/**
 * Expand an array of content references into their full content items.
 *
 * A `contentReference` (or array-of-contentReference) property is delivered by
 * Graph as `{ key, url }` only — NOT the referenced item's properties (see
 * graph/createQuery.js: contentReference selects `{ key url }`). To render the
 * target (e.g. a Service or a Quick Care Card) each reference must be fetched
 * by key — see `fetchDraftOrPublished` above for how draft vs published is
 * decided. Unresolvable refs are dropped; order is preserved.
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

  const items = await Promise.all(keys.map((key) => fetchDraftOrPublished(key, ctx?.locale, ctx)));
  return items.filter(Boolean) as T[];
}

/**
 * Given content items Graph has ALREADY expanded inline — `mainContent`/
 * `faqContent`-style `array` properties whose `items.type` is `content`, which
 * Graph resolves and embeds directly rather than returning a `{key, url}`
 * stub — swap in each one's current DRAFT in edit-mode preview, when one
 * exists.
 *
 * This distinct step is needed because Graph resolves a `content`-type array
 * item exactly like a `contentReference` under the hood: whatever's linked to
 * the parent's CURRENT version, with no version pinning of its own (see
 * queryUtils.js's `handleContentProperty` — no `key`/`where`/version filter is
 * attached to the nested selection). Some items in such an array may be
 * genuinely shared/reused blocks with their own independent version history
 * (stored in the CMS as `{ reference: "cms://content/{key}" }`, confirmed via
 * the Content Management API), which is why the client already receives full
 * (but possibly stale-to-draft) published data for them, unlike the
 * `{key, url}` stub `contentReference` gets. Every content type's Graph
 * fragment always includes `_metadata.key`/`.locale` (the SDK's
 * `IContentMetadata` base fragment), so each item can be identified for a
 * draft check without any extra fetch just to discover its key.
 */
export async function withLatestDrafts<T>(items: T[], ctx?: ExpandContext): Promise<T[]> {
  if (!ctx?.edit || !ctx.previewToken) return items;

  const refreshOne = async (item: T): Promise<T> => {
    const meta = (item as { _metadata?: ContentMetadata })?._metadata;
    const key = meta?.key;
    if (!key || key === ctx.parentKey) return item;
    const locale = meta?.locale ?? ctx.locale;

    // Already have this item's published data (it's `item` itself) — only a
    // network round-trip when a newer draft actually exists.
    const draftVersion = await fetchLatestDraftVersion(key, locale ?? undefined);
    if (!draftVersion) return item;

    const draft = await getClient()
      .getPreviewContent({ preview_token: ctx.previewToken!, key, ver: draftVersion, loc: locale ?? '', ctx: 'edit' })
      .catch(() => null);
    return (draft as T | null) ?? item;
  };

  return Promise.all(items.map(refreshOne));
}
