"use client";

import { createContext, useContext, type ReactNode } from "react";

import { KITS, type Kit, type KitId } from "@/lib/course-kit/kit";

const KitContext = createContext<Kit>(KITS.ict);

/** Which course the player on this page shows. The course's layout sets it once. */
export function KitProvider({ id, children }: { id: KitId; children: ReactNode }) {
  return <KitContext.Provider value={KITS[id]}>{children}</KitContext.Provider>;
}

/** The course on screen. Outside a course's player (a code box in a post) it is HSC ICT, whose tools those are. */
export const useKit = () => useContext(KitContext);
