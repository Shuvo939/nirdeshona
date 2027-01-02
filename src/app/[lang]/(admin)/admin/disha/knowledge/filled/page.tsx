import { notFound } from "next/navigation";

import { FillForms } from "@/components/admin/forms/fill-forms";
import { AdminHeader, btnGhost, Card, Numbers, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { roleAtLeast } from "@/lib/auth/roles";
import { requireRole } from "@/lib/auth/session";
import { fillMap, fills } from "@/lib/help/fill";
import { PER_BATCH } from "@/lib/help/fill-plan";
import { unansweredQuestions } from "@/lib/help/learned";
import { offeredQuestions } from "@/lib/help/disha-admin";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Filled beforehand" };

const STEP = { write: "Being written", check: "Being checked", sample: "20 checked again", again: "All checked again", done: "Live", failed: "Stopped" } as const;
const LEVEL: Record<string, string> = { ssc: "SSC", hsc: "HSC", job: "Job exams" };

/** Answers made before anybody asks: how full each subject is, what each batch cost, and what people want most (lib/help/fill). */
export default async function FilledBeforehand({ params }: PageProps<"/[lang]/admin/disha/knowledge/filled">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const me = await requireRole(lang, "editor");
  const owner = roleAtLeast(me.role, "super_admin");
  const [rows, map, settings, open, offered] = await Promise.all([fills(), fillMap(), getSettings(), unansweredQuestions(10), offeredQuestions(10)]);
  const n = (v: number) => formatNumber(v, "en");
  const usd = (v: number) => `$${v.toFixed(2)}`;
  const base = `/${lang}/admin/disha/knowledge`;
  const done = rows.filter((r) => r.step === "done");
  const live = done.reduce((a, r) => a + r.kept, 0);
  const each = live ? done.reduce((a, r) => a + r.usd, 0) / live : null;
  const wanted = [
    { title: "Nobody could answer", text: "Asked in the last 30 days, with no answer anywhere.", list: open },
    { title: "Would have cost credits", text: "Asked in the last 7 days, and only the AI teacher could answer.", list: offered },
  ];
  return (
    <>
      <AdminHeader
        title="Filled beforehand"
        text="Questions of the syllabus and of our own posts, answered before anybody asks. AI writes them, a stronger one checks each, a third checks 20 of every batch again. Wrong or doubtful ones wait for an editor."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href={base} className={btnGhost}>
              Learned answers
            </Link>
            <Link href={`${base}?status=pending`} className={btnGhost}>
              Waiting for an editor
            </Link>
          </div>
        }
      />
      <Numbers
        items={[
          { label: "Live answers", value: n(live), sub: `${n(map.own)} from our own posts and lessons` },
          { label: "For an editor", value: n(rows.reduce((a, r) => a + r.doubt, 0)) },
          ...(owner
            ? [
                { label: "Cost so far", value: usd(rows.reduce((a, r) => a + r.usd, 0)), sub: "Our estimate" },
                { label: "3,000 answers would cost", value: each === null ? "After the first batch" : usd(each * 3000), sub: each === null ? undefined : `15,000: ${usd(each * 15_000)}` },
              ]
            : []),
        ]}
      />

      {owner && (
        <Card className="mb-4">
          <h2 className="font-bold">How far to go</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Made in batches of {PER_BATCH}, two at a time, until this many were asked for. The same number stops it. A batch takes about a day.</p>
          <FillForms to={settings["disha.fillTo"]} step={PER_BATCH} />
        </Card>
      )}

      {rows.length > 0 && (
        <Table head={["Batch", "State", "Written", "Live", "For an editor", "Checked again", ...(owner ? ["Cost"] : []), "Started"]}>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="px-4 py-3 font-semibold tabular-nums">Batch {n(r.n)}</td>
              <td className="px-4 py-3">
                {STEP[r.step]}
                {r.note && <span className="block text-xs text-muted-foreground">{r.note}</span>}
              </td>
              <td className="px-4 py-3 tabular-nums">{n(r.made)}</td>
              <td className="px-4 py-3 tabular-nums">{n(r.kept)}</td>
              <td className="px-4 py-3 tabular-nums">{n(r.doubt)}</td>
              <td className="px-4 py-3 tabular-nums">{r.sampled ? `${n(r.sampled)}, ${n(r.wrong)} wrong` : ""}</td>
              {owner && <td className="px-4 py-3 tabular-nums">{usd(r.usd)}</td>}
              <td className="whitespace-nowrap px-4 py-3">{formatDate(r.createdAt, "en")}</td>
            </tr>
          ))}
        </Table>
      )}

      <div className="my-4 grid gap-4 lg:grid-cols-2">
        {wanted.map((w) => (
          <Card key={w.title}>
            <h2 className="font-bold">{w.title}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{w.text} The next post or course can start here.</p>
            {w.list.length ? (
              <ul className="mt-3 flex flex-col divide-y divide-border text-sm">
                {w.list.map((q) => (
                  <li key={q.locale + q.query} className="flex items-baseline justify-between gap-3 py-2">
                    <span className="min-w-0 break-words">{q.query}</span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{n(q.n)}×</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nothing yet.</p>
            )}
          </Card>
        ))}
      </div>

      {map.hand.length > 0 && (
        <Card className="mb-4">
          <h2 className="font-bold">Written by hand</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{n(map.hand.reduce((a, h) => a + h.live, 0))} live answers, each read by three readers before it came here. No AI of the site was used.</p>
          <ul className="mt-3 grid gap-x-8 text-sm sm:grid-cols-2 xl:grid-cols-3">
            {map.hand.map((h) => (
              <li key={`${h.level}/${h.subject}`} className="flex justify-between gap-3 border-b border-border py-2">
                <span>{[h.level && (LEVEL[h.level] ?? h.level), h.subject].filter(Boolean).join(" · ") || "General"}</span>
                <span className="tabular-nums text-muted-foreground">{h.n === h.live ? n(h.live) : `${n(h.live)}, ${n(h.n - h.live)} waiting`}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <h2 className="font-bold">Map of the syllabus</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">Topics that have answers, of all topics of the subject. Open a subject to see each.</p>
        <div className="mt-3 grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
          {map.subjects.map((s) => {
            const full = s.topics.filter((t) => t.n > 0).length;
            return (
              <details key={`${s.level}/${s.subject}`} className="border-b border-border py-2.5">
                <summary className="flex min-h-8 cursor-pointer items-center gap-3 text-sm">
                  <span className="w-44 shrink-0 font-medium">
                    {LEVEL[s.level]} · {s.subject}
                  </span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <span className="block h-full bg-foreground" style={{ width: `${(full / s.topics.length) * 100}%` }} />
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {n(full)}/{n(s.topics.length)}
                  </span>
                </summary>
                <ul className="mt-2 flex flex-col gap-1 text-xs text-muted-foreground">
                  {s.topics.map((t) => (
                    <li key={t.topic} className="flex justify-between gap-3">
                      <span>{t.topic}</span>
                      <span className="tabular-nums">{n(t.n)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </Card>
    </>
  );
}
