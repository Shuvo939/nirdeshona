import type { MetadataRoute } from "next";

import { site } from "@/config/site";

const PRIVATE = ["/api/", "/bn/admin", "/en/admin", "/bn/dashboard", "/en/dashboard", "/bn/exams/attempt/", "/en/exams/attempt/"];

// Crawlers that only collect training data for AI models. They bring no readers but every visit
// can regenerate a page (and wake the database). Search engines and AI *search* bots stay allowed,
// so the site still appears in Google, Bing and AI answers with links.
const AI_TRAINING_BOTS = ["GPTBot", "CCBot", "Google-Extended", "anthropic-ai", "ClaudeBot", "Bytespider", "Meta-ExternalAgent", "Applebot-Extended", "Amazonbot", "cohere-ai", "Diffbot", "Omgilibot", "ImagesiftBot"];
// SEO and backlink crawlers: no readers either (the Worker also turns them away).
const SEO_BOTS = ["SERankingBacklinksBot", "MirendilBot", "SemrushBot", "AhrefsBot", "MJ12bot", "DotBot", "PetalBot", "BLEXBot", "barkrowler", "DataForSeoBot", "serpstatbot", "MegaIndex"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: [...AI_TRAINING_BOTS, ...SEO_BOTS], disallow: "/" },
      { userAgent: "*", allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
