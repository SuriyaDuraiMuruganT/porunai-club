import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Legacy URLs. Old links stored in the CMS database still resolve.
  async redirects() {
    return [
      { source: "/cowork", destination: "/coworking", permanent: true },
      { source: "/co-working", destination: "/coworking", permanent: true },
      { source: "/swimming-pool", destination: "/pool", permanent: true },
      { source: "/banquet-hall", destination: "/banquet", permanent: true },
      { source: "/membership", destination: "/passes", permanent: true },
    ];
  },
};

export default nextConfig;
