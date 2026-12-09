import { type PreviewParams } from '@optimizely/cms-sdk';
import { OptimizelyComponent, setContext, withAppContext } from '@optimizely/cms-sdk/react/server';
import { NextPreviewComponent } from '@optimizely/cms-sdk/react/nextjs';
import Script from 'next/script';
import { PreviewToolbarSlot } from './_components/PreviewToolbar';
import { buildShareState } from './_lib/shareState';
import { loadPreview } from './_lib/loadPreview';
import MediaPreview from './_components/MediaPreview';
import { sharedDraftLabel } from '@/lib/cms/sharedDraftInfo';

// Preview is always per-request (preview tokens, draft versions) — never cached.
export const dynamic = 'force-dynamic';

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * CMS live-preview / on-page-editing route. The CMS opens this URL with preview
 * params (preview_token, key, ctx, ver, loc).
 *
 * Site chrome comes from app/preview/layout (mirroring how the catch-all gets
 * it from app/[locale]/layout).
 *
 * Uses NextPreviewComponent from /react/nextjs (SDK v3+): soft-refreshes via
 * router.refresh() on save instead of a full reload, and retries CMS media with
 * the preview token (cmsUrl).
 *
 * Also works out the editor toolbar shown by app/preview/layout: a "Share draft link"
 * (a signed, expiring link to this version for someone outside the team, opening
 * app/preview/share/[token], because the preview_token in this URL only lives five
 * minutes) and "Open on localhost". Layouts don't get searchParams, hence the slot.
 */
async function Page({ searchParams }: Props) {
  const params = (await searchParams) as unknown as PreviewParams;
  const injectorSrc = new URL(
    '/util/javascript/communicationinjector.js',
    process.env.OPTIMIZELY_CMS_URL,
  ).href;

  const loaded = await loadPreview(params);
  if (loaded.kind === 'media') {
    // A file the editor selected (report PDF, cover image): not a page, so no share toolbar.
    return (
      <>
        <Script src={injectorSrc} strategy="afterInteractive" />
        <NextPreviewComponent cmsUrl={process.env.OPTIMIZELY_CMS_URL} />
        <MediaPreview media={loaded.media} />
      </>
    );
  }
  const content = loaded.content;
  // Shared blocks shown in their newest unpublished version (lib/cms/sharedDrafts.ts), for the toolbar.
  const sharedDrafts = loaded.sharedDrafts.map((d) => ({
    key: d.key,
    name: d.name ?? d.type ?? d.key,
    version: d.version,
    label: sharedDraftLabel(d),
    publishedVersion: d.publishedVersion,
  }));
  const share = await buildShareState(params);
  // Blocks that depend on the page they sit on (UliChildPageListBlock) read it from here.
  setContext({ currentContent: content });

  const port = process.env.PORT?.trim() || '3009';
  const relativePath = content?._metadata?.url?.default as string | undefined;

  return (
    <>
      <Script src={injectorSrc} strategy="afterInteractive" />
      <NextPreviewComponent cmsUrl={process.env.OPTIMIZELY_CMS_URL} />
      <PreviewToolbarSlot
        share={share}
        localhostHref={relativePath ? `https://localhost:${port}${relativePath}` : undefined}
        localhostLabel={`Open on localhost:${port}`}
        sharedDrafts={sharedDrafts}
      />
      <OptimizelyComponent content={content} />
    </>
  );
}

export default withAppContext(Page);
