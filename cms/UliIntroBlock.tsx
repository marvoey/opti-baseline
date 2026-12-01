import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';
import { UliLinkItemContentType } from './UliLinkItem';
import { linkAttrs, linkText, resolveImage } from './uliHelpers';
import { ArrowRightIcon } from '../app/_components/UliIcons';
import UliImage from '../app/_components/UliImage';

/**
 * [ULI] Page Intro with Images: small uppercase page title (the H1), intro
 * text, a short link list and two layered photos (About ULI).
 */
export const UliIntroBlockContentType = contentType({
  key: 'UliIntroBlock',
  baseType: '_component',
  displayName: '[ULI] Page Intro with Images',
  description: 'Page title tag, intro text, a short list of links and two layered photos.',
  // Array of components, so sectionEnabled only.
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    Title: {
      type: 'string',
      displayName: 'Title',
      description: 'Page title, rendered as the page H1 in a small uppercase tag style with a pale-olive rule.',
      isLocalized: true,
      sortOrder: 10,
    },
    Body: {
      type: 'richText',
      displayName: 'Body',
      description: 'Intro text.',
      isLocalized: true,
      sortOrder: 20,
    },
    Links: {
      type: 'array',
      displayName: 'Links',
      description: 'Short list of links under the text, for example the council links.',
      items: { type: 'component', contentType: UliLinkItemContentType },
      sortOrder: 30,
    },
    PrimaryImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Left photo',
      description: 'Left photo, square crop, picked from the media library.',
      sortOrder: 40,
    },
    PrimaryImage: {
      type: 'url',
      displayName: 'Left photo URL (deprecated)',
      description: 'Deprecated: use the Left photo media field. Still shown when the media field is empty.',
      sortOrder: 940,
    },
    PrimaryImageAlt: {
      type: 'string',
      displayName: 'Left photo alt text',
      description: 'Alt text for the left photo. Leave empty if decorative.',
      isLocalized: true,
      sortOrder: 50,
    },
    SecondaryImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Right photo',
      description: 'Right photo, horizontal crop, picked from the media library. It overlaps the left photo, with a sage-green offset block behind it.',
      sortOrder: 60,
    },
    SecondaryImage: {
      type: 'url',
      displayName: 'Right photo URL (deprecated)',
      description: 'Deprecated: use the Right photo media field. Still shown when the media field is empty.',
      sortOrder: 960,
    },
    SecondaryImageAlt: {
      type: 'string',
      displayName: 'Right photo alt text',
      description: 'Alt text for the right photo. Leave empty if decorative.',
      isLocalized: true,
      sortOrder: 70,
    },
  },
});

type Props = { content: ContentProps<typeof UliIntroBlockContentType> };

export default function UliIntro({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const links = content.Links ?? [];
  const primary = resolveImage(content.PrimaryImageMedia, content.PrimaryImage);
  const secondary = resolveImage(content.SecondaryImageMedia, content.SecondaryImage);

  return (
    <section {...pa(block)} className="px-6 py-12 lg:py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <h1
            {...pa('Title')}
            className="mb-8 inline-block border-b border-blue-200 pb-3 text-sm font-bold uppercase tracking-[0.7px] text-blue-800"
          >
            {content.Title}
          </h1>
          <div {...pa('Body')} className="prose prose-lg max-w-none prose-p:text-uli-slate prose-a:text-blue-800">
            <RichTextRenderer content={content.Body?.json} />
          </div>
          {links.length ? (
            <ul {...pa('Links')} className="mt-8 space-y-3">
              {links.map((item, i) => {
                const attrs = linkAttrs(item.Link);
                return (
                  <li key={`${attrs.href}-${i}`}>
                    <a
                      {...attrs}
                      className="inline-flex items-center gap-2 font-bold text-blue-800 transition-colors hover:text-blue-700"
                    >
                      {linkText(item.Link, attrs.href)}
                      <ArrowRightIcon className="size-4" />
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>

        {/* Two layered photos, the second over a sage-green offset block */}
        <div className="relative isolate mx-auto aspect-[10/9] w-full max-w-xl lg:max-w-none">
          {primary ? (
            <div className="absolute left-0 top-0 aspect-square w-[62%]">
              <UliImage
                image={primary}
                alt={content.PrimaryImageAlt ?? ''}
                sizes="(min-width: 1024px) 380px, 60vw"
                className="object-cover"
              />
            </div>
          ) : null}
          {secondary ? (
            <>
              <div
                aria-hidden="true"
                className="absolute -bottom-3.5 -right-3.5 -z-10 aspect-[1024/708] w-[64%] bg-blue-200"
              />
              <div className="absolute bottom-0 right-0 aspect-[1024/708] w-[64%]">
                <UliImage
                  image={secondary}
                  alt={content.SecondaryImageAlt ?? ''}
                  sizes="(min-width: 1024px) 400px, 64vw"
                  className="object-cover"
                />
              </div>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
