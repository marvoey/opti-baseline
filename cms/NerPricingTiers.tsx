import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComponent, getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';

import { blockWidth, widthClass } from './blockWidth';
import { EYEBROW, HEADING, RICH_TEXT, SECTION_SPACING, TONES, buttonClass, readLink, toneField, toneOf } from './nerShared';

/**
 * [NER] Pricing Tiers — the edition cards on the pricing page (Free, Standard, Pro, Enterprise):
 * badge, name, price, who it is for, a feature list and a button. One card can be highlighted.
 * Each card is its own small content item ([NER] Pricing Tier, below).
 *
 * Section only: the CMS rejects a list property (`Tiers`) on an elementEnabled type.
 */

export const NerPricingTierContentType = contentType({
  key: 'NerPricingTier',
  baseType: '_component',
  displayName: '[NER] Pricing Tier',
  description: 'One edition card in a [NER] Pricing Tiers block.',
  properties: {
    Badge: {
      type: 'string',
      displayName: 'Badge',
      description: 'Optional small label above the name, e.g. "Start here".',
      isLocalized: true,
      sortOrder: 10,
    },
    TierName: {
      type: 'string',
      displayName: 'Name',
      description: 'Edition name, e.g. "Standard".',
      isLocalized: true,
      sortOrder: 20,
    },
    Price: {
      type: 'string',
      displayName: 'Price',
      description: 'Optional price as it should read, e.g. "$0" or "Contact sales".',
      isLocalized: true,
      sortOrder: 30,
    },
    PriceNote: {
      type: 'string',
      displayName: 'Price note',
      description: 'Optional line under the price, e.g. "No credit card required".',
      isLocalized: true,
      sortOrder: 40,
    },
    Audience: {
      type: 'string',
      displayName: 'Who it is for',
      description: 'One sentence, e.g. "For small teams looking to get started with observability."',
      isLocalized: true,
      sortOrder: 50,
    },
    Body: {
      type: 'richText',
      displayName: 'Features',
      description: 'What is included. Use a bulleted list.',
      isLocalized: true,
      sortOrder: 60,
    },
    Button: {
      type: 'link',
      displayName: 'Button',
      description: 'Button at the bottom of the card. The link text is the label.',
      isLocalized: true,
      sortOrder: 70,
    },
    Highlight: {
      type: 'boolean',
      displayName: 'Highlight this card',
      description: 'Gives the card the brand colour, to draw attention to it.',
      sortOrder: 80,
    },
  },
});

type TierProps = { content: ContentProps<typeof NerPricingTierContentType> };

export function NerPricingTier({ content }: TierProps) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const highlight = Boolean(content.Highlight);
  const tone = highlight ? 'brand' : 'white';
  const button = readLink(content.Button);

  return (
    <article
      {...pa(block)}
      className={`flex h-full flex-col rounded-2xl border p-6 sm:p-8 ${
        highlight ? 'border-blue-950 bg-blue-200 text-blue-950' : 'border-blue-950/15 bg-white text-blue-950'
      }`}
    >
      {content.Badge ? (
        <p {...pa('Badge')} className={`${EYEBROW} mb-3 ${highlight ? 'text-blue-950/80' : 'text-blue-800'}`}>
          {content.Badge}
        </p>
      ) : null}
      {content.TierName ? (
        <h3 {...pa('TierName')} className="text-2xl sm:text-3xl">
          {content.TierName}
        </h3>
      ) : null}
      {content.Price ? (
        <p {...pa('Price')} className="mt-4 font-display text-4xl font-semibold tracking-tight">
          {content.Price}
        </p>
      ) : null}
      {content.PriceNote ? (
        <p {...pa('PriceNote')} className="mt-1 text-sm opacity-75">
          {content.PriceNote}
        </p>
      ) : null}
      {content.Audience ? (
        <p {...pa('Audience')} className="mt-4 leading-relaxed opacity-80">
          {content.Audience}
        </p>
      ) : null}
      {content.Body?.json ? (
        <div {...pa('Body')} className={`mt-6 text-sm sm:text-base ${RICH_TEXT} marker:text-blue-800`}>
          <RichTextRenderer content={content.Body?.json} />
        </div>
      ) : null}
      {button ? (
        <div className="mt-auto pt-8">
          <a
            {...pa('Button')}
            href={button.href}
            target={button.target}
            rel={button.rel}
            title={button.title}
            className={`${buttonClass(tone, 'primary')} sm:w-full`}
          >
            {button.text}
          </a>
        </div>
      ) : null}
    </article>
  );
}

export const NerPricingTiersContentType = contentType({
  key: 'NerPricingTiers',
  baseType: '_component',
  displayName: '[NER] Pricing Tiers',
  description: 'A heading over a row of edition cards, each with a price, features and a button.',
  // Section only: the CMS rejects the `Tiers` list on an elementEnabled type.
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
      description: 'Heading above the cards.',
      isLocalized: true,
      sortOrder: 20,
    },
    Intro: {
      type: 'string',
      displayName: 'Intro',
      description: 'Optional sentence under the heading.',
      isLocalized: true,
      sortOrder: 30,
    },
    Tiers: {
      type: 'array',
      displayName: 'Editions',
      description: 'The edition cards, in order.',
      isLocalized: true,
      sortOrder: 40,
      items: {
        type: 'content',
        allowedTypes: [NerPricingTierContentType],
        restrictedTypes: [],
      },
    },
  },
});

type Props = { content: ContentProps<typeof NerPricingTiersContentType> };

export default function NerPricingTiers({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const tone = toneOf(content.Background, 'tint');
  const t = TONES[tone];
  const tiers = content.Tiers ?? [];
  const cols = tiers.length >= 4 ? 'sm:grid-cols-2 xl:grid-cols-4' : tiers.length === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2';

  return (
    <section {...pa(block)} className={`w-full ${t.section} ${SECTION_SPACING}`}>
      <div className={`mx-auto w-full ${widthClass(content.BlockWidth)}`}>
        {content.Eyebrow || content.Heading || content.Intro ? (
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
            {content.Intro ? (
              <p {...pa('Intro')} className={`mt-4 text-lg leading-relaxed ${t.muted}`}>
                {content.Intro}
              </p>
            ) : null}
          </div>
        ) : null}
        <ul {...pa('Tiers')} className={`grid grid-cols-1 gap-6 ${cols}`}>
          {tiers.map((item, i) => (
            <li key={i} className="h-full">
              <OptimizelyComponent content={item} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
