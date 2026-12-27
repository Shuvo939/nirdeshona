import { site } from "@/config/site";
import { getSessionUser } from "@/lib/auth/session";
import { examRoutine, getPlan, getSessions, getTasks } from "@/lib/study/planner";
import { addDays, dhakaNow, toIcs } from "@/lib/study/planner-rules";

/** The member's routine (weekly repeats), the open tasks of the coming weeks and exam routine (long exam windows shown as their first 3 hours) as an .ics file, for reminders in their own calendar app. */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const lang = new URL(req.url).searchParams.get("lang") === "en" ? "en" : "bn";
  const today = dhakaNow().day;
  const [plan, sessions, tasks, exams] = await Promise.all([getPlan(user.id), getSessions(user.id), getTasks(user.id, today, addDays(today, 60)), examRoutine(user.id)]);
  const ics = toIcs({
    name: plan.title || (lang === "bn" ? "পড়ার রুটিন · নির্দেশনা" : "Study routine · Nirdeshona"),
    sessions,
    tasks: tasks.flatMap((t) => (t.done || !t.day ? [] : [{ ...t, day: t.day }])),
    exams: exams.map((e) => ({ id: e.id, title: e.title, startsAt: e.startsAt, endsAt: new Date(Math.min(e.endsAt.getTime(), e.startsAt.getTime() + 3 * 3_600_000)), url: `${site.url}/${lang}/exams/${e.slug}` })),
  });
  return new Response(ics, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": 'attachment; filename="nirdeshona-study.ics"',
      "cache-control": "private, no-store",
    },
  });
}
