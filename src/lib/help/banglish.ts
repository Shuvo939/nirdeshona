/* Bangla typed in Latin letters: the words people use most when asking Disha something (pure). */

const LATIN: Record<string, string> = Object.fromEntries(
  `ami:আমি amar:আমার amake:আমাকে apni:আপনি tumi:তুমি tomar:তোমার ki:কী keno:কেন kobe:কবে kothay:কোথায় kothai:কোথায় kon:কোন koto:কত koita:কয়টা koyta:কয়টা kivabe:কীভাবে kibhabe:কীভাবে kibabe:কীভাবে kemne:কীভাবে
   exam:পরীক্ষা porikkha:পরীক্ষা porikha:পরীক্ষা result:রেজাল্ট rejalt:রেজাল্ট folafol:ফলাফল course:কোর্স certificate:সার্টিফিকেট password:পাসওয়ার্ড revision:রিভিশন plan:প্ল্যান pro:প্রো group:গ্রুপ profile:প্রোফাইল quiz:কুইজ routine:রুটিন
   dibo:দেব debo:দেব dite:দিতে dekhbo:দেখব dekhte:দেখতে dekhao:দেখাও chai:চাই korbo:করব korte:করতে kinbo:কিনব pabo:পাব porbo:পড়ব portesi:পড়ছি banabo:বানাব bodlabo:বদলাব bolo:বলো dao:দাও
   vule:ভুলে bhule:ভুলে vul:ভুল bhul:ভুল gechi:গেছি gesi:গেছি geche:গেছে ache:আছে achhe:আছে nai:নেই nei:নেই hoy:হয় hobe:হবে hoise:হয়েছে hoyeche:হয়েছে korechi:করেছি korsi:করেছি
   aj:আজ ajke:আজকে kal:কাল kalke:কালকে ekhon:এখন ar:আর ekta:একটা dam:দাম taka:টাকা bkash:বিকাশ nagad:নগদ durbol:দুর্বল bhalo:ভালো valo:ভালো jonno:জন্য shuru:শুরু sesh:শেষ
   kake:কাকে bole:বলে lekho:লেখো likho:লেখো udahoron:উদাহরণ udaharon:উদাহরণ parthokko:পার্থক্য niyom:নিয়ম sutro:সূত্র prokar:প্রকার songga:সংজ্ঞা shongga:সংজ্ঞা bujhao:বোঝাও bekkha:ব্যাখ্যা subidha:সুবিধা osubidha:অসুবিধা karon:কারণ`
    .split(/\s+/)
    .map((p) => p.split(":")),
);

/** "amar result dekhte chai" → "আমার রেজাল্ট দেখতে চাই", for messages that are Bangla in Latin letters; others unchanged. */
export function fromBanglish(text: string, lang: "bn" | "en"): string {
  if (lang !== "bn" || /[ঀ-৿]/.test(text)) return text;
  return text.replace(/[a-z]+/gi, (w) => LATIN[w.toLowerCase()] ?? w);
}
const ENGLISH = new Set("exam result course certificate password revision plan pro group profile quiz routine".split(" "));
/** A Bangla word in Latin letters, not an English one Bangla borrows ("course", "exam"). */
export const isBanglishWord = (w: string) => w in LATIN && !ENGLISH.has(w);
