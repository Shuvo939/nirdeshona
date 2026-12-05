"use client";

import { Bell, CheckCheck, ClipboardCheck, Info, Mail, MessageSquare } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { readAllNotifications } from "@/app/actions/community";
import { formatDate, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export type NoteItem = { id: string; kind: string; title: string; body: string | null; href: string | null; read: boolean; createdAt: string };
const icons: Record<string, typeof Bell> = { comment_reply: MessageSquare, result_ready: ClipboardCheck, message: Mail };

/** Every notification, with an unread filter and "mark all read". */
export function NotificationList({ items: initial, locale, labels }: { items: NoteItem[]; locale: Locale; labels: { all: string; unread: string; markAll: string; empty: string } }) {
  const [items, setItems] = useState(initial);
  const [only, setOnly] = useState(false);
  const unread = items.filter((i) => !i.read).length;
  const list = only ? items.filter((i) => !i.read) : items;
  const chip = (on: boolean) => cn("rounded-full px-3.5 py-1.5 text-sm font-medium", on ? "bg-foreground text-background" : "border border-border bg-card hover:border-foreground/30");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={chip(!only)} onClick={() => setOnly(false)}>
          {labels.all}
        </button>
        <button type="button" className={chip(only)} onClick={() => setOnly(true)}>
          {labels.unread} {unread > 0 && <span className="ml-1 rounded-full bg-danger px-1.5 text-[11px] font-bold text-white">{unread}</span>}
        </button>
        {unread > 0 && (
          <button
            type="button"
            onClick={async () => {
              setItems((xs) => xs.map((x) => ({ ...x, read: true })));
              await readAllNotifications();
            }}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-muted"
          >
            <CheckCheck className="size-4" /> {labels.markAll}
          </button>
        )}
      </div>
      {list.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{labels.empty}</p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
          {list.map((n) => {
            const I = icons[n.kind] ?? Info;
            const inner = (
              <>
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", n.read ? "bg-muted text-muted-foreground" : "bg-foreground text-background")}>
                  <I className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[15px] leading-snug", !n.read && "font-semibold")}>{n.title}</span>
                  {n.body && <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{n.body}</span>}
                  <span className="mt-1 block text-xs text-muted-foreground">{formatDate(new Date(n.createdAt), locale, true)}</span>
                </span>
                {!n.read && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-accent" />}
              </>
            );
            return (
              <li key={n.id}>
                {n.href ? (
                  <Link href={`/${locale}${n.href}`} className="flex gap-3 px-4 py-3.5 transition hover:bg-muted">
                    {inner}
                  </Link>
                ) : (
                  <div className="flex gap-3 px-4 py-3.5">{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
