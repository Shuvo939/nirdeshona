"use server";

import { revalidatePath } from "next/cache";

import { logActivity } from "@/lib/audit";
import { actionUser } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { packTotals, readPack } from "@/lib/packs/schema";
import { importPack, PackError, packImported } from "@/lib/packs/write";

/*
 * Question pack import (Admin → Questions → Import → Question pack). Editors and above: a pack may
 * add syllabus nodes and publish an exam. "Check" validates without saving; "Import" saves once.
 */

export type PackPreview = {
  errors?: string[];
  title?: string;
  slug?: string;
  totals?: { questions: number; answerable: number; marks: number };
  exam?: boolean;
  publish?: boolean;
  exists?: boolean;
  imported?: { examSlug: string | null; nodes: number };
};

export async function checkOrImportPack(json: string, commit: boolean): Promise<PackPreview> {
  const me = await actionUser("editor");
  if (json.length > 2_000_000) return { errors: ["The file is over 2 MB; split it into smaller packs."] };
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (e) {
    return { errors: [`Not valid JSON: ${e instanceof Error ? e.message : String(e)}`] };
  }
  const read = readPack(raw);
  if ("errors" in read) return { errors: read.errors };
  const { pack, rows } = read;
  const base: PackPreview = { title: pack.title, slug: pack.slug, totals: packTotals(rows), exam: !!pack.exam, publish: pack.publish };
  if (!commit) return { ...base, exists: await packImported(db, pack.slug, pack.version) };
  try {
    const res = await importPack(db, pack, rows, me.id);
    if (res.status === "exists") return { ...base, exists: true };
    await logActivity(me.id, "pack.import", { type: "pack", id: pack.slug }, { questions: res.questions, exam: res.examSlug, nodes: res.nodes, publish: pack.publish });
    revalidatePath("/[lang]/admin/questions", "page");
    if (res.examSlug) revalidatePath("/[lang]/exams", "layout");
    return { ...base, imported: { examSlug: res.examSlug, nodes: res.nodes } };
  } catch (e) {
    return { errors: [e instanceof PackError ? e.message : `Import failed: ${e instanceof Error ? e.message : String(e)}`] };
  }
}
