import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Hide the idle Next.js dev badge (dev only; errors still surface).
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  // 90 keeps the Sift screenshot from being re-encoded at the default 75.
  images: { qualities: [75, 90] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
