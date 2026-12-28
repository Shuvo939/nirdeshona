"use client";

import { useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { Copy, Download, Flag, FolderPlus, Link2, Loader2, MoreHorizontal } from "@/components/icons";
import { openReport } from "@/components/report/report-dialog";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";

import { quoteHref, type QuoteLabels, type QuoteView } from "./quote-item";
import { downloadBlob, quoteImage } from "./quote-image";
import { useQuoteState } from "./quote-state";
import { SetPicker } from "./set-picker";

const row = "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] font-medium transition hover:bg-foreground/[0.05] disabled:opacity-60";

/** Everything else that can be done with a quote, behind one button. */
export function QuoteMenu({ q, locale, labels: L, className }: { q: QuoteView; locale: Locale; labels: QuoteLabels; className: string }) {
  const { user, status } = useAccount();
  const { save, loginHref } = useQuoteState();
  const [view, setView] = useState<null | "menu" | "sets">(null);
  const [making, setMaking] = useState(false);
  const close = () => setView(null);
  const guest = status === "ready" && !user;

  async function copy(text: string, done: string) {
    close();
    try {
      await navigator.clipboard.writeText(text);
      toast(done);
    } catch {
      /* clipboard blocked */
    }
  }
  async function image() {
    setMaking(true);
    try {
      const dark = document.documentElement.classList.contains("dark");
      const blob = await quoteImage(q, { name: locale === "en" ? "Nirdeshona" : "নির্দেশনা", url: "nirdeshona.com" }, dark, q.sourceState === "unsure" ? L.unsure : null);
      if (blob) downloadBlob(blob, `nirdeshona-quote-${q.id.slice(0, 8)}.png`);
      close();
    } finally {
      setMaking(false);
    }
  }
  const item = (icon: ReactNode, label: string, onClick: () => void, disabled?: boolean) => (
    <button type="button" onClick={onClick} disabled={disabled} className={row}>
      {icon} {label}
    </button>
  );

  return (
    <>
      <button type="button" onClick={() => setView("menu")} aria-haspopup="dialog" aria-label={L.more} title={L.more} className={className}>
        <MoreHorizontal className="size-5" />
      </button>
      <Overlay open={view !== null} onClose={close} side="bottom" z={90} title={view === "sets" ? L.sets.put : <span lang={q.locale}>{q.author}</span>} closeLabel={L.close} bodyClassName="p-3" className="lg:w-[26rem]">
        {view === "sets" ? (
          <SetPicker quoteId={q.id} locale={locale} labels={L} onSaved={() => save(q.id, true)} />
        ) : (
          <div className="flex flex-col" data-quote-menu>
            {item(<FolderPlus className="size-5" />, L.sets.put, () => {
              if (!guest) return setView("sets");
              close();
              openLogin(loginHref);
            })}
            {item(<Copy className="size-5" />, L.copyText, () => void copy(`“${q.text}” — ${q.author}`, L.copied))}
            {item(<Link2 className="size-5" />, L.copyLink, () => void copy(new URL(quoteHref(locale, q), window.location.origin).toString(), L.linkCopied))}
            {item(making ? <Loader2 className="size-5 animate-spin" /> : <Download className="size-5" />, making ? L.making : L.image, () => void image(), making)}
            {item(<Flag className="size-5" />, L.report, () => {
              close();
              openReport({ type: "quote", id: q.id, signedIn: guest ? false : undefined });
            })}
          </div>
        )}
      </Overlay>
    </>
  );
}
