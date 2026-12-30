"use client";

import { useState } from "react";

import { CloudCheck, CloudOff, CloudUpload, CopyPlus, FileText, FileUp, FileUser, Heart, Mail, MoreHorizontal, Pencil, Trash2 } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import type { Doc, DocKind } from "@/lib/tools/cv/model";
import { cn } from "@/lib/utils";

import { fill, iconBtn, Input } from "../base/parts";

export const KIND_ICON: Record<DocKind, typeof FileText> = { cv: FileUser, biodata: Heart, letter: Mail };
/** Its own name, the person's, or "New CV". */
export const docName = (d: Doc, T: CvText) => d.title.trim() || d.person.name.trim() || T.docs.names[d.kind];

/** Every CV, biodata and letter on this device: open, make new, copy as a version, rename, delete. Every button says what it does. */
export function FilesSheet({ open, onClose, docs, now, onOpen, onNew, onBring, onCopy, onRename, onRemove, kept, onKeep, locale, T }: { open: boolean; onClose: () => void; docs: Doc[]; now: string; onOpen: (d: Doc) => void; onNew: (k: DocKind) => void; onBring: () => void; onCopy: (d: Doc) => void; onRename: (d: Doc, title: string) => void; onRemove: (d: Doc) => void; kept: string[]; /** Missing for a guest. */ onKeep?: (d: Doc) => void; locale: Locale; T: CvText }) {
  const D = T.docs;
  const [naming, setNaming] = useState("");
  /** The file whose actions are shown. */
  const [acts, setActs] = useState("");
  const when = (at: number) => (at ? new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(at) : "");
  const act = "flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium transition hover:bg-foreground/[0.06]";
  return (
    <Overlay open={open} onClose={onClose} side="bottom" title={D.title} closeLabel={T.bar.close}>
      <div className="flex flex-col gap-5 p-4">
        <section aria-labelledby="cv-new">
          <h3 id="cv-new" className="mb-2 text-sm font-semibold text-muted-foreground">{D.fresh}</h3>
          <div className="grid grid-cols-3 gap-2">
            {(["cv", "biodata", "letter"] as const).map((k) => {
              const Icon = KIND_ICON[k];
              return (
                <button key={k} type="button" onClick={() => onNew(k)} className="flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border border-border p-2 text-center text-sm font-semibold leading-tight transition hover:border-foreground/40 hover:bg-muted">
                  <Icon className="size-5" /> {D.kinds[k]}
                </button>
              );
            })}
          </div>
          <button type="button" onClick={onBring} className="mt-2 flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border px-4 py-2 text-left transition hover:bg-muted">
            <FileUp className="size-5 shrink-0" />
            <span className="min-w-0"><span className="block text-sm font-semibold">{T.bring.title}</span><span className="block text-xs text-muted-foreground">{T.bring.text}</span></span>
          </button>
        </section>
        <section aria-labelledby="cv-mine">
          <h3 id="cv-mine" className="mb-2 text-sm font-semibold text-muted-foreground">{D.mine}</h3>
          {docs.length === 0 && <p className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">{D.none}</p>}
          <ul className="flex flex-col gap-1.5" data-cv-files>
            {[...docs].sort((a, b) => b.at - a.at).map((d) => {
              const Icon = KIND_ICON[d.kind];
              const name = docName(d, T);
              const inAccount = kept.includes(d.id);
              const more = acts === d.id;
              return (
                <li key={d.id} className={cn("rounded-2xl border border-border", d.id === now && "border-foreground/50 bg-muted/60")}>
                  {naming === d.id ? (
                    <form
                      className="flex gap-2 p-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        onRename(d, String(new FormData(e.currentTarget).get("name")).trim().slice(0, 80));
                        setNaming("");
                      }}
                    >
                      <Input name="name" aria-label={D.nameLabel} defaultValue={d.title || name} maxLength={80} autoFocus onFocus={(e) => e.target.select()} />
                      <button className="shrink-0 rounded-xl bg-foreground px-4 text-sm font-semibold text-background">{D.ok}</button>
                    </form>
                  ) : (
                    <div className="flex items-center">
                      <button type="button" aria-current={d.id === now || undefined} onClick={() => onOpen(d)} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 text-left hover:bg-muted/60">
                        <Icon className="size-5 shrink-0 text-muted-foreground" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{name}</span>
                          <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                            {inAccount && <CloudCheck className="size-3.5 shrink-0 text-success" aria-label={T.cloud.kept} />}
                            <span className="truncate">{D.kinds[d.kind]} · {d.id === now ? D.openNow : when(d.at)}</span>
                          </span>
                        </span>
                      </button>
                      <button type="button" aria-expanded={more} aria-label={`${D.more}: ${name}`} title={D.more} onClick={() => setActs(more ? "" : d.id)} className={cn(iconBtn, "mr-1.5 aria-expanded:bg-foreground aria-expanded:text-background lg:size-10")}><MoreHorizontal className="size-5" /></button>
                    </div>
                  )}
                  {more && naming !== d.id && (
                    <div className="grid grid-cols-2 gap-1 border-t border-border p-1.5">
                      <button type="button" className={act} onClick={() => setNaming(d.id)}><Pencil className="size-4" /> {D.rename}</button>
                      <button type="button" className={act} onClick={() => onCopy(d)}><CopyPlus className="size-4" /> {D.copy}</button>
                      {onKeep && <button type="button" aria-pressed={inAccount} className={act} onClick={() => onKeep(d)}>{inAccount ? <CloudOff className="size-4" /> : <CloudUpload className="size-4" />} {inAccount ? T.cloud.offShort : T.cloud.keep}</button>}
                      <button type="button" className={cn(act, "text-danger")} onClick={() => onRemove(d)}><Trash2 className="size-4" /> {D.remove}</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
        <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground"><CloudUpload className="mt-0.5 size-3.5 shrink-0" /> {onKeep ? T.cloud.hint : T.cloud.login}</p>
      </div>
    </Overlay>
  );
}
export const versionName = (d: Doc, docs: Doc[], T: CvText, locale: Locale) => {
  const base = docName(d, T).replace(/ \((সংস্করণ|version) .+\)$/, "");
  const n = docs.filter((x) => docName(x, T).startsWith(base)).length + 1;
  return `${base} (${fill(T.docs.version, { n: new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(n) })})`;
};
