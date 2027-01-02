import "server-only";

import { setting } from "@/lib/settings";

import type { OwnProvider, OwnTool } from "./own-rules";

/*
 * The one place that says whether a member may connect or use their own AI. Asked before every connection
 * and every call. Today it only looks at the switch (Admin → Settings): 0 nobody, 1 the owner trying it,
 * 2 everybody. Later rules go here and nowhere else: allowed companies and models, an age, a limit per day
 * or month, which tools, agreeing to a version of the rules, one person switched off.
 */
export type OwnAsk = { role: string; provider?: OwnProvider; model?: string; tool?: OwnTool };

export async function ownAllowed(ask: OwnAsk): Promise<boolean> {
  const on = await setting("ai.own").catch(() => 0);
  return on >= 2 || (on === 1 && ask.role === "super_admin");
}
