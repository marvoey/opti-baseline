import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { SgeButtons, SgeImage, SgeProse, sgeBackground, sgeTone } from './sgeUi';

/**
 * One card in the grid. This is an EMBEDDED item type: it lives inside the card
 * grid's "Cards" list, so editors add, reorder and remove cards in place and each
 * card keeps its own picture, title, text and buttons together. It has no
 * compositionBehaviors on purpose, so it cannot be dropped on a page by itself.
 */
export const SgeCardItemContentType = contentType({
  key: 'SgeCardItem',
  baseType: '_component',
  displayName: '[SGE] Card',
  description: 'One card in a card grid: a picture, a title, some text and buttons.',
  mayContainTypes: [],
  properties: {
    ImageUrl: {
      type: 'url',
      displayName: 'Image',
      description: 'Link to the card photo (or the logo, in the logo row layout).',
      sortOrder: 10,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image description',
      description: 'Short description of the picture, read aloud for people who cannot see it.',
      sortOrder: 20,
    },
    LogoUrl: {
      type: 'url',
      displayName: 'Small logo',
      description: 'Optional small logo shown on the corner of the photo.',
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

function CardView({ card }: { card: Card }) {
  const image = card.ImageUrl?.default;
  const logo = card.LogoUrl?.default;
  const hasText = (card.Text?.json?.children?.length ?? 0) > 0;
  return (
    <li className="flex flex-col overflow-hidden rounded-t-[20px] rounded-b-2xl bg-white text-charcoal shadow-lg">
      {image ? (
        <div className="relative">
          <SgeImage
            src={image}
            alt={card.ImageAlt ?? card.Title ?? ''}
            className="aspect-[4/3] w-full object-cover"
          />
          {logo ? (
            <SgeImage
              src={logo}
              alt=""
              className="absolute bottom-3 left-3 h-12 w-auto rounded-lg bg-white/90 p-1"
            />
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-1 flex-col gap-3 p-5 md:p-6">
        {card.Title ? <h3 className="text-3xl">{card.Title}</h3> : null}
        {hasText ? <SgeProse content={card.Text?.json} /> : null}
        <SgeButtons links={card.Buttons} tone="white" className="mt-auto pt-2" />
      </div>
    </li>
  );
}

function LogoView({ card }: { card: Card }) {
  const image = card.ImageUrl?.default;
  if (!image) return null;
  const href = card.Buttons?.find((button) => !!button?.url?.default)?.url?.default;
  const picture = (
    <SgeImage
      src={image}
      alt={card.ImageAlt ?? card.Title ?? ''}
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
          <ul {...pa('Cards')} className={`grid gap-6 md:gap-8 ${COLUMN_CLASS[content.Columns ?? ''] ?? COLUMN_CLASS['3']}`}>
            {cards.map((card, i) => (
              <CardView key={i} card={card} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
