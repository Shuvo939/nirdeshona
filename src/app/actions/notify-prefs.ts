"use server";

import { z } from "zod";

import { actionUser, type ActionState } from "@/lib/auth/action";
import { savePrefs } from "@/lib/notifications";
import { DIGESTS, PREF_KINDS, REMINDERS, type Prefs } from "@/lib/notifications/prefs";

const Form = z.object({
  digest: z.enum(DIGESTS),
  reminders: z.enum(REMINDERS),
  emailOff: z.boolean(),
});

/** Save the signed-in person's notification choices (checkbox per kind × channel). */
export async function saveNotifyPrefs(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser();
  const parsed = Form.safeParse({ digest: form.get("digest"), reminders: form.get("reminders"), emailOff: form.get("emailOff") === "on" });
  if (!parsed.success) return { error: "invalid" };
  const channels = Object.fromEntries(
    PREF_KINDS.map((k) => [k, { app: form.get(`${k}.app`) === "on", email: form.get(`${k}.email`) === "on" }]),
  ) as Prefs["channels"];
  await savePrefs(user.id, { channels, ...parsed.data });
  return { ok: true };
}
