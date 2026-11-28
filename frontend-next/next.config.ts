import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    // www -> apex host canonicalisation is handled in proxy.js so that a www URL that
    // is also a legacy path resolves in one redirect instead of two.
    return [
      {
        source: "/gurugram/corporate-gifts",
        destination: "/gurgaon/corporate-gifts",
        permanent: true,
      },
    ];
  },
  reactCompiler: true,
  experimental: {
    // Trim Swiper's barrel imports to only the modules actually used
    // (lucide-react and react-icons are already optimized by default in Next 16).
    optimizePackageImports: ["swiper"],
  },
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "5031",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "printkee.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
