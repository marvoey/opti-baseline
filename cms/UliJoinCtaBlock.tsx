import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { linkAttrs, linkText, resolveImage } from './uliHelpers';
import { ArrowRightIcon } from '../app/_components/UliIcons';
import UliImage from '../app/_components/UliImage';

/**
 * [ULI] Join CTA: the membership call to action. Two variants:
 *  - button: a centered solid green "Join ULI Today" button (Home, under the stats)
 *  - banner: a full-width dark photo band with heading, text and an uppercase link (About)
 */
export const UliJoinCtaBlockContentType = contentType({
  key: 'UliJoinCtaBlock',
  baseType: '_component',
  displayName: '[ULI] Join CTA',
  description:
    'Membership call to action: a centered green Join button, or a full-width photo banner with heading, text and link.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  properties: {
    Variant: {
      type: 'string',
      displayName: 'Variant',
      description:
        'Button: only a centered solid green button. Banner: dark photo band with heading, text and an uppercase link.',
      enum: [
        { value: 'button', displayName: 'Green button' },
        { value: 'banner', displayName: 'Photo banner' },
      ],
      sortOrder: 10,
    },
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Banner heading (banner variant only).',
      isLocalized: true,
      sortOrder: 20,
    },
    Body: {
      type: 'string',
      displayName: 'Body',
      description: 'Banner supporting sentence (banner variant only).',
      isLocalized: true,
      sortOrder: 30,
    },
    Cta: {
      type: 'link',
      displayName: 'Join link',
      description: 'The Join link. Shown as a button or as an uppercase text link with an arrow.',
      isLocalized: true,
      sortOrder: 40,
    },
    BackgroundImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Background photo',
      description: 'Full-width dark background photo (banner variant only), picked from the media library.',
      sortOrder: 50,
    },
    BackgroundImage: {
      type: 'url',
      displayName: 'Background photo URL (deprecated)',
      description: 'Deprecated: use the Background photo media field. Still shown when the media field is empty.',
      sortOrder: 950,
    },
  },
});

type Props = { content: ContentProps<typeof UliJoinCtaBlockContentType> };

export default function UliJoinCta({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const cta = linkAttrs(content.Cta);
  const label = linkText(content.Cta, 'Join ULI');

  if (content.Variant === 'banner') {
    const bg = resolveImage(content.BackgroundImageMedia, content.BackgroundImage);
    return (
      <section {...pa(block)} className="relative isolate overflow-hidden bg-blue-950 text-white">
        {bg ? <UliImage image={bg} sizes="100vw" className="-z-20 object-cover grayscale" /> : null}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-blue-950/75" />
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 py-20 text-center lg:py-28">
          <h2 {...pa('Heading')} className="uli-type-md text-white">
            {content.Heading}
          </h2>
          {content.Body ? (
            <p {...pa('Body')} className="max-w-3xl text-lg font-light leading-relaxed text-white/90 lg:text-xl">
              {content.Body}
            </p>
          ) : null}
          <a
            {...cta}
            className="inline-flex items-center gap-2 text-sm font-medium uppercase tracking-[0.1em] text-white transition-colors hover:text-blue-200"
          >
            {label}
            <ArrowRightIcon className="size-4" />
          </a>
        </div>
      </section>
    );
  }

  // button (default)
  return (
    <section {...pa(block)} className="px-4 pb-12 pt-2 text-center lg:pb-16">
      <a {...cta} className="uli-btn bg-blue-800 text-white hover:bg-blue-700">
        {label}
      </a>
    </section>
  );
}
