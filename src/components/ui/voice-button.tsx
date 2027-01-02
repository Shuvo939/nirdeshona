"use client";

import { useAccount } from "@/components/account/account-provider";
import { Loader2, Mic } from "@/components/icons";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";
import type { Recording } from "@/lib/voice/record";

/* The browser's speech recognition (Chrome, Edge, Safari, Samsung Internet). Not typed in lib.dom. */
type Rec = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
type RecCtor = new () => Rec;
const ctor = (): RecCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};
const noop = () => () => {};
/** The browser has it by name but can't do it here (Brave, some Android browsers): from then on a recording is used. */
let broken = false;
const BROKEN = new Set(["network", "service-not-allowed", "language-not-supported"]);
const canRecord = () => typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof OfflineAudioContext !== "undefined";

const TOLD = "nd.voice.told";
const SAY = {
  bn: {
    find: "কণ্ঠে খুঁজুন", on: "শুনছি… থামাতে চাপুন", busy: "কথা লেখা হচ্ছে…",
    askTitle: "কথা লেখায় বদলাতে পাঠাব?", askText: "এই ব্রাউজার নিজে কথা চিনতে পারে না। তাই আপনার রেকর্ডিং (সর্বোচ্চ ৩০ সেকেন্ড) Cloudflare-এ গিয়ে লেখা হয়ে ফিরবে। রেকর্ডিং কোথাও জমা থাকে না।", yes: "ঠিক আছে", no: "এখন না",
    "not-allowed": "মাইক্রোফোনের অনুমতি বন্ধ। ব্রাউজারের ঠিকানার পাশের তালা চিহ্নে চাপ দিয়ে চালু করুন।", "no-speech": "কোনো কথা শোনা যায়নি। আবার বলুন।", used: "আজকের মতো কণ্ঠে লেখা শেষ। কাল আবার পারবেন।", failed: "কথা লেখায় বদলানো গেল না। আবার চেষ্টা করুন বা টাইপ করুন।",
  },
  en: {
    find: "Search by voice", on: "Listening… tap to stop", busy: "Writing it down…",
    askTitle: "Send your voice to be written down?", askText: "This browser can't write down speech itself. Your recording (30 seconds at most) goes to Cloudflare and comes back as text. It is not stored anywhere.", yes: "OK", no: "Not now",
    "not-allowed": "The microphone is blocked. Allow it from the lock icon in the address bar.", "no-speech": "Nothing was heard. Please try again.", used: "That's all the voice typing for today. You can use it again tomorrow.", failed: "That couldn't be written down. Try again, or type it.",
  },
};

