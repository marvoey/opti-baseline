import type { Metadata } from 'next';
import RootDocument from '../_components/RootDocument';
import SiteChrome from '../_components/SiteChrome';
import { DEFAULT_LOCALE_ENTRY, localeFromSegment } from '@/lib/locales';
import { resolveSite } from '@/lib/site';
import { defaultMetadata } from '@/lib/seo';

/**
 * Root layout for CMS-delivered pages (the `[[...slug]]` catch-all). proxy.ts rewrites every public
 * URL into this route (/vb-demo -> /en/vb-demo), so `locale` is always set and <html lang> follows
 * the page's locale. Wraps the page in the shared site chrome (header + footer); the main nav is
 * built from the CMS content tree for this site and locale. /preview uses the same SiteChrome so
 * the editor matches.
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = localeFromSegment((await params).locale) ?? DEFAULT_LOCALE_ENTRY;
  return defaultMetadata((await resolveSite()).origin, locale.key);
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: segment } = await params;
  // An unknown segment only reaches here on a path the proxy skips (e.g. /preview-2); the page
  // returns a 404 for it, and the document falls back to the default locale.
  const locale = localeFromSegment(segment) ?? DEFAULT_LOCALE_ENTRY;
  const site = await resolveSite();
  return (
    <RootDocument lang={locale.key}>
      <SiteChrome site={site} locale={locale}>
        {children}
      </SiteChrome>
    </RootDocument>
  );
}
