#!/usr/bin/env node
/*
 * Load-test data on the staging branch (never production — refuses unless STAGING_DATABASE_URL is set
 * and differs from NEON_DATABASE_URL):
 *   - N students lt-<i>@loadtest.invalid with ready sessions (tokens derived from LOADTEST_KEY, so the
 *     load generator can rebuild them without a 20,000-line list), plus a password for the first
 *     SIGNIN_USERS, who sign in for real (captcha included);
 *   - one live exam of Q single-answer MCQs that opens at START_AT.
 * Writes scripts/loadtest/plan.json: the exam id, slug, question and option ids (with the right answers,
 * which the load generator uses to answer 60% correctly). The plan never leaves CI and the load generator.
 *
 * Env: STAGING_DATABASE_URL, LOADTEST_KEY, STUDENTS (20000), QUESTIONS (20), DURATION_MIN (20),
 *      START_IN_SEC (240), SPREAD_SEC (180), SIGNIN_USERS (200), SIGNIN_PASSWORD
 */
import { createHmac, randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";

import { hashPassword } from "better-auth/crypto";
import postgres from "postgres";

const url = process.env.STAGING_DATABASE_URL;
if (!url || url === process.env.NEON_DATABASE_URL) {
  console.log("::error::STAGING_DATABASE_URL is missing or points at production.");
  process.exit(1);
}
const key = process.env.LOADTEST_KEY;
if (!key) throw new Error("LOADTEST_KEY missing");
const STUDENTS = Number(process.env.STUDENTS || 20000);
const QUESTIONS = Number(process.env.QUESTIONS || 20);
const DURATION = Number(process.env.DURATION_MIN || 20);
const START_IN = Number(process.env.START_IN_SEC || 240);
const SPREAD = Number(process.env.SPREAD_SEC || 180);
const SIGNIN = Math.min(STUDENTS, Number(process.env.SIGNIN_USERS || 200));

/** Same derivation as loadgen/worker.mjs. */
export const tokenFor = (i) => createHmac("sha256", key).update(`session:${i}`).digest("hex").slice(0, 32);

const sql = postgres(url, { max: 4, prepare: false });
const t0 = Date.now();
try {
  // Students, in chunks (one statement per chunk).
  const now = new Date();
  const expires = new Date(Date.now() + 12 * 3_600_000);
  const CHUNK = 2000;
  for (let from = 0; from < STUDENTS; from += CHUNK) {
    const ids = Array.from({ length: Math.min(CHUNK, STUDENTS - from) }, (_, k) => from + k);
    await sql`insert into users ${sql(
      ids.map((i) => ({ id: `lt-${i}`, name: `Load Tester ${i}`, email: `lt-${i}@loadtest.invalid`, email_verified: true, role: "student", locale: "bn", created_at: now, updated_at: now })),
    )} on conflict (id) do nothing`;
    await sql`insert into sessions ${sql(
      ids.map((i) => ({ id: `lts-${i}`, user_id: `lt-${i}`, token: tokenFor(i), expires_at: expires, ip_address: null, user_agent: "loadtest", created_at: now, updated_at: now })),
    )} on conflict (id) do update set expires_at = excluded.expires_at`;
    // Skip first-run onboarding (one less request per student, like a returning student).
    await sql`insert into profiles ${sql(ids.map((i) => ({ user_id: `lt-${i}`, onboarded_at: now })), "user_id", "onboarded_at")} on conflict (user_id) do nothing`;
  }
  const hash = await hashPassword(process.env.SIGNIN_PASSWORD || "loadtest-password-1");
  if (SIGNIN) {
    await sql`insert into accounts ${sql(
      Array.from({ length: SIGNIN }, (_, i) => ({ id: `lta-${i}`, user_id: `lt-${i}`, account_id: `lt-${i}`, provider_id: "credential", password: hash, created_at: now, updated_at: now })),
    )} on conflict (id) do nothing`;
  }
  console.log(`seed: ${STUDENTS} students (${SIGNIN} with a password) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

  // The exam: Q single-answer MCQs, four options each.
  const questions = [];
  for (let q = 0; q < QUESTIONS; q++) {
    const [row] = await sql`insert into questions ${sql({ type: "mcq_single", evaluation: "rule", language: "bn", stem: `লোড টেস্ট প্রশ্ন ${q + 1}: ${q + 2} + ${q + 3} = ?`, marks: 1, status: "active" })} returning id`;
    const opts = [0, 1, 2, 3].map((o) => ({ question_id: row.id, label: "কখগঘ"[o], text: String(2 * q + 5 + (o === 0 ? 0 : o)), is_correct: o === 0, sort: o }));
    const made = await sql`insert into question_options ${sql(opts)} returning id, is_correct`;
    questions.push({ id: row.id, right: made.find((m) => m.is_correct).id, wrong: made.filter((m) => !m.is_correct).map((m) => m.id) });
  }
  const startsAt = new Date(Date.now() + START_IN * 1000);
  const slug = `loadtest-${Date.now().toString(36)}`;
  const [exam] = await sql`insert into exams ${sql({
    slug,
    title: "Load test — live exam",
    locale: "bn",
    mode: "live",
    status: "open",
    duration_minutes: DURATION,
    starts_at: startsAt,
    // A live exam's attempts end at ends_at at the latest (lib/exam/service.ts), so the window covers
    // the last start plus the full duration.
    ends_at: new Date(startsAt.getTime() + (SPREAD + 120 + DURATION * 60) * 1000),
    shuffle_questions: true,
    shuffle_options: true,
    max_attempts: 1,
  })} returning id`;
  await sql`insert into exam_questions ${sql(questions.map((q, sort) => ({ exam_id: exam.id, question_id: q.id, sort })))}`;
  const plan = { examId: exam.id, slug, startsAt: startsAt.toISOString(), durationMin: DURATION, spreadSec: SPREAD, students: STUDENTS, signin: SIGNIN, questions, runId: randomUUID() };
  writeFileSync("scripts/loadtest/plan.json", JSON.stringify(plan));
  console.log(`seed: live exam ${slug} with ${QUESTIONS} questions opens at ${startsAt.toISOString()} for ${DURATION} min`);
} finally {
  await sql.end();
}
