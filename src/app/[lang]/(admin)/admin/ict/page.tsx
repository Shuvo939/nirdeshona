import { notFound } from "next/navigation";

import { AdminHeader, Card, Numbers, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { requireRole } from "@/lib/auth/session";
import { ictBank } from "@/lib/ict/bank";
import { kitContent } from "@/lib/course-kit/all";
import { allLessons } from "@/lib/course-kit/content";
import { ictAdminStats } from "@/lib/ict/progress";
import { formatNumber, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "HSC ICT" };

/**
 * HSC ICT at a glance: how many students, which lessons they finish and where checks go wrong,
 * code runs and labs (counts only — code runs in browsers, never on our servers), challenge
 * passes, and the question-bank chapters the course links to.
 */
export default async function IctAdmin({ params }: PageProps<"/[lang]/admin/ict">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const [s, bank, course] = await Promise.all([ictAdminStats(), ictBank(), kitContent("ict", true)]);
  const lessons = allLessons(course);
  const n = (v: number | null | undefined) => formatNumber(v ?? 0, "en");
  const act = Object.fromEntries(s.activity.map((a) => [a.kind, a]));
  const byLesson = new Map(s.perLesson.map((r) => [r.lesson, r]));
  return (
    <>
      <AdminHeader
        title="HSC ICT"
        text="The course is written in the repository (src/lib/ict/content, reviewed in pull requests); this page shows how students use it. Student code runs only in their browsers."
        action={
          <Link href={`/${lang}/ict`} className="text-sm font-semibold underline" target="_blank">
            Open course ↗
          </Link>
        }
      />
      <Numbers
        items={[
          { label: "Students", value: n(s.students) },
          { label: "Lessons finished", value: n(s.lessonsDone) },
          { label: "Saved projects", value: n(s.projects) },
          { label: "Challenge passes", value: n(s.passes.reduce((x, p) => x + p.n, 0)) },
        ]}
      />
      <Card className="mb-4">
        <h2 className="font-bold">Last 30 days</h2>
        <div className="mt-2 grid gap-2 text-sm sm:grid-cols-3 lg:grid-cols-6">
          {["lesson", "check", "lab", "run", "challenge", "tutor"].map((k) => (
            <div key={k} className="rounded-2xl bg-muted/60 p-3">
              <p className="text-xs font-semibold capitalize text-muted-foreground">{k === "run" ? "code runs" : k === "tutor" ? "AI tutor" : k}</p>
              <p className="font-mono text-lg font-bold">{n(act[k]?.n)}</p>
              <p className="text-xs text-muted-foreground">{n(act[k]?.people)} people</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">AI tutor calls count towards each member&apos;s own allowance and appear in Usage under &ldquo;tutor&rdquo;.</p>
      </Card>
      <h2 className="mb-2 font-bold">Lessons ({n(lessons.length)})</h2>
      <Table head={["Lesson", "Readers", "Finished", "Check accuracy"]}>
        {lessons.map(({ key, lesson, chapter }) => {
          const r = byLesson.get(key);
          return (
            <tr key={key} className="border-t border-border">
              <td className="px-4 py-2.5">
                <Link href={`/${lang}/ict/${chapter.slug}/${lesson.slug}`} className="font-medium hover:underline" target="_blank">
                  {chapter.n}. {lesson.title}
                </Link>
              </td>
              <td className="px-4 py-2.5 font-mono">{n(r?.readers)}</td>
              <td className="px-4 py-2.5 font-mono">{n(r?.done)}</td>
              <td className={`px-4 py-2.5 font-mono ${r?.accuracy != null && r.accuracy < 60 ? "text-danger" : ""}`}>{r?.accuracy != null ? `${r.accuracy}%` : "—"}</td>
            </tr>
          );
        })}
      </Table>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-bold">Challenges</h2>
          <ul className="mt-2 flex flex-col divide-y divide-border text-sm">
            {course.challenges.map((c) => (
              <li key={c.key} className="flex justify-between py-1.5">
                <span>{c.title}</span>
                <span className="font-mono">{n(s.passes.find((p) => p.challenge === c.key)?.n)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-bold">Question bank (HSC → ICT)</h2>
          {!bank ? (
            <p className="mt-2 text-sm text-danger">No HSC ICT subject in the syllabus — chapter quizzes fall back to the general quiz builder.</p>
          ) : (
            <ul className="mt-2 flex flex-col divide-y divide-border text-sm">
              {[1, 2, 3, 4, 5, 6].map((k) => (
                <li key={k} className="flex justify-between py-1.5">
                  <span>Chapter {k}</span>
                  <span className="font-mono">{bank.chapters[k] ? `${n(bank.chapters[k].questions)} active questions` : "not linked"}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href={`/${lang}/admin/questions`} className="mt-3 inline-block text-sm font-semibold underline">
            Question bank →
          </Link>
        </Card>
      </div>
    </>
  );
}
