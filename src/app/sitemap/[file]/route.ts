import { siteFile, siteFiles } from "@/lib/sitemap";
import { urlsXml, xml } from "@/lib/sitemap/xml";

// Made once an hour (and at deploy). When the database can't be read the old file stays: an empty one would hide the pages from search.
export const dynamic = "force-static";
export const revalidate = 3600;

export const generateStaticParams = async () => (await siteFiles()).map((f) => ({ file: `${f}.xml` }));

export async function GET(_req: Request, { params }: RouteContext<"/sitemap/[file]">) {
  const { file } = await params;
  const rows = file.endsWith(".xml") ? await siteFile(file.slice(0, -4)) : null;
  return rows ? xml(urlsXml(rows)) : new Response("Not found", { status: 404 });
}
