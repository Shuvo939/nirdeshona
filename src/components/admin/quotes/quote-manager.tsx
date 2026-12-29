"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useState, useTransition, type ReactNode } from "react";

import { changeQuotesAction } from "@/app/actions/quotes-admin";
import { AdminWindow } from "@/components/admin/admin-window";
import { BulkList, type BulkAction } from "@/components/admin/bulk-select";
import { QuoteForm, type EditableQuote, type QuoteChoices } from "@/components/admin/forms/quote-form";
import { Badge, btnPrimary, Empty } from "@/components/admin/ui";
import { toast } from "@/components/community/toast";
import { Archive, ArrowUpRight, CheckCircle2, EyeOff, Pencil, Plus, Trash2, TriangleAlert } from "@/components/icons";
import { QuoteItem } from "@/components/today/work-items";
import { useConfirm } from "@/components/ui/confirm";
import type { QuoteChange, QuotePriority } from "@/lib/quotes/admin";
import { quotePath } from "@/lib/quotes/path";
import { cn } from "@/lib/utils";

import { PriorityPill } from "./priority";
import { StaffNote } from "./staff-note";

export type ManagedQuote = EditableQuote & { no: number; topic: string | null; slug: string | null; by: string | null; note: string | null; prio: QuotePriority | null };

/** `null`: closed; "new": an empty form; a quote: its form. */
type Open = ManagedQuote | "new" | null;
const Window = createContext<(o: Open) => void>(() => {});

/** The page's one window for adding and changing: opened from the title's button and from every card. */
export function QuoteDesk({ choices, children }: { choices: QuoteChoices; children: ReactNode }) {
  const [open, setOpen] = useState<Open>(null);
  const editing = open && open !== "new" ? open : undefined;
  return (
    <Window.Provider value={setOpen}>
      {children}
      <AdminWindow open={!!open} onClose={() => setOpen(null)} title={editing ? "Edit quote" : "New quote"}>
        <QuoteForm key={editing?.id ?? "new"} {...choices} quote={editing} onSaved={() => setOpen(null)} />
      </AdminWindow>
    </Window.Provider>
  );
}

export function NewQuote() {
  const open = useContext(Window);
  return (
    <button type="button" onClick={() => open("new")} className={btnPrimary}>
      <Plus className="size-4" /> New quote
    </button>
  );
}

const DONE: Record<string, string> = { published: "Published", draft: "Moved to drafts", archived: "Archived" };
const iconBtn = "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95 disabled:opacity-40";

/**
 * One page of quotes. Everything happens in place: a card changes or goes at once, the server follows, and if
 * it says no the card comes back. Deleting asks first and can be undone from the message.
 */
