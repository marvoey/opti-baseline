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
 * [NER] Intro and Video — a centred heading, a short text and an optional button, with an
 * optional video (or picture) underneath. Covers "What is application monitoring?" and the
 * "Discover APM 360" video showcase. Without a video or picture it is a plain intro section.
 */
export const NerIntroVideoContentType = contentType({
  key: 'NerIntroVideo',
  baseType: '_component',
  displayName: '[NER] Intro and Video',
  description: 'Centred heading and text with an optional button, and an optional video or picture underneath.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  properties: {
    ...blockWidth(),
    ...toneField(),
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
      description: 'Heading of the section.',
      isLocalized: true,
      sortOrder: 20,
    },
    Body: {
      type: 'richText',
      displayName: 'Text',
      description: 'Short text under the heading. Optional.',
      isLocalized: true,
      sortOrder: 30,
    },
    Button: {
      type: 'link',
      displayName: 'Button',
      description: 'Optional button under the text, e.g. "Learn More". The link text is the label.',
      isLocalized: true,
      sortOrder: 40,
    },
    VideoUrl: {
      type: 'url',
      displayName: 'Video address',
      description: 'Optional. A YouTube, Vimeo or Wistia link, or an .mp4 file.',
      isLocalized: true,
      sortOrder: 50,
    },
    VideoTitle: {
      type: 'string',
      displayName: 'Video description',
      description: 'Short description of the video, read aloud by screen readers.',
      isLocalized: true,
      sortOrder: 60,
    },
    Image: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Picture',
      description: 'Shown when there is no video. With a video file, it becomes the video cover.',
      sortOrder: 70,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Picture description',
      description: 'What the picture shows, read aloud by screen readers.',
      isLocalized: true,
      sortOrder: 80,
    },
  },
});

type Props = { content: ContentProps<typeof NerIntroVideoContentType> };

export default function NerIntroVideo({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const tone = toneOf(content.Background, 'white');
  const t = TONES[tone];
  const image = assetUrl(content.Image);
  const video = videoSource(content.VideoUrl);
  const button = readLink(content.Button);
  const videoLabel = content.VideoTitle || content.Heading || undefined;

  return (
    <section {...pa(block)} className={`w-full ${t.section} ${SECTION_SPACING}`}>
      <div className={`mx-auto w-full ${widthClass(content.BlockWidth)}`}>
        <div className="mx-auto max-w-3xl text-center">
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
              <RichTextRenderer content={content.Body?.json} />
            </div>
          ) : null}
          {button ? (
            <div className="mt-8 flex justify-center">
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

        {video?.kind === 'file' ? (
          <video
            {...pa('VideoUrl')}
            src={video.src}
            poster={image ?? undefined}
            aria-label={videoLabel}
            controls
            playsInline
            preload="metadata"
            className="mt-10 aspect-video w-full rounded-2xl bg-blue-950 lg:mt-14"
          />
        ) : video ? (
          <div
            {...pa('VideoUrl')}
            className="mt-10 aspect-video w-full overflow-hidden rounded-2xl bg-blue-950 lg:mt-14"
          >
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
            className="mt-10 h-auto w-full rounded-2xl lg:mt-14"
          />
        ) : null}
      </div>
    </section>
  );
}
