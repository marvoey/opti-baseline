import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { backgroundClass } from './logShared';
import LogStoryListingClient, { type ListingLabels } from '../app/_components/LogStoryListingClient';
import type { StoryCard } from '../lib/logStories';

export const LogStoryListingBlockContentType = contentType({
  key: 'LogStoryListingBlock',
  baseType: '_component',
  displayName: '[LOG] Story Listing',
  description:
    'Customer stories listing: keyword search, Brand and Related Topics filters with counts, result cards and page buttons. It lists every published story page below the page it sits on.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  mayContainTypes: [],
  properties: {
    FiltersTitle: { type: 'string', displayName: 'Filters title', description: 'Default: Filter Results.', isLocalized: true, sortOrder: 10 },
    SearchLabel: { type: 'string', displayName: 'Search label', description: 'Default: Search Customer Stories.', isLocalized: true, sortOrder: 20 },
    SearchPlaceholder: { type: 'string', displayName: 'Search placeholder', description: 'Default: Keyword.', isLocalized: true, sortOrder: 30 },
    BrandLabel: { type: 'string', displayName: 'Brand filter title', description: 'Default: Brand.', isLocalized: true, sortOrder: 40 },
    TopicLabel: { type: 'string', displayName: 'Topics filter title', description: 'Default: Related Topics.', isLocalized: true, sortOrder: 50 },
    FilterToggleLabel: {
      type: 'string',
      displayName: 'Filter button label (small screens)',
      description: 'Default: Filters & Search.',
      isLocalized: true,
      sortOrder: 60,
    },
    NoResultsText: {
      type: 'string',
      displayName: 'No results text',
      description: 'Shown when nothing matches. Default: No stories match your search.',
      isLocalized: true,
      sortOrder: 70,
    },
    PageSize: { type: 'integer', displayName: 'Stories per page', description: 'Default: 12.', sortOrder: 80 },
    Background: {
      type: 'string',
      displayName: 'Background',
      description: 'Colour behind the block. Default: grey.',
      sortOrder: 90,
      enum: [
        { value: 'grey', displayName: 'Grey' },
        { value: 'white', displayName: 'White' },
      ],
    },
  },
});

export type LogStoryListingContent = ContentProps<typeof LogStoryListingBlockContentType>;

/** Renders the listing for stories loaded by app/_components/LogStoryListingWithData (which needs next/*). */
export default function LogStoryListing({ content, stories = [] }: { content: LogStoryListingContent; stories?: StoryCard[] }) {
  const labels: ListingLabels = {
    filtersTitle: content.FiltersTitle || 'Filter Results',
    searchLabel: content.SearchLabel || 'Search Customer Stories',
    searchPlaceholder: content.SearchPlaceholder || 'Keyword',
    brand: content.BrandLabel || 'Brand',
    topic: content.TopicLabel || 'Related Topics',
    toggle: content.FilterToggleLabel || 'Filters & Search',
    noResults: content.NoResultsText || 'No stories match your search.',
  };
  const pageSize = content.PageSize && content.PageSize > 0 ? content.PageSize : 12;
  return (
    <section className={`w-full px-4 py-12 md:py-16 ${backgroundClass(content.Background, 'grey')}`}>
      <div className="mx-auto max-w-6xl">
        <LogStoryListingClient stories={stories} labels={labels} pageSize={pageSize} />
      </div>
    </section>
  );
}
