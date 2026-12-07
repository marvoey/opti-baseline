'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import SharePreviewLink from './SharePreviewLink';
import type { ShareState } from '../_lib/shareState';

/**
 * Editor toolbar for the CMS preview: "Share draft link" and "Open on localhost".
 *
 * Rendered by app/preview/layout.tsx, ABOVE the site chrome and in normal document
 * flow (not position: fixed over the page). In Visual Builder the CMS draws its block
 * selection overlays in the PARENT window, on top of this iframe, at every block's
 * position. Anything floating over a block, whatever its z-index, sits under those
 * overlays and cannot be clicked. A strip of its own has no block beneath it, and the
 * share panel opens inside the strip (pushing the page down) for the same reason.
 *
 * Layouts don't receive searchParams, so the page (app/preview/page.tsx), which loads
 * the previewed content, hands the data up through <PreviewToolbarSlot>. Routes that
 * render no slot (e.g. app/preview/share/[token]) show no toolbar.
 */

type ToolbarData = {
  share?: ShareState;
  localhostHref?: string;
  localhostLabel?: string;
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
export function PreviewToolbarSlot({ share, localhostHref, localhostLabel }: ToolbarData) {
  const setData = useContext(SetDataContext);
  useEffect(() => {
    setData?.({ share, localhostHref, localhostLabel });
    return () => setData?.(null);
  }, [setData, share, localhostHref, localhostLabel]);
  return null;
}

export function PreviewToolbar() {
  const data = useContext(DataContext);
  if (!data || (!data.share && !data.localhostHref)) return null;
  return (
    <div className="flex items-start justify-end gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2 text-gray-700">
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