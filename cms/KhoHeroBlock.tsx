import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { KhoHeroSearch, KhoHeroVideo, KhoSkipButton } from '../app/_components/KhoHeroClient';
import { KHO_BACKGROUND_ENUM, bgClass, imageSrc, linkHref } from './khoShared';

export const KhoHeroBlockContentType = contentType({
  key: 'KhoHeroBlock',
  baseType: '_component',
  displayName: '[KHO] Hero with Search',
  description: 'Full-bleed home page hero with a background video over an image, the page h1 and a demo search field.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Headline: { type: 'string', displayName: 'Headline', description: 'The only h1 on the page.', isLocalized: true, sortOrder: 10 },
    // Added in batch 2 (additive PATCH on the live type).
    Subtext: { type: 'string', displayName: 'Subtext', description: 'Optional line shown under the headline.', isLocalized: true, sortOrder: 15 },
    BackgroundImage: { type: 'contentReference', displayName: 'Background image', description: 'Image behind the video, also shown when the video is paused or missing.', allowedTypes: ['_image'], sortOrder: 20 },
    BackgroundImageAlt: { type: 'string', displayName: 'Background image alt text', description: 'Alternative text for the background image.', isLocalized: true, sortOrder: 30 },
    BackgroundVideoUrl: { type: 'url', displayName: 'Background video URL', description: 'Optional Vimeo URL for a looping, muted background video.', sortOrder: 40 },
    SearchPlaceholder: { type: 'string', displayName: 'Search placeholder', description: 'Hint text inside the demo search field.', isLocalized: true, sortOrder: 50 },
    SearchAction: { type: 'link', displayName: 'Search action link', description: 'Optional page the search leads to (the query is added as ?q=). The search is a demo.', isLocalized: true, sortOrder: 60 },
    Background: { type: 'string', displayName: 'Background', description: 'Colour behind the media while it loads. Default: Navy.', sortOrder: 70, enum: KHO_BACKGROUND_ENUM },
    // Added in batch 2 (additive PATCH on the live type). Unset means false: existing heroes keep their search.
    HideSearch: { type: 'boolean', displayName: 'Hide search', description: 'Hide the search field in the hero. Leave off for the default hero with search.', sortOrder: 200 },
  },
});

type Props = { content: ContentProps<typeof KhoHeroBlockContentType> };

export default function KhoHeroBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const img = imageSrc(content.BackgroundImage);
  const video = content.BackgroundVideoUrl?.default;

  return (
    <section
      {...pa(block)}
      className={`relative flex min-h-[560px] items-center justify-center overflow-hidden md:min-h-[680px] ${bgClass(content.Background, 'navy')}`}
    >
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          {...pa('BackgroundImage')}
          src={img}
          alt={content.BackgroundImageAlt ?? ''}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
      {video ? <KhoHeroVideo videoUrl={video} /> : null}
      <div className="absolute inset-0 bg-black/30" aria-hidden="true" />

      <div className="relative z-10 container mx-auto px-4 py-24 text-center">
        {content.Headline ? (
          <h1 {...pa('Headline')} className="font-display text-4xl text-white drop-shadow md:text-6xl">
            {content.Headline}
          </h1>
        ) : null}
        {content.Subtext ? (
          <p {...pa('Subtext')} className="mx-auto mt-4 max-w-2xl text-lg text-white/90 drop-shadow md:text-xl">
            {content.Subtext}
          </p>
        ) : null}
        {content.HideSearch ? null : (
          <div {...pa('SearchPlaceholder')}>
            <KhoHeroSearch placeholder={content.SearchPlaceholder} actionUrl={linkHref(content.SearchAction)} />
          </div>
        )}
      </div>

      <KhoSkipButton />
    </section>
  );
}
