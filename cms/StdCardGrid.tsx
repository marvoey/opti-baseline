import { contentType, displayTemplate, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { blockWidth } from './blockWidth';
import { SectionHeader, SectionShell, linkTarget } from './stdParts';
import {
  accentText,
  alignOf,
  alignSetting,
  backgroundOf,
  backgroundSetting,
  columnsClass,
  columnsOf,
  columnsSetting,
  isDark,
  linkHref,
  mutedText,
  surfaceClass,
  type StdBackground,
  type StdSettings,
} from './stdShared';

/**
 * StdCardGrid: a grid of cards, each with an image, a tag, a title, a short text and a link.
 *
 * Built from what 9 of the 12 demos on this base each made for themselves (article cards, offer tiles, story
 * cards, career cards). Fields are only ever added, never renamed or removed. A card with a link is clickable as
 * a whole. See cms/stdShared.ts for the rules every Std block follows.
 */

/** One card. Only exists inside a StdCardGrid, so it has no composition behaviour of its own. */
export const StdCardItemContentType = contentType({
  key: 'StdCardItem',
  baseType: '_component',
  displayName: '[STD] Card',
  description: 'One card of a card grid: image, tag, title, short text and a link.',
  mayContainTypes: [],
  properties: {
    Image: {
      type: 'contentReference',
      displayName: 'Image',
      description: 'Picture at the top of the card.',
      allowedTypes: ['_image'],
      sortOrder: 10,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image alt text',
      description: 'Alternative text for the image. Leave empty if the image is decorative.',
      isLocalized: true,
      sortOrder: 20,
    },
    Tag: {
      type: 'string',
      displayName: 'Tag',
      description: 'Short label above the title, such as a category.',
      isLocalized: true,
      sortOrder: 30,
    },
    Title: {
      type: 'string',
      displayName: 'Title',
      isLocalized: true,
      sortOrder: 40,
    },
    Text: {
      type: 'string',
      displayName: 'Text',
      description: 'One or two sentences.',
      isLocalized: true,
      sortOrder: 50,
    },
    Link: {
      type: 'link',
      displayName: 'Link',
      description:
        'Makes the whole card clickable. The link text is shown on the card; without link text the title is the link.',
      isLocalized: true,
      sortOrder: 60,
    },
  },
});

export const StdCardGridContentType = contentType({
  key: 'StdCardGrid',
  baseType: '_component',
  displayName: '[STD] Card grid',
  description: 'A section heading and a grid of cards with image, title, text and link.',
  // Has an array property: the CMS only accepts this as a section.
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    ...blockWidth(),
    Eyebrow: {
      type: 'string',
      displayName: 'Eyebrow',
      description: 'Short label above the heading.',
      isLocalized: true,
      sortOrder: 10,
    },
    Heading: {
      type: 'string',
      displayName: 'Heading',
      isLocalized: true,
      sortOrder: 20,
    },
    Intro: {
      type: 'string',
      displayName: 'Intro',
      description: 'One or two sentences under the heading.',
      isLocalized: true,
      sortOrder: 30,
    },
    HeaderLink: {
      type: 'link',
      displayName: 'Header link',
      description: 'A link next to the heading, such as "View all". Needs link text and an address.',
      isLocalized: true,
      sortOrder: 35,
    },
    Cards: {
      type: 'array',
      displayName: 'Cards',
      items: { type: 'component', contentType: StdCardItemContentType },
      sortOrder: 40,
    },
  },
});

/** Style choices editors see in Visual Builder. Setting names are shared across the Std library: keep them. */
export const StdCardGridStyles = displayTemplate({
  key: 'StdCardGridStyles',
  displayName: '[STD] Card grid style',
  contentType: 'StdCardGrid',
  isDefault: true,
  settings: {
    ...backgroundSetting(10),
    ...columnsSetting(20),
    ...alignSetting(30),
  },
});

type Props = {
  content: ContentProps<typeof StdCardGridContentType>;
  displaySettings?: StdSettings;
};

type Card = NonNullable<Props['content']['Cards']>[number];

function CardView({ card, background }: { card: Card; background: StdBackground }) {
  const { pa, src } = getPreviewUtils(card);
  const onDark = isDark(background);
  const image = src(card.Image) ?? null;
  const href = linkHref(card.Link);
  const linkText = card.Link?.text || '';
  // The title is the link when the editor gave an address but no link text; otherwise the link text is shown.
  const titleIsLink = Boolean(href && !linkText && card.Title);
  const footerLink = Boolean(href && linkText);
  const { target, rel } = linkTarget(card.Link);
  // Stretches the link over the whole card (the card is position: relative), so the card is one click target.
  const stretched = 'after:absolute after:inset-0';

  return (
    <article className={`relative flex flex-col overflow-hidden rounded-lg ${surfaceClass(background)} std-card`}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img {...pa('Image')} src={image} alt={card.ImageAlt ?? ''} className="aspect-[16/10] w-full object-cover" />
      ) : null}
      <div className="flex flex-1 flex-col p-6">
        {card.Tag ? (
          <p {...pa('Tag')} className={`std-card-tag text-xs font-semibold uppercase tracking-wider ${accentText(onDark)}`}>
            {card.Tag}
          </p>
        ) : null}
        {card.Title ? (
          <h3 {...pa('Title')} className="std-card-title mt-2 text-xl font-semibold leading-snug">
            {titleIsLink ? (
              <a href={href!} target={target} rel={rel} className={`${stretched} hover:underline`}>
                {card.Title}
              </a>
            ) : (
              card.Title
            )}
          </h3>
        ) : null}
        {card.Text ? (
          <p {...pa('Text')} className={`std-card-text mt-3 text-sm leading-relaxed ${mutedText(onDark)}`}>
            {card.Text}
          </p>
        ) : null}
        {footerLink ? (
          <a
            {...pa('Link')}
            href={href!}
            target={target}
            rel={rel}
            className={`std-card-link mt-5 inline-flex text-sm font-semibold ${accentText(onDark)} ${stretched} hover:underline`}
          >
            {linkText}
          </a>
        ) : null}
      </div>
    </article>
  );
}

export default function StdCardGrid({ content, displaySettings }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const background = backgroundOf(displaySettings);
  const onDark = isDark(background);
  const centered = alignOf(displaySettings) === 'center';
  const columns = columnsOf(displaySettings);
  const cards = content.Cards ?? [];

  return (
    <SectionShell edit={pa(block)} background={background} width={content.BlockWidth}>
      <SectionHeader
        pa={pa}
        eyebrow={content.Eyebrow}
        heading={content.Heading}
        intro={content.Intro}
        link={content.HeaderLink}
        onDark={onDark}
        centered={centered}
      />
      {cards.length ? (
        <div {...pa('Cards')} className={`grid gap-6 ${columnsClass(columns)}`}>
          {cards.map((card, i) => (
            <CardView key={i} card={card} background={background} />
          ))}
        </div>
      ) : null}
    </SectionShell>
  );
}
