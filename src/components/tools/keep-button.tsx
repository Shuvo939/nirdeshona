"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { toast } from "@/components/community/toast";
import { Cloud, CloudAlert, CloudCheck } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import type { Locale } from "@/lib/i18n/config";
import { gather, KEEP_MAX, lay, mark, type KeepSet, type Work } from "@/lib/tools/keep";
import { cn } from "@/lib/utils";

export type KeepLabels = { on: string; off: string; ask: string; askText: string; yes: string; stop: string; stopText: string; stopYes: string; kept: string; stopped: string; brought: string; differ: string; differText: string; bring: string; mine: string; mineText: string; mineYes: string; paused: string; big: string; failed: string };
/** `at`: the account's copy this device last saw; `mark`: what the device had then. */
type Flag = { who: string; at: number; mark: string };
const FLAGS = "nd.tools.keep.v1";
const COMING = "nd.tools.keep.coming";
const LIST = "nd.tools.keep.list";
const get = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const flags = (): Partial<Record<KeepSet, Flag>> => {
  try {
    return (JSON.parse(get(FLAGS) ?? "{}") as Partial<Record<KeepSet, Flag>>) ?? {};
  } catch {
    return {};
  }
};
const setFlag = (set: KeepSet, f: Flag | null) => {
  const all = flags();
  if (f) all[set] = f;
  else delete all[set];
  try {
    localStorage.setItem(FLAGS, JSON.stringify(all));
  } catch {}
};
/*
 * Work from the account is laid down before the tools read theirs: this runs as the page's code loads, ahead of
 * every effect. The page was reloaded for it, so nothing the tools wrote while closing can stand in its way.
 */
let brought: KeepSet | null = null;
if (typeof window !== "undefined") {
  try {
    const raw = sessionStorage.getItem(COMING);
    if (raw) {
      sessionStorage.removeItem(COMING);
      const c = JSON.parse(raw) as { set: KeepSet; who: string; at: number; work: Work };
      lay(c.set, c.work, get, (k, v) => localStorage.setItem(k, v));
      setFlag(c.set, { who: c.who, at: c.at, mark: mark(gather(c.set, get)) });
      brought = c.set;
    }
  } catch {}
}

const ask = async (path: string, body?: object, last = false) => {
  const r = await fetch(`/api/tools/work${path}`, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: last } : undefined);
  return { status: r.status, data: (await r.json().catch(() => ({}))) as { sets?: { set: string; at: number; gone: boolean }[]; kept?: { at: number; work: Work } | null; at?: number; error?: string } };
};

