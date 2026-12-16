import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { KhoHeroVideo } from '../app/_components/KhoHeroClient';
import { KHO_BACKGROUND_ENUM, bgClass, imageSrc, isDark } from './khoShared';

export const KhoImageBandBlockContentType = contentType({
  key: 'KhoImageBandBlock',
  baseType: '_component',
  displayName: '[KHO] Image Band',
  description: 'A full-bleed photo with a large overlaid h2 heading, or a contained photo with a caption on a coloured band.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Layout: {
      type: 'string',
      displayName: 'Layout',
      description: 'Overlay puts the heading over a full-bleed photo. Captioned shows a contained photo with a caption. Default: Overlay.',
      sortOrder: 10,
      enum: [
        { value: 'overlay', displayName: 'Full-bleed photo with heading' },
        { value: 'captioned', displayName: 'Contained photo with caption' },
      ],
    },
    Image: { type: 'contentReference', displayName: 'Image', description: 'The photo for the band.', allowedTypes: ['_image'], sortOrder: 20 },
    ImageAlt: { type: 'string', displayName: 'Image alt text', description: 'Alternative text for the photo.', isLocalized: true, sortOrder: 30 },
    Heading: { type: 'string', displayName: 'Heading', description: 'Heading overlaid on the photo (overlay layout), rendered as h2.', isLocalized: true, sortOrder: 40 },
    Caption: { type: 'string', displayName: 'Caption', description: 'Caption under the photo (captioned layout).', isLocalized: true, sortOrder: 50 },
    Background: { type: 'string', displayName: 'Background', description: 'Band colour behind the image. For the overlay layout it shows while the photo loads.', sortOrder: 60, enum: KHO_BACKGROUND_ENUM },
    // Added in batch 2 (additive PATCH on the live type).
    BackgroundVideoUrl: { type: 'url', displayName: 'Background video URL', description: 'Optional Vimeo URL played as the band background (overlay layout only). The band image is the poster and fallback.', sortOrder: 200 },
  },
});

type Props = { content: ContentProps<typeof KhoImageBandBlockContentType> };

export default function KhoImageBandBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const img = imageSrc(content.Image);
  const video = content.BackgroundVideoUrl?.default;

  if (content.Layout === 'captioned') {
    const dark = isDark(content.Background);
    return (
      <section {...pa(block)} className={`w-full px-6 py-16 md:py-20 ${bgClass(content.Background, 'mist')}`}>
        <figure className="mx-auto max-w-5xl">
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img {...pa('Image')} src={img} alt={content.ImageAlt ?? ''} className="h-auto w-full" />
          ) : null}
          {content.Caption ? (
            <figcaption
              {...pa('Caption')}
              className={`mt-5 text-center text-sm ${dark ? 'text-white/80' : 'text-khov-graphite'}`}
            >
              {content.Caption}
            </figcaption>
          ) : null}
        </figure>
      </section>
    );
  }

  return (
    <section
      {...pa(block)}
      className={`relative flex min-h-[420px] w-full items-center justify-center overflow-hidden md:min-h-[560px] ${bgClass(content.Background, 'navy')}`}
    >
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          {...pa('Image')}
          src={img}
          alt={content.ImageAlt ?? ''}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
      {video ? <KhoHeroVideo videoUrl={video} /> : null}
      {content.Heading ? <div className="absolute inset-0 bg-black/35" aria-hidden="true" /> : null}
      {content.Heading ? (
        <h2
          {...pa('Heading')}
          className="relative z-10 mx-auto max-w-4xl px-6 text-center font-display text-3xl leading-tight text-white drop-shadow md:text-5xl"
        >
          {content.Heading}
        </h2>
      ) : null}
    </section>
  );
}
