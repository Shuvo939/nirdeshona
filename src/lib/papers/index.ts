import "server-only";

import { and, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { after } from "next/server";

import { AiBudgetError, completeJson, completeJsonWithFile, configuredProviders, fileReaderConfigured, FILE_MAX_BYTES, type AiResponse } from "@/lib/ai";
import { db } from "@/lib/db";
import { chapters, levels, paperImports, questionAiMeta, questionOptions, questions, questionSources, subjects, users } from "@/lib/db/schema";
import { findDuplicates } from "@/lib/exam/bank";
import { bindings } from "@/lib/env";
import { judge, parseVerdicts, type Draft } from "@/lib/qgen/checks";
import { estimateCost, verificationPrompt } from "@/lib/qgen/prompt";
import { getObject } from "@/lib/storage/r2";

import { cleanOption, itemProblem, PAPER_PROMPT_VERSION, parseItems, readerPrompt, type PaperItem } from "./extract";

/*
 * Past-paper importer (docs/QUESTION_BANK.md, P5). An editor uploads a paper (PDF or image) and says what it is; the
 * job (qgen queue, or after the response in development) has Gemini transcribe it, keeps the MCQs that pass the checks,
 * skips exact copies already in the bank, and — where the paper prints no answer — lets a second model solve the
 * question. Every question is saved as `review` with a past-paper source (file, page, unverified). A person compares
 * each one with the page on /admin/questions/papers/<id>; only then is it published and shown as a verified past paper.
 */

export const IMPORT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export type ImportRequest = {
  fileKey: string;
  mime: string;
  fileName: string | null;
  subjectId: string;
  chapterId: string | null;
  authority: string | null;
  exam: string;
  year: number | null;
  paperRef: string | null;
  language: "bn" | "en";
};

export const importConfigured = fileReaderConfigured;

async function enqueue(importId: string) {
  const queue = bindings().QGEN_QUEUE;
  if (queue) await queue.send({ importId });
  else after(() => processPaperImport(importId).catch((e) => console.warn(`[papers] ${importId}: ${e}`)));
}

export async function requestImport(input: ImportRequest, userId: string): Promise<{ id: string } | { error: "not_configured" | "not_found" | "bad_file" }> {
  if (!importConfigured()) return { error: "not_configured" };
  if (!IMPORT_TYPES.includes(input.mime) || !input.fileKey.startsWith("past-papers/")) return { error: "bad_file" };
  const [subject] = await db.select({ id: subjects.id, levelId: subjects.levelId }).from(subjects).where(eq(subjects.id, input.subjectId));
  if (!subject) return { error: "not_found" };
  const [row] = await db
    .insert(paperImports)
    .values({ ...input, levelId: subject.levelId, promptVersion: PAPER_PROMPT_VERSION, requestedBy: userId })
    .returning({ id: paperImports.id });
  await enqueue(row.id);
  return { id: row.id };
}

/** Run an import again (it failed, or the budget ran out). Questions it already saved are skipped as duplicates. */
export async function retryImport(id: string): Promise<boolean> {
  const r = await db
    .update(paperImports)
    .set({ status: "queued", error: null, finishedAt: null })
    .where(and(eq(paperImports.id, id), inArray(paperImports.status, ["failed", "stopped"])))
    .returning({ id: paperImports.id });
  if (r.length) await enqueue(id);
  return r.length > 0;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ""));
  } catch {
    return null;
  }
}

const usage = (r: AiResponse) => ({
  calls: r.attempts.length,
  input: r.attempts.reduce((s, a) => s + (a.inputTokens ?? 0), 0),
  output: r.attempts.reduce((s, a) => s + (a.outputTokens ?? 0), 0),
  cost: r.attempts.reduce((s, a) => s + estimateCost(a.model, a.inputTokens, a.outputTokens), 0),
});

type Kept = { it: PaperItem; options: string[]; hash: string | null; similar: string | null };

