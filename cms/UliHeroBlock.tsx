import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { UliLinkItemContentType } from './UliLinkItem';
import { linkAttrs, linkText, resolveImage } from './uliHelpers';
import UliHeroSlideshow from '../app/_components/UliHeroSlideshow';
import { ArrowRightIcon } from '../app/_components/UliIcons';

/** [ULI] Hero Slide: one photo for the slideshow (a desktop and a mobile image). */
export const UliHeroSlideContentType = contentType({
  key: 'UliHeroSlide',
  baseType: '_component',
  displayName: '[ULI] Hero Slide',
  description: 'One slideshow photo for the hero: a desktop image and a mobile image.',
  properties: {
    DesktopImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Desktop image',
      description: 'Photo shown in the right half of the hero on large screens, picked from the media library.',
      sortOrder: 10,
    },
    MobileImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Mobile image',
      description: 'Photo shown above the text on small screens, picked from the media library.',
      sortOrder: 20,
    },
    DesktopImage: {
      type: 'url',
      displayName: 'Desktop image URL (deprecated)',
      description: 'Deprecated: use the Desktop image media field. Still shown when the media field is empty.',
      sortOrder: 910,
    },
    MobileImage: {
      type: 'url',
      displayName: 'Mobile image URL (deprecated)',
      description: 'Deprecated: use the Mobile image media field. Still shown when the media field is empty.',
      sortOrder: 920,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Image alt text',
      description: 'Short description of the photo. Leave empty for decorative photos.',
      isLocalized: true,
      sortOrder: 30,
    },
  },
});

/** [ULI] Hero with Slideshow: headline, region buttons, auto-rotating photos. */
export const UliHeroBlockContentType = contentType({
  key: 'UliHeroBlock',
  baseType: '_component',
  displayName: '[ULI] Hero with Slideshow',
  description:
    'Home hero: headline, region buttons and an auto-rotating photo slideshow with a play and pause button.',
  // Array of components, so sectionEnabled only (elementEnabled is rejected by the CMS).
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    Headline: {
      type: 'string',
      displayName: 'Headline',
      description: 'Main headline, rendered as the page H1.',
      isLocalized: true,
      sortOrder: 10,
    },
    SubText: {
      type: 'string',
      displayName: 'Sub text',
      description: 'Prompt above the region buttons, for example Select a region.',
      isLocalized: true,
      sortOrder: 20,
    },
    RegionLinks: {
      type: 'array',
      displayName: 'Region buttons',
      description: 'Region buttons that link to the regional sites.',
      items: { type: 'component', contentType: UliLinkItemContentType },
      sortOrder: 30,
    },
    Slides: {
      type: 'array',
      displayName: 'Slides',
      description: 'Slideshow photos, each with a desktop and a mobile image.',
      items: { type: 'component', contentType: UliHeroSlideContentType },
      sortOrder: 40,
    },
    IntervalMs: {
      type: 'integer',
      displayName: 'Slide interval (ms)',
      description: 'Time each slide is shown in milliseconds. ULI markup uses 4000.',
      sortOrder: 50,
    },
    TransitionMs: {
      type: 'integer',
      displayName: 'Fade duration (ms)',
      description: 'Fade transition duration in milliseconds. ULI markup uses 800.',
      sortOrder: 60,
    },
  },
});

type Props = { content: ContentProps<typeof UliHeroBlockContentType> };

/** Hover fill of a region button: the colour of that region's ULI site. */
function regionHover(label: string): string {
  const t = label.toLowerCase();
  if (t.includes('america')) return 'xl:hover:bg-[#2a5d8c]';
  if (t.includes('asia')) return 'xl:hover:bg-[#7b7422]';
  if (t.includes('europe')) return 'xl:hover:bg-[#bb1e27]';
  return 'xl:hover:bg-blue-950';
}

export default function UliHero({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const slides = content.Slides ?? [];
  const desktop = slides
    .map((s) => ({ src: resolveImage(s.DesktopImageMedia, s.DesktopImage)?.src ?? '', alt: s.ImageAlt ?? '' }))
    .filter((s) => s.src);
  const mobile = slides
    .map((s) => ({
      src: (resolveImage(s.MobileImageMedia, s.MobileImage) ?? resolveImage(s.DesktopImageMedia, s.DesktopImage))?.src ?? '',
      alt: s.ImageAlt ?? '',
    }))
    .filter((s) => s.src);
  const interval = content.IntervalMs ?? 4000;
  const transition = content.TransitionMs ?? 800;

  return (
    <section
      {...pa(block)}
      aria-labelledby="uli-hero-title"
      className="relative flex flex-col overflow-hidden bg-blue-800 xl:h-[563px] xl:flex-row xl:items-center"
    >
      {/* Mobile slideshow, above the text */}
      <div className="relative aspect-[375/201] max-h-[400px] w-full shrink-0 grow-0 overflow-hidden xl:hidden">
        <UliHeroSlideshow
          slides={mobile}
          sizes="100vw"
          intervalMs={interval}
          transitionMs={transition}
          toggleClassName="right-4 top-4"
        />
      </div>

      {/* Desktop: photo on the right half, angled green panel over its left edge */}
      <div className="absolute right-0 top-0 hidden h-full w-1/2 xl:block">
        <UliHeroSlideshow
          slides={desktop}
          sizes="50vw"
          intervalMs={interval}
          transitionMs={transition}
          toggleClassName="bottom-4 right-4"
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 z-10 hidden h-[101%] w-full bg-gradient-to-br from-blue-800 to-[#374b0d] [clip-path:polygon(0_0,79%_0,71%_100%,0_100%)] 2xl:[clip-path:polygon(0_0,62%_0,56%_100%,0_100%)] xl:block"
      />

      <div className="relative z-20 grow">
        <div className="mx-auto w-full max-w-[1920px] px-4 py-8 text-center md:px-10 xl:px-10 xl:py-0 xl:text-left">
          <h1
            id="uli-hero-title"
            {...pa('Headline')}
            className="uli-type-lg mx-auto mb-4 max-w-4xl text-white xl:mx-0 xl:mb-7 xl:max-w-[720px] 2xl:max-w-[820px]"
          >
            {content.Headline}
          </h1>
          <div className="xl:max-w-[720px]">
            {content.SubText ? (
              <p {...pa('SubText')} className="mb-2.5 text-[17.5px] font-normal text-white">
                {content.SubText}
              </p>
            ) : null}
            <ul {...pa('RegionLinks')} className="flex w-full items-stretch justify-center gap-x-2.5 xl:justify-start">
              {(content.RegionLinks ?? []).map((item, i) => {
                const attrs = linkAttrs(item.Link);
                const label = linkText(item.Link);
                return (
                  <li
                    key={`${label}-${i}`}
                    className={`group relative inline-flex w-1/3 items-center justify-center gap-x-2 bg-white px-2 py-3 text-center text-[17.5px] font-normal leading-[1.1] text-blue-800 transition-colors duration-300 sm:py-5 xl:min-h-[74px] xl:w-auto xl:px-4 xl:text-[26px] xl:font-light xl:hover:text-white ${regionHover(label)}`}
                  >
                    <a {...attrs} className="after:absolute after:inset-0">
                      {label}
                    </a>
                    <ArrowRightIcon className="hidden h-8 w-5 transition-transform duration-300 group-hover:translate-x-2 xl:block" />
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
