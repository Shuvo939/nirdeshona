"use client";

import { useTransition, type ReactNode } from "react";

import { useConfirm } from "@/components/ui/confirm";
import { cn } from "@/lib/utils";

import { btnDanger } from "./ui";

/** A button that asks in a popup first, then does it without leaving the page. */
export function ConfirmButton({
  onConfirm,
  children,
  title,
  text = "",
  confirmLabel = "Yes, do it",
  cancelLabel = "Cancel",
  className,
}: {
  onConfirm: () => Promise<unknown>;
  children: ReactNode;
  /** The question; made from the button's own words when left out. */
  title?: string;
  /** What will happen, in a line. */
  text?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  className?: string;
}) {
  const [confirm, dialog] = useConfirm("en");
  const [pending, start] = useTransition();
  const danger = !className || className.includes("danger");
  const ask = async () => {
    if (await confirm({ title: title ?? (typeof children === "string" ? `${children}?` : "Are you sure?"), text, confirmLabel, cancelLabel, mode: danger ? "forever" : "trash" })) start(async () => void (await onConfirm()));
  };
  return (
    <>
      <button type="button" className={cn(className ?? btnDanger, pending && "animate-pulse")} disabled={pending} aria-busy={pending} onClick={ask}>
        {children}
      </button>
      {dialog}
    </>
  );
}
