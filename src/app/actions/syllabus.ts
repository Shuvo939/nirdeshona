"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { clearShared, SHARED } from "@/lib/shared-cache";

import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import {
  addLevel,
  addNode,
  addSubject,
  deleteNode,
  hideLevel,
  hideNode,
  hideSubject,
  moveLevel,
  moveNode,
  moveSubject,
  renameLevel,
  renameSubject,
  reorderNode,
  updateNode,
} from "@/lib/syllabus";
import { KINDS, NAME_MAX } from "@/lib/syllabus/rules";

/* Syllabus editor (/admin/syllabus). Editors and up: the structure every question, exam and filter hangs on. */

const name = z.string().trim().min(1, "Required").max(NAME_MAX);
const optName = z.string().trim().max(NAME_MAX).optional().transform((v) => v || null);
const id = z.uuid();
const optId = z.union([z.uuid(), z.literal("")]).optional().transform((v) => v || null);
const dir = z.enum(["up", "down"]);

const done = () => {
  revalidatePath("/[lang]/admin/syllabus", "page");
  clearShared(SHARED.syllabus);
};
const bad = (e: z.ZodError): ActionState => ({ error: e.issues.map((i) => `${i.path.join(".") || "value"}: ${i.message}`).join("; ") });

export async function addLevelAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const d = z.object({ nameBn: name, nameEn: name, parentId: optId }).safeParse(Object.fromEntries(fd));
  if (!d.success) return bad(d.error);
  const r = await addLevel(d.data);
  if ("error" in r) return { error: r.error === "too_deep" ? "A level can have children, but a child can't have its own." : "Parent level not found." };
  await logActivity(user.id, "syllabus.level.create", { type: "level", id: r.id }, { name: d.data.nameEn });
  done();
  return { ok: true, id: r.id };
}

export async function addSubjectAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const d = z.object({ levelId: id, nameBn: name, nameEn: name }).safeParse(Object.fromEntries(fd));
  if (!d.success) return bad(d.error);
  const r = await addSubject(d.data);
  if ("error" in r) return { error: "Level not found." };
  await logActivity(user.id, "syllabus.subject.create", { type: "subject", id: r.id }, { name: d.data.nameEn });
  done();
  return { ok: true, id: r.id };
}

export async function renameAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const d = z.object({ kind: z.enum(["level", "subject"]), id, nameBn: name, nameEn: name }).safeParse(Object.fromEntries(fd));
  if (!d.success) return bad(d.error);
  if (d.data.kind === "level") await renameLevel(d.data.id, d.data.nameBn, d.data.nameEn);
  else await renameSubject(d.data.id, d.data.nameBn, d.data.nameEn);
  await logActivity(user.id, `syllabus.${d.data.kind}.rename`, { type: d.data.kind, id: d.data.id }, { name: d.data.nameEn });
  done();
  return { ok: true };
}

export async function addNodeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const d = z.object({ subjectId: id, parentId: optId, kind: z.enum(KINDS), nameBn: name, nameEn: optName }).safeParse(Object.fromEntries(fd));
  if (!d.success) return bad(d.error);
  const r = await addNode(d.data);
  if ("error" in r) return { error: "The parent node is not in this subject." };
  await logActivity(user.id, "syllabus.node.create", { type: "chapter", id: r.id }, { name: d.data.nameBn, kind: d.data.kind });
  done();
  return { ok: true, id: r.id };
}

export async function updateNodeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const d = z.object({ id, kind: z.enum(KINDS), nameBn: name, nameEn: optName }).safeParse(Object.fromEntries(fd));
  if (!d.success) return bad(d.error);
  await updateNode(d.data.id, { nameBn: d.data.nameBn, nameEn: d.data.nameEn, kind: d.data.kind });
  await logActivity(user.id, "syllabus.node.update", { type: "chapter", id: d.data.id }, { name: d.data.nameBn });
  done();
  return { ok: true };
}

export async function moveNodeAction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const d = z.object({ id, parentId: optId }).safeParse(Object.fromEntries(fd));
  if (!d.success) return bad(d.error);
  if ((await moveNode(d.data.id, d.data.parentId)) !== "ok") return { error: "Can't move there (a node can't go inside itself, or into another subject)." };
  await logActivity(user.id, "syllabus.node.move", { type: "chapter", id: d.data.id }, { parent: d.data.parentId ?? "top" });
  done();
  return { ok: true };
}

/** Buttons (reorder, hide, delete) on levels, subjects and nodes. */
export async function syllabusButton(kind: "level" | "subject" | "node", op: "up" | "down" | "hide" | "show" | "delete", target: string): Promise<{ ok: boolean; note?: string }> {
  const user = await actionUser("editor");
  if (!id.safeParse(target).success) return { ok: false };
  let note: string | undefined;
  if (op === "up" || op === "down") {
    const d = dir.parse(op);
    if (kind === "level") await moveLevel(target, d);
    else if (kind === "subject") await moveSubject(target, d);
    else await reorderNode(target, d);
  } else if (op === "hide" || op === "show") {
    const h = op === "hide";
    if (kind === "level") await hideLevel(target, h);
    else if (kind === "subject") await hideSubject(target, h);
    else await hideNode(target, h);
  } else if (op === "delete" && kind === "node") {
    const r = await deleteNode(target);
    if (r === "hidden") note = "It has questions, so it was hidden instead of deleted.";
  } else return { ok: false };
  await logActivity(user.id, `syllabus.${kind}.${op}`, { type: kind === "node" ? "chapter" : kind, id: target });
  done();
  return { ok: true, note };
}
