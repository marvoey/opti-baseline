/* eslint-disable @next/next/no-img-element */
import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { H2_CLASS, backgroundClass, imageSrc } from './logShared';

/** One tile in an Icon Feature Row. Embedded in the row, never placed on a page on its own. */
export const LogIconFeatureContentType = contentType({
  key: 'LogIconFeature',
  baseType: '_component',
  displayName: '[LOG] Icon Feature',
  description: 'One small tile in an Icon Feature Row: icon, short title and one line of text.',
  mayContainTypes: [],
  properties: {
    Icon: {
      type: 'contentReference',
      displayName: 'Icon',
      description: 'Small icon image (PNG or SVG), chosen from the asset library.',
      allowedTypes: ['_image'],
      sortOrder: 10,
    },
    IconAlt: {
      type: 'string',
      displayName: 'Icon description',
      description: 'Alt text for the icon. Leave empty if the icon is purely decorative.',
      isLocalized: true,
      sortOrder: 20,
    },
    Title: {
      type: 'string',
      displayName: 'Title',
      description: 'Short tile title.',
      isLocalized: true,
      sortOrder: 30,
    },
    Text: {
      type: 'string',
      displayName: 'Text',
      description: 'One line of supporting text.',
      isLocalized: true,
      sortOrder: 40,
    },
  },
});

export const LogIconFeatureRowBlockContentType = contentType({
  key: 'LogIconFeatureRowBlock',
  baseType: '_component',
  displayName: '[LOG] Icon Feature Row',
  description:
    'Heading and intro above a row of small outlined tiles, each with an icon, short title and one line of text.',
  // An array of components cannot be an element, only a section.
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Row heading.',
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
    Items: {
      type: 'array',
      displayName: 'Tiles',
      description: 'The icon tiles, in display order. Four fit one row on wide screens.',
      isLocalized: true,
      sortOrder: 30,
      items: { type: 'component', contentType: LogIconFeatureContentType },
    },
    Background: {
      type: 'string',
      displayName: 'Background',
      description: 'Colour behind the block. Default: white.',
      sortOrder: 40,
      enum: [
        { value: 'white', displayName: 'White' },
        { value: 'grey', displayName: 'Grey' },
      ],
    },
  },
});

type Props = { content: ContentProps<typeof LogIconFeatureRowBlockContentType> };

export default function LogIconFeatureRow({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const items = content.Items ?? [];

  return (
    <section className={`w-full px-4 py-12 md:py-16 ${backgroundClass(content.Background)}`}>
      <div className="mx-auto max-w-6xl">
        <div className="max-w-3xl">
          {content.Heading ? (
            <h2 {...pa('Heading')} className={H2_CLASS}>
              {content.Heading}
            </h2>
          ) : null}
          {content.Intro ? (
            <p {...pa('Intro')} className="mt-4 text-base leading-relaxed md:text-lg">
              {content.Intro}
            </p>
          ) : null}
        </div>
        <ul {...pa('Items')} className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, i) => {
            const src = imageSrc(item.Icon);
            return (
              <li
                key={i}
                className="flex flex-col gap-4 rounded-card border-2 border-bright-yellow bg-white p-6 text-blue-950"
              >
                {src ? (
                  <img src={src} alt={item.IconAlt ?? ''} className="h-8 w-auto max-w-12 object-contain object-left" />
                ) : null}
                {item.Title ? <h3 className="font-display text-base font-bold">{item.Title}</h3> : null}
                {item.Text ? <p className="text-sm leading-relaxed">{item.Text}</p> : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}