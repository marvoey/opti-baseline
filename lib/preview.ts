/**
 * Helpers for the CMS preview route (app/preview/page.tsx). Kept free of React and Next so they
 * can be unit-tested.
 */

/** Search params as Next passes them to a page. */
export type SearchParams = Record<string, string | string[] | undefined>;

/**
 * The preview params the CMS always sends, which the preview cannot work without. The CMS preview
 * URL is `{host}/preview/?key={key}&ver={version}&loc={locale}&ctx={context}`, plus `preview_token`
 * when the application uses preview tokens. `loc` is empty for media, so it is not required.
 */
const REQUIRED_PARAMS = ['key', 'ver'] as const;

/** The required preview params that are missing or empty (none when the CMS opened the page). */
export function missingPreviewParams(params: SearchParams): string[] {
  return REQUIRED_PARAMS.filter((name) => {
    const value = params[name];
    const first = Array.isArray(value) ? value[0] : value;
    return !first?.trim();
  });
}

const MAX_ERROR_LENGTH = 300;

/**
 * A preview error as one short line that is safe to show in the editor and write to the log:
 * preview tokens (JWTs), `preview_token=` values and Bearer tokens are redacted, and long messages
 * are cut to 300 characters.
 */
export function describePreviewError(err: unknown): string {
  const raw = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  const redacted = raw
    .replace(/(preview_token=)[^&\s"']+/gi, '$1[redacted]')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/g, '$1[redacted]')
    .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/g, '[redacted token]')
    .replace(/\s+/g, ' ')
    .trim();
  return redacted.length > MAX_ERROR_LENGTH ? `${redacted.slice(0, MAX_ERROR_LENGTH)}...` : redacted;
}