/** Read the paper and save its questions. Expected failures are recorded on the import; throws only if the database is down. */
export async function processPaperImport(id: string): Promise<"done" | "failed" | "stopped" | "skipped"> {
  const [job] = await db
    .update(paperImports)
    .set({ status: "running" })
    .where(and(eq(paperImports.id, id), eq(paperImports.status, "queued")))
    .returning();
  if (!job) return "skipped";
  const finish = async (status: "done" | "failed" | "stopped", error: string | null = null) => {
    await db.update(paperImports).set({ status, error, finishedAt: new Date() }).where(eq(paperImports.id, id));
    return status;
  };
  const language = job.language === "en" ? "en" : "bn";
  const [subject] = await db.select({ nameBn: subjects.nameBn, nameEn: subjects.nameEn }).from(subjects).where(eq(subjects.id, job.subjectId));
  const subjectName = (language === "en" ? subject?.nameEn : subject?.nameBn) ?? "";

  const obj = await getObject("public", job.fileKey).catch(() => null);
  if (!obj) return finish("failed", "The uploaded file was not found in storage.");
  const data = await new Response(obj.body).arrayBuffer();
  if (data.byteLength > FILE_MAX_BYTES) return finish("failed", `The file is larger than ${Math.round(FILE_MAX_BYTES / 1024 / 1024)} MB. Split the PDF into parts and import each.`);

  const tally = { calls: 0, input: 0, output: 0, cost: 0 };
  const add = (u: ReturnType<typeof usage>) => {
    tally.calls += u.calls;
    tally.input += u.input;
    tally.output += u.output;
    tally.cost += u.cost;
  };

  // 1. Transcribe.
  let read: AiResponse;
  try {
    const p = readerPrompt({ exam: job.exam, authority: job.authority, year: job.year, paperRef: job.paperRef, subject: subjectName, language });
    read = await completeJsonWithFile({ system: p.system, user: p.user, maxOutputTokens: 32_000, temperature: 0, feature: "qgen" }, { data, mime: job.mime });
  } catch (err) {
    if (err instanceof AiBudgetError) return finish("stopped", "Today's AI budget for the question factory is used up (Settings → AI budget). Retry tomorrow or raise the cap.");
    return finish("failed", `Reading the paper failed: ${err instanceof Error ? err.message.slice(0, 300) : String(err)}`);
  }
  add(usage(read));
  const items = parseItems(parseJson(read.text));
  if (!items.length) return saveCounts(id, tally, { found: 0, made: 0, keyOnPaper: 0, dropped: 0, duplicates: 0, skipped: 0 }).then(() => finish("failed", "No questions could be read from this file."));

  // 2. Checks and duplicates.
  const mcqs = items.filter((i) => i.kind === "mcq");
  const kept: Kept[] = [];
  let dropped = 0;
  let duplicates = 0;
  const seen = new Set<string>();
  for (const it of mcqs) {
    const options = it.options.map(cleanOption);
    const cleaned = { ...it, options, correct: it.correct >= 0 && it.correct < options.length ? it.correct : -1 };
    if (itemProblem(cleaned)) {
      dropped++;
      continue;
    }
    const dup = await findDuplicates({ stem: cleaned.stem, options, subjectId: job.subjectId });
    if (dup.exact.length || (dup.hash && seen.has(dup.hash))) {
      duplicates++;
      continue;
    }
    if (dup.hash) seen.add(dup.hash);
    kept.push({ it: cleaned, options, hash: dup.hash, similar: dup.near[0]?.id ?? null });
  }

  // 3. A second model solves every question (it never sees the printed answer): it supplies the key where the
  //    paper has none, and flags printed keys it disagrees with.
  const drafts: Draft[] = kept.map((k) => ({ type: "mcq_single", stem: k.it.stem, options: k.options, correct: k.it.correct, explanation: "", difficulty: "medium", calc: null, topic: null }));
  let answers: ReturnType<typeof parseVerdicts> = [];
  let verifier: { provider: string; model: string } | null = null;
  for (let start = 0; start < drafts.length; start += 20) {
    const chunk = drafts.slice(start, start + 20).map((d, i) => ({ n: start + i + 1, d }));
    try {
      const p = verificationPrompt(chunk, subjectName, language);
      const v = await completeJson({ system: p.system, user: p.user, maxOutputTokens: 2500, temperature: 0, feature: "qgen" }, configuredProviders().filter((x) => x !== "gemini").length ? configuredProviders().filter((x) => x !== "gemini") : undefined);
      add(usage(v));
      answers = answers.concat(parseVerdicts(parseJson(v.text)));
      verifier = { provider: v.provider, model: v.model };
    } catch {
      // No answers for this chunk: those questions keep no key (or the printed one) and say so in the notes.
    }
  }

  // 4. Save as review questions with an unverified past-paper source.
  let made = 0;
  let keyOnPaper = 0;
  await db.transaction(async (tx) => {
    for (const [i, k] of kept.entries()) {
      const v = answers.find((a) => a.n === i + 1);
      let correct = k.it.correct;
      const notes: string[] = [];
      let verdict: string;
      let confidence: number | null = v?.confidence ?? null;
      if (k.it.keyOnPaper && correct >= 0) {
        keyOnPaper++;
        const j = judge(drafts[i], v, true);
        verdict = j.verdict;
        confidence = j.confidence;
        notes.push("Answer printed on the paper.");
        if (j.notes) notes.push(j.notes);
      } else if (v && v.answer >= 0 && v.answer < k.options.length && v.confidence >= 0.7) {
        correct = v.answer;
        verdict = "unsure";
        notes.push(`The paper prints no answer: the key was chosen by ${verifier?.model ?? "the AI"} — check it.`);
        if (v.issues.length) notes.push(v.issues.join("; "));
      } else {
        verdict = "none";
        notes.push("The paper prints no answer and the AI could not settle one: mark the correct option.");
      }
      if (k.it.unclear) notes.push("The scan was hard to read here — compare every word with the page.");
      if (k.similar) notes.push(`Similar to question ${k.similar}.`);
      const [q] = await tx
        .insert(questions)
        .values({
          levelId: job.levelId,
          subjectId: job.subjectId,
          chapterId: job.chapterId,
          type: "mcq_single",
          evaluation: "rule",
          language,
          // Order on the paper (the check page lists them as printed).
          sort: Math.min(i, 32_000),
          stem: k.it.stem,
          marks: 1,
          difficulty: "medium",
          board: job.authority,
          examYear: job.year,
          status: "review",
          textHash: k.hash ?? "",
          createdBy: job.requestedBy,
        })
        .returning({ id: questions.id });
      await tx.insert(questionOptions).values(k.options.map((text, sort) => ({ questionId: q.id, text, isCorrect: sort === correct, sort })));
      await tx.insert(questionSources).values({
        questionId: q.id,
        kind: "past_paper",
        authority: job.authority,
        exam: job.exam,
        year: job.year,
        paperRef: job.paperRef,
        fileKey: job.fileKey,
        page: k.it.page,
        note: k.it.number ? `Question ${k.it.number}` : null,
        importId: id,
        createdBy: job.requestedBy,
      });
      await tx.insert(questionAiMeta).values({
        questionId: q.id,
        provider: read.provider,
        model: read.model,
        promptVersion: PAPER_PROMPT_VERSION,
        verdict,
        verifierProvider: v ? (verifier?.provider ?? null) : null,
        verifierModel: v ? (verifier?.model ?? null) : null,
        confidence,
        notes: notes.join(" "),
        checks: ["transcribed", ...(k.it.keyOnPaper ? ["key_on_paper"] : [])],
        costUsd: kept.length ? tally.cost / kept.length : 0,
      });
      made++;
    }
  });
  await saveCounts(id, tally, { found: mcqs.length, made, keyOnPaper, dropped, duplicates, skipped: items.length - mcqs.length });
  return finish("done");
}

