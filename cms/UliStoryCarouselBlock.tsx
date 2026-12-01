import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { linkAttrs, linkText, resolveImage } from './uliHelpers';
import UliStoryCarousel, { type StorySlideData } from '../app/_components/UliStoryCarousel';

/** [ULI] Story Slide: one top story (image, title, button). Embedded in the carousel. */
export const UliStorySlideContentType = contentType({
  key: 'UliStorySlide',
  baseType: '_component',
  displayName: '[ULI] Story Slide',
  description: 'One top story: image, title and a button.',
  properties: {
    Title: {
      type: 'string',
      displayName: 'Title',
      description: 'Story title, rendered as an H2.',
      isLocalized: true,
      sortOrder: 10,
    },
    ImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Image',
      description: 'Story image, picked from the media library.',
      sortOrder: 20,
    },
    Image: {
      type: 'url',
      displayName: 'Image URL (deprecated)',
      description: 'Deprecated: use the Image media field. Still shown when the media field is empty.',
      sortOrder: 920,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image alt text',
      description: 'Image alt text. Use the story title.',
      isLocalized: true,
      sortOrder: 30,
    },
    Button: {
      type: 'link',
      displayName: 'Button',
      description: 'Button label (link text) and the story URL.',
      isLocalized: true,
      sortOrder: 40,
    },
  },
});

/** [ULI] Top Stories Carousel: the home page stories carousel. */
export const UliStoryCarouselBlockContentType = contentType({
  key: 'UliStoryCarouselBlock',
  baseType: '_component',
  displayName: '[ULI] Top Stories Carousel',
  description: 'Carousel of top stories with image, title and button, previous/next buttons and dot pagination.',
  // Array of components, so sectionEnabled only.
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    Slides: {
      type: 'array',
      displayName: 'Slides',
      description: 'The stories in display order.',
      items: { type: 'component', contentType: UliStorySlideContentType },
      sortOrder: 10,
    },
  },
});

type Props = { content: ContentProps<typeof UliStoryCarouselBlockContentType> };

export default function UliStoryCarouselBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const slides: StorySlideData[] = (content.Slides ?? []).map((s) => {
    const attrs = linkAttrs(s.Button);
    return {
      title: s.Title ?? '',
      image: resolveImage(s.ImageMedia, s.Image)?.src ?? '',
      alt: s.ImageAlt ?? s.Title ?? '',
      label: linkText(s.Button, 'Learn more'),
      href: attrs.href,
      target: attrs.target,
      rel: attrs.rel,
    };
  });

  return (
    <section {...pa(block)} className="px-4 py-8 lg:py-12">
      <div {...pa('Slides')}>
        <UliStoryCarousel slides={slides} />
      </div>
    </section>
  );
}
