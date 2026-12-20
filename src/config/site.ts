/*
 * Site architecture (from the planning documents):
 *
 *  Layer 1 — Knowledge:  /education /health /perspective /legal /quotes
 *  Layer 2 — Resources:  /documents
 *  Layer 3 — Services:   web.nirdeshona.com, tutor.nirdeshona.com, shop.nirdeshona.com (separate apps)
 *
 * Home navigation shows four pillars; sections are rows in the `sections` table,
 * this file only decides how they are grouped and presented.
 */

export const site = {
  name: "Nirdeshona",
  nameBn: "নির্দেশনা",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://nirdeshona.com",
  email: "nirdeshonadesk@gmail.com",
  /** Fill in when the official pages exist; empty entries are not shown. */
  social: { facebook: "", youtube: "", github: "" },
};

export type SectionSlug = "education" | "health" | "perspective" | "legal" | "documents" | "quotes" | "blog";

export const SECTION_SLUGS: SectionSlug[] = ["education", "health", "perspective", "legal", "documents", "quotes", "blog"];

/** Sections whose writing now lives in the blog (each is a top-level blog category); their old URLs redirect. */
export const MERGED_SECTIONS = ["education", "health", "perspective", "legal"] as const;
export function isMergedSection(s: string): boolean {
  return (MERGED_SECTIONS as readonly string[]).includes(s);
}

export function isSectionSlug(s: string): s is SectionSlug {
  return (SECTION_SLUGS as string[]).includes(s);
}

/** The four pillars on the home page; each links to one or more sections. */
export const pillars = [
  {
    key: "education",
    icon: "GraduationCap",
    titleBn: "শিক্ষা",
    titleEn: "Education",
    trailBn: "SSC → HSC → ভর্তি → ক্যারিয়ার → বিদেশে উচ্চশিক্ষা",
    trailEn: "SSC → HSC → Admission → Career → Study abroad",
    href: "/blog/education",
  },
  {
    key: "health",
    icon: "HeartPulse",
    titleBn: "সুস্থতা",
    titleEn: "Wellbeing",
    trailBn: "পুষ্টি → ফিটনেস → স্বাস্থ্য → ত্বকের যত্ন → গ্রুমিং",
    trailEn: "Nutrition → Fitness → Health → Skincare → Grooming",
    href: "/blog/health",
  },
  {
    key: "perspective",
    icon: "Globe2",
    titleBn: "দৃষ্টিভঙ্গি",
    titleEn: "Perspective",
    trailBn: "প্রযুক্তি → AI → ডিজিটাল জীবন → বাংলাদেশ → বিশ্ব → সমাজ",
    trailEn: "Technology → AI → Digital life → Bangladesh → World → Society",
    href: "/blog/perspective",
  },
  {
    key: "rights",
    icon: "Scale",
    titleBn: "অধিকার ও প্রয়োজন",
    titleEn: "Rights & needs",
    trailBn: "আইনি সহায়তা → ডকুমেন্টস → সরকারি প্রক্রিয়া",
    trailEn: "Legal help → Documents → Government procedures",
    href: "/blog/legal",
    extra: { href: "/documents", titleBn: "ডকুমেন্টস", titleEn: "Documents" },
  },
] as const;

/** Separate products on their own subdomains (Layer 3). */
export const services = [
  { key: "tutors", titleBn: "নির্দেশনা টিউটরস", titleEn: "Nirdeshona Tutors", href: "/tutors", live: true },
  { key: "web", titleBn: "ওয়েব ডেভেলপমেন্ট", titleEn: "Web Development", href: "https://web.nirdeshona.com", live: true },
  { key: "shop", titleBn: "নির্দেশনা শপ", titleEn: "Nirdeshona Shop", href: "https://shop.nirdeshona.com", live: false },
] as const;

/** Main menu (desktop and drawer). */
export const mainNav = [
  { href: "/documents", bn: "ডকুমেন্টস", en: "Documents" },
  { href: "/quotes", bn: "বাণী", en: "Quotes" },
  { href: "/blog", bn: "ব্লগ", en: "Blog" },
  { href: "/exams", bn: "পরীক্ষা", en: "Exams" },
] as const;
