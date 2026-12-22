import type { Metadata } from 'next';
import RootDocument from '../_components/RootDocument';
import SiteChrome from '../_components/SiteChrome';
import { DEFAULT_LOCALE, DEFAULT_LOCALE_ENTRY } from '@/lib/locales';
import { resolveSite } from '@/lib/site';
import { defaultMetadata } from '@/lib/seo';

/**
 * Root layout for the CMS preview route. /preview lives outside [locale] (the CMS passes the key,
 * version and locale as search params, and proxy.ts skips it), so it has its own root layout with
 * the same SiteChrome as the published pages, so the Visual Builder preview matches them.
 *
 * A layout cannot read search params, so <html lang> and the nav use the default locale here.
 */
export async function generateMetadata(): Promise<Metadata> {
  return defaultMetadata((await resolveSite()).origin);
}

export default async function PreviewLayout({ children }: { children: React.ReactNode }) {
  const site = await resolveSite();
  return (
    <RootDocument lang={DEFAULT_LOCALE}>
      <SiteChrome site={site} locale={DEFAULT_LOCALE_ENTRY}>
        {children}
      </SiteChrome>
    </RootDocument>
  );
}
