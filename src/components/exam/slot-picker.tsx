"use client";

import { CalendarCheck, CalendarClock, Check, Loader2, Users } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { toast } from "@/components/community/toast";
import Link from "@/components/ui/link";
import { cn } from "@/lib/utils";

export type SlotView = { id: string; when: string; startsAt: string; endsAt: string; capacity: number | null; booked: number };
export type SlotLabels = {
  title: string;
  text: string;
  book: string;
  move: string;
  cancel: string;
  yours: string;
  seatsLeft: string;
  noLimit: string;
  full: string;
  running: string;
  over: string;
  startsIn: string;
  wait: string;
  missed: string;
  loginToBook: string;
  errors: Record<string, string>;
};

const two = (n: number) => String(n).padStart(2, "0");
function left(ms: number, digits: (s: string) => string) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const body = `${two(Math.floor((s % 86400) / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
  return digits(d ? `${d}d ${body}` : body);
}

/** Pick, move or cancel a time slot of a live exam; counts down to the booked one. */
export function SlotPicker({ examId, slots, mine, labels: L, loginHref, bn }: { examId: string; slots: SlotView[]; mine: string | null; labels: SlotLabels; loginHref: string | null; bn: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const digits = (s: string) => (bn ? s.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : s);
  const booked = slots.find((s) => s.id === mine) ?? null;

  useEffect(() => {
    const tick = () => setNow(Date.now());
    queueMicrotask(tick);
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  // When the booked slot opens, reload so the server shows the start button.
  const opensAt = booked ? Date.parse(booked.startsAt) : null;
  useEffect(() => {
    if (opensAt === null || now === null || now < opensAt || now > opensAt + 5000) return;
    router.refresh();
  }, [now, opensAt, router]);

  async function act(slotId: string | null) {
    setBusy(slotId ?? "cancel");
    const res = await fetch(`/api/exams/${examId}/slot`, {
      method: slotId ? "POST" : "DELETE",
      headers: { "content-type": "application/json" },
      body: slotId ? JSON.stringify({ slotId }) : undefined,
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(null);
    if (!res?.ok) toast(L.errors[data.error as string] ?? L.errors.busy, 3600);
    router.refresh();
  }

  const state = (s: SlotView) => {
    const t = now ?? 0;
    if (t >= Date.parse(s.endsAt)) return "over";
    if (t >= Date.parse(s.startsAt)) return "running";
    if (s.capacity !== null && s.booked >= s.capacity) return "full";
    return "open";
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <CalendarClock className="size-5" /> {L.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{L.text}</p>
      </div>

      {booked && now !== null && (
        <div className="rounded-2xl bg-foreground p-4 text-background">
          <p className="text-xs font-semibold opacity-70">{L.yours}</p>
          <p className="mt-1 font-semibold">{booked.when}</p>
          {now < Date.parse(booked.startsAt) ? (
            <>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums">{L.startsIn.replace("{t}", left(Date.parse(booked.startsAt) - now, digits))}</p>
              <p className="mt-1 text-xs opacity-70">{L.wait}</p>
            </>
          ) : now >= Date.parse(booked.endsAt) ? (
            <p className="mt-2 text-sm opacity-80">{L.missed}</p>
          ) : null}
        </div>
      )}

      <ul className="grid gap-2 sm:grid-cols-2">
        {slots.map((s) => {
          const st = state(s);
          const isMine = s.id === mine;
          const seats = s.capacity === null ? L.noLimit : L.seatsLeft.replace("{n}", digits(String(Math.max(0, s.capacity - s.booked))));
          const canPick = !isMine && st === "open" && !loginHref && !(booked && now !== null && now >= Date.parse(booked.startsAt));
          return (
            <li key={s.id} className={cn("flex flex-col gap-2 rounded-2xl border p-4", isMine ? "border-foreground bg-muted/60" : "border-border", st === "over" && "opacity-50")}>
              <p className="flex items-start gap-2 font-semibold">
                {isMine ? <CalendarCheck className="mt-0.5 size-4 shrink-0" /> : <CalendarClock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
                {s.when}
              </p>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Users className="size-4" /> {st === "full" ? <span className="font-semibold text-danger">{L.full}</span> : st === "running" ? L.running : st === "over" ? L.over : seats}
              </p>
              {s.capacity !== null && (
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className={cn("h-full rounded-full", s.booked >= s.capacity ? "bg-danger" : "bg-foreground/70")} style={{ width: `${Math.min(100, (s.booked / s.capacity) * 100)}%` }} />
                </div>
              )}
              {isMine && st === "open" && (
                <button type="button" disabled={!!busy} onClick={() => act(null)} className="mt-1 inline-flex h-9 items-center justify-center gap-1.5 self-start rounded-full border border-border px-4 text-sm font-semibold hover:bg-card disabled:opacity-50">
                  {busy === "cancel" ? <Loader2 className="size-4 animate-spin" /> : null} {L.cancel}
                </button>
              )}
              {canPick && (
                <button type="button" disabled={!!busy} onClick={() => act(s.id)} className="mt-1 inline-flex h-9 items-center justify-center gap-1.5 self-start rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">
                  {busy === s.id ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {booked ? L.move : L.book}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {loginHref && (
        <Link href={loginHref} className="inline-flex self-start rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground">
          {L.loginToBook}
        </Link>
      )}
    </div>
  );
}
