import { Suspense } from 'react';
import type { Metadata } from 'next';
import { OptimizelyComponent, withAppContext } from '@optimizely/cms-sdk/react/server';
import { notFound } from 'next/navigation';
import { DEFAULT_LOCALE, LOCALES, localeFromSegment } from '@/lib/locales';
import { t } from '@/lib/i18n/t';
import { resolveSite } from '@/lib/site';
import { getPage, getPageVersions } from '@/lib/cms/content';
import { personalizePage } from '@/lib/fx/pageVariation';
import { canonicalPath, pageAlternates } from '@/lib/languageUrls';
import { siteConfigFor } from '@/lib/siteConfig';
import { ogLocale, parseRobots, safeUrl, type UrlValue } from '@/lib/seo';
import HomePageFallback from '@/app/_components/HomePageFallback';
import NotFoundContent from '@/app/_components/NotFoundContent';

type Props = {
  params: Promise<{ locale: string; slug?: string[] }>;
};

/**
 * The route's locale, slug and CMS page. getPage is cached per request, so generateMetadata and the
 * page body share one Graph lookup. An unknown locale segment (a path proxy.ts skips, such as
 * /preview-2) has no locale and no page.
 *
 * personalizePage swaps in the CMS variation Feature Experimentation picks for this visitor, when FX is
 * on and the page has variations (lib/fx/pageVariation.ts). Its decision is cached per request too, so
 * the metadata and the body always show the same variation.
 */
async function loadRoute(params: Props['params']) {
  const { locale: segment, slug = [] } = await params;
  const locale = localeFromSegment(segment);
  const content = locale ? await personalizePage(await getPage(await resolveSite(), locale, slug)) : null;
  return { locale, slug, content };
}

type PageSeo = {
  MetaTitle?: string;
  MetaDescription?: string;
  Keywords?: string;
  CanonicalUrl?: UrlValue;
  RobotsDirectives?: string;
  OgImageUrl?: UrlValue;
  _metadata?: { key?: string | null; locale?: string | null; displayName?: string };
};

/**
 * Per-page SEO and social-preview tags from the CMS (MetaTitle, MetaDescription, Keywords,
 * CanonicalUrl, RobotsDirectives, OgImageUrl), falling back to the brand defaults in site.config.ts
 * (in the page's language).
 * The root layout supplies metadataBase, so relative paths below become absolute URLs.
 *
 * A page that exists in more than one language also gets <link rel="alternate" hreflang> tags to
 * each version (and x-default), the same links the sitemap lists. See pageAlternates.
 *
 * A language with no translation yet serves the default-language page at its own URL (/sv/about/);
 * that page names the default-language URL (/about/) as its canonical and carries no hreflang.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug, content } = await loadRoute(params);
  const siteConfig = siteConfigFor(locale?.key ?? DEFAULT_LOCALE);
  if (!locale || (!content && slug.length > 0)) {
    return { title: `${t(locale?.key ?? DEFAULT_LOCALE, 'notFound.title')} | ${siteConfig.name}`, robots: { index: false } };
  }
  const item = content as PageSeo | null;

  const pageTitle = item?.MetaTitle || item?._metadata?.displayName;
  const title = pageTitle && pageTitle !== siteConfig.name ? `${pageTitle} | ${siteConfig.name}` : siteConfig.title;
  const description = item?.MetaDescription?.trim() || siteConfig.description;

  // A page-specific image has unknown dimensions, so only the brand default carries width/height.
  const customImage = safeUrl(item?.OgImageUrl);
  const image = customImage ? { url: customImage, alt: pageTitle || siteConfig.name } : siteConfig.ogImage;

  // A language with no translation yet shows the default-language page. Its canonical is that
  // page's own URL, so /sv/about/ and /about/ count as one page (see canonicalPath).
  const path = canonicalPath(locale, item?._metadata?.locale, slug);
  const canonical = safeUrl(item?.CanonicalUrl) || path;

  const key = item?._metadata?.key;
  const site = await resolveSite();
  const languages = key ? pageAlternates(await getPageVersions(key), LOCALES, locale.key, site.defaultLocale) : undefined;

  return {
    title,
    description,
    keywords: item?.Keywords?.trim() || undefined,
    robots: parseRobots(item?.RobotsDirectives),
    alternates: { canonical, ...(languages ? { languages } : {}) },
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

function ThrowNotFound(): never {
  notFound();
}

/**
 * The 404 for a missing page. Calling notFound() directly would return status 404 but an empty
 * server HTML document (<html id="__next_error__">, drawn by the browser only after JS runs): a
 * Next.js bug, tracked in vercel/next.js#62228 (#100596 was closed as a duplicate of it), which still
 * reproduces on 16.5.3 and canary 16.6.0-canary.28. Workaround from #103049: throw
 * notFound() inside a Suspense boundary whose fallback is the 404 content. The server HTML then
 * holds the site chrome and the 404 message, and the status is still 404 (in production; `next dev`
 * streams it with 200). After hydration the same error renders app/[locale]/not-found.tsx, which
 * shows the same NotFoundContent. Replace with a plain notFound() once Next.js fixes the bug.
 */
function NotFoundPage() {
  return (
    <Suspense fallback={<NotFoundContent />}>
      <ThrowNotFound />
    </Suspense>
  );
}

/**
 * Catch-all for CMS-managed content. `proxy.ts` rewrites clean URLs (/vb-demo)
 * into the locale-prefixed internal route (/en/vb-demo) so `locale` is populated
 * and the Graph path matches what the CMS indexed.
 */
async function Page({ params }: Props) {
  const { locale, slug, content } = await loadRoute(params);
  if (!locale) return <NotFoundPage />;

  if (!content) {
    if (slug.length === 0) return <HomePageFallback locale={locale.key} />;
    return <NotFoundPage />;
  }

  return <OptimizelyComponent content={content} />;
}

export default withAppContext(Page);
