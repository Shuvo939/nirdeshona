"use client";

import { CheckCircle2, Download, FileUp, Loader2, XCircle } from "@/components/icons";
import Link from "@/components/ui/link";
import { useState, useTransition } from "react";

import { importQuestions, type ImportPreview } from "@/app/actions/exams";
import { CSV_TEMPLATE, CSV_TYPES } from "@/lib/exam/csv";
import { cn } from "@/lib/utils";

import { btnGhost, btnPrimary, Card, input } from "./ui";

type Level = { id: string; nameEn: string; subjects: { id: string; nameEn: string }[] };

export function QuestionImport({ levels, backHref }: { levels: Level[]; backHref: string }) {
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [levelId, setLevelId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [language, setLanguage] = useState<"bn" | "en">("bn");
  const [status, setStatus] = useState<"draft" | "review" | "active">("draft");
  const [verified, setVerified] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [pending, start] = useTransition();
  const subjects = levels.find((l) => l.id === levelId)?.subjects ?? [];
  const defaults = { levelId: levelId || null, subjectId: subjectId || null, language, status, verified };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setFileName(f.name);
    setCsv(await f.text());
    setPreview(null);
  };
  const run = (commit: boolean) => start(async () => setPreview(await importQuestions(csv, defaults, commit)));
  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob(["﻿" + CSV_TEMPLATE], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "nirdeshona-questions-template.csv" });
    a.click();
    URL.revokeObjectURL(url);
  };

  const ok = preview?.rows.filter((r) => r.ok).length ?? 0;
  const bad = (preview?.rows.length ?? 0) - ok;

  if (preview?.created) {
    return (
      <Card className="flex flex-col items-center gap-3 py-10 text-center">
        <CheckCircle2 className="size-12 text-success" />
        <p className="text-lg font-semibold">{preview.created} questions imported{bad ? ` · ${bad} rows skipped` : ""}.</p>
        <div className="flex gap-2">
          <Link href={backHref} className={btnPrimary}>
            Open question bank
          </Link>
          <button type="button" className={btnGhost} onClick={() => (setPreview(null), setCsv(""), setFileName(null))}>
            Import another file
          </button>
        </div>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="text-sm text-muted-foreground">
            <p>
              One question per row. Supported types: <span className="font-mono text-xs">{CSV_TYPES.join(", ")}</span>. Bangla letters (ক/খ/গ/ঘ) and digits work in
              the <span className="font-mono">correct</span> and number columns. Separate multiple accepted answers or key points with <span className="font-mono">|</span>.
            </p>
            <p className="mt-1">
              Board questions: fill <span className="font-mono">board</span> (ঢাকা, Dhaka …) and <span className="font-mono">year</span> together, plus{" "}
              <span className="font-mono">chapter</span> (name or number), <span className="font-mono">exam</span> and <span className="font-mono">paper_ref</span>. Never guess a board or a year.
            </p>
            <p className="mt-1">Creative (সৃজনশীল) and comprehension questions need parts — add those in the editor.</p>
          </div>
          <button type="button" onClick={downloadTemplate} className={btnGhost}>
            <Download className="size-4" /> Template CSV
          </button>
        </div>

        <label
          className={cn(
            "mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition",
            csv ? "border-primary/50 bg-secondary/40" : "border-border",
          )}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            onFile(e.dataTransfer.files[0]);
          }}
        >
          <FileUp className="size-8 text-primary" />
          <span className="font-semibold">{fileName ?? "Choose a .csv file or drop it here"}</span>
          <span className="text-xs text-muted-foreground">Excel: File → Save As → “CSV UTF-8”. Max 500 rows.</span>
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>

        <div className="mt-4 grid gap-2 sm:grid-cols-4">
          <label className="text-xs font-semibold">
            Default level
            <select value={levelId} onChange={(e) => (setLevelId(e.target.value), setSubjectId(""))} className={cn(input, "mt-1")}>
              <option value="">— none —</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nameEn}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold">
            Default subject
            <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} disabled={!levelId} className={cn(input, "mt-1")}>
              <option value="">— none —</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameEn}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold">
            Language
            <select value={language} onChange={(e) => setLanguage(e.target.value as "bn" | "en")} className={cn(input, "mt-1")}>
              <option value="bn">Bangla</option>
              <option value="en">English</option>
            </select>
          </label>
          <label className="text-xs font-semibold">
            Status
            <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className={cn(input, "mt-1")}>
              <option value="draft">draft</option>
              <option value="review">review</option>
              <option value="active">active</option>
            </select>
          </label>
        </div>

        <label className="mt-4 flex items-start gap-2.5 text-sm">
          <input type="checkbox" checked={verified} onChange={(e) => (setVerified(e.target.checked), setPreview(null))} className="mt-0.5 size-4 shrink-0 accent-foreground" />
          <span>
            <span className="font-semibold">I checked the board questions in this file against the printed papers.</span>{" "}
            <span className="text-muted-foreground">Only checked questions get the board badge. Without this tick you can check them one by one in the editor.</span>
          </span>
        </label>

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={!csv || pending} onClick={() => run(false)} className={btnGhost}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : null} Check file
          </button>
          {preview && ok > 0 && !preview.error && (
            <button type="button" disabled={pending} onClick={() => run(true)} className={btnPrimary}>
              Import {ok} valid {ok === 1 ? "question" : "questions"}
            </button>
          )}
        </div>
      </Card>

      {preview?.error && <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">{preview.error}</p>}

      {preview && preview.rows.length > 0 && (
        <Card>
          <p className="mb-3 text-sm">
            <span className="font-semibold text-success">{ok} valid</span>
            {bad > 0 && <span className="font-semibold text-danger"> · {bad} with errors (will be skipped)</span>}
          </p>
          <ul className="flex max-h-[28rem] flex-col divide-y divide-border overflow-y-auto">
            {preview.rows.map((r) => (
              <li key={r.line} className="flex items-start gap-3 py-2 text-sm">
                {r.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-danger" />}
                <span className="w-14 shrink-0 font-mono text-xs text-muted-foreground">line {r.line}</span>
                <span className="min-w-0 flex-1">
                  {r.ok ? (
                    <>
                      <span className="line-clamp-1">{r.stem}</span>
                      <span className="text-xs text-muted-foreground">{r.summary}</span>
                    </>
                  ) : (
                    <span className="text-danger">{r.error}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
