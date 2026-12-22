import type { Metadata } from 'next';
import RootDocument from '../_components/RootDocument';
import { DEFAULT_LOCALE } from '@/lib/locales';
import { resolveSite } from '@/lib/site';
import { defaultMetadata } from '@/lib/seo';

/**
 * Root layout for the CMS preview route. /preview lives outside [locale] (the CMS passes the key,
 * version and locale as search params, and proxy.ts skips it), so it has its own root layout.
 *
 * A layout cannot read search params, so the language of what is being previewed is not known here:
 * this layout only draws the document (<html lang> is the default locale). app/preview/page.tsx puts
 * the same SiteChrome as the published pages around the content, in the previewed content's language,
 * so the Visual Builder preview matches them.
 */
export async function generateMetadata(): Promise<Metadata> {
  return defaultMetadata((await resolveSite()).origin);
}

export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument lang={DEFAULT_LOCALE}>{children}</RootDocument>;
}
