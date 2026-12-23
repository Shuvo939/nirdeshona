import { permanentRedirect } from "next/navigation";

export default async function OldWriteEdit({ params }: PageProps<"/[lang]/write/[id]">) {
  const { lang, id } = await params;
  permanentRedirect(`/${lang}/dashboard/studio/writing/${encodeURIComponent(id)}`);
}
