import type { ReactNode } from 'react';
import type { DraftBadgeData } from '@/lib/cms/sharedDraftInfo';

/**
 * "Draft" label for a shared block that the CMS preview shows in an unpublished version
 * (see lib/cms/sharedDrafts.ts). Only ever rendered in the preview: on the published
 * site no item carries draft data. Usable in Server and Client trees.
 *
 * Purely informational and never clickable: in Visual Builder the CMS draws its block
 * overlays above the iframe, so anything here sits under them anyway.
 */
export function DraftBadge({ draft, className = '' }: { draft: DraftBadgeData; className?: string }) {
  return (
    <span
      title={draft.title}
      data-shared-draft=""
      className={`pointer-events-none inline-flex items-center gap-1.5 border border-amber-400 bg-amber-100 px-2 py-1 text-xs font-bold uppercase tracking-wider text-amber-900 ${className}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />
      {draft.label}
      <span className="sr-only">: {draft.title}</span>
    </span>
  );
}

/**
 * Frames a whole block (one dropped into a composition or a content area) that is shown
 * as a draft: a dashed amber outline with the badge in its top-left corner.
 */
export function DraftFrame({ draft, children }: { draft: DraftBadgeData | null; children: ReactNode }) {
  if (!draft) return <>{children}</>;
  return (
    <div className="relative outline-2 -outline-offset-2 outline-dashed outline-amber-400">
      <DraftBadge draft={draft} className="absolute left-2 top-2 z-10 shadow-sm" />
      {children}
    </div>
  );
}
