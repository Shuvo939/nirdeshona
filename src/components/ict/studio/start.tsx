"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Code2, Copy, Database, FileCode2, Globe, HardDrive, Loader2, MoreVertical, Play, Plus, Search, Share2, Terminal, Trash2 } from "@/components/icons";
import { useAccount } from "@/components/account/account-provider";
import { toast } from "@/components/community/toast";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { dropVersions } from "@/lib/browser/code-versions";
import { formatNumber, timeAgo, type Locale } from "@/lib/i18n/config";
import { STUDIO } from "@/lib/i18n/ict-studio";
import { KINDS, STARTERS, type PFile, type ProjectKind } from "@/lib/ict/studio";
import { cn } from "@/lib/utils";

import { SamplesList } from "./samples-list";
import { ShareProject } from "./share";
import { WhatRuns } from "./side";
import { forgetCopy, LAST, readJson, type Last } from "./use-project";

const ICON: Record<ProjectKind, typeof Code2> = { c: Code2, web: Globe, sql: Database, python: FileCode2, js: Terminal };
const TINT: Record<ProjectKind, string> = { c: "tint-blue", web: "tint-orange", sql: "tint-violet", python: "tint-green", js: "tint-amber" };
type Item = { id: string; title: string; kind: ProjectKind; updatedAt: string; shared?: boolean };
type Draft = { kind: ProjectKind; files: PFile[] };

/** Drafts the older playground kept on the device, one for each language. */
function oldDrafts(): Draft[] {
  return KINDS.flatMap((kind) => {
    const files = readJson<PFile[]>(`nd.ict.scratch.${kind}`);
    return Array.isArray(files) && files.length && files.every((f) => typeof f?.name === "string" && typeof f.code === "string") ? [{ kind, files }] : [];
  });
}

function Badge({ kind, className }: { kind: ProjectKind; className?: string }) {
  const I = ICON[kind];
  return (
    <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", TINT[kind], className)}>
      <I className="size-5" />
    </span>
  );
}

