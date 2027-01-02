/*
 * List prices of the AI models, in one place (US$ per million tokens; thinking tokens count as output).
 * Checked 29 December 2026 on the vendors' price pages. Update the date with the numbers.
 * An estimate, not the bill. Pure, so it is unit-tested.
 */
export const PRICES_CHECKED = "2026-12-29";

const PRICES: { match: RegExp; inPerM: number; outPerM: number }[] = [
  { match: /gemini-2\.5-flash-lite/i, inPerM: 0.1, outPerM: 0.4 },
  { match: /gemini-3\.1-flash-lite/i, inPerM: 0.25, outPerM: 1.5 },
  // The "latest" alias may serve the newest Flash-Lite: priced as that one.
  { match: /gemini.*flash-lite/i, inPerM: 0.3, outPerM: 2.5 },
  // Half of this until 31 December 2026.
  { match: /gemini-(3\.8-flash|4-hydrogen|helium)/i, inPerM: 1.5, outPerM: 7.5 },
  { match: /gemini-4-neon/i, inPerM: 3, outPerM: 15 },
  { match: /gemini-4-carbon/i, inPerM: 4, outPerM: 20 },
  { match: /gemini.*flash/i, inPerM: 0.3, outPerM: 2.5 },
  { match: /deepseek/i, inPerM: 0.28, outPerM: 0.42 },
  { match: /bge-m3/i, inPerM: 0.012, outPerM: 0 },
  { match: /gpt-oss-120b/i, inPerM: 0.15, outPerM: 0.6 },
];
const FALLBACK = { inPerM: 0.5, outPerM: 1.5 };

/** US$ per million tokens in and out. */
export const ratesOf = (model: string): { inPerM: number; outPerM: number } => PRICES.find((x) => x.match.test(model)) ?? FALLBACK;

export function estimateCost(model: string, inputTokens = 0, outputTokens = 0): number {
  const p = ratesOf(model);
  return (inputTokens * p.inPerM + outputTokens * p.outPerM) / 1_000_000;
}

/** Workers AI: US$ per 1,000 neurons (developers.cloudflare.com/workers-ai/platform/pricing). */
export const neuronCost = (neurons: number) => (neurons * 0.011) / 1000;

/** One call: Workers AI by neurons, the others by tokens. */
export const callCost = (c: { model: string; inputTokens?: number | null; outputTokens?: number | null; neurons?: number | null }) => (c.neurons ? neuronCost(c.neurons) : estimateCost(c.model, c.inputTokens ?? 0, c.outputTokens ?? 0));

/** Work that never waits for the optional monthly limit: marking and safety. */
export const isAlwaysOn = (feature: string) => feature === "grading" || feature.startsWith("moderation");

/** The start of the current month in Dhaka (UTC+6, no summer time). */
export function dhakaMonthStart(now = Date.now()): Date {
  const d = new Date(now + 6 * 3_600_000);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - 6 * 3_600_000);
}
