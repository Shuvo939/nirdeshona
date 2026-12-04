import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

/*
 * Caching on the Workers free plan (10 ms CPU per request):
 *
 * - Public pages are ISR: rendered once, stored in R2, copied into the local edge cache
 *   (regional cache) and served without running React. `enableCacheInterception` answers
 *   cache hits before the Next.js server is even loaded.
 * - memoryQueue refreshes stale pages in the background (via WORKER_SELF_REFERENCE).
 * - The D1 tag cache makes `revalidatePath` (an editor saves, someone comments) work at once.
 *   CI sets NEXT_TAG_CACHE=d1 only when it could create the D1 database; otherwise pages
 *   still refresh on their time limit (`export const revalidate`).
 */
const withTags = process.env.NEXT_TAG_CACHE === "d1";

export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "long-lived" }),
  queue: memoryQueue,
  tagCache: withTags ? d1NextTagCache : undefined,
  enableCacheInterception: true,
});
