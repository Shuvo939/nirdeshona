"use client";

import { Check, CheckSquare, Copy, Download, ExternalLink, FileText, GraduationCap, MessageCircle, MessageSquareText, Pencil, Reply, Search, Square, ThumbsUp, Trash2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";

import { deleteComment, updateComment } from "@/app/actions/community";
import { ReactionStack } from "@/components/community/reaction-icon";
import { toast } from "@/components/community/toast";
import { FeedTime } from "@/components/ui/feed-time";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import type { MyComment } from "@/lib/community/comments";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { cn, href } from "@/lib/utils";

export type MyCommentLabels = {
  total: string;
  repliesGot: string;
  reactionsGot: string;
  places: string;
  search: string;
  all: string;
  posts: string;
  lessons: string;
  myReplies: string;
  sortNew: string;
  sortOld: string;
  sortReactions: string;
  sortReplies: string;
  reply: string;
  replies: string;
  reactions: string;
  edited: string;
  open: string;
  edit: string;
  copyLink: string;
  linkCopied: string;
  remove: string;
  save: string;
  cancel: string;
  saved: string;
  removeTitle: string;
  removeText: string;
  removeMany: string;
  removed: string;
  select: string;
  selected: string;
  selectAll: string;
  export: string;
  noMatch: string;
  empty: string;
  gone: string;
  seeMore: string;
  failed: string;
};

type Filter = "all" | "article" | "lesson" | "reply";
type Sort = "new" | "old" | "reactions" | "replies";

/** My comments: numbers, search, filters, sort; edit, copy link, delete (one or many) and CSV export. */
export function MyComments({ items: initial, locale, labels: L }: { items: MyComment[]; locale: Locale; labels: MyCommentLabels }) {
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("new");
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [asking, setAsking] = useState<string[] | null>(null);
  const [pending, start] = useTransition();
  const n = (v: number) => formatNumber(v, locale);

  const stats = useMemo(
    () => ({
      total: items.length,
      replies: items.reduce((s, c) => s + c.replies, 0),
      reactions: items.reduce((s, c) => s + c.reactions, 0),
      places: new Set(items.map((c) => c.where?.title ?? c.id)).size,
    }),
    [items],
  );

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = items.filter(
      (c) =>
        (filter === "all" || (filter === "reply" ? c.isReply : c.kind === filter)) &&
        (!needle || c.body.toLowerCase().includes(needle) || (c.where?.title ?? "").toLowerCase().includes(needle)),
    );
    if (sort === "old") rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    else if (sort === "reactions") rows.sort((a, b) => b.reactions - a.reactions || b.createdAt.localeCompare(a.createdAt));
    else if (sort === "replies") rows.sort((a, b) => b.replies - a.replies || b.createdAt.localeCompare(a.createdAt));
    else rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return rows;
  }, [items, q, filter, sort]);

  const counts = useMemo(
    () => ({ all: items.length, article: items.filter((c) => c.kind === "article").length, lesson: items.filter((c) => c.kind === "lesson").length, reply: items.filter((c) => c.isReply).length }),
    [items],
  );

  const toggle = (id: string) =>
    setPicked((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const remove = (ids: string[]) =>
    start(async () => {
      const done: string[] = [];
      for (const id of ids) {
        const r = await deleteComment(id).catch(() => ({ error: "network" }) as { ok?: boolean; error?: string });
        if (r?.ok) done.push(id);
      }
      setItems((xs) => xs.filter((x) => !done.includes(x.id)));
      setPicked(new Set());
      setAsking(null);
      if (done.length) toast(L.removed.replace("{n}", n(done.length)));
      if (done.length < ids.length) toast(L.failed);
      if (picking && done.length) setPicking(false);
    });

  const exportCsv = () => {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const head = ["date", "where", "link", "comment", "reactions", "replies"].join(",");
    const lines = list.map((c) =>
      [c.createdAt, esc(c.where?.title ?? ""), esc(c.where ? `${location.origin}${href(locale, c.where.path)}` : ""), esc(c.body), c.reactions, c.replies].join(","),
    );
    const blob = new Blob(["﻿" + [head, ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `nirdeshona-comments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl bg-card px-6 py-12 text-center shadow-soft">
        <span className="grid size-14 place-items-center rounded-full bg-muted">
          <MessageSquareText className="size-6" />
        </span>
        <p className="mt-3 max-w-sm text-sm text-muted-foreground">{L.empty}</p>
      </div>
    );
  }

  const chip = (on: boolean) =>
    cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition", on ? "bg-foreground text-background" : "text-foreground/80 hover:bg-muted");

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          [L.total, stats.total, MessageCircle],
          [L.repliesGot, stats.replies, Reply],
          [L.reactionsGot, stats.reactions, ThumbsUp],
          [L.places, stats.places, FileText],
        ].map(([label, v, Icon], i) => {
          const I = Icon as typeof MessageCircle;
          return (
            <div key={label as string} className="flex items-center gap-3 rounded-2xl bg-card p-3.5 shadow-soft">
              <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", ["tint-violet", "tint-blue", "tint-rose", "tint-teal"][i])}>
                <I className="size-5" />
              </span>
              <div className="min-w-0">
                <dd className="text-xl font-bold leading-tight tabular-nums">{n(v as number)}</dd>
                <dt className="text-xs leading-tight text-muted-foreground">{label as string}</dt>
              </div>
            </div>
          );
        })}
      </dl>

      <div className="flex flex-col gap-3 rounded-3xl bg-card p-3 shadow-soft">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L.search} className="h-10 w-full rounded-full bg-muted pl-10 pr-3 text-[15px] outline-none focus:ring-2 focus:ring-foreground/15" />
        </label>
        <div className="flex gap-2">
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={L.sortNew} className="h-10 min-w-0 flex-1 rounded-full bg-muted px-3 text-sm sm:flex-none">
            <option value="new">{L.sortNew}</option>
            <option value="old">{L.sortOld}</option>
            <option value="reactions">{L.sortReactions}</option>
            <option value="replies">{L.sortReplies}</option>
          </select>
          <button type="button" onClick={exportCsv} title={L.export} aria-label={L.export} className="grid size-10 shrink-0 place-items-center rounded-full bg-muted transition hover:bg-foreground/10">
            <Download className="size-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => (setPicking((v) => !v), setPicked(new Set()))}
            aria-pressed={picking}
            title={L.select}
            aria-label={L.select}
            className={cn("grid size-10 shrink-0 place-items-center rounded-full transition", picking ? "bg-foreground text-background" : "bg-muted hover:bg-foreground/10")}
          >
            <CheckSquare className="size-[18px]" />
          </button>
        </div>
      </div>

      <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none]">
        {(
          [
            ["all", L.all],
            ["article", L.posts],
            ["lesson", L.lessons],
            ["reply", L.myReplies],
          ] as const
        ).map(([k, label]) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={chip(filter === k)}>
            {label}
            <span className={cn("text-xs tabular-nums", filter === k ? "opacity-70" : "text-muted-foreground")}>{n(counts[k])}</span>
          </button>
        ))}
      </div>
      </div>

      {picking && (
        <div className="sticky top-[4.5rem] z-20 flex items-center justify-between gap-2 rounded-2xl bg-foreground px-3 py-2 text-background shadow-float">
          <button type="button" onClick={() => setPicked(picked.size === list.length ? new Set() : new Set(list.map((c) => c.id)))} className="rounded-full px-2 py-1.5 text-sm font-semibold hover:bg-background/10">
            {L.selectAll}
          </button>
          <span className="text-sm tabular-nums">{L.selected.replace("{n}", n(picked.size))}</span>
          <button
            type="button"
            disabled={picked.size === 0}
            onClick={() => setAsking([...picked])}
            className="inline-flex items-center gap-1.5 rounded-full bg-danger px-3 py-1.5 text-sm font-semibold text-background disabled:opacity-40"
          >
            <Trash2 className="size-4" /> {L.remove}
          </button>
        </div>
      )}

      {list.length === 0 ? (
        <p className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">{L.noMatch}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((c) => (
            <CommentCard
              key={c.id}
              c={c}
              locale={locale}
              L={L}
              picking={picking}
              picked={picked.has(c.id)}
              onPick={() => toggle(c.id)}
              onRemove={() => setAsking([c.id])}
              onEdited={(body, editedAt) => setItems((xs) => xs.map((x) => (x.id === c.id ? { ...x, body, editedAt } : x)))}
            />
          ))}
        </ul>
      )}

      <Overlay open={!!asking} onClose={() => setAsking(null)} side="center" title={L.removeTitle} closeLabel={L.cancel} z={90}>
        <div className="p-5">
          <p className="text-[15px] leading-relaxed text-muted-foreground">{asking && asking.length > 1 ? L.removeMany.replace("{n}", n(asking.length)) : L.removeText}</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setAsking(null)} className="rounded-full px-4 py-2 text-sm font-semibold transition hover:bg-muted">
              {L.cancel}
            </button>
            <button type="button" disabled={pending} onClick={() => asking && remove(asking)} className="rounded-full bg-danger px-5 py-2 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-60">
              {pending ? "…" : L.remove}
            </button>
          </div>
        </div>
      </Overlay>
    </div>
  );
}

function CommentCard({
  c,
  locale,
  L,
  picking,
  picked,
  onPick,
  onRemove,
  onEdited,
}: {
  c: MyComment;
  locale: Locale;
  L: MyCommentLabels;
  picking: boolean;
  picked: boolean;
  onPick: () => void;
  onRemove: () => void;
  onEdited: (body: string, editedAt: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(c.body);
  const [saving, start] = useTransition();
  const n = (v: number) => formatNumber(v, locale);
  const long = c.body.length > 260 || c.body.split("\n").length > 4;
  const link = c.where ? href(locale, c.where.path) : null;

  const copy = async () => {
    if (!link) return;
    await navigator.clipboard?.writeText(`${location.origin}${link}`).catch(() => {});
    toast(L.linkCopied);
  };
  const save = () =>
    start(async () => {
      const body = draft.trim();
      if (!body || body === c.body) return setEditing(false);
      const r = await updateComment(c.id, body, locale).catch(() => ({ error: "network" }) as { ok?: false; error: string });
      if ("editedAt" in r && r.ok) {
        onEdited(body, r.editedAt);
        setEditing(false);
        toast(L.saved);
      } else toast(L.failed);
    });

  const Kind = c.kind === "lesson" ? GraduationCap : FileText;
  const action = "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground";

  return (
    <li className={cn("rounded-3xl bg-card shadow-soft transition", picked && "ring-2 ring-foreground")}>
      <div className="flex items-start gap-3 px-4 pt-4">
        {picking ? (
          <button type="button" onClick={onPick} aria-pressed={picked} className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-muted">
            {picked ? <Check className="size-5" /> : <Square className="size-5 text-muted-foreground" />}
          </button>
        ) : (
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-muted">
            <Kind className="size-[18px]" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          {link ? (
            <Link href={link} className="line-clamp-2 text-[15px] font-semibold leading-snug hover:underline">
              {c.where!.title}
            </Link>
          ) : (
            <span className="text-[15px] font-semibold italic text-muted-foreground">{L.gone}</span>
          )}
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
            <span title={formatDate(c.createdAt, locale, true)}>
              <FeedTime date={c.createdAt} locale={locale} />
            </span>
            {c.editedAt && (
              <>
                <span aria-hidden>·</span>
                <span>{L.edited}</span>
              </>
            )}
            {c.isReply && (
              <>
                <span aria-hidden>·</span>
                <span className="inline-flex items-center gap-1">
                  <Reply className="size-3" /> {L.reply}
                </span>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="px-4 pb-1 pt-3">
        {editing ? (
          <div>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={Math.min(8, Math.max(3, draft.split("\n").length + 1))}
              autoFocus
              className="w-full resize-y rounded-2xl bg-muted px-3.5 py-3 text-[15px] leading-relaxed outline-none focus:ring-2 focus:ring-foreground/15"
            />
            <div className="mt-2 flex justify-end gap-2">
              <button type="button" onClick={() => (setEditing(false), setDraft(c.body))} className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-muted">
                {L.cancel}
              </button>
              <button type="button" onClick={save} disabled={saving} className="rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background disabled:opacity-60">
                {saving ? "…" : L.save}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-muted/70 px-3.5 py-3">
            <p className={cn("whitespace-pre-line break-words text-[15px] leading-relaxed", !open && long && "line-clamp-4")}>{c.body}</p>
            {long && !open && (
              <button type="button" onClick={() => setOpen(true)} className="mt-1 text-sm font-semibold hover:underline">
                {L.seeMore}
              </button>
            )}
          </div>
        )}
      </div>

      {!editing && (
        <div className="flex items-center gap-1 px-2.5 pb-2.5 pt-1">
          <div className="flex min-w-0 flex-1 items-center gap-3 px-1.5 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 tabular-nums" title={L.reactions}>
              {c.reactions > 0 ? <ReactionStack kinds={c.top} size={18} /> : <ThumbsUp className="size-4" />}
              {n(c.reactions)}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums" title={L.replies}>
              <MessageCircle className="size-4" /> {n(c.replies)}
            </span>
          </div>
          {link && (
            <Link href={link} className={action} aria-label={L.open} title={L.open}>
              <ExternalLink className="size-4" />
              <span className="hidden sm:inline">{L.open}</span>
            </Link>
          )}
          <button type="button" onClick={() => setEditing(true)} className={action} aria-label={L.edit} title={L.edit}>
            <Pencil className="size-4" />
            <span className="hidden sm:inline">{L.edit}</span>
          </button>
          {link && (
            <button type="button" onClick={copy} className={action} aria-label={L.copyLink} title={L.copyLink}>
              <Copy className="size-4" />
            </button>
          )}
          <button type="button" onClick={onRemove} className={cn(action, "hover:bg-danger-soft hover:text-danger")} aria-label={L.remove} title={L.remove}>
            <Trash2 className="size-4" />
          </button>
        </div>
      )}
      {editing && <span className="block h-3" />}
    </li>
  );
}
