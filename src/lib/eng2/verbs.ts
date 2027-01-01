/*
 * English verb forms for the grammar labs and for saying what went wrong in an answer. Pure, no AI:
 * irregular verbs come from the list, the rest from the spelling rules (and are marked as such).
 */
const IRREGULAR = `arise arose arisen|burn burnt burnt|awake awoke awoken|bear bore borne|beat beat beaten|become became become|begin began begun|bend bent bent|bind bound bound|bite bit bitten|bleed bled bled|blow blew blown|break broke broken|bring brought brought|build built built|burst burst burst|buy bought bought|catch caught caught|choose chose chosen|come came come|cost cost cost|cut cut cut|deal dealt dealt|dig dug dug|draw drew drawn|drink drank drunk|drive drove driven|eat ate eaten|fall fell fallen|feed fed fed|feel felt felt|fight fought fought|find found found|fly flew flown|forget forgot forgotten|forgive forgave forgiven|freeze froze frozen|get got got|give gave given|go went gone|grow grew grown|hang hung hung|hear heard heard|hide hid hidden|hit hit hit|hold held held|hurt hurt hurt|keep kept kept|know knew known|lay laid laid|lead led led|leave left left|lend lent lent|let let let|lie lay lain|lose lost lost|make made made|mean meant meant|meet met met|overcome overcame overcome|pay paid paid|put put put|read read read|repay repaid repaid|creep crept crept|forbid forbade forbidden|kneel knelt knelt|light lit lit|quit quit quit|rebuild rebuilt rebuilt|shrink shrank shrunk|slide slid slid|spin spun spun|split split split|spring sprang sprung|stick stuck stuck|swing swung swung|undertake undertook undertaken|withdraw withdrew withdrawn|ride rode ridden|ring rang rung|rise rose risen|run ran run|say said said|see saw seen|seek sought sought|sell sold sold|send sent sent|set set set|shake shook shaken|shine shone shone|shoot shot shot|show showed shown|shut shut shut|sing sang sung|sink sank sunk|sit sat sat|sleep slept slept|speak spoke spoken|spend spent spent|spread spread spread|stand stood stood|steal stole stolen|strike struck struck|sweep swept swept|swim swam swum|take took taken|teach taught taught|tear tore torn|tell told told|think thought thought|throw threw thrown|understand understood understood|wake woke woken|wear wore worn|weep wept wept|win won won|write wrote written`;
const IRR = new Map(IRREGULAR.split("|").map((x) => x.split(" ")).map(([b, p, v]) => [b, [p, v] as const]));
/** Regular verbs the labs know, so that a guess can be told from a known verb. */
const REGULAR = new Set(
  "touch order flow scold heat request injure reopen knock rule publish occur award neglect ban paint lift mend shout deposit accept achieve add admit advise affect agree allow answer appear arrange arrive ask attack avoid bake belong borrow call carry change clean climb close collect complete confine connect consider consist cook count cover cross cry dance decide declare demand depend destroy develop die discuss distribute divide drop earn educate enjoy enter escape explain express face fail fill finish fire follow free gather greet happen harm hate help hope hunt hurry improve increase inform inspire invent invite join jump kick kill laugh learn like listen live look love mind miss move need notice obey observe offer open pass phone plan plant play please plough pollute rain practise practice praise pray prepare prevent protect prove punish push pull reach receive refuse regret remain remember remind repair repent reply rescue respect return reward risk save serve smile smoke solve start stay stop study succeed suffer talk test thank train travel try turn use utter visit wait walk want warn wash waste watch welcome widen wish work worry"
    .split(" "),
);
/** Every verb of the two lists. */
export const KNOWN_VERBS = [...IRR.keys(), ...REGULAR];
/** Verbs that take no object, so they have no passive. */
const NO_PASSIVE = new Set("arise arrive appear agree awake be become belong come consist die fall fly go happen lie live remain rise sit sleep smile stay suffer swim wait walk weep work hurry repent succeed".split(" "));
/** One-syllable (or end-stressed) verbs that double the last letter. */
const DOUBLE = /^(ban|stop|plan|drop|cut|run|sit|hit|put|get|set|swim|win|dig|shut|let|begin|forget|admit|prefer|refer|beg|rob|clap|chat|nod|pat|rub|step|trap|slip|skip|wrap|fit|quit|permit|occur|regret)$/;
/** Verbs of state: not used in a continuous tense in the usual sense. */
export const STATE = new Set("know believe belong understand need want like love hate own seem mean contain consist".split(" "));

export type Forms = { base: string; s: string; past: string; pp: string; ing: string; /** Not in the lists: made by the spelling rules. */ guess: boolean };

