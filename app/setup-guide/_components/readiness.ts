'use client';

import { appliesTo, computeProgress, stepOf, TRACKED_CHECK_IDS } from '../_lib/checks';
import { useGuide } from './GuideProvider';

/**
 * Whether the reader has ticked every box of Steps 1–6 (the tools on their laptop) that applies to their computer.
 * The Quick start's "tools are ready" gate opens on this. `nextStep` is the first step with an unticked box.
 */
export function useToolsReady() {
  const { checks, os, winMode } = useGuide();
  const ids = TRACKED_CHECK_IDS.filter((id) => {
    const n = stepOf(id);
    return n >= 1 && n <= 6 && appliesTo(id, os, winMode);
  });
  const left = ids.filter((id) => !checks.has(id));
  return {
    total: ids.length,
    left: left.length,
    ready: ids.length > 0 && left.length === 0,
    nextStep: left.length > 0 ? stepOf(left[0]) : null,
  };
}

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
