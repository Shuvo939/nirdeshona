import type { Locale } from "@/lib/i18n/config";

/*
 * A course's model tests are Nirdeshona's own papers. They go by a word ("first", "second"), never by a bare figure that could be read as
 * marks, a chapter or a year.
 */
const NTH: Record<Locale, string[]> = {
  bn: ["প্রথম", "দ্বিতীয়", "তৃতীয়", "চতুর্থ", "পঞ্চম", "ষষ্ঠ", "সপ্তম", "অষ্টম", "নবম", "দশম", "একাদশ", "দ্বাদশ"],
  en: ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth", "Eleventh", "Twelfth"],
};
export const MODEL_NAMES = NTH.bn.length;

/** "প্রথম মডেল টেস্ট" on a card. */
export const modelNth = (n: number, locale: Locale) => (locale === "bn" ? `${NTH.bn[n - 1]} মডেল টেস্ট` : `${NTH.en[n - 1]} model test`);

/** Its full name on a paper, a result and a list; `part` when it is not the whole paper. */
export const modelTitle = (n: number, locale: Locale, part?: string) => (locale === "bn" ? `নির্দেশনার ${modelNth(n, "bn")}` : `Nirdeshona's ${modelNth(n, "en").toLowerCase()}`) + (part ? ` (${part})` : "");
