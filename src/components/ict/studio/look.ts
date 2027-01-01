"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

import { readJson } from "./use-project";

/** How the studio is laid out on this device. Sizes: the left panel in px, the output in parts of a hundred. */
export type StudioLook = { side: number; out: number; low: number; below: boolean; open: string | null };
const KEY = "nd.studio.look";
const FIRST: StudioLook = { side: 248, out: 42, low: 40, below: false, open: "files" };

export function useLook() {
  const [look, setLook] = useState<StudioLook>(() => ({ ...FIRST, ...readJson<Partial<StudioLook>>(KEY) }));
  const change = useCallback(
    (p: Partial<StudioLook>) =>
      setLook((x) => {
        const n = { ...x, ...p };
        try {
          localStorage.setItem(KEY, JSON.stringify(n));
        } catch {}
        return n;
      }),
    [],
  );
  return [look, change] as const;
}

const WIDE = "(min-width: 64rem)";
/** A laptop's three columns; below that one part at a time. */
export const useWide = () =>
  useSyncExternalStore(
    (cb) => {
      const m = matchMedia(WIDE);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia(WIDE).matches,
    () => false,
  );

/** The part of the screen the phone's keyboard leaves free. */
export function useFreeScreen(on: boolean) {
  const [box, setBox] = useState<{ height: number; top: number } | null>(null);
  useEffect(() => {
    const v = window.visualViewport;
    if (!on || !v) return;
    const read = () => setBox({ height: Math.round(v.height), top: Math.round(v.offsetTop) });
    read();
    v.addEventListener("resize", read);
    v.addEventListener("scroll", read);
    return () => {
      v.removeEventListener("resize", read);
      v.removeEventListener("scroll", read);
    };
  }, [on]);
  return on ? box : null;
}
