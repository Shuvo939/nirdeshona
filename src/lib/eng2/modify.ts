import { normEnglish } from "./set-text";
import { formsOf, KNOWN_VERBS } from "./verbs";

/*
 * Modifiers (question 9): the paper names the kind of word, and many words of that kind can be right. An answer from
 * the list is right. Any other is judged by its kind: the wrong kind is wrong; the right kind is "unsure", because
 * whether the word fits the sentence is not something rules can tell.
 */
export const KINDS = ["adj", "noun", "comp", "poss", "dem", "art", "quant", "num", "int", "adv", "advp", "ing", "pp", "inf", "prep", "app"] as const;
export type Kind = (typeof KINDS)[number];

const set = (x: string) => new Set(x.split(" "));
const POSS = set("my our your his her its their one's");
const DEM = set("this that these those such");
const ART = set("a an the every each any some no either neither one another this that");
const QUANT = set("many much few little some several most all enough no a an lots plenty hundreds thousands millions countless numerous various both any more less half two three four five six seven eight nine ten eleven twelve twenty thirty forty fifty hundred thousand lakh lakhs million one first second third sufficient different only hardly almost not very about");
const INT = set("very so too quite rather really extremely highly truly fairly pretty absolutely completely totally terribly awfully most more much incredibly unusually especially particularly deeply greatly simply");
const ADV = set("always never often sometimes usually seldom rarely soon still already just once also hardly well fast hard late early daily again there here everywhere together alone twice immediately at in on every all like as by with without not barefoot long far nonstop safe cats");
const LY_ADJ = set("friendly lovely lonely lively deadly early daily holy ugly silly costly elderly orderly curly manly chilly jolly hilly early");
const PREP = set("of in on at by for from with without to under over near beside behind before after about into through across between among against during inside outside around like beyond above below along");
const BE = set("is are was were am be been being who whom which that has have had do does did will would can could shall should may might must and but or");
const ING_BASE = set("bring sing ring swing spring fling cling string sting feed need speed breed heed seed weed");
const PP = new Set(KNOWN_VERBS.flatMap((v) => formsOf(v)?.pp ?? []));

/** Could this be a word or phrase of the kind asked for? */
export function ofKind(kind: Kind, answer: string): boolean {
  const t = normEnglish(answer).replace(/,/g, "").split(" ").filter(Boolean);
  const [w] = t;
  if (!w) return false;
  const small = POSS.has(w) || DEM.has(w) || BE.has(w) || PREP.has(w);
  const ly = /ly$/.test(w) && !LY_ADJ.has(w);
  switch (kind) {
    case "poss":
      return POSS.has(w) || /['’]s?\b|s['’]/.test(answer);
    case "dem":
      return DEM.has(w);
    case "art":
      return ART.has(w) || POSS.has(w);
    case "quant":
    case "num":
      return QUANT.has(w);
    case "int":
      return INT.has(w) || ly;
    case "adv":
    case "advp":
      return !DEM.has(w) && !POSS.has(w) && !BE.has(w) && (ly || ADV.has(w) || (kind === "advp" && PREP.has(w) && t.length > 1));
    case "ing":
      return /.ing$/.test(w);
    case "inf":
      return w === "to" && t.length > 1 && (!/(ing|ed)$/.test(t[1]) || ING_BASE.has(t[1])) && !POSS.has(t[1]) && !ART.has(t[1]);
    case "prep":
      return PREP.has(w) && t.length > 1;
    case "app":
      return t.length > 1 && !BE.has(w) && !PREP.has(w) && !/ing$/.test(w);
    case "comp":
      return !small && (t.length > 1 || w.includes("-"));
    case "pp":
      return !small && !ly && !/ing$/.test(w) && (PP.has(w.split("-")[0]) || /(ed|en|wn|nt|lt|ught|ung|unk|ept)$/.test(w) || t.length > 1);
    case "adj":
    case "noun":
      return !small && !ly && w !== "a" && w !== "an" && w !== "the" && w !== "to" && t.length < 4;
  }
}

export const judgeKind = (kind: string, answer: string): "no" | "unsure" => (ofKind(kind as Kind, answer) ? "unsure" : "no");
