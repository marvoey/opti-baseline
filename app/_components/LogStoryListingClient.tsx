'use client';
/* eslint-disable @next/next/no-img-element */

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { StoryCard } from '@/lib/logStories';

export type ListingLabels = {
  filtersTitle: string;
  searchLabel: string;
  searchPlaceholder: string;
  brand: string;
  topic: string;
  toggle: string;
  noResults: string;
};

type Filters = { q: string; brands: string[]; topics: string[] };

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');

function matches(s: StoryCard, f: Filters, skip?: 'brand' | 'topic') {
  if (f.q) {
    const hay = norm(`${s.title} ${s.excerpt} ${s.topics.join(' ')} ${s.brand ?? ''}`);
    if (!norm(f.q).split(/\s+/).filter(Boolean).every((w) => hay.includes(w))) return false;
  }
  // OR inside a filter group, AND between groups (like the Logisnext site).
  if (skip !== 'brand' && f.brands.length && !(s.brand && f.brands.includes(s.brand))) return false;
  if (skip !== 'topic' && f.topics.length && !s.topics.some((t) => f.topics.includes(t))) return false;
  return true;
}

function counts(stories: StoryCard[], f: Filters, group: 'brand' | 'topic') {
  const all = new Map<string, number>();
  const live = new Map<string, number>();
  for (const s of stories) {
    const values = group === 'brand' ? (s.brand ? [s.brand] : []) : s.topics;
    const ok = matches(s, f, group);
    for (const v of values) {
      all.set(v, (all.get(v) ?? 0) + 1);
      if (ok) live.set(v, (live.get(v) ?? 0) + 1);
    }
  }
  return [...all.keys()].sort((a, b) => a.localeCompare(b)).map((v) => ({ value: v, count: live.get(v) ?? 0 }));
}

