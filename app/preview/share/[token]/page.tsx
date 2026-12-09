import type { Metadata } from 'next';
import { getClient } from '@optimizely/cms-sdk';
import { OptimizelyComponent, setContext, withAppContext } from '@optimizely/cms-sdk/react/server';
import { mintPreviewToken } from '@/lib/cms/previewToken';
import { applySharedDrafts } from '@/lib/cms/sharedDrafts';
import { verifyShareToken } from '@/lib/shareLink';
import ShareNotice from '../../_components/ShareNotice';

// Always rendered per request: the draft changes, and the CMS token minted below is short lived.
export const dynamic = 'force-dynamic';

// A private draft: keep it out of search engines and do not leak the link (the token is in
// the path) to other sites through the Referer header when the reviewer follows a link.
export const metadata: Metadata = {
  title: 'Draft preview',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: 'no-referrer',
};

type Props = { params: Promise<{ token: string }> };

const EXPIRY_FORMAT = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
});

/**
 * Read-only draft preview for someone outside the team, opened from the link made by
 * the Share control on /preview (app/preview/page.tsx). No CMS login: the signed token
 * in the URL (lib/shareLink.ts) names one content version and an expiry, and the server
 * mints a fresh CMS preview token for exactly that version (lib/cms/previewToken.ts).
 *
 * No editing overlays and no CMS communication script: this is a plain rendered page.
 */
async function Page({ params }: Props) {
  const { token } = await params;

  const verified = verifyShareToken(token);
  if (!verified.ok) return <ShareNotice kind={verified.reason} />;
  const { key, ver, loc } = verified.target;

  const minted = await mintPreviewToken({ key, ver });
  if (!minted.ok) {
    console.error(`[preview-share] could not mint a preview token for ${key} v${ver}: ${minted.message}`);
    return <ShareNotice kind={minted.reason === 'not-found' ? 'gone' : 'unavailable'} />;
  }

  const content = await getClient()
    .getPreviewContent({ key, ver, loc, ctx: 'preview', preview_token: minted.previewToken }, { resolveTaxonomy: true })
    .catch((err: unknown) => {
      console.error(`[preview-share] could not load ${key} v${ver} (${loc}):`, err);
      return null;
    });
  if (!content) return <ShareNotice kind="unavailable" />;
  // Show shared blocks in their newest draft too (marked Draft), as the editor saw them.
  await applySharedDrafts(content, minted.previewToken);
  // Blocks that depend on the page they sit on (UliChildPageListBlock) read it from here.
  setContext({ currentContent: content });

  return (
    <>
      <div
        role="status"
        className="fixed bottom-4 left-1/2 z-[9999] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-center text-xs font-medium text-amber-900 shadow-md"
      >
        Draft preview, not published. This link expires {EXPIRY_FORMAT.format(verified.expiresAt)} UTC.
      </div>
      <OptimizelyComponent content={content} />
    </>
  );
}

export default withAppContext(Page);