/** Keeps the tool's work in the member's account, only when they ask; on the next device it comes by itself or asks. */
export function KeepButton({ set, labels: L, locale, className }: { set: KeepSet; labels: KeepLabels; locale: Locale; className: string }) {
  const me = useAccount().user?.id ?? null;
  const [state, setState] = useState<"off" | "on" | "paused">("off");
  const busy = useRef(false);
  // Tools write their starting state soon after they open, so "nothing here" is settled as the page opens.
  const [empty] = useState(() => typeof window !== "undefined" && !gather(set, get));
  const touched = useRef(false);

  const bring = useCallback(async () => {
    if (!me) return;
    const { data } = await ask(`?set=${set}`);
    if (!data.kept) return;
    sessionStorage.setItem(COMING, JSON.stringify({ set, who: me, ...data.kept }));
    sessionStorage.removeItem(LIST);
    location.reload();
  }, [me, set]);
  /** The account has something else than this device: the person says which one. */
  const choose = useCallback(async () => {
    if (await confirmNow({ title: L.differ, text: L.differText, confirmLabel: L.bring, mode: "forever", icon: <Cloud /> }, locale)) return bring();
    setState("paused");
  }, [L, locale, bring]);
  const push = useCallback(
    async (start: boolean, base?: number, last = false): Promise<boolean> => {
      if (!me || busy.current) return false;
      const work = gather(set, get);
      if (!work) return false;
      if (JSON.stringify(work).length > KEEP_MAX - 1000) return toast(L.big), false;
      busy.current = true;
      try {
        const { status, data } = await ask("", { op: "put", set, work, base: base ?? flags()[set]?.at ?? 0, start }, last);
        if (status === 200 && data.at) {
          setFlag(set, { who: me, at: data.at, mark: mark(work) });
          setState("on");
          return true;
        }
        if (data.error === "gone") {
          setFlag(set, null);
          setState("off");
        } else if (data.error === "newer") {
          if (last) setState("paused");
          else await choose();
        } else if (start) toast(L.failed);
      } catch {
        if (start) toast(L.failed);
      } finally {
        busy.current = false;
      }
      return false;
    },
    [me, set, L, choose],
  );

  // What the account has: asked once a visit, then again when this page comes back to the front.
  useEffect(() => {
    if (!me) return;
    let live = true;
    const touch = () => void (touched.current = true);
    document.addEventListener("input", touch);
    document.addEventListener("pointerdown", touch);
    const look = async (fresh: boolean) => {
      let sets: { set: string; at: number; gone: boolean }[] | undefined;
      try {
        const kept = fresh ? null : (JSON.parse(sessionStorage.getItem(LIST) ?? "null") as { who: string; sets: typeof sets } | null);
        if (kept?.who === me) sets = kept.sets;
      } catch {}
      if (!sets) {
        sets = (await ask("").catch(() => null))?.data.sets;
        if (sets) sessionStorage.setItem(LIST, JSON.stringify({ who: me, sets }));
      }
      if (!live || !sets) return;
      const there = sets.find((x) => x.set === set && !x.gone);
      const f = flags()[set];
      const mine = f?.who === me ? f : null;
      if (!there) {
        if (mine) setFlag(set, null);
        return setState("off");
      }
      const here = gather(set, get);
      if (mine && there.at <= mine.at) return setState("on");
      // Nothing of one's own here since the last time: the newer one simply comes.
      if (!here || (empty && !touched.current) || (mine && mark(here) === mine.mark)) return void bring();
      if (!fresh) await choose();
      else setState("paused");
    };
    if (brought === set) {
      brought = null;
      toast(L.brought);
      queueMicrotask(() => setState("on"));
    } else void look(!!flags()[set]);
    return () => {
      live = false;
      document.removeEventListener("input", touch);
      document.removeEventListener("pointerdown", touch);
    };
  }, [me, set, L, empty, bring, choose]);

  // While it is on: a change that has come to rest goes up.
  useEffect(() => {
    if (state !== "on") return;
    let before = "";
    const tick = (last: boolean) => {
      const now = mark(gather(set, get));
      const same = now === flags()[set]?.mark;
      if (!same && (last || now === before)) void push(false, undefined, last);
      before = now;
    };
    const id = window.setInterval(() => document.visibilityState === "visible" && tick(false), 5000);
    const hide = () => document.visibilityState === "hidden" && tick(true);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [state, set, push]);

  if (!me) return null;
  const press = async () => {
    if (state === "on") {
      if (!(await confirmNow({ title: L.stop, text: L.stopText, confirmLabel: L.stopYes, mode: "forever" }, locale))) return;
      const r = await ask("", { op: "drop", set }).catch(() => null);
      if (r?.status !== 200) return toast(L.failed);
      setFlag(set, null);
      sessionStorage.removeItem(LIST);
      setState("off");
      return toast(L.stopped);
    }
    if (state === "paused") {
      if (await confirmNow({ title: L.mine, text: L.mineText, confirmLabel: L.mineYes, mode: "forever", icon: <Cloud /> }, locale)) {
        if (await push(true, Date.now())) toast(L.kept);
      } else await choose();
      return;
    }
    if (!(await confirmNow({ title: L.ask, text: L.askText, confirmLabel: L.yes, mode: "forever", icon: <Cloud /> }, locale))) return;
    sessionStorage.removeItem(LIST);
    if (await push(true)) toast(L.kept);
  };
  const Icon = state === "on" ? CloudCheck : state === "paused" ? CloudAlert : Cloud;
  const label = state === "on" ? L.on : state === "paused" ? L.paused : L.off;
  return (
    <button type="button" data-keep={state} aria-label={label} title={label} onClick={() => void press()} className={cn(className, state === "on" && "text-success hover:text-success", state === "paused" && "text-warning hover:text-warning")}>
      <Icon className="size-5" />
    </button>
  );
}
