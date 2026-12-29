/*
 * A quote's starting priority (1–100) with its reasons: is it a line people here post as a caption or feel
 * good reading (Shuvo's aim for the section)? The best start at 80: the way
 * up from there is for readers to give (lib/feed/priority-rules.ts). Pure.
 */

/** Warm, everyday lines: what people put under a photo. */
const CAPTION = ["love", "life", "sorrow", "friendship", "hope", "happiness", "dream", "self", "peace", "inspiration", "nature", "parents"];
/** Good to look up, seldom posted. */
const LOOKED_UP = ["proverb", "proverbs", "moderation"];

export type StartIn = { text: string; category: string | null; tags: string[]; checked: boolean; /** Our own or somebody's translation. */ translated: boolean; /** Sites it was seen on as a quote; null when nobody counted. */ sites: number | null };

export const sitesIn = (staffNote: string | null) => {
  const m = /Used as a quote on (\d+) sites/.exec(staffNote ?? "");
  return m ? Number(m[1]) : null;
};

export function startOf(q: StartIn): { start: number; reasons: Record<string, number> } {
  const about = [q.category, ...q.tags].filter((x): x is string => !!x);
  const words = q.text.trim().split(/\s+/).length;
  const reasons: Record<string, number> = {};
  const add = (why: string, n: number) => {
    if (n) reasons[why] = n;
  };
  add("Every quote", 10);
  add(q.sites ? `Used as a quote on ${q.sites} sites` : "Nobody counted where it is used", q.sites ? Math.min(26, Math.round(5 * Math.log2(q.sites + 1))) : 5);
  if (about.some((t) => LOOKED_UP.includes(t))) add("Looked up more than posted", -8);
  else if (about.some((t) => CAPTION.includes(t))) add("A caption subject", 16);
  add(words <= 3 ? "Very short" : words <= 14 ? "Short enough for a caption" : words <= 25 ? "Easy to remember" : "Long", words <= 3 ? 5 : words <= 14 ? 14 : words <= 25 ? 8 : -8);
  add(q.checked ? "Source checked" : "Source not certain", q.checked ? 8 : -4);
  add(q.translated ? "A translation" : "The writer's own words", q.translated ? 1 : 6);
  const sum = Object.values(reasons).reduce((a, b) => a + b, 0);
  return { start: Math.min(100, Math.max(1, sum)), reasons };
}
