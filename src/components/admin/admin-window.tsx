"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { Overlay } from "@/components/ui/sheet";

/** A form beside the list it belongs to: slides in from the right, full width on phones. */
export function AdminWindow({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <Overlay open={open} onClose={onClose} side="right" title={title} className="w-full max-w-full sm:max-w-xl" bodyClassName="p-4 pb-10 sm:p-6">
      {children}
    </Overlay>
  );
}

/** The same, opened by the address (`?edit=…`): closing goes back to the list behind it, which never moved. */
export function WindowAt({ closeHref, title, children }: { closeHref: string; title: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <AdminWindow open onClose={() => router.push(closeHref, { scroll: false })} title={title}>
      {children}
    </AdminWindow>
  );
}
