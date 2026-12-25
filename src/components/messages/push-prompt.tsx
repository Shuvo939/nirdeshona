"use client";

import { BellRing, Loader2, Share, X } from "@/components/icons";
import { useEffect, useState } from "react";

import type { Dict } from "@/lib/i18n/dict";

type L = Dict["messages"]["push"];
type State = "unsupported" | "default" | "granted" | "denied";

const supported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** iPhone/iPad Safari outside the home-screen app: push only works once the site is installed. */
const iosBrowser = () => {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  return ios && !installed;
};

function keyBytes(b64: string) {
  const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Register the worker, subscribe this browser and save the subscription. */
export async function enablePush(): Promise<boolean> {
  if (!supported()) return false;
  const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  const res = await fetch("/api/push");
  const { key } = (await res.json()) as { key: string | null };
  if (!key) return false;
  let sub = await reg.pushManager.getSubscription();
  // A subscription made with another key (keys rotated) must be replaced.
  const current = sub?.options.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
  const want = keyBytes(key);
  if (sub && (!current || current.length !== want.length || current.some((b, i) => b !== want[i]))) {
    await sub.unsubscribe().catch(() => {});
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: want });
  const save = await fetch("/api/push", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub.toJSON()) });
  return save.ok;
}

export async function disablePush() {
  const reg = await navigator.serviceWorker?.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await fetch("/api/push", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}

function usePermission(): [State | null, (s: State) => void] {
  const [state, setState] = useState<State | null>(null);
  useEffect(() => {
    queueMicrotask(() => setState(supported() ? (Notification.permission as State) : "unsupported"));
  }, []);
  return [state, setState];
}

/**
 * The card above the conversation list: asks once (until "Later"); when permission was already
 * given, quietly makes sure this browser's subscription is saved.
 */
export function PushPrompt({ L, userId }: { L: L; userId?: string | null }) {
  const [state, setState] = usePermission();
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Per account: after someone else signs in here, this browser's subscription moves to them.
    const synced = `nd.push.synced:${userId ?? "?"}`;
    if (state === "granted" && userId && !sessionStorage.getItem(synced)) {
      sessionStorage.setItem(synced, "1");
      void enablePush().catch(() => {});
    }
    if (state === "default" || (state === "unsupported" && iosBrowser()))
      queueMicrotask(() => setHidden(Number(localStorage.getItem("nd.push.later") || 0) > Date.now()));
  }, [state, userId]);

  const later = () => {
    localStorage.setItem("nd.push.later", String(Date.now() + 7 * 86_400_000));
    setHidden(true);
  };

  if (hidden || (state !== "default" && state !== "unsupported")) return null;
  if (state === "unsupported")
    return (
      <div className="m-3 flex items-start gap-3 rounded-2xl bg-muted p-3.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card">
          <Share className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{L.iosTitle}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{L.iosText}</p>
        </div>
        <button type="button" aria-label={L.later} onClick={later} className="text-muted-foreground hover:text-foreground">
          <X className="size-4" />
        </button>
      </div>
    );
  return (
    <div className="m-3 flex items-start gap-3 rounded-2xl bg-muted p-3.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card">
        <BellRing className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{L.title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{L.text}</p>
        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const p = await Notification.requestPermission().catch(() => "denied" as const);
              if (p === "granted") await enablePush().catch(() => false);
              setBusy(false);
              setState(p as State);
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
          >
            {busy && <Loader2 className="size-3.5 animate-spin" />}
            {L.enable}
          </button>
          <button
            type="button"
            onClick={later}
            className="h-8 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-card"
          >
            {L.later}
          </button>
        </div>
      </div>
      <button type="button" aria-label={L.later} onClick={() => setHidden(true)} className="text-muted-foreground hover:text-foreground">
        <X className="size-4" />
      </button>
    </div>
  );
}

/** On/off for this browser (messages settings). */
export function PushSwitch({ L }: { L: L }) {
  const [state, setState] = usePermission();
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (state !== "granted") return;
    void navigator.serviceWorker
      .getRegistration()
      .then((r) => r?.pushManager.getSubscription())
      .then((s) => setOn(!!s))
      .catch(() => setOn(false));
  }, [state]);

  if (state === null) return null;
  if (state === "unsupported") return <p className="text-sm text-muted-foreground">{L.unsupported}</p>;
  if (state === "denied") return <p className="text-sm text-muted-foreground">{L.denied}</p>;
  const active = state === "granted" && on;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3">
      <span className="flex items-center gap-2 text-sm font-medium">
        <BellRing className="size-4" /> {active ? L.on : L.off}
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          if (active) {
            await disablePush();
            setOn(false);
          } else {
            const p = state === "granted" ? "granted" : await Notification.requestPermission().catch(() => "denied" as const);
            if (p === "granted") setOn(await enablePush().catch(() => false));
            setState(p as State);
          }
          setBusy(false);
        }}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted disabled:opacity-60"
      >
        {busy && <Loader2 className="size-4 animate-spin" />}
        {active ? L.turnOff : L.enable}
      </button>
    </div>
  );
}
