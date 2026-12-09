import { ldString } from "@/lib/seo/json-ld";

/** schema.org data for search engines (built by lib/seo/json-ld). */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldString(data) }} />;
}
