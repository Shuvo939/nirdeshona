"use client";

import { RefreshCw } from "lucide-react";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useState } from "react";

export type CaptchaHandle = { headers(): Record<string, string>; reset(): void };

/** One bordered box: the sum | the answer | reload. Fetches a fresh challenge on mount and after each use. */
export const Captcha = forwardRef<CaptchaHandle, { label: string; reloadLabel: string }>(function Captcha({ label, reloadLabel }, ref) {
  const [token, setToken] = useState("");
  const [svg, setSvg] = useState("");
  const [answer, setAnswer] = useState("");
  const [spin, setSpin] = useState(false);

  const load = useCallback(async () => {
    setSpin(true);
    const res = await fetch("/api/captcha", { cache: "no-store" }).catch(() => null);
    const data = res ? await res.json().catch(() => null) : null;
    if (data?.token) {
      setToken(data.token);
      setSvg(data.svg);
    }
    setAnswer("");
    setTimeout(() => setSpin(false), 400);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useImperativeHandle(ref, () => ({ headers: () => ({ "x-captcha-token": token, "x-captcha-answer": answer }), reset: () => void load() }), [token, answer, load]);

  return (
    <div className="flex items-center gap-2 rounded-2xl border border-border bg-background p-2">
      <span className="h-11 min-w-28 shrink-0 overflow-hidden rounded-xl" aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
      <input
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        inputMode="numeric"
        required
        aria-label={label}
        placeholder={label}
        className="min-w-0 flex-1 rounded-xl px-3 py-2 outline-none"
      />
      <button type="button" onClick={load} aria-label={reloadLabel} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted">
        <RefreshCw className={`size-5 transition-transform duration-500 ${spin ? "rotate-180" : ""}`} />
      </button>
    </div>
  );
});
