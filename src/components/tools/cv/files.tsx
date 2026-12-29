"use client";

import { useState } from "react";

import { CloudCheck, CloudUpload, CopyPlus, FileText, FileUser, Heart, Mail, Pencil, Plus, Trash2 } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import type { Doc, DocKind } from "@/lib/tools/cv/model";
import { cn } from "@/lib/utils";

import { fill, iconBtn, Input } from "../base/parts";

export const docName = (d: Doc, T: CvText) => d.title.trim() || d.person.name.trim() || T.docs.untitled;
const ICON: Record<DocKind, typeof FileText> = { cv: FileUser, biodata: Heart, letter: Mail };

/** Every CV, biodata and letter on this device: open, make new, copy as a version, rename, delete. */
export function FilesSheet({ open, onClose, docs, now, onOpen, onNew, onCopy, onRename, onRemove, kept, onKeep, locale, T }: { open: boolean; onClose: () => void; docs: Doc[]; now: string; onOpen: (d: Doc) => void; onNew: (k: DocKind) => void; onCopy: (d: Doc) => void; onRename: (d: Doc, title: string) => void; onRemove: (d: Doc) => void; kept: string[]; /** Missing for a guest. */ onKeep?: (d: Doc) => void; locale: Locale; T: CvText }) {
  const D = T.docs;
  const [naming, setNaming] = useState("");
  const when = (at: number) => (at ? new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(at) : "");
  return (
    <Overlay open={open} onClose={onClose} side="bottom" title={D.title} closeLabel={T.bar.close}>
      <div className="flex flex-col gap-4 p-4">
        <div className="grid grid-cols-3 gap-2">
          {([["cv", D.newCv], ["biodata", D.newBiodata], ["letter", D.newLetter]] as const).map(([k, name]) => (
            <button key={k} type="button" onClick={() => onNew(k)} className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-foreground/25 p-2 text-center text-sm font-semibold leading-tight hover:bg-muted">
              <Plus className="size-4" /> {name}
            </button>
          ))}
        </div>
        {docs.length > 0 && (
          <ul className="flex flex-col gap-1" data-cv-files>
            {[...docs].sort((a, b) => b.at - a.at).map((d) => {
              const Icon = ICON[d.kind];
              const name = docName(d, T);
              if (naming === d.id)
                return (
                  <li key={d.id}>
                    <form
                      className="flex gap-2 py-1"
                      onSubmit={(e) => {
                        e.preventDefault();
                        onRename(d, String(new FormData(e.currentTarget).get("name")).slice(0, 80));
                        setNaming("");
                      }}
                    >
                      <Input name="name" aria-label={D.nameLabel} defaultValue={d.title || name} maxLength={80} autoFocus onFocus={(e) => e.target.select()} />
                      <button className="shrink-0 rounded-xl bg-foreground px-4 text-sm font-semibold text-background">{D.ok}</button>
                    </form>
                  </li>
                );
              return (
                <li key={d.id} className={cn("flex items-center rounded-2xl", d.id === now ? "bg-muted" : "hover:bg-muted/60")}>
                  <button type="button" aria-current={d.id === now || undefined} onClick={() => onOpen(d)} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-3 text-left">
                    <Icon className="size-5 shrink-0 text-muted-foreground" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{when(d.at)}</span>
                    </span>
                  </button>
                  {onKeep && (
                    <button type="button" aria-pressed={kept.includes(d.id)} className={cn(iconBtn, "w-9 aria-pressed:text-success")} aria-label={`${kept.includes(d.id) ? T.cloud.kept : T.cloud.keep}: ${name}`} title={kept.includes(d.id) ? T.cloud.kept : T.cloud.keep} onClick={() => onKeep(d)}>
                      {kept.includes(d.id) ? <CloudCheck className="size-4" /> : <CloudUpload className="size-4" />}
                    </button>
                  )}
                  <button type="button" className={cn(iconBtn, "w-9")} aria-label={`${D.copy}: ${name}`} title={D.copy} onClick={() => onCopy(d)}><CopyPlus className="size-4" /></button>
                  <button type="button" className={cn(iconBtn, "w-9")} aria-label={`${D.rename}: ${name}`} title={D.rename} onClick={() => setNaming(d.id)}><Pencil className="size-4" /></button>
                  <button type="button" className={cn(iconBtn, "w-9 hover:text-danger")} aria-label={`${D.remove}: ${name}`} title={D.remove} onClick={() => onRemove(d)}><Trash2 className="size-4" /></button>
                </li>
              );
            })}
          </ul>
        )}
        {docs.length > 0 && <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground"><CloudUpload className="mt-0.5 size-3.5 shrink-0" /> {onKeep ? T.cloud.hint : T.cloud.login}</p>}
      </div>
    </Overlay>
  );
}
export const versionName = (d: Doc, docs: Doc[], T: CvText, locale: Locale) => {
  const base = docName(d, T).replace(/ \((সংস্করণ|version) .+\)$/, "");
  const n = docs.filter((x) => docName(x, T).startsWith(base)).length + 1;
  return `${base} (${fill(T.docs.version, { n: new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(n) })})`;
};
