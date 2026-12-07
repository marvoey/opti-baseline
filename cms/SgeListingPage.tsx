import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComposition, getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { ComponentWrapper } from './wrappers';
import { sgeBackground } from './sgeUi';
import SgeChildPages from '../app/_components/SgeChildPages';

/**
 * [SGE] Listing Page: a section landing page (Dining, Resort, Casino ...) whose list of
 * pages builds itself from the pages placed under it in the CMS tree.
 *
 * It is an experience, so editors still build the rest of the page in Visual Builder
 * (hero, intro, promos ...) and the generated card list sits after those blocks (or
 * before them, see "List position"). Each card comes from the child page itself: its
 * name, its Meta Description, an image found on it (OG image, then the first Media +
 * Text image, then the hero) and its URL. Adding, renaming, reordering or unpublishing a
 * child page changes the list, with no list to maintain by hand.
 *
 * On the public site the list shows published pages only. In the CMS (Visual Builder
 * edit and preview) it shows the latest saved version of every child page: drafts,
 * never-published pages and expired pages included, marked with Draft / Expired badges.
 *
 * Data: one Graph query by parent key (lib/childPages.ts), rendered by
 * app/_components/SgeChildPages.tsx.
 */
export const SgeListingPageContentType = contentType({
  key: 'SgeListingPage',
  baseType: '_experience',
  displayName: '[SGE] Listing Page',
  description: 'A landing page that lists the pages under it automatically, as cards. Add blocks around the list in Visual Builder.',
  mayContainTypes: ['*'],
  properties: {
    HideFromMenu: {
      type: 'boolean',
      displayName: 'Hide from menu',
      description:
        'Tick to leave this page, and the pages under it, out of the main menu. The page stays published and can still be opened by its address.',
      sortOrder: 5,
    },
    ListHeading: {
      type: 'string',
      displayName: 'List heading',
      description: 'Title above the generated page list, for example Restaurants & Bars. Leave empty for no title.',
      isLocalized: true,
      sortOrder: 10,
    },
    ListIntro: {
      type: 'string',
      displayName: 'List intro line',
      description: 'A short line under the list heading.',
      isLocalized: true,
      sortOrder: 20,
    },
    ListPosition: {
      type: 'string',
      displayName: 'List position',
      description: 'Show the page list after the Visual Builder blocks or before them. Default: After the blocks.',
      sortOrder: 30,
      enum: [
        { value: 'after', displayName: 'After the blocks' },
        { value: 'before', displayName: 'Before the blocks' },
      ],
    },
    SortBy: {
      type: 'string',
      displayName: 'Sort pages by',
      description: 'CMS tree order follows the order of the pages in the content tree (drag to reorder). Default: CMS tree order.',
      sortOrder: 40,
      enum: [
        { value: 'tree', displayName: 'CMS tree order' },
        { value: 'name', displayName: 'Name (A\u2013Z)' },
        { value: 'newest', displayName: 'Newest first' },
      ],
    },
    MaxItems: {
      type: 'integer',
      displayName: 'Maximum pages',
      description: 'Show at most this many pages. Leave empty to show them all.',
      sortOrder: 50,
    },
    Columns: {
      type: 'string',
      displayName: 'Cards per row',
      description: 'How many cards sit side by side on a wide screen. Phones always show one. Default: 3.',
      sortOrder: 60,
      enum: [
        { value: '2', displayName: '2' },
        { value: '3', displayName: '3' },
        { value: '4', displayName: '4' },
      ],
    },
    CardButtonLabel: {
      type: 'string',
      displayName: 'Card button label',
      description: 'Text of the button on every card. Default: Learn More.',
      isLocalized: true,
      sortOrder: 70,
    },
    ...sgeBackground(80, 'mist'),
    MetaTitle: {
      type: 'string',
      displayName: 'Meta Title',
      description: 'Browser tab / SEO title. Falls back to the page name.',
      isLocalized: true,
      sortOrder: 900,
    },
    MetaDescription: {
      type: 'string',
      displayName: 'Meta Description',
      description: 'Summary for search results. Also the card text when this page is listed on another listing page.',
      isLocalized: true,
      sortOrder: 910,
    },
    OgImageUrl: {
      type: 'url',
      displayName: 'OG / Social Image URL',
      description: 'Social share image. Also the card image when this page is listed on another listing page.',
      sortOrder: 920,
    },
  },
});

type Props = { content: ContentProps<typeof SgeListingPageContentType> };
type Meta = { _metadata?: { key?: string | null; locale?: string | null } | null };
/**
 * In a CMS preview (app/preview, via getPreviewContent) the SDK decorates the content with
 * the request's preview token; getPreviewUtils reads the same field. It is absent on the
 * public route, so it doubles as the "show drafts" switch.
 */
type PreviewContext = { __context?: { preview_token?: string | null } | null };

export default function SgeListingPage({ content }: Props) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { pa } = getPreviewUtils(content as any);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const nodes = ((content as any).composition?.nodes ?? []) as any[];
  const meta = (content as Meta)._metadata;
  const previewToken = (content as PreviewContext).__context?.preview_token || undefined;
  const headingAttrs = pa('ListHeading');
  // pa() only returns attributes inside the CMS editor: use that to show the empty-list hint there.
  const editing = Object.keys(headingAttrs).length > 0;

  const list = (
    <SgeChildPages
      parentKey={meta?.key ?? ''}
      locale={meta?.locale ?? undefined}
      heading={content.ListHeading}
      intro={content.ListIntro}
      columns={content.Columns}
      sortBy={content.SortBy}
      maxItems={content.MaxItems}
      buttonLabel={content.CardButtonLabel}
      background={content.Background}
      editing={editing}
      previewToken={previewToken}
      headingAttrs={headingAttrs}
      introAttrs={pa('ListIntro')}
    />
  );
  const before = content.ListPosition === 'before';

  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <main {...pa(content as any)}>
      {before ? list : null}
      {nodes.length ? <OptimizelyComposition nodes={nodes} ComponentWrapper={ComponentWrapper} /> : null}
      {before ? null : list}
    </main>
  );
}
