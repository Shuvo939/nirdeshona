import { useCallback, useEffect, useRef, useState } from "react";

import { accountKey } from "@/lib/account-storage";

/*
 * What someone is typing in a study tool, kept on this device: a reload, signing in or running out
 * of credits loses nothing. A guest's draft goes with them into the account they sign in to.
 * And the hand-over of a text from one tool to the next.
 */

const mine = (tool: string, userId: string) => accountKey(`nd.study.draft.${tool}`, userId);
const guest = (tool: string) => `nd.draft.${tool}`;

function read<T>(key: string): T | null {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
    return v && typeof v === "object" ? v : null;
  } catch {
    return null;
  }
}

/** State that survives the page. `ready` is false until the saved draft has been looked for (after hydration). */
export function useDraft<T extends object>(tool: string, userId: string | null, empty: T, start?: T | null) {
  const [value, setValue] = useState<T>(start ?? empty);
  const [ready, setReady] = useState(false);
  const own = !!start;
  const first = useRef(empty);
  /** Writes the last change, while it waits for the pause in typing. */
  const unsaved = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!own) {
      const g = read<Partial<T>>(guest(tool));
      const saved = userId ? (g ?? read<Partial<T>>(mine(tool, userId))) : g;
      if (saved) setValue({ ...first.current, ...saved });
      if (userId && g)
        try {
          localStorage.removeItem(guest(tool));
        } catch {
          /* private mode */
        }
    }
    setReady(true);
  }, [tool, userId, own]);

  useEffect(() => {
    if (!ready) return;
    const write = () => {
      unsaved.current = null;
      try {
        const key = userId ? mine(tool, userId) : guest(tool);
        if (JSON.stringify(value) === JSON.stringify(first.current)) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* full or private: only this visit keeps it */
      }
    };
    unsaved.current = write;
    const t = window.setTimeout(write, 400);
    return () => window.clearTimeout(t);
  }, [value, ready, tool, userId]);

  // Leaving right after the last change: kept at once.
  useEffect(() => {
    const flush = () => unsaved.current?.();
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  const change = useCallback((p: Partial<T>) => setValue((v) => ({ ...v, ...p })), []);
  const reset = useCallback(() => setValue(first.current), []);
  return { value, change, reset, ready };
}

let files: File[] = [];
/** Files chosen in one place (Disha's box, the tools' home) for the tool that opens next. They never leave the page. */
export const handFiles = (f: File[]) => void (files = f);
export const handFile = (f: File) => handFiles([f]);
/** The files waiting, once; with `type` ("image/") only if they are of that kind. */
export function takeFiles(type = ""): File[] {
  const mine = files.filter((f) => f.type.startsWith(type));
  files = [];
  return mine;
}
export const takeFile = (): File | null => takeFiles()[0] ?? null;

const HAND = "nd.study.hand";
/** Gives a text to the tool that is opened next. */
export function handOver(to: string, data: { text: string; title?: string; /** What the question is worth. */ marks?: number; /** The four answers of a creative question, when it is one. */ creative?: string[] }) {
  try {
    sessionStorage.setItem(HAND, JSON.stringify({ to, ...data }));
  } catch {
    /* private mode: they paste it themselves */
  }
}
/** The text another tool sent here, once. */
export function takeOver(to: string): { text: string; title?: string; marks?: number; creative?: string[] } | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(HAND) ?? "null") as { to: string; text: string; title?: string; marks?: number; creative?: string[] } | null;
    if (v?.to !== to || typeof v.text !== "string") return null;
    sessionStorage.removeItem(HAND);
    return { text: v.text, title: v.title, marks: v.marks, ...(Array.isArray(v.creative) ? { creative: v.creative.map(String) } : {}) };
  } catch {
    return null;
  }
}
