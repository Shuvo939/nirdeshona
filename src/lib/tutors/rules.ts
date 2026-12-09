import { z } from "zod";

import { DISTRICT_SLUGS } from "./places";

/*
 * Ni Tutor rules shared by the server and the forms (no database here, so they are unit-tested).
 */

export const TUTOR_STATUSES = ["pending", "verified", "rejected", "suspended"] as const;
export type TutorStatus = (typeof TUTOR_STATUSES)[number];

export const MEDIUMS = ["bangla", "english_version", "english_medium", "madrasa"] as const;
export const MODES = ["home", "online", "batch"] as const;
export const GENDERS = ["male", "female"] as const;

/** Suggestions for the subject field; tutors may add their own. */
export const SUBJECT_SUGGESTIONS = {
  bn: ["সব বিষয়", "গণিত", "উচ্চতর গণিত", "পদার্থবিজ্ঞান", "রসায়ন", "জীববিজ্ঞান", "ইংরেজি", "বাংলা", "আইসিটি", "হিসাববিজ্ঞান", "অর্থনীতি", "ব্যবসায় উদ্যোগ", "কুরআন ও আরবি", "আইইএলটিএস", "প্রোগ্রামিং"],
  en: ["All subjects", "Mathematics", "Higher Mathematics", "Physics", "Chemistry", "Biology", "English", "Bangla", "ICT", "Accounting", "Economics", "Business Studies", "Quran & Arabic", "IELTS", "Programming"],
} as const;

export const HEADLINE_MAX = 120;
export const ABOUT_MAX = 2000;
export const REVIEW_MAX = 1000;
export const FEE_MAX = 200_000;


/** Subjects: trimmed, de-duplicated (case-insensitive), 1–12 of them, each 2–40 characters. */
export function cleanSubjects(input: string[] | string): string[] {
  const raw = Array.isArray(input) ? input : input.split(/[,،\n]/);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of raw) {
    const v = s.replace(/\s+/g, " ").trim().slice(0, 40);
    const k = v.toLowerCase();
    if (v.length < 2 || seen.has(k)) continue;
    seen.add(k);
    out.push(v);
    if (out.length === 12) break;
  }
  return out;
}

export const TutorInput = z
  .object({
    headline: z.string().trim().min(10).max(HEADLINE_MAX),
    about: z.string().trim().max(ABOUT_MAX).default(""),
    subjects: z.union([z.string(), z.array(z.string())]).transform(cleanSubjects).pipe(z.array(z.string()).min(1)),
    levels: z.array(z.string().regex(/^[a-z0-9-]{1,40}$/)).min(1).max(12),
    mediums: z.array(z.enum(MEDIUMS)).min(1).max(MEDIUMS.length),
    modes: z.array(z.enum(MODES)).min(1).max(MODES.length),
    district: z.enum(DISTRICT_SLUGS),
    areas: z.string().trim().max(200).default(""),
    gender: z.enum(GENDERS).nullable().default(null),
    education: z.string().trim().min(3).max(200),
    experienceYears: z.coerce.number().int().min(0).max(60).default(0),
    feeMin: z.coerce.number().int().min(0).max(FEE_MAX).nullable().default(null),
    feeMax: z.coerce.number().int().min(0).max(FEE_MAX).nullable().default(null),
    availability: z.string().trim().max(200).default(""),
    docKey: z
      .string()
      .regex(/^tutor-docs\/[\w/.-]+$/)
      .nullable()
      .default(null),
  })
  .refine((v) => v.feeMin == null || v.feeMax == null || v.feeMin <= v.feeMax, { path: ["feeMax"], message: "fee_range" });
export type TutorInputT = z.output<typeof TutorInput>;

export const ReviewInput = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  body: z.string().trim().max(REVIEW_MAX).default(""),
});

/** A short code a tutor can share ("NT" + 5 digits). */
export function newTutorCode(rand: () => number = Math.random): string {
  return `NT${String(Math.floor(10000 + rand() * 90000))}`;
}

/** Normalises what someone typed when looking a tutor up by code ("nt 48213" → "NT48213"). */
export function normalizeCode(q: string): string | null {
  const m = q.replace(/\s+/g, "").toUpperCase().match(/^NT(\d{5})$/);
  return m ? `NT${m[1]}` : null;
}

/** Bayesian rating used for ranking: a few reviews can't outrank many good ones. */
export const PRIOR_COUNT = 5;
export const PRIOR_MEAN = 4;
export function rankScore(sum: number, count: number): number {
  return (PRIOR_MEAN * PRIOR_COUNT + sum) / (PRIOR_COUNT + count);
}

export function averageRating(sum: number, count: number): number | null {
  return count > 0 ? Math.round((sum / count) * 10) / 10 : null;
}

/**
 * What a status change means for the tutor: who may decide it, and whether it needs a reason.
 * Only pending tutors can be verified or rejected; verified ones can be suspended; suspended or
 * rejected ones can be verified again after a fresh look.
 */
export function canMove(from: TutorStatus, to: TutorStatus): boolean {
  if (from === to) return false;
  if (to === "verified") return true;
  if (to === "rejected") return from === "pending";
  if (to === "suspended") return from === "verified";
  if (to === "pending") return from === "rejected";
  return false;
}
export const needsReason = (to: TutorStatus) => to === "rejected" || to === "suspended";

/** Editing what was checked (the document) sends a verified or rejected tutor back to review. */
export function statusAfterEdit(current: TutorStatus, docChanged: boolean): TutorStatus {
  if (current === "suspended") return "suspended";
  if (current === "rejected") return "pending";
  return docChanged && current === "verified" ? "pending" : current;
}
