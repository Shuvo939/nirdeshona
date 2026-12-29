"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The list of conversations beside the open one. With Disha it steps aside: she brings her own. */
export function MessagesAside({ children }: { children: ReactNode }) {
  if (usePathname()?.endsWith("/messages/disha")) return null;
  return <aside className="flex min-h-0 w-[22rem] shrink-0 flex-col overflow-hidden rounded-3xl bg-card shadow-soft lg:w-[24rem]">{children}</aside>;
}
