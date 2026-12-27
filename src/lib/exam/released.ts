import { sql, type SQL, type SQLWrapper } from "drizzle-orm";

/**
 * True for an exam whose results its students may see: no publish time, or the time has passed.
 * Everything that shows a student a score, a mistake or an answer outside the result page (stats,
 * coach, revision, Trash, data export) filters on it, so a mark never slips out early.
 */
export const released = (examId: SQLWrapper): SQL => sql`not exists (select 1 from exams rx where rx.id = ${examId} and rx.result_publish_at > now())`;
