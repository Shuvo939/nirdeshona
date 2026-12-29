/*
 * What a Bangla font must draw before pictures may use it: every letter and sign, and every joined letter that
 * our own quotes use. The drawing itself happens in the admin's browser (components/admin/quotes/font-check.ts).
 */
export const LETTERS = [...("অআইঈউঊঋএঐওঔকখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহড়ঢ়য়ৎংঃ০১২৩৪৫৬৭৮৯।".match(/.\u09bc?/gu) ?? []), "ক্", "কঁ", "কা", "কি", "কী", "কু", "কূ", "কৃ", "কে", "কৈ", "কো", "কৌ", "রু", "রূ", "শু", "গু", "হু", "হৃ", "র‍্যা"];
export const JOINED = (
  "প্র ন্দ্র ন্ত র্য ন্দ দ্য ন্য ধ্য স্ব ক্ষ ঙ্গ ত্য ক্ত ত্র ষ্ট ঙ্ক ব্য শ্ব স্ক ল্ল ঞ্চ র্জ ত্ত ন্ধ দ্ব ণ্ড স্ট র্থ ন্ড শ্য জ্ঞ গ্র চ্ছ র্ব র্ম ফ্র স্ত " +
  "ল্ড ম্য শ্র র্ক দ্র ট্ট র্ত ল্প ন্ন শ্চ ম্ম ষ্ঠ দ্ধ ক্র দ্দ স্থ ম্প ন্ম ত্ব র্ণ র্ল র্ট র্গ ণ্য স্প প্ন স্ম ব্র প্ত ম্ব র্ধ জ্ব দ্ভ ম্ভ ন্থ হ্ব গ্য " +
  "থ্য ক্স ষ্ণ গ্ন র্ড ন্স ব্দ র্ষ ত্ম খ্য র্ভ স্য র্ঘ ট্র স্ন ক্য ফ্য শ্ন ঞ্জ হ্য ড্র ল্য ন্ত্র য্য র্ন ট্য ক্ট ধ্ব র্শ হ্ন শ্ল র্দ্দ ক্ল ভ্র ধ্র র্ট্য " +
  "ষ্য স্ত্র স্ফ গ্ধ জ্য ব্ব প্ল ঠ্য ন্ধ্য র্দ ভ্য ম্র র্স ঙ্খ ব্ধ জ্জ দ্র্য চ্চ গ্ল র্ক্স প্ট ়্য ষ্ক ঙ্ঘ প্য ল্ট ন্দ্য দ্ম দ্গ র্দ্র র্চ স্ট্য ক্ষ্য " +
  "ঙ্ক্ষ স্ট্র হ্র দ্ব্য স্থ্য থ্ব ন্দ্ব থ্র ক্ক ক্ব ম্প্র খ্র ষ্প জ্র স্র ষ্ম ব্ল ন্ট"
).split(" ");
/** Letters some fonts draw as another: these must not look the same. */
export const APART: [string, string][] = [
  ["ত্ত", "ত"], ["থ্র", "থ"], ["থ্রি", "থি"], ["ল্প", "ল্ফ"], ["দ্ব", "ন্দ্ব"], ["কৃ", "ক"], ["কৃ", "ক্"], ["কঁ", "ক"], ["ন্ত্র", "ন্ত"], ["ষ্ণ", "ষ্ঞ"], ["ড়", "ড"], ["ঢ়", "ঢ"], ["য়", "য"], ["র", "ব"], ["ক্ত", "ত্ত"], ["জ্জ্ব", "জ্জ"], ["ন্ধ", "ন্দ"], ["স্থ", "স্ত"],
];
/** `missing`: no drawing of its own; `loose`: letters that should join stand apart; `alike`: two that look the same. */
export type FontTest = { missing: string[]; loose: string[]; alike: string[] };
export const passes = (t: FontTest | null) => !!t && !t.missing.length && !t.loose.length && !t.alike.length;
