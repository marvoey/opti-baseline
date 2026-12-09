import type { StructureContainerProps } from '@optimizely/cms-sdk/react/server';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';

/**
 * Row and column wrappers for the steps of a form. They carry `pa(node)` so editors can select a
 * row or column in on-page editing (a no-op for visitors).
 *
 * Layout is decided here, not by the elements: in edit mode the CMS puts a marker div around every
 * element, so CSS that relies on an element being a direct child (ml-auto, space-x-*) would break.
 */
export function FormRow({ node, children }: StructureContainerProps) {
  const { pa } = getPreviewUtils(node);
  return (
    <div {...pa(node)} className="flex flex-col gap-5 sm:flex-row">
      {children}
    </div>
  );
}

export function FormColumn({ node, children }: StructureContainerProps) {
  const { pa } = getPreviewUtils(node);
  return (
    <div {...pa(node)} className="flex min-w-0 flex-1 flex-col gap-5">
      {children}
    </div>
  );
}
