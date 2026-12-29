import type { PreviewParams } from '@optimizely/cms-sdk';
import { fxManageProblems, readFxConfig, readFxManageConfig } from '@/lib/fx/config';
import { isPageTypename } from '@/lib/fx/previewFlag';
import FxPanelClient from './FxPanelClient';
import { FxPanelHint } from './FxPanelView';

/** What FxPanel shows for this content: the panel, the setup hint, or nothing. See FxPanel. */
export function fxPanelMode(typename: string): 'panel' | 'hint' | null {
  if (!isPageTypename(typename)) return null;
  if (readFxManageConfig()) return 'panel';
  return process.env.NODE_ENV === 'development' && readFxConfig() ? 'hint' : null;
}

/**
 * The "Create FX test" panel, in the preview's top bar (PreviewToolbar). Server component: it only decides
 * whether to show anything.
 *
 *   - Pages only (not blocks or media).
 *   - With the management settings (OPTIMIZELY_FX_API_TOKEN, OPTIMIZELY_FX_PROJECT_ID): the panel.
 *   - Without them, in development, when FX is otherwise on: a hint naming what to add.
 *   - Otherwise nothing, so a site that does not use FX never sees it.
 * /preview is only opened by the CMS, so editors see this and visitors never do.
 */
export default function FxPanel({ params, typename }: { params: PreviewParams; typename: string }) {
  const mode = fxPanelMode(typename);
  if (mode === 'hint') return <FxPanelHint problems={fxManageProblems()} />;
  const manage = mode === 'panel' ? readFxManageConfig() : null;
  if (!manage) return null;
  return (
    <FxPanelClient
      environment={manage.environment}
      params={{
        key: params.key,
        ver: params.ver,
        loc: params.loc ?? '',
        ctx: params.ctx ?? '',
        preview_token: params.preview_token ?? '',
      }}
    />
  );
}
