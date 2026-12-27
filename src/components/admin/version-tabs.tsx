"use client";

import { Loader2, Plus, Sparkles, PenLine, RotateCcw } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { requestArticleTranslation } from "@/app/actions/content";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

type Version = { id: string; locale: string; title: string; status: string; translationStatus: string };
type Job = { targetLocale: string; status: string; error: string | null };

const LOCALES = [
  { code: "bn", label: "বাংলা" },
  { code: "en", label: "English" },
] as const;

const BADGE: Record<string, { text: string; cls: string }> = {
  original: { text: "Original", cls: "bg-muted text-foreground" },
  human: { text: "Up to date", cls: "bg-success/15 text-success" },
  ai_draft: { text: "AI draft", cls: "bg-accent-soft text-accent" },
  needs_review: { text: "Needs review", cls: "bg-danger-soft text-danger" },
};

/**
 * Language tabs above the article editor: one tab per language version of the post. A missing
 * language offers "write it yourself" (a new version linked to the original) or "AI draft"
 * (queued; saved as an unpublished draft). While a draft is being made the page refreshes itself.
 */
export function VersionTabs({
  currentId,
  originalId,
  versions,
  jobs,
  base,
  aiReady,
}: {
  currentId: string;
  originalId: string;
  versions: Version[];
  jobs: Job[];
  base: string;
  aiReady: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const active = jobs.some((j) => (j.status === "queued" || j.status === "running") && !versions.some((v) => v.locale === j.targetLocale));

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(id);
  }, [active, router]);

  const ask = (locale: string) =>
    start(async () => {
      setError(null);
      const res = await requestArticleTranslation(currentId, locale);
      if (res?.error) setError(res.error);
      router.refresh();
    });

  return (
    <div className="mb-5" data-version-tabs>
      <div role="tablist" aria-label="Language versions" className="flex flex-wrap gap-1 border-b border-border">
        {LOCALES.map(({ code, label }) => {
          const v = versions.find((x) => x.locale === code);
          const job = jobs.find((j) => j.targetLocale === code);
          const working = !v && (job?.status === "queued" || job?.status === "running");
          const isCurrent = v?.id === currentId;
          const cls = cn(
            "-mb-px inline-flex items-center gap-2 rounded-t-xl border border-b-0 px-4 py-2.5 text-sm font-semibold transition",
            isCurrent || open === code ? "border-border bg-card" : "border-transparent text-muted-foreground hover:text-foreground",
          );
          const badge = v ? BADGE[v.translationStatus] : null;
          return v ? (
            <Link key={code} href={`${base}/${v.id}/edit`} role="tab" aria-selected={isCurrent} data-locale={code} className={cls}>
              {label}
              {badge && <span className={cn("rounded-full px-2 py-0.5 text-[0.7rem] font-semibold", badge.cls)}>{badge.text}</span>}
              {v.status !== "published" && <span className="text-[0.7rem] font-medium text-muted-foreground">· {v.status}</span>}
            </Link>
          ) : (
            <button key={code} type="button" role="tab" aria-selected={open === code} data-locale={code} onClick={() => setOpen(open === code ? null : code)} className={cls}>
              {label}
              {working ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
            </button>
          );
        })}
      </div>

      {LOCALES.filter(({ code }) => !versions.some((v) => v.locale === code)).map(({ code, label }) => {
        const job = jobs.find((j) => j.targetLocale === code);
        const working = job?.status === "queued" || job?.status === "running";
        if (open !== code && !working && job?.status !== "failed") return null;
        return (
          <div key={code} className="rounded-b-2xl rounded-tr-2xl border border-t-0 border-border bg-card p-4 text-sm" data-missing={code}>
            {working ? (
              <p className="flex items-center gap-2" data-job="working">
                <Loader2 className="size-4 animate-spin" /> Making an AI draft in {label}… This usually takes a minute or two; the page updates by itself.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-muted-foreground">
                  There is no {label} version yet. A new version is linked to the original as a translation; it stays a draft until you publish it.
                </p>
                {job?.status === "failed" && (
                  <p className="rounded-xl bg-danger-soft px-3 py-2 text-danger" data-job="failed">
                    The last AI draft failed: {job.error ?? "unknown error"}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Link href={`${base}/new?translationOf=${originalId}&locale=${code}`} className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 font-semibold hover:bg-muted">
                    <PenLine className="size-4" /> Write it yourself
                  </Link>
                  <button
                    type="button"
                    disabled={!aiReady || pending}
                    onClick={() => ask(code)}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-50"
                  >
                    {pending ? <Loader2 className="size-4 animate-spin" /> : job?.status === "failed" ? <RotateCcw className="size-4" /> : <Sparkles className="size-4" />}
                    {job?.status === "failed" ? "Try the AI draft again" : "Make an AI draft"}
                  </button>
                </div>
                {!aiReady && <p className="text-xs text-muted-foreground">AI drafts need an AI provider key on the server.</p>}
                <p className="text-xs text-muted-foreground">
                  Nobody else checks an AI draft: read it fully against the original before publishing. Only the article&apos;s text is sent to the AI provider.
                </p>
                {error && <p className="text-danger">{error}</p>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
