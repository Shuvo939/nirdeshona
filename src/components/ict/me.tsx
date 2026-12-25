"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { useAccount } from "@/components/account/account-provider";
import type { IctSummary } from "@/lib/ict/progress";

type Me = (IctSummary & { user: { id: string; name: string } }) | null;
type Ctx = { me: Me; loading: boolean; refresh: () => Promise<void>; record: (lesson: string, body: { done?: boolean; score?: number; total?: number }) => Promise<boolean> };

const IctContext = createContext<Ctx>({ me: null, loading: false, refresh: async () => {}, record: async () => false });

/**
 * The student's HSC ICT progress for the course pages, fetched once per visit from /api/ict/me
 * (the pages themselves are the same static HTML for everyone).
 */
export function IctMeProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAccount();
  const [me, setMe] = useState<Me>(null);
  const [loading, setLoading] = useState(false);
  const refresh = useCallback(async () => {
    queueMicrotask(() => setLoading(true));
    const r = await fetch("/api/ict/me", { cache: "no-store" }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as Me | { user: null } | null;
    setMe(j && j.user ? (j as Me) : null);
    setLoading(false);
  }, []);
  const uid = user?.id;
  useEffect(() => {
    if (status !== "ready") return;
    queueMicrotask(() => (uid ? void refresh() : setMe(null)));
  }, [status, uid, refresh]);
  const record = useCallback(
    async (lesson: string, body: { done?: boolean; score?: number; total?: number }) => {
      if (!user) return false;
      const r = await fetch("/api/ict/progress", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lesson, ...body }) }).catch(() => null);
      if (r?.ok) void refresh();
      return !!r?.ok;
    },
    [user, refresh],
  );
  return <IctContext.Provider value={{ me, loading, refresh, record }}>{children}</IctContext.Provider>;
}

export const useIctMe = () => useContext(IctContext);
