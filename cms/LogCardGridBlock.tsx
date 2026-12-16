/* eslint-disable @next/next/no-img-element */
import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { ctaHref } from './shared';
import { H2_CLASS, backgroundClass, imageSrc } from './logShared';

/** One card in a Card Grid. Embedded in the grid, never placed on a page on its own. */
export const LogCardContentType = contentType({
  key: 'LogCard',
  baseType: '_component',
  displayName: '[LOG] Card',
  description: 'One card in a Card Grid: image, title, description and a link.',
  mayContainTypes: [],
  properties: {
    Image: {
      type: 'contentReference',
      displayName: 'Image',
      description: '16:9 card image, chosen from the asset library.',
      allowedTypes: ['_image'],
      sortOrder: 10,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image description',
      description: 'Alt text for the card image.',
      isLocalized: true,
      sortOrder: 20,
    },
    Title: {
      type: 'string',
      displayName: 'Title',
      description: 'Card title, shown as an H3.',
      isLocalized: true,
      sortOrder: 30,
    },
    Text: {
      type: 'string',
      displayName: 'Text',
      description: 'Short description under the title.',
      isLocalized: true,
      sortOrder: 40,
    },
    Link: {
      type: 'link',
      displayName: 'Link',
      description: 'Arrow text link at the bottom of the card.',
      isLocalized: true,
      sortOrder: 50,
    },
    Tag: {
      type: 'string',
      displayName: 'Tag',
      description: 'Optional small topic label above the title, for example Electric Forklifts.',
      isLocalized: true,
      sortOrder: 60,
    },
  },
});

export const LogCardGridBlockContentType = contentType({
  key: 'LogCardGridBlock',
  baseType: '_component',
  displayName: '[LOG] Card Grid',
  description:
    'Heading, intro and an optional button beside a grid of image cards, in two or three columns.',
  // An array of components cannot be an element, only a section.
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Grid heading.',
      isLocalized: true,
      sortOrder: 10,
    },
    Intro: {
      type: 'string',
      displayName: 'Intro',
      description: 'Paragraph under the heading.',
      isLocalized: true,
      sortOrder: 20,
    },
    HeaderButton: {
      type: 'link',
      displayName: 'Header button',
      description: 'Optional small button in the heading area.',
      isLocalized: true,
      sortOrder: 30,
    },
    Columns: {
      type: 'string',
      displayName: 'Columns',
      description:
        '2: heading beside two columns of cards. 3: heading above three columns of cards. Phones always show one column. Default: 2.',
      sortOrder: 40,
      enum: [
        { value: '2', displayName: '2 columns' },
        { value: '3', displayName: '3 columns' },
      ],
    },
    Cards: {
      type: 'array',
      displayName: 'Cards',
      description: 'The cards in the grid, in display order.',
      isLocalized: true,
      sortOrder: 50,
      items: { type: 'component', contentType: LogCardContentType },
    },
    Background: {
      type: 'string',
      displayName: 'Background',
      description: 'Colour behind the block. Default: white.',
      sortOrder: 60,
      enum: [
        { value: 'white', displayName: 'White' },
        { value: 'grey', displayName: 'Grey' },
      ],
    },
    ImageFit: {
      type: 'string',
      displayName: 'Image fit',
      description:
        'Cover (default) crops each image to fill its frame. Contain shows the whole image, centred on a black frame, for illustrations.',
      sortOrder: 70,
      enum: [
        { value: 'cover', displayName: 'Cover' },
        { value: 'contain', displayName: 'Contain' },
      ],
    },
  },
});

type Props = { content: ContentProps<typeof LogCardGridBlockContentType> };

function Arrow() {
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="none">
      <path d="M1 6h9M6.5 2.5 10 6l-3.5 3.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M5 2H2v10h10V9M8 2h4v4M12 2 6.5 7.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export default function LogCardGrid({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const cards = content.Cards ?? [];
  const three = content.Columns === '3';
  const contain = content.ImageFit === 'contain';
  const buttonText = content.HeaderButton?.text;
  const hasButton = !!(buttonText || content.HeaderButton?.url?.default);

  return (
    <section className={`w-full px-4 py-12 md:py-16 ${backgroundClass(content.Background)}`}>
      <div className={`mx-auto max-w-6xl ${three ? '' : 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12'}`}>
        <div className={three ? 'mb-10 max-w-3xl' : 'mb-10 lg:sticky lg:top-24 lg:mb-0 lg:self-start'}>
          {content.Heading ? (
            <h2 {...pa('Heading')} className={H2_CLASS}>
              {content.Heading}
            </h2>
          ) : null}
          {content.Intro ? (
            <p {...pa('Intro')} className="mt-4 whitespace-pre-line text-base leading-relaxed md:text-lg">
              {content.Intro}
            </p>
          ) : null}
          {hasButton ? (
            <a
              {...pa('HeaderButton')}
              href={ctaHref(content.HeaderButton)}
              target={content.HeaderButton?.target ?? undefined}
              rel={content.HeaderButton?.target === '_blank' ? 'noopener noreferrer' : undefined}
              className="btn mt-6"
            >
              {buttonText || 'Learn more'}
              {content.HeaderButton?.target === '_blank' ? (
                <>
                  <ExternalIcon />
                  <span className="sr-only"> (opens in a new tab)</span>
                </>
              ) : null}
            </a>
          ) : null}
        </div>
        <div {...pa('Cards')} className={`grid gap-10 ${three ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2'}`}>
          {cards.map((card, i) => {
            const src = imageSrc(card.Image);
            const linkText = card.Link?.text;
            const hasLink = !!(linkText || card.Link?.url?.default);
            return (
              <article key={i} className="flex flex-col gap-4">
                {src ? (
                  <img
                    src={src}
                    alt={card.ImageAlt ?? ''}
                    loading="lazy"
                    className={`aspect-video w-full rounded-card ${contain ? 'bg-black object-contain' : 'object-cover'}`}
                  />
                ) : null}
                {card.Tag ? <p className="-mb-2 text-sm font-bold">{card.Tag}</p> : null}
                {card.Title ? <h3 className="font-display text-2xl font-extrabold">{card.Title}</h3> : null}
                {card.Text ? <p className="text-base leading-relaxed">{card.Text}</p> : null}
                {hasLink ? (
                  <a
                    href={ctaHref(card.Link)}
                    target={card.Link?.target ?? undefined}
                    rel={card.Link?.target === '_blank' ? 'noopener noreferrer' : undefined}
                    className="mt-auto inline-flex items-center gap-2 self-start font-bold text-blue-950 underline underline-offset-4 hover:text-blue-800"
                  >
                    {linkText || 'Learn more'}
                    <Arrow />
                  </a>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}