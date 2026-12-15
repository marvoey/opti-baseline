import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';

import { blockWidth, widthClass } from './blockWidth';
import { EYEBROW, SECTION_SPACING, TONES, assetUrl, buttonClass, readLink, toneField, toneOf } from './nerShared';

/**
 * [NER] Hero Banner — the band at the top of a page: big title, one-line subtitle,
 * up to two buttons and an optional picture on the right (stacks under the text on phones).
 * Uses the page's only <h1>, so place one per page.
 */
export const NerHeroBannerContentType = contentType({
  key: 'NerHeroBanner',
  baseType: '_component',
  displayName: '[NER] Hero Banner',
  description: 'Top-of-page banner with a big title, subtitle, two buttons and a picture.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  properties: {
    ...blockWidth(),
    ...toneField(),
    Eyebrow: {
      type: 'string',
      displayName: 'Label',
      description: 'Optional small all-caps label above the title.',
      isLocalized: true,
      sortOrder: 10,
    },
    Heading: {
      type: 'string',
      displayName: 'Title',
      description: 'The main page title. Keep it short.',
      isLocalized: true,
      sortOrder: 20,
    },
    Subheading: {
      type: 'string',
      displayName: 'Subtitle',
      description: 'One sentence under the title.',
      isLocalized: true,
      sortOrder: 30,
    },
    PrimaryButton: {
      type: 'link',
      displayName: 'Main button',
      description: 'Main button. The link text is the button label. Leave empty to hide it.',
      isLocalized: true,
      sortOrder: 40,
    },
    SecondaryButton: {
      type: 'link',
      displayName: 'Second button',
      description: 'Optional outlined button next to the main one.',
      isLocalized: true,
      sortOrder: 50,
    },
    Image: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Picture',
      description: 'Picture on the right. Leave empty to centre the text instead.',
      sortOrder: 60,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Picture description',
      description: 'What the picture shows, read aloud by screen readers. Leave empty if it is decoration.',
      isLocalized: true,
      sortOrder: 70,
    },
  },
});

type Props = { content: ContentProps<typeof NerHeroBannerContentType> };

export default function NerHeroBanner({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const tone = toneOf(content.Background, 'dark');
  const t = TONES[tone];
  const image = assetUrl(content.Image);
  const primary = readLink(content.PrimaryButton);
  const secondary = readLink(content.SecondaryButton);
  const centred = !image;

  return (
    <section {...pa(block)} className={`w-full ${t.section} ${SECTION_SPACING}`}>
      <div
        className={`mx-auto grid w-full items-center gap-10 lg:gap-16 ${widthClass(content.BlockWidth)} ${
          centred ? '' : 'lg:grid-cols-2'
        }`}
      >
        <div className={centred ? 'mx-auto max-w-3xl text-center' : ''}>
          {content.Eyebrow ? (
            <p {...pa('Eyebrow')} className={`${EYEBROW} ${t.eyebrow} mb-4`}>
              {content.Eyebrow}
            </p>
          ) : null}
          {content.Heading ? (
            <h1 {...pa('Heading')} className="text-4xl sm:text-5xl lg:text-6xl">
              {content.Heading}
            </h1>
          ) : null}
          {content.Subheading ? (
            <p {...pa('Subheading')} className={`mt-5 text-lg leading-relaxed sm:text-xl ${t.muted}`}>
              {content.Subheading}
            </p>
          ) : null}
          {primary || secondary ? (
            <div className={`mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap ${centred ? 'sm:justify-center' : ''}`}>
              {primary ? (
                <a
                  {...pa('PrimaryButton')}
                  href={primary.href}
                  target={primary.target}
                  rel={primary.rel}
                  title={primary.title}
                  className={buttonClass(tone, 'primary')}
                >
                  {primary.text}
                </a>
              ) : null}
              {secondary ? (
                <a
                  {...pa('SecondaryButton')}
                  href={secondary.href}
                  target={secondary.target}
                  rel={secondary.rel}
                  title={secondary.title}
                  className={buttonClass(tone, 'secondary')}
                >
                  {secondary.text}
                </a>
              ) : null}
            </div>
          ) : null}
        </div>

        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            {...pa('Image')}
            src={image}
            alt={content.ImageAlt ?? ''}
            loading="eager"
            fetchPriority="high"
            className="h-auto w-full rounded-2xl object-cover"
          />
        ) : null}
      </div>
    </section>
  );
}
