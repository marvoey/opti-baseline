'use client';

import { useMemo, useState } from 'react';

/*
 * Market header (page h1), price + status filter bar and community card grid for
 * cms/KhoCommunityListBlock.tsx. All cards render on the server first; filtering happens in the
 * browser. Imported by a cms/*.tsx file, so it is bundled by the CMS CLI: no next/* or lucide-react.
 */

export type KhoCommunityCard = {
  id: string;
  name: string;
  exploreHref: string | null;
  exploreText: string;
  requestHref: string | null;
  requestText: string;
  image: string | null;
  imageAlt: string;
  aiAltered: boolean;
  promo: string[];
  status: string[];
  priceText: string | null;
  price: number | null;
  location: string | null;
  homeType: string | null;
  monthly: string | null;
};

export type KhoCommunityLabels = {
  marketHeading: string;
  marketName: string;
  priceRange: string;
  minPrice: string;
  maxPrice: string;
  statusFilter: string;
  allFilters: string;
  clearAll: string;
  applyFilters: string;
  heading: string;
  countLabel: string;
  priceNote: string;
  aiAltered: string;
};

type Filters = { min: string; max: string; status: string[] };
const EMPTY: Filters = { min: '', max: '', status: [] };

const toNumber = (s: string) => {
  const n = Number(s.replace(/[^0-9.]/g, ''));
  return s.trim() && Number.isFinite(n) ? n : null;
};

function matches(card: KhoCommunityCard, f: Filters) {
  const min = toNumber(f.min);
  const max = toNumber(f.max);
  if (min !== null || max !== null) {
    if (card.price === null) return false;
    if (min !== null && card.price < min) return false;
    if (max !== null && card.price > max) return false;
  }
  if (f.status.length && !card.status.some((s) => f.status.includes(s))) return false;
  return true;
}

const pill = 'inline-flex items-center gap-1 rounded-full border border-blue-950/15 bg-white px-3 py-1 text-xs text-khov-ink';
const filterBtn = (active: boolean) =>
  `inline-flex items-center gap-2 border px-4 py-2 text-sm font-medium transition-colors ${
    active ? 'border-blue-950 bg-blue-950 text-white' : 'border-blue-950/30 bg-white text-blue-950 hover:border-blue-950'
  }`;

