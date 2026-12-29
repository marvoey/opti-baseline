'use server';

import { getPreview, getVariationNames } from '@/lib/cms/content';
import { readFxConfig, readFxManageConfig } from '@/lib/fx/config';
import { createFxApi } from '@/lib/fx/management';
import { runPreviewAction, type PanelResult, type PreviewActionParams, type PreviewFlagAction } from '@/lib/fx/previewFlag';
import { reportError } from '@/lib/monitoring';

/**
 * Server actions behind the FX panel in the CMS preview (app/preview/FxPanelClient.tsx). They only call
 * runPreviewAction, which re-checks the CMS preview token before anything is written to Feature
 * Experimentation. Only async functions can be exported from a 'use server' file: the logic lives in lib/fx.
 */

async function run(action: PreviewFlagAction, params: PreviewActionParams): Promise<PanelResult> {
  try {
    return await runPreviewAction(action, params, {
      manage: readFxManageConfig(),
      sdkKeySet: readFxConfig() !== null,
      getPreview,
      getVariationNames,
      makeApi: createFxApi,
    });
  } catch (err) {
    reportError('fx.panel', err, { action });
    return { ok: false, message: 'Something went wrong. The details are in the server log.', sdkKeySet: readFxConfig() !== null };
  }
}

/** Where the page's FX flag stands. Reads only. */
export async function inspectFxAction(params: PreviewActionParams): Promise<PanelResult> {
  return run('inspect', params);
}

/** Create or complete the page's FX flag, variations and (not started) A/B rule. Adds only. */
export async function syncFxAction(params: PreviewActionParams): Promise<PanelResult> {
  return run('sync', params);
}

/** Start the page's A/B rule in the one environment the panel manages. */
export async function startFxAction(params: PreviewActionParams): Promise<PanelResult> {
  return run('start', params);
}
