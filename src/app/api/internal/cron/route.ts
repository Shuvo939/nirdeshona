import { textOfRef } from "@/lib/help/study";
import { resumeRuns } from "@/lib/ai/eval";
import { runMaintenance } from "@/lib/exam/service";
import { draftWaiting } from "@/lib/grading/checks-admin";
import { isInternal, json } from "@/lib/http";
import { fillOldCosts } from "@/lib/ai/costs";
import { purgeFreeUse } from "@/lib/ai/free-use";
import { purgeWritingChecks } from "@/lib/writing/checks-store";
import { creditUpkeep } from "@/lib/credits";
import { purgeClearedMemory } from "@/lib/feed/learn";
import { nightlyPriorities } from "@/lib/quotes/nightly";
import { liveConfig } from "@/lib/help/config";
import { factsUpkeep } from "@/lib/course-kit/facts";
import { renewTests, tellPages } from "@/lib/course-kit/renew";
import { testsUpkeep } from "@/lib/course-kit/tests-file";
import { sendDishaWeek } from "@/lib/help/insights";
import { basisUpkeep, keysUpkeep } from "@/lib/help/learned";
import { explainRun } from "@/lib/exam/explain";
import { fillRun } from "@/lib/help/fill";
import { secondChecks } from "@/lib/help/second-check";
import { purgeReplies } from "@/lib/help/replies";
import { finishPurchases } from "@/lib/purchases";
import { publishDue } from "@/lib/content/schedule";
import { refreshPointsSnapshot } from "@/lib/points";
import { runDigests, runReminders } from "@/lib/notifications";
import { sendDailyQuotes } from "@/lib/quotes/daily";
import { purgeOldEvents } from "@/lib/moderation";
import { sweepQuotePictures } from "@/lib/admin/media";
import { purgeExpiredTrash } from "@/lib/trash";
import { runCircularReminders } from "@/lib/circulars";
import { flushSeen } from "@/lib/help/seen";
import { registryUpkeep } from "@/lib/registry/nightly";

// Every 3 hours (wrangler.jsonc triggers; each run wakes the Neon compute, so it stays rare): auto-submit expired attempts, re-queue stuck grading.
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  // Safety net for scheduled posts (the 10-minute autopilot run normally publishes them).
  const publish = await publishDue().catch(() => null);
  // Leaderboard snapshot (derived from activity; see lib/points).
  const points = await refreshPointsSnapshot().catch((e: unknown) => String(e).slice(0, 200));
  // Summary e-mails (09:00 Dhaka run only) and opted-in study reminders (lib/notifications).
  const digests = await runDigests().catch((e: unknown) => String(e).slice(0, 200));
  const reminders = await runReminders().catch((e: unknown) => String(e).slice(0, 200));
  // Quote of the day for people who asked for it at this hour (lib/quotes/daily).
  const quote = await sendDailyQuotes().catch((e: unknown) => String(e).slice(0, 200));
  // Priorities from what readers used since yesterday (03:00 Dhaka run only; lib/feed/priority).
  const priorities = await nightlyPriorities().catch((e: unknown) => String(e).slice(0, 200));
  // Saved circulars: deadline and exam reminders (09:00 Dhaka run only; lib/circulars).
  const circulars = await runCircularReminders().catch((e: unknown) => String(e).slice(0, 200));
  // Recycle bin: erase what has been in the trash for 30 days (lib/trash).
  const trash = await purgeExpiredTrash().catch((e: unknown) => String(e).slice(0, 200));
  // What Disha knows of the site, kept in step (lib/registry).
  const registry = await registryUpkeep().catch((e: unknown) => String(e).slice(0, 200));
  // What Disha answered in readers' browsers since the last run (lib/help/seen).
  const seen = await flushSeen().catch((e: unknown) => String(e).slice(0, 200));
  // What was asked of Disha and settled reports: 180 days unless Admin → Disha settings says otherwise (lib/help/replies). Then the owner's weekly summary (Friday 09:00 Dhaka run).
  const disha = await purgeReplies((await liveConfig()).settings.keepDays).catch((e: unknown) => String(e).slice(0, 200));
  // Answers asked for again are checked a second time, in a batch at half the price (lib/help/second-check).
  await keysUpkeep().catch((e: unknown) => console.error("[disha keys]", e));
  await basisUpkeep(textOfRef).catch((e: unknown) => console.error("[disha basis]", e));
  const dishaChecks = await secondChecks().catch((e: unknown) => String(e).slice(0, 200));
  // Disha's store, filled beforehand (lib/help/fill).
  const dishaFill = await fillRun().catch((e: unknown) => String(e).slice(0, 200));
  // Explanations for questions that have none (lib/exam/explain).
  const explained = await explainRun().catch((e: unknown) => String(e).slice(0, 200));
  const dishaWeek = await sendDishaWeek().catch((e: unknown) => String(e).slice(0, 200));
  // What members cleared from their feed's memory: 30 days (lib/feed/learn).
  const feed = await purgeClearedMemory().catch((e: unknown) => String(e).slice(0, 200));
  // Who may open what in the courses: the pages' file against the database (lib/course-kit/facts).
  const courses = await factsUpkeep()
    .then(async (ids) => {
      for (const id of ids) await tellPages(id);
      return ids;
    })
    .catch((e: unknown) => String(e).slice(0, 200));
  // What the question bank has for the courses' test pages (lib/course-kit/tests-file).
  const courseTests = await testsUpkeep()
    .then((ids) => (ids.forEach(renewTests), ids))
    .catch((e: unknown) => String(e).slice(0, 200));
  // Share pictures no quote has any more (lib/admin/media).
  const pictures = await sweepQuotePictures().catch((e: unknown) => String(e).slice(0, 200));
  // Content filter log: 180 days (lib/moderation).
  const moderation = await purgeOldEvents().catch((e: unknown) => String(e).slice(0, 200));
  // AI credits a crashed worker held on to go back; a balance that doesn't match its ledger is logged.
  await finishPurchases().catch((e: unknown) => console.error("[purchases] finish", e));
  const credits = await creditUpkeep().catch((e: unknown) => String(e).slice(0, 200));
  await fillOldCosts().catch((e: unknown) => console.error("[ai costs]", e));
  await purgeWritingChecks().catch((e: unknown) => console.error("[writing] purge", e));
  await purgeFreeUse().catch((e: unknown) => console.error("[free use] purge", e));
  // Model tests whose queue message was lost, and drafts of marking checks (lib/ai/eval, lib/grading/checks-admin).
  const ai = await Promise.all([resumeRuns(), draftWaiting()]).then(() => "ok", (e: unknown) => String(e).slice(0, 200));
  // Old deploys' page cache in R2 (lib/storage/next-cache; no database).
  return json({ ...(await runMaintenance()), ai, explained, publish, points, digests, reminders, quote, priorities, circulars, trash, moderation, credits, disha, dishaChecks, dishaFill, dishaWeek, feed, registry, seen, courses, courseTests, pictures });
}