/** The studio's first page: where you were, your projects, and a new one in any language, empty or from a sample. */
export function StudioStart({ locale }: { locale: Locale }) {
  const T = STUDIO[locale];
  const { status, user } = useAccount();
  const router = useRouter();
  const [list, setList] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [last, setLast] = useState<Last | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<ProjectKind | null>(null);
  const [most, setMost] = useState(6);
  const [menu, setMenu] = useState<string | null>(null);
  const [kind, setKind] = useState<ProjectKind>("c");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [sharing, setSharing] = useState<Item | null>(null);
  const [confirm, dialog] = useConfirm(locale);
  const fresh = useRef<HTMLElement>(null);

  const read = useCallback(() => {
    setFailed(false);
    fetch("/api/ict/projects", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ projects: Item[] }>) : Promise.reject(new Error(String(r.status)))))
      .then((j) => setList(j.projects))
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    if (status !== "ready" || !user) return;
    queueMicrotask(() => {
      setLast(readJson<Last>(LAST));
      setDrafts(oldDrafts());
      read();
    });
  }, [status, user, read]);

  const create = async (k: ProjectKind, name: string, files: PFile[], mark: string) => {
    if (busy) return;
    setBusy(mark);
    const r = await fetch("/api/ict/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: name.trim().slice(0, 80) || T.kinds[k], kind: k, files }) }).catch(() => null);
    const j = r?.ok ? ((await r.json()) as { id: string }) : null;
    if (!j) {
      setBusy(null);
      return toast(r?.status === 409 ? T.full : r?.status === 401 ? T.login : T.failed, 4500);
    }
    if (mark.startsWith("draft"))
      try {
        localStorage.removeItem(`nd.ict.scratch.${k}`);
      } catch {}
    router.push(`/${locale}/ict/code/${j.id}`);
  };
  const copy = async (p: Item) => {
    setMenu(null);
    const r = await fetch(`/api/ict/projects/${p.id}`, { cache: "no-store" }).catch(() => null);
    const j = r?.ok ? ((await r.json()) as { project: { files: PFile[] } }) : null;
    if (!j) return toast(T.failed);
    await create(p.kind, T.copyOf.replace("{title}", p.title.slice(0, 70)), j.project.files, p.id);
  };
  const remove = async (p: Item) => {
    setMenu(null);
    if (!(await confirm({ title: T.removeTitle, text: T.removeText.replace("{title}", p.title), mode: "forever", confirmLabel: T.remove, icon: <Trash2 /> }))) return;
    const r = await fetch(`/api/ict/projects/${p.id}`, { method: "DELETE" }).catch(() => null);
    if (!r?.ok) return toast(T.failed);
    forgetCopy(p.id);
    void dropVersions(p.id);
    setList((l) => l?.filter((x) => x.id !== p.id) ?? null);
  };

  const now = list?.find((p) => p.id === last?.id) ?? list?.[0];
  const kinds = KINDS.filter((k) => list?.some((p) => p.kind === k));
  const found = (list ?? []).filter((p) => (!only || p.kind === only) && p.title.toLowerCase().includes(q.trim().toLowerCase()));
  const address = (p: Item) => `/${locale}/ict/code/${p.id}`;
  const mostly = !q && !only ? most : 60;

  return (
    <div className="flex flex-col gap-7">
      {dialog}
      {sharing && <ShareProject locale={locale} id={sharing.id} title={sharing.title} onClose={() => (setSharing(null), read())} />}
      {now && (
        <section aria-label={T.resume}>
          <h2 className="mb-2.5 px-1 text-lg font-bold">{T.resume}</h2>
          <Link href={address(now)} className="flex items-center gap-3.5 rounded-3xl bg-card p-4 shadow-soft transition hover:bg-muted/40 sm:p-5">
            <Badge kind={now.kind} className="sm:size-14" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-base font-bold sm:text-lg">{now.title}</span>
              <span className="block truncate text-sm text-muted-foreground">
                {T.kinds[now.kind]} · {last?.id === now.id && last.file ? T.resumeAt.replace("{file}", last.file).replace("{line}", formatNumber(last.line, locale)) : timeAgo(now.updatedAt, locale)}
              </span>
            </span>
            <span className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-go px-4 text-sm font-semibold text-white max-[400px]:size-11 max-[400px]:justify-center max-[400px]:px-0">
              <Play className="size-4 fill-current" /> <span className="max-[400px]:sr-only">{T.go}</span>
            </span>
          </Link>
        </section>
      )}

      {user && (
        <section aria-label={T.projects}>
          <h2 className="mb-2.5 px-1 text-lg font-bold">
            {T.projects} {!!list?.length && <span className="text-sm font-semibold text-muted-foreground">{formatNumber(list.length, locale)}</span>}
          </h2>
          <div className="rounded-3xl bg-card p-2 shadow-soft sm:p-3">
            {(list?.length ?? 0) > 6 && (
              <div className="flex flex-wrap items-center gap-2 p-1 pb-2.5">
                <label className="relative min-w-48 flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.searchProjects} aria-label={T.searchProjects} className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-foreground/30" />
                </label>
                {kinds.length > 1 && (
                  <span className="flex max-w-full gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {[null, ...kinds].map((k) => (
                      <button key={k ?? ""} type="button" aria-pressed={only === k} onClick={() => setOnly(k)} className={cn("h-9 shrink-0 whitespace-nowrap rounded-full px-3 text-xs font-semibold", only === k ? "bg-foreground text-background" : "bg-muted")}>
                        {k ? T.kinds[k] : T.allKinds}
                      </button>
                    ))}
                  </span>
                )}
              </div>
            )}
            {failed ? (
              <p className="p-3 text-sm text-muted-foreground">
                {T.listFailed}{" "}
                <button type="button" onClick={read} className="font-semibold text-foreground underline">
                  {T.retry}
                </button>
              </p>
            ) : !list ? (
              <Loader2 className="m-3 size-5 animate-spin text-muted-foreground" />
            ) : !found.length ? (
              <p className="p-3 text-sm text-muted-foreground">{list.length ? T.noneFound : T.none}</p>
            ) : (
              <ul className="grid gap-x-2 sm:grid-cols-2">
                {found.slice(0, mostly).map((p) => (
                  <li key={p.id} className="relative flex min-w-0 items-center rounded-2xl hover:bg-muted/60">
                    <Link href={address(p)} className="flex min-w-0 flex-1 items-center gap-3 p-2.5">
                      <Badge kind={p.kind} className="size-10 rounded-xl" />
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold">{p.title}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {T.kinds[p.kind]} · {timeAgo(p.updatedAt, locale)}{p.shared ? ` · ${T.sharedOn}` : ""}
                        </span>
                      </span>
                    </Link>
                    <button type="button" onClick={() => setMenu(menu === p.id ? null : p.id)} aria-expanded={menu === p.id} aria-label={`${p.title}: ${T.actions}`} className="mr-1 grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted">
                      {busy === p.id ? <Loader2 className="size-4 animate-spin" /> : <MoreVertical className="size-4" />}
                    </button>
                    {menu === p.id && (
                      <>
                        <button type="button" aria-hidden tabIndex={-1} onClick={() => setMenu(null)} className="fixed inset-0 z-20 cursor-default" />
                        <span className="animate-menu-in absolute right-2 top-12 z-30 flex w-44 flex-col rounded-2xl border border-border bg-card p-1.5 shadow-xl">
                          <button type="button" onClick={() => (setMenu(null), setSharing(p))} className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold hover:bg-muted">
                            <Share2 className="size-4" /> {T.share}
                          </button>
                          <button type="button" onClick={() => void copy(p)} className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold hover:bg-muted">
                            <Copy className="size-4" /> {T.duplicate}
                          </button>
                          <button type="button" onClick={() => void remove(p)} className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-danger hover:bg-muted">
                            <Trash2 className="size-4" /> {T.remove}
                          </button>
                        </span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {found.length > mostly && (
              <button type="button" onClick={() => setMost(60)} className="m-1 h-10 rounded-full bg-muted px-4 text-sm font-semibold">
                {T.more.replace("{n}", formatNumber(found.length - mostly, locale))}
              </button>
            )}
          </div>
        </section>
      )}

      {drafts.length > 0 && (
        <section aria-label={T.drafts}>
          <h2 className="mb-2.5 px-1 text-lg font-bold">{T.drafts}</h2>
          <div className="flex flex-wrap gap-2">
            {drafts.map((d) => (
              <button key={d.kind} type="button" disabled={!!busy} onClick={() => void create(d.kind, T.draftOf.replace("{kind}", T.kinds[d.kind]), d.files, `draft-${d.kind}`)} className="inline-flex h-11 items-center gap-2 rounded-2xl bg-card px-4 text-sm font-semibold shadow-soft hover:bg-muted/40 disabled:opacity-60">
                {busy === `draft-${d.kind}` ? <Loader2 className="size-4 animate-spin" /> : <HardDrive className="size-4 text-muted-foreground" />} {T.draftOf.replace("{kind}", T.kinds[d.kind])}
              </button>
            ))}
          </div>
        </section>
      )}

      <section ref={fresh} aria-label={T.fresh}>
        <h2 className="mb-2.5 px-1 text-lg font-bold">{T.fresh}</h2>
        <div role="radiogroup" aria-label={T.pickKind} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {KINDS.map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={cn("flex min-w-0 items-center gap-2.5 rounded-2xl border-2 bg-card p-2.5 text-left transition lg:flex-col lg:items-start lg:p-3.5", kind === k ? "border-foreground" : "border-transparent shadow-soft hover:bg-muted/40")}>
              <Badge kind={k} className="size-10 rounded-xl" />
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-snug">{T.kinds[k]}</span>
                <span className="block text-xs leading-snug text-muted-foreground max-sm:hidden">{T.kindText[k]}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="mt-3 grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="flex min-w-0 flex-col gap-4 rounded-3xl bg-card p-4 shadow-soft sm:p-5">
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void create(kind, title, STARTERS[kind], "blank");
              }}
            >
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={`${T.name}: ${T.kinds[kind]}`} aria-label={T.name} className="h-11 min-w-40 flex-1 rounded-2xl border border-border bg-background px-4 text-[15px] outline-none focus:border-foreground/30" />
              <button type="submit" disabled={!!busy} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-go px-5 text-sm font-semibold text-white transition active:scale-95 disabled:opacity-60 max-sm:flex-1">
                {busy === "blank" ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} {busy === "blank" ? T.making : T.blank}
              </button>
            </form>
            <div>
              <h3 className="mb-2.5 text-sm font-bold">{T.orSample}</h3>
              <SamplesList key={kind} kind={kind} locale={locale} T={T} grid busy={busy === "sample"} action={T.startSample} onPick={(s) => void create(kind, title || (locale === "bn" ? s.title : s.titleEn), s.files, "sample")} />
            </div>
          </div>
          <div className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
            <WhatRuns kind={kind} T={T} />
            <p className="mt-4 border-t border-border px-1 pt-3 text-xs leading-relaxed text-muted-foreground">{T.runsNote}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
