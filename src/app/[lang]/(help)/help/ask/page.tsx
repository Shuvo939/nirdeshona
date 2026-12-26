import { notFound, permanentRedirect } from "next/navigation";

import { isLocale } from "@/lib/i18n/config";

/** Disha has no page any more: it opens as a chat popup. Old links go to the help centre, which opens it. */
export default async function AskMoved({ params, searchParams }: PageProps<"/[lang]/help/ask">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 600) : "";
  permanentRedirect(`/${lang}/help?sathi=${encodeURIComponent(q || "1")}`);
}
