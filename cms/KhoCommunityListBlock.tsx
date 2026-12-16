import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import KhoCommunityListClient, { type KhoCommunityCard } from '../app/_components/KhoCommunityListClient';
import { KHO_BACKGROUND_ENUM, bgClass, imageSrc, linkHref, type KhoImageRef, type KhoLink } from './khoShared';

/** One community card. Shared content, created by scripts/specs/kho-communities.json. */
export const KhoCommunityContentType = contentType({
  key: 'KhoCommunity',
  baseType: '_component',
  displayName: '[KHO] Community',
  description: 'One community shown as a card in the community list, with badges, photo, price, location and buttons.',
  mayContainTypes: [],
  properties: {
    Name: { type: 'string', displayName: 'Community name', description: 'Card title, rendered as a link to the community page.', isLocalized: true, sortOrder: 10 },
    ExploreLink: { type: 'link', displayName: 'Explore community link', description: 'Button that opens the community page.', isLocalized: true, sortOrder: 20 },
    RequestInfoLink: { type: 'link', displayName: 'Request info link', description: 'Button for the lead form. Use # until the form exists.', isLocalized: true, sortOrder: 30 },
    Image: { type: 'contentReference', displayName: 'Image', description: 'Card photo, 16:9.', allowedTypes: ['_image'], sortOrder: 40 },
    ImageAlt: { type: 'string', displayName: 'Image alt text', description: 'Alt text for the card photo. Falls back to the community name.', isLocalized: true, sortOrder: 50 },
    AiAltered: { type: 'boolean', displayName: 'AI-altered image', description: 'Show the AI-Altered tag on the photo.', sortOrder: 60 },
    PromoBadges: {
      type: 'array',
      displayName: 'Promo badges',
      description: 'Promo badge row above the photo.',
      sortOrder: 70,
      items: {
        type: 'string',
        enum: [
          { value: 'Promotion', displayName: 'Promotion' },
          { value: 'Reduced Pricing', displayName: 'Reduced Pricing' },
          { value: 'Special Financing', displayName: 'Special Financing' },
          { value: 'Coming Soon', displayName: 'Coming Soon' },
        ],
      },
    },
    StatusBadges: {
      type: 'array',
      displayName: 'Status badges',
      description: 'Status badge row under the photo. Also drives the status filter.',
      sortOrder: 80,
      items: {
        type: 'string',
        enum: [
          { value: 'Quick Move in Homes Available', displayName: 'Quick Move in Homes Available' },
          { value: 'Grand Opening & Model Opening', displayName: 'Grand Opening & Model Opening' },
          { value: 'Model Now Open', displayName: 'Model Now Open' },
          { value: 'New Phase Now Open', displayName: 'New Phase Now Open' },
          { value: 'Now Selling', displayName: 'Now Selling' },
          { value: 'Final Opportunities', displayName: 'Final Opportunities' },
          { value: 'Coming Soon', displayName: 'Coming Soon' },
        ],
      },
    },
    PriceText: { type: 'string', displayName: 'Price text', description: 'Display price text, for example Starting from the low $400s.', isLocalized: true, sortOrder: 90 },
    Price: { type: 'integer', displayName: 'Starting price (number)', description: 'Numeric starting price in USD. Used only by the price filter, never displayed.', sortOrder: 100 },
    Location: { type: 'string', displayName: 'Location', description: 'City and state shown in the location pill.', isLocalized: true, sortOrder: 110 },
    HomeType: { type: 'string', displayName: 'Home type', description: 'Home type pill, for example Single Family Homes.', isLocalized: true, sortOrder: 120 },
    MonthlyPayment: { type: 'string', displayName: 'Monthly payment line', description: 'Optional monthly payment line. Leave empty when the card has none.', isLocalized: true, sortOrder: 130 },
  },
});

