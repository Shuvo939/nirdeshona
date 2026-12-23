import { redirect } from "next/navigation";

/** Now a tab of Settings. */
export default async function Moved({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  redirect(`/${lang === "en" ? "en" : "bn"}/account?tab=customize`);
}
