/* eslint-disable @next/next/no-img-element */
import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';
import { H2_CLASS, PROSE_CLASS, backgroundClass, imageSrc } from './logShared';

export const LogImageTextBlockContentType = contentType({
  key: 'LogImageTextBlock',
  baseType: '_component',
  displayName: '[LOG] Image and Text',
  description:
    'Heading and subheading above a rounded image beside one rich text body; the image can sit left or right.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Section heading.',
      isLocalized: true,
      sortOrder: 10,
    },
    Subheading: {
      type: 'string',
      displayName: 'Subheading',
      description: 'Line under the heading.',
      isLocalized: true,
      sortOrder: 20,
    },
    Body: {
      type: 'richText',
      displayName: 'Body',
      description: 'Paragraphs and bullet lists beside the image.',
      isLocalized: true,
      sortOrder: 30,
    },
    Image: {
      type: 'contentReference',
      displayName: 'Image',
      description: 'Rounded image next to the text, chosen from the asset library.',
      allowedTypes: ['_image'],
      sortOrder: 40,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image description',
      description: 'Alt text for the image.',
      isLocalized: true,
      sortOrder: 50,
    },
    ImagePosition: {
      type: 'string',
      displayName: 'Image position',
      description: 'Which side of the text the image sits on (wide screens). Default: left.',
      sortOrder: 60,
      enum: [
        { value: 'left', displayName: 'Left' },
        { value: 'right', displayName: 'Right' },
      ],
    },
    Background: {
      type: 'string',
      displayName: 'Background',
      description: 'Colour behind the block. Default: white.',
      sortOrder: 70,
      enum: [
        { value: 'white', displayName: 'White' },
        { value: 'grey', displayName: 'Grey' },
      ],
    },
  },
});

type Props = { content: ContentProps<typeof LogImageTextBlockContentType> };

export default function LogImageText({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const src = imageSrc(content.Image);
  const imageRight = content.ImagePosition === 'right';

  return (
    <section className={`w-full px-4 py-12 md:py-16 ${backgroundClass(content.Background)}`}>
      <div className="mx-auto max-w-6xl">
        {content.Heading ? (
          <h2 {...pa('Heading')} className={H2_CLASS}>
            {content.Heading}
          </h2>
        ) : null}
        {content.Subheading ? (
          <p {...pa('Subheading')} className="mt-2 font-display text-xl font-bold md:text-2xl">
            {content.Subheading}
          </p>
        ) : null}
        <div className="mt-8 grid items-center gap-8 md:grid-cols-2 md:gap-12">
          {src ? (
            <div className={imageRight ? 'md:order-2' : ''}>
              <img
                {...pa('Image')}
                src={src}
                alt={content.ImageAlt ?? ''}
                className="w-full rounded-panel object-cover"
              />
            </div>
          ) : null}
          <div {...pa('Body')} className={`${PROSE_CLASS} ${src ? '' : 'md:col-span-2'}`}>
            <RichTextRenderer content={content.Body?.json} />
          </div>
        </div>
      </div>
    </section>
  );
}