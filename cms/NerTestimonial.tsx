import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComponent, getPreviewUtils } from '@optimizely/cms-sdk/react/server';

import { blockWidth, widthClass } from './blockWidth';
import { EYEBROW, HEADING, SECTION_SPACING, TONES, assetUrl, toneField, toneOf } from './nerShared';

/**
 * [NER] Testimonial — one or more customer quotes ("Look who has us open.").
 *
 * Each quote is its own small content item ([NER] Quote, below) with the quote, the person's
 * name, job title and company, and an optional headshot and company logo. One quote shows large
 * and centred. Two or more sit side by side on a laptop and scroll sideways on a phone (CSS scroll
 * snapping, no JavaScript), like the quote slider on newrelic.com.
 *
 * Section only: the CMS rejects a list property (`Quotes`) on an elementEnabled type.
 */

// ── The quote (one item of the list) ─────────────────────────────────────────

export const NerQuoteContentType = contentType({
  key: 'NerQuote',
  baseType: '_component',
  displayName: '[NER] Quote',
  description: 'One quote in a [NER] Testimonial: the quote, who said it, and optional headshot and logo.',
  properties: {
    Quote: {
      type: 'string',
      displayName: 'Quote',
      description: 'What the customer said, without quotation marks.',
      isLocalized: true,
      sortOrder: 10,
    },
    PersonName: {
      type: 'string',
      displayName: 'Name',
      description: 'Who said it.',
      isLocalized: true,
      sortOrder: 20,
    },
    JobTitle: {
      type: 'string',
      displayName: 'Job title',
      description: 'Their role, e.g. "Principal Site Reliability Engineer".',
      isLocalized: true,
      sortOrder: 30,
    },
    Company: {
      type: 'string',
      displayName: 'Company',
      description: 'Their company, e.g. "DAZN".',
      isLocalized: true,
      sortOrder: 40,
    },
    Headshot: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Headshot',
      description: 'Optional small round photo of the person.',
      sortOrder: 50,
    },
    Logo: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Company logo',
      description: 'Optional logo shown above the quote.',
      sortOrder: 60,
    },
  },
});

type QuoteProps = { content: ContentProps<typeof NerQuoteContentType> };

export function NerQuote({ content }: QuoteProps) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const headshot = assetUrl(content.Headshot);
  const logo = assetUrl(content.Logo);
  const role = [content.JobTitle, content.Company].filter(Boolean).join(', ');

  return (
    <figure
      {...pa(block)}
      className={
        'flex h-full flex-col rounded-2xl border border-blue-950/10 bg-white p-6 text-blue-950 sm:p-8 ' +
        'group-data-[tone=white]/quotes:bg-blue-50 ' +
        'group-data-[tone=dark]/quotes:border-white/10 group-data-[tone=dark]/quotes:bg-white/5 group-data-[tone=dark]/quotes:text-white ' +
        'group-data-[single=true]/quotes:border-0 group-data-[single=true]/quotes:bg-transparent group-data-[single=true]/quotes:p-0 group-data-[single=true]/quotes:text-center'
      }
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          {...pa('Logo')}
          src={logo}
          alt={content.Company ?? ''}
          loading="lazy"
          className="mb-6 h-8 w-auto self-start object-contain brightness-0 group-data-[tone=dark]/quotes:invert group-data-[single=true]/quotes:self-center"
        />
      ) : null}
      {content.Quote ? (
        <blockquote
          {...pa('Quote')}
          className="text-lg leading-relaxed sm:text-xl group-data-[single=true]/quotes:mx-auto group-data-[single=true]/quotes:max-w-4xl group-data-[single=true]/quotes:text-2xl group-data-[single=true]/quotes:sm:text-3xl"
        >
          <span aria-hidden="true">“</span>
          {content.Quote}
          <span aria-hidden="true">”</span>
        </blockquote>
      ) : null}
      {content.PersonName || role ? (
        <figcaption className="mt-auto flex items-center gap-4 pt-6 group-data-[single=true]/quotes:justify-center">
          {headshot ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img {...pa('Headshot')} src={headshot} alt="" loading="lazy" className="h-12 w-12 rounded-full object-cover" />
          ) : null}
          <span className="text-left">
            {content.PersonName ? (
              <span {...pa('PersonName')} className="block font-semibold">
                {content.PersonName}
              </span>
            ) : null}
            {role ? (
              <span className="block text-sm text-blue-950/70 group-data-[tone=dark]/quotes:text-white/70">{role}</span>
            ) : null}
          </span>
        </figcaption>
      ) : null}
    </figure>
  );
}

// ── The testimonial block ────────────────────────────────────────────────────

export const NerTestimonialContentType = contentType({
  key: 'NerTestimonial',
  baseType: '_component',
  displayName: '[NER] Testimonial',
  description: 'One or more customer quotes, with an optional heading.',
  // Section only: the CMS rejects the `Quotes` list on an elementEnabled type.
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    ...blockWidth(),
    ...toneField(),
    Eyebrow: {
      type: 'string',
      displayName: 'Label',
      description: 'Optional small all-caps label above the heading.',
      isLocalized: true,
      sortOrder: 10,
    },
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Optional heading, e.g. "Look who has us open."',
      isLocalized: true,
      sortOrder: 20,
    },
    Quotes: {
      type: 'array',
      displayName: 'Quotes',
      description: 'The quotes, in order. One quote shows large; two or more sit side by side.',
      isLocalized: true,
      sortOrder: 30,
      items: {
        type: 'content',
        allowedTypes: [NerQuoteContentType],
        restrictedTypes: [],
      },
    },
  },
});

type Props = { content: ContentProps<typeof NerTestimonialContentType> };

export default function NerTestimonial({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const tone = toneOf(content.Background, 'dark');
  const t = TONES[tone];
  const quotes = content.Quotes ?? [];
  const single = quotes.length === 1;

  return (
    <section {...pa(block)} className={`w-full ${t.section} ${SECTION_SPACING}`}>
      <div className={`mx-auto w-full ${widthClass(content.BlockWidth)}`}>
        {content.Eyebrow || content.Heading ? (
          <div className="mx-auto mb-10 max-w-3xl text-center lg:mb-14">
            {content.Eyebrow ? (
              <p {...pa('Eyebrow')} className={`${EYEBROW} ${t.eyebrow} mb-4`}>
                {content.Eyebrow}
              </p>
            ) : null}
            {content.Heading ? (
              <h2 {...pa('Heading')} className={HEADING}>
                {content.Heading}
              </h2>
            ) : null}
          </div>
        ) : null}
        <ul
          {...pa('Quotes')}
          data-tone={tone}
          data-single={single ? 'true' : 'false'}
          className={
            single
              ? 'group/quotes'
              : 'group/quotes -mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-2 lg:overflow-visible xl:grid-cols-3'
          }
        >
          {quotes.map((item, i) => (
            <li key={i} className={single ? '' : 'w-[85%] shrink-0 snap-start sm:w-[60%] lg:w-auto'}>
              <OptimizelyComponent content={item} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
