"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import type { LessonPart } from "@/lib/ict/left";
import type { IctSummary } from "@/lib/ict/progress";

import type { Outline } from "./course-shell-client";
import { useKit } from "./kit-context";

/** The course's access settings, the same for everyone (publicCourse in lib/ict/course). */
export type IctAccess = { id: string; slug: string; access: "free" | "pro" | "mixed"; proTools: string[]; /** Free practice sets of each item when the tests are Pro. */ freeSets: number; proLessons: string[]; previewLessons: string[]; priceBdt: number | null; compareBdt: number | null; popup: boolean; newsAt: string | null };
type Me = (IctSummary & { user: { id: string; name: string }; tier: "free" | "pro"; enrolled: boolean; completed: boolean; serial: string | null }) | null;
type RecordResult = { ok: boolean; pro?: boolean; serial?: string | null; courseDone?: boolean };
type Ctx = {
  me: Me;
  course: IctAccess | null;
  loading: boolean;
  /** The last try to read it failed (what was there before stays). */
  failed: boolean;
  refresh: () => Promise<void>;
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
  record: async () => false,
  recordFull: async () => ({ ok: false }),
  outline: [],
  did: () => {},
  enrolled: null,
  lessonLocked: () => false,
  toolLocked: () => false,
  setLocked: () => false,
});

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
      setMe(j.user ? (j as Me) : null);
      setCourse(j.course ?? null);
    }
    setFailed(!r?.ok || !j);
    setLoading(false);
  }, [kit]);
  const uid = user?.id;
  useEffect(() => {
    if (status !== "ready") return;
    queueMicrotask(() => void refresh());
  }, [status, uid, refresh]);
  const now = useRef(me);
  const recordFull = useCallback(
    async (lesson: string, body: { done?: boolean; score?: number; total?: number; answers?: unknown[] }): Promise<RecordResult> => {
      // Nothing is kept for those who haven't enrolled (the server says the same).
      if (!user || !now.current?.enrolled) return { ok: false };
      const r = await fetch(`${kit.api}/progress`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lesson, ...body }) }).catch(() => null);
      const j = (await r?.json().catch(() => null)) as { course?: { serial: string | null; courseDone: boolean } | null; error?: string } | null;
      if (r?.ok) void refresh();
      return { ok: !!r?.ok, pro: j?.error === "pro", serial: j?.course?.serial ?? null, courseDone: j?.course?.courseDone ?? false };
    },
    [user, refresh, kit],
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
      void fetch(`${kit.api}/progress`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lesson, part }), keepalive: true }).catch(() => {});
    },
    [outline, kit],
  );
  useEffect(() => {
    now.current = me;
    if (me) for (const [l, p] of early.current.splice(0)) queueMicrotask(() => did(l, p));
  }, [me, did]);
  const pro = me?.tier === "pro";
  const enrolled = course ? !!me?.enrolled : null;
  const lessonLocked = useCallback((key: string) => !!course && !course.previewLessons.includes(key) && (!enrolled || (!pro && course.proLessons.includes(key))), [course, pro, enrolled]);
  const toolLocked = useCallback((tool: string) => !!course && (!enrolled || (!pro && course.proTools.includes(tool))), [course, pro, enrolled]);
  const setLocked = useCallback((n: number) => toolLocked("tests") && (!enrolled || n > (course?.freeSets ?? 0)), [toolLocked, course, enrolled]);
  return <IctContext.Provider value={{ me, course, loading, failed, refresh, record, recordFull, outline, did, enrolled, lessonLocked, toolLocked, setLocked }}>{children}</IctContext.Provider>;
}

export const useCourseMe = () => useContext(IctContext);
