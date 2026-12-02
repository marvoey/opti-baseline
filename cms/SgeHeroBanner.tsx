import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { SgeButtons, sgeButtonsField } from './sgeUi';
import { mediaOf, resolveImage } from './sgeMedia';
import SgeImage from '../app/_components/SgeImage';

/**
 * [SGE] Hero Banner: the big band at the top of a page. On the home page it is
 * the tall looping-video hero; on inner pages it is the shorter title band
 * (set Size to Compact). Section block: it fills the full page width.
 *
 * The background image is a CMS media item (built-in ImageMedia); the old image URL
 * field is kept, deprecated, as the fallback for content that has no media yet.
 */
export const SgeHeroBannerContentType = contentType({
  key: 'SgeHeroBanner',
  baseType: '_component',
  displayName: '[SGE] Hero Banner',
  description: 'Full-width banner with a headline over a video or photo. Use Compact for page title bands.',
  compositionBehaviors: ['sectionEnabled'],
  // Explicit on purpose (see RichText.tsx): CLI v3 would otherwise default a `_component` to ['*'].
  mayContainTypes: [],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'The main headline, for example the page title.',
      isLocalized: true,
      sortOrder: 10,
    },
    Subheading: {
      type: 'string',
      displayName: 'Subheading',
      description: 'A line under the headline.',
      isLocalized: true,
      sortOrder: 20,
    },
    Tagline: {
      type: 'string',
      displayName: 'Tagline',
      description: 'A second, highlighted line under the subheading.',
      isLocalized: true,
      sortOrder: 30,
    },
    ...sgeButtonsField(40, 2),
    VideoUrl: {
      type: 'url',
      displayName: 'Background video',
      description: 'Link to an MP4 video that plays silently on a loop behind the text.',
      sortOrder: 50,
    },
    ImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Background image',
      description: 'Photo behind the text, also shown while the video loads, picked from the media library.',
      sortOrder: 60,
    },
    Size: {
      type: 'string',
      displayName: 'Banner size',
      description: 'Tall for a home page hero, Compact for a page title band. Default: Tall.',
      sortOrder: 70,
      enum: [
        { value: 'tall', displayName: 'Tall' },
        { value: 'compact', displayName: 'Compact' },
      ],
    },
    ImageUrl: {
      type: 'url',
      displayName: 'Background image URL (deprecated)',
      description: 'Deprecated: use the Background image field. Still shown when that field is empty.',
      sortOrder: 960,
    },
  },
});

type Props = { content: ContentProps<typeof SgeHeroBannerContentType> };

export default function SgeHeroBanner({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const compact = content.Size === 'compact';
  const video = content.VideoUrl?.default;
  const image = resolveImage(content.ImageMedia, content.ImageUrl);
  const imageField = mediaOf(content.ImageMedia) ? 'ImageMedia' : 'ImageUrl';

  return (
    <section
      {...pa(block)}
      className={`relative isolate flex w-full items-center overflow-hidden bg-charcoal text-white ${
        compact ? 'min-h-40 py-10 md:min-h-56 md:py-14' : 'min-h-96 py-16 md:min-h-[32rem]'
      }`}
    >
      {/* Photo first: it is the fallback while the video loads and for visitors who prefer less motion. */}
      {image ? (
        <SgeImage image={image} fill preload sizes="100vw" attrs={pa(imageField)} className="-z-20 object-cover" />
      ) : null}
      {video ? (
        <video
          src={video}
          poster={image?.src}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
          {...pa('VideoUrl')}
          className="absolute inset-0 -z-20 h-full w-full object-cover motion-reduce:hidden"
        />
      ) : null}
      {/* Darkens the media so the white text stays readable. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-charcoal/55" />

      <div className="mx-auto w-full max-w-6xl px-4 text-center md:px-6">
        {content.Heading ? (
          <h1 {...pa('Heading')} className={compact ? 'text-5xl md:text-6xl' : 'text-5xl sm:text-6xl md:text-8xl'}>
            {content.Heading}
          </h1>
        ) : null}
        {content.Subheading ? (
          <h2 {...pa('Subheading')} className="mt-4 text-2xl sm:text-3xl md:text-4xl">
            {content.Subheading}
          </h2>
        ) : null}
        {content.Tagline ? (
          <h2 {...pa('Tagline')} className="mt-2 text-2xl text-blue-200 sm:text-3xl md:text-4xl">
            {content.Tagline}
          </h2>
        ) : null}
        <div {...pa('Buttons')}>
          <SgeButtons links={content.Buttons} tone="charcoal" className="mt-8 justify-center" />
        </div>
      </div>
    </section>
  );
}
