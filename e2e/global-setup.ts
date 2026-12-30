import { createHmac, randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";

import postgres from "postgres";

/*
 * Test accounts and their signed-in browser state. Users and sessions are written straight into
 * the database (no e-mail codes), with the same signed cookie Better Auth sets. Only ever against a
 * test database: DATABASE_URL must be local (CI's Postgres service) unless E2E_ALLOW_REMOTE_DB=1.
 */

export const ACCOUNTS = {
  student: { id: "e2e-student", name: "E2E Student", email: "e2e-student@example.test", role: "student" },
  admin: { id: "e2e-admin", name: "E2E Admin", email: "e2e-admin@example.test", role: "admin" },
  // Opens the owner-only console pages in the page sweep (test database only).
  owner: { id: "e2e-owner", name: "E2E Owner", email: "e2e-owner@example.test", role: "super_admin" },
  editor: { id: "e2e-editor", name: "E2E Editor", email: "e2e-editor@example.test", role: "editor" },
  // Instructors: members with the granted teacher role (users.role stays "student"), own work only.
  teacherA: { id: "e2e-teacher-a", name: "E2E Teacher A", email: "e2e-teacher-a@example.test", role: "student" },
  teacherB: { id: "e2e-teacher-b", name: "E2E Teacher B", email: "e2e-teacher-b@example.test", role: "student" },
} as const;

/** Draft exams owned by each instructor, for the permission tests (e2e/permissions.spec.ts). */
export const OWN_EXAMS = { teacherA: "e2e-own-a", teacherB: "e2e-own-b" } as const;
/** And a draft course and a draft question each (found by these, see global setup). */
export const OWN_COURSES = { teacherA: "e2e-own-course-a", teacherB: "e2e-own-course-b" } as const;
export const OWN_QUESTIONS = { teacherA: "E2E A: which river flows past Dhaka city?", teacherB: "E2E B: কোন গ্রহকে লাল গ্রহ বলা হয়?" } as const;

/** A published quote whose source nobody has found (the starter quotes are all checked). */
export const UNSURE_QUOTE = "ই-টু-ই পরীক্ষার বাণী, যার উৎস এখনো মেলেনি";

export const authFile = (who: keyof typeof ACCOUNTS) => `e2e/.auth/${who}.json`;

export default async function globalSetup() {
  const url = process.env.DATABASE_URL;
  const secret = process.env.AUTH_SECRET;
  if (!url || !secret) throw new Error("e2e: DATABASE_URL and AUTH_SECRET are required");
  const host = new URL(url).hostname;
  if (!["localhost", "127.0.0.1", "postgres"].includes(host) && process.env.E2E_ALLOW_REMOTE_DB !== "1") {
    throw new Error(`e2e: refusing to write test data to ${host}. Use a local/test database (or set E2E_ALLOW_REMOTE_DB=1 for a throw-away branch).`);
  }
  const base = new URL(process.env.E2E_BASE_URL ?? "http://localhost:3000");
  const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  try {
    mkdirSync("e2e/.auth", { recursive: true });
    await sql`insert into quotes (locale, text, author, status) select 'bn', ${UNSURE_QUOTE}, 'ই-টু-ই লেখক', 'published'::publish_status
              where not exists (select 1 from quotes where text = ${UNSURE_QUOTE})`;
    for (const [who, a] of Object.entries(ACCOUNTS) as [keyof typeof ACCOUNTS, (typeof ACCOUNTS)[keyof typeof ACCOUNTS]][]) {
      await sql`insert into users (id, name, email, email_verified, role) values (${a.id}, ${a.name}, ${a.email}, true, ${a.role})
                on conflict (id) do update set role = excluded.role, banned = false`;
      // Fresh state for every run: the planner test starts from an empty routine.
      await sql`delete from study_sessions where user_id = ${a.id}`;
      await sql`delete from study_plans where user_id = ${a.id}`;
      await sql`delete from study_tasks where user_id = ${a.id}`;
      await sql`delete from study_focus where user_id = ${a.id}`;
      const token = randomBytes(24).toString("hex");
      // Staff sessions count as already verified with the e-mailed sign-in code.
      await sql`insert into sessions (id, user_id, token, expires_at, two_factor_verified_at)
                values (${`e2e-${who}-${token.slice(0, 8)}`}, ${a.id}, ${token}, now() + interval '1 day', now())`;
      const value = encodeURIComponent(`${token}.${createHmac("sha256", secret).update(token).digest("base64")}`);
      writeFileSync(
        authFile(who),
        JSON.stringify({
          cookies: [{ name: "nd.session_token", value, domain: base.hostname, path: "/", expires: Math.floor(Date.now() / 1000) + 86_400, httpOnly: true, secure: false, sameSite: "Lax" }],
          origins: [],
        }),
      );
    }
    // The student studies the built-in courses; teacher B is in none (e2e/enrol.spec.ts).
    await sql`insert into enrollments (user_id, course_id) select ${ACCOUNTS.student.id}, id from courses where builtin is not null on conflict do nothing`;
    await sql`delete from enrollments where user_id = ${ACCOUNTS.teacherB.id}`;
    // Instructors and their own draft exams (copied from the demo exam, no questions).
    for (const who of ["teacherA", "teacherB"] as const) {
      await sql`insert into user_roles (user_id, role) values (${ACCOUNTS[who].id}, 'teacher') on conflict do nothing`;
      await sql`delete from exams where slug = ${OWN_EXAMS[who]}`;
      await sql`
        insert into exams select (jsonb_populate_record(null::exams, to_jsonb(e) || jsonb_build_object(
          'id', gen_random_uuid(), 'slug', ${OWN_EXAMS[who]}::text, 'title', ${`E2E exam of ${who}`}::text, 'mode', 'practice', 'status', 'draft',
          'competition', false, 'guest_access', false, 'created_by', ${ACCOUNTS[who].id}::text))).*
        from exams e where e.slug = 'ssc-demo-practice'`;
      // A draft course (no modules) and a draft written question, copied from the seeded content.
      await sql`delete from courses where slug = ${OWN_COURSES[who]}`;
      await sql`
        insert into courses select (jsonb_populate_record(null::courses, to_jsonb(c) || jsonb_build_object(
          'id', gen_random_uuid(), 'slug', ${OWN_COURSES[who]}::text, 'title', ${`E2E course of ${who}`}::text, 'status', 'draft',
          'featured', false, 'created_by', ${ACCOUNTS[who].id}::text, 'instructor_id', null))).*
        from (select * from courses order by created_at limit 1) c`;
      await sql`delete from questions where stem = ${OWN_QUESTIONS[who]}`;
      const [tpl] = await sql<{ id: string }[]>`
        select id from questions where parent_id is null and type = 'mcq_single' and exists (select 1 from question_options o where o.question_id = questions.id and o.is_correct) order by created_at limit 1`;
      const [q] = await sql<{ id: string }[]>`
        insert into questions select (jsonb_populate_record(null::questions, to_jsonb(q) || jsonb_build_object(
          'id', gen_random_uuid(), 'stem', ${OWN_QUESTIONS[who]}::text, 'status', 'draft', 'text_hash', null,
          'created_by', ${ACCOUNTS[who].id}::text, 'updated_at', now() - interval '1 day'))).*
        from questions q where q.id = ${tpl.id} returning id`;
      await sql`
        insert into question_options select (jsonb_populate_record(null::question_options, to_jsonb(o) || jsonb_build_object(
          'id', gen_random_uuid(), 'question_id', ${q.id}::text))).*
        from question_options o where o.question_id = ${tpl.id}`;
    }

    // The demo practice exam doubles as the embeddable quiz (guest access on).
    await sql`update exams set guest_access = true where slug = 'ssc-demo-practice'`;

    // A finished competition with its merit list out (copied from the demo exam), for the result PDFs.
    await sql`delete from exams where slug = 'e2e-competition'`;
    const [comp] = await sql<{ id: string }[]>`
      insert into exams select (jsonb_populate_record(null::exams, to_jsonb(e) || jsonb_build_object(
        'id', gen_random_uuid(), 'slug', 'e2e-competition', 'title', 'ই-টু-ই বিজ্ঞান অলিম্পিয়াড', 'mode', 'live', 'status', 'closed',
        'competition', true, 'merit_count', 2, 'guest_access', false,
        'starts_at', now() - interval '3 days', 'ends_at', now() - interval '2 days'))).*
      from exams e where e.slug = 'ssc-demo-practice' returning id`;
    if (comp) {
      const people = [
        { user: ACCOUNTS.student.id, name: "তাসনিম জাহান", inst: "রাজশাহী ক্যাডেট কলেজ", score: 9 },
        { user: ACCOUNTS.admin.id, name: "Rahim Uddin", inst: "Dhaka College", score: 7 },
        // More entrants (participation certificates), so two institutions reach the ranking's minimum of 3.
        ...[1, 2, 3, 4].map((k) => ({ user: `e2e-entrant-${k}`, name: `Entrant ${k}`, inst: k <= 2 ? "dhaka college." : "রাজশাহী  ক্যাডেট কলেজ", score: 3 + k })),
      ];
      for (const k of [1, 2, 3, 4]) {
        await sql`insert into users (id, name, email, email_verified, role) values (${`e2e-entrant-${k}`}, ${`Entrant ${k}`}, ${`e2e-entrant-${k}@example.test`}, true, 'student') on conflict (id) do nothing`;
      }
      for (const [i, p] of people.entries()) {
        await sql`insert into competition_entries (exam_id, user_id, full_name, phone, institution) values (${comp.id}, ${p.user}, ${p.name}, '01700000000', ${p.inst})`;
        await sql`insert into competition_certificates (serial, exam_id, user_id, kind, rank, of, score, max_score, name_on_certificate, institution, exam_title)
          values (${`NC-E2E-${randomBytes(4).toString("hex").toUpperCase()}`}, ${comp.id}, ${p.user}, ${i < 2 ? "merit" : "participation"}, ${i + 1}, ${people.length}, ${p.score}, 10, ${p.name}, ${p.inst}, 'ই-টু-ই বিজ্ঞান অলিম্পিয়াড')`;
      }
    }

    // The student has answered twelve questions of one subject, five of them wrong: something for the coach and the results page.
    await sql`delete from exams where slug = 'e2e-practised'`;
    const [practised] = await sql<{ id: string }[]>`
      insert into exams select (jsonb_populate_record(null::exams, to_jsonb(e) || jsonb_build_object(
        'id', gen_random_uuid(), 'slug', 'e2e-practised', 'title', 'ই-টু-ই অনুশীলন', 'mode', 'practice', 'status', 'closed',
        'custom', true, 'guest_access', false, 'created_by', ${ACCOUNTS.student.id}::text))).*
      from exams e where e.slug = 'ssc-demo-practice' returning id`;
    const asked = await sql<{ id: string }[]>`
      with best as (select subject_id, chapter_id from questions where status = 'active' and parent_id is null and type = 'mcq_single' and subject_id is not null group by 1, 2 order by count(*) desc limit 1)
      select q.id from questions q join best b on b.subject_id = q.subject_id and b.chapter_id is not distinct from q.chapter_id
      where q.status = 'active' and q.parent_id is null and q.type = 'mcq_single' order by q.created_at, q.id limit 12`;
    const [done] = await sql<{ id: string }[]>`
      insert into exam_attempts (exam_id, user_id, status, started_at, expires_at, submitted_at, graded_at, layout, total_score, max_score)
      values (${practised.id}, ${ACCOUNTS.student.id}, 'graded', now() - interval '1 day', now() - interval '1 day', now() - interval '1 day', now() - interval '1 day',
        ${sql.json({ questions: asked.map((q) => q.id), options: {} })}, ${Math.max(0, asked.length - 5)}, ${asked.length}) returning id`;
    for (const [i, q] of asked.entries())
      await sql`insert into attempt_answers (attempt_id, question_id, status, score, max_score, response)
        select ${done.id}, ${q.id}, 'graded', ${i < 5 ? 0 : 1}, 1, jsonb_build_object('optionIds', jsonb_build_array(o.id))
        from question_options o where o.question_id = ${q.id} and o.is_correct = ${i >= 5} order by o.sort limit 1`;

    // One exam taken twice (2 of 5, then 3 with one left out) and one that still waits for a mark: the results page.
    await sql`delete from exams where slug in ('e2e-again', 'e2e-waiting')`;
    const five = asked.slice(0, 5).map((q) => q.id);
    const optionRows = await sql<{ q: string; o: string[] }[]>`select question_id as q, array_agg(id order by sort) as o from question_options where question_id = any(${five}) group by 1`;
    const fiveOptions = Object.fromEntries(optionRows.map((r) => [r.q, r.o]));
    for (const [slug, title, tries] of [
      ["e2e-again", "ই-টু-ই দুবার দেওয়া", [["graded", "9 days", ["r", "r", "w", "w", "w"]], ["graded", "2 days", ["r", "r", "r", "w", "s"]]]],
      ["e2e-waiting", "ই-টু-ই অসম্পূর্ণ", [["grading", "3 days", ["r", "r", "w", "w", "p"]]]],
    ] as const) {
      const [exam] = await sql<{ id: string }[]>`
        insert into exams select (jsonb_populate_record(null::exams, to_jsonb(e) || jsonb_build_object(
          'id', gen_random_uuid(), 'slug', ${slug}::text, 'title', ${title}::text, 'mode', 'live', 'status', 'closed', 'custom', false, 'guest_access', false, 'pass_marks', null))).*
        from exams e where e.slug = 'ssc-demo-practice' returning id`;
      for (const [no, [status, ago, marks]] of tries.entries()) {
        const [a] = await sql<{ id: string }[]>`
          insert into exam_attempts (exam_id, user_id, attempt_no, status, started_at, expires_at, submitted_at, graded_at, layout, total_score, max_score)
          values (${exam.id}, ${ACCOUNTS.student.id}, ${no + 1}, ${status}, now() - ${ago}::interval, now() - ${ago}::interval, now() - ${ago}::interval + interval '4 minutes', now(),
            ${sql.json({ questions: five, options: fiveOptions })}, ${marks.filter((m) => m === "r").length}, 5) returning id`;
        for (const [i, m] of marks.entries())
          await sql`insert into attempt_answers (attempt_id, question_id, status, score, max_score, time_spent_ms, response)
            values (${a.id}, ${five[i]}, ${{ r: "graded", w: "graded", s: "unanswered", p: "needs_review" }[m]}, ${m === "p" ? null : m === "r" ? 1 : 0}, 1, ${(i + 2) * 7000},
              ${m === "s" ? null : sql`(select jsonb_build_object('optionIds', jsonb_build_array(o.id)) from question_options o where o.question_id = ${five[i]} and o.is_correct = ${m === "r"} order by o.sort limit 1)`})`;
      }
    }

    // An open institution quiz (unlisted; registering needs the join code).
    await sql`delete from exams where slug = 'e2e-institution'`;
    await sql`
      insert into exams select (jsonb_populate_record(null::exams, to_jsonb(e) || jsonb_build_object(
        'id', gen_random_uuid(), 'slug', 'e2e-institution', 'title', 'ই-টু-ই স্কুল কুইজ', 'mode', 'live', 'status', 'open',
        'competition', true, 'merit_count', 3, 'guest_access', false, 'join_code', 'E2EQZ7', 'slotted', false,
        'starts_at', now() - interval '1 hour', 'ends_at', now() + interval '2 days'))).*
      from exams e where e.slug = 'ssc-demo-practice'`;

    // An institution (admin = the admin account; the student joins in the test) with a linked quiz.
    await sql`delete from exams where slug in ('e2e-inst-linked', 'e2e-inst-open')`;
    await sql`delete from institutions where slug = 'e2e-school'`;
    const [inst] = await sql<{ id: string }[]>`
      insert into institutions (slug, name, student_code, teacher_code, created_by)
      values ('e2e-school', 'ই-টু-ই আদর্শ বিদ্যালয়', 'E2ESTU', 'E2ETCH', ${ACCOUNTS.admin.id}) returning id`;
    await sql`insert into institution_members (institution_id, user_id, role) values (${inst.id}, ${ACCOUNTS.admin.id}, 'admin')`;
    const [linked] = await sql<{ id: string }[]>`
      insert into exams select (jsonb_populate_record(null::exams, to_jsonb(e) || jsonb_build_object(
        'id', gen_random_uuid(), 'slug', 'e2e-inst-linked', 'title', 'ই-টু-ই শ্রেণি কুইজ', 'mode', 'live', 'status', 'open',
        'competition', true, 'merit_count', 3, 'guest_access', false, 'join_code', 'E2ELNK', 'slotted', false, 'institution_id', ${inst.id}::text,
        'starts_at', now() - interval '1 hour', 'ends_at', now() + interval '2 days'))).*
      from exams e where e.slug = 'ssc-demo-practice' returning id`;
    // A student member who already took it (7 of 10), for the results table and averages.
    await sql`insert into institution_members (institution_id, user_id, role) values (${inst.id}, 'e2e-entrant-1', 'student')`;
    await sql`insert into competition_entries (exam_id, user_id, full_name, phone, institution) values (${linked.id}, 'e2e-entrant-1', 'Entrant 1', '01700000000', 'ই-টু-ই আদর্শ বিদ্যালয়')`;
    await sql`insert into exam_attempts (exam_id, user_id, status, expires_at, submitted_at, graded_at, layout, total_score, max_score)
              values (${linked.id}, 'e2e-entrant-1', 'graded', now(), now(), now(), '{"questions":[],"options":{}}', 7, 10)`;
    await sql`
      insert into exams select (jsonb_populate_record(null::exams, to_jsonb(e) || jsonb_build_object(
        'id', gen_random_uuid(), 'slug', 'e2e-inst-open', 'title', 'ই-টু-ই উন্মুক্ত কুইজ', 'mode', 'live', 'status', 'open',
        'competition', true, 'merit_count', 3, 'guest_access', false, 'slotted', false,
        'starts_at', now() - interval '1 hour', 'ends_at', now() + interval '2 days'))).*
      from exams e where e.slug = 'ssc-demo-practice'`;
  } finally {
    await sql.end();
  }
}
