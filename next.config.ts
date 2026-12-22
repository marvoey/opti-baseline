import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @optimizely/cms-cli is an oclif CLI tool — its deps (like @oclif/core) are
  // not bundleable. Tell Next.js to leave the package as a native Node require.
  serverExternalPackages: ['@optimizely/cms-cli'],
  // URLs end with a slash (/about/), the form Optimizely Graph uses for every page URL
  // (_metadata.url.default), so CMS links, the nav and canonical tags need no rewriting.
  // Requests without one (/about) get a 308 redirect to it. Files with an extension are left alone.
  trailingSlash: true,
};

export default nextConfig;
