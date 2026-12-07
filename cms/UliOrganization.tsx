import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { linkAttrs, resolveImage } from './uliHelpers';
import UliImage from '../app/_components/UliImage';

/**
 * [ULI] Organization: a district or national council, sponsor or partner. Created
 * once as a SHARED item and referenced from reports (council, sponsors), so one
 * organization is linked everywhere it appears.
 */
export const UliOrganizationContentType = contentType({
  key: 'UliOrganization',
  baseType: '_component',
  displayName: '[ULI] Organization',
  description:
    'A council, sponsor or partner. Created once as a shared item and referenced from reports, events and pages.',
  properties: {
    Name: {
      type: 'string',
      displayName: 'Name',
      description: 'Organization name, for example "ULI Atlanta" or "PwC".',
      isRequired: true,
      sortOrder: 10,
    },
    OrganizationType: {
      type: 'string',
      displayName: 'Type',
      description: 'What the organization is to ULI.',
      isRequired: true,
      enum: [
        { value: 'Council', displayName: 'District or national council' },
        { value: 'ProductCouncil', displayName: 'Product council' },
        { value: 'Sponsor', displayName: 'Sponsor' },
        { value: 'Partner', displayName: 'Partner' },
      ],
      sortOrder: 20,
    },
    Region: {
      type: 'string',
      displayName: 'Region',
      description: 'ULI region the organization belongs to.',
      enum: [
        { value: 'Global', displayName: 'Global' },
        { value: 'Americas', displayName: 'Americas' },
        { value: 'AsiaPacific', displayName: 'Asia Pacific' },
        { value: 'Europe', displayName: 'Europe' },
      ],
      sortOrder: 30,
    },
    Logo: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Logo',
      description: 'Logo from the media library (optional).',
      sortOrder: 40,
    },
    Website: {
      type: 'link',
      displayName: 'Website',
      description: 'Link to the organization site or council page.',
      isLocalized: true,
      sortOrder: 50,
    },
  },
});

type Props = { content: ContentProps<typeof UliOrganizationContentType> };

const TYPE_LABEL: Record<string, string> = {
  Council: 'Council',
  ProductCouncil: 'Product council',
  Sponsor: 'Sponsor',
  Partner: 'Partner',
};

/** Standalone rendering (what an editor sees when previewing the shared item). */
export default function UliOrganization({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const logo = resolveImage(content.Logo);
  const site = linkAttrs(content.Website);
  return (
    <section {...pa(block)} className="mx-auto flex max-w-xl items-center gap-4 border border-uli-grey bg-white p-5">
      {logo ? (
        <div className="relative h-12 w-24 shrink-0">
          <UliImage image={logo} alt="" sizes="96px" className="object-contain" />
        </div>
      ) : null}
      <div>
        <p className="uli-badge inline-block">{TYPE_LABEL[content.OrganizationType ?? ''] ?? 'Organization'}</p>
        <p {...pa('Name')} className="mt-1 text-lg font-normal text-uli-charcoal">
          {site.href !== '#' ? <a {...site}>{content.Name}</a> : content.Name}
        </p>
      </div>
    </section>
  );
}
