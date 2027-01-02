import { logActivity } from "@/lib/audit";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { allLearned, type LearnedRow } from "@/lib/help/learned";

const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

/** Disha's learned answers as CSV, in the columns the import reads. */
export async function GET() {
  const me = await getSessionUser();
  if (!me || !roleAtLeast(me.role, "editor")) return new Response("forbidden", { status: 403 });
  const line = (r: LearnedRow) => [r.question, r.answers[0] ?? "", r.answers[1] ?? "", r.answers[2] ?? "", r.locale, r.kind, r.keywords.join("|"), r.aliases.join("|"), r.status, r.source, String(r.uses), String(r.helped), String(r.unhelpful)].map(cell).join(",");
  const pages = allLearned();
  const out = new TextEncoder();
  let count = 0;
  const body = new ReadableStream<Uint8Array>({
    start: (c) => c.enqueue(out.encode("\ufeffquestion,answer,answer_2,answer_3,language,kind,keywords,aliases,status,source,used,helpful,not_helpful\r\n")),
    async pull(c) {
      const { value: rows, done } = await pages.next();
      if (!done) {
        count += rows.length;
        return c.enqueue(out.encode(rows.map((r) => `${line(r)}\r\n`).join("")));
      }
      await logActivity(me.id, "sathi.export", undefined, { count });
      c.close();
    },
  });
  return new Response(body, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="disha-answers-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" },
  });
}
