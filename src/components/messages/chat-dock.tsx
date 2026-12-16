"use client";

import { Loader2, Maximize2, MessageCircle, Minus, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { usePrefs } from "@/components/account/prefs-provider";
import { accountKey } from "@/lib/account-storage";
import { useLiveEvent } from "@/components/live/live-provider";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { ChatList, type ChatItem } from "./chat-list";
import { ChatThread, type ThreadData } from "./chat-thread";

/*
 * Messenger-style chat on every page.
 *  - Computers: the header icon opens a conversation list under it; a conversation opens as a window
 *    docked at the bottom right (two at most).
 *  - Phones: the "Messages" tab opens a full-screen sheet (list → conversation); back steps through it.
 *  - Everywhere: minimising a conversation turns it into a round bubble (chat head) at the bottom
 *    right, above the phone tab bar. Bubbles show unread counts and a short preview of a new message;
 *    tapping one opens the chat again. A new message while browsing adds or nudges a bubble.
 *    Hover (computers) or press and hold (phones) shows the close buttons. Bubbles survive a reload
 *    (only id, name and picture are kept in this browser, never message text).
 * /messages stays as the full page (and the target of push notifications); there the popup steps aside.
 * Data comes from /api/messages (list) and /api/messages/<id>?full=1 (one conversation).
 */

type L = Dict["messages"];
type Win = { id: string; min: boolean; name?: string; image?: string | null; unread?: number; preview?: string; nudge?: number };
type Ctx = { openList: () => void; toggleList: () => void; openChat: (id: string) => void; listOpen: boolean; onPage: boolean };

const ChatCtx = createContext<Ctx | null>(null);
export const useChat = () => useContext(ChatCtx);

const MAX_WINDOWS = 2; // open windows on a computer
const MAX_HEADS = 4; // bubbles shown before "+N"
const WIDE = "(min-width: 768px)";
/** Per account: two people sharing a browser never see each other's bubbles. */
const STORE = "nd.chat.heads.v2";

function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    queueMicrotask(on);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

export function ChatDock({ locale, L, children }: { locale: Locale; L: L; children: ReactNode }) {
  const { user } = useAccount();
  const { prefs } = usePrefs();
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const onPage = pathname.startsWith(`/${locale}/messages`);
  // The help centre is its own space with its own support agent: no chat bubbles or popups there.
  // A running exam is also quiet: no bubbles over its bottom bar (the exam's own palette and submit).
  const inExam = /\/exams\/attempt\/|\/learn\/[^/]+\/quiz\//.test(pathname);
  const quiet = pathname.startsWith(`/${locale}/help`) || pathname.startsWith(`/${locale}/docs`) || inExam;
  const wide = useWide();
  const [listOpen, setListOpen] = useState(false);
  const [items, setItems] = useState<ChatItem[] | null>(null);
  const [wins, setWins] = useState<Win[]>([]);
  const [sheetChat, setSheetChat] = useState<string | null>(null);
  const [sheetFromHead, setSheetFromHead] = useState(false); // phone chat opened from a bubble (back = minimise)
  const [threads, setThreads] = useState<Record<string, ThreadData | "error">>({});
  const [depth, setDepth] = useState(0); // history entries the phone sheet has pushed
  const [editing, setEditing] = useState(false); // phones: press-and-hold shows the close buttons
  const [closingAll, setClosingAll] = useState(false); // the next "back" closes the whole sheet
  const restored = useRef(false);

  // Bubbles survive a reload (id, name, picture only), per account.
  const owner = useRef<string | null>(null);
  useEffect(() => {
    const id = user?.id ?? null;
    if (owner.current === id && restored.current) return;
    // Signed out, or a different account: this person's bubbles only.
    const switched = restored.current && owner.current !== id;
    owner.current = id;
    restored.current = !!id;
    if (switched) {
      queueMicrotask(() => {
        setWins([]);
        setItems(null);
        setThreads({});
        setSheetChat(null);
        setListOpen(false);
      });
    }
    if (!id) return;
    try {
      const saved = JSON.parse(localStorage.getItem(accountKey(STORE, id)) ?? "[]") as { id: string; name?: string; image?: string | null }[];
      if (Array.isArray(saved) && saved.length) queueMicrotask(() => setWins(saved.slice(0, 8).map((w) => ({ id: String(w.id), name: w.name, image: w.image ?? null, min: true }))));
      localStorage.removeItem("nd.chat.heads.v1"); // the old key was shared by every account
    } catch {
      /* ignore */
    }
  }, [user]);
  useEffect(() => {
    if (!restored.current || !owner.current) return;
    try {
      localStorage.setItem(accountKey(STORE, owner.current), JSON.stringify(wins.map((w) => ({ id: w.id, name: w.name, image: w.image ?? null }))));
    } catch {
      /* private mode */
    }
  }, [wins]);

  // Opening Sathi from the list: on computers the dropdown closes; on phones the list stays under
  // Sathi's full-screen chat, so "back" returns to it (and a second "back" closes it), like a chat.
  useEffect(() => {
    const on = () => {
      if (window.matchMedia("(min-width: 768px)").matches) setListOpen(false);
      setSheetChat(null);
    };
    window.addEventListener("nd:sathi", on);
    return () => window.removeEventListener("nd:sathi", on);
  }, []);

  const loadList = useCallback(async () => {
    const res = await fetch("/api/messages", { cache: "no-store" }).catch(() => null);
    if (res?.ok) setItems(((await res.json()) as { items: ChatItem[] }).items);
  }, []);

  const loadThread = useCallback(
    async (id: string) => {
      const res = await fetch(`/api/messages/${id}?full=1&lang=${locale}`, { cache: "no-store" }).catch(() => null);
      const data = res?.ok ? ((await res.json()) as ThreadData) : "error";
      setThreads((t) => ({ ...t, [id]: data }));
      if (data !== "error") setWins((w) => w.map((x) => (x.id === id ? { ...x, name: data.other.name, image: data.other.image } : x)));
    },
    [locale],
  );

  // Phones: every level of the sheet is one history entry, so "back" closes it step by step.
  const push = (n = 1) => {
    // Keep Next's own history state so its router treats these entries as the same page.
    for (let i = 0; i < n; i++) window.history.pushState({ ...window.history.state, ndChat: depth + i + 1 }, "");
    setDepth((d) => d + n);
  };
  useEffect(() => {
    if (depth <= 0) return;
    const onPop = () => {
      // Sathi's chat (opened from this list) went back: the list stays as it was.
      if (document.documentElement.dataset.sathi === "open") return;
      if (closingAll) {
        setClosingAll(false);
        setDepth(0);
        setSheetChat(null);
        setListOpen(false);
        return;
      }
      setDepth((d) => Math.max(0, d - 1));
      if (sheetChat) {
        setSheetChat(null);
        if (sheetFromHead) setListOpen(false);
      } else setListOpen(false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [depth, sheetChat, sheetFromHead, closingAll]);
  const back = () => (depth > 0 ? window.history.back() : (setSheetChat(null), setListOpen(false)));
  /** Phones: close the whole sheet (all its history entries at once). */
  const closeSheet = () => {
    if (depth > 0) {
      setClosingAll(true);
      window.history.go(-depth);
    } else {
      setSheetChat(null);
      setListOpen(false);
    }
  };

  // Moving to another page closes the list and the phone sheet (windows and bubbles stay, like Messenger).
  useEffect(() => {
    queueMicrotask(() => {
      setListOpen(false);
      setSheetChat(null);
      setDepth(0);
      setEditing(false);
    });
  }, [pathname]);

  // No page scroll behind the phone sheet.
  useEffect(() => {
    if (!listOpen || wide) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [listOpen, wide]);

  // Previews fade after a few seconds.
  useEffect(() => {
    if (!wins.some((w) => w.preview)) return;
    const t = setTimeout(() => setWins((w) => w.map((x) => ({ ...x, preview: undefined }))), 5000);
    return () => clearTimeout(t);
  }, [wins]);

  const openList = () => {
    if (onPage) return router.push(`/${locale}/messages`);
    setListOpen(true);
    void loadList();
    if (!wide) push();
  };

  /** Show a conversation: a docked window on computers, the sheet on phones. */
  const openChat = (id: string, fromHead = false) => {
    if (onPage) return router.push(`/${locale}/messages/${id}`);
    setEditing(false);
    if (!threads[id] || fromHead) void loadThread(id);
    if (wide) {
      setListOpen(false);
      setWins((w) => {
        const known = w.find((x) => x.id === id);
        const open = { ...known, id, min: false, unread: 0, preview: undefined };
        const rest = w.filter((x) => x.id !== id);
        // Only MAX_WINDOWS stay open; older open windows become bubbles.
        let openCount = 1;
        return [open, ...rest.map((x) => (!x.min && ++openCount > MAX_WINDOWS ? { ...x, min: true } : x))];
      });
    } else {
      setWins((w) => w.map((x) => (x.id === id ? { ...x, unread: 0, preview: undefined } : x)));
      if (fromHead) {
        push(1);
        setSheetFromHead(true);
      } else if (!listOpen) {
        void loadList();
        push(2);
        setSheetFromHead(false);
      } else {
        push();
        setSheetFromHead(false);
      }
      setListOpen(true);
      setSheetChat(id);
    }
  };

  const toggleList = () => (listOpen ? (wide ? setListOpen(false) : back()) : openList());

  /** Turn a conversation into a bubble. */
  const minimise = (id: string) => {
    const th = threads[id];
    const who = th && th !== "error" ? { name: th.other.name, image: th.other.image } : {};
    setWins((w) => (w.some((x) => x.id === id) ? w.map((x) => (x.id === id ? { ...x, ...who, min: true } : x)) : [{ id, ...who, min: true }, ...w]));
    if (!wide) closeSheet();
  };
  const remove = (id: string) => setWins((w) => w.filter((x) => x.id !== id));

  // A new message while browsing adds a bubble, or nudges it with a count and a preview.
  useLiveEvent((e) => {
    if (e.t !== "msg" || onPage || !user) return;
    const c = String(e.c);
    const from = e.from as { name?: string; image?: string | null } | undefined;
    const body = typeof (e.m as { body?: unknown } | undefined)?.body === "string" ? String((e.m as { body: string }).body) : "";
    const preview = body.replace(/\s+/g, " ").slice(0, 90);
    const visible = (!wide && sheetChat === c) || wins.some((x) => x.id === c && !x.min);
    if (visible) return;
    setWins((w) => {
      const has = w.find((x) => x.id === c);
      if (has) return w.map((x) => (x.id === c ? { ...x, unread: (x.unread ?? 0) + 1, preview, nudge: Date.now() } : x));
      return [{ id: c, min: true, name: from?.name, image: from?.image ?? null, unread: 1, preview, nudge: Date.now() }, ...w];
    });
    if (listOpen) void loadList();
  });

  const refreshAll = (id?: string) => {
    void loadList();
    if (id) void loadThread(id);
  };

  const ctx: Ctx = { openList, toggleList, openChat: (id) => openChat(id), listOpen, onPage };
  const thread = (id: string, variant: "sheet" | "window", extra: { onBack?: () => void; onClose?: () => void; actions?: ReactNode }) => (
    <ThreadSlot key={id} th={threads[id]} id={id} locale={locale} L={L} variant={variant} onChanged={() => refreshAll(id)} {...extra} />
  );
  const iconBtn = "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";
  const openWins = wide ? wins.filter((w) => !w.min) : [];
  const heads = wins.filter((w) => w.min);
  const shown = heads.slice(0, MAX_HEADS);
  const hidden = heads.length - shown.length;
  const sheetUp = listOpen && !wide;
  // Sathi's bubble stacks above the chat heads instead of on top of them (SathiDock reads this).
  const headsOnScreen = user && !onPage && !quiet && !sheetUp && prefs.chatHeads ? shown.length + (hidden > 0 ? 1 : 0) : 0;
  useEffect(() => {
    document.documentElement.dataset.heads = String(headsOnScreen);
    window.dispatchEvent(new CustomEvent("nd:heads", { detail: headsOnScreen }));
  }, [headsOnScreen]);

  return (
    <ChatCtx.Provider value={ctx}>
      {children}
      {user && !onPage && !quiet && (
        <>
          {/* Computers: the list under the header icon */}
          {listOpen && wide && (
            <>
              <button type="button" aria-hidden tabIndex={-1} className="fixed inset-0 z-40 cursor-default" onClick={() => setListOpen(false)} />
              <div role="dialog" aria-label={L.title} className="animate-menu-in fixed right-3 top-[4.25rem] z-50 flex h-[min(36rem,calc(100dvh-6rem))] w-[23rem] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-float lg:right-6 lg:top-[4.75rem]">
                {items ? (
                  <ChatList
                    initial={items}
                    locale={locale}
                    L={L}
                    compact
                    activeId={null}
                    onOpen={(id) => openChat(id)}
                    onRefresh={loadList}
                    actions={
                      <Link href={`/${locale}/messages`} aria-label={L.openAll} title={L.openAll} className={iconBtn}>
                        <Maximize2 className="size-4" />
                      </Link>
                    }
                  />
                ) : (
                  <Spinner />
                )}
                <Link href={`/${locale}/messages`} className="border-t border-border py-3 text-center text-sm font-semibold hover:bg-muted">
                  {L.openAll}
                </Link>
              </div>
            </>
          )}

          {/* Phones: a full-screen sheet */}
          {sheetUp && (
            <div role="dialog" aria-modal aria-label={L.title} className="animate-sheet-up fixed inset-0 z-[60] flex h-dvh flex-col bg-card">
              {sheetChat ? (
                thread(sheetChat, "sheet", {
                  onBack: sheetFromHead ? () => minimise(sheetChat) : back,
                  onClose: () => {
                    remove(sheetChat);
                    closeSheet();
                  },
                  actions: (
                    <>
                      <button type="button" onClick={() => minimise(sheetChat)} aria-label={L.minimize} title={L.minimize} className={cn(iconBtn, "size-10 text-foreground")}>
                        <Minus className="size-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          remove(sheetChat);
                          closeSheet();
                        }}
                        aria-label={L.close}
                        className={cn(iconBtn, "size-10 text-foreground")}
                      >
                        <X className="size-5" />
                      </button>
                    </>
                  ),
                })
              ) : items ? (
                <ChatList
                  initial={items}
                  locale={locale}
                  L={L}
                  activeId={null}
                  onOpen={(id) => openChat(id)}
                  onRefresh={loadList}
                  actions={
                    <button type="button" onClick={back} aria-label={L.close} className={cn(iconBtn, "size-10 text-foreground")}>
                      <X className="size-5" />
                    </button>
                  }
                />
              ) : (
                <Spinner />
              )}
            </div>
          )}

          {/* Computers: open conversation windows, docked left of the bubbles */}
          {openWins.length > 0 && (
            <div className={cn("pointer-events-none fixed bottom-0 z-[45] flex flex-row-reverse items-end gap-3", heads.length ? "right-[5.75rem]" : "right-4 lg:right-6")}>
              {openWins.map((w) => (
                <div key={w.id} className="animate-sheet-up pointer-events-auto flex h-[min(31rem,calc(100dvh-6rem))] w-[22rem] flex-col overflow-hidden rounded-t-2xl border border-b-0 border-border bg-card shadow-float">
                  {thread(w.id, "window", {
                    onClose: () => remove(w.id),
                    actions: (
                      <>
                        <button type="button" onClick={() => minimise(w.id)} aria-label={L.minimize} title={L.minimize} className={iconBtn}>
                          <Minus className="size-4" />
                        </button>
                        <button type="button" onClick={() => remove(w.id)} aria-label={L.close} title={L.close} className={iconBtn}>
                          <X className="size-4" />
                        </button>
                      </>
                    ),
                  })}
                </div>
              ))}
            </div>
          )}

          {/* Everywhere: chat bubbles */}
          {heads.length > 0 && !sheetUp && prefs.chatHeads && (
            <>
              {editing && <button type="button" aria-hidden tabIndex={-1} className="fixed inset-0 z-[46] cursor-default bg-foreground/10" onClick={() => setEditing(false)} />}
              <ul
                aria-label={L.title}
                className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-3 z-[47] flex flex-col-reverse items-end gap-3 md:bottom-6 md:right-5"
              >
                {shown.map((w) => (
                  <Bubble
                    key={w.id}
                    w={w}
                    locale={locale}
                    L={L}
                    editing={editing}
                    onOpen={() => openChat(w.id, true)}
                    onClose={() => remove(w.id)}
                    onHold={() => setEditing(true)}
                  />
                ))}
                {hidden > 0 && (
                  <li>
                    <button
                      type="button"
                      onClick={openList}
                      aria-label={`${L.openAll} (+${hidden})`}
                      className="animate-pop-in grid size-12 place-items-center rounded-full border border-border bg-card text-sm font-bold shadow-float transition hover:scale-105"
                    >
                      +{formatNumber(hidden, locale)}
                    </button>
                  </li>
                )}
                {editing && (
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setWins((v) => v.filter((x) => !x.min));
                        setEditing(false);
                      }}
                      className="animate-pop-in flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-xs font-semibold text-background shadow-float"
                    >
                      <X className="size-3.5" /> {L.closeAll}
                    </button>
                  </li>
                )}
              </ul>
            </>
          )}
        </>
      )}
    </ChatCtx.Provider>
  );
}

/** One round chat head: avatar, unread count, a short preview of a new message, close on hover / hold. */
function Bubble({ w, locale, L, editing, onOpen, onClose, onHold }: { w: Win; locale: Locale; L: L; editing: boolean; onOpen: () => void; onClose: () => void; onHold: () => void }) {
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const name = w.name ?? "…";
  const unread = w.unread ?? 0;
  const stop = () => {
    if (hold.current) clearTimeout(hold.current);
    hold.current = null;
  };
  return (
    <li className="group relative flex items-center gap-2">
      {w.preview && !editing && (
        <button
          type="button"
          onClick={onOpen}
          className="animate-pop-in max-w-[min(15rem,calc(100vw-6rem))] rounded-2xl rounded-br-md border border-border bg-card px-3 py-2 text-left text-sm shadow-float"
        >
          <span className="block truncate text-xs font-semibold">{name}</span>
          <span className="line-clamp-2 text-muted-foreground">{w.preview}</span>
        </button>
      )}
      {!w.preview && (
        <span className="pointer-events-none absolute right-full mr-2 hidden whitespace-nowrap rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background opacity-0 shadow-float transition group-hover:opacity-100 md:block">
          {name}
        </span>
      )}
      <span className="relative">
        <button
          key={w.nudge ?? 0}
          type="button"
          onPointerDown={() => {
            held.current = false;
            stop();
            hold.current = setTimeout(() => {
              held.current = true;
              onHold();
            }, 450);
          }}
          onPointerUp={stop}
          onPointerLeave={stop}
          onContextMenu={(e) => e.preventDefault()}
          onClick={() => {
            if (held.current) return;
            onOpen();
          }}
          aria-label={unread ? `${name} (${formatNumber(unread, locale)})` : name}
          title={L.bubbleHint}
          className={cn(
            "grid size-14 select-none place-items-center rounded-full bg-card shadow-float ring-2 ring-card transition hover:scale-105 active:scale-95",
            w.nudge ? "animate-nudge" : "animate-pop-in",
          )}
        >
          {w.name ? <UserAvatar name={name} image={w.image ?? null} className="size-14 text-base" /> : <MessageCircle className="size-6 text-muted-foreground" />}
        </button>
        {unread > 0 && (
          <span className="pointer-events-none absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-white ring-2 ring-card">
            {formatNumber(unread > 9 ? 9 : unread, locale)}
            {unread > 9 ? "+" : ""}
          </span>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={`${L.close}: ${name}`}
          className={cn(
            "absolute -left-1 -top-1 grid size-6 place-items-center rounded-full border border-border bg-card text-foreground shadow-float transition",
            editing ? "opacity-100" : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100",
          )}
        >
          <X className="size-3.5" />
        </button>
      </span>
    </li>
  );
}

function ThreadSlot({
  th,
  id,
  ...rest
}: {
  th: ThreadData | "error" | undefined;
  id: string;
  locale: Locale;
  L: L;
  variant: "sheet" | "window";
  onChanged: () => void;
  onBack?: () => void;
  onClose?: () => void;
  actions?: ReactNode;
}) {
  if (!th) return <Spinner />;
  if (th === "error") return <p className="m-auto p-6 text-center text-sm text-muted-foreground">{rest.L.errors.not_found}</p>;
  return <ChatThread key={`${id}:${th.problem ?? ""}`} {...th} {...rest} />;
}

function Spinner() {
  return (
    <div className="m-auto grid place-items-center p-10">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}
