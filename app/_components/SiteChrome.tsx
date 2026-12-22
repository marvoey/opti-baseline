import TopNav from './TopNav';
import MainNav from './MainNav';
import Footer from './Footer';
import type { Locale } from '@/lib/locales';
import type { Site } from '@/lib/site';

/**
 * Shared site chrome — header (TopNav + MainNav) and Footer — wrapped around a
 * page body. Used by BOTH the published CMS route (app/[locale]/layout) and the
 * /preview experience shell so the Visual Builder preview matches the published
 * page. The main nav is built from the CMS content tree for `site` and `locale`. `flex-1`
 * lets the body grow so the footer sits at the bottom (the root <body> is
 * `min-h-full flex flex-col`).
 */
export default function SiteChrome({
  children,
  site,
  locale,
}: {
  children: React.ReactNode;
  /** The site the request belongs to (lib/site.ts), for the CMS-driven nav. */
  site: Site;
  /** The active locale, for the CMS-driven nav. */
  locale: Locale;
}) {
  return (
    <>
      <TopNav />
      <MainNav site={site} locale={locale} />
      <div className="flex-1">{children}</div>
      <Footer />
    </>
  );
}
