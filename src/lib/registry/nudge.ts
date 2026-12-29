import "server-only";

import { after } from "next/server";

import { bindings } from "@/lib/env";

/*
 * "Something may have changed": the queue has the noted changes matched about a minute later (lib/registry).
 * Called wherever staff or members change content; a change nobody announced waits for the 3-hourly run.
 */
let last = 0;
/** The message waits longer than this, so whatever changes in between is in time for it. */
const QUIET = 20_000;

export function nudgeDisha(): void {
  const now = Date.now();
  if (now - last < QUIET) return;
  last = now;
  const queue = bindings().DISHA_QUEUE;
  const failed = (e: unknown) => {
    last = 0;
    console.error("[registry] nudge", e);
  };
  if (queue) return void queue.send({ sync: true }, { delaySeconds: 30 }).catch(failed);
  try {
    // Without a queue (a computer at home): right after this reply.
    after(async () => void (await (await import("./index")).syncChanges().catch(failed)));
  } catch {
    // Outside a request (scripts, tests): the caller matches when it wants to.
  }
}
