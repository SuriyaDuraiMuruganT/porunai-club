import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The API source lives in ../backend; trace files from the repo root so the server bundle
  // on Vercel includes backend dependencies and the database schema file.
  outputFileTracingRoot: path.join(__dirname, ".."),
  outputFileTracingIncludes: {
    "/api/**": ["../backend/src/db/schema.sql", "../backend/src/db/migrations/*.sql"],
  },
  cacheComponents: true,
  // Development only: let phones and other computers on the same Wi-Fi/LAN open the dev server (live reload
  // is otherwise blocked for any address except localhost). `*` matches one part of the address.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  partialPrefetching: true,
  turbopack: {
    // The API source lives in ../backend and is compiled into this app.
    root: path.join(__dirname, ".."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Browsers that accept WebP get the .webp copy (scripts/make-webp.mjs) at the original png/jpg URL.
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: `/:file((?:banquet|coworking|images|media)/.+)\\.:ext(png|jpe?g|PNG|JPE?G)`,
          has: [{ type: "header", key: "accept", value: ".*image/webp.*" }],
          destination: "/:file.webp",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  // Uploaded files must never run scripts on our domain, even if opened directly.
  async headers() {
    return [
      { source: "/:dir(banquet|coworking|images|media)/:path*", headers: [{ key: "Vary", value: "Accept" }] },
      {
        // Basic hardening for every page.
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/uploads/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Content-Security-Policy", value: "default-src 'none'; sandbox" },
        ],
      },
    ];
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
