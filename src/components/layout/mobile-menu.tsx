"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const noop = () => () => {};

/*
 * Drawer menu for phones. Rendered into <body> through a portal: the header uses
 * backdrop-blur, and a backdrop-filter makes `position: fixed` children size to the
 * header instead of the screen — which hid the menu items.
 */
export function MobileMenu({ links, label, locale }: { links: { href: string; label: string }[]; label: string; locale: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const drawer = (
    <div className={`fixed inset-0 z-[60] lg:hidden ${open ? "" : "pointer-events-none"}`} role="dialog" aria-modal="true" aria-label={label} aria-hidden={!open}>
      <button
        type="button"
        aria-label="close"
        tabIndex={open ? 0 : -1}
        className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={() => setOpen(false)}
      />
      <div
        className={`absolute inset-y-0 left-0 flex h-dvh w-[84%] max-w-xs flex-col bg-card shadow-2xl transition-transform duration-200 ease-out ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <span className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-primary text-base font-bold text-primary-foreground">ন</span>
            <span className="text-lg font-bold text-brand-deep">{locale === "bn" ? "নির্দেশনা" : "Nirdeshona"}</span>
          </span>
          <button type="button" onClick={() => setOpen(false)} aria-label="close" tabIndex={open ? 0 : -1} className="grid size-10 place-items-center rounded-full hover:bg-secondary">
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          {links.map((l) => {
            const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                tabIndex={open ? 0 : -1}
                className={`rounded-xl px-4 py-3 text-base font-medium ${active ? "bg-secondary text-primary" : "text-foreground hover:bg-muted"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={label} aria-expanded={open} className="grid size-10 place-items-center rounded-full hover:bg-secondary">
        <Menu className="size-6" />
      </button>
      {mounted && createPortal(drawer, document.body)}
    </>
  );
}
