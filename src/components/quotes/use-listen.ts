"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/*
 * Reading a quote aloud with the device's own voice: free, and nothing leaves the device. A device without
 * a voice for the quote's language gets no button at all, rather than a wrong accent.
 */
const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);

function onVoices(change: () => void) {
  const s = synth();
  s?.addEventListener?.("voiceschanged", change);
  return () => s?.removeEventListener?.("voiceschanged", change);
}
const voiceFor = (lang: string) => synth()?.getVoices().find((v) => v.lang.toLowerCase().replace("_", "-").split("-")[0] === lang) ?? null;

export function useListen(lang: string) {
  const can = useSyncExternalStore(onVoices, () => !!voiceFor(lang), () => false);
  const [speaking, setSpeaking] = useState(false);

  /** What is being read: cancelling also ends a reading, and must not lead on to the next. */
  const last = useRef<SpeechSynthesisUtterance | null>(null);
  const stop = useCallback(() => {
    last.current = null;
    synth()?.cancel();
    setSpeaking(false);
  }, []);
  const speak = useCallback(
    (text: string, { rate = 0.92, then }: { rate?: number; /** When it was read to its end, not when it was stopped. */ then?: () => void } = {}) => {
      const s = synth();
      const voice = voiceFor(lang);
      if (!s || !voice) return;
      last.current = null;
      s.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = rate;
      u.onerror = () => setSpeaking(false);
      u.onend = () => {
        if (last.current !== u) return;
        setSpeaking(false);
        then?.();
      };
      last.current = u;
      setSpeaking(true);
      s.speak(u);
    },
    [lang],
  );
  // Leaving the page or closing the view ends the reading.
  useEffect(() => () => synth()?.cancel(), []);
  return { can, speaking, speak, stop };
}
