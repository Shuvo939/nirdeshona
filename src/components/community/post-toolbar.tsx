"use client";

import { Bookmark, BookmarkCheck, Copy, Flag, Hash, Link2, MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";

import { useAccount } from "@/components/account/account-provider";

import { bookmark } from "@/app/actions/community";
import { cn } from "@/lib/utils";

import { loadCommunity } from "./community-data";
import { toast } from "./toast";

export type PostToolbarLabels = {
  save: string;
  saved: string;
  postOptions: string;
  copyLink: string;
  copyText: string;
  linkCopied: string;
  textCopied: string;
  reportPost: string;
  postId: string;
};

/** Save + the post ⋯ menu (copy link, copy text, report or suggest a correction, post ID). */
export function PostToolbar({
  articleId,
  loginHref,
  reportHref,
  bodyId,
  labels,
}: {
  articleId: string;
  loginHref: string;
  reportHref: string;
  /** Element whose text "Copy text" copies. */
  bodyId: string;
  labels: PostToolbarLabels;
}) {
  const router = useRouter();
  const { status, user } = useAccount();
  const [saved, setSaved] = useState(false);
  const [open, setOpen] = useState(false);
  // The menu is fixed to the viewport (portal), so the hero's overflow can't clip it on any width.
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [, start] = useTransition();
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status !== "ready" || !user) return;
    let alive = true;
    loadCommunity(articleId).then((d) => alive && d && setSaved(d.reactions.saved));
    return () => {
      alive = false;
    };
  }, [articleId, status, user]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && !menu.current?.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const toggle = () => {
    const r = button.current?.getBoundingClientRect();
    if (r) {
      const width = Math.min(256, window.innerWidth - 16);
      setPos({ top: r.bottom + 8, left: Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8)) });
    }
    setOpen((v) => !v);
  };

  const onSave = () => {
    if (status === "ready" && !user) return router.push(loginHref);
    setSaved((v) => !v);
    start(async () => {
      const res = await bookmark(articleId);
      if (res.error === "unauthorized") return router.push(loginHref);
      if (typeof res.saved === "boolean") {
        setSaved(res.saved);
        loadCommunity(articleId, true);
      }
    });
  };

  const copy = async (text: string, done: string) => {
    setOpen(false);
    try {
      await navigator.clipboard.writeText(text);
      toast(done);
    } catch {
      /* clipboard blocked */
    }
  };

  const item = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-muted";

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        className={cn(
          "inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition",
          saved ? "border-accent bg-accent-soft text-warning" : "glass border-border hover:border-primary/40",
        )}
      >
        {saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
        {saved ? labels.saved : labels.save}
      </button>
      <div ref={wrap} className="relative">
        <button
          type="button"
          aria-label={labels.postOptions}
          aria-haspopup="menu"
          aria-expanded={open}
          ref={button}
          onClick={toggle}
          className="glass grid size-10 place-items-center rounded-full border border-border text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
        >
          <MoreHorizontal className="size-5" />
        </button>
        {open && pos && createPortal(
          <div
            ref={menu}
            role="menu"
            aria-label={labels.postOptions}
            style={{ top: pos.top, left: pos.left }}
            className="animate-menu-in fixed z-[70] w-[min(16rem,calc(100vw-1rem))] rounded-2xl border border-border bg-card p-1.5 shadow-float"
          >
            <button type="button" role="menuitem" className={item} onClick={() => copy(window.location.href.split("#")[0], labels.linkCopied)}>
              <Link2 className="size-4 text-muted-foreground" /> {labels.copyLink}
            </button>
            <button
              type="button"
              role="menuitem"
              className={item}
              onClick={() => copy(`${document.title}\n\n${document.getElementById(bodyId)?.innerText.trim() ?? ""}\n\n${window.location.href.split("#")[0]}`, labels.textCopied)}
            >
              <Copy className="size-4 text-muted-foreground" /> {labels.copyText}
            </button>
            <a role="menuitem" href={reportHref} className={cn(item, "hover:text-danger")}>
              <Flag className="size-4 text-muted-foreground" /> {labels.reportPost}
            </a>
            <button
              type="button"
              role="menuitem"
              className={cn(item, "border-t border-border text-xs text-muted-foreground")}
              onClick={() => copy(articleId, labels.textCopied)}
              title={articleId}
            >
              <Hash className="size-4" /> {labels.postId}: <span className="truncate font-mono">{articleId.slice(0, 8)}</span>
            </button>
          </div>,
          document.body,
        )}
      </div>
    </div>
  );
}
