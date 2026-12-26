"use client";

import { HEADER_BTN, HEADER_ICON } from "@/components/layout/header-btn";
import { ClipboardCheck, ClipboardPen, FilePlus2, PenLine, Plus, Shuffle, SquarePen } from "@/components/icons";

import { useAccount } from "@/components/account/account-provider";
import { useEffect, useRef, useState } from "react";

import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

type Kind = "post" | "write" | "quiz" | "question" | "exam" | "work";
/** `need`: who sees it — "member" (signed in), "writer" (the blog team), "teacher" (staff or a granted teacher), "staff". */
type Item = { href: string; label: string; desc: string; kind: Kind; need?: "member" | "writer" | "teacher" | "staff" };
const LEVEL = new Set(["teacher", "editor", "admin", "super_admin"]);
const ICON = { post: SquarePen, write: PenLine, quiz: Shuffle, question: FilePlus2, exam: ClipboardPen, work: ClipboardCheck };
const TINT = { post: "tint-rose", write: "tint-violet", quiz: "tint-amber", question: "tint-violet", exam: "tint-blue", work: "tint-green" };

/** "+" in the headers: what this person can make (posts for members; questions and exams for teachers; today's work for staff). */
export function CreateMenu({ label, items: all, membersOnly = false }: { label: string; items: Item[]; membersOnly?: boolean }) {
  const [open, setOpen] = useState(false);
  const { user, status } = useAccount();
  // Teacher level and up (granted teachers included) have Today's work (their grading) and Studio.
  const staff = !!user && LEVEL.has(user.role);
  const teacher = staff || !!user?.roles?.includes("teacher");
  const writer = !!user?.roles?.includes("writer");
  const items = all.filter((i) => !i.need || (i.need === "member" ? !!user : i.need === "writer" ? writer : i.need === "teacher" ? teacher : staff));
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", off);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", off);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  // Until the account arrives, a member (hint cookie → html[data-account]) already sees the button's shape.
  if (membersOnly && !user)
    return status === "loading" ? (
      <span aria-hidden className={`${HEADER_BTN} hidden [html[data-account=in]_&]:grid`}>
        <Plus className={HEADER_ICON} strokeWidth={2.4} />
      </span>
    ) : null;
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        aria-expanded={open}
        title={label}
        className={cn(HEADER_BTN, open && "bg-foreground text-background hover:bg-foreground")}
      >
        <Plus className={HEADER_ICON} strokeWidth={2.4} />
      </button>
      {open && (
        <div role="menu" className="animate-fade-in fixed inset-x-3 top-[4.25rem] z-50 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-4 sm:w-80 lg:mt-5 rounded-2xl border border-border bg-card p-2 shadow-hover">
          <p className="px-2.5 pb-1 pt-1.5 text-sm font-bold">{label}</p>
          {items.map((it) => {
            const Ico = ICON[it.kind];
            return (
              <Link
                key={it.kind}
                role="menuitem"
                href={it.href}
                onClick={() => setOpen(false)}
                className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-foreground/[0.05]">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", TINT[it.kind])}>
                  <Ico className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold">{it.label}</span>
                  <span className="block text-[13px] leading-snug text-muted-foreground">{it.desc}</span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
