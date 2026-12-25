"use client";

import { LiveField } from "@/components/editor/live-field";

import { ArrowBigDown, ArrowBigUp, Bell, BellRing, Check, CheckCircle2, EyeOff, Flag, Link2, Loader2, MoreHorizontal, Pencil, Pin, Shield, Trash2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { castVote, deleteAnswer, deleteThread, followThread, markBestAnswer, moderateThread, postAnswer, updateAnswer, updateThread } from "@/app/actions/forum";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { openReport } from "@/components/report/report-dialog";
import { Overlay } from "@/components/ui/sheet";
import { nextVote } from "@/lib/forum/rules";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";
import { TextHint } from "@/components/moderation/text-hint";

type L = Dict["qa"];
type R = { ok?: boolean; error?: string; value?: number | boolean };

const fmt = (n: number, locale: string) => n.toLocaleString(locale === "en" ? "en-US" : "bn-BD");
const field = "w-full rounded-2xl border border-border bg-background px-4 py-3 text-[15px] outline-none transition focus:border-foreground/40 focus:ring-2 focus:ring-foreground/10";

/** Up / down votes with the score between; optimistic, reverts on failure. */
export function VoteBox({ type, id, score, mine, own, locale, L, vertical = true }: { type: "thread" | "answer"; id: string; score: number; mine: number; own: boolean; locale: string; L: L; vertical?: boolean }) {
  const { user } = useAccount();
  const [state, setState] = useState({ score, mine });
  const [, start] = useTransition();
  const click = (dir: 1 | -1) => {
    if (!user) return openLogin();
    if (own) return toast(locale === "en" ? "You can't vote on your own post." : "নিজের পোস্টে ভোট দেওয়া যায় না।");
    const next = nextVote(state.mine, dir);
    const prev = state;
    setState({ score: state.score + next - state.mine, mine: next });
    start(async () => {
      const r: R = await castVote(type, id, next as -1 | 0 | 1, locale).catch(() => ({ error: L.failed }));
      if (!r.ok) {
        setState(prev);
        toast(r.error ?? L.failed);
      }
    });
  };
  const btn = (dir: 1 | -1) => {
    const on = state.mine === dir;
    const Ico = dir === 1 ? ArrowBigUp : ArrowBigDown;
    return (
      <button
        type="button"
        onClick={() => click(dir)}
        aria-pressed={on}
        aria-label={dir === 1 ? L.up : L.down}
        title={dir === 1 ? L.up : L.down}
        className={cn("grid size-10 place-items-center rounded-full border border-border transition hover:bg-foreground/[0.06]", on && (dir === 1 ? "border-success bg-success/10 text-success" : "border-danger bg-danger/10 text-danger"))}
      >
        <Ico className="size-6" fill={on ? "currentColor" : "none"} strokeWidth={1.6} />
      </button>
    );
  };
  return (
    <div className={cn("flex items-center gap-1", vertical ? "flex-col" : "flex-row")}>
      {btn(1)}
      <span className="min-w-8 text-center text-lg font-bold tabular-nums">{fmt(state.score, locale)}</span>
      {btn(-1)}
    </div>
  );
}

/** A small "⋯" menu. */
function Menu({ label, children }: { label: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((v) => !v)} className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground">
        <MoreHorizontal className="size-5" />
      </button>
      {open && <div className="animate-fade-in absolute right-0 top-10 z-30 w-56 rounded-2xl border border-border bg-card p-1.5 shadow-hover">{children(() => setOpen(false))}</div>}
    </div>
  );
}

const item = "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition hover:bg-foreground/[0.05]";

function Confirm({ open, onClose, onYes, L, busy }: { open: boolean; onClose: () => void; onYes: () => void; L: L; busy: boolean }) {
  return (
    <Overlay open={open} onClose={onClose} side="center" bodyClassName="p-4 sm:p-5" title={L.removeTitle} closeLabel={L.cancel} z={95}>
      <p className="text-[15px] text-muted-foreground">{L.removeText}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="h-10 rounded-full border border-border px-4 text-sm font-semibold">
          {L.cancel}
        </button>
        <button type="button" disabled={busy} onClick={onYes} className="inline-flex h-10 items-center gap-2 rounded-full bg-danger px-4 text-sm font-semibold text-white disabled:opacity-60">
          {busy && <Loader2 className="size-4 animate-spin" />} {L.remove}
        </button>
      </div>
    </Overlay>
  );
}

function copyLink(hash: string, L: L) {
  const url = `${location.origin}${location.pathname}${hash}`;
  navigator.clipboard?.writeText(url).then(() => toast(L.copied), () => toast(url));
}

