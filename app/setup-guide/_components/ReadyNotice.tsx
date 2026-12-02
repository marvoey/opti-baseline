'use client';

import Link from 'next/link';
import { useReadiness } from './readiness';
import { Callout } from './ui';

/** Shown on the Create Custom Demos page only while some tick boxes in the guide are still open. */
export function ReadyNotice() {
  const { ready, left, nextHref, nextLabel } = useReadiness();
  if (ready) return null;
  return (
    <Callout kind="tip" title="A few boxes are still open">
      {left} {left === 1 ? 'box' : 'boxes'} in the guide {left === 1 ? 'isn’t' : 'aren’t'} ticked yet. You can read on, but
      your commands only work once the setup is finished.{' '}
      <Link href={`/setup-guide${nextHref}`}>Go to {nextLabel}</Link>.
    </Callout>
  );
}
