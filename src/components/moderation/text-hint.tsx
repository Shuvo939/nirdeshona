"use client";

import { AlertTriangle, HeartHandshake, Lightbulb, ShieldAlert } from "@/components/icons";
import { createContext, useContext, useDeferredValue, useMemo, type ReactNode } from "react";

import type { Dict } from "@/lib/i18n/dict";
import { analyze } from "@/lib/moderation/analyze";
import { describe } from "@/lib/moderation/explain";
import { decide, type Surface } from "@/lib/moderation/policy";
import { cn } from "@/lib/utils";

/*
 * Live hint under a text box: the same rules the server uses (lib/moderation), run in the browser
 * while typing — no request, no cost. The server still decides; this only helps people fix things
 * before they press send. Labels come from the layout (ModerationLabels) so forms need no new props.
 */

type L = Dict["moderation"];
const Ctx = createContext<L | null>(null);

export function ModerationLabels({ labels, children }: { labels: L; children: ReactNode }) {
  return <Ctx.Provider value={labels}>{children}</Ctx.Provider>;
}

export function TextHint({ text, surface, className }: { text: string; surface: Surface; className?: string }) {
  const L = useContext(Ctx);
  const deferred = useDeferredValue(text);
  const result = useMemo(() => {
    if (deferred.trim().length < 2) return null;
    const a = analyze(deferred);
    return { a, d: decide(a, surface) };
  }, [deferred, surface]);
  if (!L || !result || result.d.action === "allow") return null;
  const { a, d } = result;

  if (d.action === "care" || (d.care && d.action !== "block")) {
    return (
      <div role="status" className={cn("flex gap-3 rounded-2xl bg-muted p-3 text-sm", className)}>
        <HeartHandshake className="mt-0.5 size-4 shrink-0 text-verified" />
        <div>
          <p className="font-semibold">{L.careTitle}</p>
          <p className="mt-0.5 leading-relaxed text-muted-foreground">{L.careText}</p>
        </div>
      </div>
    );
  }

  const { labels, guide } = describe(d.categories, L);
  const words = [...new Set(a.hits.filter((h) => d.categories.includes(h.category) && h.text.length <= 40).map((h) => h.text))].slice(0, 3);
  const tone =
    d.action === "block"
      ? { icon: ShieldAlert, box: "bg-danger-soft text-danger", title: L.hintBlock }
      : d.action === "warn"
        ? { icon: AlertTriangle, box: "bg-warning-soft text-warning", title: L.hintWarn }
        : { icon: Lightbulb, box: "bg-muted text-muted-foreground", title: L.hintTip };
  const Icon = tone.icon;
  return (
    <div role="status" aria-live="polite" className={cn("flex gap-2.5 rounded-2xl px-3 py-2.5 text-xs leading-relaxed", tone.box, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <p>
        <span className="font-semibold">{tone.title}:</span> {labels}
        {words.length > 0 && <span className="font-semibold"> ({words.join(", ")})</span>} — {guide}
      </p>
    </div>
  );
}
