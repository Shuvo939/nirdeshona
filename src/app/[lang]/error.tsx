"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect } from "react";

import { getDict } from "@/lib/i18n/dict";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const t = getDict(lang === "en" ? "en" : "bn");
  useEffect(() => console.error(error), [error]);
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <span className="grid size-16 place-items-center rounded-3xl bg-danger-soft text-danger">
        <TriangleAlert className="size-8" />
      </span>
      <h1 className="mt-6 font-display text-3xl text-brand-deep">{t.ui.errorTitle}</h1>
      <p className="mt-2 text-muted-foreground">{t.ui.errorText}</p>
      {error.digest && <p className="mt-2 font-mono text-xs text-muted-foreground">#{error.digest}</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
          <RefreshCw className="size-4" /> {t.ui.retry}
        </button>
        <a href={`/${lang === "en" ? "en" : "bn"}`} className="rounded-full border border-border bg-card px-6 py-3 font-semibold hover:border-primary">
          {t.backHome}
        </a>
      </div>
    </div>
  );
}
