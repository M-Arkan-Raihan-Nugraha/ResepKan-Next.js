import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/supabase/config";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl().replace(/\/+$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/collections", "/profile", "/login", "/favorites", "/auth/"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
