import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    '21.0.18.198',
    '21.0.4.112',
    'preview-chat-9972ff45-b038-4611-a02f-d38d2013bc67.space.z.ai',
    '*.space.z.ai',
    'space.z.ai',
    'z.ai',
  ],
};

export default nextConfig;
