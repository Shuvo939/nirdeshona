"use client";

import { RotateCw } from "lucide-react";
import { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { floatLabelClass } from "./float-field";

export type CaptchaHandle = {
  headers(): Record<string, string>;
  reset(): void;
};
type Challenge = { token: string; svg: string };

// Each try gives up after 6 s; three tries before showing a retry button.
async function fetchChallenge(): Promise<Challenge | null> {
  for (let i = 0; i < 3; i++) {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 6000);
    try {
      const res = await fetch("/api/captcha", {
        cache: "no-store",
        signal: ctrl.signal,
      });
      if (res.ok) return (await res.json()) as Challenge;
    } catch {
      /* timed out or offline: try again */
    } finally {
      window.clearTimeout(timer);
    }
  }
  return null;
}

/**
 * "Solve the sum" check: one bordered box with the sum | the answer | reload. A spare challenge is
 * prefetched so reloads (and the refresh after every attempt — each works once) are instant.
 */
export const Captcha = forwardRef<CaptchaHandle, { label: string; title: string; reloadLabel: string; retryLabel: string }>(function Captcha({ label, title, reloadLabel, retryLabel }, ref) {
  const id = useId();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [failed, setFailed] = useState(false);
  const [answer, setAnswer] = useState("");
  const [spin, setSpin] = useState(false);
  const spare = useRef<Promise<Challenge | null> | null>(null);

  const next = useCallback(async (useSpare: boolean) => {
    setSpin(true);
    setFailed(false);
    const c = (useSpare && spare.current ? await spare.current : null) ?? (await fetchChallenge());
    if (c) setChallenge(c);
    else setFailed(true);
    setAnswer("");
    spare.current = fetchChallenge();
    window.setTimeout(() => setSpin(false), 500);
  }, []);

  useEffect(() => {
    void next(false);
  }, [next]);

  useImperativeHandle(
    ref,
    () => ({
      headers: () => ({
        "x-captcha-token": challenge?.token ?? "",
        "x-captcha-answer": answer,
      }),
      reset: () => void next(true),
    }),
    [challenge, answer, next],
  );

  return (
    <div>
      <span className="sr-only">{title}</span>
      {failed ? (
        <button
          type="button"
          onClick={() => void next(false)}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-[12px] border border-dashed border-border text-sm font-medium hover:bg-muted"
        >
          <RotateCw className="size-4" /> {retryLabel}
        </button>
      ) : (
        <div className="flex h-12 items-stretch rounded-[12px] border border-border bg-card transition focus-within:border-transparent focus-within:ring-2 focus-within:ring-foreground/25">
          <div className="flex min-w-[6.5rem] shrink-0 items-center justify-center overflow-hidden rounded-l-[11px] border-r border-border bg-muted px-1.5 text-foreground sm:min-w-[7.5rem] sm:px-2">
            {challenge ? (
              <span className="flex h-10 items-center [&>svg]:h-10 [&>svg]:w-auto" aria-hidden dangerouslySetInnerHTML={{ __html: challenge.svg }} />
            ) : (
              <span className="h-6 w-20 animate-pulse rounded bg-border" />
            )}
          </div>
          <span className="relative min-w-0 flex-1">
          <input
            id={id}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            inputMode="numeric"
            autoComplete="off"
            required
            placeholder=" "
            className="peer h-full w-full bg-transparent px-3 text-[15px] outline-none placeholder:text-transparent"
          />
          <label htmlFor={id} className={cn(floatLabelClass, "max-w-[calc(100%-1rem)] truncate whitespace-nowrap")}>
            {label}
          </label>
          </span>
          <button
            type="button"
            onClick={() => void next(true)}
            aria-label={reloadLabel}
            title={reloadLabel}
            className="grid w-11 shrink-0 place-items-center rounded-r-[11px] border-l border-border text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <RotateCw className={cn("size-4 transition-transform duration-500", spin && "rotate-180")} />
          </button>
        </div>
      )}
    </div>
  );
});
