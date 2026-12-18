"use client";

import { useState } from "react";

import { saveSettings } from "@/app/actions/settings";
import { ActionForm } from "@/components/admin/action-form";
import { Card, input } from "@/components/admin/ui";
import { cn } from "@/lib/utils";

export type CapRow = { key: string; label: string; help: string; value: number; min: number; max: number; unit?: string; toggle?: boolean; shared?: boolean };
export type CapGroup = { id: string; title: string; text: string; people: { n: number; href: string; label: string } | null; rows: CapRow[] };

/** Every role's switches and limits on one page, saved together (settings `s:<key>`, super admin). */
export function RoleCapsForm({ groups }: { groups: CapGroup[] }) {
  return (
    <ActionForm action={saveSettings} submitLabel="Save roles & capacities" className="flex flex-col gap-4">
      {() => (
        <div className="grid gap-4 xl:grid-cols-2">
          {groups.map((g) => (
            <Card key={g.id} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-semibold">{g.title}</h2>
                  <p className="text-sm text-muted-foreground">{g.text}</p>
                </div>
                {g.people && (
                  <a href={g.people.href} className="shrink-0 rounded-full bg-muted px-3 py-1 text-sm font-semibold hover:bg-muted/70">
                    {g.people.n} {g.people.label} →
                  </a>
                )}
              </div>
              <ul className="flex flex-col divide-y divide-border">
                {g.rows.map((r) => (
                  <li key={r.key} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {r.label}
                        {r.shared && <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">also in Settings</span>}
                      </p>
                      {r.help && <p className="text-xs text-muted-foreground">{r.help}</p>}
                    </div>
                    {r.toggle ? <Toggle name={`s:${r.key}`} initial={r.value === 1} label={r.label} /> : (
                      <span className="flex shrink-0 items-center gap-1.5">
                        <input name={`s:${r.key}`} type="number" inputMode="numeric" min={r.min} max={r.max} defaultValue={r.value} aria-label={r.label} className={cn(input, "w-24 text-right tabular-nums")} />
                        {r.unit && <span className="text-xs text-muted-foreground">{r.unit}</span>}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </ActionForm>
  );
}

function Toggle({ name, initial, label }: { name: string; initial: boolean; label: string }) {
  const [on, setOn] = useState(initial);
  return (
    <>
      <input type="hidden" name={name} value={on ? "1" : "0"} />
      <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => setOn((v) => !v)} className={cn("relative h-7 w-12 shrink-0 rounded-full transition", on ? "bg-primary" : "bg-muted ring-1 ring-border")}>
        <span className={cn("absolute top-1 size-5 rounded-full bg-card shadow-soft transition-all", on ? "left-6" : "left-1")} />
      </button>
    </>
  );
}
