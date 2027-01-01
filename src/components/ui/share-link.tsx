"use client";

import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import { Check, Copy, Mail, Share2 } from "@/components/icons";
import { FacebookIcon, WhatsappIcon } from "@/components/ui/brand-icons";
import { Overlay } from "@/components/ui/sheet";
import { loadQr } from "@/lib/browser/libs";
import type { Locale } from "@/lib/i18n/config";

const T = {
  bn: { title: "বন্ধুকে পাঠাও", copy: "লিংক কপি", copied: "কপি হয়েছে", mail: "ই-মেইল", more: "অন্য অ্যাপ", link: "লিংক", qr: "পাশের বন্ধু ফোনের ক্যামেরায় এটি স্ক্যান করলেই খুলবে।", close: "বন্ধ করো" },
  en: { title: "Send to a friend", copy: "Copy link", copied: "Copied", mail: "E-mail", more: "Other apps", link: "Link", qr: "A friend beside you can scan this with a phone's camera.", close: "Close" },
};
export type ShareLink = { url: string; /** What it is, in the message before the link. */ text: string; /** One line in the window. */ note?: string };

/** Sends a link: the phone's own share sheet, else a window with the usual ways. */
export function shareLink(s: ShareLink, locale: Locale) {
  const url = new URL(s.url, location.href).href;
  if (typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches) return void navigator.share({ text: s.text, url }).catch((e: Error) => e.name !== "AbortError" && open({ ...s, url }, locale));
  open({ ...s, url }, locale);
}
function open(s: ShareLink, locale: Locale) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  // After the layer let go of the page.
  const close = () => (root.render(null), setTimeout(() => (root.unmount(), host.remove()), 0));
  root.render(<ShareWindow {...s} onClose={close} locale={locale} />);
}

function ShareWindow({ url, text, note, onClose, locale }: ShareLink & { onClose: () => void; locale: Locale }) {
  const t = T[locale];
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    let on = true;
    void loadQr()
      .then((q) => q.toDataURL(url, { margin: 1, width: 320, errorCorrectionLevel: "L" }))
      .then((src) => on && setQr(src))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [url]);
  const both = encodeURIComponent(`${text}\n${url}`);
  const copy = () =>
    void navigator.clipboard.writeText(url).then(
      () => setCopied(true),
      () => {},
    );
  const way = "flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl bg-muted px-1 text-center text-[13px] font-semibold transition hover:bg-foreground/10 active:scale-95 [&_svg]:size-6";
  return (
    <Overlay open onClose={onClose} side="center" title={t.title} closeLabel={t.close} z={95}>
      <div className="flex flex-col gap-4 p-4 sm:p-5" data-share>
        <div>
          <p className="font-bold leading-snug">{text}</p>
          {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-border p-1.5 pl-3">
          <input readOnly value={url} aria-label={t.link} onFocus={(e) => e.target.select()} className="h-10 min-w-0 flex-1 truncate bg-transparent text-sm outline-none" />
          <button type="button" onClick={copy} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-foreground px-3.5 text-sm font-semibold text-background transition active:scale-95">
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />} <span aria-live="polite">{copied ? t.copied : t.copy}</span>
          </button>
        </div>
        <div className="grid auto-cols-fr grid-flow-col gap-2">
          <a href={`https://wa.me/?text=${both}`} target="_blank" rel="noopener noreferrer" className={way}><WhatsappIcon /> WhatsApp</a>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" className={way}><FacebookIcon /> Facebook</a>
          <a href={`mailto:?subject=${encodeURIComponent(text)}&body=${both}`} className={way}><Mail /> {t.mail}</a>
          {typeof navigator.share === "function" && <button type="button" onClick={() => void navigator.share({ text, url }).catch(() => {})} className={way}><Share2 /> {t.more}</button>}
        </div>
        {qr && (
          <div className="flex items-center gap-4 rounded-2xl border border-border p-3 max-sm:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- drawn here, nothing to fetch */}
            <img src={qr} alt="" className="size-28 shrink-0 rounded-xl bg-white" />
            <p className="text-sm leading-relaxed">{t.qr}</p>
          </div>
        )}
      </div>
    </Overlay>
  );
}