async function saveCounts(id: string, t: { calls: number; input: number; output: number; cost: number }, c: { found: number; made: number; keyOnPaper: number; dropped: number; duplicates: number; skipped: number }) {
  await db
    .update(paperImports)
    .set({
      ...c,
      calls: sql`${paperImports.calls} + ${t.calls}`,
      inputTokens: sql`${paperImports.inputTokens} + ${t.input}`,
      outputTokens: sql`${paperImports.outputTokens} + ${t.output}`,
      costUsd: sql`${paperImports.costUsd} + ${t.cost}`,
    })
    .where(eq(paperImports.id, id));
}

/** After a check: how many of the import's questions a person has verified against the page. */
export async function refreshVerified(importIds: string[]) {
  if (!importIds.length) return;
  await db
    .update(paperImports)
    .set({ verified: sql`(select count(*)::int from ${questionSources} s where s.import_id = ${paperImports.id} and s.verified_at is not null)` })
    .where(inArray(paperImports.id, importIds));
}

/* ---------------------------------------------------------------- admin reads */

export async function listImports(limit = 30) {
  return db
    .select({ imp: paperImports, subject: subjects.nameEn, level: levels.nameEn, node: chapters.nameBn, by: users.name })
    .from(paperImports)
    .innerJoin(subjects, eq(subjects.id, paperImports.subjectId))
    .leftJoin(levels, eq(levels.id, paperImports.levelId))
    .leftJoin(chapters, eq(chapters.id, paperImports.chapterId))
    .leftJoin(users, eq(users.id, paperImports.requestedBy))
    .orderBy(desc(paperImports.createdAt))
    .limit(limit);
}

export async function getImport(id: string) {
  const [row] = await db.select({ imp: paperImports, subject: subjects.nameEn }).from(paperImports).innerJoin(subjects, eq(subjects.id, paperImports.subjectId)).where(eq(paperImports.id, id));
  return row ?? null;
}

/** Imports the given questions came from (to refresh their verified counts). */
export async function importsOf(questionIds: string[]): Promise<string[]> {
  if (!questionIds.length) return [];
  const rows = await db
    .selectDistinct({ id: questionSources.importId })
    .from(questionSources)
    .where(and(inArray(questionSources.questionId, questionIds), isNotNull(questionSources.importId)));
  return rows.map((r) => r.id!).filter(Boolean);
}
