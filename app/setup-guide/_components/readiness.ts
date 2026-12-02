'use client';

import { computeProgress } from '../_lib/checks';
import { useGuide } from './GuideProvider';

/**
 * Whether the reader has ticked every box that applies to their computer (the same rule as the
 * "All done ✓" label in the top bar). The recap's button to Create Custom Demos opens up only then.
 */
export function useReadiness() {
  const { checks, os, winMode } = useGuide();
  const { done, total, currentStep } = computeProgress(checks, os, winMode);
  return {
    ready: currentStep === null,
    left: total - done,
    /** Where to send the reader to finish: the page anchor of the first step with an unticked box. */
    nextHref: currentStep === null ? '#recap' : currentStep === 0 ? '#basics' : `#s${currentStep}`,
    nextLabel: currentStep === 0 ? 'the terminal basics' : `Step ${currentStep}`,
  };
}
