import "server-only";

import { setting } from "@/lib/settings";

/** Who may have a recording turned into text (Admin → Settings): 0 nobody, 1 the owner trying it, 2 every member. */
export async function mayBeHeard(role: string): Promise<boolean> {
  const on = await setting("voice.whisper").catch(() => 0);
  return on >= 2 || (on === 1 && role === "super_admin");
}
