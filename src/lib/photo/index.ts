import "server-only";

import { runForUser } from "@/lib/ai/run";

import { SCAN_CONTRACT } from "./contract";
import { parsePage, scanPrompt, type Page } from "./rules";

/*
 * One page of a photo read by AI, when the device's own reading isn't good enough. Paid with
 * credits, closed during a live exam. The photo is read once and stored nowhere.
 */
export type ScanResult = ({ ok: true; remaining: number | null } & Page) | { ok: false; error: "exam" | "quota" | "limit" | "busy" | "photo" | "empty" | "unavailable" };

export async function readPage(userId: string, photo: ArrayBuffer, hand: boolean): Promise<ScanResult> {
  const r = await runForUser({
    userId,
    action: "scan",
    photo,
    contract: SCAN_CONTRACT,
    context: () => null,
    request: () => ({ system: scanPrompt(hand), user: "Copy the text of this page." }),
    parse: parsePage,
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" || r.error === "rejected" ? "empty" : r.error };
  return { ok: true, remaining: r.remaining, ...r.value };
}
