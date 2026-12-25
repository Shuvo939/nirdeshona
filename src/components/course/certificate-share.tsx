"use client";

import { Check, Copy, Share2 } from "@/components/icons";
import { useState } from "react";

const Svg = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
    <path d={d} />
  </svg>
);
const LINKEDIN = "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.5h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1v5.46h-4v-4.84c0-1.15-.02-2.64-1.6-2.64-1.62 0-1.86 1.26-1.86 2.56v4.92h-4v-11Z";
const FACEBOOK = "M14 8.5V6.8c0-.8.5-1.3 1.4-1.3H17V2.2C16.6 2.1 15.4 2 14.1 2 11.3 2 9.6 3.6 9.6 6.6v1.9H6.8V12h2.8v10H14V12h2.9l.5-3.5H14Z";
const X = "M17.75 3h3.07l-6.71 7.67L22 21h-6.18l-4.84-6.33L5.44 21H2.37l7.18-8.2L2 3h6.33l4.38 5.79L17.75 3Zm-1.08 16.2h1.7L7.4 4.73H5.58L16.67 19.2Z";
const WHATSAPP = "M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.1c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1a17 17 0 0 1-1.8-.7 13.8 13.8 0 0 1-5.3-4.7c-.4-.6-1-1.7-1-3.2 0-1.6.8-2.3 1.1-2.6.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.2 1.4 2.5 1.5.3.2.5.1.7-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.6.3.1.2.1.8-.1 1.5Z";

/**
 * Share a certificate in one row: Share (the phone's share sheet, or a small menu with Facebook,
 * X, WhatsApp and a LinkedIn post where there is none), Copy link, and Add to LinkedIn.
 */
export function CertificateShare({ url, title, linkedInAdd }: { url: string; title: string; linkedInAdd: string }) {
  const [copied, setCopied] = useState(false);
  const [menu, setMenu] = useState(false);
  const text = `I earned my certificate for "${title}" on Nirdeshona.`;
  const q = encodeURIComponent;
  const btn = "inline-flex h-11 min-w-0 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold transition";
  const plain = `${btn} bg-muted hover:bg-foreground/10`;
  const item = "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted";
  const share = () => {
    if (typeof navigator.share === "function") void navigator.share({ title, text, url }).catch(() => {});
    else setMenu((v) => !v);
  };
  return (
    <div className="relative grid grid-cols-3 gap-2">
      <button type="button" onClick={share} aria-expanded={menu} className={plain}>
        <Share2 className="size-4 shrink-0" /> <span className="truncate">Share</span>
      </button>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }}
        className={plain}
      >
        {copied ? <Check className="size-4 shrink-0 text-success" /> : <Copy className="size-4 shrink-0" />} <span className="truncate">{copied ? "Copied" : "Copy link"}</span>
      </button>
      <a href={linkedInAdd} target="_blank" rel="noopener noreferrer" className={`${btn} bg-foreground text-background hover:bg-foreground/90`}>
        <Svg d={LINKEDIN} /> <span className="truncate">Add to LinkedIn</span>
      </a>
      {menu && (
        <div role="menu" className="absolute left-0 top-full z-20 mt-2 flex w-56 flex-col rounded-2xl bg-card p-1.5 shadow-lg ring-1 ring-border">
          <a role="menuitem" href={`https://www.facebook.com/sharer/sharer.php?u=${q(url)}`} target="_blank" rel="noopener noreferrer" className={item}>
            <Svg d={FACEBOOK} /> Facebook
          </a>
          <a role="menuitem" href={`https://twitter.com/intent/tweet?text=${q(text)}&url=${q(url)}`} target="_blank" rel="noopener noreferrer" className={item}>
            <Svg d={X} /> X
          </a>
          <a role="menuitem" href={`https://wa.me/?text=${q(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer" className={item}>
            <Svg d={WHATSAPP} /> WhatsApp
          </a>
          <a role="menuitem" href={`https://www.linkedin.com/sharing/share-offsite/?url=${q(url)}`} target="_blank" rel="noopener noreferrer" className={item}>
            <Svg d={LINKEDIN} /> LinkedIn post
          </a>
        </div>
      )}
    </div>
  );
}
