import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @optimizely/cms-cli is an oclif CLI tool — its deps (like @oclif/core) are
  // not bundleable. Tell Next.js to leave the package as a native Node require.
  serverExternalPackages: ['@optimizely/cms-cli'],
  // The "You're ready" page became Create Custom Demos. Keep old links and bookmarks working.
  async redirects() {
    return [{ source: '/setup-guide/ready', destination: '/setup-guide/create-custom-demos', permanent: false }];
  },
  experimental: {
    agentUpgrade: 'security',
  },
};

export default nextConfig;
