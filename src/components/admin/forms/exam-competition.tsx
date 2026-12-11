"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { issueCompetitionCertificates, setCompetition } from "@/app/actions/exams";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ResultPdfButton } from "@/components/exam/result-pdf";
import { btnGhost, btnPrimary, Card, input } from "@/components/admin/ui";

export type AdminEntry = {
  userId: string;
  name: string;
  phone: string;
  institution: string;
  grade: string | null;
  email: string;
  score: number | null;
  maxScore: number | null;
  status: string | null;
  rank: number | null;
  kind: string | null;
  serial: string | null;
};

/** Competition settings, registrations and certificate issuing for a live exam. */
export function ExamCompetition({
  examId,
  meritHref,
  on,
  meritCount,
  entries,
  readyAt,
  sheet,
}: {
  examId: string;
  meritHref: string;
  on: boolean;
  meritCount: number;
  entries: AdminEntry[];
  readyAt: string | null;
  /** The full results as a PDF table (no phone numbers or e-mails: PDFs get passed around). */
  sheet?: Omit<React.ComponentProps<typeof ResultPdfButton>, "className">;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [form, setForm] = useState({ on, meritCount: String(meritCount) });
  const issued = entries.filter((e) => e.serial).length;
  const dirty = form.on !== on || form.meritCount !== String(meritCount);

  const run = (fn: () => Promise<{ error?: string } | null | undefined>, done?: string) =>
    start(async () => {
      setError(null);
      setNote(null);
      const r = await fn();
      if (r?.error) setError(r.error);
      else if (done) setNote(done);
      router.refresh();
    });

  return (
    <Card>
      <h2 className="font-semibold">Competition</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Students register (name for the certificate, private phone, institution, class) before they can start. When results are out, issue certificates: merit for the top
        of the list, participation for everyone else who sat the exam. Each certificate is verifiable at /certificates/NC-….
      </p>

      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => setCompetition(examId, form.on, Number(form.meritCount)), "Saved.");
        }}
      >
        <label className="flex h-10 items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={form.on} onChange={(e) => setForm({ ...form, on: e.target.checked })} />
          This exam is a competition
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted-foreground">Merit certificates for the top</span>
          <input type="number" min={1} max={1000} required value={form.meritCount} onChange={(e) => setForm({ ...form, meritCount: e.target.value })} className={`${input} w-28`} />
        </label>
        <button type="submit" disabled={pending || !dirty} className={btnPrimary}>
          {pending ? "…" : "Save"}
        </button>
      </form>

      {on && (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <p className="mr-auto text-sm">
              <b>{entries.length}</b> registered · <b>{issued}</b> certificates issued
              {readyAt && <span className="text-muted-foreground"> · issuing opens {readyAt} (Dhaka)</span>}
            </p>
            {entries.length > 0 && (
              <a href={`/api/admin/exams/${examId}/entries`} className={btnGhost}>
                Download CSV
              </a>
            )}
            {sheet && <ResultPdfButton {...sheet} className={btnGhost} />}
            <ConfirmButton className={btnPrimary} confirmLabel={issued ? "Update certificates" : "Issue certificates"} onConfirm={async () => run(() => issueCompetitionCertificates(examId), "Certificates are out.")}>
              {issued ? "Re-rank & update certificates" : "Issue certificates"}
            </ConfirmButton>
            {issued > 0 && (
              <a href={meritHref} target="_blank" rel="noreferrer" className={btnGhost}>
                Merit list ↗
              </a>
            )}
          </div>
          {entries.length > 0 && (
            <div className="mt-3 max-h-[28rem] overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3">Rank</th>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Institution</th>
                    <th className="py-2 pr-3">Phone</th>
                    <th className="py-2 pr-3">Marks</th>
                    <th className="py-2">Certificate</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.slice(0, 300).map((e) => (
                    <tr key={e.userId} className="border-t border-border align-top">
                      <td className="py-2 pr-3 tabular-nums">{e.rank ?? "—"}</td>
                      <td className="py-2 pr-3">
                        {e.name}
                        <p className="text-xs text-muted-foreground">{e.email}</p>
                      </td>
                      <td className="py-2 pr-3">
                        {e.institution}
                        {e.grade && <p className="text-xs text-muted-foreground">{e.grade}</p>}
                      </td>
                      <td className="py-2 pr-3 tabular-nums">{e.phone}</td>
                      <td className="py-2 pr-3 tabular-nums">{e.score === null ? <span className="text-muted-foreground">not taken</span> : `${e.score} / ${e.maxScore}`}{e.status && e.status !== "graded" && <p className="text-xs text-muted-foreground">{e.status}</p>}</td>
                      <td className="py-2">
                        {e.serial ? (
                          <a href={`/en/certificates/${e.serial}`} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                            {e.kind}
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {entries.length > 300 && <p className="mt-2 text-xs text-muted-foreground">Showing 300 of {entries.length}. Download the CSV for everyone.</p>}
            </div>
          )}
        </>
      )}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      {note && <p className="mt-2 text-sm text-success">{note}</p>}
    </Card>
  );
}
