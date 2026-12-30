/*
 * Numbers and taka amounts in words, the way cheques, forms and receipts in Bangladesh write
 * them: Bangla (লক্ষ, কোটি) and English in the Indian system (lakh, crore) or the international
 * one (million, billion). Pure, tested.
 */

/** শূন্য … নিরানব্বই */
export const BN_0_99 =
  "শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চৌদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ বিশ একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আঠাশ ঊনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ ঊনচল্লিশ চল্লিশ একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ ছেচল্লিশ সাতচল্লিশ আটচল্লিশ ঊনপঞ্চাশ পঞ্চাশ একান্ন বাহান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন আটান্ন ঊনষাট ষাট একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি ঊনসত্তর সত্তর একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর ঊনআশি আশি একাশি বিরাশি তিরাশি চুরাশি পঁচাশি ছিয়াশি সাতাশি অষ্টআশি ঊননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই".split(" ");

const EN_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const EN_TENS = "  twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

export const toBanglaDigits = (s: string | number) => String(s).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
export const toLatinDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));

/** Parses "1,25,000.50", "১২৫০০০" or "125000.5" into a number (null when it isn't one). */
export function parseAmount(s: string): number | null {
  const clean = toLatinDigits(s).replace(/[,\s৳]/g, "");
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

function bnBelow1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${BN_0_99[h]}শত` : "", r ? BN_0_99[r] : ""].filter(Boolean).join(" ");
}

/** A whole number in Bangla words, up to 99,99,99,99,99,999 (crores repeat as in speech). */
export function wordsBn(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return BN_0_99[0];
  const crore = Math.floor(n / 1e7);
  const rest = n % 1e7;
  const lakh = Math.floor(rest / 1e5);
  const thousand = Math.floor((rest % 1e5) / 1000);
  const below = rest % 1000;
  return [crore ? `${wordsBn(crore)} কোটি` : "", lakh ? `${BN_0_99[lakh]} লক্ষ` : "", thousand ? `${BN_0_99[thousand]} হাজার` : "", below ? bnBelow1000(below) : ""].filter(Boolean).join(" ");
}

function enBelow100(n: number): string {
  if (n < 20) return EN_ONES[n];
  const t = EN_TENS[Math.floor(n / 10)];
  return n % 10 ? `${t}-${EN_ONES[n % 10]}` : t;
}

function enBelow1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${EN_ONES[h]} hundred` : "", r ? enBelow100(r) : ""].filter(Boolean).join(" ");
}

/** A whole number in English words: Indian (lakh, crore) or international (million, billion) grouping. */
export function wordsEn(n: number, system: "indian" | "international" = "indian"): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return "zero";
  if (system === "indian") {
    const crore = Math.floor(n / 1e7);
    const rest = n % 1e7;
    const lakh = Math.floor(rest / 1e5);
    const thousand = Math.floor((rest % 1e5) / 1000);
    const below = rest % 1000;
    return [crore ? `${wordsEn(crore, "indian")} crore` : "", lakh ? `${enBelow100(lakh)} lakh` : "", thousand ? `${enBelow100(thousand)} thousand` : "", below ? enBelow1000(below) : ""].filter(Boolean).join(" ");
  }
  const scales = ["", " thousand", " million", " billion", " trillion"];
  const parts: string[] = [];
  for (let i = 0; n > 0 && i < scales.length; i++, n = Math.floor(n / 1000)) {
    const chunk = n % 1000;
    if (chunk) parts.unshift(enBelow1000(chunk) + scales[i]);
  }
  return parts.join(" ");
}

const cap = (s: string) => s.replace(/(^|[\s-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

/** "এক লক্ষ পঁচিশ হাজার টাকা পঞ্চাশ পয়সা মাত্র" / "Taka One Lakh Twenty-Five Thousand and Fifty Paisa Only". */
export function takaInWords(amount: number, lang: "bn" | "en", system: "indian" | "international" = "indian"): string {
  const taka = Math.floor(amount);
  const paisa = Math.round((amount - taka) * 100) % 100;
  if (lang === "bn") return `${wordsBn(taka)} টাকা${paisa ? ` ${BN_0_99[paisa]} পয়সা` : ""} মাত্র`;
  return cap(`taka ${wordsEn(taka, system)}${paisa ? ` and ${enBelow100(paisa)} paisa` : ""} only`);
}

/** 1250000.5 → "১২,৫০,০০০.৫০" or "12,50,000.50" (Indian grouping) or "1,250,000.50". */
export function groupAmount(amount: number, lang: "bn" | "en", system: "indian" | "international" = "indian"): string {
  const [i, f] = amount.toFixed(2).split(".");
  let g: string;
  if (system === "international") g = i.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  else {
    const last3 = i.slice(-3);
    const head = i.slice(0, -3);
    g = head ? `${head.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${last3}` : last3;
  }
  const s = f === "00" ? g : `${g}.${f}`;
  return lang === "bn" ? toBanglaDigits(s) : s;
}
