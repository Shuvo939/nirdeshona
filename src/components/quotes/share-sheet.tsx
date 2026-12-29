"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { ImagePlus, Link2, MessageSquareQuote, Send, SquarePen } from "@/components/icons";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import { QUOTE_FOR_POST, quoteMarkdown } from "@/lib/quotes/embed";
import { captionOf } from "@/lib/quotes/look";
import { cn } from "@/lib/utils";

import { quoteHref, type QuoteLabels, type QuoteView } from "./quote-item";
import { useQuoteState } from "./quote-state";
import { quoteSignal } from "./signals";

export const sheetRow = "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] font-medium transition hover:bg-foreground/[0.05]";

/** The ways a quote leaves the page. First the one most people come for: its words as a caption. */
export function ShareSheet({ q, locale, labels: L, onPicture, onClose }: { q: QuoteView; locale: Locale; labels: QuoteLabels; onPicture: () => void; onClose: () => void }) {
  const { user, status } = useAccount();
  const { loginHref } = useQuoteState();
  const router = useRouter();
  const [canSend] = useState(() => typeof navigator !== "undefined" && !!navigator.share);
  const url = () => new URL(quoteHref(locale, q), window.location.origin).toString();
  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast(done);
    } catch {
      toast(L.error);
    }
  }
  const act = (icon: ReactNode, label: string, run: () => void, first?: boolean) => (
    <button type="button" onClick={() => (onClose(), run())} className={cn(sheetRow, first && "mb-1 min-h-14 bg-primary font-semibold text-primary-foreground hover:bg-primary hover:opacity-90")}>
      {icon} {label}
    </button>
  );
  return (
    <Overlay open onClose={onClose} side="bottom" z={90} title={L.share} closeLabel={L.close} bodyClassName="p-3" className="lg:w-[26rem]">
      <div className="flex flex-col" data-quote-share>
        {act(<MessageSquareQuote className="size-5" />, L.shareAs.caption, () => (quoteSignal("copy", q), void copy(captionOf(q), L.shareAs.captionDone)), true)}
        {act(<ImagePlus className="size-5" />, L.picture.title, onPicture)}
        {canSend && act(<Send className="size-5" />, L.shareAs.app, () => (quoteSignal("share", q), void navigator.share({ text: captionOf(q), url: url() }).catch(() => undefined)))}
        {act(<Link2 className="size-5" />, L.copyLink, () => (quoteSignal("share", q), void copy(url(), L.linkCopied)))}
        {act(<SquarePen className="size-5" />, L.embed.write, () => {
          if (status === "ready" && !user) return openLogin(loginHref);
          sessionStorage.setItem(QUOTE_FOR_POST, quoteMarkdown(locale, q));
          router.push(`/${locale}/community?post=1`);
        })}
      </div>
    </Overlay>
  );
}
