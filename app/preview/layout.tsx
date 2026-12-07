import SiteChrome from '../_components/SiteChrome';
import { PreviewToolbar, PreviewToolbarProvider } from './_components/PreviewToolbar';

/**
 * Chrome for the CMS preview route. Mirrors app/[locale]/layout: the published
 * catch-all gets SiteChrome from the locale layout, but /preview lives outside
 * [locale] (it's driven by preview searchParams, not a locale path segment, and
 * is excluded from proxy.ts), so it wraps its own children here so the editor
 * preview matches the published page.
 *
 * The editor toolbar (share draft link, open on localhost) sits above the chrome,
 * outside the site theme. Its data comes from the page (see PreviewToolbar.tsx).
 */
export default function PreviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <PreviewToolbarProvider>
      <PreviewToolbar />
      <SiteChrome>{children}</SiteChrome>
    </PreviewToolbarProvider>
  );
}
