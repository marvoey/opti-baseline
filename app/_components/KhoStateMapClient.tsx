'use client';

import { useState } from 'react';

/*
 * Interactive US state map for cms/KhoStateMapBlock.tsx: a square tile map of the 50 states
 * (supported states are filled and link to their page), plus the "Available states" select and
 * the "Select a State" button. Imported by a cms/*.tsx file, so no next/* or lucide-react.
 */

export type KhoMapStateItem = { name: string; href: string };

// Tile grid (column, row) of the 50 states.
const TILES: Record<string, [number, number]> = {
  AK: [0, 0], ME: [11, 0],
  VT: [10, 1], NH: [11, 1],
  WA: [1, 2], ID: [2, 2], MT: [3, 2], ND: [4, 2], MN: [5, 2], IL: [6, 2], WI: [7, 2], MI: [8, 2], NY: [9, 2], RI: [10, 2], MA: [11, 2],
  OR: [1, 3], NV: [2, 3], WY: [3, 3], SD: [4, 3], IA: [5, 3], IN: [6, 3], OH: [7, 3], PA: [8, 3], NJ: [9, 3], CT: [10, 3],
  CA: [1, 4], UT: [2, 4], CO: [3, 4], NE: [4, 4], MO: [5, 4], KY: [6, 4], WV: [7, 4], VA: [8, 4], MD: [9, 4], DE: [10, 4],
  AZ: [2, 5], NM: [3, 5], KS: [4, 5], AR: [5, 5], TN: [6, 5], NC: [7, 5], SC: [8, 5],
  OK: [4, 6], LA: [5, 6], MS: [6, 6], AL: [7, 6], GA: [8, 6],
  HI: [0, 7], TX: [4, 7], FL: [9, 7],
};

const NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado',
  CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho',
  IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana',
  ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada',
  NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina',
  ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas',
  UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia',
  WI: 'Wisconsin', WY: 'Wyoming',
};

const CODE_BY_NAME: Record<string, string> = Object.fromEntries(
  Object.entries(NAMES).map(([code, name]) => [name.toLowerCase(), code]),
);

const CELL = 56;
const TILE = 50;

export default function KhoStateMapClient({
  states,
  selectLabel,
  buttonLabel,
  dark = false,
}: {
  states: KhoMapStateItem[];
  selectLabel: string;
  buttonLabel: string;
  dark?: boolean;
}) {
  const [selected, setSelected] = useState('');
  const byCode = new Map<string, KhoMapStateItem>();
  for (const s of states) {
    const code = CODE_BY_NAME[s.name.trim().toLowerCase()];
    if (code) byCode.set(code, s);
  }
  const selectedItem = states.find((s) => s.name === selected);
  const selectedCode = selectedItem ? CODE_BY_NAME[selectedItem.name.trim().toLowerCase()] : undefined;

  return (
    <div>
      <svg
        viewBox={`0 0 ${12 * CELL} ${8 * CELL}`}
        className="mx-auto w-full max-w-3xl"
        role="group"
        aria-label="Map of the United States"
      >
        {Object.entries(TILES).map(([code, [col, row]]) => {
          const x = col * CELL;
          const y = row * CELL;
          const item = byCode.get(code);
          const label = (
            <text
              x={x + TILE / 2}
              y={y + TILE / 2 + 5}
              textAnchor="middle"
              className={`pointer-events-none text-[14px] font-semibold ${
                !item ? 'fill-khov-stone' : code === selectedCode ? 'fill-white' : 'fill-blue-950'
              }`}
            >
              {code}
            </text>
          );
          if (!item) {
            return (
              <g key={code} aria-hidden="true">
                <rect x={x} y={y} width={TILE} height={TILE} rx={6} className="fill-white stroke-[#d4d7d9]" strokeWidth={1.5} />
                {label}
              </g>
            );
          }
          return (
            <a key={code} href={item.href} aria-label={item.name} className="group outline-none">
              <title>{item.name}</title>
              <rect
                x={x}
                y={y}
                width={TILE}
                height={TILE}
                rx={6}
                className={`transition-colors group-focus-visible:stroke-blue-950 ${
                  code === selectedCode ? 'fill-blue-950' : 'fill-blue-200 group-hover:fill-blue-400'
                }`}
                strokeWidth={3}
              />
              {label}
            </a>
          );
        })}
      </svg>

      <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="kho-state-select">
          {selectLabel}
        </label>
        <select
          id="kho-state-select"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className={`min-w-64 border px-4 py-3 text-sm ${
            dark ? 'border-white/40 bg-transparent text-white' : 'border-khov-stone bg-white text-khov-ink'
          }`}
        >
          <option value="">{selectLabel}</option>
          {states.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={!selectedItem}
          onClick={() => selectedItem && window.location.assign(selectedItem.href)}
          className="inline-flex items-center justify-center bg-blue-400 px-6 py-3 text-sm font-semibold text-blue-950 transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {buttonLabel}
        </button>
      </div>
    </div>
  );
}
