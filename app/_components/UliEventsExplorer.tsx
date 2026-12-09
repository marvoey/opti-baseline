'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { DraftBadge } from './DraftBadge';
import { ChevronIcon, ClockIcon, PinIcon } from './UliIcons';
import UliImage from './UliImage';
import {
  DEFAULT_FILTERS,
  MONTH_NAMES,
  NO_FILTERS,
  REGION_FILTERS,
  TIME_ZONES,
  WEEKDAYS,
  activeFilterCount,
  clock,
  filterEvents,
  monthGrid,
  ymd,
  zoneName,
  zoneOptionLabel,
  type Filters,
  type UliEventData,
} from './uliEvents';

export type ExplorerOptions = {
  programs: string[];
  topics: string[];
  types: string[];
  exclusive: string[];
};

type Panel = 'day' | 'filter' | 'tz' | null;

const selectClass =
  'w-full border-0 bg-white px-3 py-2 text-sm font-normal text-uli-charcoal focus:outline-2 focus:outline-offset-2 focus:outline-white';
const submitClass =
  'mt-2 w-full bg-blue-950 px-3 py-2 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-blue-900';

/** Collapsible filter group: native <details>, so it works without extra state. */
function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group border-t border-white/25 py-3">
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium uppercase tracking-wider [&::-webkit-details-marker]:hidden">
        {title}
        <span className="text-xs font-normal normal-case tracking-normal text-white/80">
          <span className="group-open:hidden">Show</span>
          <span className="hidden group-open:inline">Hide</span>
        </span>
      </summary>
      <div className="pt-3">{children}</div>
    </details>
  );
}

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={selectClass}>
        <option value="">-- Select --</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </>
  );
}

