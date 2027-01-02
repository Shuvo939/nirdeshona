import { redirect } from "next/navigation";

/** HSC ICT's numbers moved into the page of every built-in course. */
export default async function IctAdmin({ params }: PageProps<"/[lang]/admin/ict">) {
  redirect(`/${(await params).lang}/admin/courses/learning?course=ict`);
}
