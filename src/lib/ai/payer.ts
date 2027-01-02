/*
 * Who pays for one AI call of a learner's tool. Pure, so every case is tested in one place:
 *   exam running          → closed, whatever else they have
 *   their own AI first    → the person's own AI, if they chose that or asked for it now (not charged)
 *   credits left          → the platform's AI, charged
 *   credits used up       → the person's own AI, if it is connected and they allowed it (not charged)
 *   otherwise             → "quota"
 * A failing platform call never moves to the person's AI by itself, and theirs never to ours.
 */
export type Payer = "platform" | "user";

export function whoPays(s: { inExam: boolean; quotaLeft: boolean; ownReady: boolean; ownFirst?: boolean }): Payer | "exam" | "quota" {
  if (s.inExam) return "exam";
  if (s.ownReady && s.ownFirst) return "user";
  if (s.quotaLeft) return "platform";
  return s.ownReady ? "user" : "quota";
}
