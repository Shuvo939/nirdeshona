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
 *   Always on: this config is evaluated again inside the Worker, where build-time environment
 *   variables don't exist, so it must not depend on them. Binding: NEXT_TAG_CACHE_D1 (wrangler.jsonc).
 */

const config = defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "long-lived" }),
  queue: memoryQueue,
  tagCache: d1NextTagCache,
  enableCacheInterception: true,
});

// Between `next build` and the bundling: every entry of the pages' client manifests is kept once (about 2 MB of code less).
const cloudflare = { ...config, buildCommand: "npm run build && npx tsx scripts/cf/share-manifests.ts pack" };
export default cloudflare;
