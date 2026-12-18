import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComposition, getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { ComponentWrapper } from './wrappers';

/**
 * BlankExperience — the Visual Builder experience (`_experience`).
 *
 * Defined here (rather than using the SDK's built-in `BlankExperienceContentType`,
 * which has no properties) so it mirrors the type as it exists in the CMS. The
 * SDK only requests properties that are in its registry, so without these the SEO /
 * AEO fields below would never be fetched from Graph for an experience.
 *
 * Keep this in sync with the CMS (`npm run cms:align`). Property keys, groups and
 * sort orders are copied from the live type; `ogimage` is lowercase in the CMS.
 */
export const BlankExperienceContentType = contentType({
  key: 'BlankExperience',
  baseType: '_experience',
  displayName: 'Blank Experience',
  mayContainTypes: ['*'],
  properties: {
    ogimage: {
      type: 'contentReference',
      displayName: 'OG:Image',
      allowedTypes: [],
      restrictedTypes: [],
      group: 'Content',
      sortOrder: 0,
    },
    HideFromMenu: {
      type: 'boolean',
      displayName: 'Hide from menu',
      description:
        'Tick to leave this page, and the pages under it, out of the main menu. The page stays published and can still be opened by its address.',
      group: 'Settings',
      sortOrder: 4,
    },
    MetaTitle: {
      type: 'string',
      displayName: 'Meta Title',
      description: 'Browser tab / SEO title. Falls back to the site name when empty.',
      isLocalized: true,
      group: 'Settings',
      sortOrder: 5,
    },
    MetaDescription: {
      type: 'string',
      displayName: 'Meta Description',
      description: 'Summary shown in search results and AI answer engines (150–160 chars recommended).',
      isLocalized: true,
      group: 'Settings',
      sortOrder: 6,
    },
    Keywords: {
      type: 'string',
      displayName: 'Keywords',
      description: 'Comma-separated keywords for the keywords meta tag.',
      isLocalized: true,
      group: 'Settings',
      sortOrder: 7,
    },
    CanonicalUrl: {
      type: 'url',
      displayName: 'Canonical URL',
      description: 'Override the canonical URL to prevent duplicate content issues.',
      group: 'Settings',
      sortOrder: 8,
    },
    RobotsDirectives: {
      type: 'string',
      displayName: 'Robots Directives',
      description: 'Controls crawler indexing. Examples: "noindex", "noindex, nofollow".',
      group: 'Settings',
      sortOrder: 9,
    },
    OgImageUrl: {
      type: 'url',
      displayName: 'OG / Social Image URL',
      description: 'Image shown when the page is shared on social media or in AI previews (1200×630px recommended).',
      group: 'Settings',
      sortOrder: 10,
    },
    FaqItems: {
      type: 'json',
      displayName: 'FAQ Items (AEO)',
      description: 'JSON array of {"Question":"…","Answer":"…"} pairs — rendered as FAQPage structured data for AI/answer engines.',
      isLocalized: true,
      group: 'Settings',
      sortOrder: 40,
    },
    HowToName: {
      type: 'string',
      displayName: 'HowTo Name (AEO)',
      description: 'Headline for the HowTo schema block, e.g. "How to find pages with missing metadata".',
      isLocalized: true,
      group: 'Settings',
      sortOrder: 50,
    },
    HowToDescription: {
      type: 'string',
      displayName: 'HowTo Description (AEO)',
      description: 'Short description of the HowTo process for structured data.',
      isLocalized: true,
      group: 'Settings',
      sortOrder: 51,
    },
    HowToSteps: {
      type: 'json',
      displayName: 'HowTo Steps (AEO)',
      description: 'JSON array of {"name":"…","text":"…","url":"…"} steps — rendered as HowTo structured data.',
      isLocalized: true,
      group: 'Settings',
      sortOrder: 52,
    },
    Author: {
      type: 'string',
      displayName: 'Author',
      description: 'Content author name — used in Article structured data for E-E-A-T trust signals.',
      group: 'Settings',
      sortOrder: 60,
    },
    DatePublished: {
      type: 'dateTime',
      displayName: 'Date Published',
      description: 'Original publish date — signals content freshness to AI crawlers and search engines.',
      group: 'Settings',
      sortOrder: 61,
    },
    DateModified: {
      type: 'dateTime',
      displayName: 'Date Modified',
      description: 'Last modified date — keeps E-E-A-T trust signals current.',
      group: 'Settings',
      sortOrder: 62,
    },
    SpeakableSelectors: {
      type: 'string',
      displayName: 'Speakable CSS Selectors (AEO)',
      description: 'Comma-separated CSS selectors marking content readable aloud by voice assistants and AI overviews.',
      group: 'Settings',
      sortOrder: 70,
    },
  },
});

type Props = {
  content: ContentProps<typeof BlankExperienceContentType>;
};

export default function BlankExperience({ content }: Props) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { pa } = getPreviewUtils(content as any);
  const nodes = content.composition?.nodes ?? [];

  if (nodes.length === 0) {
    return (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      <main {...pa(content as any)} className="w-full border border-dashed border-gray-300 rounded-lg p-12 text-center">
        <p className="text-sm font-medium text-gray-500">This experience is empty</p>
        <p className="mt-1 text-sm text-gray-400">
          Add a section to start building the layout.
        </p>
        <dl className="mt-6 grid gap-4 text-left sm:grid-cols-3 max-w-2xl mx-auto">
          <div>
            <dt className="text-sm font-medium text-gray-500">Section</dt>
            <dd className="mt-1 text-sm text-gray-400">
              A horizontal band of the page, such as a hero or a feature grid. Sections stack top to bottom to form the layout.
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Row</dt>
            <dd className="mt-1 text-sm text-gray-400">
              Splits a section into one or more horizontal strips. Add multiple rows to stack content within a section.
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Column</dt>
            <dd className="mt-1 text-sm text-gray-400">
              Splits a row into side-by-side slots. Elements like Rich Text are dropped into columns.
            </dd>
          </div>
        </dl>
      </main>
    );
  }

  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <main {...pa(content as any)}>
      <OptimizelyComposition nodes={nodes} ComponentWrapper={ComponentWrapper} />
    </main>
  );
}
