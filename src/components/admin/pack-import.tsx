"use client";

import { CheckCircle2, FileJson, Loader2, Upload } from "@/components/icons";
import { useState, useTransition } from "react";

import { checkOrImportPack, type PackPreview } from "@/app/actions/packs";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

import { btnGhost, btnPrimary, Card } from "./ui";

/** Question pack (JSON) import: pick a file, check it, import it. */
export function PackImport({ lang, recent }: { lang: string; recent: { slug: string; title: string | null; questions: number; at: string | null }[] }) {
  const [json, setJson] = useState("");
  const [name, setName] = useState("");
  const [res, setRes] = useState<PackPreview | null>(null);
  const [pending, start] = useTransition();

  const run = (commit: boolean, text = json) =>
    start(async () => {
      setRes(await checkOrImportPack(text, commit));
    });

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <p className="mb-1 flex items-center gap-2 font-semibold">
          <FileJson className="size-4" /> Question pack (JSON)
        </p>
        <p className="mb-3 text-sm text-muted-foreground">
          One file = questions for one subject, passages with their parts, and optionally a ready practice exam. Syllabus papers and chapters named in the pack are made if they are missing. The format is in the staff handbook (Question packs).
        </p>
        <label className={cn(btnGhost, "w-fit cursor-pointer")}>
          <Upload className="size-4" /> Choose a .json file
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const t = await f.text();
              setName(f.name);
              setJson(t);
              run(false, t);
            }}
          />
        </label>
        {name && <p className="mt-2 text-sm">{name}</p>}
        {pending && <Loader2 className="mt-3 size-5 animate-spin text-muted-foreground" />}
        {res?.errors && (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-danger">
            {res.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        {res && !res.errors && (
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <p>
              <span className="font-semibold">{res.title}</span> <span className="text-muted-foreground">({res.slug})</span>
            </p>
            <p className="text-muted-foreground">
              {res.totals?.questions} questions · {res.totals?.answerable} answers to mark · {res.totals?.marks} marks · {res.exam ? "with a practice exam" : "bank only"} ·{" "}
              {res.publish ? "published at once" : "saved for review (draft exam)"}
            </p>
            {res.imported ? (
              <p className="flex items-center gap-1.5 text-success">
                <CheckCircle2 className="size-4" /> Imported{res.imported.nodes ? `, ${res.imported.nodes} syllabus node(s) added` : ""}.
                {res.imported.examSlug && (
                  <Link href={`/${lang}/exams/${res.imported.examSlug}`} className="underline">
                    Open the exam
                  </Link>
                )}
              </p>
            ) : res.exists ? (
              <p className="text-warning">This version of the pack was imported before, so importing it again changes nothing. To replace it, raise &quot;version&quot; in the file: the old questions are retired and the old exam archived.</p>
            ) : (
              <button type="button" className={cn(btnPrimary, "w-fit")} disabled={pending} onClick={() => run(true)}>
                Import
              </button>
            )}
          </div>
        )}
      </Card>
      {recent.length > 0 && (
        <Card>
          <p className="mb-2 text-sm font-semibold">Packs already imported</p>
          <ul className="divide-y divide-border text-sm">
            {recent.map((p) => (
              <li key={p.slug} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 truncate">
                  {p.title ?? p.slug} <span className="text-muted-foreground">· {p.slug}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{p.questions} questions</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