/** Put text in an input so React (controlled inputs) and plain forms both see it. */
function fill(input: HTMLInputElement | HTMLTextAreaElement, text: string) {
  const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/** The search box this button belongs to: the nearest text input around it. */
function findInput(from: HTMLElement | null): HTMLInputElement | HTMLTextAreaElement | null {
  let el = from?.parentElement ?? null;
  for (let i = 0; el && i < 5; i++, el = el.parentElement) {
    const hit = el.querySelector<HTMLInputElement>('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"])');
    if (hit) return hit;
  }
  return null;
}

/**
 * A mic button for a search box: speak instead of typing (Bangla on the Bangla site, English on /en).
 * Place it next to the input. The words go into the input as they are heard; when speaking stops,
 * a plain search form (no `onText`) is sent, so the results come at once. Where the browser has no speech
 * recognition, a member's short recording is written down by our server (api/voice, a switch in the settings);
 * anybody else doesn't see the button there. Hearing text read aloud is the other half: lib/voice/say.
 */
export function VoiceButton({ className, label, onText, onStart, onError, submit = true, english }: { className?: string; label?: string; onText?: (text: string) => void; onStart?: () => void; onError?: (code: string) => void; submit?: boolean; /** What is searched has English names, whatever the page speaks. */ english?: boolean }) {
  const member = !!useAccount().user?.voice;
  const native = useSyncExternalStore(noop, () => !!ctor(), () => false);
  const recorder = useSyncExternalStore(noop, canRecord, () => false);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const rec = useRef<Rec | null>(null);
  const taking = useRef<Recording | null>(null);
  const gone = useRef(false);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      rec.current?.abort();
      taking.current?.cancel();
    };
  }, []);
  if (!native && !(recorder && member)) return null;

  const lang = typeof document !== "undefined" && document.documentElement.lang.startsWith("en") ? "en" : "bn";
  const T = SAY[lang];
  const L = busy ? T.busy : on ? T.on : (label ?? T.find);

  /** The words are all there: a plain search form is sent. */
  const finish = (input: ReturnType<typeof findInput>, text: string) => {
    if (!text || onText || !submit) return;
    input?.focus();
    input?.closest("form")?.requestSubmit();
  };
  const tell = async (code: "not-allowed" | "no-speech" | "used" | "failed") => {
    // Places with a line of their own say the usual things there.
    if (onError && code !== "used") return onError(code);
    (await import("@/components/community/toast")).toast(T[code]);
  };

  const recordIt = async () => {
    let told = false;
    try {
      told = !!localStorage.getItem(TOLD);
    } catch {}
    if (!told) {
      const { confirmNow } = await import("@/components/ui/confirm");
      if (!(await confirmNow({ title: T.askTitle, text: T.askText, confirmLabel: T.yes, cancelLabel: T.no, icon: <Mic className="size-5" /> }, lang))) return;
      try {
        localStorage.setItem(TOLD, "1");
      } catch {}
    }
    const input = findInput(btn.current);
    onStart?.();
    onError?.("");
    try {
      const { record } = await import("@/lib/voice/record");
      const r = await record();
      if (gone.current) return r.cancel();
      taking.current = r;
      setOn(true);
      const file = await r.done.finally(() => (setOn(false), (taking.current = null)));
      if (gone.current) return;
      if (!file) return void tell("no-speech");
      setBusy(true);
      const res = await fetch(`/api/voice?lang=${english ? "en" : lang}`, { method: "POST", headers: { "content-type": "audio/wav" }, body: file });
      const out = (await res.json().catch(() => null)) as { text?: string; error?: string } | null;
      if (gone.current) return;
      if (!res.ok || !out) return void tell(out?.error === "used_up" ? "used" : "failed");
      if (!out.text) return void tell("no-speech");
      if (onText) onText(out.text);
      else if (input) fill(input, out.text);
      finish(input, out.text);
    } catch (err) {
      if (!gone.current) void tell(err instanceof DOMException && err.name === "NotAllowedError" ? "not-allowed" : "failed");
    } finally {
      setBusy(false);
    }
  };

  const start = () => {
    if (on) return taking.current ? taking.current.stop() : rec.current?.stop();
    if (busy) return;
    const C = ctor();
    if (!C || (broken && recorder && member)) return void recordIt();
    const r = new C();
    r.lang = english || lang === "en" ? "en-US" : "bn-BD";
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.continuous = false;
    const input = findInput(btn.current);
    let text = "";
    r.onresult = (e) => {
      text = Array.from(e.results).map((x) => x[0]?.transcript ?? "").join("").trim();
      if (onText) onText(text);
      else if (input) fill(input, text);
    };
    r.onerror = (e) => {
      setOn(false);
      if (BROKEN.has(e.error)) broken = true;
      if (broken && recorder && member) return void recordIt();
      // "aborted" is our own stop; anything else is worth telling the learner.
      if (e.error !== "aborted") onError?.(e.error);
    };
    r.onend = () => {
      setOn(false);
      finish(input, text);
    };
    rec.current = r;
    onStart?.();
    onError?.("");
    setOn(true);
    try {
      r.start();
    } catch {
      setOn(false);
      onError?.("start");
    }
  };

  return (
    <button
      ref={btn}
      type="button"
      onClick={start}
      aria-label={L}
      title={L}
      aria-pressed={on}
      aria-busy={busy}
      data-voice
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground",
        on && "animate-pulse bg-danger-soft text-danger hover:bg-danger-soft hover:text-danger",
        className,
      )}
    >
      {busy ? <Loader2 className="size-[18px] animate-spin" /> : <Mic className="size-[18px]" />}
    </button>
  );
}
