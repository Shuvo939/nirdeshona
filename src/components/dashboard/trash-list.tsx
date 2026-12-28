"use client";

import { Bell, BookMarked, FolderOpen, Shuffle, CalendarCheck, ClipboardCheck, FileText, ListChecks, MessageCircle, MessageCircleQuestion, MessageSquare, MessagesSquare, NotebookPen, Quote, RotateCcw, Search, Star, StickyNote, Trash2, Bot, Repeat, Wand2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { purgeMine, purgeStaff, restoreMine, restoreStaff } from "@/app/actions/trash";
import { toast } from "@/components/community/toast";
import { SelectBar, SelectBox, selectBarBtn, useConfirm, useSelection } from "@/components/ui/confirm";
import { FeedTime } from "@/components/ui/feed-time";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

const KINDS = ["article", "thread", "answer", "comment", "note", "review", "notification", "toolRun", "card", "plan", "question", "practiceSet", "chat", "quoteSet", "result", "document", "quote", "disha", "dishaTest"] as const;
type Kind = (typeof KINDS)[number];

export type TrashItem = { kind: Kind; id: string; title: string; detail: string | null; trashedAt: string; by: string | null; sub?: string | null };

export type TrashLabels = {
  all: string;
  posts: string;
  comments: string;
  documents: string;
  quotes: string;
  threads: string;
  post: string;
  question: string;
  answers: string;
  notifications: string;
  notes: string;
  reviews: string;
  results: string;
  toolRuns: string;
  cards: string;
  plans: string;
  savedQuestions: string;
  practiceSets: string;
  chats: string;
  quoteSets: string;
  search: string;
  restore: string;
  purge: string;
  emptyTitle: string;
  emptyText: string;
  purgeTitle: string;
  purgeMany: string;
  purgeText: string;
  cancel: string;
  restored: string;
  purged: string;
  failed: string;
  daysLeft: string;
  lastDay: string;
  by: string;
  none: string;
  noMatch: string;
  note: string;
  resultNote: string;
};

const ICON: Record<Kind, typeof Bell> = {
  article: NotebookPen,
  thread: MessagesSquare,
  answer: MessageCircleQuestion,
  comment: MessageSquare,
  note: StickyNote,
  review: Star,
  notification: Bell,
  result: ClipboardCheck,
  toolRun: Wand2,
  card: Repeat,
  plan: CalendarCheck,
  question: BookMarked,
  practiceSet: Shuffle,
  chat: MessageCircle,
  quoteSet: FolderOpen,
  document: FileText,
  quote: Quote,
  disha: Bot,
  dishaTest: ListChecks,
};
const DAY = 86_400_000;
const key = (r: { kind: string; id: string }) => `${r.kind}:${r.id}`;

/**
 * A bin: what was deleted, how long it stays, restore or erase — one at a time, or several in
 * select mode. Erasing always asks first. `staff` is the admin bin.
 */
export function TrashList({ items, locale, L, staff = false, canPurge = true }: { items: TrashItem[]; locale: Locale; L: TrashLabels; staff?: boolean; canPurge?: boolean }) {
  const router = useRouter();
  const [rows, setRows] = useState(items);
  const [kind, setKind] = useState<Kind | "all">("all");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [now] = useState(() => Date.now());
  const [confirm, dialog] = useConfirm(locale);
  const sel = useSelection();
  const D = DELETE_UI[locale];
  const n = (v: number) => formatNumber(v, locale);

  const kinds = KINDS.filter((k) => rows.some((r) => r.kind === k));
  const name: Record<Kind, string> = {
    article: L.posts,
    thread: L.threads,
    answer: L.answers,
    comment: L.comments,
    note: L.notes,
    review: L.reviews,
    notification: L.notifications,
    result: L.results,
    toolRun: L.toolRuns,
    card: L.cards,
    plan: L.plans,
    question: L.savedQuestions,
    practiceSet: L.practiceSets,
    chat: L.chats,
    quoteSet: L.quoteSets,
    document: L.documents,
    quote: L.quotes,
    disha: "Disha",
    dishaTest: "Disha test question",
  };
  const label = (r: TrashItem) => (r.kind === "thread" ? (r.sub === "question" ? L.question : L.post) : name[r.kind]);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows
      .filter((r) => (kind === "all" || r.kind === kind) && (!s || r.title.toLowerCase().includes(s) || r.detail?.toLowerCase().includes(s)))
      .sort((a, b) => b.trashedAt.localeCompare(a.trashedAt));
  }, [rows, kind, q]);
  const picked = rows.filter((r) => sel.has(key(r)));

  async function act(list: TrashItem[], what: "restore" | "purge") {
    if (!list.length) return;
    if (what === "purge") {
      const results = list.some((r) => r.kind === "result");
      const ok = await confirm({
        title: list.length > 1 ? L.purgeMany : L.purgeTitle,
        mode: "forever",
        count: list.length,
        text: results ? `${list.length > 1 ? D.manyForever(n(list.length)) : D.forever} ${L.resultNote}` : undefined,
      });
      if (!ok) return;
    }
    setBusy(list.length === 1 ? key(list[0]) + what : "many");
    start(async () => {
      const fn = what === "restore" ? (staff ? restoreStaff : restoreMine) : staff ? purgeStaff : purgeMine;
      const res = await fn(list.map((r) => ({ kind: r.kind, id: r.id }))).catch(() => null);
      setBusy(null);
      if (!res?.ok) return void toast(L.failed);
      const done = new Set(res.done ?? []);
      setRows((v) => v.filter((x) => !(done.has(x.id) && list.some((r) => key(r) === key(x)))));
      sel.stop();
      toast(what === "restore" ? L.restored : L.purged);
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
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L.search} className="h-10 w-full rounded-full bg-muted pl-10 pr-11 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <VoiceButton onText={setQ} className="absolute right-0.5 top-1/2 -translate-y-1/2" />
          </label>
          {!sel.on && (
            <button type="button" onClick={sel.start} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold transition hover:bg-muted/70">
              <ListChecks className="size-4" /> {D.select}
            </button>
          )}
        </div>
        {kinds.length > 1 && (
          <div className="nd-scroll-x -mx-3 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none]">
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
            const k = key(r);
            const left = Math.max(0, 30 - Math.floor((now - new Date(r.trashedAt).getTime()) / DAY));
            return (
              <li
                key={k}
                onClick={sel.on ? () => sel.toggle(k) : undefined}
                className={cn("flex items-start gap-3 rounded-2xl bg-card p-3.5 shadow-soft sm:items-center sm:p-4", sel.on && "cursor-pointer", sel.has(k) && "ring-2 ring-foreground")}
              >
                {sel.on ? (
                  <span onClick={(e) => e.stopPropagation()} className="-m-1">
                    <SelectBox checked={sel.has(k)} onChange={() => sel.toggle(k)} label={r.title || label(r)} />
                  </span>
                ) : (
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
                    <Icon className="size-[18px]" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className={cn("line-clamp-2 text-[15px] font-semibold leading-snug", (r.kind === "comment" || r.kind === "answer" || r.kind === "note") && "font-normal")}>{r.title || "—"}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                    <span>{label(r)}</span>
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
                  {!sel.on && <div className="mt-2.5 flex gap-2 sm:hidden">{actions(r)}</div>}
                </div>
                {!sel.on && <div className="hidden shrink-0 gap-2 sm:flex">{actions(r)}</div>}
              </li>
            );
          })}
        </ul>
      )}

      {sel.on && (
        <SelectBar locale={locale} count={picked.length} total={shown.length} onAll={() => sel.setAll(shown.map(key))} onDone={sel.stop}>
          <button type="button" disabled={!picked.length || pending} onClick={() => void act(picked, "restore")} className={selectBarBtn}>
            <RotateCcw className="size-4" /> {busy === "many" ? "…" : L.restore}
          </button>
          {canPurge && (
            <button type="button" disabled={!picked.length || pending} onClick={() => void act(picked, "purge")} className={cn(selectBarBtn, "bg-danger text-white")}>
              <Trash2 className="size-4" /> {L.purge}
            </button>
          )}
        </SelectBar>
      )}
      {dialog}
    </div>
  );

  function actions(r: TrashItem) {
    return (
      <>
        <button
          type="button"
          disabled={pending}
          onClick={() => void act([r], "restore")}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-60"
        >
          <RotateCcw className="size-4" /> {busy === key(r) + "restore" ? "…" : L.restore}
        </button>
        {canPurge && (
          <button type="button" onClick={() => void act([r], "purge")} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-danger transition hover:bg-danger-soft">
            <Trash2 className="size-4" /> {L.purge}
          </button>
        )}
      </>
    );
  }
}