function FacetGroup({ title, options, selected, onToggle }: { title: string; options: { value: string; count: number }[]; selected: string[]; onToggle: (v: string) => void }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  if (!options.length) return null;
  return (
    <div className="border-t border-blue-950/15 py-4">
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between font-display text-base font-extrabold">
          {title}
          <span aria-hidden="true" className="text-xl leading-none">{open ? '−' : '+'}</span>
        </button>
      </h3>
      <ul id={id} hidden={!open} className="mt-3 space-y-2">
        {options.map((o) => {
          const checked = selected.includes(o.value);
          return (
            <li key={o.value}>
              <label className={`flex cursor-pointer items-center gap-3 text-sm ${o.count === 0 && !checked ? 'opacity-50' : ''}`}>
                <input type="checkbox" checked={checked} onChange={() => onToggle(o.value)} className="h-4 w-4 accent-blue-950" />
                <span>
                  {o.value} <span className="text-blue-950/70">({o.count})</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function LogStoryListingClient({ stories, labels, pageSize }: { stories: StoryCard[]; labels: ListingLabels; pageSize: number }) {
  const [filters, setFilters] = useState<Filters>({ q: '', brands: [], topics: [] });
  const [draft, setDraft] = useState('');
  const [page, setPage] = useState(1);
  const [panelOpen, setPanelOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const searchId = useId();
  const panelId = useId();

  // Start from ?q=, ?brand= and ?topic= (topic tags on a story link here with ?topic=).
  // Read after the first paint, so the server HTML (unfiltered) and the first client render agree.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const p = new URLSearchParams(window.location.search);
      const q = p.get('q') ?? '';
      const next = { q, brands: p.getAll('brand'), topics: p.getAll('topic') };
      if (next.q || next.brands.length || next.topics.length) {
        setFilters(next);
        setDraft(q);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Keep the address in step so a filtered view can be shared.
  useEffect(() => {
    const p = new URLSearchParams();
    if (filters.q) p.set('q', filters.q);
    filters.brands.forEach((b) => p.append('brand', b));
    filters.topics.forEach((t) => p.append('topic', t));
    const qs = p.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  }, [filters]);

  const results = useMemo(() => stories.filter((s) => matches(s, filters)), [stories, filters]);
  const brandOptions = useMemo(() => counts(stories, filters, 'brand'), [stories, filters]);
  const topicOptions = useMemo(() => counts(stories, filters, 'topic'), [stories, filters]);
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  const current = Math.min(page, pages);
  const shown = results.slice((current - 1) * pageSize, current * pageSize);
  const from = results.length ? (current - 1) * pageSize + 1 : 0;
  const to = (current - 1) * pageSize + shown.length;
  const active = filters.brands.length + filters.topics.length + (filters.q ? 1 : 0);

  const update = (f: Filters) => {
    setFilters(f);
    setPage(1);
  };
  const toggle = (group: 'brands' | 'topics', v: string) =>
    update({ ...filters, [group]: filters[group].includes(v) ? filters[group].filter((x) => x !== v) : [...filters[group], v] });
  const goTo = (n: number) => {
    setPage(n);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const summary = filters.q
    ? `Showing ${from} - ${to} of ${results.length} results for "${filters.q}"`
    : `Showing ${from} - ${to} of ${results.length} results`;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12">
      <div>
        <button
          type="button"
          aria-expanded={panelOpen}
          aria-controls={panelId}
          onClick={() => setPanelOpen(!panelOpen)}
          className="btn w-full justify-center lg:hidden"
        >
          {labels.toggle}
          {active ? ` (${active})` : ''}
        </button>
        <div id={panelId} className={`${panelOpen ? 'mt-4 block' : 'hidden'} rounded-card bg-white p-6 text-blue-950 lg:sticky lg:top-24 lg:mt-0 lg:block`}>
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-extrabold">{labels.filtersTitle}</h2>
            {active ? (
              <button type="button" onClick={() => { setDraft(''); update({ q: '', brands: [], topics: [] }); }} className="text-sm font-bold underline underline-offset-4">
                Clear All
              </button>
            ) : null}
          </div>
          <form
            role="search"
            className="mt-4 pb-4"
            onSubmit={(e) => {
              e.preventDefault();
              update({ ...filters, q: draft.trim() });
            }}
          >
            <label htmlFor={searchId} className="text-sm font-bold">
              {labels.searchLabel}
            </label>
            <div className="mt-2 flex">
              <input
                id={searchId}
                type="search"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (!e.target.value) update({ ...filters, q: '' });
                }}
                placeholder={labels.searchPlaceholder}
                className="min-w-0 flex-1 rounded-l-button border border-blue-950/40 px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-r-button bg-blue-950 px-3 text-white">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-4-4" />
                </svg>
                <span className="sr-only">Search</span>
              </button>
            </div>
          </form>
          <FacetGroup title={labels.brand} options={brandOptions} selected={filters.brands} onToggle={(v) => toggle('brands', v)} />
          <FacetGroup title={labels.topic} options={topicOptions} selected={filters.topics} onToggle={(v) => toggle('topics', v)} />
        </div>
      </div>

      <div ref={resultsRef} className="scroll-mt-24">
        <p className="text-sm font-bold" aria-live="polite">
          {summary}
        </p>
        {shown.length ? (
          <ul className="mt-6 space-y-6">
            {shown.map((s) => (
              <li key={s.key}>
                <a href={s.href} className="group grid gap-5 rounded-card bg-white p-5 text-blue-950 shadow-card transition-shadow hover:shadow-lg sm:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] sm:items-center">
                  <div>
                    <h2 className="font-display text-xl font-extrabold group-hover:underline group-hover:underline-offset-4 md:text-2xl">{s.title}</h2>
                    {s.excerpt ? <p className="mt-3 text-base leading-relaxed">{s.excerpt}</p> : null}
                    {s.topics[0] ? <p className="mt-3 text-sm font-bold">{s.topics[0]}</p> : null}
                  </div>
                  {s.image ? <img src={s.image} alt="" loading="lazy" className="order-first aspect-video w-full rounded-card object-cover sm:order-none" /> : null}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 rounded-card bg-white p-6">{labels.noResults}</p>
        )}
        {pages > 1 ? (
          <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
            <button type="button" onClick={() => goTo(current - 1)} disabled={current === 1} className="inline-flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-30">
              <span aria-hidden="true">&lsaquo;</span>
              <span className="sr-only">Previous page</span>
            </button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => goTo(n)}
                aria-current={n === current ? 'page' : undefined}
                className={`inline-flex h-10 min-w-10 items-center justify-center rounded-full px-2 text-sm ${n === current ? 'bg-blue-950 font-bold text-white' : 'hover:bg-white'}`}
              >
                <span className="sr-only">Page </span>
                {n}
              </button>
            ))}
            <button type="button" onClick={() => goTo(current + 1)} disabled={current === pages} className="inline-flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-30">
              <span aria-hidden="true">&rsaquo;</span>
              <span className="sr-only">Next page</span>
            </button>
          </nav>
        ) : null}
      </div>
    </div>
  );
}
