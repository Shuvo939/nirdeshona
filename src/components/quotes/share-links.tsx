"use client";

import { Link2 } from "@/components/icons";

import { toast } from "@/components/community/toast";

/** Share to Facebook, WhatsApp and X, or copy the link. Plain links: no third-party scripts. */
export function ShareLinks({ url, text, labels }: { url: string; text: string; labels: { copyLink: string; linkCopied: string } }) {
  const u = encodeURIComponent(url);
  const tx = encodeURIComponent(text);
  const item = "grid size-9 place-items-center rounded-full border border-border text-foreground/75 transition hover:bg-foreground/[0.05] hover:text-foreground";
  return (
    <div className="flex items-center gap-1.5">
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook" className={item}>
        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
          <path d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9h3l.5-4h-3.5V8.8c0-.5.3-.8.5-.8z" />
        </svg>
      </a>
      <a href={`https://wa.me/?text=${tx}%20${u}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp" className={item}>
        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s1 2.6 1.1 2.7c.1.2 1.9 2.9 4.6 4 1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.2z" />
        </svg>
      </a>
      <a href={`https://x.com/intent/post?text=${tx}&url=${u}`} target="_blank" rel="noopener noreferrer" aria-label="X" title="X" className={item}>
        <svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor" aria-hidden>
          <path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z" />
        </svg>
      </a>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            toast(labels.linkCopied);
          } catch {
            /* clipboard blocked */
          }
        }}
        aria-label={labels.copyLink}
        title={labels.copyLink}
        className={item}
      >
        <Link2 className="size-4" />
      </button>
    </div>
  );
}
