/* eslint-disable @next/next/no-img-element */
import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';
import LogMediaBandPlayer from '../app/_components/LogMediaBandPlayer';
import {
  H2_CLASS,
  PROSE_CLASS,
  PROSE_INVERT_CLASS,
  backgroundClass,
  imageSrc,
  isDarkBackground,
  parseVideoUrl,
  type MediaSource,
} from './logShared';

export const LogMediaBandBlockContentType = contentType({
  key: 'LogMediaBandBlock',
  baseType: '_component',
  displayName: '[LOG] Media Band',
  description:
    'A large rounded image with an optional heading above, an optional paragraph below and an optional play button that opens a video.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Optional heading above the image.',
      isLocalized: true,
      sortOrder: 10,
    },
    Image: {
      type: 'contentReference',
      displayName: 'Image',
      description: 'Boxed rounded image, about 1200 by 676. It is the poster when a video is set.',
      allowedTypes: ['_image'],
      sortOrder: 20,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image description',
      description: 'Alt text for the image.',
      isLocalized: true,
      sortOrder: 30,
    },
    Body: {
      type: 'richText',
      displayName: 'Text',
      description: 'Optional paragraph below the image.',
      isLocalized: true,
      sortOrder: 40,
    },
    Video: {
      type: 'contentReference',
      displayName: 'Uploaded video',
      description: 'Optional uploaded video. Shows a play button on the image that opens it in a dialog.',
      allowedTypes: ['_video'],
      sortOrder: 50,
    },
    VideoUrl: {
      type: 'url',
      displayName: 'Video link',
      description: 'Optional external video, for example a YouTube address. Used when no uploaded video is set.',
      sortOrder: 60,
    },
    VideoTitle: {
      type: 'string',
      displayName: 'Video title',
      description: 'Accessible name for the play button and the dialog. Default: Play video.',
      isLocalized: true,
      sortOrder: 70,
    },
    Background: {
      type: 'string',
      displayName: 'Background',
      description: 'Colour behind the band. Default: dark.',
      sortOrder: 80,
      enum: [
        { value: 'dark', displayName: 'Dark' },
        { value: 'white', displayName: 'White' },
        { value: 'grey', displayName: 'Grey' },
      ],
    },
  },
});

type Props = { content: ContentProps<typeof LogMediaBandBlockContentType> };

export default function LogMediaBandBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const src = imageSrc(content.Image);
  const dark = isDarkBackground(content.Background, 'dark');
  const videoFile = imageSrc(content.Video);
  // An uploaded video wins over an external link.
  const source: MediaSource | null = videoFile ? { kind: 'file', url: videoFile } : parseVideoUrl(content.VideoUrl?.default);
  const title = content.VideoTitle || 'Play video';

  const image = src ? (
    <img
      {...pa('Image')}
      src={src}
      alt={content.ImageAlt ?? ''}
      loading="lazy"
      className="aspect-video w-full rounded-panel object-cover"
    />
  ) : null;

  return (
    <section className={`w-full px-4 py-12 md:py-16 ${backgroundClass(content.Background, 'dark')}`}>
      <div className="mx-auto max-w-6xl">
        {content.Heading ? (
          <h2 {...pa('Heading')} className={H2_CLASS}>
            {content.Heading}
          </h2>
        ) : null}
        {image ? (
          <div className={content.Heading ? 'mt-8' : ''}>
            {source ? (
              <LogMediaBandPlayer source={source} title={title}>
                {image}
              </LogMediaBandPlayer>
            ) : (
              image
            )}
          </div>
        ) : null}
        {content.Body?.json ? (
          <div {...pa('Body')} className={`mt-8 ${dark ? PROSE_INVERT_CLASS : PROSE_CLASS}`}>
            <RichTextRenderer content={content.Body.json} />
          </div>
        ) : null}
      </div>
    </section>
  );
}