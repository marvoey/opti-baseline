import type { NextConfig } from "next";
import { aiCrawlersAllowed, indexingAllowed, indexingHeaders } from "./lib/indexing";
import { previewContentSecurityPolicy } from "./lib/previewHeaders";

const nextConfig: NextConfig = {
  // @optimizely/cms-cli is an oclif CLI tool — its deps (like @oclif/core) are
  // not bundleable. Tell Next.js to leave the package as a native Node require.
  serverExternalPackages: ['@optimizely/cms-cli'],
  // URLs end with a slash (/about/), the form Optimizely Graph uses for every page URL
  // (_metadata.url.default), so CMS links, the nav and canonical tags need no rewriting.
  // Requests without one (/about) get a 308 redirect to it. Files with an extension are left alone.
  trailingSlash: true,
  async headers() {
    return [
      // Search engines: demo sites are noindex unless ALLOW_INDEXING=true; /preview always is.
      // With ALLOW_AI_CRAWLERS=true, AI crawlers are exempt and every response carries a
      // Content-Signal. See lib/indexing.ts.
      ...indexingHeaders(indexingAllowed(), aiCrawlersAllowed()),
      // The CMS (Visual Builder, on-page editing) shows /preview in an iframe, which the browser
      // only allows when the page says the CMS may frame it. See lib/previewHeaders.ts.
      {
        source: '/preview/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: previewContentSecurityPolicy(process.env.OPTIMIZELY_CMS_URL) },
        ],
      },
    ];
  },
};

export default nextConfig;
