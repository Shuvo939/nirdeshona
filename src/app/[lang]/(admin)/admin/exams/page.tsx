import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { FilterBar } from "@/components/admin/filter-bar";
import { FilterSearch } from "@/components/admin/filter-fields";
import { AdminHeader, AdminTabs, Badge, btnPrimary, Empty, Pager, Table } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { examCounts, listExamsAdmin } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Exams" };

export default async function ExamsAdmin({ params, searchParams }: PageProps<"/[lang]/admin/exams">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireStaff(lang);
  const s = await searchParams;
  const page = pageOf(s);
  const q = sp(s, "q")?.trim() || undefined;
  const earlier = sp(s, "view") === "earlier";
  const [{ rows, pages }, n] = await Promise.all([listExamsAdmin(page, q, earlier), examCounts()]);
  const base = `/${lang}/admin/exams`;
  return (
    <>
      <AdminHeader title="Exams" text="Live and practice exams built from the question bank." action={<Link className={btnPrimary} href={`${base}/new`}>+ New exam</Link>} tabs={
        <AdminTabs label="Exams" items={[
          { href: qs(base, { q }), label: "Exams", count: n.now, active: !earlier },
          { href: qs(base, { q, view: "earlier" }), label: "Earlier versions", count: n.earlier, active: earlier },
        ]} />
      } />
      {earlier && <p className="mb-4 rounded-2xl bg-secondary px-4 py-3 text-sm">These were replaced by a newer version of the same exam, which is open at the same address. They are kept only so that results already given stay readable. Nothing to do here.</p>}
      <FilterBar>
        <FilterSearch value={q} placeholder="Search title or slug" />
      </FilterBar>
      {rows.length === 0 ? <Empty>{q ? "No exam matches." : "No exams yet."}</Empty> : (
        <Table head={["Exam", "Mode", "Questions", "Attempts", "When", "Status"]}>
          {rows.map(({ exam, level, subject, questionCount, attempts }) => (
            <tr key={exam.id} className="hover:bg-muted/40">
              <td className="px-4 py-3"><Link href={`${base}/${exam.id}`} className="font-semibold hover:text-primary">{exam.title}</Link><p className="text-xs text-muted-foreground">{[level, subject].filter(Boolean).join(" · ")}</p></td>
              <td className="px-4 py-3">{exam.mode}</td>
              <td className="px-4 py-3 tabular-nums">{questionCount}</td>
              <td className="px-4 py-3 tabular-nums">{attempts}</td>
              <td className="px-4 py-3 whitespace-nowrap text-xs">{exam.startsAt ? formatDate(exam.startsAt, "en", true) : `${exam.durationMinutes} min`}</td>
              <td className="px-4 py-3"><Badge value={earlier ? "replaced" : exam.status} /></td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} pages={pages} hrefFor={(p) => qs(base, { q, view: earlier ? "earlier" : undefined, page: p })} />
    </>
  );
}
