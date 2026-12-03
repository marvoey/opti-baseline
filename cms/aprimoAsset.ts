// Helpers for the value saved by the "Aprimo Asset" property editor. Kept as `.ts` (not `.tsx`) so the
// `./cms/**/*.tsx` push glob does not scan it - only files that define content types should be picked up.

/**
 * The document the Aprimo property editor (OCP app `aprimo_cms_asset_picker`) saves into a plain string
 * property, serialised as JSON. `url` is the public Aprimo CDN link of the asset; `thumbnailUrl` is a signed,
 * short-lived preview link and must not be rendered on the live site.
 */
export type AprimoAssetValue = {
  v?: number;
  recordId: string;
  url: string;
  thumbnailUrl?: string | null;
  title?: string | null;
  alt?: string | null;
  width?: number | null;
  height?: number | null;
  selectedAt?: string | null;
};

const HTTP_URL = /^https?:\/\//i;
const isHttpUrl = (value: unknown): value is string => typeof value === 'string' && HTTP_URL.test(value.trim());
const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null);
const size = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null);

/**
 * Parse the saved property value. Returns null when nothing usable is stored (empty, invalid JSON, or no
 * http(s) url), so callers can simply skip rendering. A bare http(s) URL string is accepted too.
 */
export function parseAprimoAsset(raw: string | null | undefined): AprimoAssetValue | null {
  const value = raw?.trim();
  if (!value) return null;

  if (HTTP_URL.test(value)) return { recordId: '', url: value };
  if (!value.startsWith('{')) return null;

  try {
    const data = JSON.parse(value) as Record<string, unknown>;
    if (!isHttpUrl(data.url)) return null;
    return {
      v: typeof data.v === 'number' ? data.v : undefined,
      recordId: text(data.recordId) ?? '',
      url: data.url.trim(),
      thumbnailUrl: text(data.thumbnailUrl),
      title: text(data.title),
      alt: text(data.alt),
      width: size(data.width),
      height: size(data.height),
      selectedAt: text(data.selectedAt),
    };
  } catch {
    return null;
  }
}
