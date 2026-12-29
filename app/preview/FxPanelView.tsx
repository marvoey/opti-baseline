import type { PanelResult } from '@/lib/fx/previewFlag';

/**
 * What the FX panel in the CMS preview shows. Plain markup with no hooks, so it can be tested: the client
 * component (FxPanelClient.tsx) holds the state and the buttons' actions. No CMS editing attributes: on-page
 * editing never sees it. English only, like PreviewNotice: this is an editor tool, not site content.
 *
 * Pinned to the TOP left, like the "Open on localhost" link: the CMS editor can stretch the preview iframe to the
 * full height of the page and scroll around it, so a panel pinned to the bottom ended up at the very end of the page.
 */

export type FxPanelViewProps = {
  /** Null until the first answer arrives. */
  result: PanelResult | null;
  pending: boolean;
  open: boolean;
  environment: string;
  onToggle: () => void;
  onSync: () => void;
  onStart: () => void;
  onRefresh: () => void;
};

const quote = (text: string) => `\u201C${text}\u201D`;
const list = (items: readonly string[]) => items.map(quote).join(', ');

/** One line for the closed pill and the top of the panel. */
export function headline(result: PanelResult | null, environment: string): string {
  if (!result) return 'Checking FX\u2026';
  if (!result.ok && !result.status) return 'FX: problem';
  const count = result.variations?.length ?? 0;
  switch (result.status) {
    case 'noVariations':
      return 'FX: no variations yet';
    case 'needsCreate':
      return `FX: ${count} variation${count === 1 ? '' : 's'}, no flag yet`;
    case 'needsSync':
      return `FX: missing ${list(result.missing ?? [])}`;
    case 'ready':
      return `FX test ready in ${environment} (not running)`;
    case 'running':
      return `FX test running in ${environment}`;
    default:
      return 'FX';
  }
}

const button =
  'rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60';
const quiet = 'rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-60';

export default function FxPanelView({ result, pending, open, environment, onToggle, onSync, onStart, onRefresh }: FxPanelViewProps) {
  const status = result?.status;
  const failed = result && !result.ok;

  return (
    <aside
      data-fx-panel=""
      className="fixed top-3 left-3 z-[9999] max-w-sm rounded-md border border-gray-300 bg-white text-xs text-gray-800 shadow-lg"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2 text-left font-semibold"
      >
        <span className={`h-2 w-2 rounded-full ${failed ? 'bg-red-500' : status === 'running' ? 'bg-green-500' : status === 'ready' ? 'bg-blue-500' : 'bg-amber-400'}`} />
        <span className="flex-1">{pending ? 'Working\u2026' : headline(result, environment)}</span>
        <span aria-hidden="true">{open ? '\u2212' : '+'}</span>
      </button>

      {open && result && (
        <div className="space-y-2 border-t border-gray-200 px-3 py-2">
          {result.flagKey && status !== 'noVariations' && (
            <p>
              Flag <code className="rounded bg-gray-100 px-1">{result.flagKey}</code> in {environment}
            </p>
          )}

          {status === 'noVariations' && <p>In the CMS: Variations &gt; Add variation. Then come back here.</p>}
          {!!result.variations?.length && status !== 'noVariations' && <p>CMS variations: {list(result.variations)}</p>}
          {!!result.draftOnly?.length && (
            <p className="text-amber-800">
              {list(result.draftOnly)} {result.draftOnly.length === 1 ? 'is' : 'are'} not published yet: visitors will not see
              {result.draftOnly.length === 1 ? ' it' : ' them'} until it is.
            </p>
          )}

          {(status === 'needsCreate' || status === 'needsSync') && !!result.planned?.length && !result.steps && (
            <div>
              <p className="font-semibold">A click will:</p>
              <ul className="list-disc pl-4">
                {result.planned.map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
            </div>
          )}

          {!!result.steps?.length && (
            <ul className="space-y-0.5">
              {result.steps.map((step) => (
                <li key={step.label} className={step.ok ? 'text-green-800' : 'text-red-700'}>
                  {step.ok ? '\u2713' : '\u2717'} {step.label}
                  {step.message && <span className="block pl-4 text-red-700">{step.message}</span>}
                </li>
              ))}
            </ul>
          )}

          {!!result.notices?.length && (
            <ul className="list-disc space-y-0.5 pl-4 text-amber-800">
              {result.notices.map((notice) => (
                <li key={notice}>{notice}</li>
              ))}
            </ul>
          )}

          {failed && !result.steps?.length && <p className="text-red-700">{result.message}</p>}
          {!failed && result.message && !result.steps?.length && <p>{result.message}</p>}

          {status === 'ready' && (
            <p>
              Optional: check the traffic split and add a metric in FX before you start. Visitors see a change about a
              minute after you start.
            </p>
          )}
          {status === 'running' && <p>Stop or change a running test in FX. To see another group, clear the opti_fx_uid cookie.</p>}
          {!result.sdkKeySet && (
            <p className="text-amber-800">This site is not asking FX yet: set OPTIMIZELY_FX_SDK_KEY and restart the dev server.</p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {(status === 'needsCreate' || status === 'needsSync') && (
              <button type="button" className={button} disabled={pending} onClick={onSync}>
                {status === 'needsCreate' ? 'Create FX test' : 'Sync to FX'}
              </button>
            )}
            {status === 'ready' && (
              <button type="button" className={button} disabled={pending} onClick={onStart}>
                Start in {environment}
              </button>
            )}
            {failed && !status && (
              <button type="button" className={button} disabled={pending} onClick={onRefresh}>
                Try again
              </button>
            )}
            <button type="button" className={quiet} disabled={pending} onClick={onRefresh}>
              Refresh
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}

/** Shown in development when FX is on but the management settings are missing: say what to add. */
export function FxPanelHint({ problems }: { problems: readonly string[] }) {
  return (
    <aside
      data-fx-panel=""
      className="fixed top-3 left-3 z-[9999] max-w-sm rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-gray-700 shadow-lg"
    >
      <p className="font-semibold">FX test button is off</p>
      <p className="mt-1">{problems.join('; ')}. Add them to .env (see .env.example) and restart the dev server.</p>
    </aside>
  );
}