/** Follow, share, report, edit, delete and (staff) moderation for a question. */
export function QuestionActions({
  id,
  locale,
  L,
  following,
  mine,
  staff,
  status,
  faq,
  pinned,
  title,
  body,
  tags,
  listHref,
}: {
  id: string;
  locale: string;
  L: L;
  following: boolean;
  mine: boolean;
  staff: boolean;
  status: string;
  faq: boolean;
  pinned: boolean;
  title: string;
  body: string;
  tags: string[];
  listHref: string;
}) {
  const router = useRouter();
  const { user } = useAccount();
  const [follow, setFollow] = useState(following);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, start] = useTransition();
  const [draft, setDraft] = useState({ title, body, tags: tags.join(", ") });

  const toggleFollow = () => {
    if (!user) return openLogin();
    setFollow((v) => !v);
    start(async () => {
      const r: R = await followThread(id, locale).catch(() => ({ error: L.failed }));
      if (!r.ok) {
        setFollow(following);
        toast(r.error ?? L.failed);
      } else toast(r.value ? L.followHint : L.follow);
    });
  };
  const moderate = (change: Parameters<typeof moderateThread>[1]) =>
    start(async () => {
      const r: R = await moderateThread(id, change, locale).catch(() => ({ error: L.failed }));
      toast(r.ok ? L.saved : (r.error ?? L.failed));
      router.refresh();
    });
  const save = () =>
    start(async () => {
      const r: R = await updateThread(id, draft, locale).catch(() => ({ error: L.failed }));
      if (r.ok) {
        setEditing(false);
        toast(L.saved);
        router.refresh();
      } else toast(r.error ?? L.failed);
    });
  const remove = () =>
    start(async () => {
      const r: R = await deleteThread(id, locale).catch(() => ({ error: L.failed }));
      if (r.ok) {
        toast(L.removed);
        router.push(listHref);
      } else toast(r.error ?? L.failed);
    });

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={toggleFollow}
          className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-sm font-semibold transition hover:bg-foreground/[0.05]", follow && "border-foreground bg-foreground text-background hover:bg-foreground")}
          title={L.followHint}
        >
          {follow ? <BellRing className="size-4" /> : <Bell className="size-4" />} {follow ? L.following : L.follow}
        </button>
        <button type="button" onClick={() => copyLink("", L)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground transition hover:bg-foreground/[0.05] hover:text-foreground">
          <Link2 className="size-4" /> {L.share}
        </button>
        <Menu label={L.moderate}>
          {(close) => (
            <>
              {(mine || staff) && (
                <button type="button" className={item} onClick={() => (close(), setEditing(true))}>
                  <Pencil className="size-4" /> {L.edit}
                </button>
              )}
              {!mine && (
                <button type="button" className={item} onClick={() => (close(), openReport({ type: "thread", id, signedIn: !!user }))}>
                  <Flag className="size-4" /> {L.report}
                </button>
              )}
              {staff && (
                <>
                  <p className="mt-1 flex items-center gap-1.5 border-t border-border px-3 pb-1 pt-2 text-xs font-semibold text-muted-foreground">
                    <Shield className="size-3.5" /> {L.moderate}
                  </p>
                  <button type="button" className={item} onClick={() => (close(), moderate({ status: status === "closed" ? "open" : "closed" }))}>
                    <Check className="size-4" /> {status === "closed" ? L.reopen : L.close}
                  </button>
                  <button type="button" className={item} onClick={() => (close(), moderate({ status: status === "hidden" ? "open" : "hidden" }))}>
                    <EyeOff className="size-4" /> {status === "hidden" ? L.unhide : L.hide}
                  </button>
                  <button type="button" className={item} onClick={() => (close(), moderate({ faq: !faq }))}>
                    <CheckCircle2 className="size-4" /> {faq ? L.removeFaq : L.addFaq}
                  </button>
                  <button type="button" className={item} onClick={() => (close(), moderate({ pinned: !pinned }))}>
                    <Pin className="size-4" /> {pinned ? L.unpin : L.pin}
                  </button>
                </>
              )}
              {(mine || staff) && (
                <button type="button" className={cn(item, "text-danger")} onClick={() => (close(), setConfirm(true))}>
                  <Trash2 className="size-4" /> {L.remove}
                </button>
              )}
            </>
          )}
        </Menu>
      </div>
      <Overlay open={editing} onClose={() => setEditing(false)} side="center" bodyClassName="p-4 sm:p-5" title={L.edit} closeLabel={L.cancel} z={95} className="max-w-2xl">
        <div className="flex flex-col gap-3">
          <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={field} maxLength={160} />
          <LiveField post value={draft.body} onChange={(v) => setDraft({ ...draft, body: v.slice(0, 8000) })} lang={locale === "en" ? "en" : "bn"} rows={8} images={false} />
          <TextHint text={draft.body} surface="post" />
          <input value={draft.tags} onChange={(e) => setDraft({ ...draft, tags: e.target.value })} placeholder={L.tagsPh} className={field} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(false)} className="h-10 rounded-full border border-border px-4 text-sm font-semibold">
              {L.cancel}
            </button>
            <button type="button" onClick={save} disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background disabled:opacity-60">
              {busy && <Loader2 className="size-4 animate-spin" />} {L.save}
            </button>
          </div>
        </div>
      </Overlay>
      <Confirm open={confirm} onClose={() => setConfirm(false)} onYes={remove} L={L} busy={busy} />
    </>
  );
}

