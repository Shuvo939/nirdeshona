import { permanentRedirect } from "next/navigation";

/** "My writing" lives in the dashboard (Studio) now; old links land there. */
export default async function OldWrite({ params, searchParams }: PageProps<"/[lang]/write">) {
  const { lang } = await params;
  const tab = (await searchParams).tab;
  permanentRedirect(`/${lang}/dashboard/studio/writing${typeof tab === "string" ? `?tab=${encodeURIComponent(tab)}` : ""}`);
}
