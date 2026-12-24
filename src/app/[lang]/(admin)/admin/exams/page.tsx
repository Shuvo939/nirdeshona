import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AdminHeader, Badge, btnGhost, btnPrimary, Empty, input, Pager, Table } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listExamsAdmin } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { VoiceButton } from "@/components/ui/voice-button";

export const metadata = { title: "Exams" };

export default async function ExamsAdmin({ params, searchParams }: PageProps<"/[lang]/admin/exams">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireStaff(lang);
  const s = await searchParams;
  const page = pageOf(s);
  const q = sp(s, "q")?.trim() || undefined;
  const { rows, hasNext } = await listExamsAdmin(page, q);
  const base = `/${lang}/admin/exams`;
  return (
    <>
      <AdminHeader title="Exams" text="Live and practice exams built from the question bank." action={<span className="flex flex-wrap gap-2"><Link className={btnGhost} href={`${base}/patterns`}>Patterns</Link><Link className={btnPrimary} href={`${base}/new`}>+ New exam</Link></span>} />
      <form className="mb-4 flex gap-2" method="get" role="search">
        <input name="q" defaultValue={q} placeholder="Search title or slug" aria-label="Search exams" className={input} />
        <VoiceButton />
        <button className={btnGhost}>Search</button>
      </form>
      {rows.length === 0 ? <Empty>{q ? "No exam matches." : "No exams yet."}</Empty> : (
        <Table head={["Exam", "Mode", "Questions", "Attempts", "When", "Status"]}>
          {rows.map(({ exam, level, subject, questionCount, attempts }) => (
            <tr key={exam.id} className="hover:bg-muted/40">
              <td className="px-4 py-3"><Link href={`${base}/${exam.id}`} className="font-semibold hover:text-primary">{exam.title}</Link><p className="text-xs text-muted-foreground">{[level, subject].filter(Boolean).join(" · ")}</p></td>
              <td className="px-4 py-3">{exam.mode}</td>
              <td className="px-4 py-3 tabular-nums">{questionCount}</td>
              <td className="px-4 py-3 tabular-nums">{attempts}</td>
              <td className="px-4 py-3 whitespace-nowrap text-xs">{exam.startsAt ? formatDate(exam.startsAt, "en", true) : `${exam.durationMinutes} min`}</td>
              <td className="px-4 py-3"><Badge value={exam.status} /></td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} hasNext={hasNext} hrefFor={(p) => qs(base, { q, page: p })} />
    </>
  );
}