/** Best-answer button, share, report, edit and delete for one answer. */
export function AnswerActions({ id, threadId, locale, L, accepted, canAccept, mine, staff, body }: { id: string; threadId: string; locale: string; L: L; accepted: boolean; canAccept: boolean; mine: boolean; staff: boolean; body: string }) {
  const router = useRouter();
  const { user } = useAccount();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [draft, setDraft] = useState(body);
  const [busy, start] = useTransition();
  const run = (fn: () => Promise<R>, done: string, after?: () => void) =>
    start(async () => {
      const r = await fn().catch(() => ({ error: L.failed }) as R);
      if (r.ok) {
        toast(done);
        after?.();
        router.refresh();
      } else toast(r.error ?? L.failed);
    });
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        {canAccept && (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => markBestAnswer(threadId, accepted ? null : id, locale), L.saved)}
            title={L.bestHint}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition",
              accepted ? "border-success bg-success text-white" : "border-success/50 text-success hover:bg-success/10",
            )}
          >
            <CheckCircle2 className="size-4" /> {accepted ? L.unmarkBest : L.markBest}
          </button>
        )}
        <button type="button" onClick={() => copyLink(`#answer-${id}`, L)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground transition hover:bg-foreground/[0.05] hover:text-foreground">
          <Link2 className="size-4" /> {L.share}
        </button>
        <Menu label={L.moderate}>
          {(close) => (
            <>
              {(mine || staff) && (
                <button type="button" className={item} onClick={() => (close(), setEditing(true))}>
                  <Pencil className="size-4" /> {L.edit}
                </button>
              )}
              {!mine && (
                <button type="button" className={item} onClick={() => (close(), openReport({ type: "answer", id, signedIn: !!user }))}>
                  <Flag className="size-4" /> {L.report}
                </button>
              )}
              {(mine || staff) && (
                <button type="button" className={cn(item, "text-danger")} onClick={() => (close(), setConfirm(true))}>
                  <Trash2 className="size-4" /> {L.remove}
                </button>
              )}
            </>
          )}
        </Menu>
      </div>
      <Overlay open={editing} onClose={() => setEditing(false)} side="center" bodyClassName="p-4 sm:p-5" title={L.edit} closeLabel={L.cancel} z={95} className="max-w-2xl">
        <LiveField post value={draft} onChange={(v) => setDraft(v.slice(0, 8000))} lang={locale === "en" ? "en" : "bn"} rows={10} images={false} />
        <TextHint text={draft} surface="answer" />
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={() => setEditing(false)} className="h-10 rounded-full border border-border px-4 text-sm font-semibold">
            {L.cancel}
          </button>
          <button type="button" disabled={busy} onClick={() => run(() => updateAnswer(id, draft, locale), L.saved, () => setEditing(false))} className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background disabled:opacity-60">
            {busy && <Loader2 className="size-4 animate-spin" />} {L.save}
          </button>
        </div>
      </Overlay>
      <Confirm open={confirm} onClose={() => setConfirm(false)} onYes={() => run(() => deleteAnswer(id, locale), L.removed, () => setConfirm(false))} L={L} busy={busy} />
    </>
  );
}

/** "Your answer" box at the bottom of a question. */
export function AnswerComposer({ threadId, locale, L, closed }: { threadId: string; locale: string; L: L; closed: boolean }) {
  const router = useRouter();
  const { user, status } = useAccount();
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  if (closed) return <p className="rounded-2xl bg-muted px-4 py-3 text-sm font-medium">{L.closedNote}</p>;
  if (status === "ready" && !user)
    return (
      <button type="button" onClick={() => openLogin()} className="w-full rounded-2xl border border-dashed border-border bg-card p-5 text-center font-semibold shadow-soft transition hover:bg-foreground/[0.03]">
        {L.loginToAnswer}
      </button>
    );
  const submit = () => {
    setError(null);
    start(async () => {
      const r: R & { id?: string } = await postAnswer(threadId, { body, anonymous }, locale).catch(() => ({ error: L.failed }));
      if (r.ok) {
        setBody("");
        toast(L.posted);
        router.refresh();
        if (r.id) setTimeout(() => document.getElementById(`answer-${r.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 600);
      } else setError(r.error ?? L.failed);
    });
  };
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5" id="answer-form">
      <h2 className="mb-3 text-lg font-bold">{L.yourAnswer}</h2>
      <LiveField post value={body} onChange={(v) => setBody(v.slice(0, 8000))} lang={locale === "en" ? "en" : "bn"} rows={7} images={false} placeholder={L.answerPh} />
      <TextHint text={body} surface="answer" className="mt-2" />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="size-4 accent-foreground" />
          <EyeOff className="size-4" /> {L.anonAnswer}
        </label>
        <button type="button" onClick={submit} disabled={busy || body.trim().length < 10} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 font-semibold text-background transition hover:opacity-90 disabled:opacity-50">
          {busy && <Loader2 className="size-4 animate-spin" />} {L.postAnswer}
        </button>
      </div>
      {error && <p className="mt-3 rounded-xl bg-danger/10 px-3 py-2 text-sm font-medium text-danger">{error}</p>}
    </section>
  );
}
