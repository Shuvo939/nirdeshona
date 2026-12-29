"use client";

import { useEffect, useMemo, useState } from "react";

import { ArrowLeft, Loader2, Search, SquarePen, Trash2 } from "@/components/icons";
import Link from "@/components/ui/link";
import { VoiceButton } from "@/components/ui/voice-button";
import { accountChats, DISHA_EVENT, mergeChats, readChats, writeChats, type ChatRow, type DishaChat } from "@/lib/browser/disha-store";
import { CHAT_SUBJECTS, type ChatSubject } from "@/lib/help/chat-subject";
import { timeAgo } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import { cn } from "@/lib/utils";

import { MyReports } from "./answer-say";

type Labels = { newChat: string; history: string; noHistory: string; back: string; remove: string };
export type HistoryRow = ReturnType<typeof mergeChats>["rows"][number];

/** Every conversation of this member, from any device: by subject, and searched inside too. */
export function DishaHistory({
  locale,
  labels: L,
  userId,
  now,
  side,
  onNew,
  onBack,
  onSync,
  onOpen,
  onRemove,
  onAsk,
}: {
  locale: "bn" | "en";
  labels: Labels;
  userId: string;
  /** The conversation on screen. */
  now: string | null;
  /** The left column of the full page: always there. */
  side?: boolean;
  onNew?: () => void;
  onBack?: () => void;
  /** Sends what waits on this device to the account. */
  onSync: () => Promise<void>;
  onOpen: (r: HistoryRow) => Promise<"gone" | "offline" | void>;
  onRemove: (r: HistoryRow) => Promise<boolean>;
  onAsk: (q: string) => void;
}) {
  const T = dishaText(locale);
  const [here, setHere] = useState<DishaChat[]>(() => readChats(userId));
  /** undefined: on its way; null: couldn't be had. */
  const [account, setAccount] = useState<ChatRow[] | null | undefined>(undefined);
  /** When the account's list was asked for: what was written later isn't in it. */
  const [readAt, setReadAt] = useState(Infinity);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ q: string; ids: Set<string> } | null>(null);
  const [subject, setSubject] = useState<ChatSubject | "">("");
  const [opening, setOpening] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    const stop = new AbortController();
    void (async () => {
      // Nothing is asked for when nothing waits.
      await onSync();
      if (!stop.signal.aborted) setHere(readChats(userId));
      setReadAt(Date.now());
      return accountChats("", stop.signal);
    })().then((rows) => {
      if (stop.signal.aborted) return;
      setAccount(rows);
      if (!rows) return;
      const { gone } = mergeChats(readChats(userId), rows);
      if (gone.length) {
        const rest = readChats(userId).filter((c) => !gone.includes(c.id) || c.id === now);
        writeChats(userId, rest);
        setHere(rest);
      }
    });
    return () => stop.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the list opens
  }, [userId]);

  // Beside the talk it follows what is written there.
  useEffect(() => {
    if (!side) return;
    const on = () => setHere(readChats(userId));
    window.addEventListener(DISHA_EVENT, on);
    return () => window.removeEventListener(DISHA_EVENT, on);
  }, [side, userId]);

  const word = q.trim();
  useEffect(() => {
    if (word.length < 2) return;
    const stop = new AbortController();
    const t = setTimeout(() => void accountChats(word, stop.signal).then((rows) => rows && !stop.signal.aborted && setFound({ q: word, ids: new Set(rows.map((r) => r.id)) })), 350);
    return () => {
      clearTimeout(t);
      stop.abort();
    };
  }, [word]);

  const rows = useMemo(() => mergeChats(here, account ?? null, readAt).rows, [here, account, readAt]);
  const waiting = rows.filter((r) => r.waiting).length;
  const inside = useMemo(() => {
    const w = word.toLowerCase();
    return new Set(w ? here.filter((c) => c.msgs.some((m) => m.text.toLowerCase().includes(w))).map((c) => c.id) : []);
  }, [here, word]);
  const matched = rows.filter((r) => !word || r.title.toLowerCase().includes(word.toLowerCase()) || inside.has(r.id) || (found?.q === word && found.ids.has(r.id)));
  const subjects = CHAT_SUBJECTS.filter((s) => rows.some((r) => r.subject === s));
  const shown = matched.filter((r) => !subject || r.subject === subject);
  const chip = (on: boolean) => cn("h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition", on ? "bg-foreground text-background" : "bg-muted hover:bg-border/70");

  return (
    <div className="nd-scroll-thin min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-3" data-disha-history>
      {side && (
        <div className="mb-2 flex flex-col">
          <Link href={`/${locale}/messages`} className="-mx-1 flex min-h-11 items-center gap-2.5 rounded-xl px-2.5 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground">
            <ArrowLeft className="size-4.5" /> {T.turn.people}
          </Link>
          <button type="button" onClick={onNew} className="-mx-1 flex min-h-11 items-center gap-2.5 rounded-xl px-2.5 text-left text-sm font-semibold transition hover:bg-muted">
            <SquarePen className="size-4.5" /> {L.newChat}
          </button>
        </div>
      )}
      <p className={cn("flex items-center gap-1 text-sm font-bold", side && "min-h-9 text-xs text-muted-foreground")}>
        {!side && (
          <button type="button" onClick={onBack} aria-label={L.back} className="-ml-2.5 grid size-11 place-items-center rounded-full hover:bg-muted">
            <ArrowLeft className="size-4.5" />
          </button>
        )}
        <span className="flex-1">{L.history}</span>
        {account === undefined && <Loader2 aria-label={T.chats.loading} className="size-4 animate-spin text-muted-foreground" />}
      </p>
      {rows.length > 3 && (
        <label className="relative mt-1 block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.chats.find} aria-label={T.chats.find} className="h-11 w-full rounded-full bg-muted pl-10 pr-11 text-[15px] outline-none focus:ring-2 focus:ring-foreground/15" />
          <VoiceButton onText={setQ} className="absolute right-0.5 top-1/2 -translate-y-1/2" />
        </label>
      )}
      {subjects.length > 1 && (
        <div className="-mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
          <button type="button" aria-pressed={!subject} onClick={() => setSubject("")} className={chip(!subject)}>
            {T.chats.all}
          </button>
          {subjects.map((s) => (
            <button key={s} type="button" aria-pressed={subject === s} onClick={() => setSubject(s)} className={chip(subject === s)}>
              {T.subjects[s]}
            </button>
          ))}
        </div>
      )}
      {(note || account === null) && (
        <p role="status" className="mt-2 rounded-2xl bg-warning-soft px-3.5 py-2.5 text-sm">
          {note ?? T.chats.offline}
        </p>
      )}
      {rows.length === 0 ? (
        account !== undefined && <p className="mt-2 rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">{L.noHistory}</p>
      ) : shown.length === 0 ? (
        <p className="mt-2 rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">{T.chats.none}</p>
      ) : (
        <ul className={cn("mt-1", side ? "-mx-1.5" : "divide-y divide-border")}>
          {shown.map((r) => (
            <li key={r.id} className={cn("group flex items-center gap-1", side && "rounded-xl hover:bg-muted", side && r.id === now && "bg-muted")} data-disha-chat={r.id}>
              <button
                type="button"
                aria-current={r.id === now || undefined}
                disabled={!!opening}
                onClick={async () => {
                  setOpening(r.id);
                  setNote(null);
                  const failed = await onOpen(r);
                  if (failed === "gone") setAccount((a) => a?.filter((x) => x.id !== r.id));
                  if (failed) setNote(failed === "gone" ? T.chats.gone : T.chats.offline);
                  setOpening(null);
                }}
                className={cn("min-w-0 flex-1 text-left", side ? "py-2 pl-3" : "py-3")}
              >
                <span className={cn("block truncate", side ? "text-sm" : "text-[15px]", r.id === now ? "font-bold" : "font-medium")}>{r.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {[T.subjects[r.subject], timeAgo(new Date(r.at), locale), r.here ? T.chats.here : r.waiting ? T.chats.part : null].filter(Boolean).join(" · ")}
                </span>
              </button>
              {opening === r.id ? (
                <Loader2 className="mx-3 size-4.5 shrink-0 animate-spin" />
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    if (!(await onRemove(r))) return;
                    setHere(readChats(userId));
                    setAccount((a) => a?.filter((x) => x.id !== r.id));
                  }}
                  aria-label={`${L.remove}: ${r.title}`}
                  className={cn("grid shrink-0 place-items-center rounded-full text-muted-foreground transition hover:text-danger", side ? "size-9 opacity-0 focus:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100" : "size-11 hover:bg-muted")}
                >
                  <Trash2 className="size-4.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <MyReports locale={locale} onAsk={onAsk} />
      <p className="mt-4 text-xs text-muted-foreground">{account && waiting ? T.chats.waiting.replace("{n}", waiting.toLocaleString(locale === "bn" ? "bn-BD" : "en-GB")) : T.chats.kept}</p>
    </div>
  );
}
