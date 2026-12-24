"use client";

import { useState } from "react";

import { saveSettings } from "@/app/actions/settings";
import { ActionForm } from "@/components/admin/action-form";
import { input } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

/** Which tab each setting group sits on (a new group lands on "Limits" until placed). */
const TABS: { id: string; label: string; groups: string[] }[] = [
  { id: "limits", label: "Limits", groups: ["Messages", "Tuition", "Comments", "Contact form", "Storage"] },
  { id: "points", label: "Points & badges", groups: ["Points", "Badges"] },
  { id: "ai", label: "AI budget", groups: ["AI budget"] },
  { id: "bank", label: "Question bank", groups: ["Starter bank"] },
];
const tabOf = (group: string) => TABS.find((t) => t.groups.includes(group))?.id ?? "limits";

export type SettingRow = { key: string; group: string; label: string; help: string; min: number; max: number; def: number; unit?: string; value: number };

/**
 * Number fields in tabs (limits, points, AI budget, question bank), grouped inside each tab; each
 * field shows its default and allowed range. Every tab stays in the one form, so Save keeps all.
 */
export function SettingsForm({ rows }: { rows: SettingRow[] }) {
  const groups = [...new Set(rows.map((r) => r.group))];
  const tabs = TABS.filter((t) => groups.some((g) => tabOf(g) === t.id));
  const [tab, setTab] = useState(tabs[0]?.id ?? "limits");
  return (
    <ActionForm action={saveSettings} submitLabel="Save settings">
      {() => (
        <div className="flex flex-col gap-5">
          <div role="tablist" aria-label="Settings" className="-mx-5 -mt-1 flex overflow-x-auto border-b border-border px-2 [scrollbar-width:none] sm:px-3">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn("h-12 shrink-0 border-b-[3px] px-3 text-sm font-semibold transition", tab === t.id ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
              >
                {t.label}
              </button>
            ))}
          </div>
          {groups.map((g) => (
            <fieldset key={g} hidden={tabOf(g) !== tab}>
              <legend className="mb-1 text-base font-bold">{g}</legend>
              {/* One setting per row, as in a social app's settings: what it is on the left, the value on the right. */}
              <div className="divide-y divide-border">
                {rows
                  .filter((r) => r.group === g)
                  .map((r) => (
                    <label key={r.key} className="flex flex-col gap-2 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-2 font-semibold">
                          {r.label}
                          {r.value !== r.def && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">changed</span>}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {r.help ? `${r.help} ` : ""}Default {r.def} · {r.min}–{r.max}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <input name={`s:${r.key}`} type="number" inputMode="numeric" min={r.min} max={r.max} step={1} defaultValue={r.value} required className={input.replace("w-full", "w-28")} />
                        {r.unit && <span className="w-16 text-muted-foreground">{r.unit}</span>}
                      </span>
                    </label>
                  ))}
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </ActionForm>
  );
}
