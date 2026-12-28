import { formatNumber } from "@/lib/i18n/config";

/*
 * Who said it. Pure: names compared whatever way they are spelled, and a life written for the reader.
 */

export type AuthorNames = { nameBn: string; nameEn: string; aliases: string[] };
export type Life = { bornYear: number | null; diedYear: number | null };

const SAME: [RegExp, string][] = [
  [/[\u200c\u200d]/g, ""],
  [/য়/g, "য"],
  [/ড়|ঢ়/g, "ড"],
  [/ী/g, "ি"],
  [/ূ/g, "ু"],
  [/ণ/g, "ন"],
  [/[শষ]/g, "স"],
  [/ৎ/g, "ত"],
  [/্(?=$|[\s.])/g, ""],
];

/** One key for "আইনস্টাইন" and "আইনষ্টাইন", "René Descartes" and "Rene Descartes". */
export function authorKey(name: string): string {
  let s = name.normalize("NFC").toLowerCase().trim();
  for (const [a, b] of SAME) s = s.replace(a, b);
  // Accents off for Latin letters only: Bengali signs are marks too.
  s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
  return s.replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
}

export const authorKeys = (a: AuthorNames) => [a.nameBn, a.nameEn, ...a.aliases].map(authorKey).filter(Boolean);

/** The address of an author's page from their English name; "" when there is none. */
export const authorSlug = (nameEn: string) =>
  nameEn
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

/** "১৮৬১–১৯৪১", "খ্রিস্টপূর্ব ৪৭০–৩৯৯", "born 1950"; "" when nothing is known. */
export function lifeText(a: Life, locale: string): string {
  const bn = locale === "bn";
  const n = (y: number) => formatNumber(String(Math.abs(y)), bn ? "bn" : "en");
  const { bornYear: b, diedYear: d } = a;
  const era = (y: number) => (y < 0 ? (bn ? `খ্রিস্টপূর্ব ${n(y)}` : `${n(y)} BC`) : n(y));
  if (b && d) return b < 0 && d < 0 ? (bn ? `খ্রিস্টপূর্ব ${n(b)}–${n(d)}` : `${n(b)}–${n(d)} BC`) : `${era(b)}–${era(d)}`;
  if (b) return bn ? `জন্ম ${era(b)}` : `born ${era(b)}`;
  if (d) return bn ? `মৃত্যু ${era(d)}` : `died ${era(d)}`;
  return "";
}

/** Whose day it is: `today` is "MM-DD" in Dhaka. */
export function anniversaries<A extends { bornDay: string | null; diedDay: string | null }>(list: A[], today: string): { author: A; what: "born" | "died" }[] {
  return list.flatMap((author) => [...(author.bornDay === today ? [{ author, what: "born" as const }] : []), ...(author.diedDay === today ? [{ author, what: "died" as const }] : [])]);
}
