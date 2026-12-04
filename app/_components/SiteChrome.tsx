import TopNav from './TopNav';
import MainNav from './MainNav';
import Footer from './Footer';

/**
 * Shared site chrome — header (TopNav + MainNav) and Footer — wrapped around a
 * page body. Used by BOTH the published CMS route (app/[locale]/layout) and the
 * /preview experience shell so the Visual Builder preview matches the published
 * page. The main nav is built from the CMS content tree for `locale`.
 *
 * The wrapper carries the `seneca-theme` class (Seneca Niagara heading fonts, see
 * app/globals.css) and the body carries `niagara-content` (Roboto Slab paragraphs), so the
 * Niagara look applies to the public site only, never to /admin. `flex-1` lets the body grow
 * so the footer sits at the bottom (the root <body> is `min-h-full flex flex-col`).
 */
export default function SiteChrome({
  children,
  locale,
}: {
  children: React.ReactNode;
  /** Active locale key, for the CMS-driven nav (default locale when omitted). */
  locale?: string;
}) {
  return (
    <div className="seneca-theme flex flex-1 flex-col">
      <TopNav />
      <MainNav locale={locale} />
      <div className="niagara-content flex-1">{children}</div>
      <Footer />
    </div>
  );
}
