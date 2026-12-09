import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import type { ComponentContainerProps } from '@optimizely/cms-sdk/react/server';
import { draftBadgeOf } from '../lib/cms/sharedDraftInfo';
import { DraftFrame } from '../app/_components/DraftBadge';

/**
 * Wraps every component node rendered inside an experience composition.
 * Applies `pa(node)` so on-page editing overlays attach to each block in
 * preview/edit mode (a no-op outside the editor).
 *
 * A shared block that the preview shows in its unpublished version (see
 * lib/cms/sharedDrafts.ts) gets a dashed "Draft" frame. Never on the published site.
 */
export function ComponentWrapper({ children, node }: ComponentContainerProps) {
  const { pa } = getPreviewUtils(node);
  const draft = draftBadgeOf((node as { component?: unknown }).component);
  return (
    <div {...pa(node)}>
      <DraftFrame draft={draft}>{children}</DraftFrame>
    </div>
  );
}
