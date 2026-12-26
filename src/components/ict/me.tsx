"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import type { IctSummary } from "@/lib/ict/progress";

/** The course's access settings, the same for everyone (publicCourse in lib/ict/course). */
export type IctAccess = { id: string; slug: string; access: "free" | "pro" | "mixed"; proTools: string[]; proLessons: string[]; previewLessons: string[]; priceBdt: number | null; compareBdt: number | null; popup: boolean; newsAt: string | null };
type Me = (IctSummary & { user: { id: string; name: string }; tier: "free" | "pro"; enrolled: boolean; completed: boolean; serial: string | null }) | null;
type RecordResult = { ok: boolean; pro?: boolean; serial?: string | null; courseDone?: boolean };
type Ctx = {
  me: Me;
  course: IctAccess | null;
  loading: boolean;
  refresh: () => Promise<void>;
  record: (lesson: string, body: { done?: boolean; score?: number; total?: number; answers?: unknown[] }) => Promise<boolean>;
  recordFull: (lesson: string, body: { done?: boolean; score?: number; total?: number; answers?: unknown[] }) => Promise<RecordResult>;
  /** Is this lesson ("ch3/conversion") locked for the learner? */
  lessonLocked: (key: string) => boolean;
  /** Is this tool ("labs", "challenges", "playground", "tests", "tutor") locked for the learner? */
  toolLocked: (tool: string) => boolean;
};

const IctContext = createContext<Ctx>({
  me: null,
  course: null,
  loading: false,
  refresh: async () => {},
  record: async () => false,
  recordFull: async () => ({ ok: false }),
  lessonLocked: () => false,
  toolLocked: () => false,
});

/**
 * The student's HSC ICT progress for the course pages, fetched once per visit from /api/ict/me
 * (the pages themselves are the same static HTML for everyone).
 */
export function IctMeProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAccount();
  const [me, setMe] = useState<Me>(null);
  const [course, setCourse] = useState<IctAccess | null>(null);
  const [loading, setLoading] = useState(false);
  const refresh = useCallback(async () => {
    queueMicrotask(() => setLoading(true));
    const r = await fetch("/api/ict/me", { cache: "no-store" }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as (Me & { course?: IctAccess | null }) | { user: null; course?: IctAccess | null } | null;
    setMe(j && j.user ? (j as Me) : null);
    setCourse(j?.course ?? null);
    setLoading(false);
  }, []);
  const uid = user?.id;
  useEffect(() => {
    if (status !== "ready") return;
    queueMicrotask(() => void refresh());
  }, [status, uid, refresh]);
  const recordFull = useCallback(
    async (lesson: string, body: { done?: boolean; score?: number; total?: number; answers?: unknown[] }): Promise<RecordResult> => {
      if (!user) return { ok: false };
      const r = await fetch("/api/ict/progress", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lesson, ...body }) }).catch(() => null);
      const j = (await r?.json().catch(() => null)) as { course?: { serial: string | null; courseDone: boolean } | null; error?: string } | null;
      if (r?.ok) void refresh();
      return { ok: !!r?.ok, pro: j?.error === "pro", serial: j?.course?.serial ?? null, courseDone: j?.course?.courseDone ?? false };
    },
    [user, refresh],
  );
  const record = useCallback(async (lesson: string, body: { done?: boolean; score?: number; total?: number; answers?: unknown[] }) => (await recordFull(lesson, body)).ok, [recordFull]);
  const pro = me?.tier === "pro";
  const lessonLocked = useCallback((key: string) => !!course && !pro && course.proLessons.includes(key), [course, pro]);
  const toolLocked = useCallback((tool: string) => !!course && !pro && course.proTools.includes(tool), [course, pro]);
  return <IctContext.Provider value={{ me, course, loading, refresh, record, recordFull, lessonLocked, toolLocked }}>{children}</IctContext.Provider>;
}

export const useIctMe = () => useContext(IctContext);
