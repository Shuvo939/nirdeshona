import { site } from "@/config/site";
import { getSessionUser } from "@/lib/auth/session";
import { examRoutine, getPlan, getSessions } from "@/lib/study/planner";
import { toIcs } from "@/lib/study/planner-rules";

/** The member's routine (weekly repeats) and exam routine (long exam windows shown as their first 3 hours) as an .ics file, for reminders in their own calendar app. */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const lang = new URL(req.url).searchParams.get("lang") === "en" ? "en" : "bn";
  const [plan, sessions, exams] = await Promise.all([getPlan(user.id), getSessions(user.id), examRoutine(user.id)]);
  const ics = toIcs({
    name: plan.title || (lang === "bn" ? "পড়ার রুটিন · নির্দেশনা" : "Study routine · Nirdeshona"),
    sessions,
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
