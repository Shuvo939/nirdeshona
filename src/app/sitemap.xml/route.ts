import { site } from "@/config/site";
import { siteFiles } from "@/lib/sitemap";
import { filesXml, xml } from "@/lib/sitemap/xml";

// Made once an hour (and at deploy), not on every crawler hit.
export const dynamic = "force-static";
export const revalidate = 3600;

export async function GET() {
  return xml(filesXml((await siteFiles()).map((f) => `${site.url}/sitemap/${f}.xml`)));
}
