import DefaultTopNav from './TopNav';
import DefaultMainNav from './MainNav';
import DefaultFooter from './Footer';
import { LocaleProvider } from '@/lib/i18n/LocaleProvider';
import type { Locale } from '@/lib/locales';
import type { Site } from '@/lib/site';
import { overrides } from '@/site/overrides';

/**
 * Shared site chrome — header (TopNav + MainNav) and Footer — wrapped around a
 * page body. Used by BOTH the published CMS route (app/[locale]/layout) and the
 * /preview experience shell so the Visual Builder preview matches the published
 * page. The main nav is built from the CMS content tree for `site` and `locale`. `flex-1`
 * lets the body grow so the footer sits at the bottom (the root <body> is
 * `min-h-full flex flex-col`).
 *
 * A demo can replace any of the three parts from site/overrides.ts; without an override the base
 * component is used, with its text and links from site/site.config.ts, in the page's language.
 *
 * Also gives every client component inside (the page included) the page's language, for useT().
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
  const TopNav = overrides.TopNav ?? DefaultTopNav;
  const MainNav = overrides.MainNav ?? DefaultMainNav;
  const Footer = overrides.Footer ?? DefaultFooter;
  return (
    <LocaleProvider locale={locale.key}>
      <TopNav locale={locale} />
      <MainNav site={site} locale={locale} />
      <div className="flex-1">{children}</div>
      <Footer locale={locale} />
    </LocaleProvider>
  );
}
