/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from 'react';
import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { ctaHref } from './shared';
import { backgroundClass, imageSrc, isDarkBackground } from './logShared';

export const LogPageBannerBlockContentType = contentType({
  key: 'LogPageBannerBlock',
  baseType: '_component',
  displayName: '[LOG] Page Banner',
  description:
    'Full-width page banner: photo behind a dark overlay, large heading, intro paragraph and an optional button. The breadcrumb is added automatically from the page tree.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Main page heading, shown as the H1.',
      isLocalized: true,
      sortOrder: 10,
    },
    Intro: {
      type: 'string',
      displayName: 'Intro',
      description: 'Short paragraph under the heading.',
      isLocalized: true,
      sortOrder: 20,
    },
    Image: {
      type: 'contentReference',
      displayName: 'Banner image',
      description: 'Full-width photo behind the heading, chosen from the asset library.',
      allowedTypes: ['_image'],
      sortOrder: 30,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Banner image description',
      description: 'Alt text for the banner image. Leave empty if the photo is purely decorative.',
      isLocalized: true,
      sortOrder: 40,
    },
    Cta: {
      type: 'link',
      displayName: 'Button',
      description: 'Optional button under the intro.',
      isLocalized: true,
      sortOrder: 50,
    },
    Background: {
      type: 'string',
      displayName: 'Background',
      description: 'Band colour behind the photo. It shows when no image is set. Default: dark.',
      sortOrder: 60,
      enum: [
        { value: 'dark', displayName: 'Dark' },
        { value: 'white', displayName: 'White' },
        { value: 'grey', displayName: 'Grey' },
      ],
    },
  },
});

type Props = {
  content: ContentProps<typeof LogPageBannerBlockContentType>;
  /** Breadcrumb element built by app/_components/LogPageBannerWithCrumbs (it needs next/*). */
  breadcrumb?: ReactNode;
};

/** True when the banner text must be white: a photo with its overlay, or the dark band. */
export function isDarkBanner(content: Props['content']): boolean {
  return !!imageSrc(content.Image) || isDarkBackground(content.Background, 'dark');
}

export default function LogPageBanner({ content, breadcrumb }: Props) {
  const { pa } = getPreviewUtils(content);
  const src = imageSrc(content.Image);
  const dark = isDarkBanner(content);
  const ctaText = content.Cta?.text;
  const hasCta = !!(ctaText || content.Cta?.url?.default);

  return (
    <section
      className={`relative isolate flex min-h-80 w-full items-center overflow-hidden px-4 py-14 md:min-h-[26rem] md:py-20 ${
        src ? 'bg-blue-950 text-white' : backgroundClass(content.Background, 'dark')
      }`}
    >
      {src ? (
        <>
          <img
            {...pa('Image')}
            src={src}
            alt={content.ImageAlt ?? ''}
            fetchPriority="high"
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-blue-950/75" />
        </>
      ) : null}
      <div className="mx-auto w-full max-w-6xl">
        {breadcrumb}
        {content.Heading ? (
          <h1
            {...pa('Heading')}
            className="font-display text-4xl font-extrabold leading-tight sm:text-5xl min-[1440px]:text-6xl"
          >
            {content.Heading}
          </h1>
        ) : null}
        {content.Intro ? (
          <p {...pa('Intro')} className="mt-5 max-w-3xl text-lg leading-relaxed md:text-xl">
            {content.Intro}
          </p>
        ) : null}
        {hasCta ? (
          <a
            {...pa('Cta')}
            href={ctaHref(content.Cta)}
            target={content.Cta?.target ?? undefined}
            rel={content.Cta?.target === '_blank' ? 'noopener noreferrer' : undefined}
            className={`btn mt-8 ${dark ? 'btn-on-dark' : ''}`}
          >
            {ctaText || 'Learn more'}
          </a>
        ) : null}
      </div>
    </section>
  );
}