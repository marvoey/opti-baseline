/**
 * List existing `_Image` content via Optimizely Graph, for the /cms image
 * picker (see lib/cms/content.ts `isImagePickerProperty`).
 *
 * Graph, not the Content Management API, because it already has a working
 * search/query surface and every image's rendition URL — the CMA has neither
 * without walking the whole content tree. Graph is configured process-wide
 * by cms/registry.ts's `config()` call, so `getClient()` needs no extra
 * setup here — same pattern as app/[locale]/[[...slug]]/page.tsx.
 */

import { getClient } from '@optimizely/cms-sdk';

export type CmsImage = {
  key: string;
  displayName: string;
  url: string;
  width?: number;
  height?: number;
};

const IMAGES_QUERY = /* GraphQL */ `
  query Images($limit: Int) {
    _Image(limit: $limit) {
      items {
        _metadata {
          key
          displayName
          url {
            default
          }
        }
        _imageMetadata {
          width
          height
        }
      }
    }
  }
`;

type ImagesQueryResult = {
  _Image?: {
    items?: {
      _metadata?: { key: string; displayName: string; url?: { default?: string } };
      _imageMetadata?: { width?: number; height?: number };
    }[];
  };
};

export type ListImagesResult = { ok: true; images: CmsImage[] } | { ok: false; message: string };

export async function listImages(limit = 50): Promise<ListImagesResult> {
  try {
    const data = (await getClient().request(IMAGES_QUERY, { limit })) as ImagesQueryResult;
    const items = data._Image?.items ?? [];
    const images: CmsImage[] = items
      .filter((item) => item._metadata?.key && item._metadata?.url?.default)
      .map((item) => ({
        key: item._metadata!.key,
        displayName: item._metadata!.displayName || item._metadata!.key,
        url: item._metadata!.url!.default!,
        width: item._imageMetadata?.width,
        height: item._imageMetadata?.height,
      }));
    return { ok: true, images };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : String(err) };
  }
}
