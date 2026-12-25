"use client";

import { AtSign, CheckCircle2, Loader2, XCircle } from "@/components/icons";
import { useEffect, useState } from "react";

import { fieldClass } from "@/components/auth/auth-form";
import type { Dict } from "@/lib/i18n/dict";
import { normalizeUsername, USERNAME_MAX, usernameProblem } from "@/lib/profile/link";
import { cn } from "@/lib/utils";

type State = { kind: "idle" } | { kind: "checking" } | { kind: "ok" } | { kind: "bad"; message: string };

/** Username input with a live "is it free?" check (debounced) and the resulting profile link. */
export function UsernameField({ t, initial, userId, origin, error }: { t: Dict["profile"]; initial: string; userId: string; origin: string; error?: string }) {
  const [value, setValue] = useState(initial);
  const [state, setState] = useState<State>({ kind: "idle" });
  const name = normalizeUsername(value);

  useEffect(() => {
    if (!name || name === initial) return;
    const shape = usernameProblem(name);
    if (shape) {
      // Shape problems are known locally; no request needed.
      const id = setTimeout(() => setState({ kind: "bad", message: t[shape] }), 0);
      return () => clearTimeout(id);
    }
    const ctrl = new AbortController();
    const id = setTimeout(() => {
      setState({ kind: "checking" });
      fetch(`/api/username?u=${encodeURIComponent(name)}`, { signal: ctrl.signal })
        .then((r) => r.json() as Promise<{ ok: boolean; reason?: string }>)
        .then((r) => setState(r.ok ? { kind: "ok" } : { kind: "bad", message: (t as Record<string, unknown>)[r.reason ?? ""] as string ?? t.taken }))
        .catch(() => {});
    }, 400);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [name, initial, t]);

  const shown: State = !name || name === initial ? { kind: "idle" } : state;
  const message = error ?? (shown.kind === "bad" ? shown.message : null);

  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium sm:col-span-2">
      {t.username}
      <span className="relative">
        <AtSign className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          name="username"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\s/g, "").toLowerCase())}
          maxLength={USERNAME_MAX + 1}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          placeholder="yourname"
          aria-invalid={!!message}
          className={cn(fieldClass, "w-full pl-9 pr-10", message && "border-danger", shown.kind === "ok" && "border-success")}
        />
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2">
          {shown.kind === "checking" && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          {shown.kind === "ok" && <CheckCircle2 className="size-4 text-success" />}
          {message && <XCircle className="size-4 text-danger" />}
        </span>
      </span>
      <span className={cn("text-xs font-normal", message ? "text-danger" : shown.kind === "ok" ? "text-success" : "text-muted-foreground")} aria-live="polite">
        {message ?? (shown.kind === "ok" ? t.available : shown.kind === "checking" ? t.checking : name ? null : t.usernameEmpty)}
      </span>
      <span className="break-all text-xs font-normal text-muted-foreground">
        {t.usernameHint}: <b className="font-medium text-foreground">{origin}/u/{name || userId}</b>
      </span>
    </label>
  );
}
