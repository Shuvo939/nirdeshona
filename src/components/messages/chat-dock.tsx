"use client";

import { Loader2, Maximize2, MessageCircle, Minus, X } from "@/components/icons";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";

import { useScrollLock } from "@/lib/browser/scroll-lock";
import { accountKey } from "@/lib/account-storage";
import { useLiveEvent } from "@/components/live/live-provider";
import Link from "@/components/ui/link";
import { useExamRunning } from "@/components/exam/running";
import { DishaFace } from "@/components/help/disha-face";
import type { Desk } from "@/components/help/disha-desk";
import { openSathi, takeWaiting, type DishaAsk } from "@/components/help/open-sathi";
import { UserAvatar } from "@/components/ui/user-avatar";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { linkTarget, readTarget, type ChatTarget } from "@/lib/chat/links";
import type { Dict } from "@/lib/i18n/dict";
import { deskOf, type DeskTool } from "@/lib/study/tools";
import { cn } from "@/lib/utils";

import { ChatList, type ChatItem } from "./chat-list";
import { ChatThread, type ThreadData } from "./chat-thread";

// Disha's chat (with its Markdown renderer) loads when its chat head is first opened.
const DishaChat = dynamic(() => import("@/components/help/disha-chat").then((m) => m.DishaChat), { ssr: false });

/*
 * Messenger-style chat on every page.
 *  - Computers: the header icon opens a conversation list under it; a conversation opens as a window
 *    docked at the bottom right (two at most).
 *  - Phones: the "Messages" tab opens a full-screen sheet (list → conversation); back steps through it.
 *  - Everywhere: minimising a conversation turns it into a round bubble (chat head) at the bottom
 *    right. Computers: up to five one above another, fixed. Phones: one bubble for all, above the tab bar, to be dragged. Bubbles show unread counts and a short preview of a new message;
 *    tapping one opens the chat again. A new message while browsing adds or nudges a bubble.
 *    Hover (computers) or press and hold (phones) shows the close buttons. Bubbles survive a reload
 *    (only id, name and picture are kept in this browser, never message text).
 * /messages stays as the full page on computers; there the popup steps aside. On phones no chat is ever a
 * page: a link to one opens the sheet (lib/chat/links.ts), and so does an address opened directly.
 * Disha is one more chat here (id "sathi"): a window or the phone sheet, a bubble when minimised, one of
 * the faces in the group bubble. The same on every page (the help centre, the docs, the course). On
 * /messages it has its own address (/messages/disha) and opens in the right pane like any conversation.
 * A page may lend the dock an app: something of its own that behaves like a chat while that page is
 * open. The course's notes do (components/course/panels.tsx): the page registers the app and draws its
 * content into the slot the dock gives it, so windows, bubbles and the group work the same for all.
 * A study tool may be open beside Disha (`desk`): its window grows to hold both, on phones the tool covers the
 * talk and "back" returns to it. It stays as it was while Disha is a bubble.
 * Data comes from /api/messages (list) and /api/messages/<id>?full=1 (one conversation).
 */

type L = Dict["messages"];
type A = Dict["help"]["agent"];
/** Disha's place in the dock: a chat like any other, without a server thread. */
export const SATHI = "sathi";
const SATHI_BUBBLE = "nd.sathi.bubble"; // Disha is open (as a bubble or a window) in this browser, signed in or not
/** Something a page lends to the dock (the course's notes). */
export type DockApp = { id: string; name: string; icon: ReactNode };
type Win = { id: string; /** Drawn by the page that registered it; only there. */ app?: boolean; icon?: ReactNode; min: boolean; name?: string; image?: string | null; unread?: number; preview?: string; nudge?: number };
type Ctx = {
  openList: () => void;
  toggleList: () => void;
  openChat: (id: string) => void;
  listOpen: boolean;
  onPage: boolean;
  /** What a button on the page handed to Disha, until the chat takes it. */
  ask: (DishaAsk & { n: number }) | null;
  asked: () => void;
  registerApp: (app: DockApp) => () => void;
  /** Where an open app draws itself, or null while it is closed or a bubble. */
  slots: Record<string, HTMLElement | null>;
  openApp: (id: string) => void;
  minimiseApp: (id: string) => void;
  closeApp: (id: string) => void;
  /** For the app's onClickCapture: a tapped link folds the app into its bubble first. */
  follow: (id: string, e: React.MouseEvent) => void;
  /** A view inside the open chat (its settings, Disha's history): on phones "back" closes it first. Returns what its own back button calls. */
  step: (close: () => void) => () => void;
  /** The study tool open beside the talk with Disha. */
  desk: Desk | null;
  openDesk: (tool: DeskTool, search?: string) => void;
  stayDesk: (search: string) => void;
  closeDesk: () => void;
  /** To another page: Disha folds into its bubble first. */
  leave: (to: string) => void;
};

