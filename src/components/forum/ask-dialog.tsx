"use client";

import { LogIn } from "lucide-react";
import { useEffect, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import type { Dict } from "@/lib/i18n/dict";

import { AskForm } from "./ask-form";

const OPEN = "nd:ask";
let mounted = 0;

/**
 * "Ask a question" as a full-screen window over the page you are on (community feed, the + menu)
 * instead of a separate page. The page /community/questions/ask stays for links and no-JS.
 * Returns false when no dialog is on this page, so callers can follow the link instead.
 */
export function openAsk(title = ""): boolean {
  if (!mounted) return false;
  window.dispatchEvent(new CustomEvent(OPEN, { detail: { title } }));
  return true;
}

export function AskDialog({ locale, L, loginLabel }: { locale: string; L: Dict["qa"]; loginLabel: string }) {
  const [open, setOpen] = useState<{ title: string } | null>(null);
  const { user, status } = useAccount();
  useEffect(() => {
    mounted++;
    const on = (e: Event) => setOpen({ title: (e as CustomEvent<{ title: string }>).detail?.title ?? "" });
    window.addEventListener(OPEN, on);
    return () => {
      mounted--;
      window.removeEventListener(OPEN, on);
    };
  }, []);
  const here = typeof window === "undefined" ? "" : location.pathname;
  return (
    <Overlay open={!!open} onClose={() => setOpen(null)} side="full" title={L.askTitle} closeLabel={L.cancel} z={90}>
      {status === "ready" && !user ? (
        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
          <p className="text-muted-foreground">{L.loginToAsk}</p>
          <Link href={`/${locale}/login?next=${encodeURIComponent(here)}`} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 font-semibold text-background">
            <LogIn className="size-4" /> {loginLabel}
          </Link>
        </div>
      ) : (
        open && <AskForm bare locale={locale} L={L} initialTitle={open.title} onDone={() => setOpen(null)} />
      )}
    </Overlay>
  );
}

/** A link to the ask page that opens the full-screen window when the page has one. */
export function AskLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        if (openAsk()) e.preventDefault();
      }}
    >
      {children}
    </Link>
  );
}
