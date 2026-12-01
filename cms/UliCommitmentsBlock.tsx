import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { resolveImage } from './uliHelpers';
import UliImage from '../app/_components/UliImage';

/** [ULI] Commitment: one mission commitment row (bold lead word, copy, photo). */
export const UliCommitmentContentType = contentType({
  key: 'UliCommitment',
  baseType: '_component',
  displayName: '[ULI] Commitment',
  description: 'One mission commitment row: a bold lead word, copy and a photo.',
  properties: {
    LeadWord: {
      type: 'string',
      displayName: 'Lead word',
      description: 'Bold uppercase lead word, for example CONNECT.',
      isLocalized: true,
      sortOrder: 10,
    },
    Copy: {
      type: 'string',
      displayName: 'Copy',
      description: 'Text that continues after the lead word.',
      isLocalized: true,
      sortOrder: 20,
    },
    ImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Photo',
      description: 'Photo shown beside the text with a light-green offset frame, picked from the media library.',
      sortOrder: 30,
    },
    Image: {
      type: 'url',
      displayName: 'Photo URL (deprecated)',
      description: 'Deprecated: use the Photo media field. Still shown when the media field is empty.',
      sortOrder: 930,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Photo alt text',
      description: 'Alt text for the photo. Leave empty if decorative.',
      isLocalized: true,
      sortOrder: 40,
    },
  },
});

/** [ULI] Mission Commitments: banner heading over a photo, then alternating rows. */
export const UliCommitmentsBlockContentType = contentType({
  key: 'UliCommitmentsBlock',
  baseType: '_component',
  displayName: '[ULI] Mission Commitments',
  description: 'Banner heading over a photo, followed by alternating image-and-text rows.',
  // Array of components, so sectionEnabled only.
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Centered white heading over the banner photo.',
      isLocalized: true,
      sortOrder: 10,
    },
    BannerImageMedia: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Banner photo',
      description: 'Full-width dark banner photo behind the heading, picked from the media library.',
      sortOrder: 20,
    },
    BannerImage: {
      type: 'url',
      displayName: 'Banner photo URL (deprecated)',
      description: 'Deprecated: use the Banner photo media field above. Still shown when the media field is empty.',
      sortOrder: 920,
    },
    Rows: {
      type: 'array',
      displayName: 'Rows',
      description: 'Commitment rows. The image side alternates automatically.',
      items: { type: 'component', contentType: UliCommitmentContentType },
      sortOrder: 30,
    },
  },
});

type Props = { content: ContentProps<typeof UliCommitmentsBlockContentType> };

export default function UliCommitments({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const banner = resolveImage(content.BannerImageMedia, content.BannerImage);

  return (
    <section {...pa(block)}>
      <div className="relative isolate flex h-44 items-center justify-center overflow-hidden bg-blue-950 px-6 lg:h-60">
        {banner ? <UliImage image={banner} sizes="100vw" className="-z-20 object-cover" /> : null}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-blue-950/60" />
        <h2 {...pa('Heading')} className="uli-type-md text-center text-white">
          {content.Heading}
        </h2>
      </div>

      <ul {...pa('Rows')} className="mx-auto max-w-6xl px-6 py-6 lg:py-12">
        {(content.Rows ?? []).map((row, i) => {
          const image = resolveImage(row.ImageMedia, row.Image);
          const imageLeft = i % 2 === 0;
          return (
            <li
              key={`${row.LeadWord}-${i}`}
              className={`flex flex-col items-center gap-8 py-8 lg:gap-16 lg:py-10 ${
                imageLeft ? 'md:flex-row' : 'md:flex-row-reverse'
              }`}
            >
              <div className="relative isolate w-full md:w-1/2">
                <div aria-hidden="true" className="absolute -bottom-3 -left-3 -z-10 size-full bg-blue-100" />
                {image ? (
                  <div className="relative aspect-[3/2] w-full">
                    <UliImage
                      image={image}
                      alt={row.ImageAlt ?? ''}
                      sizes="(min-width: 768px) 560px, 100vw"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="aspect-[3/2] w-full bg-blue-50" />
                )}
              </div>
              <p className="text-2xl font-light leading-snug text-blue-800 md:w-1/2 lg:text-3xl">
                <strong className="font-bold uppercase">{row.LeadWord}</strong> {row.Copy}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
