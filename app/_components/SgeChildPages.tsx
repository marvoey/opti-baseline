import SgeImage from './SgeImage';
import { SgeButtons, sgeTone } from '../../cms/sgeUi';
import { getChildPages, type ChildPage, type ChildSort } from '../../lib/childPages';

/**
 * The generated part of the [SGE] Listing Page: a card for every page directly under
 * it, in the same card style as the [SGE] Card Grid block. Server component (one Graph
 * query, see lib/childPages.ts).
 *
 * Public site: published, unexpired pages only (cached). CMS preview (a preview token is
 * passed): the latest saved version of every child page, so editors see their drafts, new
 * unpublished pages and expired pages in place; those cards carry a "Draft" and/or
 * "Expired" badge and a dashed outline.
 *
 * With no child pages it renders nothing on the public site, and a short hint while
 * the page is open in the CMS editor, so editors know where the list will appear.
 */

const COLUMN_CLASS: Record<string, string> = {
  '2': 'sm:grid-cols-2',
  '3': 'sm:grid-cols-2 lg:grid-cols-3',
  '4': 'sm:grid-cols-2 lg:grid-cols-4',
};

const COLUMN_SIZES: Record<string, string> = {
  '2': '(min-width: 1152px) 560px, (min-width: 640px) 50vw, 100vw',
  '3': '(min-width: 1152px) 370px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
  '4': '(min-width: 1152px) 270px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw',
};

const SORTS: ChildSort[] = ['tree', 'name', 'newest'];

/** Editor-only status badges, in display order. */
function badgesOf(page: ChildPage): { label: string; title: string }[] {
  const out: { label: string; title: string }[] = [];
  if (page.draft) {
    out.push({
      label: 'Draft',
      title: 'Not published yet. Visitors see the published version, or no card if the page has never been published.',
    });
  }
  if (page.expired) {
    out.push({
      label: 'Expired',
      title: 'The stop-publish date has passed. Visitors no longer see this card or page. Remove the expiration in the CMS to bring it back.',
    });
  }
  return out;
}

export default async function SgeChildPages({
  parentKey,
  locale,
  heading,
  intro,
  columns,
  sortBy,
  maxItems,
  buttonLabel,
  background,
  editing = false,
  previewToken,
  headingAttrs,
  introAttrs,
}: {
  parentKey: string;
  locale?: string;
  heading?: string | null;
  intro?: string | null;
  columns?: string | null;
  sortBy?: string | null;
  maxItems?: number | null;
  buttonLabel?: string | null;
  background?: string | null;
  /** True while the page is open in the CMS editor (shows the empty-state hint). */
  editing?: boolean;
  /** The CMS preview token of this request: list the latest drafts and expired pages too. */
  previewToken?: string;
  headingAttrs?: Record<string, string>;
  introAttrs?: Record<string, string>;
}) {
  const sort = SORTS.includes(sortBy as ChildSort) ? (sortBy as ChildSort) : 'tree';
  const pages = await getChildPages(parentKey, { locale, sort, max: maxItems, previewToken });
  if (!pages.length && !editing) return null;

  const tone = sgeTone(background, 'mist');
  const cols = COLUMN_CLASS[columns ?? ''] ? (columns as string) : '3';
  const label = buttonLabel?.trim() || 'Learn More';

  return (
    <section className={`w-full px-4 py-12 md:px-6 md:py-16 ${tone.section}`} data-sge-listing="">
      <div className="mx-auto max-w-6xl">
        {heading || intro ? (
          <div className="mb-8 text-center md:mb-10">
            {heading ? (
              <h2 {...headingAttrs} className="text-4xl md:text-5xl">
                {heading}
              </h2>
            ) : null}
            {intro ? (
              <p {...introAttrs} className={`mt-3 text-xl ${tone.muted}`}>
                {intro}
              </p>
            ) : null}
          </div>
        ) : null}

        {pages.length ? (
          <ul className={`grid gap-6 md:gap-8 ${COLUMN_CLASS[cols]}`}>
            {pages.map((page) => {
              const badges = badgesOf(page);
              const flagged = badges.length > 0;
              return (
                <li
                  key={page.key}
                  data-sge-draft={page.draft ? '' : undefined}
                  data-sge-expired={page.expired ? '' : undefined}
                  className={`relative flex flex-col overflow-hidden rounded-t-[20px] rounded-b-2xl bg-white text-charcoal shadow-lg ${
                    flagged ? 'outline-2 outline-offset-2 outline-dashed outline-charcoal/50' : ''
                  }`}
                >
                  {flagged ? (
                    <span className="absolute left-3 top-3 z-10 flex gap-1.5">
                      {badges.map((b) => (
                        <span
                          key={b.label}
                          title={b.title}
                          className="rounded-full bg-charcoal px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white shadow"
                        >
                          {b.label}
                        </span>
                      ))}
                    </span>
                  ) : null}
                  {page.image ? (
                    <a href={page.href} className="relative block aspect-[2/1] w-full" tabIndex={-1} aria-hidden="true">
                      <SgeImage image={page.image} fill alt="" sizes={COLUMN_SIZES[cols]} className="object-cover" />
                    </a>
                  ) : null}
                  <div className={`flex flex-1 flex-col gap-3 p-5 md:p-6 ${flagged && !page.image ? 'pt-12 md:pt-12' : ''}`}>
                    <h3 className="text-xl leading-tight md:text-2xl">
                      <a href={page.href} className="hover:text-blue-800">
                        {page.title}
                      </a>
                    </h3>
                    {page.text ? <p className="text-base leading-relaxed text-slate">{page.text}</p> : null}
                    <SgeButtons
                      links={[{ text: label, title: `${label}: ${page.title}`, url: { default: page.href } }]}
                      tone="white"
                      variant="ticket"
                      className="mt-auto pt-2"
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-rule bg-white/60 p-8 text-center text-sm text-slate">
            No pages yet. Pages you create under this page appear here automatically, as cards built from each
            page&rsquo;s name, meta description and images. Drafts and expired pages show here in the editor;
            visitors only see published pages that have not expired.
          </p>
        )}
      </div>
    </section>
  );
}
