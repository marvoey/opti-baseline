import type { ComponentProps } from 'react';
import StdPersonalized, { isEditing } from '@/cms/StdPersonalized';
import { decideVariant } from './decide';

/**
 * The renderer registered for StdPersonalized (cms/stdRegistry.ts, once the type is in the CMS). It makes
 * the Feature Experimentation decision, which the block file itself cannot (the CMS CLI bundles it, so no
 * next/* or SDK imports there), then lets the block draw the chosen variant. Server component.
 *
 * In the editor nothing is decided: the block shows every variant and no decision event is sent.
 */
export default async function PersonalizedSlot(props: ComponentProps<typeof StdPersonalized>) {
  const flag = props.content.FlagKey?.trim();
  const variantKey = flag && !isEditing(props.content) ? await decideVariant(flag) : null;
  return <StdPersonalized {...props} variantKey={variantKey} />;
}
