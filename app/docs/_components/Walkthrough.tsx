'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Maximize2, X } from 'lucide-react';

export type WalkthroughStep = {
  title: string;
  /** The explanation, rendered on the server. */
  body: ReactNode;
  /** The highlighted code for this step, rendered on the server (CodeFile). */
  code: ReactNode;
};

/**
 * Step-by-step reader: numbered steps on the left, the code for the selected step on the right.
 * Choosing a step (click, or Up/Down arrow keys while the list has focus) swaps the code panel, whose
 * focused lines are already highlighted by the server. The expand button opens the same code in a
 * large dialog for reading in detail ("zoom").
 *
 * The client only tracks which step is selected; all code and prose arrive as server-rendered nodes.
 */
export default function Walkthrough({ steps }: { steps: WalkthroughStep[] }) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const listId = useId();
  const step = steps[active];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (zoomed && !dialog.open) dialog.showModal();
    if (!zoomed && dialog.open) dialog.close();
  }, [zoomed]);

  function onKeyDown(event: KeyboardEvent<HTMLOListElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const next = Math.min(steps.length - 1, Math.max(0, active + (event.key === 'ArrowDown' ? 1 : -1)));
    setActive(next);
    document.getElementById(`${listId}-${next}`)?.focus();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <ol className="space-y-2" onKeyDown={onKeyDown} aria-label="Steps of a request">
        {steps.map((s, i) => {
          const isActive = i === active;
          return (
            <li key={s.title}>
              <button
                id={`${listId}-${i}`}
                type="button"
                onClick={() => setActive(i)}
                aria-current={isActive ? 'step' : undefined}
                className={`flex w-full gap-3 rounded-xl border p-4 text-left transition-colors ${
                  isActive
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    isActive ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {i + 1}
                </span>
                <span>
                  <span className="block font-semibold text-slate-900">{s.title}</span>
                  {isActive && <span className="mt-2 block text-sm leading-relaxed text-slate-700">{s.body}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="lg:sticky lg:top-6 lg:self-start">
        <div className="mb-2 flex items-center justify-between text-sm text-slate-600">
          <span>
            Step {active + 1} of {steps.length}
          </span>
          <button
            type="button"
            onClick={() => setZoomed(true)}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium text-blue-800 hover:bg-blue-50"
          >
            <Maximize2 size={14} aria-hidden /> Zoom in
          </button>
        </div>
        <div aria-live="polite">{step.code}</div>
        <p className="mt-2 text-xs text-slate-500">Bright lines are the ones this step is about; dimmed lines are context.</p>
      </div>

      <dialog
        ref={dialogRef}
        onClose={() => setZoomed(false)}
        onClick={(e) => e.target === e.currentTarget && setZoomed(false)}
        aria-label={`Step ${active + 1}: ${step.title}`}
        className="m-auto w-[min(96vw,90rem)] max-w-none bg-transparent p-0 backdrop:bg-black/70"
      >
        <div className="relative [&_pre]:text-base">
          <button
            type="button"
            onClick={() => setZoomed(false)}
            className="absolute right-3 top-2 z-10 rounded-md p-1 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X size={18} />
          </button>
          {zoomed && step.code}
        </div>
      </dialog>
    </div>
  );
}
