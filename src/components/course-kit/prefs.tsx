"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { DEFAULTS, MAX_MARKS, type IctPrefs, type IctSettings, type MarkTag } from "@/lib/ict/prefs";

import { useCourseMe } from "./me";
import { useKit } from "./kit-context";

type Stored = IctPrefs & { uid: string | null };
type Ctx = IctPrefs & {
  set: (patch: Partial<IctSettings>) => void;
  /** Bookmark a lesson ("ch3/number-basics") under a tag, or take the bookmark away with null. */
  mark: (key: string, tag: MarkTag | null) => void;
  /** Take several bookmarks away at once. */
  unmark: (keys: string[]) => void;
};
const EMPTY: IctPrefs = { settings: DEFAULTS, marks: {} };
const PrefsContext = createContext<Ctx>({ ...EMPTY, set: () => {}, mark: () => {}, unmark: () => {} });
export const useCoursePrefs = () => useContext(PrefsContext);

function readLocal(KEY: string): Stored | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Stored | null;
    return v && typeof v === "object" ? { uid: v.uid ?? null, settings: { ...DEFAULTS, ...v.settings }, marks: v.marks ?? {} } : null;
  } catch {
    return null;
  }
}
function writeLocal(KEY: string, v: Stored) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* private mode */
  }
}

/**
 * The learner's course settings and bookmarks: this browser's copy at once, then the account's (from the course's API).
 * What a guest set is taken into the account at the first sign-in. The look is applied as data-ict-* on <html>.
 */
export function CoursePrefsProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAccount();
  const kit = useKit();
  const KEY = `${kit.store}.prefs`;
  const { me } = useCourseMe();
  const [prefs, setPrefs] = useState<IctPrefs>(EMPTY);
  const now = useRef<IctPrefs>(EMPTY);
  const touched = useRef(false);
  const joined = useRef<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback((p: IctPrefs) => {
    now.current = p;
    setPrefs(p);
  }, []);
  const send = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      void fetch(`${kit.api}/prefs`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(now.current), keepalive: true }).catch(() => null);
    }, 700);
  }, [kit]);

  useEffect(() => {
    const v = readLocal(KEY);
    if (v) queueMicrotask(() => !touched.current && show({ settings: v.settings, marks: v.marks }));
  }, [show, KEY]);

  const uid = me?.user.id ?? null;
  useEffect(() => {
    if (status !== "ready") return;
    if (!user) {
      // Someone signed out here: their choices stay with their account.
      if (readLocal(KEY)?.uid) {
        writeLocal(KEY, { ...EMPTY, uid: null });
        queueMicrotask(() => show(EMPTY));
      }
      joined.current = null;
      return;
    }
    if (!uid || joined.current === uid) return;
    joined.current = uid;
    const local = readLocal(KEY);
    const guest = local && !local.uid ? local : null;
    const server = me?.prefs ?? null;
    const early = touched.current ? now.current : null;
    const next: IctPrefs = {
      settings: early?.settings ?? server?.settings ?? guest?.settings ?? DEFAULTS,
      marks: { ...(guest?.marks ?? {}), ...(server?.marks ?? {}), ...(early?.marks ?? {}) },
    };
    writeLocal(KEY, { ...next, uid });
    queueMicrotask(() => show(next));
    if (early || (guest && (Object.keys(guest.marks).length > 0 || !server))) {
      now.current = next;
      send();
    }
  }, [status, user, uid, me, show, send, KEY]);

  const change = useCallback(
    (p: IctPrefs) => {
      touched.current = true;
      show(p);
      writeLocal(KEY, { ...p, uid: joined.current });
      if (joined.current) send();
    },
    [show, send, KEY],
  );
  const set = useCallback((patch: Partial<IctSettings>) => change({ ...now.current, settings: { ...now.current.settings, ...patch } }), [change]);
  const mark = useCallback(
    (key: string, tag: MarkTag | null) => {
      const marks = { ...now.current.marks };
      if (!tag) delete marks[key];
      else if (marks[key] || Object.keys(marks).length < MAX_MARKS) marks[key] = { tag, at: marks[key]?.at ?? new Date().toISOString() };
      change({ ...now.current, marks });
    },
    [change],
  );
  const unmark = useCallback(
    (keys: string[]) => {
      const marks = { ...now.current.marks };
      for (const k of keys) delete marks[k];
      change({ ...now.current, marks });
    },
    [change],
  );

  const s = prefs.settings;
  useEffect(() => {
    const d = document.documentElement.dataset;
    d.ictSpacing = s.spacing;
    d.ictPaper = s.paper;
    d.ictMode = s.mode;
    d.ictMotion = s.motion ? "on" : "off";
    d.ictBoard = s.board ? "on" : "off";
    d.ictPractice = s.practice ? "on" : "off";
    return () => {
      for (const k of ["ictSpacing", "ictPaper", "ictMode", "ictMotion", "ictBoard", "ictPractice"]) delete d[k];
    };
  }, [s]);

  const value = useMemo(() => ({ ...prefs, set, mark, unmark }), [prefs, set, mark, unmark]);
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}
