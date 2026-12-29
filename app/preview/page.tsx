import { OptimizelyComponent, withAppContext } from '@optimizely/cms-sdk/react/server';
import { NextPreviewComponent } from '@optimizely/cms-sdk/react/nextjs';
import Script from 'next/script';
import { getPreview, type CmsContent } from '@/lib/cms/content';
import { DEFAULT_LOCALE_ENTRY, LOCALES } from '@/lib/locales';
import { warnOnce } from '@/lib/monitoring';
import {
  describePreviewError,
  firstParam,
  missingPreviewParams,
  previewBridge,
  previewLocale,
  toPreviewParams,
} from '@/lib/preview';
import { resolveSite } from '@/lib/site';
import SiteChrome from '../_components/SiteChrome';
import FxPanel, { fxPanelMode } from './FxPanel';
import PreviewMessage from './PreviewMessage';
import PreviewNotice from './PreviewNotice';
import PreviewToolbar from './PreviewToolbar';

// Preview is always per-request (preview tokens, draft versions): never cached.
export const dynamic = 'force-dynamic';

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// How this preview connects to the CMS editor. A missing or invalid OPTIMIZELY_CMS_URL does not stop
// the preview: it renders without the bridge and says why (the notice, and one line in the server log).
const BRIDGE = previewBridge(process.env.OPTIMIZELY_CMS_URL);

/**
 * CMS live-preview / on-page-editing route. The CMS opens this URL with preview params
 * (preview_token, key, ctx, ver, loc); see lib/preview.ts.
 *
 * The page draws the same site chrome as the published pages (SiteChrome), in the language of what
 * is being previewed: the content's own language, else the `loc` param, else the default. (A layout
 * cannot read search params, so unlike app/[locale]/layout this cannot be done there.) `<html lang>`
 * stays the default; a wrapper with the right `lang` around the chrome and content covers the rest.
 *
 * Uses NextPreviewComponent from /react/nextjs (SDK v3+): soft-refreshes via router.refresh() on
 * save instead of a full reload, and retries CMS media with the preview token (cmsUrl).
 *
 * What it renders:
 *   - a page or experience: as on the live site
 *   - a block opened on its own (a shared block): the block, with its property overlays. It gets no
 *     `data-epi-block-id`: that names a node of an experience's composition, and on a block's own preview
 *     Visual Builder then draws no property overlays (seen 23 Dec 2026 with cms:share's shared blocks)
 *   - an uploaded image, video or file: cms/MediaPreview (see lib/cms/mediaTypes.ts)
 *   - nothing (opened without the CMS params, or Graph returns an error): a short message instead of
 *     a 500. getPreview waits for Graph to index a version saved a moment ago (lib/cms/content.ts).
 * The CMS bridge (communication injector + NextPreviewComponent) is rendered in every case, so a save
 * in the editor still refreshes the page. When OPTIMIZELY_CMS_URL is missing or not a web address, the
 * injector is left out and a notice at the bottom of the page says so (see previewBridge).
 */
async function Page({ searchParams }: Props) {
  if (BRIDGE.notice) warnOnce('preview', `${BRIDGE.notice.title}. ${BRIDGE.notice.detail}`);
  const params = await searchParams;
  const missing = missingPreviewParams(params);
  const previewParams = toPreviewParams(params);

  let content: CmsContent | null = null;
  let problem: { title: string; detail: string; hint?: string } | null = null;

  if (missing.length) {
    problem = {
      title: 'Nothing to preview',
      detail: `Missing preview parameter${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}.`,
      hint: 'This page is opened by the CMS editor, which adds the content key, version and locale to the URL.',
    };
  } else {
    try {
      content = await getPreview(previewParams);
    } catch (err) {
      // getPreview has already logged the failure with the content key, version and locale.
      const detail = describePreviewError(err);
      problem = {
        title: 'Preview unavailable',
        detail,
        hint: 'If the content was just saved, Graph may still be indexing it: save again or reload the editor.',
      };
    }
  }

  // Local-dev shortcut to the same page on this machine. Pages have a relative URL; media has an
  // absolute one on the CMS host, so it gets no link.
  const port = process.env.PORT?.trim() || '3009';
  const url = content?._metadata?.url?.default;
  const relativePath = process.env.NODE_ENV === 'development' && url?.startsWith('/') ? url : undefined;

  // The chrome's language: what is being previewed, else what the CMS asked for (the content may not
  // have loaded), else the default. `contents` keeps the wrapper out of the page layout (the body is a
  // flex column and the chrome's parts are its children) while `lang` still applies to everything inside.
  const locale = previewLocale([content?._metadata?.locale, firstParam(params.loc)], LOCALES, DEFAULT_LOCALE_ENTRY);
  const site = await resolveSite();

  // The preview-only tools, all in one bar above the site header (see PreviewToolbar for why it is not floating).
  const shown = problem ? null : content;
  const fxPanel = shown && fxPanelMode(shown.__typename) ? <FxPanel params={previewParams} typename={shown.__typename} /> : null;
  const localLink = relativePath ? (
    <a
      href={`http://localhost:${port}${relativePath}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block rounded-md border border-gray-300 bg-white px-2.5 py-1 font-medium text-gray-700 hover:bg-gray-50 transition-colors"
    >
      Open on localhost:{port}
    </a>
  ) : null;

  return (
    <div lang={locale.key} className="contents">
      <PreviewToolbar
        start={fxPanel}
        end={localLink}
        notice={BRIDGE.notice ? <PreviewNotice {...BRIDGE.notice} /> : null}
      />
      <SiteChrome site={site} locale={locale}>
        {BRIDGE.injectorSrc && <Script src={BRIDGE.injectorSrc} strategy="afterInteractive" />}
        <NextPreviewComponent cmsUrl={BRIDGE.cmsUrl} />
        {problem || !content ? (
          <PreviewMessage {...(problem ?? { title: 'Nothing to preview', detail: 'The CMS returned no content.' })} />
        ) : (
          <OptimizelyComponent content={content} />
        )}
      </SiteChrome>
    </div>
  );
}

export default withAppContext(Page);
