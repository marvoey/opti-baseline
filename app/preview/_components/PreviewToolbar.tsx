'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import SharePreviewLink from './SharePreviewLink';
import type { ShareState } from '../_lib/shareState';

/**
 * Editor toolbar for the CMS preview: shared blocks shown as drafts, "Share draft link"
 * and "Open on localhost".
 *
 * Rendered by app/preview/layout.tsx, ABOVE the site chrome and in normal document
 * flow (not position: fixed over the page). In Visual Builder the CMS draws its block
 * selection overlays in the PARENT window, on top of this iframe, at every block's
 * position. Anything floating over a block, whatever its z-index, sits under those
 * overlays and cannot be clicked. A strip of its own has no block beneath it, and the
 * share panel and the draft list open inside the strip (pushing the page down) for the
 * same reason.
 *
 * Layouts don't receive searchParams, so the page (app/preview/page.tsx), which loads
 * the previewed content, hands the data up through <PreviewToolbarSlot>. Routes that
 * render no slot (e.g. app/preview/share/[token]) show no toolbar.
 */

/** A shared block the preview shows in an unpublished version (lib/cms/sharedDrafts.ts). */
export type ToolbarSharedDraft = {
  key: string;
  name: string;
  version: string;
  label: string;
  publishedVersion: string | null;
};

type ToolbarData = {
  share?: ShareState;
  localhostHref?: string;
  localhostLabel?: string;
  sharedDrafts?: ToolbarSharedDraft[];
};

const DataContext = createContext<ToolbarData | null>(null);
const SetDataContext = createContext<((data: ToolbarData | null) => void) | null>(null);

export function PreviewToolbarProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<ToolbarData | null>(null);
  return (
    <SetDataContext.Provider value={setData}>
      <DataContext.Provider value={data}>{children}</DataContext.Provider>
    </SetDataContext.Provider>
  );
}

/** Rendered by the page: publishes what the layout's toolbar should show. Renders nothing itself. */
export function PreviewToolbarSlot({ share, localhostHref, localhostLabel, sharedDrafts }: ToolbarData) {
  const setData = useContext(SetDataContext);
  useEffect(() => {
    setData?.({ share, localhostHref, localhostLabel, sharedDrafts });
    return () => setData?.(null);
  }, [setData, share, localhostHref, localhostLabel, sharedDrafts]);
  return null;
}

function SharedDraftsNotice({ drafts }: { drafts: ToolbarSharedDraft[] }) {
  const n = drafts.length;
  return (
    <details className="mr-auto text-xs">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 font-medium text-amber-900 shadow-sm hover:bg-amber-100">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />
        {n} shared block{n === 1 ? '' : 's'} shown as draft
      </summary>
      <div className="mt-2 max-w-xl rounded-md border border-amber-200 bg-white p-3 text-gray-700 shadow-sm">
        <p>
          These shared blocks have unpublished changes. The preview shows their newest version, marked
          <span className="mx-1 font-bold uppercase tracking-wider text-amber-900">Draft</span>
          on the page. Visitors see the published version until each block is published itself.
        </p>
        <ul className="mt-2 space-y-1">
          {drafts.map((d) => (
            <li key={`${d.key}@${d.version}`}>
              <span className="font-medium text-gray-900">{d.name}</span>{' '}
              <span className="text-gray-500">
                ({d.label} v{d.version}
                {d.publishedVersion ? `, published v${d.publishedVersion}` : ''})
              </span>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

export function PreviewToolbar() {
  const data = useContext(DataContext);
  const drafts = data?.sharedDrafts ?? [];
  if (!data || (!data.share && !data.localhostHref && !drafts.length)) return null;
  return (
    <div className="flex items-start justify-end gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2 text-gray-700">
      {drafts.length > 0 && <SharedDraftsNotice drafts={drafts} />}
      {data.share && <SharePreviewLink share={data.share} />}
      {data.localhostHref && (
        <a
          href={data.localhostHref}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-100"
        >
          {data.localhostLabel ?? 'Open on localhost'}
        </a>
      )}
    </div>
  );
}
