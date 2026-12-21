"use client";

import { Loader2, Maximize2, MessageCircle, Minus, X } from "lucide-react";
import dynamic from "next/dynamic";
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

// Sathi's chat (with its Markdown renderer) loads when its chat head is first opened.
const SupportChat = dynamic(() => import("@/components/help/support-chat").then((m) => m.SupportChat), { ssr: false });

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
 * Sathi is one more chat here (id "sathi"): a window or the phone sheet, a bubble when minimised, one of
 * the faces in the group bubble. Only the help centre and the docs keep Sathi's own dock (SathiDock).
 * Data comes from /api/messages (list) and /api/messages/<id>?full=1 (one conversation).
 */

type L = Dict["messages"];
type A = Dict["help"]["agent"];
/** Sathi's place in the dock: a chat like any other, without a server thread. */
export const SATHI = "sathi";
const SATHI_HIDDEN = "nd.sathi.hidden"; // closed by the reader for this tab (shared with SathiDock)
type Win = { id: string; min: boolean; name?: string; image?: string | null; unread?: number; preview?: string; nudge?: number };
type Ctx = { openList: () => void; toggleList: () => void; openChat: (id: string) => void; listOpen: boolean; onPage: boolean };

const ChatCtx = createContext<Ctx | null>(null);
export const useChat = () => useContext(ChatCtx);

const MAX_WINDOWS = 2; // open windows on a computer
const POS = "nd.chat.pos"; // where the single chat bubble was dropped (per tab)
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

