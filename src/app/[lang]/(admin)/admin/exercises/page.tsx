import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AdminHeader, Badge, btnGhost, btnPrimary, Empty, input, Pager, Table } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listExercisesAdmin } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth/session";
import { embedCode } from "@/lib/exercises/embed";
import { KINDS } from "@/lib/exercises/model";
import { readSettings } from "@/lib/exercises/settings";
import { KIND_INFO } from "@/lib/exercises/syntax";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { VoiceButton } from "@/components/ui/voice-button";

export const metadata = { title: "Exercises" };

export default async function ExercisesAdmin({ params, searchParams }: PageProps<"/[lang]/admin/exercises">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireStaff(lang);
  const s = await searchParams;
  const q = sp(s, "q");
  const kind = sp(s, "kind");
  const status = sp(s, "status");
  const page = pageOf(s);
  const { rows, hasNext } = await listExercisesAdmin({ q, kind, status, page });
  const base = `/${lang}/admin/exercises`;
  return (
    <>
      <AdminHeader
        title="Exercises"
        text="Interactive practice blocks (H5P-style) for blog posts and lessons. Write once, embed anywhere with ::exercise[slug]."
        action={<Link className={btnPrimary} href={`${base}/new`}>+ New exercise</Link>}
      />
      {sp(s, "archived") && <p className="mb-4 rounded-xl bg-warning-soft p-3 text-sm text-warning">Readers have tried that exercise, so it was archived instead of deleted.</p>}
      <form method="get" className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search title or slug" className={`${input} max-w-xs`} />
        <VoiceButton />
        <select name="kind" aria-label="Kind" defaultValue={kind ?? ""} className={`${input} w-auto`}>
          <option value="">All types</option>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_INFO[k].en}
            </option>
          ))}
        </select>
        <select name="status" aria-label="Status" defaultValue={status ?? ""} className={`${input} w-auto`}>
          <option value="">Any status</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
        <button className={btnGhost}>Filter</button>
      </form>
      {rows.length === 0 ? (
        <Empty>No exercises yet. Create one, then paste its embed code into a blog post or lesson.</Empty>
      ) : (
        <Table head={["Exercise", "Type", "Checking", "Status", "Attempts", "Updated"]}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`${base}/${r.id}`} className="font-semibold hover:text-primary">
                  {r.title}
                </Link>
                <p className="font-mono text-xs text-muted-foreground">{embedCode(r.slug)}</p>
              </td>
              <td className="px-4 py-3">{KIND_INFO[r.kind]?.en ?? r.kind}</td>
              <td className="px-4 py-3">{readSettings(r.settings).mode}</td>
              <td className="px-4 py-3"><Badge value={r.status} /></td>
              <td className="px-4 py-3 tabular-nums">{r.attempts}</td>
              <td className="whitespace-nowrap px-4 py-3">{formatDate(r.updatedAt, "en")}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} hasNext={hasNext} hrefFor={(p) => qs(base, { q, kind, status, page: p })} />
    </>
  );
}
