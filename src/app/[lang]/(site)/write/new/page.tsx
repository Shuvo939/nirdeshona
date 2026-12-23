import { permanentRedirect } from "next/navigation";

export default async function OldWriteNew({ params }: PageProps<"/[lang]/write/new">) {
  const { lang } = await params;
  permanentRedirect(`/${lang}/dashboard/studio/writing/new`);
}
