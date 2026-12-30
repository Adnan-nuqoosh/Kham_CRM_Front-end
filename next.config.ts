import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* KHAM Cairo storefront */
  experimental: {
    agentUpgrade: "security",
  },
  async redirects() {
    return [
      {
        source: "/home-new",
        destination: "/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
