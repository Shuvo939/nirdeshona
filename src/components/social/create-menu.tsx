"use client";

import { ClipboardCheck, ClipboardPen, FilePlus2, MessageCircleQuestion, PenLine, Plus, Shuffle, SquarePen, UsersRound } from "lucide-react";

import { useAccount } from "@/components/account/account-provider";
import { openAsk } from "@/components/forum/ask-dialog";
import { useEffect, useRef, useState } from "react";

import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

type Kind = "post" | "write" | "ask" | "group" | "quiz" | "question" | "exam" | "work";
/** `need`: who sees it — "member" (signed in), "writer" (the blog team), "teacher" (staff or a granted teacher), "staff". */
type Item = { href: string; label: string; desc: string; kind: Kind; need?: "member" | "writer" | "teacher" | "staff" };
const LEVEL = new Set(["teacher", "editor", "admin", "super_admin"]);
const ICON = { post: SquarePen, write: PenLine, ask: MessageCircleQuestion, group: UsersRound, quiz: Shuffle, question: FilePlus2, exam: ClipboardPen, work: ClipboardCheck };
const TINT = { post: "tint-rose", write: "tint-violet", ask: "tint-blue", group: "tint-green", quiz: "tint-amber", question: "tint-violet", exam: "tint-blue", work: "tint-green" };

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
      <span aria-hidden className="hidden size-10 place-items-center rounded-full bg-foreground/[0.07] text-foreground [html[data-account=in]_&]:grid">
        <Plus className="size-5" strokeWidth={2.4} />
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
        className={cn("grid size-10 place-items-center rounded-full bg-foreground/[0.07] text-foreground transition hover:bg-foreground/[0.12] active:scale-95", open && "bg-foreground text-background hover:bg-foreground")}
      >
        <Plus className="size-5" strokeWidth={2.4} />
      </button>
      {open && (
        <div role="menu" className="animate-fade-in absolute right-0 top-12 z-50 w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl border border-border bg-card p-2 shadow-hover">
          <p className="px-2.5 pb-1 pt-1.5 text-sm font-bold">{label}</p>
          {items.map((it) => {
            const Ico = ICON[it.kind];
            return (
              <Link
                key={it.kind}
                role="menuitem"
                href={it.href}
                onClick={(e) => {
                  setOpen(false);
                  // "Ask" opens as a full-screen window over this page when it has one.
                  if (it.kind === "ask" && !e.metaKey && !e.ctrlKey && openAsk()) e.preventDefault();
                }} className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-foreground/[0.05]">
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
