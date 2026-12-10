"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** "Go to page" box for long lists; `pattern` is a URL with {page} where the number goes. */
export function PageJump({ pattern, pages, label, go }: { pattern: string; pages: number; label: string; go: string }) {
  const router = useRouter();
  const [v, setV] = useState("");
  return (
    <form
      className="flex items-center gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        const n = Math.min(pages, Math.max(1, Math.round(Number(v))));
        if (Number.isFinite(n)) router.push(pattern.replace("{page}", String(n)));
      }}
    >
      <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {label}
        <input
          value={v}
          onChange={(e) => setV(e.target.value.replace(/\D/g, ""))}
          inputMode="numeric"
          aria-label={label}
          placeholder="…"
          className="h-9 w-14 rounded-full border border-border bg-background px-2 text-center text-sm tabular-nums text-foreground focus:border-foreground focus:outline-none"
        />
      </label>
      <button type="submit" disabled={!v} className="h-9 rounded-full bg-foreground px-3 text-xs font-semibold text-background disabled:opacity-40">
        {go}
      </button>
    </form>
  );
}
