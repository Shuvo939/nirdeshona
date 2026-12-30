"use server";

import { z } from "zod";

import { actionUser } from "@/lib/auth/action";
import { noteTexts, siteText, type Material } from "@/lib/study/material";

/* Study text for the tools from the person's own notes and the site's own pages (lib/study/material). */

export async function myNoteTexts(): Promise<(Material & { id: string; course: string })[]> {
  return noteTexts((await actionUser()).id);
}

export async function textOfLink(link: string): Promise<Material | null> {
  const user = await actionUser();
  const p = z.string().trim().min(5).max(500).safeParse(link);
  return p.success ? siteText(p.data, user.id) : null;
}
