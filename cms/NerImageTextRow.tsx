import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';

import { blockWidth, widthClass } from './blockWidth';
import {
  EYEBROW,
  HEADING,
  RICH_TEXT,
  SECTION_SPACING,
  TONES,
  assetUrl,
  buttonClass,
  readLink,
  toneField,
  toneOf,
  videoSource,
} from './nerShared';

/**
 * [NER] Image and Text Row — label, heading, text with bullet points and an optional
 * button next to a screenshot or a video. The picture can sit left or right, so a run of
 * these rows can alternate sides. On phones the text comes first and the picture follows.
 */
export const NerImageTextRowContentType = contentType({
  key: 'NerImageTextRow',
  baseType: '_component',
  displayName: '[NER] Image and Text Row',
  description: 'Heading, text and bullet points beside a picture or a video. The picture can sit left or right.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  properties: {
    ...blockWidth(),
    ...toneField(),
    MediaPosition: {
      type: 'string',
      displayName: 'Picture side',
      description: 'Which side the picture or video sits on, on a laptop. Default: Right.',
      sortOrder: 7,
      enum: [
        { value: 'right', displayName: 'Right' },
        { value: 'left', displayName: 'Left' },
      ],
    },
    Eyebrow: {
      type: 'string',
      displayName: 'Label',
      description: 'Optional small all-caps label above the heading.',
      isLocalized: true,
      sortOrder: 10,
    },
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Heading of the row.',
      isLocalized: true,
      sortOrder: 20,
    },
    Body: {
      type: 'richText',
      displayName: 'Text',
      description: 'Text and bullet points. Use a bulleted list for the points.',
      isLocalized: true,
      sortOrder: 30,
    },
    Button: {
      type: 'link',
      displayName: 'Button',
      description: 'Optional button under the text, e.g. "Read Customer Story". The link text is the label.',
      isLocalized: true,
      sortOrder: 40,
    },
    Image: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Picture',
      description: 'Screenshot or picture. If a video is also set, this becomes the video cover.',
      sortOrder: 50,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Picture description',
      description: 'What the picture shows, read aloud by screen readers.',
      isLocalized: true,
      sortOrder: 60,
    },
    VideoUrl: {
      type: 'url',
      displayName: 'Video address',
      description: 'Optional. A YouTube, Vimeo or Wistia link, or an .mp4 file. Shown instead of the picture.',
      isLocalized: true,
      sortOrder: 70,
    },
    VideoTitle: {
      type: 'string',
      displayName: 'Video description',
      description: 'Short description of the video, read aloud by screen readers.',
      isLocalized: true,
      sortOrder: 80,
    },
  },
});

type Props = { content: ContentProps<typeof NerImageTextRowContentType> };

export default function NerImageTextRow({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const tone = toneOf(content.Background, 'white');
  const t = TONES[tone];
  const image = assetUrl(content.Image);
  const video = videoSource(content.VideoUrl);
  const button = readLink(content.Button);
  const mediaLeft = content.MediaPosition === 'left';
  const videoLabel = content.VideoTitle || content.Heading || undefined;
  const hasMedia = Boolean(video || image);

  return (
    <section {...pa(block)} className={`w-full ${t.section} ${SECTION_SPACING}`}>
      <div
        className={`mx-auto grid w-full items-center gap-10 lg:gap-16 ${widthClass(content.BlockWidth)} ${
          hasMedia ? 'lg:grid-cols-2' : ''
        }`}
      >
        <div className={hasMedia ? '' : 'mx-auto max-w-3xl'}>
          {content.Eyebrow ? (
            <p {...pa('Eyebrow')} className={`${EYEBROW} ${t.eyebrow} mb-4`}>
              {content.Eyebrow}
            </p>
          ) : null}
          {content.Heading ? (
            <h2 {...pa('Heading')} className={HEADING}>
              {content.Heading}
            </h2>
          ) : null}
          {content.Body?.json ? (
            <div {...pa('Body')} className={`mt-6 text-base sm:text-lg ${t.muted} ${RICH_TEXT} ${t.marker}`}>
              <RichTextRenderer content={content.Body.json} />
            </div>
          ) : null}
          {button ? (
            <div className="mt-8">
              <a
                {...pa('Button')}
                href={button.href}
                target={button.target}
                rel={button.rel}
                title={button.title}
                className={buttonClass(tone, 'primary')}
              >
                {button.text}
              </a>
            </div>
          ) : null}
        </div>

        {hasMedia ? (
          <div className={mediaLeft ? 'lg:order-first' : ''}>
            {video?.kind === 'file' ? (
              <video
                {...pa('VideoUrl')}
                src={video.src}
                poster={image ?? undefined}
                aria-label={videoLabel}
                controls
                playsInline
                preload="metadata"
                className="aspect-video w-full rounded-2xl bg-blue-950"
              />
            ) : video ? (
              <div {...pa('VideoUrl')} className="aspect-video w-full overflow-hidden rounded-2xl bg-blue-950">
                <iframe
                  src={video.src}
                  title={videoLabel}
                  loading="lazy"
                  allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="h-full w-full"
                />
              </div>
            ) : image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                {...pa('Image')}
                src={image}
                alt={content.ImageAlt ?? ''}
                loading="lazy"
                className="h-auto w-full rounded-2xl"
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
