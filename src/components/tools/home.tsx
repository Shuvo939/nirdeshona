"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";

import { toast } from "@/components/community/toast";
import { ArrowRight, FileText, FileUp, Search, Star, X } from "@/components/icons";
import Link from "@/components/ui/link";
import { VoiceButton } from "@/components/ui/voice-button";
import { useAccount } from "@/components/account/account-provider";
import { handFiles } from "@/lib/browser/draft";
import type { Locale } from "@/lib/i18n/config";
import type { StudioText } from "@/lib/i18n/studios";
import { findTools, type Findable } from "@/lib/tools/find";
import { goingWork, type Going } from "@/lib/tools/going";
import type { FileKind, StudioSlug, TaskId } from "@/lib/tools/studios";
import { cn, href } from "@/lib/utils";

import { favourites, onPrefs, recents } from "./prefs";
import { StudioArt } from "./studio-art";
import { STUDIO_LOOK, TASK_ICON } from "./studio-look";

export type HomeTask = Findable & { id: TaskId; studio: StudioSlug; label: string; href: string; takes?: FileKind };
/** Pages under a task (each ready letter): only found by asking. */
export type HomeExtra = Findable & { key: string; of: TaskId; label: string; href: string };
export type HomeStudio = { slug: StudioSlug; name: string; text: string; href: string };

const kindOf = (f: File): FileKind | null => (f.type.startsWith("image/") || /\.hei[cf]$/i.test(f.name) ? "image" : f.type === "application/pdf" || /\.pdf$/i.test(f.name) ? "pdf" : null);
const h2 = "mb-2.5 flex items-center gap-2 text-lg font-bold";

