import type { PreviewParams } from '@optimizely/cms-sdk';
import { fxManageProblems, readFxConfig, readFxManageConfig } from '@/lib/fx/config';
import { isPageTypename } from '@/lib/fx/previewFlag';
import FxPanelClient from './FxPanelClient';
import { FxPanelHint } from './FxPanelView';

/**
 * The "Create FX test" panel at the bottom left of the CMS preview. Server component: it only decides
 * whether to show anything.
 *
 *   - Pages only (not blocks or media).
 *   - With the management settings (OPTIMIZELY_FX_API_TOKEN, OPTIMIZELY_FX_PROJECT_ID): the panel.
 *   - Without them, in development, when FX is otherwise on: a hint naming what to add.
 *   - Otherwise nothing, so a site that does not use FX never sees it.
 * /preview is only opened by the CMS, so editors see this and visitors never do.
 */
export default function FxPanel({ params, typename }: { params: PreviewParams; typename: string }) {
  if (!isPageTypename(typename)) return null;
  const manage = readFxManageConfig();
  if (!manage) {
    if (process.env.NODE_ENV !== 'development' || !readFxConfig()) return null;
    return <FxPanelHint problems={fxManageProblems()} />;
  }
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
