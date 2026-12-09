"use client";

import { Loader2, Maximize2, Minus, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { useLiveEvent } from "@/components/live/live-provider";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { ChatList, type ChatItem } from "./chat-list";
import { ChatThread, type ThreadData } from "./chat-thread";

/*
 * Messenger-style chat popup, on every page:
 *  - computers: the header icon opens a conversation list under it; a conversation opens as a
 *    window docked at the bottom right (two at most; minimise to a bar). A new message while
 *    browsing pops up as a minimised bar.
 *  - phones: the "Messages" tab of the bottom bar opens a full-screen sheet (list → conversation);
 *    the phone's back button steps back through it.
 * /messages stays as the full page (and the target of push notifications); there the popup steps aside.
 * Data comes from /api/messages (list) and /api/messages/<id>?full=1 (one conversation).
 */

type L = Dict["messages"];
type Win = { id: string; min: boolean; name?: string; image?: string | null; unread?: boolean };
type Ctx = { openList: () => void; toggleList: () => void; openChat: (id: string) => void; listOpen: boolean; onPage: boolean };

const ChatCtx = createContext<Ctx | null>(null);
export const useChat = () => useContext(ChatCtx);

const MAX_WINDOWS = 2;
const WIDE = "(min-width: 768px)";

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
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const onPage = pathname.startsWith(`/${locale}/messages`);
  const wide = useWide();
  const [listOpen, setListOpen] = useState(false);
  const [items, setItems] = useState<ChatItem[] | null>(null);
  const [wins, setWins] = useState<Win[]>([]);
  const [sheetChat, setSheetChat] = useState<string | null>(null);
  const [threads, setThreads] = useState<Record<string, ThreadData | "error">>({});
  const [depth, setDepth] = useState(0); // history entries the phone sheet has pushed

  const loadList = useCallback(async () => {
    const res = await fetch("/api/messages", { cache: "no-store" }).catch(() => null);
    if (res?.ok) setItems(((await res.json()) as { items: ChatItem[] }).items);
  }, []);

  const loadThread = useCallback(
    async (id: string) => {
      const res = await fetch(`/api/messages/${id}?full=1&lang=${locale}`, { cache: "no-store" }).catch(() => null);
      const data = res?.ok ? ((await res.json()) as ThreadData) : "error";
      setThreads((t) => ({ ...t, [id]: data }));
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
      setDepth((d) => Math.max(0, d - 1));
      if (sheetChat) setSheetChat(null);
      else setListOpen(false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [depth, sheetChat]);
  const back = () => (depth > 0 ? window.history.back() : (setSheetChat(null), setListOpen(false)));

  // Moving to another page closes the list and the phone sheet (desktop windows stay, like Messenger).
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

  const openList = () => {
    if (onPage) return router.push(`/${locale}/messages`);
    setListOpen(true);
    void loadList();
    if (!wide) push();
  };

  const openChat = (id: string) => {
    if (onPage) return router.push(`/${locale}/messages/${id}`);
    void loadThread(id);
    if (wide) {
      setListOpen(false);
      setWins((w) => [{ id, min: false }, ...w.filter((x) => x.id !== id)].slice(0, MAX_WINDOWS));
    } else {
      if (!listOpen) {
        void loadList();
        push(2);
      } else push();
      setListOpen(true);
      setSheetChat(id);
    }
  };

  const toggleList = () => (listOpen ? (wide ? setListOpen(false) : back()) : openList());

  // A new message while browsing on a computer pops up as a minimised bar.
  useLiveEvent((e) => {
    if (e.t !== "msg" || !wide || onPage || !user) return;
    const c = String(e.c);
    const from = e.from as { name?: string; image?: string | null } | undefined;
    setWins((w) => {
      const has = w.find((x) => x.id === c);
      if (has) return w.map((x) => (x.id === c && x.min ? { ...x, unread: true } : x));
      return [{ id: c, min: true, name: from?.name, image: from?.image ?? null, unread: true }, ...w].slice(0, MAX_WINDOWS);
    });
    if (listOpen) void loadList();
  });

  const refreshAll = (id?: string) => {
    void loadList();
    if (id) void loadThread(id);
  };

  const ctx: Ctx = { openList, toggleList, openChat, listOpen, onPage };
  const thread = (id: string, variant: "sheet" | "window", extra: { onBack?: () => void; onClose?: () => void; actions?: ReactNode }) => (
    <ThreadSlot key={id} th={threads[id]} id={id} locale={locale} L={L} variant={variant} onChanged={() => refreshAll(id)} {...extra} />
  );
  const iconBtn = "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";

  return (
    <ChatCtx.Provider value={ctx}>
      {children}
      {user && !onPage && (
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
                    onOpen={openChat}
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
          {listOpen && !wide && (
            <div role="dialog" aria-modal aria-label={L.title} className="fixed inset-0 z-[60] flex h-dvh flex-col bg-card">
              {sheetChat ? (
                thread(sheetChat, "sheet", { onBack: back, onClose: back })
              ) : items ? (
                <ChatList
                  initial={items}
                  locale={locale}
                  L={L}
                  activeId={null}
                  onOpen={openChat}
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

          {/* Computers: docked conversation windows */}
          {wide && wins.length > 0 && (
            <div className="pointer-events-none fixed bottom-0 right-4 z-[45] flex flex-row-reverse items-end gap-3 lg:right-6">
              {wins.map((w) => {
                const th = threads[w.id];
                const name = th && th !== "error" ? th.other.name : (w.name ?? "…");
                const image = th && th !== "error" ? th.other.image : (w.image ?? null);
                const close = () => setWins((v) => v.filter((x) => x.id !== w.id));
                if (w.min)
                  return (
                    <div key={w.id} className="pointer-events-auto flex h-12 w-64 items-center gap-1 rounded-t-2xl border border-b-0 border-border bg-card pl-2 shadow-float">
                      <button
                        type="button"
                        onClick={() => {
                          if (!threads[w.id]) void loadThread(w.id);
                          else if (w.unread) void loadThread(w.id);
                          setWins((v) => v.map((x) => (x.id === w.id ? { ...x, min: false, unread: false } : x)));
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <UserAvatar name={name} image={image} className="size-8 text-xs" />
                        <span className={cn("truncate text-sm", w.unread ? "font-bold" : "font-semibold")}>{name}</span>
                        {w.unread && <span className="size-2.5 shrink-0 rounded-full bg-accent" />}
                      </button>
                      <button type="button" onClick={close} aria-label={L.close} className={iconBtn}>
                        <X className="size-4" />
                      </button>
                    </div>
                  );
                return (
                  <div key={w.id} className="pointer-events-auto flex h-[min(31rem,calc(100dvh-6rem))] w-[22rem] flex-col overflow-hidden rounded-t-2xl border border-b-0 border-border bg-card shadow-float">
                    {thread(w.id, "window", {
                      onClose: close,
                      actions: (
                        <>
                          <button type="button" onClick={() => setWins((v) => v.map((x) => (x.id === w.id ? { ...x, min: true } : x)))} aria-label={L.minimize} className={iconBtn}>
                            <Minus className="size-4" />
                          </button>
                          <button type="button" onClick={close} aria-label={L.close} className={iconBtn}>
                            <X className="size-4" />
                          </button>
                        </>
                      ),
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </ChatCtx.Provider>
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
