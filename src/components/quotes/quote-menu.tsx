"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { Copy, Flag, FolderPlus, Image as ImageIcon, Link2, Maximize2, MoreHorizontal, Pause, SquarePen, ThumbsDown, Volume2 } from "@/components/icons";
import { openReport } from "@/components/report/report-dialog";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import { QUOTE_FOR_POST, quoteMarkdown } from "@/lib/quotes/embed";

import { quoteHref, type QuoteLabels, type QuoteView } from "./quote-item";
import { useQuoteState } from "./quote-state";
import { SetPicker } from "./set-picker";
import { quoteLess, quoteSignal } from "./signals";
import { useListen } from "./use-listen";

// Opened by few: their code comes when they are asked for.
const PictureMaker = dynamic(() => import("./picture-maker").then((m) => m.PictureMaker), { ssr: false });
const FullView = dynamic(() => import("./full-view").then((m) => m.FullView), { ssr: false });

const row = "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] font-medium transition hover:bg-foreground/[0.05]";

/** Everything else that can be done with a quote, behind one button. */
export function QuoteMenu({ q, locale, labels: L, className, full }: { q: QuoteView; locale: Locale; labels: QuoteLabels; className: string; /** Already on the full screen. */ full?: boolean }) {
  const { user, status } = useAccount();
  const { save, loginHref, setFewer } = useQuoteState();
  const [view, setView] = useState<null | "menu" | "sets" | "picture" | "full">(null);
  const { can: canListen, speaking, speak, stop } = useListen(q.locale);
  const router = useRouter();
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
  const item = (icon: ReactNode, label: string, onClick: () => void) => (
    <button type="button" onClick={onClick} className={row}>
      {icon} {label}
    </button>
  );

  return (
    <>
      <button type="button" onClick={() => setView("menu")} aria-haspopup="dialog" aria-label={L.more} title={L.more} className={className}>
        <MoreHorizontal className="size-5" />
      </button>
      <Overlay open={view === "menu" || view === "sets"} onClose={close} side="bottom" z={90} title={view === "sets" ? L.sets.put : <span lang={q.locale}>{q.author}</span>} closeLabel={L.close} bodyClassName="p-3" className="lg:w-[26rem]">
        {view === "sets" ? (
          <SetPicker quoteId={q.id} locale={locale} labels={L} onSaved={() => (quoteSignal("save", q), save(q.id, true))} />
        ) : (
          <div className="flex flex-col" data-quote-menu>
            {item(<FolderPlus className="size-5" />, L.sets.put, () => {
              if (!guest) return setView("sets");
              close();
              openLogin(loginHref);
            })}
            {item(<Copy className="size-5" />, L.copyText, () => (quoteSignal("copy", q), void copy(`“${q.text}” — ${q.author}`, L.copied)))}
            {item(<Link2 className="size-5" />, L.copyLink, () => void copy(new URL(quoteHref(locale, q), window.location.origin).toString(), L.linkCopied))}
            {item(<ImageIcon className="size-5" />, L.picture.title, () => setView("picture"))}
            {canListen && item(speaking ? <Pause className="size-5" /> : <Volume2 className="size-5" />, speaking ? L.stop : L.listen, () => (speaking ? stop() : speak(`${q.text} ${q.author}`)))}
            {!full && item(<Maximize2 className="size-5" />, L.full.title, () => setView("full"))}
            {item(<SquarePen className="size-5" />, L.embed.write, () => {
              close();
              if (guest) return openLogin(loginHref);
              sessionStorage.setItem(QUOTE_FOR_POST, quoteMarkdown(locale, q));
              router.push(`/${locale}/community?post=1`);
            })}
            {!q.quiet && !full && item(<ThumbsDown className="size-5" />, L.less, () => {
              close();
              quoteLess(q, true);
              setFewer(q.id, true);
            })}
            {item(<Flag className="size-5" />, L.report, () => {
              close();
              openReport({ type: "quote", id: q.id, signedIn: guest ? false : undefined });
            })}
          </div>
        )}
      </Overlay>
      {view === "picture" && <PictureMaker q={q} labels={L} onClose={close} />}
      {view === "full" && <FullView start={{ items: [q], at: 0 }} locale={locale} labels={L} onClose={close} />}
    </>
  );
}
