import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Plain-text vars and secrets. OpenNext copies them into process.env on Workers; the Worker's
 * own env is read as well, so a secret added in the dashboard is never missed.
 */
export function env(name: string): string | undefined {
  let v = process.env[name];
  if (!v) {
    try {
      const raw = (getCloudflareContext().env as unknown as Record<string, unknown>)[name];
      if (typeof raw === "string") v = raw;
    } catch {
      /* not on Workers (build, tests, next dev) */
    }
  }
  return v && v.length > 0 ? v : undefined;
}

export function requireEnv(name: string): string {
  const v = env(name);
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}

type Queue = { send(body: unknown, opts?: { delaySeconds?: number }): Promise<void>; sendBatch(msgs: { body: unknown }[]): Promise<void> };
type R2Bucket = {
  put(key: string, value: ArrayBuffer | ReadableStream | string, opts?: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> }): Promise<unknown>;
  get(key: string): Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string }; size: number; text(): Promise<string> } | null>;
  head(key: string): Promise<{ size: number; httpMetadata?: { contentType?: string } } | null>;
  delete(key: string | string[]): Promise<void>;
  list(opts?: { prefix?: string; delimiter?: string; cursor?: string; limit?: number }): Promise<R2Listing>;
};
export type R2Listing = { objects: { key: string; uploaded: Date }[]; delimitedPrefixes: string[]; truncated: boolean; cursor?: string };

type KvNamespace = { get(key: string): Promise<string | null>; put(key: string, value: string): Promise<void>; delete(key: string): Promise<void> };

type WorkersAi = { run(model: string, input: Record<string, unknown>): Promise<unknown> };

export type Bindings = {
  AI?: WorkersAi;
  SUBMIT_QUEUE?: Queue;
  GRADING_QUEUE?: Queue;
  EMAIL_QUEUE?: Queue;
  TRANSLATE_QUEUE?: Queue;
  QGEN_QUEUE?: Queue;
  DISHA_QUEUE?: Queue;
  MEDIA_BUCKET?: R2Bucket;
  PRIVATE_BUCKET?: R2Bucket;
  NEXT_INC_CACHE_R2_BUCKET?: R2Bucket;
  SITE?: KvNamespace;
};

/** Cloudflare bindings when available (Workers, `next dev` with wrangler); empty object otherwise. */
export function bindings(): Bindings {
  try {
    return getCloudflareContext().env as unknown as Bindings;
  } catch {
    return {};
  }
}
