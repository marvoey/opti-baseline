import { getClient, type PreviewParams } from '@optimizely/cms-sdk';
import { applySharedDrafts, type SharedDraftInfo } from '@/lib/cms/sharedDrafts';

/** A file item (a PDF, an image) that the editor opened in the preview pane. */
export type PreviewMedia = {
  name: string;
  /** Public URL of the file on the CMS, when Graph has one. */
  url: string | null;
};

export type LoadedPreview =
  // sharedDrafts: shared blocks shown in their newest unpublished version (lib/cms/sharedDrafts.ts).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  | { kind: 'content'; content: any; sharedDrafts: SharedDraftInfo[] }
  | { kind: 'media'; media: PreviewMedia };

// Asked without stored queries on purpose: for media items Graph answers a stored
// version of the SDK's own type lookup with an empty `types` list.
const MEDIA_QUERY = `
query PreviewMedia($key: String, $version: String, $loc: String) {
  _Content(where: { _metadata: { key: { eq: $key }, version: { eq: $version }, locale: { eq: $loc } } }) {
    item {
      _metadata {
        displayName
        types
        url { default }
      }
    }
  }
}`;

/**
 * Loads what the CMS asks us to preview.
 *
 * Pages and blocks go through the SDK as before. A file item picked in the editor
 * (the report PDF, the cover image) is not a page: the SDK reads its type through a
 * stored query, Graph returns no type for it, and the SDK then throws "Content with
 * key ... could not be found" for an item that exists. So when (and only when) the SDK
 * says that, ask Graph directly whether the item is a media file and, if so, return a
 * small description of it for app/preview/_components/MediaPreview.tsx.
 *
 * Shared blocks referenced by the content arrive from Graph in their PUBLISHED version;
 * applySharedDrafts swaps in their newest draft and marks it, so the editor sees their
 * unpublished changes too.
 */
export async function loadPreview(params: PreviewParams): Promise<LoadedPreview> {
  const client = getClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let content: any;
  try {
    content = await client.getPreviewContent(params, { resolveTaxonomy: true });
  } catch (err) {
    if (!(err instanceof Error) || !err.message.includes('could not be found')) throw err;
    const data = await client
      .request(
        MEDIA_QUERY,
        { key: params.key, version: String(params.ver), loc: params.loc ?? '' },
        params.preview_token,
        false,
        undefined,
        false,
      )
      .catch(() => null);
    const meta = data?._Content?.item?._metadata as
      | { displayName?: string; types?: string[]; url?: { default?: string | null } }
      | undefined;
    if (!meta?.types?.includes('_Media')) throw err;
    return { kind: 'media', media: { name: meta.displayName ?? 'File', url: meta.url?.default ?? null } };
  }
  const sharedDrafts = await applySharedDrafts(content, params.preview_token);
  return { kind: 'content', content, sharedDrafts };
}
