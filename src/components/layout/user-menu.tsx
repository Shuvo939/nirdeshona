"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { UserAvatar } from "@/components/ui/user-avatar";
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
        className="ml-0.5 rounded-full ring-1 ring-accent/40"
      >
        <UserAvatar name={name} image={image} className="size-9" />
      </button>
      {open && (
        <div className="animate-menu-in absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-border bg-card py-1 shadow-float">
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
