"use client";

import { LogIn, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Overlay } from "@/components/ui/sheet";
import type { Dict } from "@/lib/i18n/dict";

import { AuthForm } from "./auth-form";

const OPEN_EVENT = "nd:login";
const AUTH_PAGES = /^\/(bn|en)\/(login|signup|forgot-password|reset-password|verify-login)(\/|$)/;
const LOGIN_LINK = /^\/(bn|en)\/login\/?$/;

/**
 * Ask the reader to log in without leaving the page. `href` is a login link (its ?next= is kept)
 * or a path to return to; by default the current page.
 */
export function openLogin(href?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: href }));
}

function nextFrom(href: string | undefined): string {
  const here = window.location.pathname + window.location.search + window.location.hash;
  if (!href) return here;
  const u = new URL(href, window.location.href);
  if (u.origin !== window.location.origin) return here;
  if (LOGIN_LINK.test(u.pathname)) return u.searchParams.get("next") || here;
  return u.pathname + u.search + u.hash;
}

const wide = (cb: () => void) => {
  const m = window.matchMedia("(min-width: 640px)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

type Config = { google: boolean; googleClientId: string | null };

/**
 * The "Log in to continue" popup: a bottom sheet on phones, a centred card on larger screens.
 * Opens from openLogin() and from any click on a plain link to /bn/login or /en/login (sign-up and
 * reset links still go to their pages). Mounted once in the layout.
 */
export function LoginDialog({ locale, t }: { locale: string; t: Dict["auth"] }) {
  const pathname = usePathname() ?? "";
  const [next, setNext] = useState<string | null>(null);
  const [config, setConfig] = useState<Config | null>(null);
  const isWide = useSyncExternalStore(
    wide,
    () => window.matchMedia("(min-width: 640px)").matches,
    () => false,
  );
  const close = useCallback(() => setNext(null), []);

  const asked = useRef(false);

  const open = useCallback((href?: string) => {
    setNext(nextFrom(href));
    if (asked.current) return;
    asked.current = true;
    fetch("/api/login-config", { cache: "no-store" })
      .then((r) => r.json() as Promise<Config>)
      .then(setConfig)
      .catch(() => setConfig({ google: false, googleClientId: null }));
  }, []);

  useEffect(() => {
    const onEvent = (e: Event) => open((e as CustomEvent<string | undefined>).detail);
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("data-no-login-dialog")) return;
      const u = new URL(a.href, window.location.href);
      if (u.origin !== window.location.origin || !LOGIN_LINK.test(u.pathname)) return;
      if (AUTH_PAGES.test(window.location.pathname)) return; // on the auth pages themselves, just navigate
      e.preventDefault(); // next/link skips navigation; the link's own onClick (e.g. closing a menu) still runs
      open(a.href);
    };
    window.addEventListener(OPEN_EVENT, onEvent);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener(OPEN_EVENT, onEvent);
      document.removeEventListener("click", onClick, true);
    };
  }, [open]);

  // Following a link inside (sign up, forgot password) or any navigation closes it.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- close on route change
    setNext(null);
  }, [pathname]);

  return (
    <Overlay open={next !== null} onClose={close} side={isWide ? "center" : "bottom"} closeLabel={t.close} z={80} className="sm:max-w-[26rem]">
      <div className="relative px-5 pb-6 pt-4 sm:p-7">
        <button
          type="button"
          onClick={close}
          aria-label={t.close}
          className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="size-5" />
        </button>
        <div className="mb-5 flex items-center gap-3 pr-8">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
            <LogIn className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold leading-tight">{t.continueTitle}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{t.continueText}</p>
          </div>
        </div>
        {next !== null &&
          (config ? (
            <AuthForm mode="login" locale={locale} t={t} next={next} google={config.google} googleClientId={config.googleClientId} onNavigate={close} />
          ) : (
            <div className="flex flex-col gap-4" aria-busy>
              <div className="h-11 animate-pulse rounded-full bg-muted" />
              <div className="h-10 animate-pulse rounded-full bg-muted" />
              <div className="h-12 animate-pulse rounded-xl bg-muted" />
              <div className="h-12 animate-pulse rounded-xl bg-muted" />
              <div className="h-11 animate-pulse rounded-full bg-muted" />
            </div>
          ))}
      </div>
    </Overlay>
  );
}
