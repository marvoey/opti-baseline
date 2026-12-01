import { Fragment } from 'react';
import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { lines, linkAttrs, linkText, resolveImage } from './uliHelpers';
import { ChevronIcon } from '../app/_components/UliIcons';
import UliImage from '../app/_components/UliImage';

/**
 * [ULI] Banner: charcoal banner with a heading and a button. Two variants:
 *  - titleBand: large left-aligned page H1 with a coral button (Events title band)
 *  - callout:   heading, subtext, white button and an angled photo (Home call-out)
 */
export const UliBannerBlockContentType = contentType({
  key: 'UliBannerBlock',
  baseType: '_component',
  displayName: '[ULI] Banner',
  description:
    'Charcoal banner with a heading and a button: a title band with the page H1, or a call-out with subtext and a photo.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  properties: {
    Variant: {
      type: 'string',
      displayName: 'Variant',
      description:
        'Title band: large left-aligned H1 with a button. Call-out: heading, subtext, button and an angled photo on the right.',
      enum: [
        { value: 'titleBand', displayName: 'Title band (H1 and button)' },
        { value: 'callout', displayName: 'Call-out (text and photo)' },
      ],
      sortOrder: 10,
    },
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description:
        'Banner heading. A line break in the text becomes a visual line break. The title band renders it as the page H1.',
      isLocalized: true,
      sortOrder: 20,
    },
    Subtext: {
      type: 'string',
      displayName: 'Subtext',
      description: 'Short supporting line (call-out only).',
      isLocalized: true,
      sortOrder: 30,
    },
    Cta: {
      type: 'link',
      displayName: 'Button',
      description: 'Button. In the call-out the whole banner links to this URL.',
      isLocalized: true,
      sortOrder: 40,
    },
    ImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Photo',
      description: 'Photo on the right with an angled crop (call-out only), picked from the media library.',
      sortOrder: 50,
    },
    Image: {
      type: 'url',
      displayName: 'Photo URL (deprecated)',
      description: 'Deprecated: use the Photo media field. Still shown when the media field is empty.',
      sortOrder: 950,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Photo alt text',
      description: 'Short description of the photo. Leave empty for decorative photos.',
      isLocalized: true,
      sortOrder: 60,
    },
  },
});

type Props = { content: ContentProps<typeof UliBannerBlockContentType> };

export default function UliBanner({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const cta = linkAttrs(content.Cta);
  const ctaLabel = linkText(content.Cta);
  const hasLink = Boolean(content.Cta?.url?.default);
  const heading = lines(content.Heading).map((line, i) => (
    <Fragment key={i}>
      {i > 0 ? <br /> : null}
      {line}
    </Fragment>
  ));

  if (content.Variant === 'callout') {
    const image = resolveImage(content.ImageMedia, content.Image);
    const inner = (
      <>
        <div className="flex flex-col justify-center gap-5 p-8 lg:p-14">
          <h2 {...pa('Heading')} className="uli-type-md text-white">
            {heading}
          </h2>
          {content.Subtext ? (
            <p {...pa('Subtext')} className="max-w-md text-lg font-light text-uli-grey">
              {content.Subtext}
            </p>
          ) : null}
          {ctaLabel ? (
            <span className="uli-btn mt-2 self-start bg-white text-uli-charcoal transition-colors group-hover:bg-blue-50">
              {ctaLabel}
            </span>
          ) : null}
        </div>
        <div className="relative min-h-[240px] md:min-h-full">
          {image ? (
            <UliImage
              image={image}
              alt={content.ImageAlt ?? ''}
              sizes="(min-width: 768px) 604px, 100vw"
              className="object-cover md:[clip-path:polygon(14%_0,100%_0,100%_100%,0_100%)]"
            />
          ) : null}
        </div>
      </>
    );
    const wrapperClass =
      'group mx-auto grid max-w-[1208px] overflow-hidden bg-blue-950 text-white md:grid-cols-2 lg:min-h-[470px]';
    return (
      <section {...pa(block)} className="px-4 py-8 lg:py-12">
        {hasLink ? (
          <a {...cta} className={wrapperClass}>
            {inner}
          </a>
        ) : (
          <div className={wrapperClass}>{inner}</div>
        )}
      </section>
    );
  }

  // titleBand (default)
  return (
    <section {...pa(block)} className="bg-blue-950 text-white">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-6 px-6 py-12 lg:py-16 xl:px-10">
        <h1 {...pa('Heading')} className="uli-type-lg text-white">
          {heading}
        </h1>
        {ctaLabel ? (
          <a
            {...cta}
            className="uli-btn bg-[#d0403e] text-sm font-medium uppercase tracking-wider text-white hover:bg-[#b92f2d]"
          >
            {ctaLabel}
            <ChevronIcon dir="right" className="size-4" />
          </a>
        ) : null}
      </div>
    </section>
  );
}
