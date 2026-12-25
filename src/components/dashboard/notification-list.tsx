"use client";

import { Bell, CheckCheck, ClipboardCheck, Info, ListChecks, Mail, MessageSquare, Trash2 } from "@/components/icons";
import Link from "@/components/ui/link";
import { useMemo, useState } from "react";

import { deleteNotifications, readAllNotifications, updateNotification } from "@/app/actions/community";
import { SelectBar, SelectBox, selectBarBtn, useConfirm, useSelection } from "@/components/ui/confirm";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export type NoteItem = { id: string; kind: string; title: string; body: string | null; href: string | null; read: boolean; createdAt: string };
const icons: Record<string, typeof Bell> = { comment_reply: MessageSquare, result_ready: ClipboardCheck, message: Mail };
type Labels = {
  all: string;
  unread: string;
  markAll: string;
  markAllText?: string;
  empty: string;
  markRead: string;
  remove: string;
  removeOne: string;
  removeMany: string;
  today: string;
  yesterday: string;
  earlier: string;
  kinds: Record<string, string>;
};

const dayKey = (iso: string) => new Date(new Date(iso).getTime() + 6 * 3_600_000).toISOString().slice(0, 10);

/**
 * Every notification: unread / type filters, grouped by day, open marks read. Deleting (one, or
 * several in select mode) asks first and moves them to the Trash.
 */
