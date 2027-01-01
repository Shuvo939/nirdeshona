"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import { toast } from "@/components/community/toast";
import { flush, later, partsWaiting, resend, sure } from "@/lib/browser/course-outbox";
import type { LessonPart } from "@/lib/ict/left";
import type { LearnerState } from "@/lib/course-kit/learner";

import type { Outline } from "./course-shell-client";
import { useKit } from "./kit-context";

/** The course's access settings, the same for everyone (publicCourse in lib/ict/course). */
export type IctAccess = { id: string; slug: string; access: "free" | "pro" | "mixed"; proTools: string[]; /** Free practice sets of each item when the tests are Pro. */ freeSets: number; proLessons: string[]; previewLessons: string[]; priceBdt: number | null; compareBdt: number | null; popup: boolean; newsAt: string | null };
type Me = LearnerState | null;
type RecordResult = { ok: boolean; pro?: boolean; serial?: string | null; courseDone?: boolean };
type Ctx = {
  me: Me;
  course: IctAccess | null;
  loading: boolean;
  /** The last try to read it failed (what was there before stays). */
  failed: boolean;
  refresh: () => Promise<void>;
  /** The learner's new state, as the answer to something saved carries it; without one it is asked for. */
  take: (me: LearnerState | null | undefined) => void;
  record: (lesson: string, body: { done?: boolean; score?: number; total?: number; answers?: unknown[] }) => Promise<boolean>;
  recordFull: (lesson: string, body: { done?: boolean; score?: number; total?: number; answers?: unknown[] }) => Promise<RecordResult>;
  /** The course's chapters and lessons (titles, keys, what each lesson has to do). */
  outline: Outline;
  /** A part of a lesson was tried (sent once; guests are left out). */
  did: (lesson: string, part: LessonPart) => void;
  /** In the course? Null while that isn't known. Without enrolling only the demo lessons open. */
  enrolled: boolean | null;
  /** Is this lesson ("ch3/conversion") locked for the learner? */
  lessonLocked: (key: string) => boolean;
  /** Is this tool ("labs", "challenges", "playground", "tests", "tutor") locked for the learner? */
  toolLocked: (tool: string) => boolean;
  /** Is the practice set at this place in its item (from 1) locked for the learner? */
  setLocked: (n: number) => boolean;
};

const IctContext = createContext<Ctx>({
  me: null,
  course: null,
  loading: false,
  failed: false,
  refresh: async () => {},
  take: () => {},
  record: async () => false,
  recordFull: async () => ({ ok: false }),
  outline: [],
  did: () => {},
  enrolled: null,
  lessonLocked: () => false,
  toolLocked: () => false,
  setLocked: () => false,
});

/** What of a course is shut for a learner, as its pages show it (the server decides for itself, lib/course-kit/access.ts). */
export function locksOf(me: Me, course: IctAccess | null) {
  const pro = me?.tier === "pro";
  const enrolled = course ? !!me?.enrolled : null;
  const toolLocked = (tool: string) => !!course && (!enrolled || (!pro && course.proTools.includes(tool)));
  return {
    enrolled,
    toolLocked,
    lessonLocked: (key: string) => !!course && !course.previewLessons.includes(key) && (!enrolled || (!pro && course.proLessons.includes(key))),
    setLocked: (n: number) => toolLocked("tests") && (!enrolled || n > (course?.freeSets ?? 0)),
  };
}

/** A state from the server, with the parts tried that it can't have heard of yet. */
function withWaiting(me: LearnerState, api: string): LearnerState {
  const lessons = { ...me.lessons };
  for (const w of partsWaiting(api)) {
    if (!("part" in w)) continue;
    const l = lessons[w.lesson] ?? { done: false, best: 0, last: 0, total: 0, tries: 0, answers: null, history: [], parts: null };
    if (!l.parts?.includes(w.part)) lessons[w.lesson] = { ...l, parts: [...(l.parts ?? []), w.part] };
  }
  return { ...me, lessons };
}

/**
 * The student's progress for the course pages, fetched once per visit from the course's own API
 * (the pages themselves are the same static HTML for everyone).
 */
