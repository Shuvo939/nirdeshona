"use client";

import Link from "@/components/ui/link";
import { RefreshCw, TriangleAlert } from "@/components/icons";
import { useParams } from "next/navigation";
import { useEffect } from "react";

import { ERROR_UI } from "@/lib/i18n/error-strings";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const t = ERROR_UI[lang === "en" ? "en" : "bn"];
  useEffect(() => console.error(error), [error]);
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <span className="grid size-16 place-items-center rounded-3xl bg-danger-soft text-danger">
        <TriangleAlert className="size-8" />
      </span>
      <h1 className="mt-6 font-display text-3xl text-brand-deep">{t.errorTitle}</h1>
      <p className="mt-2 text-muted-foreground">{t.errorText}</p>
      {error.digest && <p className="mt-2 font-mono text-xs text-muted-foreground">#{error.digest}</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
          <RefreshCw className="size-4" /> {t.retry}
        </button>
        <Link href={`/${lang === "en" ? "en" : "bn"}`} className="rounded-full border border-border bg-card px-6 py-3 font-semibold">
          {t.backHome}
        </Link>
      </div>
    </div>
  );
}
