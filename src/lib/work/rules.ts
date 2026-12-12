import { z } from "zod";

/*
 * "Work with us": shared lists and the application form's rules (used by the API route and tests).
 * Error messages are Bangla like the contact form's; the page shows them next to each field.
 */

export const AREAS = ["content", "teaching", "questions", "tech", "design", "community", "other"] as const;
export type Area = (typeof AREAS)[number];

/** English names for the admin console. */
export const AREA_LABEL_EN: Record<Area, string> = {
  content: "Writing & editing",
  teaching: "Teaching & courses",
  questions: "Question setting",
  tech: "Tech",
  design: "Design & video",
  community: "Community & moderation",
  other: "Other",
};

export const areaLabelEn = (a: string) => AREA_LABEL_EN[a as Area] ?? a;
export const KINDS = ["volunteer", "part_time", "full_time", "internship", "contract"] as const;
export type Kind = (typeof KINDS)[number];
export const OPENING_STATUSES = ["draft", "open", "closed"] as const;
export const APPLICATION_STATUSES = ["new", "shortlisted", "rejected", "hired"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

/** Applications per email or connection in 24 hours. */
export const APPLY_PER_DAY = 3;

export const ApplyInput = z.object({
  openingId: z.union([z.uuid(), z.literal("")]).default("").transform((v) => v || null),
  area: z.enum(AREAS).default("other"),
  name: z.string().trim().min(2, "নাম অন্তত ২ অক্ষরের হতে হবে").max(80, "নাম বেশি বড়"),
  email: z.email("সঠিক ইমেইল দিন").max(160),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+\d\s-]*$/, "সঠিক ফোন নম্বর দিন")
    .default(""),
  city: z.string().trim().max(60).default(""),
  message: z.string().trim().min(30, "নিজের সম্পর্কে অন্তত ৩০ অক্ষরে লিখুন").max(3000, "৩০০০ অক্ষরের মধ্যে রাখুন"),
  link: z
    .union([z.url({ protocol: /^https$/, error: "https:// দিয়ে শুরু হওয়া লিংক দিন" }).max(300), z.literal("")])
    .default("")
    .transform((v) => v || null),
  consent: z.literal("on", { error: "আবেদনের জন্য তথ্য ব্যবহারে সম্মতি দিন" }),
  website: z.string().max(0).optional(), // honeypot
});
export type ApplyInput = z.infer<typeof ApplyInput>;

/** An opening takes applications while open and not past its last day. */
export function acceptsApplications(o: { status: string; applyUntil: string | null }, today: string): boolean {
  return o.status === "open" && (!o.applyUntil || o.applyUntil >= today);
}

/** "Content writer (volunteer)" → "content-writer-volunteer"; non-Latin titles fall back to "opening". */
export function openingSlug(title: string): string {
  const s = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return s || "opening";
}
