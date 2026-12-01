"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export function MobileMenu({ links, label, locale }: { links: { href: string; label: string }[]; label: string; locale: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close on Escape; links close it on click.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={label} className="grid size-10 place-items-center rounded-full hover:bg-secondary">
        <Menu className="size-6" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={label}>
          <button type="button" aria-label="close" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col bg-card shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <span className="text-lg font-bold text-brand-deep">{locale === "bn" ? "নির্দেশনা" : "Nirdeshona"}</span>
              <button type="button" onClick={() => setOpen(false)} aria-label="close" className="grid size-10 place-items-center rounded-full hover:bg-secondary">
                <X className="size-5" />
              </button>
            </div>
            <nav className="flex flex-col gap-1 overflow-y-auto p-3">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-xl px-4 py-3 text-base font-medium ${pathname.startsWith(l.href) ? "bg-secondary text-primary" : "hover:bg-muted"}`}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
