"use client";

import { Sparkles } from "@/components/icons";
import type { OwnTool } from "@/lib/ai/own-rules";
import { switchOwn, useOwn, useOwnState } from "@/lib/browser/own-ai";
import type { Locale } from "@/lib/i18n/config";
import { ownText } from "@/lib/i18n/own-ai";

/** Beside a tool's price: run it with one's own AI instead, or connect one (in a new tab, so nothing written is lost). */
export function OwnLine({ tool, short, lang }: { tool: OwnTool; short: boolean; lang: Locale }) {
  const T = ownText(lang);
  const own = useOwn(tool);
  const { on } = useOwnState();
  if (!own.may) return null;
  if (!own.name)
    return short ? (
      <a href={`/${lang}/account?tab=ai&back=1`} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted" data-own-add>
        <Sparkles className="size-4" /> {T.add}
      </a>
    ) : null;
  if (own.self || (!on && own.goes(short)))
    return (
      <p className="flex items-center gap-2 text-sm font-semibold" data-own-goes>
        <Sparkles className="size-4 shrink-0" /> {T.willUse.replace("{p}", own.name)}
      </p>
    );
  return (
    <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2.5 text-sm" data-own-switch>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => switchOwn(e.target.checked)} className="size-5 shrink-0 accent-foreground" />
      {T.useMine.replace("{p}", own.name)}
    </label>
  );
}

/** Beside a result their own AI made. `of`: the tool's address, as in `sawOwn`; or say so with `show`. */
export function OwnMark({ of, show, lang }: { of?: string; show?: boolean; lang: Locale }) {
  const { last } = useOwnState();
  if (!(show ?? (of && last[of]))) return null;
  return (
    <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground" data-own-mark>
      <Sparkles className="size-3.5 shrink-0" /> {ownText(lang).used}
    </p>
  );
}
