import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { BTN_OUTLINE, BTN_ON_DARK, H2_CLASS, KHO_BACKGROUND_ENUM, bgClass, imageSrc, isDark, linkHref } from './khoShared';

export const KhoReviewStatContentType = contentType({
  key: 'KhoReviewStat',
  baseType: '_component',
  displayName: '[KHO] Review Stat',
  description: 'One labelled number in the reviews widget, such as 5 stars with its review count or Quality with its rating.',
  mayContainTypes: [],
  properties: {
    Label: { type: 'string', displayName: 'Label', description: 'Readable label, for example 5 stars or Quality.', isLocalized: true, sortOrder: 10 },
    Value: { type: 'float', displayName: 'Value', description: 'The number shown: a review count for star levels, a rating out of 5 for the breakdown.', sortOrder: 20 },
  },
});

export const KhoReviewsBlockContentType = contentType({
  key: 'KhoReviewsBlock',
  baseType: '_component',
  displayName: '[KHO] Reviews Widget',
  description: 'Static TrustBuilder-style rating dashboard with a badge, star summary, star-level bars, a rating breakdown and a reviews link.',
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: { type: 'string', displayName: 'Heading', description: 'Brand name shown above the summary, rendered as h2.', isLocalized: true, sortOrder: 10 },
    Summary: { type: 'string', displayName: 'Summary', description: 'Summary line, for example has 4.3 out of 5 stars in all areas. Keep it in step with Average rating.', isLocalized: true, sortOrder: 20 },
    BadgeImage: { type: 'contentReference', displayName: 'Badge image', description: 'TrustBuilder badge logo.', allowedTypes: ['_image'], sortOrder: 30 },
    BadgeImageAlt: { type: 'string', displayName: 'Badge image alt text', description: 'Alternative text for the badge.', isLocalized: true, sortOrder: 40 },
    AverageRating: { type: 'float', displayName: 'Average rating', description: 'Average rating out of 5 that fills the star row.', sortOrder: 50 },
    ReviewCount: { type: 'integer', displayName: 'Review count', description: 'Total number of reviews.', sortOrder: 60 },
    ReviewCountLabel: { type: 'string', displayName: 'Review count label', description: 'Text after the review count, for example reviews in all areas.', isLocalized: true, sortOrder: 70 },
    CategoryHeading: { type: 'string', displayName: 'Category column heading', description: 'Heading of the star-level bars column.', isLocalized: true, sortOrder: 80 },
    CategoryStats: {
      type: 'array',
      displayName: 'Star levels',
      description: 'Star levels with their review counts.',
      sortOrder: 90,
      items: { type: 'component', contentType: KhoReviewStatContentType },
    },
    BreakdownHeading: { type: 'string', displayName: 'Breakdown column heading', description: 'Heading of the rating breakdown column.', isLocalized: true, sortOrder: 100 },
    BreakdownStats: {
      type: 'array',
      displayName: 'Rating breakdown',
      description: 'Rating breakdown rows, for example Quality or Value.',
      sortOrder: 110,
      items: { type: 'component', contentType: KhoReviewStatContentType },
    },
    Cta: { type: 'link', displayName: 'Reviews button', description: 'Button to the reviews site.', isLocalized: true, sortOrder: 120 },
    Background: { type: 'string', displayName: 'Background', description: 'Band colour behind the widget. Default: Mist.', sortOrder: 130, enum: KHO_BACKGROUND_ENUM },
  },
});

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';

