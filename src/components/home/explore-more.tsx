"use client";

import { useState, type ReactNode } from "react";

/** "More sections" under the first row; once opened, the rest appear and "Show less" moves to the very end. */
export function ExploreMore({ more, less, children }: { more: string; less: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const btn = "mx-auto mt-1 flex w-fit items-center gap-1 rounded-full px-4 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground";
  return open ? (
    <>
      {children}
      <button type="button" onClick={() => setOpen(false)} aria-expanded className={btn}>
        {less}
      </button>
    </>
  ) : (
    <button type="button" onClick={() => setOpen(true)} aria-expanded={false} className={btn}>
      {more}
    </button>
  );
}
