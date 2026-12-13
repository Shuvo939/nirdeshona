import { bindings, type R2Listing } from "@/lib/env";

/*
 * OpenNext keeps the page cache in R2 under incremental-cache/<buildId>/, one folder per deploy
 * (~115 MB), and never removes old ones. This prunes them: the running build's folder is never
 * touched, nor any folder written to in the last KEEP_HOURS (a deploy that is uploading its new folder
 * while the old Worker runs this is safe). Only the live build reads its folder, so nothing else is
 * needed: a rolled-back build simply rebuilds its pages. Called every 10 minutes from the autopilot
 * job (R2 only, no database); a run looks at MAX_FOLDERS folders at most.
 */

export const CACHE_PREFIX = "incremental-cache/";
// 1 h: 20 deploys a day at ~115 MB each filled 15 GB in a fortnight with a longer window.
export const KEEP_HOURS = 1;
export const MAX_FOLDERS = 60;

type Bucket = { list(opts: { prefix?: string; delimiter?: string; cursor?: string; limit?: number }): Promise<R2Listing>; delete(keys: string[]): Promise<void> };

export type PruneResult = { skipped?: string; folders: number; checked: number; removed: number; objects: number };

export async function pruneNextCache(bucket: Bucket, buildId: string | undefined, now = Date.now()): Promise<PruneResult> {
  const out: PruneResult = { folders: 0, checked: 0, removed: 0, objects: 0 };
  // Without the running build's id we can't tell which folder is live: do nothing.
  if (!buildId || buildId === "no-build-id") return { ...out, skipped: "no build id" };
  const live = `${CACHE_PREFIX}${buildId}/`;

  const folders: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ prefix: CACHE_PREFIX, delimiter: "/", cursor, limit: 1000 });
    folders.push(...page.delimitedPrefixes);
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  out.folders = folders.length;
  // Without the live folder in the list something is off (another prefix, an empty cache): do nothing.
  if (!folders.includes(live)) return { ...out, skipped: "live folder not found" };

  const cutoff = now - KEEP_HOURS * 3_600_000;
  for (const folder of folders) {
    if (folder === live) continue;
    if (out.checked >= MAX_FOLDERS) break;
    out.checked++;
    let first = await bucket.list({ prefix: folder, limit: 1000 });
    // Any object newer than the cutoff keeps the whole folder.
    if (first.objects.some((o) => o.uploaded.getTime() > cutoff)) continue;
    for (;;) {
      const keys = first.objects.map((o) => o.key);
      if (keys.length) await bucket.delete(keys);
      out.objects += keys.length;
      if (!first.truncated || !first.cursor) break;
      first = await bucket.list({ prefix: folder, cursor: first.cursor, limit: 1000 });
      if (first.objects.some((o) => o.uploaded.getTime() > cutoff)) break;
    }
    out.removed++;
  }
  return out;
}

/** The cron's entry point: prunes the Worker's own cache bucket (nothing outside Workers). */
export async function pruneNextCacheNow(): Promise<PruneResult> {
  const b = bindings().NEXT_INC_CACHE_R2_BUCKET;
  if (!b) return { skipped: "no bucket", folders: 0, checked: 0, removed: 0, objects: 0 };
  return pruneNextCache(b as Bucket, process.env.OPEN_NEXT_BUILD_ID);
}
