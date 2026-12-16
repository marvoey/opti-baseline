/* eslint-disable @next/next/no-img-element */
import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';
import { ctaHref } from './shared';
import { CALLOUT_LIST_CLASS, H2_CLASS, PROSE_CLASS, backgroundClass, imageSrc } from './logShared';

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
    Layout: {
      type: 'string',
      displayName: 'Layout',
      description:
        'Standard (default): heading on top, image beside the text. Heading side: heading, subheading and button in one column; the image and the text below it in the other.',
      sortOrder: 80,
      enum: [
        { value: 'standard', displayName: 'Standard' },
        { value: 'sideHeading', displayName: 'Heading side' },
      ],
    },
    Button: {
      type: 'link',
      displayName: 'Button',
      description: 'Optional solid button. Standard layout: under the text. Heading side layout: under the subheading.',
      isLocalized: true,
      sortOrder: 90,
    },
    SecondImage: {
      type: 'contentReference',
      displayName: 'Small logo image',
      description: 'Optional small square logo drawn over the corner of the main image (Heading side layout).',
      allowedTypes: ['_image'],
      sortOrder: 100,
    },
    SecondImageAlt: {
      type: 'string',
      displayName: 'Small logo description',
      description: 'Alt text for the small logo, for example the brand name followed by logo.',
      isLocalized: true,
      sortOrder: 110,
    },
  },
});

type Props = { content: ContentProps<typeof LogImageTextBlockContentType> };

export default function LogImageText({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const src = imageSrc(content.Image);
  const logo = imageSrc(content.SecondImage);
  const imageRight = content.ImagePosition === 'right';
  const buttonText = content.Button?.text;
  const hasButton = !!(buttonText || content.Button?.url?.default);

  const button = (withPa: boolean) =>
    hasButton ? (
      <a
        {...(withPa ? pa('Button') : {})}
        href={ctaHref(content.Button)}
        target={content.Button?.target ?? undefined}
        rel={content.Button?.target === '_blank' ? 'noopener noreferrer' : undefined}
        className="btn"
      >
        {buttonText || 'Learn more'}
        {content.Button?.target === '_blank' ? <span className="sr-only"> (opens in a new tab)</span> : null}
      </a>
    ) : null;

  const heading = content.Heading ? (
    <h2 {...pa('Heading')} className={H2_CLASS}>
      {content.Heading}
    </h2>
  ) : null;
  const subheading = content.Subheading ? (
    <p {...pa('Subheading')} className="mt-2 font-display text-xl font-bold md:text-2xl">
      {content.Subheading}
    </p>
  ) : null;
  const body = (extra: string) => (
    <div {...pa('Body')} className={`${PROSE_CLASS} ${CALLOUT_LIST_CLASS} ${extra}`}>
      <RichTextRenderer content={content.Body?.json} />
    </div>
  );

  if (content.Layout === 'sideHeading') {
    return (
      <section className={`w-full px-4 py-12 md:py-16 ${backgroundClass(content.Background)}`}>
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-2 md:items-start md:gap-12">
          <div className={imageRight ? '' : 'md:order-2'}>
            {heading}
            {subheading}
            {hasButton ? <div className="mt-6 hidden md:block">{button(true)}</div> : null}
          </div>
          <div className={imageRight ? '' : 'md:order-1'}>
            {src ? (
              <div className="relative">
                <img {...pa('Image')} src={src} alt={content.ImageAlt ?? ''} className="aspect-video w-full rounded-panel object-cover" />
                {logo ? (
                  <img
                    {...pa('SecondImage')}
                    src={logo}
                    alt={content.SecondImageAlt ?? ''}
                    className="absolute bottom-4 left-4 h-20 w-20 rounded-card bg-white object-contain p-2 shadow-card md:h-24 md:w-24"
                  />
                ) : null}
              </div>
            ) : null}
            {body(src ? 'mt-6' : '')}
            {hasButton ? <div className="mt-6 md:hidden">{button(false)}</div> : null}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`w-full px-4 py-12 md:py-16 ${backgroundClass(content.Background)}`}>
      <div className="mx-auto max-w-6xl">
        {heading}
        {subheading}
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
          <div className={src ? '' : 'md:col-span-2'}>
            {body('')}
            {hasButton ? <div className="mt-6">{button(true)}</div> : null}
          </div>
        </div>
      </div>
    </section>
  );
}