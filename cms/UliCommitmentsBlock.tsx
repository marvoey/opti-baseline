import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { imageOf } from './uliHelpers';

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
    Image: {
      type: 'url',
      displayName: 'Photo',
      description: 'Photo shown beside the text with a light-green offset frame.',
      sortOrder: 30,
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
    BannerImage: {
      type: 'url',
      displayName: 'Banner photo',
      description: 'Full-width dark banner photo behind the heading.',
      sortOrder: 20,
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
  const banner = imageOf(content.BannerImage);

  return (
    <section {...pa(block)}>
      <div className="relative isolate flex h-44 items-center justify-center overflow-hidden bg-blue-950 px-6 lg:h-60">
        {banner ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={banner} alt="" loading="lazy" className="absolute inset-0 -z-20 size-full object-cover" />
        ) : null}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-blue-950/60" />
        <h2 {...pa('Heading')} className="uli-type-md text-center text-white">
          {content.Heading}
        </h2>
      </div>

      <ul {...pa('Rows')} className="mx-auto max-w-6xl px-6 py-6 lg:py-12">
        {(content.Rows ?? []).map((row, i) => {
          const image = imageOf(row.Image);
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
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={image}
                    alt={row.ImageAlt ?? ''}
                    loading="lazy"
                    className="aspect-[3/2] w-full object-cover"
                  />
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
