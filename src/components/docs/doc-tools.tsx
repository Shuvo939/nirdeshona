"use client";

import {
  Check,
  Link2,
  LifeBuoy,
  MessageCircle,
  Printer,
  ThumbsDown,
  ThumbsUp,
} from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { SathiLink } from "@/components/dashboard/sathi-link";
import Link from "@/components/ui/link";

/** Copy link and print, beside the page title. */
export function DocActions({
  labels,
}: {
  labels: { copyLink: string; copied: string; print: string };
}) {
  const [done, setDone] = useState(false);
  const btn =
    "inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-medium transition hover:bg-muted";
  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      <button
        type="button"
        className={btn}
        onClick={() =>
          void navigator.clipboard
            ?.writeText(location.href.split("#")[0])
            .then(() => {
              setDone(true);
              setTimeout(() => setDone(false), 1600);
            })
        }
      >
        {done ? <Check className="size-4" /> : <Link2 className="size-4" />}{" "}
        {done ? labels.copied : labels.copyLink}
      </button>
      <button type="button" className={btn} onClick={() => window.print()}>
        <Printer className="size-4" />{" "}
        <span className="hidden sm:inline">{labels.print}</span>
      </button>
    </div>
  );
}

/**
 * "Was this helpful?" — saved for the team (doc_feedback; staff see it on /admin/help). A "no"
 * asks for an optional one-line note and points to Sathi and the contact form.
 */
export function DocFeedback({
  locale,
  path,
  title,
  labels,
}: {
  locale: string;
  path: string;
  title: string;
  labels: { helpful: string; yes: string; no: string; thanks: string; sorry: string; tryAsk: string; report: string; whatMissing: string; send: string; fbWhy: string };
}) {
  const [answer, setAnswer] = useState<"yes" | "no" | "sent" | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    try {
      const v = sessionStorage.getItem(`nd.docs.fb:${path}`);
      if (v === "yes" || v === "sent") queueMicrotask(() => setAnswer(v));
    } catch {}
  }, [path]);
  const post = (helpful: boolean, text?: string) =>
    void fetch("/api/docs/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ locale, path, helpful, note: text || undefined }) }).catch(() => {});
  const remember = (v: string) => {
    try {
      sessionStorage.setItem(`nd.docs.fb:${path}`, v);
    } catch {}
  };
  const btn = "inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-semibold transition hover:bg-muted";
  return (
    <div className="mt-10 rounded-3xl bg-muted/60 p-5 print:hidden">
      {!answer ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold">{labels.helpful}</p>
          <div className="flex gap-2">
            <button type="button" className={btn} onClick={() => (setAnswer("yes"), remember("yes"), post(true))}>
              <ThumbsUp className="size-4" /> {labels.yes}
            </button>
            <button type="button" className={btn} onClick={() => setAnswer("no")}>
              <ThumbsDown className="size-4" /> {labels.no}
            </button>
          </div>
        </div>
      ) : answer === "yes" || answer === "sent" ? (
        <p className="font-semibold">{labels.thanks}</p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="font-semibold">{labels.sorry}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              post(false, note.trim());
              remember("sent");
              setAnswer("sent");
            }}
            className="flex flex-col gap-2"
          >
            <label className="text-sm font-medium">
              {labels.whatMissing}
              <span className="mt-1.5 flex gap-2">
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30" />
                <button className="h-10 shrink-0 rounded-full bg-foreground px-4 text-sm font-semibold text-background">{labels.send}</button>
              </span>
            </label>
            <p className="text-xs text-muted-foreground">{labels.fbWhy}</p>
          </form>
          <div className="flex flex-wrap gap-2">
            <SathiLink question={title} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">
              <MessageCircle className="size-4" /> {labels.tryAsk}
            </SathiLink>
            <Link href={`/${locale}/contact?topic=support`} className={btn}>
              <LifeBuoy className="size-4" /> {labels.report}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

/** Alt + ← / → moves to the previous / next page. */
export function PageKeys({ prev, next }: { prev?: string; next?: string }) {
  const router = useRouter();
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft" && prev) {
        e.preventDefault();
        router.push(prev);
      } else if (e.key === "ArrowRight" && next) {
        e.preventDefault();
        router.push(next);
      }
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [prev, next, router]);
  return null;
}
