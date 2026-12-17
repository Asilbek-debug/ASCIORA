import type { MetadataRoute } from "next";
import { privatePaths, siteOrigin } from "@/lib/brand";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: [...privatePaths, "/api"] }, sitemap: siteOrigin() + "/sitemap.xml" };
}