function Chevron({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export default function KhoCommunityListClient({ cards, labels }: { cards: KhoCommunityCard[]; labels: KhoCommunityLabels }) {
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [panel, setPanel] = useState<'price' | 'status' | null>(null);

  const statusOptions = useMemo(() => [...new Set(cards.flatMap((c) => c.status))], [cards]);
  const visible = cards.filter((c) => matches(c, applied));
  const priceActive = !!(applied.min || applied.max);
  const statusActive = applied.status.length > 0;

  const open = (p: 'price' | 'status') => {
    setDraft(applied);
    setPanel(panel === p ? null : p);
  };
  const apply = () => {
    setApplied(draft);
    setPanel(null);
  };
  const clear = () => {
    setDraft(EMPTY);
    setApplied(EMPTY);
    setPanel(null);
  };

  const panelActions = (
    <div className="mt-5 flex justify-end gap-3">
      <button type="button" onClick={clear} className="px-4 py-2 text-sm font-semibold text-blue-800 underline-offset-4 hover:underline">
        {labels.clearAll}
      </button>
      <button type="button" onClick={apply} className="bg-blue-400 px-5 py-2 text-sm font-semibold text-blue-950 hover:bg-blue-500">
        {labels.applyFilters}
      </button>
    </div>
  );

  return (
    <div>
      <h1 className="flex flex-wrap items-center gap-3 font-display text-3xl text-blue-950 md:text-4xl">
        <span>{labels.marketHeading}</span>
        {labels.marketName ? (
          <span className="rounded-full border border-blue-950/20 bg-white px-4 py-1 font-sans text-lg font-semibold text-blue-950 md:text-xl">
            {labels.marketName}
          </span>
        ) : null}
      </h1>

      <div className="relative mt-6 flex flex-wrap gap-3 border-b border-blue-950/10 pb-6">
        <button type="button" aria-expanded={panel === 'price'} onClick={() => open('price')} className={filterBtn(priceActive)}>
          {labels.priceRange}
          <Chevron open={panel === 'price'} />
        </button>
        <button type="button" aria-expanded={panel === 'status'} onClick={() => open('status')} className={filterBtn(statusActive)}>
          {labels.allFilters}
          {statusActive ? <span className="rounded-full bg-white/20 px-2 text-xs">{applied.status.length}</span> : null}
          <Chevron open={panel === 'status'} />
        </button>
        {priceActive || statusActive ? (
          <button type="button" onClick={clear} className="px-2 py-2 text-sm font-semibold text-blue-800 underline-offset-4 hover:underline">
            {labels.clearAll}
          </button>
        ) : null}

        {panel === 'price' ? (
          <div role="dialog" aria-label={labels.priceRange} className="absolute left-0 top-full z-30 mt-2 w-full max-w-md bg-white p-5 shadow-xl ring-1 ring-black/10">
            <div className="grid grid-cols-2 gap-4">
              <label className="text-sm text-khov-graphite">
                {labels.minPrice}
                <input
                  inputMode="numeric"
                  value={draft.min}
                  onChange={(e) => setDraft({ ...draft, min: e.target.value })}
                  placeholder="$"
                  className="mt-1 w-full border border-khov-stone px-3 py-2 text-khov-ink"
                />
              </label>
              <label className="text-sm text-khov-graphite">
                {labels.maxPrice}
                <input
                  inputMode="numeric"
                  value={draft.max}
                  onChange={(e) => setDraft({ ...draft, max: e.target.value })}
                  placeholder="$"
                  className="mt-1 w-full border border-khov-stone px-3 py-2 text-khov-ink"
                />
              </label>
            </div>
            {panelActions}
          </div>
        ) : null}

        {panel === 'status' ? (
          <div role="dialog" aria-label={labels.allFilters} className="absolute left-0 top-full z-30 mt-2 w-full max-w-lg bg-white p-5 shadow-xl ring-1 ring-black/10">
            <fieldset>
              <legend className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-blue-950">{labels.statusFilter}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {statusOptions.map((s) => (
                  <label key={s} className="flex items-center gap-2 text-sm text-khov-ink">
                    <input
                      type="checkbox"
                      checked={draft.status.includes(s)}
                      onChange={(e) =>
                        setDraft({ ...draft, status: e.target.checked ? [...draft.status, s] : draft.status.filter((x) => x !== s) })
                      }
                      className="h-4 w-4 accent-blue-800"
                    />
                    {s}
                  </label>
                ))}
              </div>
            </fieldset>
            {panelActions}
          </div>
        ) : null}
      </div>

      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-2">
        {labels.heading ? <h2 className="font-display text-2xl text-blue-950 md:text-3xl">{labels.heading}</h2> : null}
        <p className="text-sm text-khov-graphite" aria-live="polite">
          {visible.length} {labels.countLabel}
        </p>
      </div>

      <ul className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((c) => (
          <li key={c.id} className="flex flex-col bg-white shadow-sm ring-1 ring-black/5">
            {c.promo.length ? (
              <div className="flex flex-wrap gap-2 px-4 pt-4">
                {c.promo.map((p) => (
                  <span key={p} className="bg-khov-orange px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                    {p}
                  </span>
                ))}
              </div>
            ) : null}
            <div className="relative mt-3">
              {c.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.image} alt={c.imageAlt} className="aspect-video w-full object-cover" loading="lazy" />
              ) : (
                <div className="aspect-video w-full bg-blue-100" />
              )}
              {c.aiAltered ? (
                <span className="absolute bottom-2 left-2 bg-khov-graphite/85 px-2 py-0.5 text-[11px] font-semibold text-white">{labels.aiAltered}</span>
              ) : null}
            </div>
            <div className="flex flex-1 flex-col p-4">
              {c.status.length ? (
                <div className="mb-3 flex flex-wrap gap-2">
                  {c.status.map((s) => (
                    <span key={s} className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-950">
                      {s}
                    </span>
                  ))}
                </div>
              ) : null}
              <h4 className="font-display text-xl text-blue-950">
                {c.exploreHref ? (
                  <a href={c.exploreHref} className="hover:underline underline-offset-4">
                    {c.name}
                  </a>
                ) : (
                  c.name
                )}
              </h4>
              {c.priceText ? <p className="mt-2 text-sm font-semibold text-khov-ink">{c.priceText}</p> : null}
              {c.priceText && labels.priceNote ? <p className="text-xs text-khov-graphite">{labels.priceNote}</p> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {c.location ? (
                  <span className={pill}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5" aria-hidden="true">
                      <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z" />
                      <circle cx="12" cy="10" r="2.5" />
                    </svg>
                    {c.location}
                  </span>
                ) : null}
                {c.homeType ? <span className={pill}>{c.homeType}</span> : null}
              </div>
              {c.monthly ? (
                <p className="mt-3 flex items-center gap-1 text-sm text-khov-graphite">
                  {c.monthly}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 11v5M12 8h.01" />
                  </svg>
                </p>
              ) : null}
              <div className="mt-auto flex flex-wrap gap-3 pt-5">
                {c.exploreHref ? (
                  <a href={c.exploreHref} className="inline-flex items-center justify-center bg-blue-400 px-4 py-2 text-sm font-semibold text-blue-950 hover:bg-blue-500">
                    {c.exploreText}
                  </a>
                ) : null}
                {c.requestHref ? (
                  <a href={c.requestHref} className="inline-flex items-center justify-center border-2 border-blue-800 px-4 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-800 hover:text-white">
                    {c.requestText}
                  </a>
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {visible.length === 0 ? (
        <p className="mt-6 text-sm text-khov-graphite">
          0 {labels.countLabel}.{' '}
          <button type="button" onClick={clear} className="font-semibold text-blue-800 underline underline-offset-4">
            {labels.clearAll}
          </button>
        </p>
      ) : null}
    </div>
  );
}
