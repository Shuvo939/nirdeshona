import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";
import { after } from "next/server";

import { LOCALES } from "@/lib/i18n/config";

import { lessonPages, changedPages } from "./changed";
import { writeFacts } from "./facts";
import { readIndex, readPointer } from "./file-course";
import { readFile, writeFile } from "./files";
import { pointerName } from "./format";
import { isKitId, KIT_LIST, KITS, type Kit, type KitId } from "./kit";

/*
 * Pages of a course are made once and kept; this says which ones are to be made again. Two reasons:
 *   - staff changed who may open what: the old page may not be seen again, so it goes at once (tellPages)
 *   - a text changed: the old page is still a good one, so it stays until the new one is made, and stays if that fails (renewTexts)
 */
const PLAYER = (kit: Kit) => `/[lang]/(learn)${kit.path}`;
const both = (path: string) => LOCALES.map((l) => `/${l}${path}`);

/** A page that was being made while the change came in would be kept with the old facts: asked for once more when it is surely done. */
const twice = (act: () => void) => {
  act();
  after(async () => {
    await new Promise((r) => setTimeout(r, 6000));
    act();
  });
};

/**
 * After a change in the admin: database → file → pages. `key`: one lesson's row; otherwise the whole player. False = the file could
 * not be written: the pages go on as they were and staff must be told (NOT_TOLD). Courses that are not of the kit need nothing.
 */
export async function tellPages(builtin: string | null | undefined, what: { row: string } | "all" | "none" = "all"): Promise<boolean> {
  if (!builtin || !isKitId(builtin)) return true;
  const kit = KITS[builtin];
  try {
    await writeFacts(builtin);
  } catch (err) {
    console.error(`[course ${builtin}] facts not written:`, err instanceof Error ? err.message : err);
    return false;
  }
  if (what !== "none")
    twice(() => {
      if (what === "all") revalidatePath(PLAYER(kit), "layout");
      else for (const p of lessonPages(kit, what.row)) for (const path of both(p)) revalidatePath(path);
      revalidatePath(`${kit.api}/terms`);
    });
  return true;
}
/** The question bank has other tests for this course than its pages say (./tests-file.ts): the pages that list them are made again, the old ones stay until then. */
export function renewTests(id: KitId): void {
  const kit = KITS[id];
  twice(() => {
    for (const p of [`${kit.path}/tests`, ...kit.units.flatMap((u) => [`${kit.path}/${u}`, `${kit.path}/${u}/test`])]) for (const path of both(p)) revalidateTag(`_N_T_${path}`, "max");
  });
}

export const NOT_TOLD = "Saved, but the course pages could not be updated just now: they still go by the old settings. Save again in a minute (it is also tried by itself every 3 hours).";

const APPLIED = (kit: string) => pointerName(kit).replace("/now.", "/applied.");

/**
 * Another index is live than the one the kept pages were last matched with: the pages whose text differs are made again. Costs two
 * small reads when nothing changed; harmless to call at any time. Returns the courses that had changes.
 */
export async function renewTexts(): Promise<Record<string, number | "all">> {
  const out: Record<string, number | "all"> = {};
  for (const kit of KIT_LIST) {
    // Not a course made of files.
    if ((await readFile(pointerName(kit.id))) === null) continue;
    const { index } = await readPointer(kit.id);
    const applied = await readFile(APPLIED(kit.id));
    if (applied === index) continue;
    const now = await readIndex(kit.id, index);
    const before = applied ? await readIndex(kit.id, applied).catch(() => null) : null;
    const pages = before ? changedPages(kit, before, now) : "all";
    // The page itself answers with its last good copy while the new one is made ("max": stale first).
    twice(() => {
      if (pages === "all") revalidateTag(`_N_T_${PLAYER(kit)}/layout`, "max");
      else for (const p of pages) for (const path of both(p)) revalidateTag(`_N_T_${path}`, "max");
      for (const path of both(`/courses/${kit.slug}`)) revalidateTag(`_N_T_${path}`, "max");
    });
    await writeFile(APPLIED(kit.id), index);
    out[kit.id] = pages === "all" ? "all" : pages.length;
  }
  return out;
}
