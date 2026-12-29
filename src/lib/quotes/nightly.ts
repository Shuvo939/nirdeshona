import "server-only";

import { db } from "@/lib/db";
import { refreshPriorities } from "@/lib/feed/priority";

import { quoteStarts } from "./starts";

/** Once a night (the 03:07 Dhaka run of the three-hourly cron). */
export async function nightlyPriorities(now = new Date()) {
  if (new Date(now.getTime() + 6 * 3_600_000).getUTCHours() !== 3) return "skipped";
  const starts = await quoteStarts(db);
  return { starts, ...(await refreshPriorities("quote")) };
}
