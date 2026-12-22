import type { Metadata } from 'next';
import { OptimizelyComponent, withAppContext } from '@optimizely/cms-sdk/react/server';
import { notFound } from 'next/navigation';
import { localeFromSegment } from '@/lib/locales';
import { resolveSite } from '@/lib/site';
import { getPage } from '@/lib/cms/content';
import { siteConfig } from '@/lib/siteConfig';
import { ogLocale, parseRobots, safeUrl, type UrlValue } from '@/lib/seo';
import HomePageFallback from '@/app/_components/HomePageFallback';

type Props = {
  params: Promise<{ locale: string; slug?: string[] }>;
};

/**
 * The route's locale, slug and CMS page. getPage is cached per request, so generateMetadata and the
 * page body share one Graph lookup. An unknown locale segment (a path proxy.ts skips, such as
 * /preview-2) has no locale and no page.
 */
async function loadRoute(params: Props['params']) {
  const { locale: segment, slug = [] } = await params;
  const locale = localeFromSegment(segment);
  const content = locale ? await getPage(await resolveSite(), locale, slug) : null;
  return { locale, slug, content };
}

type PageSeo = {
  MetaTitle?: string;
  MetaDescription?: string;
  Keywords?: string;
  CanonicalUrl?: UrlValue;
  RobotsDirectives?: string;
  OgImageUrl?: UrlValue;
  _metadata?: { displayName?: string };
};

/**
 * Per-page SEO and social-preview tags from the CMS (MetaTitle, MetaDescription, Keywords,
 * CanonicalUrl, RobotsDirectives, OgImageUrl), falling back to the brand defaults in siteConfig.
 * The root layout supplies metadataBase, so relative paths below become absolute URLs.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug, content } = await loadRoute(params);
  if (!locale) return {};
  const item = content as PageSeo | null;

  const pageTitle = item?.MetaTitle || item?._metadata?.displayName;
  const title = pageTitle && pageTitle !== siteConfig.name ? `${pageTitle} | ${siteConfig.name}` : siteConfig.title;
  const description = item?.MetaDescription?.trim() || siteConfig.description;

  // A page-specific image has unknown dimensions, so only the brand default carries width/height.
  const customImage = safeUrl(item?.OgImageUrl);
  const image = customImage ? { url: customImage, alt: pageTitle || siteConfig.name } : siteConfig.ogImage;

  const prefix = locale.routeSegment ? `/${locale.routeSegment}` : '';
  const path = `${prefix}/${slug.join('/')}${slug.length ? '/' : ''}`;
  const canonical = safeUrl(item?.CanonicalUrl) || path;

  return {
    title,
    description,
    keywords: item?.Keywords?.trim() || undefined,
    robots: parseRobots(item?.RobotsDirectives),
    alternates: { canonical },
    openGraph: {
      type: 'website',
      siteName: siteConfig.name,
      locale: ogLocale(locale.key),
      title,
      description,
      url: canonical,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      site: siteConfig.twitterSite || undefined,
      title,
      description,
      images: [image.url],
    },
  };
}

/**
 * Catch-all for CMS-managed content. `proxy.ts` rewrites clean URLs (/vb-demo)
 * into the locale-prefixed internal route (/en/vb-demo) so `locale` is populated
 * and the Graph path matches what the CMS indexed.
 */
async function Page({ params }: Props) {
  const { locale, slug, content } = await loadRoute(params);
  if (!locale) notFound();

  if (!content) {
    if (slug.length === 0) return <HomePageFallback />;
    notFound();
  }

  return <OptimizelyComponent content={content} />;
}

export default withAppContext(Page);
