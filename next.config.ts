import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Do NOT set allowedDevOrigins — when undefined, Next.js only WARNS
  // instead of BLOCKING cross-origin requests to /_next/* assets
};

export default nextConfig;
