import type { PreviewParams } from '@optimizely/cms-sdk';
import { OptimizelyComponent, withAppContext } from '@optimizely/cms-sdk/react/server';
import { NextPreviewComponent } from '@optimizely/cms-sdk/react/nextjs';
import Script from 'next/script';
import { getPreview } from '@/lib/cms/content';
import { describePreviewError, missingPreviewParams } from '@/lib/preview';
import PreviewMessage from './PreviewMessage';

// Preview is always per-request (preview tokens, draft versions): never cached.
export const dynamic = 'force-dynamic';

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const CMS_URL = process.env.OPTIMIZELY_CMS_URL?.trim() || undefined;

/**
 * CMS live-preview / on-page-editing route. The CMS opens this URL with preview params
 * (preview_token, key, ctx, ver, loc); see lib/preview.ts.
 *
 * Site chrome comes from app/preview/layout (mirroring how the catch-all gets it from
 * app/[locale]/layout).
 *
 * Uses NextPreviewComponent from /react/nextjs (SDK v3+): soft-refreshes via router.refresh() on
 * save instead of a full reload, and retries CMS media with the preview token (cmsUrl).
 *
 * When there is nothing to render (opened without the CMS params, or Graph returns an error) the
 * page shows a short message instead of failing with a 500. The CMS bridge (communication injector
 * + NextPreviewComponent) is rendered either way, so a save in the editor still refreshes the page.
 */
async function Page({ searchParams }: Props) {
  const params = await searchParams;
  const missing = missingPreviewParams(params);

  let content: Awaited<ReturnType<typeof getPreview>> | null = null;
  let problem: { title: string; detail: string; hint?: string } | null = null;

  if (missing.length) {
    problem = {
      title: 'Nothing to preview',
      detail: `Missing preview parameter${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}.`,
      hint: 'This page is opened by the CMS editor, which adds the content key, version and locale to the URL.',
    };
  } else {
    try {
      content = await getPreview(params as unknown as PreviewParams);
    } catch (err) {
      const detail = describePreviewError(err);
      console.error(`[preview] ${detail}`);
      problem = {
        title: 'Preview unavailable',
        detail,
        hint: 'If the content was just saved, Graph may still be indexing it: save again or reload the editor.',
      };
    }
  }

  const port = process.env.PORT?.trim() || '3009';
  const relativePath = content?._metadata?.url?.default as string | undefined;

  return (
    <>
      {CMS_URL && (
        <Script
          src={new URL('/util/javascript/communicationinjector.js', CMS_URL).href}
          strategy="afterInteractive"
        />
      )}
      <NextPreviewComponent cmsUrl={CMS_URL} />
      {problem ? (
        <PreviewMessage {...problem} />
      ) : (
        <>
          {relativePath && (
            <a
              href={`http://localhost:${port}${relativePath}`}
              target="_blank"
              rel="noopener noreferrer"
              className="fixed top-3 right-3 z-[9999] rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 shadow-md hover:bg-gray-100 transition-colors"
            >
              Open on localhost:{port}
            </a>
          )}
          <OptimizelyComponent content={content} />
        </>
      )}
    </>
  );
}

export default withAppContext(Page);
