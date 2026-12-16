'use client';

import { useId, useState, type ReactNode } from 'react';

/**
 * Two-option switch for the [NER] Comparison Toggle block (cms/NerComparisonToggle.tsx),
 * e.g. "With New Relic" / "Other Tools", each showing its own picture.
 *
 * Both views are rendered on the server and passed in; this component only shows one.
 * The switch is a pair of pressed/unpressed buttons, so keyboard and screen readers work
 * without extra wiring. Kept free of next/* imports so the CMS CLI can bundle the block.
 */
export type NerToggleOption = { label: string; view: ReactNode };

type Props = {
  options: [NerToggleOption, NerToggleOption] | NerToggleOption[];
  /** Small text shown beside the switch, e.g. "Visibility across AI and traditional apps". */
  caption?: ReactNode;
  dark?: boolean;
};

export default function NerToggle({ options, caption, dark = false }: Props) {
  const [active, setActive] = useState(0);
  const base = useId();
  const list = options.filter(Boolean);
  if (list.length === 0) return null;
  const current = Math.min(active, list.length - 1);

  const shell = dark ? 'border-white/20 bg-white/5' : 'border-blue-950/15 bg-blue-950/5';
  const on = dark ? 'bg-blue-200 text-blue-950' : 'bg-blue-950 text-white';
  const off = dark ? 'text-white/80 hover:text-white' : 'text-blue-950/80 hover:text-blue-950';

  return (
    <div>
      <div className="mb-6 flex flex-col items-center justify-between gap-4 sm:flex-row">
        {caption ? <div className="text-sm sm:text-base">{caption}</div> : <span />}
        {list.length > 1 ? (
          <div role="group" aria-label="Compare" className={`inline-flex rounded-full border p-1 ${shell}`}>
            {list.map((o, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === current}
                aria-controls={`${base}-view-${i}`}
                onClick={() => setActive(i)}
                className={
                  'min-h-11 rounded-full px-5 text-sm font-medium transition-colors ' +
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ' +
                  (i === current ? on : off)
                }
              >
                {o.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {list.map((o, i) => (
        <div key={i} id={`${base}-view-${i}`} hidden={i !== current}>
          {o.view}
        </div>
      ))}
    </div>
  );
}
