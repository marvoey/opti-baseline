import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { SgeButtons, SgeProse, hasRichText, sgeBackground, sgeTone } from './sgeUi';
import { resolveImage } from './sgeMedia';
import SgeImage from '../app/_components/SgeImage';

/**
 * One card in the grid. This is an EMBEDDED item type: it lives inside the card
 * grid's "Cards" list, so editors add, reorder and remove cards in place and each
 * card keeps its own picture, title, text and buttons together. It has no
 * compositionBehaviors on purpose, so it cannot be dropped on a page by itself.
 *
 * The photo and the small logo are CMS media items (built-in ImageMedia); the old URL
 * fields are kept, deprecated, as the fallback for cards that have no media yet. The logo
 * sits in its own row between the photo and the title, as on senecagames.com.
 */
export const SgeCardItemContentType = contentType({
  key: 'SgeCardItem',
  baseType: '_component',
  displayName: '[SGE] Card',
  description: 'One card in a card grid: a picture, a title, some text and buttons.',
  mayContainTypes: [],
  properties: {
    ImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Image',
      description: 'The card photo (or the logo, in the logo row layout), picked from the media library.',
      sortOrder: 10,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image description',
      description: 'Short description of the picture, read aloud for people who cannot see it.',
      sortOrder: 20,
    },
    LogoMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Small logo',
      description: 'Optional small logo shown above the card title, picked from the media library.',
      sortOrder: 30,
    },
    Title: {
      type: 'string',
      displayName: 'Title',
      description: 'The card heading, for example Bingo.',
      sortOrder: 40,
    },
    Text: {
      type: 'richText',
      displayName: 'Text',
      description: 'The card text. Bold and links are allowed.',
      sortOrder: 50,
    },
    Buttons: {
      type: 'array',
      displayName: 'Buttons',
      description: 'Up to 4 buttons. Each has a label and a link. In the logo row layout the first one is the logo link.',
      sortOrder: 60,
      maxItems: 4,
      items: { type: 'link' },
    },
    ImageUrl: {
      type: 'url',
      displayName: 'Image URL (deprecated)',
      description: 'Deprecated: use the Image field. Still shown when that field is empty.',
      sortOrder: 910,
    },
    LogoUrl: {
      type: 'url',
      displayName: 'Small logo URL (deprecated)',
      description: 'Deprecated: use the Small logo field. Still shown when that field is empty.',
      sortOrder: 930,
    },
  },
});

/**
 * [SGE] Card Grid: a heading over a responsive grid of cards. Also works as a row of
 * logos (set Layout to Logo row), such as the "View Our Locations" strip, and as the
 * "Current Promotions" list on the location pages. Section block.
 */
export const SgeCardGridContentType = contentType({
  key: 'SgeCardGrid',
  baseType: '_component',
  displayName: '[SGE] Card Grid',
  description: 'A heading over a grid of cards with a picture, title, text and buttons, or a row of logos.',
  // A list of multi-part items must be a section-only block (elementEnabled is rejected).
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Title above the cards.',
      isLocalized: true,
      sortOrder: 10,
    },
    Intro: {
      type: 'string',
      displayName: 'Intro line',
      description: 'A short line under the heading.',
      isLocalized: true,
      sortOrder: 20,
    },
    Layout: {
      type: 'string',
      displayName: 'Layout',
      description: 'Cards show picture, title, text and buttons. Logo row shows only the pictures. Default: Cards.',
      sortOrder: 30,
      enum: [
        { value: 'cards', displayName: 'Cards' },
        { value: 'logos', displayName: 'Logo row' },
      ],
    },
    Columns: {
      type: 'string',
      displayName: 'Cards per row',
      description: 'How many cards sit side by side on a wide screen. Phones always show one. Default: 3.',
      sortOrder: 40,
      enum: [
        { value: '2', displayName: '2' },
        { value: '3', displayName: '3' },
        { value: '4', displayName: '4' },
      ],
    },
    CardAlign: {
      type: 'string',
      displayName: 'Card text alignment',
      description: 'Line up the logo, title, text and buttons on each card: Left or Centered. Default: Left.',
      sortOrder: 45,
      enum: [
        { value: 'left', displayName: 'Left' },
        { value: 'center', displayName: 'Centered' },
      ],
    },
    ButtonStyle: {
      type: 'string',
      displayName: 'Card button style',
      description: 'How the buttons on each card look: small Ticket badges or the standard Pill buttons. Default: Ticket badges.',
      sortOrder: 47,
      enum: [
        { value: 'ticket', displayName: 'Ticket badges' },
        { value: 'pill', displayName: 'Pill buttons' },
      ],
    },
    Cards: {
      type: 'array',
      displayName: 'Cards',
      description: 'The cards. Add, reorder or remove them here.',
      isLocalized: true,
      sortOrder: 50,
      maxItems: 12,
      items: { type: 'component', contentType: SgeCardItemContentType },
    },
    ...sgeBackground(60),
  },
});

