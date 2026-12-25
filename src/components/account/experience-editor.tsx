"use client";

import { BriefcaseBusiness, Loader2, Pencil, Plus, Trash2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deleteExperienceAction, saveExperienceAction } from "@/app/actions/experience";
import { fieldClass } from "@/components/auth/auth-form";
import { toast } from "@/components/community/toast";
import { Overlay } from "@/components/ui/sheet";
import { EXPERIENCE_KINDS, periodLabel, type ExperienceKind } from "@/lib/profile/experience-time";
import type { Dict } from "@/lib/i18n/dict";

type L = Dict["profile"]["experience"];
export type ExperienceRow = { id: string; title: string; org: string; kind: ExperienceKind; location: string | null; startsOn: string; endsOn: string | null; description: string | null };
type Draft = Omit<ExperienceRow, "id"> & { id: string | null; current: boolean };

const blank = (): Draft => ({ id: null, title: "", org: "", kind: "job", location: "", startsOn: "", endsOn: "", description: "", current: true });

/** Account settings: the member's experience list (add, edit, delete), shown on their public profile. */
export function ExperienceEditor({ items, locale, L }: { items: ExperienceRow[]; locale: string; L: L }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  const save = () =>
    draft &&
    start(async () => {
      setError(null);
      const r = await saveExperienceAction({
        id: draft.id,
        title: draft.title,
        org: draft.org,
        kind: draft.kind,
        location: draft.location || null,
        startsOn: draft.startsOn,
        endsOn: draft.current ? null : draft.endsOn || null,
        description: draft.description || null,
      }).catch(() => ({ ok: false as const, error: "invalid" as const }));
      if (!r.ok) return setError(("message" in r && r.message) || L.errors[r.error]);
      setDraft(null);
      toast(L.saved);
      router.refresh();
    });

  const remove = (id: string) =>
    start(async () => {
      const r = await deleteExperienceAction(id).catch(() => ({ ok: false }));
      setAsking(null);
      if (r.ok) {
        toast(L.deleted);
        router.refresh();
      }
    });

  const label = "flex flex-col gap-1.5 text-sm font-medium";
  return (
    <section id="experience" className="scroll-mt-24 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{L.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{L.lead}</p>
        </div>
        <button type="button" onClick={() => (setError(null), setDraft(blank()))} aria-label={L.add} title={L.add} className="grid size-10 shrink-0 place-items-center rounded-full border border-border hover:bg-muted">
          <Plus className="size-5" />
        </button>
      </div>
      {items.length === 0 ? (
        <button type="button" onClick={() => (setError(null), setDraft(blank()))} className="mt-4 inline-flex h-10 items-center rounded-full border border-foreground/70 px-4 text-sm font-semibold hover:bg-muted">
          + {L.add}
        </button>
      ) : (
        <ul className="mt-3">
          {items.map((x) => (
            <li key={x.id} className="flex gap-3 border-b border-border py-3 last:border-b-0">
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                <BriefcaseBusiness className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{x.title}</p>
                <p className="text-sm text-foreground/85">
                  {x.org} · {L.kinds[x.kind]}
                </p>
                <p className="text-sm text-muted-foreground">{periodLabel(x.startsOn, x.endsOn, locale, L)}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button type="button" aria-label={L.edit} onClick={() => (setError(null), setDraft({ ...x, location: x.location ?? "", description: x.description ?? "", endsOn: x.endsOn ?? "", current: !x.endsOn }))} className="grid size-9 place-items-center rounded-full hover:bg-muted">
                  <Pencil className="size-4" />
                </button>
                <button type="button" aria-label={L.delete} onClick={() => setAsking(x.id)} className="grid size-9 place-items-center rounded-full text-danger hover:bg-danger-soft">
                  <Trash2 className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Overlay open={!!draft} onClose={() => setDraft(null)} side="center" bodyClassName="p-4 sm:p-5" title={draft?.id ? L.edit : L.add} closeLabel={L.cancel} z={95}>
        {draft && (
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <label className={label}>
              {L.fields.title}
              <input required minLength={2} maxLength={100} value={draft.title} placeholder={L.fields.titlePh} onChange={(e) => set("title", e.target.value)} className={fieldClass} />
            </label>
            <label className={label}>
              {L.fields.org}
              <input required minLength={2} maxLength={120} value={draft.org} placeholder={L.fields.orgPh} onChange={(e) => set("org", e.target.value)} className={fieldClass} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className={label}>
                {L.fields.kind}
                <select value={draft.kind} onChange={(e) => set("kind", e.target.value as ExperienceKind)} className={fieldClass}>
                  {EXPERIENCE_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {L.kinds[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                {L.fields.location}
                <input maxLength={100} value={draft.location ?? ""} onChange={(e) => set("location", e.target.value)} className={fieldClass} />
              </label>
              <label className={label}>
                {L.fields.start}
                <input required type="month" value={draft.startsOn} onChange={(e) => set("startsOn", e.target.value)} className={fieldClass} />
              </label>
              <label className={label}>
                {L.fields.end}
                <input type="month" required={!draft.current} disabled={draft.current} value={draft.current ? "" : (draft.endsOn ?? "")} onChange={(e) => set("endsOn", e.target.value)} className={fieldClass} />
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={draft.current} onChange={(e) => set("current", e.target.checked)} className="size-4" /> {L.fields.current}
            </label>
            <label className={label}>
              {L.fields.description}
              <textarea rows={3} maxLength={1500} value={draft.description ?? ""} onChange={(e) => set("description", e.target.value)} className={fieldClass} />
            </label>
            {error && <p className="text-sm text-danger">{error}</p>}
            <div className="mt-1 flex justify-end gap-2">
              <button type="button" onClick={() => setDraft(null)} className="h-10 rounded-full border border-border px-4 text-sm font-semibold">
                {L.cancel}
              </button>
              <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60">
                {pending && <Loader2 className="size-4 animate-spin" />} {L.save}
              </button>
            </div>
          </form>
        )}
      </Overlay>

      <Overlay open={!!asking} onClose={() => setAsking(null)} side="center" bodyClassName="p-4 sm:p-5" title={L.deleteAsk} closeLabel={L.cancel} z={95}>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setAsking(null)} className="h-10 rounded-full border border-border px-4 text-sm font-semibold">
            {L.cancel}
          </button>
          <button type="button" disabled={pending} onClick={() => asking && remove(asking)} className="inline-flex h-10 items-center gap-2 rounded-full bg-danger px-4 text-sm font-semibold text-white disabled:opacity-60">
            {pending && <Loader2 className="size-4 animate-spin" />} {L.delete}
          </button>
        </div>
      </Overlay>
    </section>
  );
}