export function QuoteList({ rows, status, lang, topics, L }: { rows: ManagedQuote[]; status?: string; lang: string; topics: QuoteChoices["topics"]; L: Parameters<typeof QuoteItem>[0]["L"] }) {
  const router = useRouter();
  const edit = useContext(Window);
  const [confirm, dialog] = useConfirm("en");
  const [, start] = useTransition();
  // What this person changed since the list came: shown before the server's new list arrives.
  const [gone, setGone] = useState<Set<string>>(new Set());
  const [moved, setMoved] = useState<Record<string, string>>({});
  // The server's list has a change now: from here on it is the one that counts.
  const [seen, setSeen] = useState(rows);
  if (seen !== rows) {
    setSeen(rows);
    setMoved((m) => Object.fromEntries(Object.entries(m).filter(([id, to]) => rows.some((r) => r.id === id && r.status !== to))));
  }
  const statusOf = (r: ManagedQuote) => moved[r.id] ?? r.status;
  const shown = rows.filter((r) => !gone.has(r.id) && (status ? statusOf(r) === status : statusOf(r) !== "archived"));

  const change = (ids: string[], c: QuoteChange) =>
    new Promise<void>((resolve) =>
      start(async () => {
        const wasMoved = moved;
        if ("to" in c) setMoved((m) => ({ ...m, ...Object.fromEntries(ids.map((id) => [id, c.to])) }));
        if ("bin" in c) setGone((g) => (c.bin ? new Set([...g, ...ids]) : new Set([...g].filter((x) => !ids.includes(x)))));
        const n = await changeQuotesAction(ids, c).catch(() => 0);
        const many = ids.length > 1 ? ` (${n})` : "";
        if (!n) {
          setMoved(wasMoved);
          if ("bin" in c && c.bin) setGone((g) => new Set([...g].filter((x) => !ids.includes(x))));
          toast("That didn't work. Try again.");
        } else if ("bin" in c) {
          if (c.bin) toast(`Moved to Trash${many}`, undefined, { label: "Undo", run: () => void change(ids, { bin: false }) });
          else toast("Back in its place");
        } else toast(("to" in c ? DONE[c.to]! : "Topic changed") + many);
        start(() => router.refresh());
        resolve();
      }),
    );
  const remove = async (r: ManagedQuote) => {
    if (await confirm({ title: "Delete this quote?", text: "It leaves the site now and stays in Trash for 30 days, so it can be brought back.", confirmLabel: "Delete", cancelLabel: "Cancel", mode: "forever" })) void change([r.id], { bin: true });
  };

  const bulk: BulkAction[] = [
    ...(status !== "published" ? [{ label: "Publish", run: (ids: string[]) => change(ids, { to: "published" }) }] : []),
    ...(status !== "draft" ? [{ label: "To drafts", run: (ids: string[]) => change(ids, { to: "draft" }) }] : []),
    ...(status !== "archived" ? [{ label: "Archive", run: (ids: string[]) => change(ids, { to: "archived" }) }] : []),
    { label: "Delete", danger: true, warning: "They leave the site now and stay in Trash for 30 days.", run: (ids: string[]) => change(ids, { bin: true }) },
  ];
  const waiting = (r: ManagedQuote) => statusOf(r) === "review" && !!r.by;

  return (
    <>
      {dialog}
      {shown.length === 0 ? (
        <Empty>No quotes here.</Empty>
      ) : (
        <BulkList
          ids={shown.filter((r) => !waiting(r)).map((r) => r.id)}
          actions={bulk}
          selectAllLabel="Choose all on this page"
          extra={(ids, done) => (
            <select
              aria-label="Move to a topic"
              value=""
              onChange={(e) => {
                const topic = e.target.value === "none" ? null : e.target.value;
                void change(ids, { topic }).then(done);
              }}
              className="h-9 rounded-full bg-background px-3 text-sm font-semibold text-foreground"
            >
              <option value="" disabled>
                Topic…
              </option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nameEn}
                </option>
              ))}
              <option value="none">No topic</option>
            </select>
          )}
        >
          {({ selected, toggle }) => (
            <ul className="grid gap-3 xl:grid-cols-2">
              {shown.map((r) => {
                if (waiting(r))
                  return (
                    <QuoteItem
                      key={r.id}
                      L={L}
                      id={r.id}
                      head={
                        <div className="text-sm">
                          <p className="whitespace-pre-line text-[15px] font-medium leading-relaxed">“{r.text}”</p>
                          <p className="mt-2 text-muted-foreground">
                            — {r.author}
                            {r.source && `, ${r.source}`} · sent by {r.by}{" "}
                            <button type="button" onClick={() => edit(r)} className="font-semibold text-foreground underline underline-offset-2">
                              Edit
                            </button>
                          </p>
                          {r.note && <p className="mt-1 text-muted-foreground">{r.note}</p>}
                        </div>
                      }
                    />
                  );
                const st = statusOf(r);
                const picked = selected.has(r.id);
                return (
                  <li key={r.id} data-quote={r.id} className={cn("flex flex-col rounded-3xl bg-card shadow-soft transition", picked && "ring-2 ring-foreground")}>
                    <div className="flex flex-1 gap-3 p-4 pb-3">
                      <input type="checkbox" checked={picked} onChange={() => toggle(r.id)} aria-label={`Choose: ${r.text.slice(0, 60)}`} className="mt-1 size-4 shrink-0 accent-[var(--primary)]" />
                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <button type="button" onClick={() => edit(r)} className="whitespace-pre-line text-left text-[15px] font-medium leading-relaxed hover:underline hover:decoration-border hover:underline-offset-4">
                          “{r.text}”
                        </button>
                        <p className="text-sm text-muted-foreground">
                          — {r.author}
                          {r.source && `, ${r.source}`}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                          {!status && <Badge value={st} />}
                          <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold", r.sourceState === "checked" ? "bg-success-soft text-success" : "bg-warning-soft text-warning")}>
                            {r.sourceState === "checked" ? <CheckCircle2 className="size-3" /> : <TriangleAlert className="size-3" />}
                            {r.sourceState === "checked" ? "source checked" : "source not certain"}
                          </span>
                          {r.prio && <PriorityPill id={r.id} text={r.text} p={r.prio} />}
                          <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium text-muted-foreground">{r.topic ?? "No topic"}</span>
                          <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium text-muted-foreground">{r.locale === "bn" ? "Bangla" : "English"}</span>
                          {r.checkedUrl && (
                            <a href={r.checkedUrl} target="_blank" rel="noreferrer" className="inline-flex items-center px-1 font-semibold underline-offset-2 hover:underline">
                              Where <ArrowUpRight className="size-3" />
                            </a>
                          )}
                        </p>
                        {r.staffNote && (
                          <details className="mt-1 text-sm">
                            <summary className="w-fit cursor-pointer text-xs font-semibold text-muted-foreground hover:text-foreground">Staff note</summary>
                            <div className="mt-1.5">
                              <StaffNote text={r.staffNote} />
                            </div>
                          </details>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 border-t border-border px-3 py-2">
                      {st === "published" ? (
                        <button type="button" onClick={() => change([r.id], { to: "draft" })} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground">
                          <EyeOff className="size-4" /> Take off the site
                        </button>
                      ) : (
                        <button type="button" onClick={() => change([r.id], { to: "published" })} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-sm font-semibold text-background transition hover:opacity-85">
                          <CheckCircle2 className="size-4" /> Publish
                        </button>
                      )}
                      <span className="ml-auto flex items-center">
                        {st === "published" && (
                          <a href={`/${lang}${quotePath(r.slug, r.no)}`} target="_blank" rel="noreferrer" aria-label="See it on the site" title="See it on the site" className={iconBtn}>
                            <ArrowUpRight className="size-[18px]" />
                          </a>
                        )}
                        {st !== "archived" && (
                          <button type="button" onClick={() => change([r.id], { to: "archived" })} aria-label="Archive" title="Archive" className={iconBtn}>
                            <Archive className="size-[18px]" />
                          </button>
                        )}
                        <button type="button" onClick={() => edit(r)} aria-label="Edit" title="Edit" className={iconBtn}>
                          <Pencil className="size-[18px]" />
                        </button>
                        <button type="button" onClick={() => remove(r)} aria-label="Delete" title="Delete" className={cn(iconBtn, "hover:bg-danger-soft hover:text-danger")}>
                          <Trash2 className="size-[18px]" />
                        </button>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </BulkList>
      )}
    </>
  );
}
