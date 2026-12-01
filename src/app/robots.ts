import type { MetadataRoute } from "next";

import { site } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/bn/admin", "/en/admin", "/bn/dashboard", "/en/dashboard", "/bn/exams/attempt/", "/en/exams/attempt/"] }],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
