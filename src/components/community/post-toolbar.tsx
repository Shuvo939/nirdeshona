"use client";

import { Bookmark, BookmarkCheck, Copy, FileDown, Flag, History, Link2, MoreVertical, PencilLine, Share2 } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";

import { useAccount } from "@/components/account/account-provider";

import { bookmark } from "@/app/actions/community";
import { ArticlePdf, type ArticlePdfData } from "@/components/pdf/article-pdf";
import { PdfDocument } from "@/components/pdf/pdf";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { loadCommunity } from "./community-data";
import { toast } from "./toast";
import { openLogin } from "@/components/auth/login-dialog";
import { openReport } from "@/components/report/report-dialog";

export type PostToolbarLabels = {
  save: string;
  saved: string;
  postOptions: string;
  copyLink: string;
  copyText: string;
  linkCopied: string;
  textCopied: string;
  reportPost: string;
  suggestEdit: string;
  printPost: string;
  shareAction: string;
};

/** Save + the post ⋮ menu (share, copy link, copy text, print, suggest a correction, report). */
export function PostToolbar({
  articleId,
  loginHref,
  suggestHref,
  bodyId,
  labels,
  pdf,
  updated,
}: {
  /** "Updated: <date>", shown at the top of the ⋮ menu when the post was edited after publishing. */
  updated?: { label: string; date: string; iso: string } | null;
  articleId: string;
  loginHref: string;
  /** Contact form, prefilled for a correction. */
  suggestHref: string;
  /** Element whose text "Copy text" copies. */
  bodyId: string;
  labels: PostToolbarLabels;
  /** Article PDF preset data (components/pdf/article-pdf). */
  pdf?: { data: ArticlePdfData; labels: Dict["pdf"] };
}) {
  const [pdfOpen, setPdfOpen] = useState(false);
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
    if (status === "ready" && !user) return openLogin(loginHref);
    setSaved((v) => !v);
    start(async () => {
      const res = await bookmark(articleId);
      if (res.error === "unauthorized") return openLogin(loginHref);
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

  const share = async () => {
    setOpen(false);
    const url = window.location.href.split("#")[0];
    if (navigator.share) {
      await navigator.share({ title: document.title, url }).catch(() => {});
    } else await copy(url, labels.linkCopied);
  };

  return (
    <div className="-mr-2 flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition hover:bg-muted",
          saved ? "text-foreground" : "text-muted-foreground hover:text-foreground",
        )}
      >
        {saved ? <BookmarkCheck className="size-[18px] fill-current" /> : <Bookmark className="size-[18px]" />}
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
          className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <MoreVertical className="size-5" />
        </button>
        {open &&
          pos &&
          createPortal(
            <div
              ref={menu}
              role="menu"
              aria-label={labels.postOptions}
              style={{ top: pos.top, left: pos.left }}
              className="animate-menu-in fixed z-[70] w-[min(16rem,calc(100vw-1rem))] rounded-2xl border border-border bg-card p-1.5 shadow-float"
            >
              {updated && (
                <>
                  <p className="flex items-center gap-2.5 px-3 py-2 text-xs text-muted-foreground" data-updated>
                    <History className="size-4" />
                    <span>
                      {updated.label}: <time dateTime={updated.iso}>{updated.date}</time>
                    </span>
                  </p>
                  <div className="my-1 h-px bg-border" />
                </>
              )}
              <button type="button" role="menuitem" className={item} onClick={share}>
                <Share2 className="size-4 text-muted-foreground" /> {labels.shareAction}
              </button>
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
              <button type="button" role="menuitem" className={item} onClick={() => (setOpen(false), pdf ? setPdfOpen(true) : window.print())}>
                <FileDown className="size-4 text-muted-foreground" /> {labels.printPost}
              </button>
              <div className="my-1 h-px bg-border" />
              <a role="menuitem" href={suggestHref} className={item}>
                <PencilLine className="size-4 text-muted-foreground" /> {labels.suggestEdit}
              </a>
              <button
                type="button"
                role="menuitem"
                className={cn(item, "text-danger hover:bg-danger-soft")}
                onClick={() => {
                  setOpen(false);
                  if (status === "ready" && !user) return openLogin(loginHref);
                  openReport({ type: "article", id: articleId });
                }}
              >
                <Flag className="size-4" /> {labels.reportPost}
              </button>
            </div>,
            document.body,
          )}
      </div>
      {pdf && pdfOpen && (
        <PdfDocument filename={`${pdf.data.title} - ${pdf.data.kicker}`} onDone={() => setPdfOpen(false)}>
          <ArticlePdf data={pdf.data} bodyId={bodyId} L={pdf.labels} />
        </PdfDocument>
      )}
    </div>
  );
}