type Props = { content: ContentProps<typeof SgeCardGridContentType> };
type Card = ContentProps<typeof SgeCardItemContentType>;

const COLUMN_CLASS: Record<string, string> = {
  '2': 'sm:grid-cols-2',
  '3': 'sm:grid-cols-2 lg:grid-cols-3',
  '4': 'sm:grid-cols-2 lg:grid-cols-4',
};

/** How wide a card photo renders, per breakpoint, for each "Cards per row" choice. */
const COLUMN_SIZES: Record<string, string> = {
  '2': '(min-width: 1152px) 560px, (min-width: 640px) 50vw, 100vw',
  '3': '(min-width: 1152px) 370px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
  '4': '(min-width: 1152px) 270px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw',
};

function CardView({ card, sizes, centered, ticket }: { card: Card; sizes: string; centered: boolean; ticket: boolean }) {
  const image = resolveImage(card.ImageMedia, card.ImageUrl);
  const logo = resolveImage(card.LogoMedia, card.LogoUrl);
  const hasText = hasRichText(card.Text?.json);
  return (
    <li className="flex flex-col overflow-hidden rounded-t-[20px] rounded-b-2xl bg-white text-charcoal shadow-lg">
      {image ? (
        <div className="relative aspect-[4/3] w-full">
          <SgeImage image={image} fill alt={card.ImageAlt ?? card.Title ?? ''} sizes={sizes} className="object-cover" />
        </div>
      ) : null}
      <div className={`flex flex-1 flex-col gap-3 p-5 md:p-6 ${centered ? 'items-center text-center' : ''}`}>
        {/* Logo row above the title, 100px wide like senecagames.com: no box needed on the white card. */}
        {logo ? <SgeImage image={logo} alt="" sizes="100px" className="h-auto w-[100px] object-contain" /> : null}
        {card.Title ? <h3 className="text-xl leading-tight md:text-2xl">{card.Title}</h3> : null}
        {hasText ? <SgeProse content={card.Text?.json} /> : null}
        <SgeButtons
          links={card.Buttons}
          tone="white"
          variant={ticket ? 'ticket' : 'pill'}
          className={`mt-auto pt-2 ${centered ? 'justify-center' : ''}`}
        />
      </div>
    </li>
  );
}

function LogoView({ card }: { card: Card }) {
  const image = resolveImage(card.ImageMedia, card.ImageUrl);
  if (!image) return null;
  const href = card.Buttons?.find((button) => !!button?.url?.default)?.url?.default;
  const picture = (
    <SgeImage
      image={image}
      alt={card.ImageAlt ?? card.Title ?? ''}
      sizes="(min-width: 768px) 260px, 200px"
      className="h-20 w-auto rounded-lg md:h-24"
    />
  );
  return (
    <li>
      {href ? (
        <a href={href} className="block rounded-lg transition-opacity hover:opacity-80">
          {picture}
        </a>
      ) : (
        picture
      )}
    </li>
  );
}

export default function SgeCardGrid({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const tone = sgeTone(content.Background, 'white');
  const cards = content.Cards ?? [];
  const logos = content.Layout === 'logos';
  const columns = COLUMN_CLASS[content.Columns ?? ''] ? (content.Columns as string) : '3';
  const centered = content.CardAlign === 'center';
  const ticket = content.ButtonStyle !== 'pill';

  return (
    <section {...pa(block)} className={`w-full px-4 py-12 md:px-6 md:py-16 ${tone.section}`}>
      <div className="mx-auto max-w-6xl">
        {content.Heading || content.Intro ? (
          <div className="mb-8 text-center md:mb-10">
            {content.Heading ? (
              <h2 {...pa('Heading')} className="text-4xl md:text-5xl">
                {content.Heading}
              </h2>
            ) : null}
            {content.Intro ? (
              <p {...pa('Intro')} className={`mt-3 text-xl ${tone.muted}`}>
                {content.Intro}
              </p>
            ) : null}
          </div>
        ) : null}

        {logos ? (
          <ul {...pa('Cards')} className="flex flex-wrap items-center justify-center gap-6 md:gap-10">
            {cards.map((card, i) => (
              <LogoView key={i} card={card} />
            ))}
          </ul>
        ) : (
          <ul {...pa('Cards')} className={`grid gap-6 md:gap-8 ${COLUMN_CLASS[columns]}`}>
            {cards.map((card, i) => (
              <CardView key={i} card={card} sizes={COLUMN_SIZES[columns]} centered={centered} ticket={ticket} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
