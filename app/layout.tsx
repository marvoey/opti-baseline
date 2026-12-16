import type { Metadata } from "next";
import { Libre_Franklin, Inter } from "next/font/google";
import Script from "next/script";
import OptimizelyActivation from "./_components/OptimizelyActivation";
import DevQuickLinks from "./_components/DevQuickLinks";
import { siteConfig } from "@/lib/siteConfig";
import { siteOrigin } from "@/lib/siteHost";
import { parseOrigin } from "@/lib/seo";
import "./globals.css";
import "@/cms/registry";

// Logisnext Americas uses Libre Franklin (headings, ExtraBold 800) and Inter
// (body copy and buttons). Both are free Google Fonts (SIL Open Font License),
// so these are the brand's own faces, not substitutes. Variable fonts: every
// weight from 100 to 900 is available without listing them.
const displayFont = Libre_Franklin({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

const bodyFont = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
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
      className={`${displayFont.variable} ${bodyFont.variable} h-full antialiased`}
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