const ChatCtx = createContext<Ctx | null>(null);
export const useChat = () => useContext(ChatCtx);

const MAX_WINDOWS = 2; // open windows on a computer
const POS = "nd.chat.pos"; // where the single chat bubble was dropped (per tab)
const WIDE = "(min-width: 768px)";
/** The last page that is not a chat, for a chat address opened by itself on a phone. */
export const LAST_PAGE = "nd.chat.under";
const isWide = () => window.matchMedia(WIDE).matches;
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
  const { user, status } = useAccount();
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const onPage = pathname.startsWith(`/${locale}/messages`);
  // One chat system on every page, the help centre and the docs included. Only a running exam is
  // quiet: no bubbles over its bottom bar (the exam's own palette and submit).
  // Its result page has the same address and keeps the chat, so the player itself says when it is on screen.
  const quiet = useExamRunning();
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
  const [settingsAsked, setSettingsAsked] = useState(0); // the list opens on its settings
  const steps = useRef<(() => void)[]>([]); // views open inside the phone sheet, each one history entry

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
      const saved = JSON.parse(localStorage.getItem(accountKey(STORE, id)) ?? "[]") as { id: string; app?: boolean; name?: string; image?: string | null }[];
      if (Array.isArray(saved) && saved.length)
        queueMicrotask(() =>
          setWins((cur) => {
            // Disha comes back by its own mark below, for guests too.
            const restoredWins = saved
              .filter((w) => String(w.id) !== SATHI)
              .slice(0, 8)
              .map((w) => ({ id: String(w.id), app: w.app, name: w.name, image: w.image ?? null, min: true }));
            // A Disha chat opened before the account loaded stays as it is.
            const now = cur.filter((x) => x.id === SATHI || x.app);
            return [...now, ...restoredWins.filter((x) => !now.some((y) => y.id === x.id))];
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
      localStorage.setItem(accountKey(STORE, owner.current), JSON.stringify(wins.map((w) => ({ id: w.id, app: w.app, name: w.name, image: w.image ?? null }))));
    } catch {
      /* private mode */
    }
  }, [wins]);

  // Disha stays like any other chat until it is closed: after a reload, a full page load (the course, sign-in)
  // or a new visit its bubble is there again, for guests too.
  const sathiReady = useRef(false);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        if (localStorage.getItem(SATHI_BUBBLE)) setWins((w) => (w.some((x) => x.id === SATHI) ? w : [...w, { id: SATHI, name: agent.name, min: true }]));
      } catch {
        /* private mode */
      }
      sathiReady.current = true;
    });
  }, [agent.name]);
  const sathiOpen = wins.some((w) => w.id === SATHI);
  useEffect(() => {
    if (!sathiReady.current) return;
    try {
      if (sathiOpen) localStorage.setItem(SATHI_BUBBLE, "1");
      else localStorage.removeItem(SATHI_BUBBLE);
    } catch {
      /* private mode */
    }
  }, [sathiOpen]);

  // A question (or code, or a way of helping) from a button on the page: kept until the chat takes it,
  // so it survives the chat's first download, and minimising never sends anything again.
  const [ask, setAsk] = useState<(DishaAsk & { n: number }) | null>(null);
  const askN = useRef(0);
  const asked = useCallback(() => setAsk(null), []);
  const [apps, setApps] = useState<Record<string, DockApp>>({});
  const [slots, setSlots] = useState<Record<string, HTMLElement | null>>({});
  const registerApp = useCallback((app: DockApp) => {
    setApps((a) => ({ ...a, [app.id]: app }));
    return () =>
      setApps((a) => {
        const { [app.id]: _gone, ...rest } = a;
        void _gone;
        return rest;
      });
  }, []);
  const setSlot = useCallback((id: string, el: HTMLElement | null) => setSlots((s) => (s[id] === el ? s : { ...s, [id]: el })), []);
  const sathiHere = !quiet && !/\/admin(\/|$)|\/embed\//.test(pathname);
  const [desk, setDesk] = useState<Desk | null>(null);
  const deskNow = useRef<Desk | null>(null); // for the same moment it is set
  const deskStep = useRef(false); // the phone's "back" closes it
  const deskN = useRef(0);
  const putDesk = (d: Desk | null) => {
    deskNow.current = d;
    setDesk(d);
  };
  const goTo = useRef<string | null>(null); // a link tapped inside Disha on a phone: followed once the sheet closed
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
      if (closingAll) {
        steps.current = [];
        deskStep.current = false;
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
      const inner = steps.current.pop();
      if (inner) return inner();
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

  // Moving to another page closes the list and the phone sheet, and folds open chats into their bubbles:
  // an open one would hold the new page still.
  const pageNow = useRef(pathname);
  useEffect(() => {
    const moved = pageNow.current !== pathname;
    pageNow.current = pathname;
    queueMicrotask(() => {
      if (moved) setWins((w) => (w.some((x) => !x.min && !x.app) ? w.map((x) => (x.app ? x : { ...x, min: true })) : w));
      setListOpen(false);
      setSheetChat(null);
      setDepth(0);
      steps.current = [];
      deskStep.current = false;
    });
    try {
      if (!onPage) sessionStorage.setItem(LAST_PAGE, pathname);
    } catch {
      /* private mode */
    }
  }, [pathname, onPage]);

  // The page doesn't scroll while a chat is open over it, on any screen. A page's own app (course notes) is
  // written beside a lesson that is being read, so it doesn't hold the page.
  useScrollLock(!onPage && !quiet && (listOpen || (wide && wins.some((w) => !w.min && !w.app))));

  // Previews fade after a few seconds.
  useEffect(() => {
    if (!wins.some((w) => w.preview)) return;
    const t = setTimeout(() => setWins((w) => w.map((x) => ({ ...x, preview: undefined }))), 5000);
    return () => clearTimeout(t);
  }, [wins]);

  const openList = () => {
    if (onPage) return router.push(`/${locale}/messages`);
    const phone = !isWide();
    // A conversation is on the phone's screen: step back to the list behind it.
    if (phone && listOpen) {
      if (sheetChat && !sheetFromHead) return back();
      setSheetChat(null);
      setSheetFromHead(false);
      void loadList();
      return;
    }
    setListOpen(true);
    void loadList();
    if (phone) push();
  };

  /** Phones: one more step inside the sheet for the tool that covers the talk. */
  const stepIntoDesk = () => {
    if (isWide() || !deskNow.current || deskStep.current) return;
    deskStep.current = true;
    steps.current.push(() => {
      deskStep.current = false;
      putDesk(null);
    });
    push();
  };
  const openDesk = (tool: DeskTool, search = "") => {
    putDesk({ tool, search, n: ++deskN.current });
    stepIntoDesk();
    // Side by side it needs the room.
    if (isWide()) setWins((w) => w.map((x) => (x.id === SATHI ? x : { ...x, min: true })));
  };
  const closeDesk = () => (deskStep.current ? window.history.back() : putDesk(null));

  const local = (id: string) => id === SATHI || !!apps[id];
  /** Show a conversation: a docked window on computers, the sheet on phones. */
  const openChat = (id: string, fromHead = false) => {
    if (onPage) return router.push(`/${locale}/messages/${id === SATHI ? "disha" : id}`);
    if (!local(id) && (!threads[id] || fromHead)) void loadThread(id);
    // Asked directly: right after loading, `wide` may not be set yet.
    if (isWide()) {
      setListOpen(false);
      setWins((w) => {
        const known = w.find((x) => x.id === id);
        const open = { ...known, id, min: false, unread: 0, preview: undefined };
        const rest = w.filter((x) => x.id !== id);
        // Only MAX_WINDOWS stay open; older open windows become bubbles.
        let openCount = 1;
        return [open, ...rest.map((x) => (!x.min && (++openCount > MAX_WINDOWS || (deskNow.current && (id === SATHI || x.id === SATHI))) ? { ...x, min: true } : x))];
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
        // From the list, or from another chat that covers it.
        if (!sheetChat) push();
        setSheetFromHead(false);
      }
      setListOpen(true);
      setSheetChat(id);
      if (id === SATHI) stepIntoDesk();
    }
  };

  const toggleList = () => (listOpen ? (wide ? setListOpen(false) : back()) : openList());

  /** Turn a conversation into a bubble. */
  const minimise = (id: string) => {
    const th = threads[id];
    const who = id === SATHI ? { name: agent.name } : apps[id] ? { name: apps[id].name, app: true } : th && th !== "error" ? { name: th.other.name, image: th.other.image } : {};
    setWins((w) => (w.some((x) => x.id === id) ? w.map((x) => (x.id === id ? { ...x, ...who, min: true } : x)) : [{ id, ...who, min: true }, ...w]));
    if (!wide) closeSheet();
  };
  const remove = (id: string) => setWins((w) => w.filter((x) => x.id !== id));

  // Open Disha from anywhere (chat list, a button): a chat like the others.
  /** Open what a chat address names. */
  const openTarget = (t: ChatTarget) => {
    if (t === "disha") return openSathi();
    if (t !== "list" && t !== "settings") return openChat(t);
    if (t === "settings") setSettingsAsked((n) => n + 1);
    openList();
  };
  const targetRef = useRef(openTarget);
  const openRef = useRef(openChat);
  const listRef = useRef(listOpen);
  useEffect(() => {
    openRef.current = openChat;
    targetRef.current = openTarget;
    listRef.current = listOpen;
  });
  useEffect(() => {
    const on = (e: Event) => {
      if (!sathiHere) return;
      e.preventDefault();
      const { tool, ...a } = (e as CustomEvent<DishaAsk>).detail ?? {};
      if (Object.values(a).some(Boolean)) setAsk({ ...a, n: ++askN.current });
      if (tool) putDesk({ tool, search: "", n: ++deskN.current });
      if (!onPage) setWins((w) => (w.some((x) => x.id === SATHI) ? w : [...w, { id: SATHI, name: agent.name, min: true }]));
      // From the phone list, "back" returns to the list; from anywhere else it folds Disha into its bubble.
      openRef.current(SATHI, !listRef.current);
    };
    window.addEventListener("nd:sathi", on);
    const early = sathiHere ? takeWaiting() : null;
    if (early) openSathi(early);
    return () => window.removeEventListener("nd:sathi", on);
  }, [sathiHere, onPage, router, locale, agent.name]);

  // Every link to a chat, wherever it is drawn (a menu, a notification, an answer, a search result): Disha is
  // always the popup, and on phones so is everyone else. Seen before the link itself, whose own onClick still runs.
  useEffect(() => {
    if (quiet) return;
    const on = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return;
      const url = new URL(a.href, window.location.href);
      const t = url.origin === window.location.origin ? linkTarget(url.pathname) : null;
      if (!t) return;
      const phone = !isWide();
      if (t === "disha" ? !sathiHere || (onPage && !phone) : !phone || !user) return;
      e.preventDefault();
      targetRef.current(t);
    };
    window.addEventListener("click", on, true);
    return () => window.removeEventListener("click", on, true);
  }, [quiet, sathiHere, onPage, user]);

  // ?chat=… (a push, an e-mail or a bookmark on a phone): open it once, then tidy the address. Whose
  // conversation it is, the server checks as always.
  useEffect(() => {
    if (status !== "ready" || onPage) return;
    const u = new URL(window.location.href);
    if (!u.searchParams.has("chat")) return;
    const t = readTarget(u.searchParams.get("chat"));
    u.searchParams.delete("chat");
    window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
    if (t && (user || t === "disha")) setTimeout(() => targetRef.current(t), 0);
  }, [status, onPage, pathname, user]);

  // A tapped notification while the site is open on a phone (public/sw.js): no page change.
  useEffect(() => {
    const sw = navigator.serviceWorker as ServiceWorkerContainer | undefined;
    if (!sw || quiet || !user) return;
    const on = (e: MessageEvent) => {
      const d = e.data as { type?: string; url?: string } | null;
      const t = d?.type === "nd:open" && d.url ? linkTarget(new URL(d.url, window.location.href).pathname) : null;
      if (!t || isWide()) return;
      e.ports[0]?.postMessage(true);
      targetRef.current(t);
    };
    sw.addEventListener("message", on);
    return () => sw.removeEventListener("message", on);
  }, [quiet, user]);

  const leave = (to: string) => {
    if (onPage) return router.push(to);
    minimise(SATHI);
    if (!wide && depth > 0) goTo.current = to;
    else router.push(to);
  };
  /** A link tapped inside Disha or an app: fold it away first, then go (so "back" on the next page returns here). */
  const follow = (id: string, e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
    if (!a || e.defaultPrevented || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const url = new URL(a.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    // A study tool opens beside the talk instead (the chat itself takes the tap).
    if (id === SATHI && deskOf(url.pathname)) return;
    e.preventDefault();
    const to = `${url.pathname}${url.search}${url.hash}`;
    minimise(id);
    if (!wide && depth > 0) goTo.current = to;
    else router.push(to);
  };
  /** Disha, or a page's app, in a window or the phone sheet. */
  const localChat = (id: string, sheet: boolean) =>
    id === SATHI ? (
      <div className="flex h-full min-h-0 w-full flex-col" onClickCapture={(e) => follow(SATHI, e)}>
        <DishaChat locale={locale} labels={agent} ask={ask} onAsked={asked} onMinimize={() => minimise(SATHI)} onExpand={user && !sheet ? () => router.push(`/${locale}/messages/disha`) : undefined} onClose={() => (remove(SATHI), sheet && closeSheet())} />
      </div>
    ) : (
      <AppSlot id={id} onSlot={setSlot} />
    );
  const openApp = (id: string) => {
    const app = apps[id];
    if (!app) return;
    setWins((w) => (w.some((x) => x.id === id) ? w : [...w, { id, app: true, name: app.name, min: true }]));
    openChat(id, !listOpen);
  };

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

  const step = (close: () => void) => {
    if (isWide()) return close;
    steps.current.push(close);
    push();
    return () => window.history.back();
  };
  const ctx: Ctx = { openList, toggleList, openChat: (id) => openChat(id), listOpen, onPage, ask, asked, registerApp, slots, openApp, minimiseApp: minimise, closeApp: (id) => (remove(id), !wide && closeSheet()), follow, step, desk, openDesk, stayDesk: (search) => deskNow.current && putDesk({ ...deskNow.current, search }), closeDesk, leave };
  const thread = (id: string, variant: "sheet" | "window", extra: { onClose?: () => void; actions?: ReactNode }) => (
    <ThreadSlot key={id} th={threads[id]} id={id} locale={locale} L={L} variant={variant} onChanged={() => refreshAll(id)} {...extra} />
  );
  const iconBtn = "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";
  // The full messages page lists every chat itself, Disha too. An app is only there while its page is.
  const shown = onPage ? [] : wins.filter((w) => !w.app || apps[w.id]).map((w) => (w.app ? { ...w, name: apps[w.id].name, icon: apps[w.id].icon } : w));
  const openWins = wide ? shown.filter((w) => !w.min) : [];
  const heads = shown.filter((w) => w.min);
  const sheetUp = listOpen && !wide && !onPage;
  // Disha's bubble stacks above the chat heads instead of on top of them (SathiDock reads this).
  const [headMoved, setHeadMoved] = useState(false);
  // Phones: one spot whatever the number; a dragged bubble frees the corner.
  const headsOnScreen = quiet || sheetUp ? 0 : wide ? Math.min(heads.length, STACK) : heads.length > 0 && !headMoved ? 1 : 0;
  useEffect(() => {
    document.documentElement.dataset.heads = String(headsOnScreen);
    window.dispatchEvent(new CustomEvent("nd:heads", { detail: headsOnScreen }));
  }, [headsOnScreen]);

  return (
    <ChatCtx.Provider value={ctx}>
      {children}
      {(user || shown.length > 0) && !quiet && (!onPage || shown.length > 0) && (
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
                      <>
                        <Link href={`/${locale}/messages`} aria-label={L.openAll} title={L.openAll} className={iconBtn}>
                          <Maximize2 className="size-4" />
                        </Link>
                        <button type="button" onClick={() => setListOpen(false)} aria-label={L.close} title={L.close} className={iconBtn}>
                          <X className="size-4.5" />
                        </button>
                      </>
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
            <Sheet label={L.title}>
              {sheetChat && local(sheetChat) ? (
                localChat(sheetChat, true)
              ) : sheetChat ? (
                thread(sheetChat, "sheet", {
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
                  settingsAsked={settingsAsked}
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
            </Sheet>
          )}

          {/* Computers: open conversation windows, docked left of the bubbles; one size for people, Disha and apps */}
          {openWins.length > 0 && (
            <div className={cn("pointer-events-none fixed bottom-0 z-[45] flex flex-row-reverse items-end gap-3", heads.length ? "right-[5.75rem]" : "right-4 lg:right-6")}>
              {openWins.map((w) => (
                <div key={w.id} role="dialog" aria-label={apps[w.id]?.name ?? w.name ?? L.title} className={cn("animate-sheet-up pointer-events-auto flex flex-col overflow-hidden rounded-t-2xl border border-b-0 border-border bg-card shadow-float", w.id === SATHI && desk ? cn("h-[calc(100dvh-5.25rem)] max-w-[104rem]", heads.length ? "w-[calc(100vw-6.75rem)]" : "w-[calc(100vw-2rem)] lg:w-[calc(100vw-3rem)]") : w.id === SATHI ? "h-[min(44rem,calc(100dvh-5.25rem))] w-[27rem]" : "h-[min(31rem,calc(100dvh-6rem))] w-[22rem]")}>
                  {local(w.id) ? localChat(w.id, false) : thread(w.id, "window", {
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
          {heads.length > 0 && !sheetUp &&
            (wide ? (
              <HeadStack heads={heads} locale={locale} L={L} onOpen={(id) => openChat(id, true)} onClose={remove} onSeeAll={openList} />
            ) : heads.length === 1 ? (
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

/** The phone sheet. While the keyboard is up it is as tall as what is left of the screen, so the box to write in stays in view. */
function Sheet({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const fit = () => {
      const el = ref.current;
      if (!el) return;
      const keyboard = vv.scale < 1.05 && window.innerHeight - vv.height > 80;
      el.style.height = keyboard ? `${vv.height}px` : "";
      el.style.top = keyboard ? `${vv.offsetTop}px` : "";
      el.style.bottom = keyboard ? "auto" : "";
    };
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
    };
  }, []);
  return (
    <div ref={ref} role="dialog" aria-modal aria-label={label} className="animate-sheet-up fixed inset-0 z-[60] flex h-dvh flex-col overscroll-contain bg-card">
      {children}
    </div>
  );
}

/** The chat bubble's face: avatar (or an icon) and the unread badge. */
function Picture({ w, size, text = "text-base" }: { w: Win; size: string; text?: string }) {
  if (w.id === SATHI) return <DishaFace className={size} />;
  if (w.icon) return <span className={cn("grid place-items-center rounded-full bg-card text-foreground ring-1 ring-inset ring-border", size)}>{w.icon}</span>;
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
 * Phones: drag a chat bubble anywhere (it settles on the nearer side and remembers the spot for this tab),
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
    // Phones resize the window as the address bar slides: the bubble keeps its height above the bottom, so it stays still.
    let h = window.innerHeight;
    const on = () => {
      const by = window.innerHeight - h;
      h = window.innerHeight;
      setPos((p) => (p ? clampHead({ x: p.x, y: p.y + by }) : p));
    };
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

const CORNER = "bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-3 md:bottom-[var(--chat-bottom,1.5rem)] md:right-5";

/** One chat open as a bubble: drag, drop on the X to close, tap to open. */
function SingleHead({ w, locale, L, onOpen, onClose, onMoved }: { w: Win; locale: Locale; L: L; onOpen: () => void; onClose: () => void; onMoved: (moved: boolean) => void }) {
  const { pos, drag, overX, handlers } = useHeadDrag({ onTap: onOpen, onDrop: onClose, onMoved });
  const name = w.name ?? "…";
  const left = !!pos && pos.x < window.innerWidth / 2;
  return (
    <>
      {drag && <DropZone over={overX} />}
      <div className={cn("group fixed z-[47] flex items-center gap-2", !pos && CORNER, !drag && pos && "transition-[left] duration-200")} style={pos ? { left: pos.x, bottom: window.innerHeight - pos.y - HEAD } : undefined}>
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
      <div className={cn("fixed z-[47] flex gap-3", below ? "flex-col-reverse" : "flex-col", left ? "items-start" : "items-end", !pos && CORNER, !drag && pos && "transition-[left] duration-200")} style={pos ? { ...(left ? { left: pos.x } : { right: window.innerWidth - pos.x - HEAD }), ...(below ? { top: pos.y } : { bottom: window.innerHeight - pos.y - HEAD }) } : undefined}>
        {open && !drag && (
          <HeadList heads={heads} locale={locale} L={L} onDone={() => setOpen(false)} onOpen={onOpen} onClose={onClose} onCloseAll={onCloseAll} onSeeAll={onSeeAll} className={below ? (left ? "origin-top-left" : "origin-top-right") : left ? "origin-bottom-left" : "origin-bottom-right"} />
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

/** The chats in a bubble that holds several: open one, close one, all of them, or see every conversation. */
function HeadList({ heads, locale, L, onDone, onOpen, onClose, onCloseAll, onSeeAll, className }: { heads: Win[]; locale: Locale; L: L; onDone: () => void; onOpen: (id: string) => void; onClose: (id: string) => void; onCloseAll: () => void; onSeeAll: () => void; className?: string }) {
  return (
    <div role="dialog" aria-label={L.title} className={cn("animate-pop-in w-[min(19rem,calc(100vw-1.5rem))] overflow-hidden rounded-3xl bg-card shadow-float ring-1 ring-border", className)}>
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
                onDone();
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
            onDone();
            onSeeAll();
          }}
          className="flex-1 rounded-2xl px-3 py-2.5 text-sm font-semibold hover:bg-muted"
        >
          {L.openAll}
        </button>
        <button
          type="button"
          onClick={() => {
            onDone();
            onCloseAll();
          }}
          className="flex-1 rounded-2xl px-3 py-2.5 text-sm font-semibold text-danger hover:bg-muted"
        >
          {L.closeAll}
        </button>
      </div>
    </div>
  );
}

/** How many bubbles stand one above another on a computer; what is older shares the lowest one. */
const STACK = 5;

/**
 * Computers: up to five bubbles one above another, the oldest at the bottom, the newest on top. From the sixth the
 * oldest share the lowest place, with their number on it. They stay where they are: nothing to drag, × on hover closes one.
 */
function HeadStack({ heads, locale, L, onOpen, onClose, onSeeAll }: { heads: Win[]; locale: Locale; L: L; onOpen: (id: string) => void; onClose: (id: string) => void; onSeeAll: () => void }) {
  const [open, setOpen] = useState(false);
  const single = heads.length > STACK ? heads.slice(0, STACK - 1) : heads;
  const rest = heads.slice(single.length);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  const ring = "rounded-full shadow-float ring-2 ring-card transition-transform hover:scale-105 active:scale-95";
  return (
    <>
      {open && <button type="button" aria-hidden tabIndex={-1} className="fixed inset-0 z-[46] cursor-default" onClick={() => setOpen(false)} />}
      <ul data-head-stack className={cn("fixed z-[47] flex flex-col gap-2.5", CORNER)}>
        {single.map((w) => {
          const name = w.name ?? "…";
          return (
            <li key={w.id} data-head={w.id} className="group relative flex items-center">
              {w.preview ? (
                <button type="button" onClick={() => onOpen(w.id)} className="animate-pop-in absolute right-full mr-2 w-max max-w-[15rem] rounded-2xl rounded-br-md border border-border bg-card px-3 py-2 text-left text-sm shadow-float">
                  <span className="block truncate text-xs font-semibold">{name}</span>
                  <span className="line-clamp-2 text-muted-foreground">{w.preview}</span>
                </button>
              ) : (
                <span aria-hidden className="pointer-events-none absolute right-full mr-2 w-max max-w-[14rem] truncate rounded-xl bg-foreground px-3 py-1.5 text-sm font-medium text-background opacity-0 shadow-float transition group-hover:opacity-100">
                  {name}
                </span>
              )}
              <button key={w.nudge ?? 0} type="button" onClick={() => onOpen(w.id)} aria-label={w.unread ? `${name} (${formatNumber(w.unread, locale)})` : name} className={cn(ring, w.nudge ? "animate-nudge" : "animate-pop-in")}>
                <Face w={w} locale={locale} size="size-13" />
              </button>
              <button type="button" onClick={() => onClose(w.id)} aria-label={`${L.close}: ${name}`} className="absolute -right-1 -top-1 grid size-6 place-items-center rounded-full border border-border bg-card shadow-float opacity-0 transition hover:bg-muted focus:opacity-100 group-hover:opacity-100">
                <X className="size-3.5" />
              </button>
            </li>
          );
        })}
        {rest.length > 0 && (
          <li data-head-rest={rest.length} className="relative">
            {open && <HeadList heads={rest} locale={locale} L={L} onDone={() => setOpen(false)} onOpen={onOpen} onClose={onClose} onCloseAll={() => rest.forEach((w) => onClose(w.id))} onSeeAll={onSeeAll} className="absolute bottom-0 right-full mr-3 w-[19rem] origin-bottom-right" />}
            <button type="button" aria-expanded={open} aria-label={`${L.title} (${formatNumber(rest.length, locale)})`} onClick={() => setOpen((o) => !o)} className={cn(ring, "relative block animate-pop-in")}>
              <Face w={{ ...rest[0]!, unread: 0 }} locale={locale} size="size-13" />
              <span className="absolute inset-0 grid place-items-center rounded-full bg-black/55 text-base font-bold tabular-nums text-white">
                +{formatNumber(rest.length, locale)}
              </span>
              {rest.some((w) => w.unread) && <span aria-hidden className="absolute -right-0.5 -top-0.5 size-4 rounded-full bg-accent ring-2 ring-card" />}
            </button>
          </li>
        )}
      </ul>
    </>
  );
}

/** An empty box the page's app fills through a portal. */
function AppSlot({ id, onSlot }: { id: string; onSlot: (id: string, el: HTMLElement | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    onSlot(id, box.current);
    return () => onSlot(id, null);
  }, [id, onSlot]);
  return <div ref={box} className="flex h-full min-h-0 w-full flex-col" />;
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
