import { notFound } from "next/navigation";

import { ExerciseForm } from "@/components/admin/forms/exercise-form";
import { AdminHeader, Badge, Card } from "@/components/admin/ui";
import { getExerciseAdmin } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { exerciseStats } from "@/lib/exercises";
import type { DataOf } from "@/lib/exercises/model";
import { readSettings } from "@/lib/exercises/settings";
import { KIND_INFO } from "@/lib/exercises/syntax";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const metadata = { title: "Edit exercise" };

export default async function EditExercise({ params }: PageProps<"/[lang]/admin/exercises/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");
  const row = /^[0-9a-f-]{36}$/.test(id) ? await getExerciseAdmin(id) : null;
  if (!row) notFound();
  const stats = await exerciseStats(row.id);
  const label = (key: string) => {
    // Question sets: "3" → "Question 4"; other kinds key items by id or text.
    if (row.kind === "set" && /^\d+$/.test(key)) return `Question ${Number(key) + 1}`;
    if (row.kind === "matching") return (row.data as DataOf["matching"]).pairs.find((p) => p.id === key)?.left ?? key;
    if (row.kind === "blanks" || row.kind === "drag_words") return `Blank ${key.slice(1)}`;
    if (row.kind === "mark_words") return (row.data as DataOf["mark_words"]).tokens.find((t) => t.id === key)?.text ?? key;
    if (row.kind === "choice") return (row.data as DataOf["choice"]).options.find((o) => o.id === key)?.text ?? key;
    return key;
  };
  return (
    <div className="flex flex-col gap-4 sm:gap-5 [&>[data-admin-header]]:mb-0 [&>[data-area-nav]]:mb-0">
      <AdminHeader title={row.title} text={`${KIND_INFO[row.kind].en} · ${row.slug}`} action={<Badge value={row.status} />} />
      <Card className="grid gap-4 sm:grid-cols-4">
        {[
          ["Attempts", stats.attempts],
          ["Readers", stats.readers],
          ["Average", stats.avgPercent === null ? "—" : `${stats.avgPercent}%`],
          ["Passed", stats.passRate === null ? "—" : `${stats.passRate}%`],
        ].map(([k, v]) => (
          <div key={k}>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{k}</p>
            <p className="text-2xl font-bold tabular-nums text-brand-deep">{v}</p>
          </div>
        ))}
        {stats.hardest.length > 0 && (
          <div className="sm:col-span-4">
            <p className="mb-2 text-sm font-semibold">Most often wrong (signed-in readers, last 500 tries)</p>
            <ul className="flex flex-col gap-1.5 text-sm">
              {stats.hardest.map((h) => (
                <li key={h.key} className="flex items-center gap-3">
                  <span className="w-12 shrink-0 text-right font-semibold tabular-nums text-danger">{h.wrongRate}%</span>
                  <span className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-danger" style={{ width: `${h.wrongRate}%` }} />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{label(h.key)}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{h.total} tries</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
      <ExerciseForm
        base={`/${lang}/admin/exercises`}
        labels={{ bn: getDict("bn").exercise, en: getDict("en").exercise }}
        exercise={{
          id: row.id,
          slug: row.slug,
          title: row.title,
          locale: row.locale,
          kind: row.kind,
          source: row.source,
          explanation: row.explanation,
          tags: row.tags,
          status: row.status,
          settings: readSettings(row.settings),
        }}
      />
    </div>
  );
}
