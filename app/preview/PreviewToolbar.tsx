import type { ReactNode } from 'react';

/**
 * The preview-only bar at the very top of the CMS preview, above the site header and every block. It holds what
 * only editors see: the FX test panel (start), the "Open on localhost" link (end) and the setup notice (below).
 *
 * It is part of the page flow, NOT fixed on top of it. The CMS editor draws its own overlays over the blocks of the
 * page and can stretch the preview iframe to the page's full height: anything floating over the page (fixed) was
 * covered by those overlays, or ended up at the end of a long page. A bar above all the content has no block under
 * it, so nothing covers it. The cost: the page starts a bar lower in the preview, and opening the FX panel pushes
 * the page down while it is open.
 *
 * No CMS editing attributes, so on-page editing never treats it as content. Renders nothing when it has nothing to
 * show. English only, like the rest of the preview's own text: an editor tool, not site content.
 */
export default function PreviewToolbar({ start, end, notice }: { start?: ReactNode; end?: ReactNode; notice?: ReactNode }) {
  if (!start && !end && !notice) return null;
  return (
    <div data-preview-toolbar="" className="w-full shrink-0 border-b border-gray-300 bg-gray-100 text-xs text-gray-800">
      {(start || end) && (
        <div className="flex flex-wrap items-start justify-between gap-2 px-3 py-2">
          <div className="min-w-0 flex-1">{start}</div>
          {end && <div className="shrink-0">{end}</div>}
        </div>
      )}
      {notice}
    </div>
  );
}
