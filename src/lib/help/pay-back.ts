import "server-only";

import { markCharge, returnAll } from "@/lib/credits";
import { env } from "@/lib/env";
import { notify } from "@/lib/community/notify";

/*
 * Who paid for an answer is not kept with the answer. Their own credit history carries a keyed hash of it,
 * so that when the answer proves wrong, everyone who paid for it gets the credits back.
 */
async function noteOf(answerId: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(env("AUTH_SECRET") ?? "nd"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return `paid:${[...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`answer:${answerId}`)))].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}

export const paidFor = async (userId: string, receipt: string, answerId: string) => markCharge(userId, receipt, await noteOf(answerId));

/** The answer was wrong. Returns how many people got credits back. */
export async function payBack(answerId: string, question: string): Promise<number> {
  const back = await returnAll(await noteOf(answerId));
  for (const b of back)
    await notify(b.userId, {
      kind: "system",
      title: "দিশার একটি উত্তরে ভুল ছিল",
      body: `“${question.slice(0, 80)}” প্রশ্নের উত্তরটি ভুল প্রমাণ হয়েছে। আপনার ${b.credits.toLocaleString("bn-BD")} ক্রেডিট ফেরত দেওয়া হয়েছে।`,
      href: "/account?tab=usage",
      email: { title: "An answer from Disha was wrong", body: `The answer to “${question.slice(0, 80)}” turned out to be wrong. Your ${b.credits} credits are back.` },
    }).catch(() => {});
  return back.length;
}
