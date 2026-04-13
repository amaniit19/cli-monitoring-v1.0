import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    'http://21.0.18.198:81',
    'http://21.0.18.198:3000',
    'https://preview-chat-9972ff45-b038-4611-a02f-d38d2013bc67.space.z.ai',
    'http://preview-chat-9972ff45-b038-4611-a02f-d38d2013bc67.space.z.ai',
  ],
};

export default nextConfig;
