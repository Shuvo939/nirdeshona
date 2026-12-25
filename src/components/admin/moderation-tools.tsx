"use client";

import { Loader2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addModerationTerm, markModerationReviewed, removeModerationTerm, testModeration, type TestResult } from "@/app/actions/moderation";
import { cn } from "@/lib/utils";

import { ActionForm } from "./action-form";
import { ConfirmButton } from "./confirm-button";
import { btnGhost, btnPrimary, input, Label } from "./ui";

const TONE: Record<string, string> = {
  block: "bg-danger-soft text-danger",
  warn: "bg-warning-soft text-warning",
  care: "bg-muted text-verified",
  tip: "bg-muted text-muted-foreground",
  allow: "bg-success-soft text-success",
};

/** Try any text against the filter, as each part of the site would treat it. */
export function ModerationTester() {
  const [text, setText] = useState("");
  const [ai, setAi] = useState(false);
  const [res, setRes] = useState<TestResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-3">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="Paste a comment, message or post (Bangla, Banglish or English)…" className={cn(input, "resize-y")} />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={btnPrimary}
          disabled={pending || !text.trim()}
          onClick={() =>
            start(async () => {
              const r = await testModeration(text, ai);
              if ("error" in r) {
                setError(r.error);
                setRes(null);
              } else {
                setError(null);
                setRes(r);
              }
            })
          }
        >
          {pending && <Loader2 className="size-4 animate-spin" />} Test
        </button>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} className="size-4 accent-foreground" />
          Also ask the AI (Workers AI, costs a fraction of a cent)
        </label>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      {res && (
        <div className="flex flex-col gap-3 rounded-2xl bg-muted/60 p-4 text-sm">
          <p>
            <span className="font-semibold">Rules:</span> severity {res.rules.severity}
            {res.rules.categories.length > 0 && <> · {res.rules.categories.join(", ")}</>}
            {res.rules.obfuscated && <> · hidden spelling detected</>}
          </p>
          {res.rules.hits.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {res.rules.hits.map((h) => (
                <li key={h.term} className="rounded-full bg-card px-2.5 py-1 text-xs">
                  “{h.text}” → {h.term} ({h.category}, {h.severity})
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(res.decisions).map(([s, a]) => (
              <span key={s} className={cn("rounded-full px-2.5 py-1 text-xs font-medium", TONE[a])}>
                {s}: {a}
              </span>
            ))}
          </div>
          {res.ai !== "off" && (
            <p>
              <span className="font-semibold">AI:</span> {res.ai ? `severity ${res.ai.severity}${res.ai.categories.length ? ` · ${res.ai.categories.join(", ")}` : ""}` : "no answer (not bound here, resting or out of allowance)"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function RemoveTermButton({ id }: { id: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      onConfirm={async () => {
        await removeModerationTerm(id);
        router.refresh();
      }}
      className="text-xs font-semibold text-danger"
      confirmLabel="Remove"
    >
      Remove
    </ConfirmButton>
  );
}

export function MarkReviewedButton({ ids }: { ids: string[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  if (!ids.length) return null;
  return (
    <button
      type="button"
      className={btnGhost}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await markModerationReviewed(ids);
          router.refresh();
        })
      }
    >
      {pending && <Loader2 className="size-4 animate-spin" />} Mark {ids.length} as seen
    </button>
  );
}

/** Add a word, phrase or safe word to the filter. */
export function AddTermForm() {
  return (
    <ActionForm action={addModerationTerm} submitLabel="Add">
      {(st) => (
        <div className="grid gap-3 sm:grid-cols-2">
          <Label text="Word or phrase" error={st?.fieldErrors?.term} className="sm:col-span-2">
            <input name="term" required maxLength={80} className={input} />
          </Label>
          <Label text="Match">
            <select name="kind" className={input} defaultValue="word">
              <option value="word">Whole word</option>
              <option value="stem">Word starting with it</option>
              <option value="phrase">Phrase</option>
              <option value="allow">Safe word (never flag)</option>
            </select>
          </Label>
          <Label text="Category">
            <select name="category" className={input} defaultValue="abuse">
              {["abuse", "sexual", "hate", "threat", "selfharm", "drugs", "scam", "spam", "personal", "mild"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Label>
          <Label text="Severity" hint="3 blocks everywhere · 2 warns (blocks in names) · 1 only a tip">
            <select name="severity" className={input} defaultValue="2">
              <option value="3">3 — extreme</option>
              <option value="2">2 — harmful</option>
              <option value="1">1 — mild</option>
            </select>
          </Label>
          <Label text="Note (optional)">
            <input name="note" maxLength={200} className={input} />
          </Label>
        </div>
      )}
    </ActionForm>
  );
}
