import type { Analysis } from "./analyze";
import type { Category } from "./lexicon";

/*
 * What happens to a piece of writing, by where it is going.
 *
 *   block — extreme content (severity 3) anywhere; harmful content in names and profiles.
 *   warn  — harmful but not extreme: the writer reads why and may still send it (sending the same
 *           text again within 30 minutes counts as "I understand"); staff can see it afterwards.
 *   care  — the writer may be thinking of self-harm: nothing is blocked, they are shown where help is.
 *   tip   — mild: published, with a gentle tip while typing.
 *   allow — clean.
 */

export type Surface = "message" | "comment" | "answer" | "post" | "review" | "tuition" | "profile" | "name";
export type Action = "allow" | "tip" | "care" | "warn" | "block";
export type Decision = { action: Action; categories: Category[]; care: boolean };

export const SURFACES: Record<Surface, { public: boolean; strict: boolean }> = {
  message: { public: false, strict: false },
  comment: { public: true, strict: false },
  answer: { public: true, strict: false },
  post: { public: true, strict: false },
  review: { public: true, strict: false },
  tuition: { public: true, strict: false },
  profile: { public: true, strict: true },
  name: { public: true, strict: true },
};

export function decide(a: Analysis, surface: Surface): Decision {
  const cfg = SURFACES[surface];
  // Phone numbers and e-mails are fine in a private message (the message rules handle minors).
  const hits = a.hits.filter((h) => cfg.public || h.category !== "personal");
  const care = hits.some((h) => h.category === "selfharm");
  const harmful = hits.filter((h) => h.category !== "selfharm");
  const top = harmful.reduce((m, h) => Math.max(m, h.severity), 0);
  const categories = [...new Set(harmful.filter((h) => h.severity === top).map((h) => h.category))];
  if (top === 3) return { action: "block", categories, care };
  if (top === 2) return { action: cfg.strict ? "block" : "warn", categories, care };
  if (care) return { action: "care", categories: ["selfharm"], care };
  if (top === 1) return { action: "tip", categories, care };
  return { action: "allow", categories: [], care };
}
