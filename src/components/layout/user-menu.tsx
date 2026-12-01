"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { authClient } from "@/lib/auth/client";

export function UserMenu({ name, image, links, logoutLabel, homeHref }: { name: string; image?: string | null; links: { href: string; label: string }[]; logoutLabel: string; homeHref: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  async function logout() {
    await authClient.signOut();
    window.location.assign(homeHref);
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={name}
        className="grid size-9 place-items-center overflow-hidden rounded-full bg-accent-soft font-bold text-brand-deep ring-1 ring-accent/40"
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="size-9 rounded-full object-cover" />
        ) : (
          name.trim().charAt(0).toUpperCase() || "?"
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-2xl border border-border bg-card py-1 shadow-lg">
          <p className="truncate px-4 py-2 text-sm text-muted-foreground">{name}</p>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="block px-4 py-2 text-sm hover:bg-muted" onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <button type="button" onClick={logout} className="block w-full px-4 py-2 text-left text-sm text-danger hover:bg-muted">
            {logoutLabel}
          </button>
        </div>
      )}
    </div>
  );
}
