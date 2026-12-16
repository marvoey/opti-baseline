import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComponent, getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';

import { blockWidth, widthClass } from './blockWidth';
import {
  EYEBROW,
  HEADING,
  RICH_TEXT,
  SECTION_SPACING,
  TONES,
  assetUrl,
  buttonClass,
  readLink,
  toneField,
  toneOf,
} from './nerShared';

/**
 * [NER] Feature Card Grid — a heading over a row of cards (2, 3 or 4 across on a laptop,
 * one per row on a phone). Covers both the "Why New Relic" icon cards and the
 * "resources" cards with a photo and a button.
 *
 * The cards are a repeating list whose items have several parts (picture, title, text,
 * button), so each card is its own small content item: [NER] Feature Card, defined below.
 * The grid's `Cards` field is a list that only accepts that card type. Editors add,
 * reorder and edit cards right inside the grid (or reuse an existing card).
 *
 * The grid passes its Background and Picture style down to the cards with data
 * attributes, and the card styles itself with `group-data-*` classes, so a card needs
 * no settings of its own and looks right on any background.
 *
 * Section only: the CMS rejects a list property (`Cards`) on a type that is also
 * `elementEnabled`. So this block is a full-width band of its own in Visual Builder
 * (add it as a section); it cannot be dropped into a column of another section. On a
 * Page (v1), where blocks go in the Content area, this makes no difference.
 */

// ── The card (one item of the list) ──────────────────────────────────────────

export const NerFeatureCardContentType = contentType({
  key: 'NerFeatureCard',
  baseType: '_component',
  displayName: '[NER] Feature Card',
  description: 'One card in a [NER] Feature Card Grid: picture, title, text and an optional button.',
  properties: {
    Image: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Picture',
      description: 'Icon or photo at the top of the card. Optional.',
      sortOrder: 10,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Picture description',
      description: 'What the picture shows, read aloud by screen readers. Leave empty for icons.',
      isLocalized: true,
      sortOrder: 20,
    },
    Title: {
      type: 'string',
      displayName: 'Title',
      description: 'Card title.',
      isLocalized: true,
      sortOrder: 30,
    },
    Text: {
      type: 'string',
      displayName: 'Text',
      description: 'One or two sentences under the title.',
      isLocalized: true,
      sortOrder: 40,
    },
    Body: {
      type: 'richText',
      displayName: 'Text with links',
      description: 'Optional. Use instead of Text when the card needs links or a list. When filled, it replaces Text.',
      isLocalized: true,
      sortOrder: 45,
    },
    Button: {
      type: 'link',
      displayName: 'Button',
      description: 'Optional button at the bottom of the card. The link text is the label.',
      isLocalized: true,
      sortOrder: 50,
    },
  },
});

type CardProps = { content: ContentProps<typeof NerFeatureCardContentType> };

export function NerFeatureCard({ content }: CardProps) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const image = assetUrl(content.Image);
  const button = readLink(content.Button);

  return (
    <article
      {...pa(block)}
      className={
        'flex h-full flex-col rounded-2xl border border-blue-950/10 bg-white p-6 text-blue-950 sm:p-8 ' +
        'group-data-[tone=white]/cards:bg-blue-50 ' +
        'group-data-[tone=dark]/cards:border-white/10 group-data-[tone=dark]/cards:bg-white/5 group-data-[tone=dark]/cards:text-white'
      }
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          {...pa('Image')}
          src={image}
          alt={content.ImageAlt ?? ''}
          loading="lazy"
          className={
            'mb-6 h-12 w-12 object-contain ' +
            'group-data-[pic=photo]/cards:aspect-video group-data-[pic=photo]/cards:h-auto ' +
            'group-data-[pic=photo]/cards:w-full group-data-[pic=photo]/cards:rounded-xl group-data-[pic=photo]/cards:object-cover'
          }
        />
      ) : null}
      {content.Title ? (
        <h3 {...pa('Title')} className="text-xl sm:text-2xl">
          {content.Title}
        </h3>
      ) : null}
      {content.Body?.json ? (
        <div
          {...pa('Body')}
          className={`mt-3 leading-relaxed text-blue-950/75 group-data-[tone=dark]/cards:text-white/75 ${RICH_TEXT}`}
        >
          <RichTextRenderer content={content.Body?.json} />
        </div>
      ) : content.Text ? (
        <p
          {...pa('Text')}
          className="mt-3 leading-relaxed text-blue-950/75 group-data-[tone=dark]/cards:text-white/75"
        >
          {content.Text}
        </p>
      ) : null}
      {button ? (
        <div className="mt-auto pt-6">
          <a
            {...pa('Button')}
            href={button.href}
            target={button.target}
            rel={button.rel}
            title={button.title}
            className={
              'inline-flex min-h-11 items-center justify-center rounded-full border px-5 text-sm font-medium ' +
              'transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ' +
              'border-blue-950/55 bg-blue-950/5 text-blue-950 hover:bg-blue-950/15 ' +
              'group-data-[tone=dark]/cards:border-white/40 group-data-[tone=dark]/cards:bg-white/5 ' +
              'group-data-[tone=dark]/cards:text-white group-data-[tone=dark]/cards:hover:bg-white/15'
            }
          >
            {button.text}
          </a>
        </div>
      ) : null}
    </article>
  );
}

