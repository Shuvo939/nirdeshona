"use client";

import { saveSettings } from "@/app/actions/settings";
import { ActionForm } from "@/components/admin/action-form";
import { input } from "@/components/admin/ui";

export type SettingRow = { key: string; group: string; label: string; help: string; min: number; max: number; def: number; unit?: string; value: number };

/** Grouped number fields; each shows its default and allowed range. */
export function SettingsForm({ rows }: { rows: SettingRow[] }) {
  const groups = [...new Set(rows.map((r) => r.group))];
  return (
    <ActionForm action={saveSettings} submitLabel="Save settings">
      {() => (
        <div className="flex flex-col gap-6">
          {groups.map((g) => (
            <fieldset key={g} className="rounded-2xl border border-border p-4">
              <legend className="px-1 text-sm font-semibold">{g}</legend>
              <div className="grid gap-x-6 gap-y-4 md:grid-cols-2">
                {rows
                  .filter((r) => r.group === g)
                  .map((r) => (
                    <label key={r.key} className="flex flex-col gap-1 text-sm">
                      <span className="font-medium">{r.label}</span>
                      <span className="flex items-center gap-2">
                        <input name={`s:${r.key}`} type="number" inputMode="numeric" min={r.min} max={r.max} step={1} defaultValue={r.value} required className={input.replace("w-full", "w-28")} />
                        {r.unit && <span className="text-muted-foreground">{r.unit}</span>}
                        {r.value !== r.def && <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">changed</span>}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {r.help ? `${r.help} ` : ""}Default {r.def} · {r.min}–{r.max}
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
