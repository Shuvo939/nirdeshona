"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext } from "react";

/** Where a study tool goes next. On its own page that is the router; beside Disha the tool changes in place. */
export type ToolNav = { push: (to: string) => void; replace: (to: string, o?: { scroll?: boolean }) => void; refresh: () => void; /** The earlier result on screen. */ run?: string | null };

export const ToolNavCtx = createContext<ToolNav | null>(null);

export function useToolNav(): ToolNav {
  const router = useRouter();
  return useContext(ToolNavCtx) ?? router;
}
