import type { NextConfig } from "next";

// CMS media is served from the CMS host itself (https://<instance>.cms.optimizely.com/globalassets/...
// and /siteassets/...), so next/image may fetch from OPTIMIZELY_CMS_URL's host, limited to those paths.
// The Azure event storage stays allowed for events that still use the legacy image URL.
const cmsHost = (() => {
  try {
    return new URL(process.env.OPTIMIZELY_CMS_URL ?? "").hostname;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  // @optimizely/cms-cli is an oclif CLI tool — its deps (like @oclif/core) are
  // not bundleable. Tell Next.js to leave the package as a native Node require.
  serverExternalPackages: ['@optimizely/cms-cli'],
  // Chapter demo sites are opened as <name>.localhost:<port> (see lib/siteHost.ts).
  allowedDevOrigins: ['*.localhost'],
  experimental: {
    agentUpgrade: 'security',
  },
  images: {
    remotePatterns: [
      ...(cmsHost
        ? [
            { protocol: "https" as const, hostname: cmsHost, pathname: "/globalassets/**" },
            { protocol: "https" as const, hostname: cmsHost, pathname: "/siteassets/**" },
          ]
        : []),
      { protocol: "https" as const, hostname: "membertoolstorage.blob.core.windows.net", pathname: "/events/**" },
    ],
  },
};

export default nextConfig;