// ── The grid (the block an editor places on a page) ──────────────────────────

export const NerFeatureCardGridContentType = contentType({
  key: 'NerFeatureCardGrid',
  baseType: '_component',
  displayName: '[NER] Feature Card Grid',
  description: 'A heading over a row of 2 to 4 cards, each with a picture, title, text and optional button.',
  // Section only: the CMS rejects the `Cards` list on an elementEnabled type.
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    ...blockWidth(),
    ...toneField(),
    Columns: {
      type: 'string',
      displayName: 'Cards per row',
      description: 'How many cards sit side by side on a laptop. Phones always show one per row. Default: 3.',
      sortOrder: 7,
      enum: [
        { value: '2', displayName: '2' },
        { value: '3', displayName: '3' },
        { value: '4', displayName: '4' },
      ],
    },
    PictureStyle: {
      type: 'string',
      displayName: 'Picture style',
      description: 'Icon: small picture above the title. Photo: wide picture across the top. Default: Icon.',
      sortOrder: 8,
      enum: [
        { value: 'icon', displayName: 'Icon' },
        { value: 'photo', displayName: 'Photo' },
      ],
    },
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
    HeaderButton: {
      type: 'link',
      displayName: 'Heading button',
      description:
        'Optional button next to the heading, e.g. "View all". With it, the heading moves to the left and the button to the right.',
      isLocalized: true,
      sortOrder: 35,
    },
    Cards: {
      type: 'array',
      displayName: 'Cards',
      description: 'The cards, in order. Add a new [NER] Feature Card or reuse an existing one.',
      isLocalized: true,
      sortOrder: 40,
      items: {
        type: 'content',
        allowedTypes: [NerFeatureCardContentType],
        restrictedTypes: [],
      },
    },
  },
});

const COLUMN_CLASS: Record<string, string> = {
  '2': 'sm:grid-cols-2',
  '3': 'sm:grid-cols-2 lg:grid-cols-3',
  '4': 'sm:grid-cols-2 lg:grid-cols-4',
};

type Props = { content: ContentProps<typeof NerFeatureCardGridContentType> };

export default function NerFeatureCardGrid({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const tone = toneOf(content.Background, 'white');
  const t = TONES[tone];
  const columns = COLUMN_CLASS[String(content.Columns ?? '')] ?? COLUMN_CLASS['3'];
  const picture = content.PictureStyle === 'photo' ? 'photo' : 'icon';
  const cards = content.Cards ?? [];
  const headerButton = readLink(content.HeaderButton);
  const hasHeader = Boolean(content.Eyebrow || content.Heading || content.Intro || headerButton);

  return (
    <section {...pa(block)} className={`w-full ${t.section} ${SECTION_SPACING}`}>
      <div className={`mx-auto w-full ${widthClass(content.BlockWidth)}`}>
        {hasHeader ? (
          <div
            className={
              headerButton
                ? 'mb-10 flex flex-col gap-6 lg:mb-14 lg:flex-row lg:items-end lg:justify-between'
                : 'mx-auto mb-10 max-w-3xl text-center lg:mb-14'
            }
          >
            <div className={headerButton ? 'max-w-3xl' : undefined}>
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
            {headerButton ? (
              <a
                {...pa('HeaderButton')}
                href={headerButton.href}
                target={headerButton.target}
                rel={headerButton.rel}
                title={headerButton.title}
                className={`${buttonClass(tone, 'secondary')} shrink-0`}
              >
                {headerButton.text}
              </a>
            ) : null}
          </div>
        ) : null}

        <ul
          {...pa('Cards')}
          data-tone={tone}
          data-pic={picture}
          className={`group/cards grid grid-cols-1 gap-6 ${columns}`}
        >
          {cards.map((item, i) => (
            <li key={i} className="h-full">
              <OptimizelyComponent content={item} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
