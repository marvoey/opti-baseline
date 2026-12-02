// Image helpers for the [SGE] blocks: CMS media first, the legacy image URL as the fallback.
// Kept as `.ts` (not `.tsx`) so the `./cms/**/*.tsx` push glob does not scan it: it defines no content type.
// Same approach as the ULI branch (cms/uliHelpers.ts: mediaOf / resolveImage).

/** A `url` property as Graph delivers it (an object), or a plain string when set by hand. */
export type UrlValue =
  | string
  | { default?: string | null; base?: string | null; internal?: string | null }
  | null
  | undefined;

/** Resolve a usable string from a `url` property ('' when empty). */
export function urlOf(value: UrlValue): string {
  if (!value) return '';
  if (typeof value === 'string') return value.trim();
  return (value.default ?? value.internal ?? '').trim();
}

/**
 * A `contentReference` to an image, as Graph delivers it (InferredContentReference in the SDK):
 * `{ key, url, item }`. For CMS media (built-in ImageMedia, base type _image) `item` carries
 * `assetMetadata { url mimeType fileSize }` and `imageMetadata { width height }`; for a DAM image
 * it carries `Url`, `Width`, `Height`.
 */
export type MediaRef =
  | { key?: string | null; url?: { default?: string | null } | null; item?: unknown }
  | null
  | undefined;

/**
 * An image ready to render: where it is and (when known) how big it is. `legacy` marks the fallback
 * (an old image URL field): it is shown as is, straight from its own host, not resized by next/image.
 */
export type SgeImageSource = { src: string; width: number | null; height: number | null; legacy?: boolean };

const rec = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** A field of a media item. The SDK prefixes aliases with the type name in some queries (`ImageMedia__assetMetadata`). */
function field(item: Record<string, unknown>, name: string): Record<string, unknown> | null {
  const direct = rec(item[name]);
  if (direct) return direct;
  for (const [key, value] of Object.entries(item)) {
    if (key.endsWith(`__${name}`) && rec(value)) return rec(value);
  }
  return null;
}

/** Make a CMS-relative media path absolute (media URLs normally arrive absolute already). */
function absolute(src: string): string {
  if (!src.startsWith('/')) return src;
  const host = (process.env.OPTIMIZELY_CMS_URL ?? '').replace(/\/$/, '');
  return host ? `${host}${src}` : src;
}

/** The image a media reference points at, or null when it is empty or unresolved (for example an unpublished draft). */
export function mediaOf(ref: MediaRef): SgeImageSource | null {
  const r = rec(ref);
  if (!r) return null;
  const item = rec(r.item);
  const asset = item ? field(item, 'assetMetadata') : null;
  const size = item ? field(item, 'imageMetadata') : null;
  const src = str(asset?.url) ?? (item ? str(item.Url) : null) ?? str(rec(r.url)?.default);
  if (!src) return null;
  return {
    src: absolute(src),
    width: num(size?.width) ?? (item ? num(item.Width) : null),
    height: num(size?.height) ?? (item ? num(item.Height) : null),
  };
}

/**
 * The image to show: the CMS media reference when set, otherwise the legacy URL property
 * (kept, deprecated, so content that has not been migrated still renders).
 */
export function resolveImage(media: MediaRef, legacyUrl?: UrlValue): SgeImageSource | null {
  const fromMedia = mediaOf(media);
  if (fromMedia) return fromMedia;
  const legacy = urlOf(legacyUrl);
  return legacy ? { src: legacy, width: null, height: null, legacy: true } : null;
}

/**
 * A list of images (slideshow): the media list when it resolves to at least one image, otherwise the
 * legacy list of URLs. The lists are not mixed, so the editor sees exactly one source in use.
 */
export function resolveImages(media: MediaRef[] | null | undefined, legacyUrls?: UrlValue[] | null): SgeImageSource[] {
  const fromMedia = (media ?? []).map(mediaOf).filter((m): m is SgeImageSource => !!m);
  if (fromMedia.length) return fromMedia;
  return (legacyUrls ?? [])
    .map(urlOf)
    .filter(Boolean)
    .map((src) => ({ src, width: null, height: null, legacy: true }));
}