export const KhoCommunityListBlockContentType = contentType({
  key: 'KhoCommunityListBlock',
  baseType: '_component',
  displayName: '[KHO] Community List',
  description: 'Market header (page h1), price and status filter bar, and a card grid of shared communities that filters in the browser.',
  // A block with an array property must be sectionEnabled only: the CMS rejects elementEnabled.
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    MarketHeading: { type: 'string', displayName: 'Market heading', description: 'Text before the market name. Renders as the page h1 together with the market name.', isLocalized: true, sortOrder: 10 },
    MarketName: { type: 'string', displayName: 'Market name', description: 'Market name shown as a pill inside the h1.', isLocalized: true, sortOrder: 20 },
    PriceRangeLabel: { type: 'string', displayName: 'Price range label', description: 'Button that opens the price filter.', isLocalized: true, sortOrder: 30 },
    MinPriceLabel: { type: 'string', displayName: 'Minimum price label', isLocalized: true, sortOrder: 40 },
    MaxPriceLabel: { type: 'string', displayName: 'Maximum price label', isLocalized: true, sortOrder: 50 },
    StatusFilterLabel: { type: 'string', displayName: 'Status filter label', description: 'Heading of the status checkboxes inside the All filters panel.', isLocalized: true, sortOrder: 60 },
    AllFiltersLabel: { type: 'string', displayName: 'All filters label', description: 'Button that opens the status filter panel.', isLocalized: true, sortOrder: 70 },
    ClearAllLabel: { type: 'string', displayName: 'Clear all label', description: 'Button that resets all filters.', isLocalized: true, sortOrder: 80 },
    ApplyFiltersLabel: { type: 'string', displayName: 'Apply filters label', description: 'Button that applies the entered filters.', isLocalized: true, sortOrder: 90 },
    Heading: { type: 'string', displayName: 'List heading', description: 'Heading above the cards, rendered as h2.', isLocalized: true, sortOrder: 100 },
    CountLabel: { type: 'string', displayName: 'Count label', description: 'Word after the number of matching communities, for example communities.', isLocalized: true, sortOrder: 110 },
    PriceNote: { type: 'string', displayName: 'Price note', description: 'Note shown under every card price.', isLocalized: true, sortOrder: 120 },
    AiAlteredLabel: { type: 'string', displayName: 'AI-altered tag text', description: 'Text of the tag on AI-altered photos.', isLocalized: true, sortOrder: 130 },
    Communities: {
      type: 'array',
      displayName: 'Communities',
      description: 'Shared community items, in card order.',
      sortOrder: 140,
      items: { type: 'content', allowedTypes: [KhoCommunityContentType] },
    },
    Background: { type: 'string', displayName: 'Background', description: 'Band colour behind the list. Default: White.', sortOrder: 150, enum: KHO_BACKGROUND_ENUM },
  },
});

/** Graph inlines the referenced community's fields into the list. */
type InlinedCommunity = {
  Name?: string | null;
  ExploreLink?: KhoLink;
  RequestInfoLink?: KhoLink;
  Image?: KhoImageRef;
  ImageAlt?: string | null;
  AiAltered?: boolean | null;
  PromoBadges?: (string | null)[] | null;
  StatusBadges?: (string | null)[] | null;
  PriceText?: string | null;
  Price?: number | null;
  Location?: string | null;
  HomeType?: string | null;
  MonthlyPayment?: string | null;
};

const strings = (list: (string | null)[] | null | undefined) => (list ?? []).filter((s): s is string => !!s);

type Props = { content: ContentProps<typeof KhoCommunityListBlockContentType> };

export default function KhoCommunityListBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const cards: KhoCommunityCard[] = ((content.Communities ?? []) as unknown as InlinedCommunity[])
    .filter((c): c is InlinedCommunity & { Name: string } => !!c?.Name)
    .map((c, i) => ({
      id: `${i}-${c.Name}`,
      name: c.Name,
      exploreHref: linkHref(c.ExploreLink),
      exploreText: c.ExploreLink?.text || 'Explore community',
      requestHref: linkHref(c.RequestInfoLink),
      requestText: c.RequestInfoLink?.text || 'Request info',
      image: imageSrc(c.Image),
      imageAlt: c.ImageAlt || c.Name,
      aiAltered: !!c.AiAltered,
      promo: strings(c.PromoBadges),
      status: strings(c.StatusBadges),
      priceText: c.PriceText || null,
      price: typeof c.Price === 'number' ? c.Price : null,
      location: c.Location || null,
      homeType: c.HomeType || null,
      monthly: c.MonthlyPayment || null,
    }));

  return (
    <section {...pa(block)} className={`w-full px-4 py-10 md:py-14 ${bgClass(content.Background)}`}>
      <div className="container mx-auto" {...pa('Communities')}>
        <KhoCommunityListClient
          cards={cards}
          labels={{
            marketHeading: content.MarketHeading || 'New construction homes in',
            marketName: content.MarketName || '',
            priceRange: content.PriceRangeLabel || 'Price Range',
            minPrice: content.MinPriceLabel || 'Minimum',
            maxPrice: content.MaxPriceLabel || 'Maximum',
            statusFilter: content.StatusFilterLabel || 'Status',
            allFilters: content.AllFiltersLabel || 'All filters',
            clearAll: content.ClearAllLabel || 'Clear all',
            applyFilters: content.ApplyFiltersLabel || 'Apply filters',
            heading: content.Heading || '',
            countLabel: content.CountLabel || 'communities',
            priceNote: content.PriceNote || '',
            aiAltered: content.AiAlteredLabel || 'AI-Altered',
          }}
        />
      </div>
    </section>
  );
}
