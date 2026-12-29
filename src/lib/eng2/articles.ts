/*
 * a or an: decided by the first sound of the next word, worked out by rules. Words outside the lists follow
 * their first letter; `sure` is false where only the ear can tell (short forms written in capitals).
 */
export type Sound = { art: "a" | "an"; why: string; sure: boolean };

const SILENT_H = /^(hour|honest|honou?r|heir)/;
/** Written with a vowel, spoken with y or w. */
const YOU = /^(uni(?!n|m|de)|use|usu|usa|utensil|utili|utopi|ubiqu|uran|urin|uganda|ukr|ukul|eu|ewe|unanim)/;
const ONE = /^(one|once)(?!r)/;
/** Letters whose own name starts with a vowel sound: "an MP", "an SMS". */
const LETTERS = "AEFHILMNORSX";
/** Short forms read as a word, not letter by letter. */
const AS_WORD: Record<string, "a" | "an"> = { NATO: "a", SAARC: "a", UNICEF: "a", UNESCO: "a", NASA: "a", AIDS: "an", FIFA: "a", LASER: "a", SIM: "a", RAM: "a", ROM: "a", UFO: "a" };

export function soundOf(raw: string): Sound | null {
  const w = raw.trim().replace(/^(a|an|the)\s+/i, "").split(/[\s-]+/)[0].replace(/[^a-zA-Z0-9]/g, "");
  if (!w) return null;
  if (/^\d/.test(w)) {
    const an = /^(8|11(?!\d)|18(?!\d))/.test(w) || /^(11|18)\d{3}$/.test(w);
    return { art: an ? "an" : "a", why: an ? "সংখ্যাটি মুখে বললে স্বরধ্বনি দিয়ে শুরু হয়: eight, eleven, eighteen।" : "সংখ্যাটি মুখে বললে স্বরধ্বনি দিয়ে শুরু হয় না।", sure: true };
  }
  if (w.length > 1 && w === w.toUpperCase()) {
    if (AS_WORD[w]) return { art: AS_WORD[w], why: `${w} পুরো শব্দের মতো পড়া হয়, তাই প্রথম ধ্বনিই ধরা হয়।`, sure: true };
    const an = LETTERS.includes(w[0]);
    return { art: an ? "an" : "a", why: `${w} অক্ষর ধরে পড়লে শুরু হয় ${w[0]} অক্ষরের নাম দিয়ে, তার শুরুতে ${an ? "স্বরধ্বনি" : "ব্যঞ্জনধ্বনি"}।`, sure: false };
  }
  if (w.length === 1) {
    const an = LETTERS.includes(w.toUpperCase());
    return { art: an ? "an" : "a", why: `অক্ষরটির নাম মুখে বললে শুরুতে ${an ? "স্বরধ্বনি" : "ব্যঞ্জনধ্বনি"} আসে।`, sure: true };
  }
  const x = w.toLowerCase();
  if (SILENT_H.test(x)) return { art: "an", why: "h লেখা আছে, কিন্তু উচ্চারণ হয় না। শুরুতে স্বরধ্বনি।", sure: true };
  if (ONE.test(x)) return { art: "a", why: "o লেখা, কিন্তু মুখে আসে \"ওয়\" (w) ধ্বনি।", sure: true };
  if (YOU.test(x)) return { art: "a", why: "লেখায় vowel, কিন্তু মুখে আসে \"ইউ\" (y) ধ্বনি।", sure: true };
  if (/^[aeiou]/.test(x)) return { art: "an", why: "শুরুতে স্বরধ্বনি।", sure: true };
  return { art: "a", why: "শুরুতে ব্যঞ্জনধ্বনি।", sure: true };
}