function EventCard({ event, tz }: { event: UliEventData; tz: string }) {
  const zone = tz || event.timeZone;
  return (
    <li>
      <a
        href={event.href}
        target={event.target}
        rel={event.rel}
        className="group flex h-full flex-col border border-uli-grey bg-white transition-colors hover:border-blue-800"
      >
        {event.image ? (
          <div className="relative aspect-[830/640] w-full">
            <UliImage
              image={{ src: event.image }}
              alt={event.title}
              sizes="(min-width: 768px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
        ) : null}
        <div className="flex flex-1 flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="uli-badge">{ymd(event.start, zone)}</span>
            {event.exclusiveTag ? (
              <span className="bg-blue-800 px-2 py-1 text-xs font-bold uppercase tracking-wider text-white">
                {event.exclusiveTag}
              </span>
            ) : null}
            {event.draft ? <DraftBadge draft={event.draft} /> : null}
            {event.featured ? (
              <span className="border border-blue-800 px-2 py-1 text-xs font-bold uppercase tracking-wider text-blue-800">
                Featured
              </span>
            ) : null}
          </div>
          <h3 className="text-xl font-normal leading-snug text-uli-charcoal transition-colors group-hover:text-blue-800">
            {event.title}
          </h3>
          <p className="flex items-start gap-2 text-sm text-uli-slate">
            <ClockIcon className="mt-0.5 size-4 shrink-0 text-blue-800" />
            <span>
              {clock(event.start, zone)} – {clock(event.end, zone)}{' '}
              <span className="text-uli-slate-2" title={zone}>
                ({zoneName(event.start, zone)})
              </span>
            </span>
          </p>
          <p className="flex items-start gap-2 text-sm text-uli-slate">
            <PinIcon className="mt-0.5 size-4 shrink-0 text-blue-800" />
            <span>
              {event.venue}
              {event.address.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </span>
          </p>
        </div>
      </a>
    </li>
  );
}

/**
 * ULI events page explorer (client): day calendar, filters, display time-zone
 * picker, event cards and pagination, over the events passed in from the
 * server block. Region, Exclusive Events, Hide Featured Events and the day
 * calendar narrow the list; Programs, Topics and Type are display-only
 * dropdowns in this demo (they have no per-event data to filter on).
 */
export default function UliEventsExplorer({
  events,
  pageSize = 10,
  options,
}: {
  events: UliEventData[];
  pageSize?: number;
  options: ExplorerOptions;
}) {
  const sorted = useMemo(() => [...events].sort((a, b) => Date.parse(a.start) - Date.parse(b.start)), [events]);
  const refIso = sorted[0]?.start ?? '2026-12-15T00:00:00Z';
  const perPage = Math.max(1, pageSize);

  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [draft, setDraft] = useState({ region: 'Global', exclusive: '', program: '', topic: '', type: '' });
  const [tz, setTz] = useState('');
  const [page, setPage] = useState(1);
  const [panel, setPanel] = useState<Panel>(null);
  const [month, setMonth] = useState(() => {
    const first = sorted[0];
    const day = first ? ymd(first.start, first.timeZone) : '';
    if (day) {
      const [y, m] = day.split('-').map(Number);
      return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getUTCFullYear(), month: now.getUTCMonth() };
  });
  const resultsRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => filterEvents(sorted, filters, tz), [sorted, filters, tz]);
  const markedDays = useMemo(
    () => new Set(filterEvents(sorted, { ...filters, day: '' }, tz).map((e) => ymd(e.start, tz || e.timeZone))),
    [sorted, filters, tz],
  );
  const pages = Math.max(1, Math.ceil(results.length / perPage));
  const current = Math.min(page, pages);
  const visible = results.slice((current - 1) * perPage, current * perPage);
  const filterCount = activeFilterCount(filters);
  const cells = monthGrid(month.year, month.month);

  function update(patch: Partial<Filters>) {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  }
  function removeFilters() {
    setFilters(NO_FILTERS);
    setDraft((d) => ({ ...d, region: '', exclusive: '' }));
    setPage(1);
  }
  function shiftMonth(delta: number) {
    setMonth(({ year, month: m }) => {
      const d = new Date(Date.UTC(year, m + delta, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });
  }
  function goTo(p: number) {
    setPage(Math.max(1, Math.min(pages, p)));
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const chips: { label: string; clear: () => void }[] = [];
  if (filters.regionChosen) {
    chips.push({ label: `Region: ${filters.region}`, clear: () => { update({ regionChosen: false }); setDraft((d) => ({ ...d, region: '' })); } });
  }
  if (filters.exclusive) {
    chips.push({ label: filters.exclusive, clear: () => { update({ exclusive: '' }); setDraft((d) => ({ ...d, exclusive: '' })); } });
  }
  if (filters.day) chips.push({ label: `Day: ${filters.day}`, clear: () => update({ day: '' }) });
  if (filters.hideFeatured) chips.push({ label: 'Hide Featured Events', clear: () => update({ hideFeatured: false }) });

  const tzLabel = 'Select display timezone';
  const toggle = (p: Exclude<Panel, null>) => setPanel((cur) => (cur === p ? null : p));
  const mobileButton = (active: boolean) =>
    `flex-1 px-2 py-3 text-xs font-medium uppercase tracking-wider transition-colors ${
      active ? 'bg-blue-950 text-white' : 'bg-blue-800 text-white hover:bg-blue-700'
    }`;

  return (
    <section className="mx-auto grid max-w-[1920px] lg:grid-cols-[320px_1fr]" aria-label="Events">
      {/* ───────── Sidebar ───────── */}
      <aside className="bg-blue-800 text-white">
        <div className="flex gap-px bg-blue-950 lg:hidden">
          <button type="button" className={mobileButton(panel === 'day')} onClick={() => toggle('day')}>
            Filter by day
          </button>
          <button type="button" className={mobileButton(panel === 'filter')} onClick={() => toggle('filter')}>
            Filter by ({filterCount})
          </button>
          <button type="button" className={mobileButton(panel === 'tz')} onClick={() => toggle('tz')}>
            Set time zone
          </button>
        </div>

        {/* Day calendar */}
        <div className={`${panel === 'day' ? 'block' : 'hidden'} p-5 lg:block`}>
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wider">Filter by day</h2>
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => shiftMonth(-1)} className="p-1 hover:text-blue-200">
              <ChevronIcon dir="left" className="size-5" />
              <span className="sr-only">Previous month</span>
            </button>
            <p className="text-lg font-light" aria-live="polite">
              {MONTH_NAMES[month.month]} {month.year}
            </p>
            <button type="button" onClick={() => shiftMonth(1)} className="p-1 hover:text-blue-200">
              <ChevronIcon dir="right" className="size-5" />
              <span className="sr-only">Next month</span>
            </button>
          </div>
          <table className="w-full table-fixed text-center text-sm">
            <thead>
              <tr>
                {WEEKDAYS.map((d) => (
                  <th key={d} scope="col" className="pb-1 text-xs font-medium uppercase text-white/70">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }, (_, w) => (
                <tr key={w}>
                  {cells.slice(w * 7, w * 7 + 7).map((cell) => {
                    const selected = filters.day === cell.ymd;
                    const marked = markedDays.has(cell.ymd);
                    return (
                      <td key={cell.ymd} className="p-0">
                        <button
                          type="button"
                          onClick={() => update({ day: selected ? '' : cell.ymd })}
                          aria-pressed={selected}
                          aria-label={`${cell.ymd}${marked ? ', has events' : ''}`}
                          className={`relative flex h-9 w-full items-center justify-center transition-colors ${
                            selected ? 'bg-white font-medium text-blue-800' : 'hover:bg-blue-700'
                          } ${cell.inMonth ? '' : 'text-white/40'}`}
                        >
                          {cell.day}
                          {marked ? (
                            <span
                              aria-hidden="true"
                              className={`absolute bottom-1 size-1.5 rounded-full ${selected ? 'bg-blue-800' : 'bg-blue-200'}`}
                            />
                          ) : null}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Filter groups */}
        <div className={`${panel === 'filter' ? 'block' : 'hidden'} px-5 pb-6 lg:block`}>
          <h2 className="mb-3 border-t border-white/25 pt-4 text-sm font-medium uppercase tracking-wider">Filter by</h2>

          {chips.length ? (
            <ul className="mb-3 flex flex-wrap gap-2">
              {chips.map((chip) => (
                <li key={chip.label}>
                  <button
                    type="button"
                    onClick={chip.clear}
                    className="flex items-center gap-2 bg-white px-2.5 py-1 text-xs font-medium text-blue-800 hover:bg-blue-50"
                  >
                    {chip.label}
                    <span aria-hidden="true">×</span>
                    <span className="sr-only">Remove filter</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <FilterGroup title="Region">
            <SelectField
              id="uli-filter-region"
              label="Region"
              value={draft.region}
              onChange={(region) => setDraft((d) => ({ ...d, region }))}
              options={[...REGION_FILTERS]}
            />
            <button
              type="button"
              className={submitClass}
              onClick={() => update({ regionChosen: draft.region !== '', region: draft.region || 'Global' })}
            >
              Submit
            </button>
          </FilterGroup>

          <FilterGroup title="Programs">
            <SelectField
              id="uli-filter-programs"
              label="Programs"
              value={draft.program}
              onChange={(program) => setDraft((d) => ({ ...d, program }))}
              options={options.programs}
            />
            <p className="mt-2 text-xs text-white/70">Display only in this demo.</p>
          </FilterGroup>

          <FilterGroup title="Topics">
            <SelectField
              id="uli-filter-topics"
              label="Topics"
              value={draft.topic}
              onChange={(topic) => setDraft((d) => ({ ...d, topic }))}
              options={options.topics}
            />
            <p className="mt-2 text-xs text-white/70">Display only in this demo.</p>
          </FilterGroup>

          <FilterGroup title="Type">
            <SelectField
              id="uli-filter-type"
              label="Type"
              value={draft.type}
              onChange={(type) => setDraft((d) => ({ ...d, type }))}
              options={options.types}
            />
            <p className="mt-2 text-xs text-white/70">Display only in this demo.</p>
          </FilterGroup>

          <FilterGroup title="Exclusive Events">
            <SelectField
              id="uli-filter-exclusive"
              label="Exclusive Events"
              value={draft.exclusive}
              onChange={(exclusive) => setDraft((d) => ({ ...d, exclusive }))}
              options={options.exclusive}
            />
            <button type="button" className={submitClass} onClick={() => update({ exclusive: draft.exclusive })}>
              Submit
            </button>
          </FilterGroup>

          <div className="border-t border-white/25 pt-4">
            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={filters.hideFeatured}
                onChange={(e) => update({ hideFeatured: e.target.checked })}
                className="size-4 accent-blue-950"
              />
              Hide Featured Events
            </label>
          </div>
        </div>
      </aside>

      {/* ───────── Results ───────── */}
      <div ref={resultsRef} className="scroll-mt-28 p-6 lg:p-10">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-light leading-snug text-uli-charcoal lg:text-3xl">
              {results.length} upcoming {results.length === 1 ? 'event' : 'events'}
              {filters.regionChosen ? (
                <>
                  {' '}
                  related to <strong className="font-bold">{filters.region}</strong>
                </>
              ) : null}
            </h2>
            {filterCount > 0 ? (
              <button
                type="button"
                onClick={removeFilters}
                className="mt-2 text-sm font-medium text-blue-800 underline underline-offset-2 hover:text-blue-700"
              >
                Remove Filter ({filterCount} {filterCount === 1 ? 'filter' : 'filters'})
              </button>
            ) : null}
          </div>

          <div className={`${panel === 'tz' ? 'block' : 'hidden'} w-full lg:block lg:w-auto`}>
            <label htmlFor="uli-tz" className="flex items-center gap-2 text-sm text-uli-slate">
              <ClockIcon className="size-5 text-blue-800" />
              <span className="sr-only">{tzLabel}</span>
              <select
                id="uli-tz"
                value={tz}
                onChange={(e) => { setTz(e.target.value); setPage(1); }}
                className="border border-uli-grey bg-white px-3 py-2 text-sm text-uli-charcoal"
              >
                <option value="">{tzLabel}: ---</option>
                {TIME_ZONES.map((group) => (
                  <optgroup key={group.group} label={group.group}>
                    {group.zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {zoneOptionLabel(z.id, z.city, refIso)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          </div>
        </div>

        {visible.length ? (
          <ul className="grid gap-6 md:grid-cols-2">
            {visible.map((event) => (
              <EventCard key={event.id} event={event} tz={tz} />
            ))}
          </ul>
        ) : (
          <p className="border border-dashed border-uli-grey p-10 text-center text-lg font-light text-uli-slate">
            No upcoming events match these filters.
          </p>
        )}

        {results.length ? (
          <nav aria-label="Events pagination" className="mt-12 flex items-center justify-center gap-2">
            <PageButton label="First page" disabled={current === 1} onClick={() => goTo(1)}>
              <span aria-hidden="true">«</span>
            </PageButton>
            <PageButton label="Previous page" disabled={current === 1} onClick={() => goTo(current - 1)}>
              <ChevronIcon dir="left" className="size-4" />
            </PageButton>
            <p className="px-3 text-sm font-bold uppercase tracking-wider text-uli-slate">
              Page {current} of {pages}
            </p>
            <PageButton label="Next page" disabled={current === pages} onClick={() => goTo(current + 1)}>
              <ChevronIcon dir="right" className="size-4" />
            </PageButton>
            <PageButton label="Last page" disabled={current === pages} onClick={() => goTo(pages)}>
              <span aria-hidden="true">»</span>
            </PageButton>
          </nav>
        ) : null}
      </div>
    </section>
  );
}

function PageButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex size-10 items-center justify-center bg-uli-grey-light text-uli-charcoal transition-colors hover:bg-blue-100 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-uli-grey-light"
    >
      {children}
      <span className="sr-only">{label}</span>
    </button>
  );
}
