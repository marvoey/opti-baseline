import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { resolveImage } from './uliHelpers';
import UliImage from '../app/_components/UliImage';

/**
 * [ULI] Person: an author, speaker or staff member. Created once as a SHARED item
 * (folder "ULI Research (demo)") and referenced from reports, so a bio or photo
 * changes in one place. In production these could be synced from NetForum.
 */
export const UliPersonContentType = contentType({
  key: 'UliPerson',
  baseType: '_component',
  displayName: '[ULI] Person',
  description:
    'An author, speaker or staff member. Created once as a shared item and referenced from reports and events, so a bio or photo is updated in one place.',
  properties: {
    FullName: {
      type: 'string',
      displayName: 'Full name',
      description: 'First and last name as it should appear in bylines.',
      isRequired: true,
      sortOrder: 10,
    },
    JobTitle: {
      type: 'string',
      displayName: 'Job title',
      description: 'Role shown under the name, for example "Senior Research Fellow".',
      isLocalized: true,
      sortOrder: 20,
    },
    Company: {
      type: 'string',
      displayName: 'Company',
      description: 'Employer shown with the job title.',
      sortOrder: 30,
    },
    Photo: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Photo',
      description: 'Square headshot from the media library.',
      sortOrder: 40,
    },
    Bio: {
      type: 'richText',
      displayName: 'Short bio',
      description: 'Two or three sentences.',
      isLocalized: true,
      sortOrder: 50,
    },
  },
});

type Props = { content: ContentProps<typeof UliPersonContentType> };

/** Standalone rendering (what an editor sees when previewing the shared item). */
export default function UliPerson({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const photo = resolveImage(content.Photo);
  return (
    <section {...pa(block)} className="mx-auto flex max-w-xl items-center gap-4 border border-uli-grey bg-white p-5">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-full bg-uli-green-pale">
        {photo ? <UliImage image={photo} alt="" sizes="64px" className="object-cover" /> : null}
      </div>
      <div>
        <p {...pa('FullName')} className="text-lg font-normal text-uli-charcoal">
          {content.FullName}
        </p>
        <p className="text-sm text-uli-slate">
          <span {...pa('JobTitle')}>{content.JobTitle}</span>
          {content.Company ? <span {...pa('Company')}>, {content.Company}</span> : null}
        </p>
      </div>
    </section>
  );
}
