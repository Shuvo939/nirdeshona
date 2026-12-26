/*
 * The education boards, so "ঢাকা", "Dhaka board" and "dhaka" are stored as one slug and shown in the
 * reader's language. Anything else (bpsc, du …) is kept and shown as written.
 */
const BOARDS: Record<string, { bn: string; en: string; also?: string[] }> = {
  dhaka: { bn: "ঢাকা", en: "Dhaka" },
  rajshahi: { bn: "রাজশাহী", en: "Rajshahi" },
  cumilla: { bn: "কুমিল্লা", en: "Cumilla", also: ["comilla"] },
  jashore: { bn: "যশোর", en: "Jashore", also: ["jessore"] },
  chattogram: { bn: "চট্টগ্রাম", en: "Chattogram", also: ["chittagong"] },
  barishal: { bn: "বরিশাল", en: "Barishal", also: ["barisal"] },
  sylhet: { bn: "সিলেট", en: "Sylhet" },
  dinajpur: { bn: "দিনাজপুর", en: "Dinajpur" },
  mymensingh: { bn: "ময়মনসিংহ", en: "Mymensingh" },
  madrasah: { bn: "মাদ্রাসা", en: "Madrasah", also: ["madrasa", "মাদরাসা"] },
  technical: { bn: "কারিগরি", en: "Technical" },
  all: { bn: "সকল", en: "All", also: ["all boards", "সব"] },
};

// "য়" can be typed as one letter or two; both compare equal after NFC + this.
const norm = (s: string) =>
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s*(বোর্ড|boards?)\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();

const BY_NAME = new Map(Object.entries(BOARDS).flatMap(([slug, b]) => [slug, b.bn, b.en, ...(b.also ?? [])].map((n) => [norm(n), slug] as const)));

/** "ঢাকা বোর্ড" → "dhaka"; an unknown name is returned as written. */
export const boardSlug = (v: string) => BY_NAME.get(norm(v)) ?? v.trim();

/** "dhaka" → "ঢাকা বোর্ড"; an unknown authority is returned as written. */
export function boardLabel(v: string | null | undefined, locale: "bn" | "en"): string | null {
  if (!v) return null;
  const b = BOARDS[BY_NAME.get(norm(v)) ?? ""];
  return b ? `${b[locale]} ${locale === "bn" ? "বোর্ড" : "Board"}` : v;
}
