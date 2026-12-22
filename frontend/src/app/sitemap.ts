import type { MetadataRoute } from "next";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: Array<[string, number]> = [
    ["/", 1],
    ["/book-now", 0.9],
    ["/turf", 0.9],
    ["/pool", 0.9],
    ["/coworking", 0.8],
    ["/banquet", 0.8],
    ["/events", 0.7],
    ["/cafe", 0.7],
    ["/passes", 0.8],
    ["/visit", 0.7],
    ["/about", 0.5],
  ];
  return pages.map(([path, priority]) => ({ url: `${siteUrl}${path}`, changeFrequency: "weekly", priority }));
}
