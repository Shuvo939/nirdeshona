"use client";

import { Mic } from "@/components/icons";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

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
 * a plain search form (no `onText`) is sent, so the results come at once. Hidden where the browser
 * has no speech recognition.
 */
export function VoiceButton({ className, label, onText, onStart, onError, submit = true, english }: { className?: string; label?: string; onText?: (text: string) => void; onStart?: () => void; onError?: (code: string) => void; submit?: boolean; /** What is searched has English names, whatever the page speaks. */ english?: boolean }) {
  const supported = useSyncExternalStore(noop, () => !!ctor(), () => false);
  const [on, setOn] = useState(false);
  const rec = useRef<Rec | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => () => rec.current?.abort(), []);
  if (!supported) return null;

  const lang = typeof document !== "undefined" && document.documentElement.lang.startsWith("en") ? "en" : "bn";
  const L = label ?? (lang === "en" ? (on ? "Listening… tap to stop" : "Search by voice") : on ? "শুনছি… থামাতে চাপুন" : "কণ্ঠে খুঁজুন");

  const start = () => {
    if (on) return rec.current?.stop();
    const C = ctor();
    if (!C) return;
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
      // "aborted" is our own stop; anything else is worth telling the learner.
      if (e.error !== "aborted") onError?.(e.error);
    };
    r.onend = () => {
      setOn(false);
      if (!text || onText || !submit) return;
      input?.focus();
      const form = input?.closest("form");
      if (form) form.requestSubmit();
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
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground",
        on && "animate-pulse bg-danger-soft text-danger hover:bg-danger-soft hover:text-danger",
        className,
      )}
    >
      <Mic className="size-[18px]" />
    </button>
  );
}