export function formsOf(verb: string): Forms | null {
  const base = verb.trim().toLowerCase();
  if (!/^[a-z]{2,15}$/.test(base)) return null;
  if (base === "be") return { base, s: "is", past: "was", pp: "been", ing: "being", guess: false };
  const s = base === "have" ? "has" : /[^aeiou]y$/.test(base) ? `${base.slice(0, -1)}ies` : /(s|sh|ch|x|z|o)$/.test(base) ? `${base}es` : `${base}s`;
  const two = DOUBLE.test(base) ? base + base.at(-1) : base;
  const ing = /[^aeiou]ie$|^(die|lie|tie)$/.test(base) ? `${base.slice(0, -2)}ying` : /[^eoy]e$/.test(base) ? `${base.slice(0, -1)}ing` : `${two}ing`;
  if (base === "have") return { base, s, past: "had", pp: "had", ing: "having", guess: false };
  if (base === "do") return { base, s, past: "did", pp: "done", ing: "doing", guess: false };
  const irr = IRR.get(base);
  const ed = /e$/.test(base) ? `${base}d` : /[^aeiou]y$/.test(base) ? `${base.slice(0, -1)}ied` : `${two}ed`;
  return { base, s, past: irr?.[0] ?? ed, pp: irr?.[1] ?? ed, ing, guess: !irr && !REGULAR.has(base) };
}
export const canPassive = (verb: string) => !NO_PASSIVE.has(verb.trim().toLowerCase());

export const SUBJECTS = ["I", "You", "He", "She", "It", "We", "They"] as const;
export type Subject = (typeof SUBJECTS)[number];
const third = (s: Subject) => s === "He" || s === "She" || s === "It";

export const TENSES = ["present", "present-cont", "present-perf", "present-perf-cont", "past", "past-cont", "past-perf", "past-perf-cont", "future", "future-cont", "future-perf", "future-perf-cont"] as const;
export type Tense = (typeof TENSES)[number];
export type Shape = "yes" | "no" | "ask";

/** The verb of a sentence, split where the subject goes in a question: "Has she | been written". */
export function verbPhrase({ verb, subject, tense, passive, shape }: { verb: string; subject: Subject; tense: Tense; passive: boolean; shape: Shape }): { aux: string; main: string } | null {
  const f = formsOf(verb);
  if (!f || (passive && !canPassive(f.base))) return null;
  // English has no everyday passive of the perfect continuous.
  if (passive && (tense.endsWith("perf-cont") || tense === "future-cont")) return null;
  const am = subject === "I" ? "am" : third(subject) ? "is" : "are";
  const was = subject === "I" || third(subject) ? "was" : "were";
  const have = third(subject) ? "has" : "have";
  const words: string[] = (() => {
    switch (tense) {
      case "present":
        return passive ? [am, f.pp] : f.base === "be" ? [am] : shape === "yes" ? [third(subject) ? f.s : f.base] : [third(subject) ? "does" : "do", f.base];
      case "present-cont":
        return passive ? [am, "being", f.pp] : [am, f.ing];
      case "present-perf":
        return passive ? [have, "been", f.pp] : [have, f.pp];
      case "present-perf-cont":
        return [have, "been", f.ing];
      case "past":
        return passive ? [was, f.pp] : f.base === "be" ? [was] : shape === "yes" ? [f.past] : ["did", f.base];
      case "past-cont":
        return passive ? [was, "being", f.pp] : [was, f.ing];
      case "past-perf":
        return passive ? ["had", "been", f.pp] : ["had", f.pp];
      case "past-perf-cont":
        return ["had", "been", f.ing];
      case "future":
        return passive ? ["will", "be", f.pp] : ["will", f.base];
      case "future-cont":
        return ["will", "be", f.ing];
      case "future-perf":
        return passive ? ["will", "have", "been", f.pp] : ["will", "have", f.pp];
      case "future-perf-cont":
        return ["will", "have", "been", f.ing];
    }
  })();
  const [first, ...rest] = words;
  if (shape === "ask") return { aux: first, main: rest.join(" ") };
  return { aux: "", main: [first, ...(shape === "no" ? ["not"] : []), ...rest].join(" ") };
}

/** Which form of the verb an answer is, in the words the lessons use. */
export function formName(answer: string, verb: string): string | null {
  const f = formsOf(verb);
  const a = answer.trim().toLowerCase().replace(/\s+/g, " ");
  if (!f || !a) return null;
  const w = a.split(" ");
  const last = w.at(-1)!;
  if (w.length === 1) {
    if (f.base === "be") return ({ am: "present", is: "present", are: "present", was: "past", were: "past", been: "V3", being: "V-ing", be: "base form" } as Record<string, string>)[a] ?? null;
    if (a === f.base && f.base !== f.past) return "base form";
    if (a === f.s) return "s/es যুক্ত রূপ";
    if (a === f.ing) return "V-ing";
    if (a === f.past && f.past !== f.pp) return "past form (V2)";
    if (a === f.pp && f.past !== f.pp) return "past participle (V3)";
    if (a === f.past) return "V2 বা V3";
    return null;
  }
  if (w[0] === "to" && last === f.base) return "to + base form";
  const be = /^(am|is|are|was|were|be|been|being)$/;
  if (last === f.ing && w.some((x) => be.test(x))) return w.includes("been") ? "perfect continuous" : "continuous";
  if (last === f.pp && w.some((x) => be.test(x))) return "passive";
  if (last === f.pp && /^(has|have|had)$/.test(w[0])) return w[0] === "had" ? "past perfect" : "present perfect";
  if (last === f.base && /^(will|shall|would|should|can|could|may|might|must)$/.test(w[0])) return `${w[0]} + base form`;
  if (last === f.base && /^(do|does|did)$/.test(w[0])) return `${w[0]} + base form`;
  return null;
}
