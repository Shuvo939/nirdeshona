"use client";

import { FileText, MessageSquare, NotebookPen, Quote, RotateCcw, Search, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { emptyMyTrash, emptyStaffTrash, purgeMine, purgeStaff, restoreMine, restoreStaff } from "@/app/actions/trash";
import { toast } from "@/components/community/toast";
import { FeedTime } from "@/components/ui/feed-time";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export type TrashItem = { kind: "article" | "document" | "quote" | "comment"; id: string; title: string; detail: string | null; trashedAt: string; by: string | null };

export type TrashLabels = {
  all: string;
  posts: string;
  comments: string;
  documents: string;
  quotes: string;
  search: string;
  restore: string;
  purge: string;
  empty: string;
  emptyTitle: string;
  emptyText: string;
  purgeTitle: string;
  purgeText: string;
  cancel: string;
  restored: string;
  purged: string;
  emptied: string;
  failed: string;
  daysLeft: string;
  lastDay: string;
  by: string;
  none: string;
  noMatch: string;
  note: string;
};

const ICON = { article: NotebookPen, comment: MessageSquare, document: FileText, quote: Quote };
const DAY = 86_400_000;

/** A bin: what was deleted, how long it stays, restore or erase. `staff` is the admin bin. */
export function TrashList({ items, locale, L, staff = false, canPurge = true }: { items: TrashItem[]; locale: Locale; L: TrashLabels; staff?: boolean; canPurge?: boolean }) {
  const router = useRouter();
  const [rows, setRows] = useState(items);
  const [kind, setKind] = useState<TrashItem["kind"] | "all">("all");
  const [q, setQ] = useState("");
  const [ask, setAsk] = useState<TrashItem | "all" | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [now] = useState(() => Date.now());
  const n = (v: number) => formatNumber(v, locale);

  const kinds = (["article", "comment", "document", "quote"] as const).filter((k) => rows.some((r) => r.kind === k));
  const name = { article: L.posts, comment: L.comments, document: L.documents, quote: L.quotes };
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((r) => (kind === "all" || r.kind === kind) && (!s || r.title.toLowerCase().includes(s) || r.detail?.toLowerCase().includes(s)));
  }, [rows, kind, q]);

  function act(r: TrashItem, what: "restore" | "purge") {
    setBusy(r.id + what);
    start(async () => {
      const fn = what === "restore" ? (staff ? restoreStaff : restoreMine) : staff ? purgeStaff : purgeMine;
      const res = await fn(r.kind, r.id).catch(() => null);
      setBusy(null);
      setAsk(null);
      if (!res?.ok) return void toast(L.failed);
      setRows((v) => v.filter((x) => x.id !== r.id));
      toast(what === "restore" ? L.restored : L.purged);
      router.refresh();
    });
  }
  function emptyAll() {
    start(async () => {
      const res = await (staff ? emptyStaffTrash() : emptyMyTrash()).catch(() => null);
      setAsk(null);
      if (!res?.ok) return void toast(L.failed);
      setRows((v) => (staff ? v.filter((r) => r.kind === "comment") : []));
      toast(L.emptied);
      router.refresh();
    });
  }

  if (!rows.length)
    return (
      <div className="rounded-3xl bg-card px-6 py-12 text-center shadow-soft">
        <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-muted text-muted-foreground">
          <Trash2 className="size-7" />
        </span>
        <h2 className="mt-4 text-lg font-bold">{L.emptyTitle}</h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">{L.emptyText}</p>
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm leading-relaxed text-foreground">{L.note}</p>
      <div className="flex flex-col gap-3 rounded-3xl bg-card p-3 shadow-soft">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-56">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L.search} className="h-10 w-full rounded-full bg-muted pl-10 pr-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
        </label>
        {canPurge && (
          <button type="button" onClick={() => setAsk("all")} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-danger-soft px-4 text-sm font-semibold text-danger transition hover:opacity-90">
            <Trash2 className="size-4" /> {L.empty}
          </button>
        )}
      </div>
      {kinds.length > 1 && (
        <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none]">
          {(["all", ...kinds] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition", kind === k ? "bg-foreground text-background" : "text-foreground/80 hover:bg-muted")}
            >
              {k === "all" ? L.all : name[k]}
              <span className={cn("tabular-nums", kind === k ? "opacity-70" : "")}>{n(k === "all" ? rows.length : rows.filter((r) => r.kind === k).length)}</span>
            </button>
          ))}
        </div>
      )}
      </div>

      {shown.length === 0 ? (
        <p className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">{L.noMatch}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {shown.map((r) => {
            const Icon = ICON[r.kind];
            const left = Math.max(0, 30 - Math.floor((now - new Date(r.trashedAt).getTime()) / DAY));
            return (
              <li key={r.kind + r.id} className="flex items-start gap-3 rounded-2xl bg-card p-3.5 shadow-soft sm:items-center sm:p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
                  <Icon className="size-[18px]" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={cn("line-clamp-2 text-[15px] font-semibold leading-snug", r.kind === "comment" && "font-normal")}>{r.title || "—"}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                    <span>{name[r.kind]}</span>
                    {r.detail && <span className="max-w-[16rem] truncate">· {r.detail}</span>}
                    <span>
                      · <FeedTime date={r.trashedAt} locale={locale} />
                    </span>
                    {r.by && (
                      <span>
                        · {L.by} {r.by}
                      </span>
                    )}
                    <span className={cn("rounded-full px-2 py-0.5 font-semibold", left <= 3 ? "bg-danger-soft text-danger" : "bg-muted")}>{left <= 1 ? L.lastDay : L.daysLeft.replace("{n}", n(left))}</span>
                  </p>
                  <div className="mt-2.5 flex gap-2 sm:hidden">
                    {actions(r)}
                  </div>
                </div>
                <div className="hidden shrink-0 gap-2 sm:flex">
                  {actions(r)}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Overlay open={!!ask} onClose={() => setAsk(null)} side="center" title={ask === "all" ? L.empty : L.purgeTitle} closeLabel={L.cancel} z={90}>
        <div className="p-5">
          {ask && ask !== "all" && <p className="mb-2 line-clamp-2 font-semibold">{ask.title}</p>}
          <p className="text-[15px] leading-relaxed text-muted-foreground">{L.purgeText}</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setAsk(null)} className="rounded-full px-4 py-2 text-sm font-semibold transition hover:bg-muted">
              {L.cancel}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => (ask === "all" ? emptyAll() : ask && act(ask, "purge"))}
              className="rounded-full bg-danger px-5 py-2 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-60"
            >
              {pending ? "…" : ask === "all" ? L.empty : L.purge}
            </button>
          </div>
        </div>
      </Overlay>
    </div>
  );

  function actions(r: TrashItem) {
    return (
      <>
        <button
          type="button"
          disabled={pending}
          onClick={() => act(r, "restore")}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-60"
        >
          <RotateCcw className="size-4" /> {busy === r.id + "restore" ? "…" : L.restore}
        </button>
        {canPurge && (
          <button type="button" onClick={() => setAsk(r)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-danger transition hover:bg-danger-soft">
            <Trash2 className="size-4" /> {L.purge}
          </button>
        )}
      </>
    );
  }
}
