import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/lib/db";
import type { RubricCriterion } from "@/lib/db/schema";
import { isBoard, liveIds } from "@/lib/exam/custom";
import { allChecks, readyForChecks } from "@/lib/grading/checks";
import type { Locale } from "@/lib/i18n/config";
import { myClassNamed } from "@/lib/prefs";

import type { WritingCheck } from "./checks";
import type { BankCriterion, Part } from "./rules";

/*
 * Written questions of the question bank, to practise on in the written-answer check: a question on
 * its own, or a creative one with its parts. Never one of a live exam that isn't over. The marking
 * key stays on the server; the learner sees the model answer only with the result.
 */

export type BankRow = { id: string; stem: string; marks: number; parts: number; subject: string; chapter: string | null; board: string | null; year: number | null };
export type BankList = { rows: BankRow[]; subjects: { id: string; name: string; n: number }[]; more: boolean };
export type BankQuestion = { id: string; stem: string; level: string | null; parts: { label: string; question: string; marks: number }[] };

const PAGE = 20;

/** Checkable: every part is answered in words and has something to be judged on. */
const usable = sql`q.status = 'active' and q.parent_id is null and q.display is null and q.stem not like '%[[%' and q.id not in ${liveIds}
  and (
    (q.type = 'written' and exists (select 1 from rubrics r where r.question_id = q.id))
    or (q.type = 'creative' and exists (select 1 from questions c join rubrics r on r.question_id = c.id where c.parent_id = q.id and c.type = 'written')
        and (select count(*) from questions c where c.parent_id = q.id) between 1 and 4
        and not exists (select 1 from questions c where c.parent_id = q.id and (c.type not in ('written','short_answer') or c.display is not null or c.stem like '%[[%')))
  )`;

export async function bankList(userId: string, o: { q?: string; subjectId?: string; offset?: number; lang: Locale }): Promise<BankList> {
  const mine = await myClassNamed(userId).catch(() => null);
  const name = (t: "s" | "c") => (o.lang === "bn" ? sql.raw(`${t}.name_bn`) : sql.raw(`coalesce(${t}.name_en, ${t}.name_bn)`));
  const own = mine ? sql`(q.level_id = ${mine.levelId})` : sql`false`;
  const like = o.q?.trim() ? sql`and q.stem ilike ${`%${o.q.trim().replace(/[\\%_]/g, "\\$&")}%`}` : sql``;
  const [rows, subjects] = await Promise.all([
    db.execute<BankRow & { own: boolean }>(sql`
      select q.id, left(q.stem, 260) as stem, coalesce(nullif((select sum(c.marks) from questions c where c.parent_id = q.id), 0), q.marks)::float as marks,
        (select count(*) from questions c where c.parent_id = q.id)::int as parts, ${name("s")} as subject, ${name("c")} as chapter,
        case when ${isBoard} then q.board end as board, case when ${isBoard} then q.exam_year end as year
      from questions q join subjects s on s.id = q.subject_id left join chapters c on c.id = q.chapter_id
      where ${usable} and not s.hidden ${like} ${o.subjectId ? sql`and q.subject_id = ${o.subjectId}` : sql``}
      order by ${own} desc, q.exam_year desc nulls last, q.created_at desc, q.id
      limit ${PAGE + 1} offset ${o.offset ?? 0}`),
    o.offset
      ? []
      : db.execute<{ id: string; name: string; n: number }>(sql`
          select s.id, ${name("s")} || case when count(*) over (partition by s.slug) > 1 then ' (' || ${o.lang === "bn" ? sql`l.name_bn` : sql`l.name_en`} || ')' else '' end as name, count(*)::int as n
          from questions q join subjects s on s.id = q.subject_id join levels l on l.id = s.level_id
          where ${usable} and not s.hidden group by s.id, l.id order by bool_or(${own}) desc, n desc`),
  ]);
  const all = [...rows];
  return { rows: all.slice(0, PAGE).map((r) => ({ id: r.id, stem: r.stem, marks: Number(r.marks), parts: Number(r.parts), subject: r.subject, chapter: r.chapter, board: r.board, year: r.year })), subjects: [...subjects].map((s) => ({ id: s.id, name: s.name, n: Number(s.n) })), more: all.length > PAGE };
}