export function CourseMeProvider({ outline, children }: { outline: Outline; children: ReactNode }) {
  const kit = useKit();
  const { status, user } = useAccount();
  const [me, setMe] = useState<Me>(null);
  const [course, setCourse] = useState<IctAccess | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const refresh = useCallback(async () => {
    queueMicrotask(() => setLoading(true));
    const r = await fetch(`${kit.api}/me`, { cache: "no-store" }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as (Me & { course?: IctAccess | null }) | { user: null; course?: IctAccess | null } | null;
    // No answer: what is on the page stays.
    if (r?.ok && j) {
      setMe(j.user ? withWaiting(j as LearnerState, kit.api) : null);
      setCourse(j.course ?? null);
    }
    setFailed(!r?.ok || !j);
    setLoading(false);
  }, [kit]);
  const take = useCallback((state: LearnerState | null | undefined) => (state ? setMe(withWaiting(state, kit.api)) : void refresh()), [kit, refresh]);
  const uid = user?.id;
  useEffect(() => {
    if (status !== "ready") return;
    // First what an earlier visit couldn't send: the state then has it.
    queueMicrotask(() => void (uid ? resend(uid, kit.api).catch(() => false) : Promise.resolve(false)).then(refresh));
  }, [status, uid, refresh, kit]);
  // Back on the net: what waits goes now. Out of the course: small things aren't kept waiting.
  useEffect(() => {
    if (!uid) return;
    const online = () => void resend(uid, kit.api).then((came) => (came ? refresh() : undefined));
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("online", online);
      flush();
    };
  }, [uid, kit, refresh]);
  const now = useRef(me);
  const recordFull = useCallback(
    async (lesson: string, body: { done?: boolean; score?: number; total?: number; answers?: unknown[] }): Promise<RecordResult> => {
      // Nothing is kept for those who haven't enrolled (the server says the same).
      if (!user || !now.current?.enrolled) return { ok: false };
      const r = await sure(user.id, kit.api, "progress", { lesson, ...body });
      const j = (await r?.json().catch(() => null)) as { me?: LearnerState | null; course?: { serial: string | null; courseDone: boolean } | null; error?: string } | null;
      if (r?.ok) take(j?.me);
      else if (!r || r.status >= 500) toast(document.documentElement.lang === "en" ? "No connection. It is kept on this device and will be saved when you are back online." : "ইন্টারনেট নেই। এই ডিভাইসে রাখা হলো, সংযোগ ফিরলে নিজে থেকেই জমা হবে।", 6000);
      return { ok: !!r?.ok, pro: j?.error === "pro", serial: j?.course?.serial ?? null, courseDone: j?.course?.courseDone ?? false };
    },
    [user, take, kit],
  );
  const record = useCallback(async (lesson: string, body: { done?: boolean; score?: number; total?: number; answers?: unknown[] }) => (await recordFull(lesson, body)).ok, [recordFull]);
  // Tried before the progress had loaded: sent once it has.
  const early = useRef<[string, LessonPart][]>([]);
  const did = useCallback(
    (lesson: string, part: LessonPart) => {
      const m = now.current;
      if (!m) return void early.current.push([lesson, part]);
      if (!m.enrolled || m.lessons[lesson]?.parts?.includes(part) || !outline.some((c) => c.lessons.some((l) => l.key === lesson && l.parts.includes(part)))) return;
      const was = m.lessons[lesson] ?? { done: false, best: 0, last: 0, total: 0, tries: 0, answers: null, history: [], parts: null };
      const next = { ...m, lessons: { ...m.lessons, [lesson]: { ...was, parts: [...(was.parts ?? []), part] } } };
      now.current = next;
      setMe(next);
      later(kit.api, { lesson, part });
    },
    [outline, kit],
  );
  useEffect(() => {
    now.current = me;
    if (me) for (const [l, p] of early.current.splice(0)) queueMicrotask(() => did(l, p));
  }, [me, did]);
  const { enrolled, lessonLocked, toolLocked, setLocked } = useMemo(() => locksOf(me, course), [me, course]);
  return <IctContext.Provider value={{ me, course, loading, failed, refresh, take, record, recordFull, outline, did, enrolled, lessonLocked, toolLocked, setLocked }}>{children}</IctContext.Provider>;
}

export const useCourseMe = () => useContext(IctContext);
