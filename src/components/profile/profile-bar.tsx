"use client";

import { ArrowLeft, Search, X } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { openSearch } from "@/components/search/search-dialog";
import { cn } from "@/lib/utils";

/** Did this visit come from another page of ours? Then "back" returns there, scroll position included. */
function cameFromSite() {
  try {
    if (sessionStorage.getItem("nd.inapp") === "1") return true;
    return !!document.referrer && new URL(document.referrer).origin === location.origin;
  } catch {
    return false;
  }
}

/**
 * Phones: a profile opens like Facebook's — no site header, footer or tab bar, just this bar:
 * back, the member's name, search and ⋯. Back goes to the page the visitor came from, or home.
 */
export function ProfileBar({ name, home, backLabel, searchLabel, more, close = false, full = false }: { name: string; home: string; backLabel: string; searchLabel?: string; more?: ReactNode; close?: boolean; full?: boolean }) {
  const router = useRouter();
  useEffect(() => {
    const h = document.documentElement;
    h.dataset.bare = "";
    if (full) h.dataset.sheet = "";
    return () => {
      delete h.dataset.bare;
      delete h.dataset.sheet;
    };
  }, [full]);
  const back = () => (window.history.length > 1 && cameFromSite() ? router.back() : router.push(home));
  // On a full-screen page this is the page's title; on a profile the page has its own h1.
  const Name = full ? "h1" : "p";
  const btn = "grid size-10 shrink-0 place-items-center rounded-full transition hover:bg-muted active:scale-95";
  return (
    <div className={cn("sticky top-0 z-40 flex h-14 items-center gap-1 border-b border-border bg-card/95 px-1.5 backdrop-blur-md", !full && "sm:hidden")}>
      <button type="button" onClick={back} aria-label={backLabel} title={backLabel} className={btn}>
        {close ? <X className="size-[1.4rem]" /> : <ArrowLeft className="size-[1.4rem]" />}
      </button>
      <Name className="min-w-0 flex-1 truncate text-center text-[17px] font-bold">{name}</Name>
      {searchLabel ? (
        <button type="button" onClick={openSearch} aria-label={searchLabel} title={searchLabel} className={btn}>
          <Search className="size-[1.3rem]" />
        </button>
      ) : (
        <span className="size-10 shrink-0" />
      )}
      {more}
    </div>
  );
}
