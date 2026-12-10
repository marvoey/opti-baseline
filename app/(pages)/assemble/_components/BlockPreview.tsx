import { getClient } from '@optimizely/cms-sdk';
import { OptimizelyComponent } from '@optimizely/cms-sdk/react/server';
import { fetchByTaxonomy, type TaxonomyFilters } from '@/lib/cms/fetchByTaxonomy';

export async function BlockPreview({ filters }: { filters: TaxonomyFilters }) {
  const { results, error } = await fetchByTaxonomy(filters);

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-12 text-center">
        <p className="text-sm text-red-600 dark:text-red-400">Failed to fetch content: {error}</p>
      </div>
    );
  }

  if (!results.length) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-24 text-center">
        <p className="text-base text-slate-500 dark:text-slate-400">
          No content matched these filters — try different attributes.
        </p>
      </div>
    );
  }

  const client = getClient();
  const contents = await Promise.all(
    results.map(b => client.getContent({ key: b.key }).catch(() => null)),
  );
  const valid = contents.filter(Boolean);

  if (!valid.length) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-24 text-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Content found in Graph but could not be loaded for preview.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {valid.map((content, i) => (
        <OptimizelyComponent key={i} content={content} />
      ))}
    </div>
  );
}