/** Five stars filled to `value` out of 5. */
function Stars({ value, size = 18 }: { value: number; size?: number }) {
  const pct = Math.max(0, Math.min(5, value)) * 20;
  const row = (cls: string) => (
    <span className={`flex whitespace-nowrap ${cls}`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} className="shrink-0" aria-hidden="true">
          <path d={STAR} fill="currentColor" />
        </svg>
      ))}
    </span>
  );
  return (
    <span className="relative inline-flex" role="img" aria-label={`${value} out of 5 stars`}>
      {row('text-khov-stone/40')}
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pct}%` }}>
        {row('text-khov-orange')}
      </span>
    </span>
  );
}

const fmt = (n: number) => n.toLocaleString('en-US');

type Props = { content: ContentProps<typeof KhoReviewsBlockContentType> };

export default function KhoReviewsBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const dark = isDark(content.Background, 'mist');
  const badge = imageSrc(content.BadgeImage);
  const cats = content.CategoryStats ?? [];
  const maxCat = Math.max(1, ...cats.map((c) => c.Value ?? 0));
  const breakdown = content.BreakdownStats ?? [];
  const ctaHref = linkHref(content.Cta);
  const sub = dark ? 'text-white/75' : 'text-khov-graphite';
  const colHead = `mb-4 text-xs font-bold uppercase tracking-[0.18em] ${dark ? 'text-white' : 'text-blue-950'}`;

  return (
    <section {...pa(block)} className={`w-full px-6 py-16 md:py-20 ${bgClass(content.Background, 'mist')}`}>
      <div className="container mx-auto">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="flex flex-col items-start gap-3">
            {badge ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img {...pa('BadgeImage')} src={badge} alt={content.BadgeImageAlt ?? ''} className="h-20 w-auto" />
            ) : null}
            {content.Heading ? (
              <h2 {...pa('Heading')} className={`${H2_CLASS} ${dark ? 'text-white' : 'text-blue-950'}`}>
                {content.Heading}
              </h2>
            ) : null}
            {content.Summary ? (
              <p {...pa('Summary')} className={sub}>
                {content.Summary}
              </p>
            ) : null}
            {typeof content.AverageRating === 'number' ? <Stars value={content.AverageRating} size={24} /> : null}
            {typeof content.ReviewCount === 'number' ? (
              <p {...pa('ReviewCount')} className={`text-sm ${sub}`}>
                <strong className={dark ? 'text-white' : 'text-blue-950'}>{fmt(content.ReviewCount)}</strong>{' '}
                {content.ReviewCountLabel}
              </p>
            ) : null}
          </div>

          <div {...pa('CategoryStats')}>
            {content.CategoryHeading ? <p className={colHead}>{content.CategoryHeading}</p> : null}
            <ul className="space-y-3">
              {cats.map((c, i) => (
                <li key={i} className="grid grid-cols-[5rem_1fr_3.5rem] items-center gap-3 text-sm">
                  <span className={dark ? 'text-white' : 'text-khov-ink'}>{c.Label}</span>
                  <span className={`h-2 w-full ${dark ? 'bg-white/20' : 'bg-white'}`}>
                    <span
                      className="block h-2 bg-blue-800"
                      style={{ width: `${((c.Value ?? 0) / maxCat) * 100}%` }}
                    />
                  </span>
                  <span className={`text-right tabular-nums ${sub}`}>{fmt(c.Value ?? 0)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div {...pa('BreakdownStats')}>
            {content.BreakdownHeading ? <p className={colHead}>{content.BreakdownHeading}</p> : null}
            <ul className="space-y-3">
              {breakdown.map((b, i) => (
                <li key={i} className="flex items-center justify-between gap-3 text-sm">
                  <span className={dark ? 'text-white' : 'text-khov-ink'}>{b.Label}</span>
                  <span className="flex items-center gap-3">
                    <Stars value={b.Value ?? 0} />
                    <span className={`w-8 text-right tabular-nums ${sub}`}>{(b.Value ?? 0).toFixed(1)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {ctaHref && content.Cta?.text ? (
          <div className="mt-12 text-center">
            <a
              {...pa('Cta')}
              href={ctaHref}
              target={content.Cta.target ?? undefined}
              title={content.Cta.title ?? undefined}
              rel={content.Cta.target === '_blank' ? 'noopener noreferrer' : undefined}
              className={dark ? BTN_ON_DARK : BTN_OUTLINE}
            >
              {content.Cta.text}
            </a>
          </div>
        ) : null}
      </div>
    </section>
  );
}