/** The tools' home: say or drop what you have, then what is under way, one's own tools, the studios and what most people use. */
export function ToolsHome({ tasks, extra, studios, popular, pdfTalk, labels: L, locale }: { tasks: HomeTask[]; extra: HomeExtra[]; studios: HomeStudio[]; popular: TaskId[]; /** Where a PDF can be asked about (the study tool). */ pdfTalk: string; labels: StudioText["ui"]; locale: Locale }) {
  const router = useRouter();
  const me = useAccount().user?.id;
  const [q, setQ] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  const [going, setGoing] = useState<Going[]>([]);
  const [mine, setMine] = useState<TaskId[]>([]);
  const [stars, setStars] = useState<TaskId[]>([]);
  const pick = useRef<HTMLInputElement>(null);
  const byId = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);

  useEffect(() => {
    const load = () => {
      const fav = favourites();
      setStars(fav);
      setMine([...new Set([...fav, ...recents()])].slice(0, 8));
      try {
        setGoing(goingWork((k) => localStorage.getItem(k), me));
      } catch {
        /* storage blocked */
      }
    };
    queueMicrotask(load);
    return onPrefs(load);
  }, [me]);

  const found = q.trim() ? findTools(q, tasks, 8) : [];
  const under = q.trim() ? findTools(q, extra, found.length > 4 ? 3 : 6) : [];
  const first = found[0]?.href ?? under[0]?.href;
  const kind = files.length ? kindOf(files[0]) : null;

  function add(list: FileList | null) {
    const all = [...(list ?? [])];
    if (!all.length) return;
    const k = all.map(kindOf).find(Boolean);
    if (!k) return toast(L.badFile);
    // One kind at a time: the first one that can be used decides.
    setFiles(all.filter((f) => kindOf(f) === k));
    setQ("");
  }
  const go = (to: string) => {
    handFiles(files);
    router.push(to);
  };
  const drop = {
    onDragOver: (e: DragEvent) => (e.preventDefault(), setOver(true)),
    onDragLeave: (e: DragEvent<HTMLElement>) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false),
    onDrop: (e: DragEvent) => (e.preventDefault(), setOver(false), add(e.dataTransfer.files)),
  };

  const line = (t: HomeTask, key: string = t.id) => {
    const I = TASK_ICON[t.id];
    return (
      <li key={key}>
        <Link href={t.href} className="flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 transition hover:bg-foreground/[0.05]">
          <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", STUDIO_LOOK[t.studio].tint)}>
            <I className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t.label}</span>
            <span className="line-clamp-1 text-sm text-muted-foreground">{t.text}</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      </li>
    );
  };
  const small = (t: HomeTask, star?: boolean) => {
    const I = TASK_ICON[t.id];
    return (
      <li key={t.id}>
        <Link href={t.href} className="flex h-full min-h-14 items-center gap-2.5 rounded-2xl border border-border bg-card p-3 text-sm font-semibold leading-snug shadow-soft transition hover:shadow-hover">
          <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", STUDIO_LOOK[t.studio].tint)}>
            <I className="size-[18px]" />
          </span>
          <span className="min-w-0 flex-1">{t.label}</span>
          {star && <Star className="size-4 shrink-0 fill-current text-amber-500" aria-hidden />}
        </Link>
      </li>
    );
  };
  const grid = "grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-4";

  return (
    <div className="flex flex-col gap-6 sm:gap-8" data-tools-home>
      <section {...drop} className={cn("rounded-3xl border bg-card p-3 shadow-soft transition sm:p-5", over ? "border-foreground" : "border-border")}>
        {files.length === 0 ? (
          <>
            <label className="relative block">
              <span className="mb-2 block px-1 text-lg font-bold sm:text-2xl">{L.ask}</span>
              <Search className="pointer-events-none absolute bottom-[1.05rem] left-4 size-5 text-muted-foreground" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && first && router.push(first)} placeholder={L.askHint} className="h-14 w-full rounded-2xl bg-muted pl-12 pr-24 text-base outline-none transition focus:ring-2 focus:ring-foreground/20 [&::-webkit-search-cancel-button]:hidden" />
              <VoiceButton onText={setQ} className={cn("absolute bottom-2", q ? "right-12" : "right-2")} />
              {q && (
                <button type="button" onClick={() => setQ("")} aria-label={L.clear} className="absolute bottom-2 right-2 grid size-10 place-items-center rounded-full hover:bg-foreground/[0.06]">
                  <X className="size-4" />
                </button>
              )}
            </label>
            {q.trim() ? (
              <div className="mt-2" aria-live="polite">
                {first ? <ul aria-label={L.results}>{found.map((t) => line(t))}{under.map((x) => line({ ...byId.get(x.of)!, label: x.label, href: x.href, text: byId.get(x.of)!.label }, x.key))}</ul> : <p className="px-1 py-4 text-muted-foreground">{L.none}</p>}
              </div>
            ) : (
              <button type="button" onClick={() => pick.current?.click()} className={cn("mt-3 flex w-full items-center gap-3 rounded-2xl border-2 border-dashed p-3 text-left transition sm:justify-center sm:p-6", over ? "border-foreground bg-foreground/[0.04]" : "border-border hover:border-foreground/30")}>
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-foreground text-background">
                  <FileUp className="size-5" />
                </span>
                <span>
                  <span className="block font-semibold">{over ? L.dropHere : L.drop}</span>
                  <span className="block text-sm text-muted-foreground">{L.dropText}</span>
                </span>
              </button>
            )}
          </>
        ) : (
          <div data-tools-file>
            <div className="flex items-center gap-3 px-1">
              <Thumb file={files[0]} image={kind === "image"} />
              <p className="min-w-0 flex-1">
                <span className="block font-bold sm:text-lg">{L.fileFor}</span>
                <span className="block truncate text-sm text-muted-foreground">{files[0].name}{files.length > 1 && ` +${files.length - 1}`}</span>
              </p>
              <button type="button" onClick={() => setFiles([])} aria-label={L.remove} title={L.remove} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-foreground/[0.06]">
                <X className="size-5" />
              </button>
            </div>
            <ul className="mt-3 grid gap-1 sm:grid-cols-2">
              {tasks.filter((t) => t.takes === kind).map((t) => (
                <li key={t.id}>
                  <Act onClick={() => go(t.href)} icon={TASK_ICON[t.id]} tint={STUDIO_LOOK[t.studio].tint} name={t.label} text={t.text} />
                </li>
              ))}
              {kind === "pdf" && (
                <li>
                  <Act onClick={() => go(pdfTalk)} icon={FileText} tint="tint-rose" name={L.pdfTalk} text={L.pdfTalkText} />
                </li>
              )}
            </ul>
          </div>
        )}
        <input ref={pick} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => (add(e.target.files), (e.target.value = ""))} />
      </section>

      {!q.trim() && going.length > 0 && (
        <section aria-label={L.going}>
          <h2 className={h2}>{L.going}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3">
            {going.map((g) => {
              const t = byId.get(g.id)!;
              const I = TASK_ICON[g.id];
              return (
                <li key={g.id}>
                  <Link href={g.path ? href(locale, g.path) : t.href} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft transition hover:shadow-hover">
                    <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", STUDIO_LOOK[t.studio].tint)}>
                      <I className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{g.title}</span>
                      <span className="block truncate text-sm text-muted-foreground">{t.label}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-foreground/[0.06] px-3 py-1.5 text-sm font-semibold">{L.resume}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {!q.trim() && mine.length > 0 && (
        <section aria-label={L.yours}>
          <h2 className={h2}>{L.yours}</h2>
          <ul className={grid}>{mine.map((id) => small(byId.get(id)!, stars.includes(id)))}</ul>
        </section>
      )}

      <section aria-label={L.studios}>
        <h2 className={h2}>{L.studios}</h2>
        <ul className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
          {studios.map((s) => (
            <li key={s.slug}>
              <Link href={s.href} data-studio={s.slug} className={cn("group flex h-full flex-col overflow-hidden rounded-3xl transition hover:-translate-y-0.5", STUDIO_LOOK[s.slug].tint)}>
                <StudioArt studio={s.slug} className="w-full px-3 pt-3 transition duration-300 group-hover:scale-[1.03]" />
                <span className="flex flex-1 flex-col p-3 pt-2 sm:p-4 sm:pt-2">
                  <span className="font-bold leading-snug text-foreground xl:text-lg">{s.name}</span>
                  <span className="mt-0.5 text-[13px] leading-snug text-muted-foreground sm:text-sm">{s.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label={L.popular}>
        <h2 className={h2}>{L.popular}</h2>
        <ul className={grid}>{popular.map((id) => small(byId.get(id)!))}</ul>
      </section>
    </div>
  );
}

function Act({ onClick, icon: Icon, tint, name, text }: { onClick: () => void; icon: typeof FileText; tint: string; name: string; text: string }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-foreground/[0.05]">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tint)}>
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{name}</span>
        <span className="line-clamp-2 text-sm text-muted-foreground">{text}</span>
      </span>
    </button>
  );
}

/** A small look at the chosen photo; a PDF shows a sheet. */
function Thumb({ file, image }: { file: File; image: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!image) return;
    const u = URL.createObjectURL(file);
    queueMicrotask(() => setUrl(u));
    return () => URL.revokeObjectURL(u);
  }, [file, image]);
  return (
    <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted">
      {/* eslint-disable-next-line @next/next/no-img-element -- a file on this device */}
      {image && url ? <img src={url} alt="" className="size-full object-cover" /> : <FileText className="size-6 text-muted-foreground" />}
    </span>
  );
}
