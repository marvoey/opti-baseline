/**
 * Helpers for the CMS preview route (app/preview/page.tsx). Kept free of React and Next so they
 * can be unit-tested.
 */

import type { PreviewParams } from '@optimizely/cms-sdk';
import type { Locale } from '@/lib/locales';
import { originOf } from './previewHeaders';

/** Search params as Next passes them to a page. */
export type SearchParams = Record<string, string | string[] | undefined>;

/** The first value of a search param ('' when it is absent). */
export function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

/** The preview params as the SDK takes them: a string each, empty when the CMS did not send one. */
export function toPreviewParams(params: SearchParams): PreviewParams {
  return {
    key: firstParam(params.key).trim(),
    ver: firstParam(params.ver).trim(),
    loc: firstParam(params.loc).trim(),
    ctx: firstParam(params.ctx).trim(),
    preview_token: firstParam(params.preview_token).trim(),
  };
}

/**
 * The preview params the CMS always sends, which the preview cannot work without. The CMS preview
 * URL is `{host}/preview/?key={key}&ver={version}&loc={locale}&ctx={context}`, plus `preview_token`
 * when the application uses preview tokens. `loc` is empty for media, so it is not required.
 */
const REQUIRED_PARAMS = ['key', 'ver'] as const;

/** The required preview params that are missing or empty (none when the CMS opened the page). */
export function missingPreviewParams(params: SearchParams): string[] {
  return REQUIRED_PARAMS.filter((name) => !firstParam(params[name]).trim());
}

/**
 * The locale the preview's header, footer and UI text are in: the first of `candidates` (the
 * previewed content's own language, then the CMS's `loc` param) that is an enabled language, else
 * `fallback`. A tag matches by its own key (case-insensitive), then by its base language
 * (sv-SE -> sv). Media and blocks carry no language (an empty `loc`), so they get the fallback.
 */
export function previewLocale(
  candidates: ReadonlyArray<string | null | undefined>,
  locales: readonly Locale[],
  fallback: Locale,
): Locale {
  for (const candidate of candidates) {
    const tag = candidate?.trim().toLowerCase();
    if (!tag) continue;
    const match =
      locales.find((l) => l.key.toLowerCase() === tag) ?? locales.find((l) => l.key.toLowerCase() === tag.split('-')[0]);
    if (match) return match;
  }
  return fallback;
}

/** What the preview shows the person running the site when its setup is wrong (app/preview/PreviewNotice.tsx). */
export type PreviewNoticeContent = { title: string; detail: string; hint?: string };

/** How the preview connects to the CMS editor, worked out from OPTIMIZELY_CMS_URL. */
export type PreviewBridge = {
  /** The CMS origin, for NextPreviewComponent (media needs it to retry with the preview token). */
  cmsUrl?: string;
  /** The CMS script that connects the editor to this page for on-page editing. */
  injectorSrc?: string;
  /** Set when OPTIMIZELY_CMS_URL cannot be used: the preview still renders, but without the bridge. */
  notice?: PreviewNoticeContent;
};

const INJECTOR_PATH = '/util/javascript/communicationinjector.js';
/** The value .env.example ships with: copied as is, it points at no CMS. */
const EXAMPLE_CMS_HOST = /^your-instance\./i;

const CMS_URL_EFFECTS =
  'The CMS editor cannot connect to this page for on-page editing, and images or files that need a preview token may not load.';
const CMS_URL_HINT =
  'Set OPTIMIZELY_CMS_URL in .env (or the hosting environment) to your CMS address, for example https://your-instance.cms.optimizely.com/, and restart the server.';

/**
 * Work out the CMS connection of /preview from OPTIMIZELY_CMS_URL. A usable value gives the CMS
 * origin and the script address. A missing, example or invalid value gives a notice instead (the page
 * keeps rendering, as the editor still needs to see the content), and the script is not loaded:
 * `new URL(path, 'not-a-url')` would otherwise throw and turn the preview into a 500.
 */
export function previewBridge(raw: string | undefined): PreviewBridge {
  const value = raw?.trim();
  if (!value) {
    return { notice: { title: 'OPTIMIZELY_CMS_URL is not set', detail: CMS_URL_EFFECTS, hint: CMS_URL_HINT } };
  }
  const origin = originOf(value);
  if (!origin) {
    return {
      notice: {
        title: 'OPTIMIZELY_CMS_URL is not a valid web address',
        detail: `The value "${describePreviewError(value).slice(0, 80)}" does not start with https:// (or http://). ${CMS_URL_EFFECTS}`,
        hint: CMS_URL_HINT,
      },
    };
  }
  if (EXAMPLE_CMS_HOST.test(new URL(origin).hostname)) {
    return {
      notice: { title: 'OPTIMIZELY_CMS_URL is still the example value', detail: CMS_URL_EFFECTS, hint: CMS_URL_HINT },
    };
  }
  return { cmsUrl: origin, injectorSrc: new URL(INJECTOR_PATH, origin).href };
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

/**
 * Whether an error means "Graph has not indexed this version (yet)", as opposed to a real failure.
 * Graph indexes a save a moment after the CMS reports it, so the preview asks again shortly after.
 * The SDK words it two ways, depending on the query that ran:
 *   Content with key '...' could not be found. Verify it exists in the CMS.
 *   No content found for key ...
 */
export function isPreviewNotFound(err: unknown): boolean {
  return err instanceof Error && /could not be found|No content found for key/i.test(err.message);
}

/**
 * Content the editor can select on the page: an experience is selected through the nodes of its
 * composition, but a block opened on its own has no composition node, so `pa(content.__composition)`
 * (used by every block component for `data-epi-block-id`) would be empty and the block could not
 * be selected in on-page editing. This gives such content a composition key of its own: the key
 * the CMS put in the preview URL. Experiences, and content that already has a composition, are
 * returned unchanged.
 */
export function withStandaloneComposition<T extends object>(content: T, key: string): T {
  const c = content as { composition?: { nodes?: unknown }; __composition?: unknown };
  if (!key || c.__composition || Array.isArray(c.composition?.nodes)) return content;
  return { ...content, __composition: { key } };
}