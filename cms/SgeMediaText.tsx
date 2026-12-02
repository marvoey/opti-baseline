import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { SgeButtons, SgeProse, sgeBackground, sgeButtonsField, sgeTone } from './sgeUi';
import { mediaOf, resolveImage, resolveImages } from './sgeMedia';
import SgeImage from '../app/_components/SgeImage';

/**
 * [SGE] Media + Text: a heading, text and buttons beside a picture, a video or a
 * swipeable slideshow. The most reusable block on the site: most "image next to
 * text" bands on the home page and the location pages are this block.
 *
 * The slideshow is plain CSS scroll-snap (swipe on a phone, scroll or arrow keys on a
 * laptop), so it needs no client script and every slide is in the page HTML.
 *
 * Images are CMS media items (built-in ImageMedia); the old image URL fields are kept,
 * deprecated, as the fallback for content that has no media yet.
 */
export const SgeMediaTextContentType = contentType({
  key: 'SgeMediaText',
  baseType: '_component',
  displayName: '[SGE] Media + Text',
  description: 'Heading, text and buttons beside a picture, video or slideshow.',
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'The section title.',
      isLocalized: true,
      sortOrder: 10,
    },
    Subheading: {
      type: 'string',
      displayName: 'Subheading',
      description: 'A short line under the heading.',
      isLocalized: true,
      sortOrder: 20,
    },
    Body: {
      type: 'richText',
      displayName: 'Text',
      description: 'The paragraphs next to the media. Bold and links are allowed.',
      isLocalized: true,
      sortOrder: 30,
    },
    ...sgeButtonsField(40, 3),
    ImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Image',
      description: 'Photo beside the text, picked from the media library. Used when there is no video or slideshow.',
      sortOrder: 50,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image description',
      description: 'Short description of the picture, read aloud for people who cannot see it.',
      isLocalized: true,
      sortOrder: 55,
    },
    VideoUrl: {
      type: 'url',
      displayName: 'Video',
      description: 'Link to an MP4 video that plays silently on a loop. Replaces the image and slideshow.',
      sortOrder: 60,
    },
    SlidesMedia: {
      type: 'array',
      displayName: 'Slideshow images',
      description: 'Two or more photos from the media library, shown as a swipeable slideshow. Replaces the single image.',
      sortOrder: 70,
      maxItems: 10,
      items: { type: 'contentReference', allowedTypes: ['_image'] },
    },
    MediaPosition: {
      type: 'string',
      displayName: 'Media position',
      description: 'Show the media on the left or the right on wide screens. Default: Left.',
      sortOrder: 80,
      enum: [
        { value: 'left', displayName: 'Left' },
        { value: 'right', displayName: 'Right' },
      ],
    },
    ...sgeBackground(90),
    ImageUrl: {
      type: 'url',
      displayName: 'Image URL (deprecated)',
      description: 'Deprecated: use the Image field. Still shown when that field is empty.',
      sortOrder: 950,
    },
    Slides: {
      type: 'array',
      displayName: 'Slideshow image URLs (deprecated)',
      description: 'Deprecated: use the Slideshow images field. Still shown when that field is empty.',
      sortOrder: 970,
      maxItems: 10,
      items: { type: 'url' },
    },
  },
});

type Props = { content: ContentProps<typeof SgeMediaTextContentType> };

export default function SgeMediaText({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const tone = sgeTone(content.Background, 'white');

  const video = content.VideoUrl?.default;
  const slides = resolveImages(content.SlidesMedia, content.Slides);
  const slidesField = (content.SlidesMedia ?? []).some((s) => mediaOf(s)) ? 'SlidesMedia' : 'Slides';
  const image = resolveImage(content.ImageMedia, content.ImageUrl);
  const imageField = mediaOf(content.ImageMedia) ? 'ImageMedia' : 'ImageUrl';
  const hasMedia = !!(video || slides.length > 0 || image);
  const mediaRight = content.MediaPosition === 'right';
  const alt = content.ImageAlt ?? content.Heading ?? '';
  const hasBody = (content.Body?.json?.children?.length ?? 0) > 0;

  return (
    <section {...pa(block)} className={`w-full px-4 py-12 md:px-6 md:py-16 ${tone.section}`}>
      <div className={`mx-auto grid max-w-6xl items-center gap-8 md:gap-12 ${hasMedia ? 'md:grid-cols-2' : ''}`}>
        {hasMedia ? (
          <div className={mediaRight ? 'min-w-0 md:order-2' : 'min-w-0'}>
            {video ? (
              <video
                src={video}
                poster={image?.src}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-label={alt || undefined}
                {...pa('VideoUrl')}
                className="aspect-video w-full rounded-2xl object-cover"
              />
            ) : slides.length > 0 ? (
              <div
                {...pa(slidesField)}
                role="group"
                aria-roledescription="carousel"
                aria-label={content.Heading ?? undefined}
                tabIndex={0}
                className="flex snap-x snap-mandatory gap-3 overflow-x-auto rounded-2xl pb-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
              >
                {slides.map((slide, i) => (
                  <div
                    key={slide.src + i}
                    className={`relative aspect-[4/3] shrink-0 snap-center overflow-hidden rounded-2xl ${
                      slides.length > 1 ? 'w-[85%]' : 'w-full'
                    }`}
                  >
                    <SgeImage
                      image={slide}
                      fill
                      alt={`${alt} ${i + 1}`.trim()}
                      eager={i === 0}
                      sizes="(min-width: 1152px) 480px, (min-width: 768px) 40vw, 85vw"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : image ? (
              <SgeImage
                image={image}
                alt={alt}
                sizes="(min-width: 1152px) 560px, (min-width: 768px) 50vw, 100vw"
                attrs={pa(imageField)}
                className="h-auto w-full rounded-2xl object-cover"
              />
            ) : null}
          </div>
        ) : null}

        <div className={mediaRight ? 'min-w-0 md:order-1' : 'min-w-0'}>
          {content.Heading ? (
            <h2 {...pa('Heading')} className="text-4xl md:text-5xl">
              {content.Heading}
            </h2>
          ) : null}
          {content.Subheading ? (
            <p {...pa('Subheading')} className="mt-3 text-xl font-medium">
              {content.Subheading}
            </p>
          ) : null}
          {hasBody ? <SgeProse content={content.Body?.json} attrs={pa('Body')} className="mt-4" /> : null}
          <div {...pa('Buttons')}>
            <SgeButtons links={content.Buttons} tone={content.Background} className="mt-6" />
          </div>
        </div>
      </div>
    </section>
  );
}
