import { cache } from 'react';
import type { Metadata } from 'next';
import { getClient } from '@optimizely/cms-sdk';
import { OptimizelyComponent, setContext, withAppContext } from '@optimizely/cms-sdk/react/server';
import { notFound } from 'next/navigation';
import { DEFAULT_LOCALE, LOCALES } from '@/lib/locales';
import { siteOrigin } from '@/lib/siteHost';
import { siteConfig } from '@/lib/siteConfig';
import { ogLocale, parseRobots, safeUrl, type UrlValue } from '@/lib/seo';
import HomePageFallback from '@/app/_components/HomePageFallback';

type Props = {
  params: Promise<{ locale: string; slug?: string[] }>;
};

/**
 * Resolve a CMS page for the given locale + slug, scoped to this site's host.
 * Wrapped in React.cache so generateMetadata and the page body share ONE Graph
 * round-trip per request instead of fetching twice.
 *
 * The default-locale URL is indexed clean (no locale prefix) once a hostname is
 * configured, e.g. "/vb-demo/". Non-default locales keep their route segment in
 * `url.default` (e.g. "/fr/vb-demo/"), so we fold it back into the Graph path
 * and fall back across the prefixed/clean forms.
 */
const loadContent = cache(async (locale: string, slug: string[]) => {
  const cleanPath = slug.length ? `/${slug.join('/')}/` : '/';
  const isDefault = locale === DEFAULT_LOCALE;
  const prefixedPath = `/${locale}${cleanPath}`;
  const path = isDefault ? cleanPath : prefixedPath;

  const client = getClient();
  // Scope to this site's hostname so a shared root path ("/") resolves to THIS
  // site's page rather than another site indexed at the same path.
  const host = await siteOrigin();
  let content = await client.getContentByPath(path, { host, resolveTaxonomy: true });

  if (!content?.[0]) {
    // Default locale: content under the site start page is indexed clean
    // ("/vb-demo/"), but content elsewhere keeps the locale prefix
    // ("/en/vb-demo/") — try the prefixed form before giving up.
    // Non-default locale: fall back to the default-locale version when this page
    // hasn't been translated/published yet (so it renders instead of 404ing).
    content = await client.getContentByPath(isDefault ? prefixedPath : cleanPath, { host, resolveTaxonomy: true });
  }
  return content?.[0];
});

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
  const { locale, slug = [] } = await params;
  const item = (await loadContent(locale, slug)) as PageSeo | undefined;

  const pageTitle = item?.MetaTitle || item?._metadata?.displayName;
  const title = pageTitle && pageTitle !== siteConfig.name ? `${pageTitle} | ${siteConfig.name}` : siteConfig.title;
  const description = item?.MetaDescription?.trim() || siteConfig.description;

  // A page-specific image has unknown dimensions, so only the brand default carries width/height.
  const customImage = safeUrl(item?.OgImageUrl);
  const image = customImage ? { url: customImage, alt: pageTitle || siteConfig.name } : siteConfig.ogImage;

  const prefix = locale === DEFAULT_LOCALE ? '' : `/${locale}`;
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
      // The route's `locale` is the URL segment (empty-prefix default = DEFAULT_LOCALE); map it back to its BCP-47 key.
      locale: ogLocale(LOCALES.find((l) => l.routeSegment === locale || l.key === locale)?.key ?? locale),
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
  const { locale, slug = [] } = await params;
  const content = await loadContent(locale, slug);

  if (!content) {
    if (slug.length === 0) return <HomePageFallback />;
    notFound();
  }

  // Blocks that depend on the page they sit on (UliChildPageListBlock) read it from here.
  setContext({ currentContent: content });
  return <OptimizelyComponent content={content} />;
}

export default withAppContext(Page);
