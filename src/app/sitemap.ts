import type { MetadataRoute } from "next";
import { publicPaths, siteOrigin } from "@/lib/brand";

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.map(path => ({ url: siteOrigin() + path }));
}
