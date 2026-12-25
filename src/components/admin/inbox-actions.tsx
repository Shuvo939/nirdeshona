"use client";

import { Archive, MailOpen, RotateCcw, Trash2 } from "@/components/icons";
import { useTransition } from "react";

import { deleteMessage, setMessageStatus } from "@/app/actions/inbox";

import { ConfirmButton } from "./confirm-button";
import { btnGhost } from "./ui";

export function InboxActions({ id, status, canDelete }: { id: string; status: string; canDelete: boolean }) {
  const [pending, start] = useTransition();
  const set = (s: string) => start(async () => void (await setMessageStatus(id, s)));
  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "new" && (
        <button type="button" disabled={pending} className={btnGhost} onClick={() => set("read")}>
          <MailOpen className="size-4" /> Mark read
        </button>
      )}
      {status !== "archived" ? (
        <button type="button" disabled={pending} className={btnGhost} onClick={() => set("archived")}>
          <Archive className="size-4" /> Archive
        </button>
      ) : (
        <button type="button" disabled={pending} className={btnGhost} onClick={() => set("read")}>
          <RotateCcw className="size-4" /> Restore
        </button>
      )}
      {canDelete && (
        <ConfirmButton onConfirm={() => deleteMessage(id)} confirmLabel="Delete">
          <Trash2 className="size-4" /> Delete
        </ConfirmButton>
      )}
    </div>
  );
}