type Loaded = { q: BankQuestion; criteria: BankCriterion[]; key: string; /** Approved by a teacher for every part; else our AI writes them from the criteria. */ checks: WritingCheck[] | null; subject: string | null };

/** One question with its marking key (server only), or null when it can't be practised now. */
export async function bankQuestion(id: string): Promise<Loaded | null> {
  const [q] = await db.execute<{ id: string; stem: string; type: string; marks: number; level: string | null; subject: string | null }>(sql`
    select q.id, q.stem, q.type::text as type, q.marks::float as marks, coalesce(pl.slug, l.slug) as level, s.slug as subject
    from questions q left join subjects s on s.id = q.subject_id left join levels l on l.id = q.level_id left join levels pl on pl.id = l.parent_id where q.id = ${id} and ${usable}`);
  if (!q) return null;
  type Row = { id: string; label: string | null; stem: string; marks: number; model: string | null; points: string[] | null; criteria: RubricCriterion[] | null; status: string | null; accepted: string[] | null };
  const cols = sql`c.id, c.part_label as label, c.stem, c.marks::float as marks, r.model_answer as model, r.key_points as points, r.criteria, r.checks_status as status, k.accepted
    from questions c left join lateral (select * from rubrics r where r.question_id = c.id order by r.version desc limit 1) r on true left join answer_keys k on k.question_id = c.id`;
  const parts = [...(await db.execute<Row>(q.type === "creative" ? sql`select ${cols} where c.parent_id = ${id} order by c.sort, c.part_label` : sql`select ${cols} where c.id = ${id}`))];
  if (!parts.length) return null;
  const single = parts.length === 1 && q.type !== "creative";
  const criteria: BankCriterion[] = [];
  parts.forEach((p, i) => {
    const marks = Number(p.marks);
    const own = (p.criteria ?? []).filter((c) => c.name && Number(c.maxScore) > 0).map((c) => ({ part: i, name: c.description ? `${c.name}: ${c.description}`.slice(0, 160) : c.name, max: Number(c.maxScore) }));
    // A rubric that doesn't add up (or none): the part is judged as one whole.
    const fits = own.length && Math.abs(own.reduce((s, c) => s + c.max, 0) - marks) < 0.01;
    criteria.push(...(fits ? own : [{ part: i, name: "সঠিক ও পূর্ণ উত্তর", max: marks }]));
  });
  const key = parts
    .map((p) => {
      const text = p.model?.trim() || (p.accepted ?? []).slice(0, 3).join(" / ") || (p.points ?? []).join("; ");
      return single ? text : `${p.label ?? ""}. ${text}`;
    })
    .join("\n\n");
  const approved = parts.map((p) => ({ criteria: p.criteria ?? [], checksStatus: p.status ?? "" }));
  // Ids are only unique inside one rubric, so each part puts its own sign before them.
  const sign = (part: number, id: string) => `p${part + 1}-${id}`;
  const checks = approved.every((r, i) => readyForChecks(r, Number(parts[i].marks)))
    ? approved.flatMap((r, part) => allChecks(r.criteria).map((k) => ({ ...k, id: sign(part, k.id), part, ...(k.dependsOn ? { dependsOn: sign(part, k.dependsOn) } : {}) })))
    : null;
  return {
    checks,
    subject: q.subject,
    q: { id: q.id, stem: q.stem, level: q.level, parts: parts.map((p, i) => ({ label: single ? "" : (p.label ?? String(i + 1)), question: single ? "" : p.stem, marks: Number(p.marks) })) },
    criteria,
    key,
  };
}

/** The typed answers put on the bank's own question: its marks and wording never come from the browser. */
export const withAnswers = (q: BankQuestion, answers: string[]): Part[] => q.parts.map((p, i) => ({ ...p, answer: answers[i] ?? "" }));
