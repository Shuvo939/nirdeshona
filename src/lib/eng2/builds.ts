/*
 * Sentences of the modifier builder: a bare sentence with its open places ("[a]") and the cards that belong there.
 * `at` is the card's place; cards of one place stand in the order they are listed. All sentences are our own.
 */
export type Card = { w: string; at: string; kind: string; why: string };
export type Build = { bare: string; bn: string; cards: Card[] };
export const BUILDS: Build[] = [
  {
    bare: "The [a] girl [b] [c] won a [d] prize [e].",
    bn: "মেয়েটি একটি পুরস্কার জিতল।",
    cards: [
      { w: "little", at: "a", kind: "adjective", why: "কেমন girl? noun-এর ঠিক আগে।" },
      { w: "village", at: "a", kind: "noun adjective", why: "noun হয়েও আরেক noun-এর বর্ণনা। তাই girl-এর গা ঘেঁষে, little-এর পরে।" },
      { w: "in a red dress", at: "b", kind: "prepositional phrase", why: "phrase লম্বা, তাই noun-এর পরে।" },
      { w: "easily", at: "c", kind: "adverb", why: "কীভাবে জিতল? verb-এর আগে।" },
      { w: "special", at: "d", kind: "adjective", why: "কেমন prize? prize-এর আগে।" },
      { w: "for singing", at: "e", kind: "prepositional phrase", why: "কিসের prize? prize-এর পরে।" },
    ],
  },
  {
    bare: "Kazi Nazrul Islam [a] wrote [b] songs [c].",
    bn: "কাজী নজরুল ইসলাম গান লিখেছেন।",
    cards: [
      { w: ", our national poet,", at: "a", kind: "appositive", why: "নামের আরেক পরিচয়, নামের ঠিক পরে, দুই পাশে কমা।" },
      { w: "many", at: "b", kind: "quantifier", why: "কতগুলো? সংখ্যার শব্দ সবার আগে।" },
      { w: "beautiful", at: "b", kind: "adjective", why: "কেমন গান? সংখ্যার পরে, noun-এর আগে।" },
      { w: "about freedom", at: "c", kind: "prepositional phrase", why: "কিসের গান? songs-এর পরে।" },
    ],
  },
  {
    bare: "[a] the [b] man [c] crossed the [d] road [e].",
    bn: "লোকটি রাস্তা পার হলেন।",
    cards: [
      { w: "Holding my hand,", at: "a", kind: "present participle phrase", why: "যে ধরেছে সে-ই পার হয়েছে: the man। Sentence-এর শুরুতে, পরে কমা।" },
      { w: "old", at: "b", kind: "adjective", why: "বয়স আগে, তারপর অবস্থা: old blind man।" },
      { w: "blind", at: "b", kind: "adjective", why: "man-এর ঠিক আগে।" },
      { w: "slowly", at: "c", kind: "adverb", why: "কীভাবে পার হলেন? verb-এর আগে।" },
      { w: "busy", at: "d", kind: "adjective", why: "ব্যস্ত রাস্তা, মানুষ নয়।" },
      { w: "to buy medicine", at: "e", kind: "infinitive phrase", why: "কেন পার হলেন? উদ্দেশ্য শেষে।" },
    ],
  },
  {
    bare: "The tea [a] was [b] hot [c].",
    bn: "চা-টা গরম ছিল।",
    cards: [
      { w: "made by my aunt", at: "a", kind: "past participle phrase", why: "কোন চা? খালার বানানো। tea-র পরে।" },
      { w: "so", at: "b", kind: "intensifier", why: "কতটা গরম? adjective-এর ঠিক আগে।" },
      { w: "that I burnt my tongue", at: "c", kind: "that clause", why: "so-এর জোড়া: so hot that …" },
    ],
  },
  {
    bare: "[a] boys [b] are playing [c] in the [d] field.",
    bn: "ছেলেরা মাঠে খেলছে।",
    cards: [
      { w: "Those", at: "a", kind: "demonstrative", why: "কোন ছেলেরা? সবার আগে।" },
      { w: "three", at: "a", kind: "numeral", why: "those-এর পরে সংখ্যা।" },
      { w: "tall", at: "a", kind: "adjective", why: "সংখ্যার পরে বর্ণনা: those three tall boys।" },
      { w: "from our class", at: "b", kind: "prepositional phrase", why: "কোন ক্লাসের? noun-এর পরে।" },
      { w: "happily", at: "c", kind: "adverb", why: "কীভাবে খেলছে? playing-এর পরে।" },
      { w: "muddy", at: "d", kind: "adjective", why: "কাদামাখা মাঠ।" },
    ],
  },
];

/** The sentence with these cards in place. */
export function built(b: Build, put: number[]): string {
  const s = b.bare.replace(/\[([a-z])\]/g, (_, at: string) => b.cards.flatMap((c, i) => (c.at === at && put.includes(i) ? c.w : [])).join(" "));
  const x = s.replace(/\s+/g, " ").replace(/ ([,.])/g, "$1").trim();
  return x[0].toUpperCase() + x.slice(1);
}