export function ChatDock({ locale, L, agent, children }: { locale: Locale; L: L; agent: A; children: ReactNode }) {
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
      if (Array.isArray(saved) && saved.length)
        queueMicrotask(() =>
          setWins((cur) => {
            // Sathi is not brought back after a reload: it floats only once opened again (Customise → "every page" aside).
            const restoredWins = saved
              .filter((w) => String(w.id) !== SATHI)
              .slice(0, 8)
              .map((w) => ({ id: String(w.id), name: w.name, image: w.image ?? null, min: true }));
            // A Sathi chat opened before the account loaded stays as it is.
            const sathi = cur.find((x) => x.id === SATHI);
            return sathi ? [sathi, ...restoredWins.filter((x) => x.id !== SATHI)] : restoredWins;
          }),
        );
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

  // Sathi: a question to send once (openSathi("…")). `ask.n` changes only for a new question, so
  // minimising and opening again never sends anything by itself.
  const [ask, setAsk] = useState<{ q?: string; n: number }>({ n: 0 });
  const sathiHere = !quiet && !onPage && !/\/admin(\/|$)|\/embed\//.test(pathname);
  const goTo = useRef<string | null>(null); // a link tapped inside Sathi on a phone: followed once the sheet closed
  useEffect(() => {
    if (ask.q) queueMicrotask(() => setAsk((a) => ({ n: a.n })));
  }, [ask]);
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
        const to = goTo.current;
        goTo.current = null;
        if (to) router.push(to);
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
  }, [depth, sheetChat, sheetFromHead, closingAll, router]);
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
    if (id !== SATHI && (!threads[id] || fromHead)) void loadThread(id);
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
    const who = id === SATHI ? { name: agent.name } : th && th !== "error" ? { name: th.other.name, image: th.other.image } : {};
    setWins((w) => (w.some((x) => x.id === id) ? w.map((x) => (x.id === id ? { ...x, ...who, min: true } : x)) : [{ id, ...who, min: true }, ...w]));
    if (!wide) closeSheet();
  };
  const remove = (id: string) => {
    setWins((w) => w.filter((x) => x.id !== id));
    if (id === SATHI)
      try {
        sessionStorage.setItem(SATHI_HIDDEN, "1");
      } catch {}
  };

  // Open Sathi from anywhere (chat list, a button): a chat like the others. In the help centre and the
  // docs (quiet here) SathiDock answers instead; the full /messages page opens Sathi's own page.
  const openRef = useRef(openChat);
  const listRef = useRef(listOpen);
  useEffect(() => {
    openRef.current = openChat;
    listRef.current = listOpen;
  });
  useEffect(() => {
    const on = (e: Event) => {
      if (!sathiHere) {
        if (onPage) router.push(`/${locale}/help/ask`);
        return;
      }
      const q = (e as CustomEvent<{ question?: string }>).detail?.question;
      if (q) setAsk((a) => ({ q, n: a.n + 1 }));
      try {
        sessionStorage.removeItem(SATHI_HIDDEN);
      } catch {}
      setWins((w) => (w.some((x) => x.id === SATHI) ? w : [...w, { id: SATHI, name: agent.name, min: true }]));
      // From the phone list, "back" returns to the list; from anywhere else it folds Sathi into its bubble.
      openRef.current(SATHI, !listRef.current);
    };
    window.addEventListener("nd:sathi", on);
    return () => window.removeEventListener("nd:sathi", on);
  }, [sathiHere, onPage, router, locale, agent.name]);

  // Customise → Sathi bubble "every page": Sathi waits as a bubble unless closed in this tab.
  useEffect(() => {
    if (!sathiHere || prefs.sathi !== "everywhere") return;
    let closed = false;
    try {
      closed = sessionStorage.getItem(SATHI_HIDDEN) === "1";
    } catch {}
    if (!closed) queueMicrotask(() => setWins((w) => (w.some((x) => x.id === SATHI) ? w : [...w, { id: SATHI, name: agent.name, min: true }])));
  }, [sathiHere, prefs.sathi, agent.name]);

  /** Sathi's chat in a window or the phone sheet. */
  const sathiChat = (sheet: boolean) => (
    <div
      className="flex h-full min-h-0 w-full flex-col"
      onClickCapture={(e) => {
        // Links inside Sathi: fold the chat away first, then go (so "back" on the next page returns here).
        const a = (e.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
        if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        const url = new URL(a.href, window.location.href);
        if (url.origin !== window.location.origin) return;
        e.preventDefault();
        const to = `${url.pathname}${url.search}${url.hash}`;
        minimise(SATHI);
        if (sheet && depth > 0) goTo.current = to;
        else router.push(to);
      }}
    >
      <SupportChat key={ask.n} locale={locale} labels={agent} initial={ask.q} variant="popup" onMinimize={() => minimise(SATHI)} onClose={() => (remove(SATHI), sheet && closeSheet())} />
    </div>
  );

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
  const sheetUp = listOpen && !wide;
  // Sathi's bubble stacks above the chat heads instead of on top of them (SathiDock reads this).
  const [headMoved, setHeadMoved] = useState(false);
  // One spot on screen whatever the number (one bubble, or the group); a dragged single bubble frees the corner.
  const headsOnScreen = user && !onPage && !quiet && !sheetUp && prefs.chatHeads && heads.length > 0 && !headMoved ? 1 : 0;
  useEffect(() => {
    document.documentElement.dataset.heads = String(headsOnScreen);
    window.dispatchEvent(new CustomEvent("nd:heads", { detail: headsOnScreen }));
  }, [headsOnScreen]);

  return (
    <ChatCtx.Provider value={ctx}>
      {children}
      {(user || wins.length > 0) && !onPage && !quiet && (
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
              {sheetChat === SATHI ? (
                sathiChat(true)
              ) : sheetChat ? (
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
                  {w.id === SATHI ? sathiChat(false) : thread(w.id, "window", {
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
          {heads.length > 0 && !sheetUp && prefs.chatHeads &&
            (heads.length === 1 ? (
              <SingleHead key={heads[0]!.id} w={heads[0]!} locale={locale} L={L} onOpen={() => openChat(heads[0]!.id, true)} onClose={() => remove(heads[0]!.id)} onMoved={setHeadMoved} />
            ) : (
              <GroupHead
                heads={heads}
                locale={locale}
                L={L}
                onOpen={(id) => openChat(id, true)}
                onClose={remove}
                onCloseAll={() => setWins((v) => v.filter((x) => !x.min))}
                onSeeAll={openList}
                onMoved={setHeadMoved}
              />
            ))}
        </>
      )}
    </ChatCtx.Provider>
  );
}

/** The chat bubble's face: avatar (or an icon) and the unread badge. */
function Picture({ w, size, text = "text-base" }: { w: Win; size: string; text?: string }) {
  if (w.id === SATHI)
    return (
      <span className={cn("relative grid place-items-center rounded-full bg-primary font-bold text-primary-foreground", size, text)}>
        {(w.name ?? "S").slice(0, 1)}
        <span aria-hidden className="absolute bottom-0 right-0 size-[28%] max-h-3.5 max-w-3.5 rounded-full border-2 border-card bg-success" />
      </span>
    );
  return w.name ? <UserAvatar name={w.name} image={w.image ?? null} className={cn(size, text)} /> : <MessageCircle className="size-6 text-muted-foreground" />;
}

function Face({ w, locale, size = "size-14" }: { w: Win; locale: Locale; size?: string }) {
  const unread = w.unread ?? 0;
  return (
    <span className="relative block">
      <span className={cn("grid place-items-center rounded-full bg-card", w.id !== SATHI && "overflow-hidden", size)}>
        <Picture w={w} size={size} />
      </span>
      {unread > 0 && (
        <span className="pointer-events-none absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-white ring-2 ring-card">
          {formatNumber(Math.min(unread, 9), locale)}
          {unread > 9 ? "+" : ""}
        </span>
      )}
    </span>
  );
}

const HEAD = 56;
const EDGE = () => (window.innerWidth < 768 ? 12 : 20);
const BOTTOM = () => (window.innerWidth < 768 ? 76 : 24);

/**
 * Drag a chat bubble anywhere (it settles on the nearer side and remembers the spot for this tab),
 * drop it on the X at the bottom to close, tap to open. One bubble or the group: the same feel.
 */
function useHeadDrag({ onTap, onDrop, onMoved }: { onTap: () => void; onDrop: () => void; onMoved: (moved: boolean) => void }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState(false);
  const [overX, setOverX] = useState(false);
  const d = useRef<{ dx: number; dy: number; sx: number; sy: number; moved: boolean } | null>(null);

  useEffect(() => {
    try {
      const p = JSON.parse(sessionStorage.getItem(POS) ?? "null") as { x: number; y: number } | null;
      if (p && typeof p.x === "number") queueMicrotask(() => setPos(clampHead(p)));
    } catch {}
  }, []);
  useEffect(() => onMoved(!!pos), [pos, onMoved]);
  // Keep it on screen when the window is resized or the phone rotates.
  useEffect(() => {
    const on = () => setPos((p) => (p ? clampHead(p) : p));
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  const closeZone = (x: number, y: number) => Math.hypot(x + HEAD / 2 - window.innerWidth / 2, y + HEAD / 2 - (window.innerHeight - 70)) < 70;
  const handlers = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      d.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const g = d.current;
      if (!g) return;
      if (!g.moved && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 6) return;
      g.moved = true;
      setDrag(true);
      const p = { x: e.clientX - g.dx, y: e.clientY - g.dy };
      setPos(p);
      setOverX(closeZone(p.x, p.y));
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const g = d.current;
      d.current = null;
      setDrag(false);
      if (!g?.moved) return onTap();
      const p = { x: e.clientX - g.dx, y: e.clientY - g.dy };
      if (closeZone(p.x, p.y)) {
        setOverX(false);
        setPos(null);
        try {
          sessionStorage.removeItem(POS);
        } catch {}
        return onDrop();
      }
      const settled = clampHead({ x: p.x + HEAD / 2 < window.innerWidth / 2 ? EDGE() : window.innerWidth - HEAD - EDGE(), y: p.y });
      setPos(settled);
      try {
        sessionStorage.setItem(POS, JSON.stringify(settled));
      } catch {}
    },
    onPointerCancel: () => {
      d.current = null;
      setDrag(false);
    },
  };
  return { pos, drag, overX, handlers };
}

/** The X the bubble is dropped on to close it, shown while dragging. */
function DropZone({ over }: { over: boolean }) {
  return (
    <span aria-hidden className={cn("fixed bottom-10 left-1/2 z-[47] grid size-14 -translate-x-1/2 place-items-center rounded-full border-2 text-white shadow-float transition", over ? "scale-125 border-white bg-danger" : "border-white/70 bg-foreground/70")}>
      <X className="size-6" />
    </span>
  );
}

const CORNER = "bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-3 md:bottom-6 md:right-5";

/** One chat open as a bubble: drag, drop on the X to close, tap to open. */
function SingleHead({ w, locale, L, onOpen, onClose, onMoved }: { w: Win; locale: Locale; L: L; onOpen: () => void; onClose: () => void; onMoved: (moved: boolean) => void }) {
  const { pos, drag, overX, handlers } = useHeadDrag({ onTap: onOpen, onDrop: onClose, onMoved });
  const name = w.name ?? "…";
  const left = !!pos && pos.x < window.innerWidth / 2;
  return (
    <>
      {drag && <DropZone over={overX} />}
      <div className={cn("group fixed z-[47] flex items-center gap-2", !pos && CORNER, !drag && pos && "transition-[left,top] duration-200")} style={pos ? { left: pos.x, top: pos.y } : undefined}>
        {w.preview && !drag && (
          <button type="button" onClick={onOpen} className={cn("animate-pop-in absolute w-max max-w-[min(15rem,calc(100vw-6rem))] rounded-2xl border border-border bg-card px-3 py-2 text-left text-sm shadow-float", left ? "left-full ml-2 rounded-bl-md" : "right-full mr-2 rounded-br-md")}>
            <span className="block truncate text-xs font-semibold">{name}</span>
            <span className="line-clamp-2 text-muted-foreground">{w.preview}</span>
          </button>
        )}
        <button
          key={w.nudge ?? 0}
          type="button"
          aria-label={w.unread ? `${name} (${formatNumber(w.unread, locale)})` : name}
          title={name}
          className={cn("touch-none select-none rounded-full shadow-float ring-2 ring-card transition-transform active:scale-95", w.nudge ? "animate-nudge" : "animate-pop-in", drag && "scale-105")}
          {...handlers}
        >
          <Face w={w} locale={locale} />
        </button>
        {!drag && (
          <button
            type="button"
            onClick={onClose}
            aria-label={`${L.close}: ${name}`}
            className="absolute -left-1 -top-1 grid size-6 place-items-center rounded-full border border-border bg-card shadow-float opacity-0 transition group-hover:opacity-100 focus:opacity-100"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    </>
  );
}

function clampHead(p: { x: number; y: number }) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  return { x: Math.min(Math.max(EDGE(), p.x), w - HEAD - EDGE()), y: Math.min(Math.max(72, p.y), h - HEAD - BOTTOM()) };
}

/**
 * Two or more chats: one bubble with their faces and the count. Tap: the list opens beside it (like
 * a tooltip) and the bubble becomes a close button; pick a chat, close one, close all or see all.
 * Drag it anywhere like a single bubble; dropping it on the X closes every chat in it.
 */
function GroupHead({ heads, locale, L, onOpen, onClose, onCloseAll, onSeeAll, onMoved }: { heads: Win[]; locale: Locale; L: L; onOpen: (id: string) => void; onClose: (id: string) => void; onCloseAll: () => void; onSeeAll: () => void; onMoved: (moved: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const { pos, drag, overX, handlers } = useHeadDrag({ onTap: () => setOpen((o) => !o), onDrop: onCloseAll, onMoved });
  const unread = heads.reduce((n, w) => n + (w.unread ?? 0), 0);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  const faces = heads.slice(0, 2);
  // The list opens on the side with room: above or below, toward the middle of the screen. On the
  // right side the box is anchored by its right edge, so the list grows leftwards and stays on screen.
  const below = !!pos && pos.y < window.innerHeight / 2;
  const left = !!pos && pos.x < window.innerWidth / 2;
  return (
    <>
      {drag && <DropZone over={overX} />}
      {open && <button type="button" aria-hidden tabIndex={-1} className="fixed inset-0 z-[46] cursor-default bg-foreground/10" onClick={() => setOpen(false)} />}
      <div className={cn("fixed z-[47] flex gap-3", below ? "flex-col-reverse" : "flex-col", left ? "items-start" : "items-end", !pos && CORNER, !drag && pos && "transition-[left,top] duration-200")} style={pos ? { ...(left ? { left: pos.x } : { right: window.innerWidth - pos.x - HEAD }), ...(below ? { top: pos.y } : { bottom: window.innerHeight - pos.y - HEAD }) } : undefined}>
        {open && !drag && (
          <div role="dialog" aria-label={L.title} className={cn("animate-pop-in w-[min(19rem,calc(100vw-1.5rem))] overflow-hidden rounded-3xl bg-card shadow-float ring-1 ring-border", below ? (left ? "origin-top-left" : "origin-top-right") : left ? "origin-bottom-left" : "origin-bottom-right")}>
            <p className="flex items-center justify-between px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <span>{L.title}</span>
              <span className="tabular-nums">{formatNumber(heads.length, locale)}</span>
            </p>
            <ul className="max-h-[50vh] overflow-y-auto px-1.5 pb-1.5">
              {heads.map((w) => (
                <li key={w.id} className="flex items-center gap-1 rounded-2xl hover:bg-muted">
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onOpen(w.id);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 px-2.5 py-2 text-left"
                  >
                    <Face w={w} locale={locale} size="size-10" />
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-sm", w.unread ? "font-bold" : "font-semibold")}>{w.name ?? "…"}</span>
                      {w.preview && <span className="block truncate text-xs text-muted-foreground">{w.preview}</span>}
                    </span>
                  </button>
                  <button type="button" onClick={() => onClose(w.id)} aria-label={`${L.close}: ${w.name ?? ""}`} className="mr-1.5 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground">
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-1 border-t border-border p-1.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onSeeAll();
                }}
                className="flex-1 rounded-2xl px-3 py-2.5 text-sm font-semibold hover:bg-muted"
              >
                {L.openAll}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onCloseAll();
                }}
                className="flex-1 rounded-2xl px-3 py-2.5 text-sm font-semibold text-danger hover:bg-muted"
              >
                {L.closeAll}
              </button>
            </div>
          </div>
        )}
        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? L.close : `${L.title} (${formatNumber(heads.length, locale)})`}
          className={cn("animate-pop-in relative grid size-14 shrink-0 touch-none select-none place-items-center rounded-full bg-card shadow-float ring-2 ring-card transition active:scale-95", drag && "scale-105")}
          {...handlers}
        >
          {open && !drag ? (
            <X className="size-6" />
          ) : (
            <>
              {/* Two faces, one behind the other (like a group chat's picture). */}
              {faces.map((w, i) => (
                <span key={w.id} className="absolute grid size-[38px] place-items-center overflow-hidden rounded-full bg-muted shadow-sm ring-2 ring-card" style={i === 0 ? { right: 3, bottom: 3, zIndex: 2 } : { left: 3, top: 3, zIndex: 1 }}>
                  <Picture w={w} size="size-[38px]" text="text-sm" />
                </span>
              ))}
              <span className="pointer-events-none absolute -right-1 -top-1 z-10 grid h-6 min-w-6 place-items-center rounded-full bg-foreground px-1.5 text-xs font-bold text-background ring-2 ring-card">{formatNumber(heads.length, locale)}</span>
              {unread > 0 && <span aria-hidden className="absolute -bottom-0.5 -left-0.5 z-10 size-4 rounded-full bg-accent ring-2 ring-card" />}
            </>
          )}
        </button>
      </div>
    </>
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
