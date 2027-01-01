"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { keepVersion, type Version } from "@/lib/browser/code-versions";
import { hidden, mainFile, type PFile, type ProjectKind } from "@/lib/ict/studio";

export type Project = { id: string; title: string; kind: ProjectKind; files: PFile[] };
export type SaveState = "saved" | "saving" | "dirty" | "error" | "offline";

/** The project as this device last had it: `sent` false while the server hasn't got it. */
type Copy = { title: string; files: PFile[]; at: number; sent: boolean };
const COPY = (id: string) => `nd.studio.copy.${id}`;
/** The project worked on last, and where in it. */
export const LAST = "nd.studio.last";
export type Last = { id: string; file: string; line: number };

export function readJson<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}
function writeCopy(id: string, c: Copy) {
  const put = () => localStorage.setItem(COPY(id), JSON.stringify(c));
  try {
    put();
  } catch {
    // Full: copies the server has go, the oldest first.
    const old = Object.keys(localStorage).filter((k) => k.startsWith("nd.studio.copy.") && k !== COPY(id));
    for (const k of old) if (readJson<Copy>(k)?.sent) localStorage.removeItem(k);
    try {
      put();
    } catch {}
  }
}
export const forgetCopy = (id: string) => {
  try {
    localStorage.removeItem(COPY(id));
  } catch {}
};
/** Only the ten newest copies stay. */
function trimCopies() {
  const all = Object.keys(localStorage).filter((k) => k.startsWith("nd.studio.copy."));
  for (const k of all.map((k) => ({ k, c: readJson<Copy>(k) })).filter((x) => x.c?.sent !== false).sort((a, b) => (b.c?.at ?? 0) - (a.c?.at ?? 0)).slice(10)) localStorage.removeItem(k.k);
}

/** What this device holds and the server doesn't, or anything it holds while there is no internet. */
function start(p: Project): { p: Project; restored: boolean } {
  const c = readJson<Copy>(COPY(p.id));
  if (!c?.files?.length || (c.sent && navigator.onLine)) return { p, restored: false };
  return { p: { ...p, title: c.title, files: c.files }, restored: !c.sent };
}

/**
 * A saved project being worked on: its files, which one is open, and saving by itself. Each change is on this device at once
 * and on the server a moment later; what could not be sent waits here and goes when the internet is back.
 */
export function useProject(p0: Project) {
  const [first] = useState(() => start(p0));
  const [p, setP] = useState(first.p);
  const [state, setState] = useState<SaveState>(first.restored ? "dirty" : "saved");
  const [last] = useState(() => {
    const l = readJson<Last>(LAST);
    return l?.id === p0.id && first.p.files.some((f) => f.name === l.file) ? l : null;
  });
  const [active, setActive] = useState(last?.file ?? mainFile(p0.kind, first.p.files));
  // Files put in from outside the editors (a sample, an earlier version): the editors start again with them.
  const [gen, setGen] = useState(0);
  const now = useRef(p);
  const sentAs = useRef(first.restored ? "" : JSON.stringify([p.title, p.files]));
  const going = useRef(false);

  const send = useCallback(async (leaving = false) => {
    const { id, title, files } = now.current;
    const text = JSON.stringify([title, files]);
    if (text === sentAs.current || (going.current && !leaving)) return;
    going.current = true;
    if (!leaving) setState("saving");
    const body = JSON.stringify({ title, files });
    // `keepalive` lets it finish after the page is gone; browsers take only 64 KB that way.
    const r = await fetch(`/api/ict/projects/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body, keepalive: leaving && body.length < 60_000 }).catch(() => null);
    going.current = false;
    if (!r?.ok) return setState(navigator.onLine ? "error" : "offline");
    sentAs.current = text;
    const same = JSON.stringify([now.current.title, now.current.files]) === text;
    if (same) writeCopy(id, { title, files, at: Date.now(), sent: true });
    setState(same ? "saved" : "dirty");
  }, []);

  useEffect(() => {
    now.current = p;
    const text = JSON.stringify([p.title, p.files]);
    if (text === sentAs.current) return;
    writeCopy(p.id, { title: p.title, files: p.files, at: Date.now(), sent: false });
    queueMicrotask(() => setState((s) => (s === "saving" ? s : "dirty")));
    const t = setTimeout(() => void send(), 1200);
    return () => clearTimeout(t);
  }, [p, send]);
  // Typed while the last one was on its way, or it failed: once more.
  useEffect(() => {
    if (state !== "dirty" && state !== "error" && state !== "offline") return;
    const t = setTimeout(() => void send(), state === "dirty" ? 1500 : 20_000);
    return () => clearTimeout(t);
  }, [state, send]);
  useEffect(() => {
    const back = () => void send();
    const leave = () => document.visibilityState === "hidden" && void send(true);
    window.addEventListener("online", back);
    document.addEventListener("visibilitychange", leave);
    try {
      trimCopies();
      if (!readJson(COPY(p0.id))) writeCopy(p0.id, { title: p0.title, files: p0.files, at: Date.now(), sent: true });
    } catch {}
    return () => {
      window.removeEventListener("online", back);
      document.removeEventListener("visibilitychange", leave);
      void send(true);
    };
  }, [send, p0]);

  const setFiles = useCallback((next: PFile[] | ((f: PFile[]) => PFile[])) => setP((x) => ({ ...x, files: typeof next === "function" ? next(x.files) : next })), []);
  const setCode = useCallback((name: string, code: string) => setFiles((fs) => (fs.some((f) => f.name === name && f.code !== code) ? fs.map((f) => (f.name === name ? { ...f, code } : f)) : fs)), [setFiles]);
  const shown = p.files.filter((f) => !hidden(f.name));
  const file = shown.find((f) => f.name === active) ?? shown[0];
  return {
    ...p,
    shown,
    file,
    active: file?.name ?? "",
    setActive,
    setTitle: useCallback((title: string) => setP((x) => ({ ...x, title: title.trim().slice(0, 80) || x.title })), []),
    setFiles,
    setCode,
    /** All files at once; the editors start again with them. */
    replace: useCallback(
      (files: PFile[]) => {
        setFiles(files);
        setActive(mainFile(p0.kind, files));
        setGen((g) => g + 1);
      },
      [setFiles, p0.kind],
    ),
    keep: (why: Version["why"]) => keepVersion(p.id, why, now.current.files),
    gen,
    state,
    save: () => void send(),
    restored: first.restored,
    firstLine: last?.line ?? 0,
  };
}
export type ProjectStore = ReturnType<typeof useProject>;
