import { getClient } from '@optimizely/cms-sdk';

export type TaxonomyFilters = {
  productCategory?: string;
  makerAttribute?: string;
  recognition?: string;
  event?: string;
};

export type TaxonomyBlock = {
  _type: 'SFA_HeroBannerBlock' | 'SFA_TwoColumnSplitBlock' | 'SFA_DynamicCarouselBlock' | 'SFA_MetricCardBlock' | 'SFA_AlertCalloutBlock' | 'RichTextBlock';
  key: string;
  displayName: string;
  productCategory: string | null;
  makerAttribute: string | null;
  recognition: string | null;
  event: string | null;
};

/** Numeric codes like "101" or "302" — prevents injection via searchParams. */
function sanitize(val: string | undefined): string | undefined {
  return val && /^\d{1,3}$/.test(val) ? val : undefined;
}

function buildWhere(filters: TaxonomyFilters): string {
  const parts: string[] = [];
  const productCategory = sanitize(filters.productCategory);
  const makerAttribute  = sanitize(filters.makerAttribute);
  const recognition     = sanitize(filters.recognition);
  const event           = sanitize(filters.event);
  if (productCategory) parts.push(`ProductCategory: { eq: "${productCategory}" }`);
  if (makerAttribute)  parts.push(`MakerAttribute: { eq: "${makerAttribute}" }`);
  if (recognition)     parts.push(`Recognition: { eq: "${recognition}" }`);
  if (event)           parts.push(`Event: { eq: "${event}" }`);
  return parts.length ? `where: { ${parts.join(', ')} }, ` : '';
}

type RawMeta = { key?: string | null; displayName?: string | null } | null;
type RawItem = {
  _metadata?: RawMeta;
  ProductCategory?: string | null;
  MakerAttribute?: string | null;
  Recognition?: string | null;
  Event?: string | null;
  Heading?: string | null;
  Title?: string | null;
};
type QueryData = {
  SFA_HeroBannerBlock?:      { items?: (RawItem | null)[] | null } | null;
  SFA_TwoColumnSplitBlock?:  { items?: (RawItem | null)[] | null } | null;
  SFA_DynamicCarouselBlock?: { items?: (RawItem | null)[] | null } | null;
  SFA_MetricCardBlock?:      { items?: (RawItem | null)[] | null } | null;
  SFA_AlertCalloutBlock?:    { items?: (RawItem | null)[] | null } | null;
  RichTextBlock?:            { items?: (RawItem | null)[] | null } | null;
};

function mapItems(
  type: TaxonomyBlock['_type'],
  items: (RawItem | null)[] | null | undefined,
): TaxonomyBlock[] {
  return (items ?? []).flatMap((item) => {
    if (!item?._metadata?.key) return [];
    return [{
      _type: type,
      key: item._metadata.key,
      displayName: item._metadata.displayName ?? item.Heading ?? item.Title ?? item._metadata.key,
      productCategory: item.ProductCategory ?? null,
      makerAttribute:  item.MakerAttribute  ?? null,
      recognition:     item.Recognition     ?? null,
      event:           item.Event           ?? null,
    }];
  });
}

export async function fetchByTaxonomy(
  filters: TaxonomyFilters,
): Promise<{ results: TaxonomyBlock[]; error?: string }> {
  const where = buildWhere(filters);
  const limit = 'limit: 50';
  const args  = `${where}${limit}`;

  const query = `
    query FetchByTaxonomy {
      SFA_HeroBannerBlock(${args}) {
        items {
          _metadata { key displayName }
          Heading ProductCategory MakerAttribute Recognition Event
        }
      }
      SFA_TwoColumnSplitBlock(${args}) {
        items {
          _metadata { key displayName }
          ProductCategory MakerAttribute Recognition Event
        }
      }
      SFA_DynamicCarouselBlock(${args}) {
        items {
          _metadata { key displayName }
          ProductCategory MakerAttribute Recognition Event
        }
      }
      SFA_MetricCardBlock(${args}) {
        items {
          _metadata { key displayName }
          ProductCategory MakerAttribute Recognition Event
        }
      }
      SFA_AlertCalloutBlock(${args}) {
        items {
          _metadata { key displayName }
          ProductCategory MakerAttribute Recognition Event
        }
      }
      RichTextBlock(${args}) {
        items {
          _metadata { key displayName }
          ProductCategory MakerAttribute Recognition Event
        }
      }
    }
  `;

  try {
    const data = (await getClient().request(query, {})) as QueryData;
    const seen = new Set<string>();
    const results = [
      ...mapItems('SFA_HeroBannerBlock',      data.SFA_HeroBannerBlock?.items),
      ...mapItems('SFA_TwoColumnSplitBlock',  data.SFA_TwoColumnSplitBlock?.items),
      ...mapItems('SFA_DynamicCarouselBlock', data.SFA_DynamicCarouselBlock?.items),
      ...mapItems('SFA_MetricCardBlock',      data.SFA_MetricCardBlock?.items),
      ...mapItems('SFA_AlertCalloutBlock',    data.SFA_AlertCalloutBlock?.items),
      ...mapItems('RichTextBlock',            data.RichTextBlock?.items),
    ].filter(b => {
      if (seen.has(b.key)) return false;
      seen.add(b.key);
      return true;
    });
    return { results };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { results: [], error: message };
  }
}
