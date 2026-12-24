import { notFound } from "next/navigation";

import { QgenAutoRefresh } from "@/components/admin/qgen-controls";
import { PaperForm, PaperRetry } from "@/components/admin/paper-form";
import { AdminHeader, Badge, btnGhost, btnPrimary, Card, Empty } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { curriculum } from "@/lib/admin/queries";
import { FILE_MAX_BYTES } from "@/lib/ai";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { importConfigured, listImports } from "@/lib/papers";

export const metadata = { title: "Past papers" };

const usd = (v: number) => (v < 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(2)}`);

/** Past-paper importer (P5): upload a paper, the AI reads its MCQs, a person checks each against the page. */
export default async function PastPapers({ params }: PageProps<"/[lang]/admin/questions/papers">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const [levels, imports] = await Promise.all([curriculum(), listImports()]);
  const base = `/${lang}/admin/questions`;
  const running = imports.some((i) => i.imp.status === "queued" || i.imp.status === "running");
  const configured = importConfigured();
  return (
    <>
      <QgenAutoRefresh active={running} />
      <AdminHeader
        title="Past papers"
        text="Upload a board, admission or job-exam paper. The AI copies its MCQs as printed and a second model solves them; each question waits until someone compares it with the page and marks it as matching. Only then is it published and labelled as a verified past-paper question."
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="order-2 lg:order-1">
          <h2 className="mb-3 text-base font-semibold">Imports</h2>
          {imports.length === 0 ? (
            <Empty>No papers yet. Start with one paper you know well, then check how the AI did.</Empty>
          ) : (
            <div className="flex flex-col gap-3">
              {imports.map(({ imp: p, subject, level, node }) => {
                const waiting = p.made - p.verified;
                return (
                  <Card key={p.id} className="flex flex-col gap-3 p-4">
                    <div className="flex flex-wrap items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">
                          {[p.exam, p.authority, p.year, p.paperRef].filter(Boolean).join(" · ")}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {level} · {subject}
                          {node ? ` · ${node}` : ""} · {p.fileName ?? "file"} · {p.createdAt.toLocaleDateString("en-GB")}
                        </p>
                      </div>
                      <Badge value={p.status} />
                    </div>
                    {(p.status === "done" || p.made > 0) && (
                      <div>
                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${p.made ? Math.min(100, (p.verified / p.made) * 100) : 0}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {p.verified} of {p.made} checked against the page · {p.found} MCQs read · {p.keyOnPaper} with a printed answer · {p.duplicates} already in the bank · {p.dropped} unreadable · {p.skipped} non-MCQ skipped · {p.calls} calls · {usd(p.costUsd)}
                        </p>
                      </div>
                    )}
                    {p.status === "running" && <p className="text-sm text-muted-foreground">Reading the paper… this can take a minute or two.</p>}
                    {p.error && <p className="rounded-xl bg-warning-soft px-3 py-2 text-sm text-warning">{p.error}</p>}
                    <div className="flex flex-wrap gap-2">
                      {p.made > 0 && (
                        <Link className={waiting > 0 ? btnPrimary : btnGhost} href={`${base}/papers/${p.id}`}>
                          {waiting > 0 ? `Check ${waiting} against the paper` : "Open"}
                        </Link>
                      )}
                      {(p.status === "failed" || p.status === "stopped") && configured && <PaperRetry id={p.id} />}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
        <aside className="order-1 lg:order-2">
          <Card className="flex flex-col gap-3">
            <h2 className="text-base font-semibold">New paper</h2>
            {configured ? (
              <PaperForm
                levels={levels.map((l) => ({ id: l.id, nameEn: l.nameEn, subjects: l.subjects.filter((s) => !s.hidden).map((s) => ({ id: s.id, nameEn: s.nameEn, chapters: s.chapters.map((c) => ({ id: c.id, label: c.label, hidden: c.hidden })) })) }))}
                maxMb={Math.floor(FILE_MAX_BYTES / 1024 / 1024)}
              />
            ) : (
              <p className="text-sm text-muted-foreground">Reading papers needs the Gemini key (GEMINI_API_KEY).</p>
            )}
            <p className="text-xs text-muted-foreground">Counts toward the question factory&rsquo;s daily AI cap (Settings → AI budget).</p>
          </Card>
        </aside>
      </div>
    </>
  );
}
