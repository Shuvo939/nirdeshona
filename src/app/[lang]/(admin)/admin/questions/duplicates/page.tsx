import { notFound } from "next/navigation";

import { DuplicateReject } from "@/components/admin/duplicate-reject";
import { AdminHeader, Badge, btnGhost, Card, Empty } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireStaff } from "@/lib/auth/session";
import { duplicateReport, fillMissingHashes, NEAR } from "@/lib/exam/bank";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Duplicate questions" };

const plain = (s: string) => s.replace(/[#*_>`]/g, "").trim();

/** Exact copies (same text and options) and similar questions in the same subject, to clean up the bank. */
export default async function DuplicateQuestions({ params }: PageProps<"/[lang]/admin/questions/duplicates">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireStaff(lang);
  // Questions saved before duplicate checks existed get their fingerprint now (a batch per visit).
  const filled = await fillMissingHashes(1000);
  const { groups, pairs } = await duplicateReport(100);
  const base = `/${lang}/admin/questions`;
  const Row = ({ id, stem, status }: { id: string; stem: string; status: string }) => (
    <li className="flex flex-col gap-2 rounded-2xl bg-muted/50 p-3 sm:flex-row sm:items-center">
      <Link href={`${base}/${id}`} className="line-clamp-2 min-w-0 flex-1 text-sm font-medium hover:text-primary">
        {plain(stem)}
      </Link>
      <span className="flex shrink-0 items-center gap-2">
        <Badge value={status} />
        {status !== "rejected" && status !== "retired" && <DuplicateReject id={id} />}
      </span>
    </li>
  );
  return (
    <>
      <AdminHeader
        title="Duplicate questions"
        text={`Exact copies share their text and options; similar ones are at least ${Math.round(NEAR * 100)}% alike in the same subject. Reject the extra copy — questions students have answered stay in their results.`}
        action={<Link className={btnGhost} href={base}>Question bank</Link>}
      />
      {filled > 0 && <p className="mb-4 rounded-2xl bg-secondary px-4 py-2 text-sm">Checked {filled} older questions for the first time.</p>}
      <h2 className="mb-3 text-base font-semibold">Exact copies · {groups.length}</h2>
      {groups.length === 0 ? (
        <Empty>No exact copies in the bank.</Empty>
      ) : (
        <div className="flex flex-col gap-3">
          {groups.map((g) => (
            <Card key={g.hash} className="p-3 sm:p-4">
              <ul className="flex flex-col gap-2">
                {g.ids.map((id, i) => (
                  <Row key={id} id={id} stem={g.stems[i]} status={g.statuses[i]} />
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
      <h2 className="mb-3 mt-8 text-base font-semibold">Similar questions · {pairs.length}</h2>
      {pairs.length === 0 ? (
        <Empty>No similar pairs found.</Empty>
      ) : (
        <div className="flex flex-col gap-3">
          {pairs.map((p) => (
            <Card key={`${p.a}-${p.b}`} className="p-3 sm:p-4">
              <p className="mb-2 text-xs font-semibold text-muted-foreground">{Math.round(p.sim * 100)}% similar</p>
              <ul className="flex flex-col gap-2">
                <Row id={p.a} stem={p.a_stem} status={p.a_status} />
                <Row id={p.b} stem={p.b_stem} status={p.b_status} />
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
