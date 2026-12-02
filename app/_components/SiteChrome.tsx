import TopNav from './TopNav';
import MainNav from './MainNav';
import Footer from './Footer';

/**
 * The global layout: header (TopNav + MainNav) and Footer, wrapped around every page's body.
 * Rendered once by the root layout (app/layout.tsx), so every route gets it, including the CMS
 * pages, /preview and /setup-guide, and so will any page added later. Do not wrap pages in it
 * again. `flex-1` lets the body grow so the footer sits at the bottom (the root <body> is
 * `min-h-full flex flex-col`).
 *
 * The root layout cannot see the language in the URL, so the main nav is built from the CMS
 * content tree for the default locale unless a `locale` is passed.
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
    <>
      <TopNav />
      <MainNav locale={locale} />
      <div className="flex-1 bg-white text-dark-fir">{children}</div>
      <Footer />
    </>
  );
}
