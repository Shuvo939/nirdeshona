"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { Flag, FolderPlus, Maximize2, MoreHorizontal, Pause, ThumbsDown, Volume2 } from "@/components/icons";
import { openReport } from "@/components/report/report-dialog";
import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";

import type { QuoteLabels, QuoteView } from "./quote-item";
import { useQuoteState } from "./quote-state";
import { sheetRow } from "./share-sheet";
import { SetPicker } from "./set-picker";
import { quoteLess, quoteSignal } from "./signals";
import { useListen } from "@/lib/voice/say";

// Opened by few: their code comes when they are asked for.
export const QuoteStudio = dynamic(() => import("./studio/studio").then((m) => m.QuoteStudio), { ssr: false });
const FullView = dynamic(() => import("./full-view").then((m) => m.FullView), { ssr: false });


/** Everything else that can be done with a quote, behind one button. */
export function QuoteMenu({ q, locale, labels: L, className, full }: { q: QuoteView; locale: Locale; labels: QuoteLabels; className: string; /** Already on the full screen. */ full?: boolean }) {
  const { user, status } = useAccount();
  const { save, loginHref, setFewer } = useQuoteState();
  const [view, setView] = useState<null | "menu" | "sets" | "full">(null);
  const { can: canListen, speaking, speak, stop } = useListen(q.locale);
  const close = () => setView(null);
  const guest = status === "ready" && !user;

  const item = (icon: ReactNode, label: string, onClick: () => void) => (
    <button type="button" onClick={onClick} className={sheetRow}>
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
            {canListen && item(speaking ? <Pause className="size-5" /> : <Volume2 className="size-5" />, speaking ? L.stop : L.listen, () => (speaking ? stop() : speak(`${q.text} ${q.author}`)))}
            {!full && item(<Maximize2 className="size-5" />, L.full.title, () => setView("full"))}
            <hr className="my-1.5 border-border" />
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
      {view === "full" && <FullView start={{ items: [q], at: 0 }} locale={locale} labels={L} onClose={close} />}
    </>
  );
}