export function NotificationList({ items: initial, locale, labels, today }: { items: NoteItem[]; locale: Locale; labels: Labels; today: string }) {
  const [items, setItems] = useState(initial);
  const [only, setOnly] = useState(false);
  const [kind, setKind] = useState<string | null>(null);
  const [confirm, dialog] = useConfirm(locale);
  const sel = useSelection();
  const D = DELETE_UI[locale];
  const unread = items.filter((i) => !i.read).length;
  const kinds = useMemo(() => [...new Set(items.map((i) => i.kind))], [items]);
  const list = items.filter((i) => (!only || !i.read) && (!kind || i.kind === kind));
  const yesterday = new Date(new Date(today).getTime() - 86_400_000).toISOString().slice(0, 10);
  const groups: [string, NoteItem[]][] = [];
  for (const n of list) {
    const k = dayKey(n.createdAt);
    const label = k === today ? labels.today : k === yesterday ? labels.yesterday : labels.earlier;
    const g = groups.find((x) => x[0] === label);
    if (g) g[1].push(n);
    else groups.push([label, [n]]);
  }
  const chip = (on: boolean) => cn("inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 text-sm font-medium", on ? "bg-foreground text-background" : "text-foreground/80 hover:bg-muted");
  const remove = async (ids: string[]) => {
    if (!ids.length) return;
    const ok = await confirm({ title: ids.length > 1 ? labels.removeMany : labels.removeOne, count: ids.length });
    if (!ok) return;
    const before = items;
    setItems((xs) => xs.filter((x) => !ids.includes(x.id)));
    sel.stop();
    const res = await deleteNotifications(ids).catch(() => null);
    if (!res?.ok) setItems(before);
  };
  const read = (id: string) => {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, read: true } : x)));
    void updateNotification("read", id);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1 rounded-3xl bg-card p-2 shadow-soft sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
        <button type="button" className={chip(!only && !kind)} onClick={() => (setOnly(false), setKind(null))}>
          {labels.all} <span className="opacity-60">{formatNumber(items.length, locale)}</span>
        </button>
        <button type="button" className={chip(only)} onClick={() => setOnly((v) => !v)}>
          {labels.unread} {unread > 0 && <span className="rounded-full bg-danger px-1.5 text-[11px] font-bold text-white">{formatNumber(unread, locale)}</span>}
        </button>
        {kinds.length > 1 &&
          kinds.map((k) => (
            <button key={k} type="button" className={chip(kind === k)} onClick={() => setKind(kind === k ? null : k)}>
              {labels.kinds[k] ?? k}
            </button>
          ))}
      </div>
      {(unread > 0 || items.length > 0) && (
      <div className="flex shrink-0 flex-wrap gap-1 border-t border-border pt-1 sm:border-l sm:border-t-0 sm:pl-1 sm:pt-0">
        {unread > 0 && (
          <button
            type="button"
            onClick={async () => {
              // Marking everything read asks first.
              if (!(await confirm({ title: labels.markAll, text: labels.markAllText ?? "", confirmLabel: labels.markAll, icon: <CheckCheck className="size-5" /> }))) return;
              setItems((xs) => xs.map((x) => ({ ...x, read: true })));
              await readAllNotifications();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-muted"
          >
            <CheckCheck className="size-4" /> {labels.markAll}
          </button>
        )}
        {items.length > 0 && !sel.on && (
          <button
            type="button"
            onClick={sel.start}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ListChecks className="size-4" /> {D.select}
          </button>
        )}
      </div>
      )}
      </div>

      {list.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl bg-card px-6 py-10 text-center shadow-soft">
          <span className="grid size-12 place-items-center rounded-full bg-muted">
            <Bell className="size-5" />
          </span>
          <p className="mt-3 text-sm text-muted-foreground">{labels.empty}</p>
        </div>
      ) : (
        groups.map(([label, rows]) => (
          <section key={label}>
            <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</h2>
            <ul className="sheet divide-y divide-border overflow-hidden rounded-3xl bg-card shadow-soft">
              {rows.map((n) => {
                const I = icons[n.kind] ?? Info;
                const inner = (
                  <>
                    <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", n.read ? "bg-muted text-muted-foreground" : "bg-foreground text-background")}>
                      <I className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-[15px] leading-snug", !n.read && "font-semibold")}>{n.title}</span>
                      {n.body && <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{n.body}</span>}
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {labels.kinds[n.kind] ?? n.kind} · {formatDate(new Date(n.createdAt), locale, true)}
                      </span>
                    </span>
                  </>
                );
                return (
                  <li key={n.id} className={cn("flex items-start gap-1 pr-2", !n.read && "bg-muted/40", sel.has(n.id) && "bg-muted")}>
                    {sel.on && (
                      <span className="pl-2 pt-3">
                        <SelectBox checked={sel.has(n.id)} onChange={() => sel.toggle(n.id)} label={n.title} />
                      </span>
                    )}
                    {sel.on ? (
                      <button type="button" onClick={() => sel.toggle(n.id)} className={cn("flex min-w-0 flex-1 gap-3 py-3.5 text-left", sel.on ? "pl-1" : "pl-4")}>
                        {inner}
                      </button>
                    ) : n.href ? (
                      <Link href={`/${locale}${n.href}`} onClick={() => !n.read && read(n.id)} className="flex min-w-0 flex-1 gap-3 py-3.5 pl-4 transition hover:opacity-80">
                        {inner}
                      </Link>
                    ) : (
                      <div className="flex min-w-0 flex-1 gap-3 py-3.5 pl-4">{inner}</div>
                    )}
                    {!sel.on && (
                    <span className="flex shrink-0 flex-col items-center gap-0.5 pt-3">
                      {!n.read && (
                        <button type="button" onClick={() => read(n.id)} title={labels.markRead} aria-label={labels.markRead} className="grid size-8 place-items-center rounded-full hover:bg-muted">
                          <span className="size-2.5 rounded-full bg-accent" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void remove([n.id])}
                        title={labels.remove}
                        aria-label={labels.remove}
                        className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}

      {sel.on && (
        <SelectBar locale={locale} count={sel.ids.size} total={list.length} onDone={sel.stop}>
          <button type="button" disabled={!sel.ids.size} onClick={() => void remove([...sel.ids])} className={selectBarBtn}>
            <Trash2 className="size-4" /> {D.deleteSelected}
          </button>
        </SelectBar>
      )}
      {dialog}
    </div>
  );
}
