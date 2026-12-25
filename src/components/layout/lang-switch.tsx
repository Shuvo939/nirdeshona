"use client";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import { Check, Globe, Languages } from "@/components/icons";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const LOCALES = [
  { id: "bn", short: "বাং", name: "বাংলা" },
  { id: "en", short: "EN", name: "English" },
] as const;

type MenuProps = { locale: string; label: string; className?: string; /** Open upwards (footer). */ up?: boolean; /** Line up with the button's right edge. */ end?: boolean; buttonClassName?: string };

// Plain <a>: switching language reloads the document so <html lang> and the layout re-render.
function useHrefFor() {
  const pathname = usePathname() ?? "/";
  const params = useSearchParams();
  return (target: string) => {
    const q = params?.toString();
    return pathname.replace(/^\/(bn|en)(?=\/|$)/, `/${target}`) + (q ? `?${q}` : "");
  };
}

/**
 * A post's page lists its other-language version as <link rel="alternate" hreflang> (only when that
 * version is published). Follow it, so the switch lands on the translation's own URL and slug;
 * elsewhere the plain prefix swap is right. Read at click time: it isn't in the server render.
 */
function followAlternate(e: React.MouseEvent<HTMLAnchorElement>, target: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  const link = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${target}"]`);
  if (!link?.href) return;
  const url = new URL(link.href, location.href);
  if (url.pathname === location.pathname) return;
  e.preventDefault();
  location.assign(url.pathname + url.search);
}

function MenuInner({ locale, label, className, up, end, buttonClassName }: MenuProps) {
  const hrefFor = useHrefFor();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="menu"
        className={buttonClassName ?? HEADER_BTN}
      >
        <Globe className={buttonClassName ? "size-[1.1rem]" : HEADER_ICON} />
      </button>
      {open && (
        <div role="menu" className={cn("animate-menu-in absolute z-50 w-48 overflow-hidden rounded-2xl border border-border bg-card p-1.5 shadow-float", up ? cn("bottom-full mb-2", end ? "right-0" : "left-0") : "right-0 top-full mt-2")}>
          {LOCALES.map((l) => (
            <a
              key={l.id}
              role="menuitemradio"
              aria-checked={l.id === locale}
              href={hrefFor(l.id)}
              onClick={(e) => followAlternate(e, l.id)}
              hrefLang={l.id}
              lang={l.id}
              className={cn("flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition hover:bg-muted", l.id === locale && "font-semibold text-primary")}
            >
              <span className="w-7 text-xs font-semibold text-muted-foreground">{l.short}</span>
              <span className="flex-1">{l.name}</span>
              {l.id === locale && <Check className="size-4" />}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/** Globe button with a language menu (header). */
export function LangSwitch(props: MenuProps) {
  return (
    <Suspense fallback={<span className={cn("inline-block size-9 sm:size-10", props.className)} />}>
      <MenuInner {...props} />
    </Suspense>
  );
}

function RowInner({ locale, label }: { locale: string; label: string }) {
  const hrefFor = useHrefFor();
  return (
    <div className="px-1">
      <p className="mb-2 px-3 text-xs font-semibold text-muted-foreground">{label}</p>
      <div role="group" aria-label={label} className="grid grid-cols-2 gap-1 rounded-2xl border border-border bg-muted/60 p-1">
        {LOCALES.map((l) => (
          <a
            key={l.id}
            href={hrefFor(l.id)}
            onClick={(e) => followAlternate(e, l.id)}
            hrefLang={l.id}
            lang={l.id}
            aria-current={l.id === locale ? "true" : undefined}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm transition",
              l.id === locale ? "bg-card font-semibold text-primary shadow-soft" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Languages className="size-4" /> {l.name}
          </a>
        ))}
      </div>
    </div>
  );
}

/** Two-way segmented control for the phone drawer and footer. */
export function LangSegmented(props: { locale: string; label: string }) {
  return (
    <Suspense fallback={null}>
      <RowInner {...props} />
    </Suspense>
  );
}

function PillsInner({ locale, label, className }: { locale: string; label: string; className?: string }) {
  const hrefFor = useHrefFor();
  return (
    <div role="group" aria-label={label} className={cn("inline-flex items-center gap-1 rounded-2xl border border-border bg-card p-1", className)}>
      <Languages className="mx-2 size-4 text-muted-foreground" aria-hidden />
      {LOCALES.map((l) => (
        <a
          key={l.id}
          href={hrefFor(l.id)}
          onClick={(e) => followAlternate(e, l.id)}
          hrefLang={l.id}
          lang={l.id}
          aria-current={l.id === locale ? "true" : undefined}
          className={cn(
            "rounded-xl px-3.5 py-2 text-sm font-semibold transition",
            l.id === locale ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {l.name}
        </a>
      ))}
    </div>
  );
}

/** "বাংলা | English" pill (mobile menu and footer, like web.nirdeshona.com). */
export function LangPills(props: { locale: string; label: string; className?: string }) {
  return (
    <Suspense fallback={null}>
      <PillsInner {...props} />
    </Suspense>
  );
}
