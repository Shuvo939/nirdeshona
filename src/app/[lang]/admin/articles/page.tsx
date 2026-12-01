import Link from "next/link";
import { notFound } from "next/navigation";

import { AdminHeader, Badge, btnGhost, btnPrimary, Empty, input, Pager, Table } from "@/components/admin/ui";
import { listArticlesAdmin, sectionsWithCategories } from "@/lib/admin/queries";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export default async function ArticlesAdmin({ params, searchParams }: PageProps<"/[lang]/admin/articles">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const f = { sectionId: sp(s, "section"), status: sp(s, "status"), locale: sp(s, "locale"), q: sp(s, "q"), page: pageOf(s) };
  const [{ rows, hasNext }, secs] = await Promise.all([listArticlesAdmin(f), sectionsWithCategories()]);
  const base = `/${lang}/admin/articles`;

  return (
    <>
      <AdminHeader title="Articles" text="Write, review and publish articles in every section." action={<Link className={btnPrimary} href={`${base}/new`}>+ New article</Link>} />
      <form className="mb-4 grid gap-2 sm:grid-cols-5" method="get">
        <input name="q" defaultValue={f.q} placeholder="Search title or slug" className={cn(input, "sm:col-span-2")} />
        <select name="section" defaultValue={f.sectionId ?? ""} className={input}>
          <option value="">All sections</option>
          {secs.map((x) => <option key={x.id} value={x.id}>{x.nameEn}</option>)}
        </select>
        <select name="status" defaultValue={f.status ?? ""} className={input}>
          <option value="">Any status</option>
          {["draft", "review", "published", "archived"].map((x) => <option key={x}>{x}</option>)}
        </select>
        <div className="flex gap-2">
          <select name="locale" defaultValue={f.locale ?? ""} className={input}>
            <option value="">bn + en</option>
            <option value="bn">bn</option>
            <option value="en">en</option>
          </select>
          <button className={btnGhost}>Filter</button>
        </div>
      </form>
      {rows.length === 0 ? (
        <Empty>No articles match.</Empty>
      ) : (
        <Table head={["Title", "Section", "Lang", "Status", "Views", "Updated"]}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`${base}/${r.id}`} className="font-semibold hover:text-primary">{r.title}</Link>
                <p className="text-xs text-muted-foreground">{r.author ?? "—"}</p>
              </td>
              <td className="px-4 py-3">{r.sectionName}{r.categoryName ? ` › ${r.categoryName}` : ""}</td>
              <td className="px-4 py-3 uppercase">{r.locale}</td>
              <td className="px-4 py-3"><Badge value={r.status} /></td>
              <td className="px-4 py-3 tabular-nums">{r.views}</td>
              <td className="px-4 py-3 whitespace-nowrap">{formatDate(r.updatedAt, "en")}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={f.page} hasNext={hasNext} hrefFor={(p) => qs(base, { ...f, section: f.sectionId, sectionId: undefined, page: p })} />
    </>
  );
}
