import { Space_Grotesk, Inter } from 'next/font/google';
import Script from 'next/script';
import OptimizelyActivation from './OptimizelyActivation';
import DevQuickLinks from './DevQuickLinks';
import '../globals.css';
import '@/cms/registry';

/**
 * The <html> document shared by every root layout.
 *
 * The app has three root layouts instead of one app/layout.tsx: app/[locale]/layout.tsx (CMS pages,
 * so <html lang> can follow the URL's locale), app/preview/layout.tsx and app/admin/layout.tsx.
 * Moving between two of them is a full page load, which is fine: the editor preview and /admin are
 * never linked from the site. Everything they share lives here: fonts, global CSS, the SDK
 * registry (cms/registry.ts configures the SDK) and the scripts at the end of <body>.
 */

// VC Nudge (Optimizely's display face) is a licensed face; Space Grotesk is the
// closest free substitute: chunky, geometric grotesque with strong personality.
const displayFont = Space_Grotesk({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

// Die Grotesk B (the brand body face) -> Inter as the closest neutral grotesque.
const bodyFont = Inter({
  variable: '--font-body',
  subsets: ['latin'],
});

// Optimizely Web Experimentation / Personalization project id. Public by design
// (it ends up in a client-side script URL), so it uses the NEXT_PUBLIC_ prefix.
// When unset, the snippet is simply not loaded: the app runs without it.
const WEB_SNIPPET_ID = process.env.NEXT_PUBLIC_OPTIMIZELY_WEB_SNIPPET_ID;

export default function RootDocument({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    <html lang={lang} className={`${displayFont.variable} ${bodyFont.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        {/*
          Optimizely Web Experimentation snippet, loaded via next/script.

          Strategy is `afterInteractive` (NOT beforeInteractive / a sync <head>
          script): the Web snippet mutates the DOM, and running it before React
          hydrates rewrites the SSR markup, causing hydration mismatches that make
          React revert the experiment. afterInteractive applies experiments after
          hydration: some flicker, but React stays stable. For flicker-free,
          React-native experimentation use Optimizely Feature Experimentation
          (server-side / React SDK) instead of this DOM-mutation snippet.

          The project id comes from NEXT_PUBLIC_OPTIMIZELY_WEB_SNIPPET_ID; without
          it, neither the snippet nor the route-change re-activation is rendered.
        */}
        {/* Dev-only route menu. It reads the app/ folder from disk, so it never renders in production. */}
        {process.env.NODE_ENV === 'development' && <DevQuickLinks />}
        {WEB_SNIPPET_ID && (
          <>
            <Script src={`https://cdn.optimizely.com/js/${WEB_SNIPPET_ID}.js`} strategy="afterInteractive" />
            <OptimizelyActivation />
          </>
        )}
      </body>
    </html>
  );
}
