"use client";

import { History, Plus, Trash2 } from "@/components/icons";
import { useRef, useState } from "react";

import { Popover } from "@/components/ui/popover";
import { timeAgo, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

export type ChatSummary = { id: string; title: string; updatedAt: number; note?: string };

/**
 * "Earlier chats" and "New chat" for a study tool. The list is read when the menu opens (it lives
 * in this browser, lib/browser/chat-store), so the tool's own state stays the only source of truth.
 */
export function ChatsMenu({
  load,
  current,
  onPick,
  onNew,
  onRemove,
  C,
  lang,
  canNew,
}: {
  load: () => ChatSummary[];
  current: string | null;
  onPick: (id: string) => void;
  onNew: () => void;
  onRemove: (id: string) => void;
  C: Dict["study"]["chats"];
  lang: Locale;
  canNew: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<ChatSummary[]>([]);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <div className="flex items-center gap-2" data-chats>
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        onClick={() => {
          setList(load());
          setOpen((v) => !v);
        }}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-card px-3.5 text-xs font-semibold shadow-soft hover:bg-muted"
      >
        <History className="size-3.5" /> {C.recent}
      </button>
      {canNew && (
        <button type="button" onClick={onNew} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-card px-3.5 text-xs font-semibold shadow-soft hover:bg-muted" data-new-chat>
          <Plus className="size-3.5" /> {C.new}
        </button>
      )}
      <Popover open={open} onClose={() => setOpen(false)} anchor={btn} width={300} label={C.recent} className="max-h-[60dvh] overflow-y-auto p-1.5">
        {list.length === 0 ? (
          <p className="px-3 py-3 text-sm text-muted-foreground">{C.none}</p>
        ) : (
          <ul>
            {list.map((c) => (
              <li key={c.id} className={cn("flex items-center gap-1 rounded-xl", c.id === current && "bg-muted")}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onPick(c.id);
                  }}
                  className="min-w-0 flex-1 rounded-xl px-3 py-2 text-left hover:bg-muted"
                >
                  <span className="block truncate text-sm font-semibold">{c.title}</span>
                  <span className="block truncate text-xs text-muted-foreground" suppressHydrationWarning>
                    {c.note ? `${c.note} · ` : ""}
                    {timeAgo(new Date(c.updatedAt), lang)}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`${C.remove}: ${c.title}`}
                  onClick={() => {
                    onRemove(c.id);
                    setList((l) => l.filter((x) => x.id !== c.id));
                  }}
                  className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-danger"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="border-t border-border px-3 pb-1 pt-2 text-[11px] text-muted-foreground">{C.kept}</p>
      </Popover>
    </div>
  );
}
