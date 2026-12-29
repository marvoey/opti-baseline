'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import type { PanelResult, PreviewActionParams } from '@/lib/fx/previewFlag';
import { inspectFxAction, startFxAction, syncFxAction } from './actions';
import FxPanelView from './FxPanelView';

/**
 * The state and buttons of the FX panel (see FxPanelView for what it shows). It asks the server where the
 * page's FX flag stands once when it opens, and again after each click or on Refresh: it does not poll, and
 * an on-page-editing refresh of the preview keeps its state. Every call carries the preview parameters the
 * CMS opened the page with, which the server checks again (lib/fx/previewFlag.ts).
 */
export default function FxPanelClient({ params, environment }: { params: PreviewActionParams; environment: string }) {
  const [result, setResult] = useState<PanelResult | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const asked = useRef(false);

  const run = useCallback(
    (action: (p: PreviewActionParams) => Promise<PanelResult>) => {
      startTransition(async () => {
        const next = await action(params);
        setResult(next);
        // Open it when there is something to do or to read.
        if (next.steps?.length || !next.ok || next.status === 'needsCreate' || next.status === 'needsSync' || next.status === 'ready') {
          setOpen(true);
        }
      });
    },
    [params],
  );

  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    run(inspectFxAction);
  }, [run]);

  return (
    <FxPanelView
      result={result}
      pending={pending}
      open={open}
      environment={environment}
      onToggle={() => setOpen((o) => !o)}
      onSync={() => run(syncFxAction)}
      onStart={() => run(startFxAction)}
      onRefresh={() => run(inspectFxAction)}
    />
  );
}
