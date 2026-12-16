import type { Metadata } from "next";
import { Space_Grotesk, Inter, Playfair_Display, Figtree } from "next/font/google";
import Script from "next/script";
import OptimizelyActivation from "./_components/OptimizelyActivation";
import DevQuickLinks from "./_components/DevQuickLinks";
import { siteConfig } from "@/lib/siteConfig";
import { siteOrigin } from "@/lib/siteHost";
import { parseOrigin } from "@/lib/seo";
import "./globals.css";
import "@/cms/registry";

// Baseline faces, kept for the non-site routes (/admin keeps its native UI).
// VC Nudge (Optimizely's display face) is a licensed face; Space Grotesk is the
// closest free substitute — chunky, geometric grotesque with strong personality.
const displayFont = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

// Die Grotesk B (the brand body face) → Inter as the closest neutral grotesque.
const bodyFont = Inter({
  variable: "--font-body",
  subsets: ["latin"],
});

// K. Hovnanian brand faces, applied only inside `.site-theme` (app/globals.css).
// khov.com uses Butler (a high-contrast serif) for headlines; Playfair Display is
// the closest free Google substitute.
const brandDisplayFont = Playfair_Display({
  variable: "--font-brand-display",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

// khov.com's body face is a licensed geometric sans; Figtree is a close free match.
const brandBodyFont = Figtree({
  variable: "--font-brand-body",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

/**
 * Site-wide defaults, inherited by every route (CMS pages override them in the catch-all's
 * generateMetadata). `metadataBase` turns relative image/canonical paths into the absolute URLs
 * that social crawlers require. openGraph/twitter are replaced, not merged, by a child route,
 * so pages that set their own must repeat the image.
 */
export async function generateMetadata(): Promise<Metadata> {
  const { ogImage, twitterSite } = siteConfig;
  return {
    metadataBase: parseOrigin(await siteOrigin()),
    title: siteConfig.title,
    description: siteConfig.description,
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      title: siteConfig.title,
      description: siteConfig.description,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      site: twitterSite || undefined,
      title: siteConfig.title,
      description: siteConfig.description,
      images: [ogImage.url],
    },
  };
}

// Optimizely Web Experimentation / Personalization project id. Public by design
// (it ends up in a client-side script URL), so it uses the NEXT_PUBLIC_ prefix.
// When unset, the snippet is simply not loaded — the app runs without it.
const WEB_SNIPPET_ID = process.env.NEXT_PUBLIC_OPTIMIZELY_WEB_SNIPPET_ID;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${bodyFont.variable} ${brandDisplayFont.variable} ${brandBodyFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        {/*
          Optimizely Web Experimentation snippet, loaded via next/script.

          Strategy is `afterInteractive` (NOT beforeInteractive / a sync <head>
          script): the Web snippet mutates the DOM, and running it before React
          hydrates rewrites the SSR markup, causing hydration mismatches that make
          React revert the experiment. afterInteractive applies experiments after
          hydration — some flicker, but React stays stable. For flicker-free,
          React-native experimentation use Optimizely Feature Experimentation
          (server-side / React SDK) instead of this DOM-mutation snippet.

          The project id comes from NEXT_PUBLIC_OPTIMIZELY_WEB_SNIPPET_ID; without
          it, neither the snippet nor the route-change re-activation is rendered.
        */}
        {/* <QuickLinks /> */}
        <DevQuickLinks />
        {WEB_SNIPPET_ID && (
          <>
            <Script
              src={`https://cdn.optimizely.com/js/${WEB_SNIPPET_ID}.js`}
              strategy="afterInteractive"
            />
            <OptimizelyActivation />
          </>
        )}
      </body>
    </html>
  );
}
