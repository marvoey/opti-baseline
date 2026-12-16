'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

/**
 * Accessible tabs for the [NER] Tabbed Showcase block (cms/NerTabbedShowcase.tsx).
 *
 * The block renders every tab panel on the server and passes them in, so all text is in
 * the HTML (search engines, cms:e2e and no-JS visitors see it); this component only
 * decides which panel is visible. WAI-ARIA tabs pattern: arrow keys / Home / End move
 * between tabs, the active tab is the only one in the tab order.
 *
 * Laptop: tab list on the left, panel on the right. Phone: tabs scroll sideways above.
 * Kept free of next/* imports so the CMS CLI can bundle the block that imports it.
 */
export type NerTab = { label: string; panel: ReactNode };

type Props = {
  tabs: NerTab[];
  /** 'dark' styles the tabs for a dark section background. */
  dark?: boolean;
  /** Accessible name of the tab list (the section heading). */
  label?: string;
};

export default function NerTabs({ tabs, dark = false, label }: Props) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();

  if (tabs.length === 0) return null;
  const current = Math.min(active, tabs.length - 1);

  const focusTab = (i: number) => {
    const next = (i + tabs.length) % tabs.length;
    setActive(next);
    refs.current[next]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const keys: Record<string, () => void> = {
      ArrowRight: () => focusTab(i + 1),
      ArrowDown: () => focusTab(i + 1),
      ArrowLeft: () => focusTab(i - 1),
      ArrowUp: () => focusTab(i - 1),
      Home: () => focusTab(0),
      End: () => focusTab(tabs.length - 1),
    };
    const fn = keys[e.key];
    if (fn) {
      e.preventDefault();
      fn();
    }
  };

  const tabClass = (on: boolean) =>
    [
      'shrink-0 rounded-full border px-5 py-3 text-left text-sm font-medium transition-colors sm:text-base',
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current lg:w-full lg:rounded-xl',
      on
        ? dark
          ? 'border-blue-200 bg-blue-200 text-blue-950'
          : 'border-blue-950 bg-blue-950 text-white'
        : dark
          ? 'border-white/20 text-white/80 hover:border-white/50 hover:text-white'
          : 'border-blue-950/20 text-blue-950/80 hover:border-blue-950/50 hover:text-blue-950',
    ].join(' ');

  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr] lg:gap-10">
      <div
        role="tablist"
        aria-label={label}
        aria-orientation="vertical"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:flex-col lg:overflow-visible lg:pb-0"
      >
        {tabs.map((tab, i) => (
          <button
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${i}`}
            aria-selected={i === current}
            aria-controls={`${base}-panel-${i}`}
            tabIndex={i === current ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={tabClass(i === current)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {tabs.map((tab, i) => (
        <div
          key={i}
          role="tabpanel"
          id={`${base}-panel-${i}`}
          aria-labelledby={`${base}-tab-${i}`}
          hidden={i !== current}
          tabIndex={0}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
        >
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
