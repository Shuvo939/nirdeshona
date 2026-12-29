/*
 * Finding a tool by what someone wants to do: "ছবি KB কমানো", "chobi choto", "pasport foto".
 * Words are compared as written, by how they sound (one skeleton of consonants for Bangla and
 * Banglish), and with one slip of the finger.
 */
const SOUND = new Map(
  "k:কখ g:গঘ n:ঙঞণনং c:চছ j:জঝয t:টঠতথৎ d:ডঢদধ p:প f:ফ b:বভ m:ম r:র l:ল s:শষস h:হ".split(" ").flatMap((x) => [...x.slice(2)].map((c) => [c, x[0]] as const)),
);
/** Letters whose sound is written in several ways in Banglish. */
const LATIN: [RegExp, string][] = [
  [/ph/g, "f"], [/chh|ch/g, "c"], [/ck|kh|q/g, "k"], [/gh/g, "g"], [/[jz]h|z/g, "j"], [/th/g, "t"], [/dh/g, "d"], [/bh|v/g, "b"], [/sh/g, "s"], [/ng/g, "n"], [/rh/g, "r"], [/x/g, "ks"],
];

export const foldWord = (s: string) =>
  s.normalize("NFC").toLowerCase().replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
export const wordsOf = (s: string) => foldWord(s).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

/** How a word sounds, without its vowels: ছবি and "chobi" are both "cb". */
export function skeleton(word: string): string {
  // ড় ঢ় য় are a letter and a dot (NFC keeps them apart); ক্ষ is said "kh".
  let w = foldWord(word).replace(/[\u09a1\u09a2]\u09bc/g, "r").replace(/\u09af\u09bc/g, "").replace(/\u0995\u09cd\u09b7/g, "k");
  w = w.replace(/[\u0980-\u09ff]/g, (c) => SOUND.get(c) ?? "");
  for (const [re, to] of LATIN) w = w.replace(re, to);
  return w.replace(/[aeiouyw]/g, "").replace(/[^a-z0-9]/g, "").replace(/(.)\1+/g, "$1");
}

/** One letter more, less, other, or two changed places. */
export function oneSlip(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/** Endings and filler that say nothing about the job ("করব", "make", "how to"). */
const NOISE = new Set("করা করব করবো করতে করুন কর চাই হবে হিসাব ক্যালকুলেটর কীভাবে কিভাবে কি কী আমার একটা একটি এর দিয়ে জন্য থেকে tool tools টুল how to a an the my me i want make online free kivabe korbo korte korar kora chai amar ekta er hisab calculator".split(" ").map((w) => w.normalize("NFC")));

const near = (q: string, w: string): number => {
  if (w === q) return 4;
  if (q.length >= 2 && w.startsWith(q)) return 3;
  if (w.length >= 3 && q.startsWith(w) && q.length - w.length <= 3) return 2.5; // "ছবির", "photos"
  if (q.length >= 4 && w.length >= 4 && oneSlip(q, w)) return 2;
  return 0;
};

export type Findable = { /** Names, the ones that count most. */ name: string; text: string; words: string };

/** The best first; every word that means something has to be there. Nothing asked: everything, as it came. */
export function findTools<T extends Findable>(query: string, items: T[], max = 20): T[] {
  const all = wordsOf(query);
  const asked = all.filter((w) => !NOISE.has(w));
  const qs = asked.length ? asked : all;
  if (!qs.length) return items.slice(0, max);
  return items
    .map((item, at) => {
      const name = wordsOf(item.name);
      const words = wordsOf(item.words);
      const text = wordsOf(item.text);
      const sounds = new Set([...name, ...words].map(skeleton));
      let score = 0;
      let missed = 0;
      for (const q of qs) {
        const sk = skeleton(q);
        const best = Math.max(
          ...name.map((w) => near(q, w) * 1.5),
          ...words.map((w) => near(q, w)),
          ...text.map((w) => (near(q, w) >= 3 ? 1 : 0)),
          sk.length >= 2 && sounds.has(sk) ? 1.8 : 0,
          0,
        );
        if (best) score += best;
        else missed++;
      }
      // "PDF থেকে ছবি" and "ছবি থেকে PDF" have the same words: the order in which they are said tells them apart.
      if (all.length > 2 && [name, words].some((w) => ` ${w.join(" ")} `.includes(` ${all.join(" ")} `))) score += 2;
      return { item, at, score, missed };
    })
    .filter((x) => x.score > 0 && x.missed <= (qs.length > 2 ? Math.floor(qs.length / 3) : 0))
    .sort((a, b) => a.missed - b.missed || b.score - a.score || a.at - b.at)
    .slice(0, max)
    .map((x) => x.item);
}
