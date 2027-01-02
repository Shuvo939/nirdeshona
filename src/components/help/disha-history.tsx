"use client";

import { useEffect, useMemo, useState } from "react";

import { toast } from "@/components/community/toast";
import { ArrowLeft, Download, Loader2, MoreHorizontal, Pencil, Pin, PinOff, Search, SquarePen, Trash2 } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { VoiceButton } from "@/components/ui/voice-button";
import { accountChat, accountChats, DISHA_EVENT, everyChat, labelAccountChat, mergeChats, readChats, trashAllAccountChats, writeChats, type ChatRow, type DishaChat, type DishaMsg } from "@/lib/browser/disha-store";
import { CHAT_SUBJECTS, type ChatSubject } from "@/lib/help/chat-subject";
import { chatText, manyTexts } from "@/lib/help/chat-text";
import { formatDate, formatNumber, timeAgo } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import { cn } from "@/lib/utils";

import { MyReports } from "./answer-say";

type Labels = { newChat: string; history: string; noHistory: string; back: string; remove: string };
export type HistoryRow = ReturnType<typeof mergeChats>["rows"][number];

/** Rows shown at once. */
const STEP = 30;
/** A text file on their device; the mark at its start lets every program read Bangla in it. */
function saveText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob(["\ufeff", text], { type: "text/plain;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Every conversation of this member, from any device: by subject, and searched inside too. */
export function DishaHistory({
  locale,
  labels: L,
  userId,
  now,
  side,
  onNew,
  onSync,
  onOpen,
  onRemove,
  onEmpty,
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
  /** Sends what waits on this device to the account. */
  onSync: () => Promise<void>;
  onOpen: (r: HistoryRow) => Promise<"gone" | "offline" | void>;
  onRemove: (r: HistoryRow) => Promise<boolean>;
  /** All of them were deleted. */
  onEmpty: () => void;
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
  /** The row whose actions are open, and the name being written for it. */
  const [acting, setActing] = useState<string | null>(null);
  const [naming, setNaming] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [room, setRoom] = useState(STEP);
  const [confirm, dialog] = useConfirm(locale);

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

  /** Something only the account can do: what is on this device alone goes there first. */
  const label = async (r: HistoryRow, v: { title?: string; pinned?: boolean }) => {
    setWorking(true);
    if (r.here) await onSync();
    const ok = await labelAccountChat(userId, r.id, v);
    setWorking(false);
    if (!ok) return setNote(T.chats.failed);
    setNaming(null);
    setActing(null);
    setHere(readChats(userId));
    setAccount((a) => (a?.some((x) => x.id === r.id) ? a.map((x) => (x.id === r.id ? { ...x, ...v } : x)) : [...(a ?? []), { id: r.id, title: r.title, subject: r.subject, at: new Date(r.at).toISOString(), ...v }]));
  };
  const textOf = (c: { title: string; at: number; msgs: DishaMsg[] }) => chatText({ title: c.title, when: formatDate(new Date(c.at), locale), msgs: c.msgs }, locale);
  const save = async (r: HistoryRow) => {
    setWorking(true);
    const mine = readChats(userId).find((c) => c.id === r.id);
    const got = r.fresh && mine ? mine : await accountChat(userId, r.id);
    setWorking(false);
    if (!got || got === "gone") return setNote(T.chats.failed);
    saveText(`${r.title.replace(/[\\/:*?"<>|]/g, " ").trim().slice(0, 50) || T.chats.all2.file}.txt`, textOf({ ...got, title: r.title, at: r.at }));
  };
  const saveAll = async () => {
    setWorking(true);
    await onSync();
    const all = await everyChat();
    setWorking(false);
    if (!all) return setNote(T.chats.failed);
    saveText(`${T.chats.all2.file}.txt`, manyTexts(all.map((c) => textOf({ ...c, at: Date.parse(c.at) }))));
  };
  const removeAll = async () => {
    if (!(await confirm({ title: T.chats.all2.title, text: T.chats.all2.text.replace("{n}", formatNumber(rows.length, locale)), mode: "trash", confirmLabel: T.chats.all2.remove }))) return;
    setWorking(true);
    // What only this device has goes along, so it can be brought back too.
    await onSync();
    const ok = await trashAllAccountChats(userId);
    setWorking(false);
    if (!ok) return setNote(T.chats.failed);
    setHere([]);
    setAccount([]);
    toast(T.chats.all2.done);
    onEmpty();
  };
  const act = "inline-flex min-h-10 items-center gap-1.5 rounded-full bg-muted px-3.5 text-[13px] font-semibold transition hover:bg-border/70 disabled:opacity-50";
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
      <p className={cn("flex min-h-9 items-center gap-1 text-sm font-bold", side && "text-xs text-muted-foreground")}>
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
          {shown.slice(0, room).map((r) => (
            <li key={r.id} className={cn("group flex flex-wrap items-center gap-1", side && "rounded-xl hover:bg-muted", side && r.id === now && "bg-muted")} data-disha-chat={r.id}>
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
                  {[r.pinned ? T.chats.pinned : null, T.subjects[r.subject], timeAgo(new Date(r.at), locale), r.here ? T.chats.here : r.waiting ? T.chats.part : null].filter(Boolean).join(" · ")}
                </span>
              </button>
              {opening === r.id ? (
                <Loader2 className="mx-3 size-4.5 shrink-0 animate-spin" />
              ) : (
                <button
                  type="button"
                  aria-label={`${T.chats.more}: ${r.title}`}
                  aria-expanded={acting === r.id}
                  onClick={() => (setActing(acting === r.id ? null : r.id), setNaming(null))}
                  className={cn("grid shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground", side ? "size-9" : "size-11")}
                >
                  <MoreHorizontal className="size-4.5" />
                </button>
              )}
              {acting === r.id &&
                (naming !== null ? (
                  <form
                    className="flex basis-full items-center gap-2 pb-3 pl-1 pr-1"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void label(r, { title: naming.trim().slice(0, 80) });
                    }}
                  >
                    <input autoFocus value={naming} maxLength={80} onChange={(e) => setNaming(e.target.value)} onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), setNaming(null))} aria-label={T.chats.name} className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus:border-foreground" />
                    <button type="submit" disabled={!naming.trim() || working} className="h-11 shrink-0 rounded-full bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-50">
                      {T.chats.save}
                    </button>
                  </form>
                ) : (
                  <div className="flex basis-full flex-wrap gap-1.5 pb-3 pl-1" data-disha-row-acts>
                    <button type="button" disabled={working} onClick={() => void label(r, { pinned: !r.pinned })} className={act}>
                      {r.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />} {r.pinned ? T.chats.unpin : T.chats.pin}
                    </button>
                    <button type="button" onClick={() => setNaming(r.title)} className={act}>
                      <Pencil className="size-4" /> {T.chats.rename}
                    </button>
                    <button type="button" disabled={working} onClick={() => void save(r)} className={act}>
                      <Download className="size-4" /> {T.chats.download}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!(await onRemove(r))) return;
                        setHere(readChats(userId));
                        setAccount((a) => a?.filter((x) => x.id !== r.id));
                      }}
                      className={cn(act, "text-danger")}
                    >
                      <Trash2 className="size-4" /> {L.remove}
                    </button>
                  </div>
                ))}
            </li>
          ))}
        </ul>
      )}
      {shown.length > room && (
        <button type="button" onClick={() => setRoom(room + STEP)} className="mt-1 h-11 w-full rounded-full bg-muted text-sm font-semibold transition hover:bg-border/70">
          {T.chats.next.replace("{n}", formatNumber(Math.min(STEP, shown.length - room), locale))}
        </button>
      )}
      {rows.length > 1 && account && (
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border pt-4">
          <button type="button" disabled={working} onClick={() => void saveAll()} className={act}>
            {working ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} {T.chats.all2.download}
          </button>
          <button type="button" disabled={working} onClick={() => void removeAll()} className={cn(act, "text-danger")}>
            <Trash2 className="size-4" /> {T.chats.all2.remove}
          </button>
        </div>
      )}
      {dialog}
      <MyReports locale={locale} onAsk={onAsk} />
      <p className="mt-4 text-xs text-muted-foreground">{account && waiting ? T.chats.waiting.replace("{n}", waiting.toLocaleString(locale === "bn" ? "bn-BD" : "en-GB")) : T.chats.kept}</p>
    </div>
  );
}
