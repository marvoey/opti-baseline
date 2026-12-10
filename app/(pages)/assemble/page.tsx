import type { Metadata } from 'next';
import { withAppContext } from '@optimizely/cms-sdk/react/server';
import { PRODUCT_CATEGORY, MAKER_ATTRIBUTE, RECOGNITION, EVENT } from '@/lib/cms/taxonomy';
import { BlockPreview } from './_components/BlockPreview';
import { AssembleForm } from './_components/AssembleForm';

export const metadata: Metadata = { title: 'Page Assembly' };
export const dynamic = 'force-dynamic';

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function str(v: string | string[] | undefined): string | undefined {
  return typeof v === 'string' && v ? v : undefined;
}

function toOpts(map: Record<string, { displayName: string }>) {
  return Object.entries(map).map(([value, { displayName }]) => ({ value, displayName }));
}

function SelectField({
  name, label, value, options,
}: {
  name: string; label: string; value: string | undefined; options: { value: string; displayName: string }[];
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={name} className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </label>
      <select
        id={name}
        name={name}
        defaultValue={value ?? ''}
        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
      >
        <option value="">Any</option>
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.displayName}</option>
        ))}
      </select>
    </div>
  );
}

async function AssemblePage({ searchParams }: Props) {
  const sp = await searchParams;
  const filters = {
    productCategory: str(sp.productCategory),
    makerAttribute:  str(sp.makerAttribute),
    recognition:     str(sp.recognition),
    event:           str(sp.event),
  };
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900">

      {/* ── Sticky filter bar ── */}
      <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:border-slate-700 dark:bg-slate-900/95">
        <div className="mx-auto max-w-7xl px-6">
          <form method="GET" action="/assemble" className="flex flex-wrap items-end gap-4 py-3">
            <div className="shrink-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Page Assembly</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Filter by taxonomy to preview matching blocks</p>
            </div>
            <div className="ml-auto flex flex-wrap items-end gap-3">
              <SelectField name="productCategory" label="Product Category" value={filters.productCategory} options={toOpts(PRODUCT_CATEGORY)} />
              <SelectField name="makerAttribute"  label="Maker Attribute"  value={filters.makerAttribute}  options={toOpts(MAKER_ATTRIBUTE)} />
              <SelectField name="recognition"     label="Recognition"      value={filters.recognition}     options={toOpts(RECOGNITION)} />
              <SelectField name="event"           label="Event"            value={filters.event}           options={toOpts(EVENT)} />
              <button
                type="submit"
                className="rounded-md bg-amber-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                Preview →
              </button>
              {hasFilters && (
                <a href="/assemble" className="text-sm text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                  Clear
                </a>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* ── Content area ── */}
      {hasFilters ? (
        <>
          <BlockPreview filters={filters} />

          {/* ── Assemble footer ── */}
          <div className="sticky bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:border-slate-700 dark:bg-slate-900/95">
            <div className="mx-auto max-w-7xl px-6 py-3 flex items-center justify-between gap-4">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Looking good? Publish this layout as a live CMS experience.
              </p>
              <AssembleForm filters={filters} />
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <p className="text-base text-slate-500 dark:text-slate-400">
            Select attributes above and click Preview to see matching blocks rendered live.
          </p>
        </div>
      )}
    </div>
  );
}

export default withAppContext(AssemblePage);
