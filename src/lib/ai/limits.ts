/**
 * How long a provider should rest after a 429. A daily quota (Gemini's free tier says
 * "PerDay") rests for an hour; otherwise the provider's own hint (Retry-After, Gemini's
 * retryDelay) or a minute. Exported for tests.
 */
export function rateLimitCooldown(body: string, retryAfter?: string | null): number {
  if (/per\s*day|perday|daily/i.test(body)) return 60 * 60_000;
  const header = Number(retryAfter);
  if (Number.isFinite(header) && header > 0) return Math.min(header, 3600) * 1000;
  const delay = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(body);
  if (delay) return Math.min(Math.ceil(Number(delay[1])), 3600) * 1000;
  return 60_000;
}

/** Background work met a short limit: how many seconds to wait in the queue before trying again, or null to give up. */
export function queueWait(err: unknown, startedAt: Date | null, now = Date.now()): number | null {
  const ms = err instanceof Error && "cooldownMs" in err ? Number(err.cooldownMs) : 0;
  if (!(ms > 0) || ms > 3_600_000 || (startedAt && now - startedAt.getTime() > 86_400_000)) return null;
  return Math.max(30, Math.ceil(ms / 1000));
}
