import { notFound } from "next/navigation";

import { AdminHeader, Badge, btnGhost, btnPrimary, Empty, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { dhakaToday } from "@/lib/circulars/rules";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { listSurveysAdmin } from "@/lib/surveys";
import { acceptsResponses } from "@/lib/surveys/rules";

export const metadata = { title: "Surveys" };

/** Surveys on /surveys (editor). */
export default async function SurveysAdmin({ params }: PageProps<"/[lang]/admin/surveys">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const rows = await listSurveysAdmin();
  const base = `/${lang}/admin/surveys`;
  const today = dhakaToday();
  return (
    <>
      <AdminHeader
        title="Surveys"
        text="Short questionnaires on /surveys. Choice and rating totals can be shared with people who answered; written answers are only shown here."
        action={
          <div className="flex flex-wrap gap-2">
            <Link className={btnGhost} href={`/${lang}/surveys`}>
              Public page
            </Link>
            <Link className={btnPrimary} href={`${base}/new`}>
              + New survey
            </Link>
          </div>
        }
      />
      {rows.length === 0 ? (
        <Empty>No surveys yet.</Empty>
      ) : (
        <Table head={["Survey", "Who", "Last day", "Answers", "Status"]}>
          {rows.map(({ s, responses }) => (
            <tr key={s.id} className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`${base}/${s.id}`} className="font-semibold hover:text-primary">
                  {s.titleEn || s.titleBn}
                </Link>
                <p className="text-xs text-muted-foreground">{s.questions.length} questions</p>
              </td>
              <td className="px-4 py-3">{s.audience === "members" ? "Members" : "Everyone"}</td>
              <td className="whitespace-nowrap px-4 py-3">
                {s.closesOn ? formatDate(s.closesOn, "en") : "—"}
                {s.status === "open" && !acceptsResponses(s, today) && <p className="text-xs text-muted-foreground">ended</p>}
              </td>
              <td className="px-4 py-3 tabular-nums">
                <Link href={`${base}/${s.id}/results`} className="hover:text-primary">
                  {responses}
                </Link>
              </td>
              <td className="px-4 py-3">
                <Badge value={s.status} />
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
