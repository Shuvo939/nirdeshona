import { notFound } from "next/navigation";

import { AdminHeader, AdminTabs, Card, Empty, Numbers, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { qs, sp } from "@/lib/admin/params";
import { requireStaff } from "@/lib/auth/session";
import { kitContent } from "@/lib/course-kit/all";
import { allLessons } from "@/lib/course-kit/content";
import { isKitId, KIT_LIST, type KitId } from "@/lib/course-kit/kit";
import { ictExtras, kitLearning, kitLook, type Look } from "@/lib/course-kit/teach";
import { ENOUGH, troubles } from "@/lib/course-kit/teach-rules";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Course learning" };

const TABS: Record<KitId, string> = { ict: "HSC ICT", eng2: "English 2nd", eng1: "English 1st" };
const KINDS: [string, string][] = [["lesson", "Lessons"], ["check", "Checks"], ["lab", "Labs"], ["run", "Code runs"], ["challenge", "Challenges"], ["tutor", "Disha"]];
const n = (v: number | null | undefined) => (v ?? 0).toLocaleString("en-IN");

/** For the teachers of the built-in courses: where learners stop, which questions most get wrong. Counts of everyone together, never a person. */
export default async function CourseLearning({ params, searchParams }: PageProps<"/[lang]/admin/courses/learning">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireStaff(lang);
  const s = await searchParams;
  const asked = sp(s, "course");
  const id: KitId = asked && isKitId(asked) ? asked : "ict";
  const key = sp(s, "look");
  const course = await kitContent(id, true);
  const [stats, extra, look] = await Promise.all([kitLearning(id), id === "ict" ? ictExtras() : null, key ? kitLook(course, key) : null]);
  const base = `/${lang}/admin/courses/learning`;
  const to = (look?: string) => `${qs(base, { course: id, look })}${look ? "#look" : ""}`;

  const byKey = new Map(stats.rows.map((r) => [r.key, r]));
  const lessons = allLessons(course);
  const sets = course.sets?.items.flatMap((i) => i.rows.map((r) => ({ item: i, row: r }))) ?? [];
  const names = new Map<string, string>([
    ...lessons.map(({ key, lesson, chapter }): [string, string] => [key, `${chapter.n + 1 - course.kit.first}.${chapter.lessons.indexOf(lesson) + 1} ${lesson.title}`]),
    ...sets.map(({ item, row }): [string, string] => [row.key, `${item.name}: ${row.title}`]),
  ]);
  const stuck = troubles(stats.rows.filter((r) => names.has(r.key))).slice(0, 15);
  const act = Object.fromEntries(stats.activity.map((a) => [a.kind, a]));
  const items = (course.sets?.items ?? []).flatMap((i) => {
    const rows = i.rows.flatMap((r) => byKey.get(r.key) ?? []).filter((r) => r.tried > 0);
    const tried = rows.reduce((x, r) => x + r.tried, 0);
    return tried ? [{ id: i.id, name: i.name, tried, accuracy: Math.round(rows.reduce((x, r) => x + r.tried * (r.accuracy ?? 0), 0) / tried), worst: rows.filter((r) => r.tried >= ENOUGH).sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0))[0] }] : [];
  });
  const low = (x: number | null) => (x !== null && x < 60 ? "text-danger" : "");

  return (
    <>
      <AdminHeader
        title="Course learning"
        text="Where learners get stuck and which questions most get wrong, in the built-in courses. Counts of everyone together; nobody is named."
        action={<Link href={`/${lang}${course.kit.path}`} className="text-sm font-semibold underline" target="_blank">Open course ↗</Link>}
        tabs={<AdminTabs label="Course" items={KIT_LIST.map((k) => ({ href: qs(base, { course: k.id }), label: TABS[k.id], active: k.id === id }))} />}
      />
      <Numbers
        items={[
          { label: "Learners", value: n(stats.students) },
          { label: "Lessons finished", value: n(lessons.reduce((x, l) => x + (byKey.get(l.key)?.done ?? 0), 0)) },
          ...KINDS.filter(([k]) => act[k] || k !== "run").slice(0, 4).map(([k, label]) => ({ label: `${label}, 30 days`, value: n(act[k]?.n), sub: `${n(act[k]?.people)} people` })),
          ...(extra ? [{ label: "Saved projects", value: n(extra.projects) }] : []),
        ]}
      />

      {key && <LookAt look={look} back={to()} />}

      <Card className="mb-4">
        <h2 className="font-bold">Where they get stuck</h2>
        <p className="text-sm text-muted-foreground">Half or more stopped there over a week ago, or under 60% right. From {ENOUGH} learners on.</p>
        {stuck.length === 0 ? (
          <p className="mt-3 text-sm">Nothing stands out yet.</p>
        ) : (
          <ol className="mt-3 flex flex-col divide-y divide-border">
            {stuck.map((t) => (
              <li key={t.key}>
                <Link href={to(t.key)} className="-mx-2 flex min-h-12 flex-wrap items-center justify-between gap-x-4 rounded-xl px-2 py-2 hover:bg-muted/60">
                  <span className="min-w-0 font-medium">{names.get(t.key)}</span>
                  <span className="text-sm text-muted-foreground">
                    {[t.why.includes("stop") ? `${n(t.left)} of ${n(t.readers)} stopped` : "", t.why.includes("wrong") ? `${t.accuracy}% right` : ""].filter(Boolean).join(" · ")}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </Card>

      {items.length > 0 && (
        <>
          <h2 className="mb-2 font-bold">Practice by question</h2>
          <Table head={["Question", "Answered", "Right", "Hardest set"]} className="mb-4">
            {items.map((i) => (
              <tr key={i.id}>
                <td className="px-4 py-2.5 font-medium">{i.name}</td>
                <td className="px-4 py-2.5 tabular-nums">{n(i.tried)}</td>
                <td className={`px-4 py-2.5 tabular-nums ${low(i.accuracy)}`}>{i.accuracy}%</td>
                <td className="px-4 py-2.5">{i.worst ? <Link href={to(i.worst.key)} className="font-medium underline underline-offset-4">{names.get(i.worst.key)?.split(": ").slice(1).join(": ")} ({i.worst.accuracy}%)</Link> : "—"}</td>
              </tr>
            ))}
          </Table>
        </>
      )}

      <h2 className="mb-2 font-bold">Lessons ({n(lessons.length)})</h2>
      <Table head={["Lesson", "Readers", "Finished", "Right in its check"]}>
        {lessons.map((l) => {
          const r = byKey.get(l.key);
          return (
            <tr key={l.key}>
              <td className="px-4 py-2.5"><Link href={to(l.key)} className="font-medium hover:underline">{names.get(l.key)}</Link></td>
              <td className="px-4 py-2.5 tabular-nums">{n(r?.readers)}</td>
              <td className="px-4 py-2.5 tabular-nums">{n(r?.done)}</td>
              <td className={`px-4 py-2.5 tabular-nums ${low(r?.accuracy ?? null)}`}>{r?.accuracy != null ? `${r.accuracy}%` : "—"}</td>
            </tr>
          );
        })}
      </Table>

      {extra && extra.passes.length > 0 && (
        <Card className="mt-4">
          <h2 className="font-bold">Challenges passed</h2>
          <ul className="mt-2 grid gap-x-8 text-sm sm:grid-cols-2">
            {course.challenges.flatMap((c) => {
              const p = extra.passes.find((x) => x.challenge === c.key);
              return p ? [<li key={c.key} className="flex justify-between gap-3 border-b border-border py-2"><span className="min-w-0">{c.title}</span><span className="tabular-nums">{n(p.n)}</span></li>] : [];
            })}
          </ul>
        </Card>
      )}
    </>
  );
}

function LookAt({ look, back }: { look: Look | null; back: string }) {
  return (
    <section id="look" className="scroll-mt-20"><Card className="mb-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-bold">{look?.title ?? "Question by question"}</h2>
          {look && look.people > 0 && <p className="text-sm text-muted-foreground">The latest answers of {n(look.people)} learners. A wrong answer is shown when two or more gave it.</p>}
        </div>
        <Link href={back} scroll={false} className="inline-flex h-11 shrink-0 items-center rounded-full bg-muted px-4 text-sm font-semibold">Close</Link>
      </div>
      {!look ? (
        <p className="mt-3 text-sm">This one isn&apos;t marked place by place.</p>
      ) : look.people === 0 ? (
        <Empty>Nobody has answered it yet.</Empty>
      ) : (
        <ol className="mt-3 flex flex-col divide-y divide-border">
          {look.questions.map((q) => (
            <li key={q.at} className="flex gap-4 py-3">
              <span className={`w-12 shrink-0 text-lg font-bold tabular-nums ${q.rate >= 40 ? "text-danger" : "text-muted-foreground"}`}>{q.rate}%</span>
              <div className="min-w-0 text-[15px] leading-relaxed">
                <p className="font-medium">{q.q}</p>
                <p className="text-sm">Right: <b>{q.right}</b></p>
                {q.common.length > 0 && <p className="text-sm text-muted-foreground">Often written: {q.common.map((c) => `${c.said} (${c.n})`).join(", ")}</p>}
                {q.empty > 0 && <p className="text-sm text-muted-foreground">Left empty by {n(q.empty)}</p>}
                {q.why && <p className="text-sm text-muted-foreground">{q.why}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card></section>
  );
}
