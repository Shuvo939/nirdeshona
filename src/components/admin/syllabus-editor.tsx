"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff, Trash2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  addLevelAction,
  addNodeAction,
  addSubjectAction,
  moveNodeAction,
  renameAction,
  syllabusButton,
  updateNodeAction,
} from "@/app/actions/syllabus";
import type { SyllabusKind } from "@/lib/syllabus/rules";

import { ActionForm } from "./action-form";
import { ConfirmButton } from "./confirm-button";
import { input, Label } from "./ui";

/* Client pieces of /admin/syllabus. The page (server) reads the tree and passes plain rows in. */

export type Option = { id: string; label: string };

const KIND_LABEL: Record<SyllabusKind, string> = { paper: "Paper", chapter: "Chapter", topic: "Topic" };

function Names({ bn, en, enRequired = true }: { bn?: string; en?: string | null; enRequired?: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Label text="Name (Bengali)">
        <input name="nameBn" defaultValue={bn} required maxLength={160} className={input} />
      </Label>
      <Label text={enRequired ? "Name (English)" : "Name (English, optional)"}>
        <input name="nameEn" defaultValue={en ?? ""} required={enRequired} maxLength={160} className={input} />
      </Label>
    </div>
  );
}

export function AddLevelForm({ parents }: { parents: Option[] }) {
  return (
    <ActionForm action={addLevelAction} submitLabel="Add level">
      {() => (
        <>
          <Names />
          <Label text="Inside" hint="Leave as top level, or put it under a family such as Job or Admission.">
            <select name="parentId" className={input} defaultValue="">
              <option value="">Top level</option>
              {parents.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </Label>
        </>
      )}
    </ActionForm>
  );
}

export function AddSubjectForm({ levelId, levelName }: { levelId: string; levelName: string }) {
  return (
    <ActionForm action={addSubjectAction} submitLabel={`Add subject to ${levelName}`}>
      {() => (
        <>
          <input type="hidden" name="levelId" value={levelId} />
          <Names />
        </>
      )}
    </ActionForm>
  );
}

export function RenameForm({ kind, id, bn, en, doneHref }: { kind: "level" | "subject"; id: string; bn: string; en: string; doneHref: string }) {
  return (
    <ActionForm action={renameAction} submitLabel="Save name" redirectTo={doneHref}>
      {() => (
        <>
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="id" value={id} />
          <Names bn={bn} en={en} />
        </>
      )}
    </ActionForm>
  );
}

function KindSelect({ value }: { value: SyllabusKind }) {
  return (
    <Label text="Type">
      <select name="kind" defaultValue={value} className={input}>
        {(Object.keys(KIND_LABEL) as SyllabusKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
      </select>
    </Label>
  );
}

export function AddNodeForm({ subjectId, parents, parentId, kind }: { subjectId: string; parents: Option[]; parentId: string; kind: SyllabusKind }) {
  return (
    <ActionForm action={addNodeAction} submitLabel="Add">
      {() => (
        <>
          <input type="hidden" name="subjectId" value={subjectId} />
          <Names enRequired={false} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Label text="Inside">
              <select name="parentId" defaultValue={parentId} className={input}>
                <option value="">Top of the subject</option>
                {parents.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </Label>
            <KindSelect value={kind} />
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function EditNodeForm({
  node,
  parents,
  doneHref,
}: {
  node: { id: string; nameBn: string; nameEn: string | null; kind: SyllabusKind; parentId: string | null };
  parents: Option[];
  doneHref: string;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ActionForm action={updateNodeAction} submitLabel="Save" redirectTo={doneHref}>
        {() => (
          <>
            <input type="hidden" name="id" value={node.id} />
            <Names bn={node.nameBn} en={node.nameEn} enRequired={false} />
            <KindSelect value={node.kind} />
          </>
        )}
      </ActionForm>
      <ActionForm action={moveNodeAction} submitLabel="Move" redirectTo={doneHref}>
        {() => (
          <>
            <input type="hidden" name="id" value={node.id} />
            <Label text="Move inside" hint="Everything below it moves too. Its questions keep their place in it.">
              <select name="parentId" defaultValue={node.parentId ?? ""} className={input}>
                <option value="">Top of the subject</option>
                {parents.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </Label>
          </>
        )}
      </ActionForm>
    </div>
  );
}

const iconBtn = "inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40";

/** Up / down / hide (and delete for tree nodes) on one row. */
export function RowButtons({
  kind,
  id,
  hidden,
  first,
  last,
  canDelete,
  label,
}: {
  kind: "level" | "subject" | "node";
  id: string;
  hidden: boolean;
  first: boolean;
  last: boolean;
  canDelete?: boolean;
  label: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string>();
  const run = (op: "up" | "down" | "hide" | "show" | "delete") =>
    syllabusButton(kind, op, id).then((r) => {
      setNote(r.note);
      router.refresh();
    });
  const press = (op: "up" | "down" | "hide" | "show") => start(() => run(op));

  return (
    <span className="inline-flex shrink-0 items-center">
      {note && <span className="mr-2 text-xs text-muted-foreground">{note}</span>}
      <button type="button" className={iconBtn} disabled={pending || first} onClick={() => press("up")} aria-label={`Move ${label} up`} title="Move up">
        <ArrowUp className="size-4" />
      </button>
      <button type="button" className={iconBtn} disabled={pending || last} onClick={() => press("down")} aria-label={`Move ${label} down`} title="Move down">
        <ArrowDown className="size-4" />
      </button>
      <button
        type="button"
        className={iconBtn}
        disabled={pending}
        onClick={() => press(hidden ? "show" : "hide")}
        aria-label={hidden ? `Show ${label}` : `Hide ${label}`}
        title={hidden ? "Show" : "Hide"}
      >
        {hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
      </button>
      {canDelete && (
        <ConfirmButton onConfirm={() => run("delete")} className={iconBtn} confirmLabel="Delete">
          <Trash2 className="size-4" aria-label={`Delete ${label}`} />
        </ConfirmButton>
      )}
    </span>
  );
}

