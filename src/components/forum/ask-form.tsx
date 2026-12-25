"use client";

import { LiveField } from "@/components/editor/live-field";

import { CheckCircle2, EyeOff, Loader2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { askQuestion } from "@/app/actions/forum";
import { toast } from "@/components/community/toast";
import Link from "@/components/ui/link";
import type { Dict } from "@/lib/i18n/dict";
import { TITLE_MAX, TITLE_MIN } from "@/lib/forum/rules";
import { cn } from "@/lib/utils";
import { TextHint } from "@/components/moderation/text-hint";

type Similar = { id: string; title: string | null; answers: number; solved: boolean };

const field = "w-full rounded-2xl border border-border bg-background px-4 py-3 text-[15px] outline-none transition focus:border-foreground/40 focus:ring-2 focus:ring-foreground/10";

/** Ask a question: title (with similar questions while typing), details, tags, anonymous. */
export function AskForm({ locale, L, initialTitle = "", onDone, bare = false }: { locale: string; L: Dict["qa"]; initialTitle?: string; onDone?: () => void; bare?: boolean }) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [similar, setSimilar] = useState<Similar[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const base = `/${locale}/community/questions`;

  useEffect(() => {
    const q = title.trim();
    if (q.length < 6) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/forum/similar?q=${encodeURIComponent(q)}`, { signal: ctl.signal })
        .then((r) => r.json() as Promise<{ items: Similar[] }>)
        .then((d) => setSimilar(d.items))
        .catch(() => {});
    }, 400);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [title]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const r = await askQuestion({ title, body, tags, anonymous }, locale).catch(() => ({ error: L.failed }));
      if ("ok" in r && r.ok && r.id) {
        toast(L.posted);
        onDone?.();
        router.push(`${base}/${r.id}`);
      } else setError(("error" in r && r.error) || L.failed);
    });
  };

  const len = title.trim().length;
  return (
    <form onSubmit={submit} className={cn("flex flex-col gap-5", bare ? "p-4 sm:p-6" : "rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-6")}>
      <label className="flex flex-col gap-2">
        <span className="font-semibold">{L.titleLabel}</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={TITLE_MAX} required placeholder={L.titlePh} className={field} />
        <span className={cn("flex justify-between text-xs", len > 0 && len < TITLE_MIN ? "text-danger" : "text-muted-foreground")}>
          {L.titleHint.replace("{min}", String(TITLE_MIN)).replace("{max}", String(TITLE_MAX))}
          <span className="tabular-nums">
            {len}/{TITLE_MAX}
          </span>
        </span>
      </label>

      {similar.length > 0 && title.trim().length >= 6 && (
        <div className="rounded-2xl bg-muted/70 p-4">
          <p className="font-semibold">{L.similar}</p>
          <p className="text-sm text-muted-foreground">{L.similarHint}</p>
          <ul className="mt-2 flex flex-col gap-1">
            {similar.map((s) => (
              <li key={s.id}>
                <Link href={`${base}/${s.id}`} target="_blank" className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-[15px] transition hover:bg-background">
                  {s.solved ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <span className="mt-0.5 w-4 shrink-0 text-center text-xs tabular-nums text-muted-foreground">{s.answers}</span>}
                  <span className="min-w-0">{s.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <label className="flex flex-col gap-2">
        <span className="font-semibold">{L.bodyLabel}</span>
        <LiveField post value={body} onChange={(v) => setBody(v.slice(0, 8000))} lang={locale === "en" ? "en" : "bn"} rows={7} images={false} placeholder={L.bodyPh} />
        <TextHint text={`${title}\n${body}`} surface="post" className="mt-2" />
      </label>

      <label className="flex flex-col gap-2">
        <span className="font-semibold">{L.tagsLabel}</span>
        <input value={tags} onChange={(e) => setTags(e.target.value)} maxLength={200} placeholder={L.tagsPh} className={field} />
        <span className="text-xs text-muted-foreground">{L.tagsHint}</span>
      </label>

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border p-3.5 transition hover:bg-foreground/[0.03]">
        <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="mt-1 size-4 accent-foreground" />
        <span>
          <span className="flex items-center gap-1.5 font-semibold">
            <EyeOff className="size-4" /> {L.anonLabel}
          </span>
          <span className="block text-sm text-muted-foreground">{L.anonHint}</span>
        </span>
      </label>

      {error && <p className="rounded-xl bg-danger/10 px-3 py-2 text-sm font-medium text-danger">{error}</p>}
      <div className="flex justify-end">
        <button disabled={pending || len < TITLE_MIN} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 font-semibold text-background transition hover:opacity-90 disabled:opacity-50">
          {pending && <Loader2 className="size-4 animate-spin" />} {pending ? L.posting : L.post}
        </button>
      </div>
    </form>
  );
}
