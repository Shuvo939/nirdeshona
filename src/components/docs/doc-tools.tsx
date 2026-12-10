"use client";

import {
  Check,
  Link2,
  LifeBuoy,
  MessageCircle,
  Printer,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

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

/** "Was this helpful?" — a "no" points to Sathi and the contact form with this page attached. */
export function DocFeedback({
  locale,
  path,
  title,
  labels,
}: {
  locale: string;
  path: string;
  title: string;
  labels: {
    helpful: string;
    yes: string;
    no: string;
    thanks: string;
    sorry: string;
    tryAsk: string;
    report: string;
  };
}) {
  const [answer, setAnswer] = useState<"yes" | "no" | null>(null);
  useEffect(() => {
    try {
      const v = sessionStorage.getItem(`nd.docs.fb:${path}`);
      if (v === "yes" || v === "no") queueMicrotask(() => setAnswer(v));
    } catch {}
  }, [path]);
  const pick = (v: "yes" | "no") => {
    setAnswer(v);
    try {
      sessionStorage.setItem(`nd.docs.fb:${path}`, v);
    } catch {}
  };
  const btn =
    "inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-semibold transition hover:bg-muted";
  return (
    <div className="mt-10 rounded-3xl bg-muted/60 p-5 print:hidden">
      {!answer ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold">{labels.helpful}</p>
          <div className="flex gap-2">
            <button type="button" className={btn} onClick={() => pick("yes")}>
              <ThumbsUp className="size-4" /> {labels.yes}
            </button>
            <button type="button" className={btn} onClick={() => pick("no")}>
              <ThumbsDown className="size-4" /> {labels.no}
            </button>
          </div>
        </div>
      ) : answer === "yes" ? (
        <p className="font-semibold">{labels.thanks}</p>
      ) : (
        <div>
          <p className="font-semibold">{labels.sorry}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href={`/${locale}/help/ask?q=${encodeURIComponent(title)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              <MessageCircle className="size-4" /> {labels.tryAsk}
            </Link>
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
