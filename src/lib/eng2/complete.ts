import { normEnglish } from "./set-text";
import { formsOf, KNOWN_VERBS } from "./verbs";

/*
 * Completing sentences (question 4): the learner writes the rest in their own words, so there is no one right
 * answer. What can be checked without AI is the frame the first half asks for: "high time we" + past, "lest" +
 * should, "unless" + present. ok = the frame is there; no = it is not; unsure = a word we don't know stands in
 * the way, said openly and not counted. The meaning is always the learner's own to compare with the samples.
 */
export const SHAPES = ["past", "present", "will", "would", "wouldhave", "had", "can", "should", "to", "base", "phrase", "clause"] as const;
export type Shape = (typeof SHAPES)[number];
export type Verdict = "ok" | "no" | "unsure";

/** Everyday regular verbs the verb lab has no need of. */
const MORE = "suit dirty trouble accuse adopt afford announce annoy apologise apply assist assure attend attract base bless boil breathe brush burn camp cause challenge chase cheat check cheer choke civilise clap comfort command compare compete complain compose conquer continue contribute control correct cough create cultivate cure cycle damage dare date delay deliver depart deserve design dictate disagree disappear disappoint disobey disturb donate doubt drag dream dress drown earn elect employ encourage end enter establish exchange excuse exercise exist expand expect experience explode export feel fetch filter fix float flow flower fold force form gain gather guess guide hand handle harvest hesitate honour hurry ignore imagine import impress include injure insult interest introduce investigate iron knock lack land last lead limp load lock manage march mark marry matter measure memorise mention migrate misuse mix motivate name nurse obtain offend organise overcome owe own pack park pick plant point post postpone pour prefer present press pretend print proceed produce progress promise pronounce prosper provide quarrel question quit raise realise recite recognise recover recycle reduce refresh register relax release rely repay replace represent request respect rest result retire return reward roar roll row ruin rush sail satisfy scold scream search separate serve settle shape share shine shiver shut sign smell snatch solve spare spoil spray spread stare step store strike stumble submit succeed suggest supply support suppose survive surprise surround surrender swallow switch talk taste tease thank tidy tie tire touch tour train translate trap travel treat tremble trust turn type understand unite use utilise vanish visit vote wait wander warm warn wash waste water wave weaken weigh welcome whisper widen win wipe wish wonder worry worship wound wrap yell do have".split(" ");
const base = new Set<string>(["be"]), s = new Set<string>(), past = new Set<string>(), pp = new Set<string>(["been"]);
for (const v of [...KNOWN_VERBS, ...MORE]) {
  const f = formsOf(v);
  if (!f || v === "be") continue;
  base.add(f.base);
  s.add(f.s);
  past.add(f.past);
  pp.add(f.pp);
}
const words = (x: string) => x.split(" ");
const ADV = new Set(words("not never always also really soon just only often ever still all both at once surely easily then now"));
const DET = new Set(words("a an the my our your his her its their this that these those some any no every each much many more good great hard"));
const NOW = new Set(words("am is are has have do does"));
const PAST = new Set(words("was were had did"));
const MODAL = new Set(words("will shall can may must would could should might"));
/** Verbs that are everyday nouns too: "without delay", "by hard work". */
const NOUN = new Set(words("care change delay doubt fear force hate help hope hurry lack love need order pain practice rain respect rest sleep smoke support talk trust use work worry"));
const SUBJECT = new Set(words("i he she they we"));

/** Is this the plain form of a verb? */
function plain(w: string | undefined): Verdict {
  if (!w) return "no";
  if (base.has(w)) return "ok";
  return s.has(w) || past.has(w) || pp.has(w) || NOW.has(w) || PAST.has(w) || MODAL.has(w) || /(ed|ing)$/.test(w) || SUBJECT.has(w) || w === "to" ? "no" : "unsure";
}
const third = (w: string | undefined): Verdict => (!w ? "no" : pp.has(w) || /ed$/.test(w) ? "ok" : base.has(w) || s.has(w) || past.has(w) || /ing$/.test(w) || DET.has(w) ? "no" : "unsure");
const skip = (t: string[], i: number) => {
  while (i < t.length && (ADV.has(t[i]) || (/ly$/.test(t[i]) && !base.has(t[i])))) i++;
  return i;
};
/** One of these modals, then the plain form (or have + V3). */
function modal(t: string[], list: string, perfect = false): Verdict {
  const all = words(list);
  const i = t.findIndex((w) => MODAL.has(w));
  if (i < 0 || !all.includes(t[i])) return "no";
  const j = skip(t, i + 1);
  if (perfect) return t[j] === "have" ? third(t[skip(t, j + 1)]) : "no";
  return t[j] === "have" && third(t[skip(t, j + 1)]) === "ok" ? "no" : plain(t[j]);
}
/** The words that carry a tense, in order: after "to" and right after a, the, my … there is none. */
const finite = (t: string[]) =>
  t.flatMap((w, i): { w: string; kind: "now" | "past" | "modal" | "both"; strong: boolean }[] => {
    if (t[i - 1] === "to" || (i > 0 && DET.has(t[i - 1]) && t[i - 1] !== "that")) return [];
    if (NOW.has(w)) return [{ w, kind: "now", strong: true }];
    if (PAST.has(w)) return [{ w, kind: "past", strong: true }];
    if (MODAL.has(w)) return [{ w, kind: "modal", strong: true }];
    const b = base.has(w) || s.has(w), p = past.has(w) || /[a-z]{2}ed$/.test(w);
    return b || p ? [{ w, kind: b && p ? "both" : b ? "now" : "past", strong: false }] : [];
  });

function one(shape: Shape, t: string[]): Verdict {
  const f = finite(t);
  switch (shape) {
    case "will":
      return modal(t, "will shall can may must should");
    case "would":
      return modal(t, "would could might should");
    case "wouldhave":
      return modal(t, "would could might should", true);
    case "can":
      return modal(t, "can could may might will would shall should");
    case "should": {
      if (t.includes("not")) return "no";
      if (t.some((w) => MODAL.has(w))) return modal(t, "should might may");
      return f.length ? (base.has(f[0].w) ? "ok" : "no") : "unsure";
    }
    case "had": {
      const i = t.indexOf("had");
      return i < 0 ? "no" : third(t[skip(t, i + 1)]);
    }
    case "past": {
      const i = f.findIndex((x) => x.kind === "past" || x.kind === "both" || ["could", "would", "might"].includes(x.w));
      const wrong = f.findIndex((x) => x.strong && (x.kind === "now" || ["will", "shall", "can", "may", "must"].includes(x.w)));
      if (i >= 0 && (wrong < 0 || i < wrong)) return "ok";
      return f.length ? "no" : "unsure";
    }
    case "present": {
      if (!f.length) return "unsure";
      if (f.some((x) => ["will", "shall", "would"].includes(x.w))) return "no";
      return f.find((x) => x.strong || x.kind !== "both")?.kind === "past" ? "no" : "ok";
    }
    case "to": {
      const i = t.indexOf("to");
      return i < 0 ? "no" : plain(t[skip(t, i + 1)]);
    }
    case "base":
      return plain(t[skip(t, 0)]);
    case "clause":
      return t.length < 2 ? "no" : f.length ? "ok" : "unsure";
    case "phrase": {
      const at = t.findIndex((w) => ["who", "which", "that", "what", "when", "where"].includes(w));
      const head = at > 0 ? t.slice(0, at) : t;
      if (SUBJECT.has(t[0]) || t[0] === "it" || t[0] === "to" || finite(head).some((x) => x.strong)) return "no";
      return /ing$/.test(t[0]) || !base.has(t[0]) || NOUN.has(t[0]) ? "ok" : "unsure";
    }
  }
}

/** After a form of be these are nouns or adjectives, not a second verb: "is open", "was like a dream". */
const NOT_VERB = new Set(words("free ban award cook cost cut heat plant play promise visit walk paint open clean like live present correct welcome separate land water flower shape point set"));
const BE = new Set(words("am is are was were be"));
/** Two verbs that cannot stand together, wrong in every frame: "did not went", "was go home", "will be fail". */
const clash = (t: string[]) =>
  t.some((w, i) => {
    const x = t[skip(t, i + 1)];
    if (!x) return false;
    if (["do", "does", "did"].includes(w) && t[i + 1] === "not") return plain(x) === "no";
    return BE.has(w) && base.has(x) && !pp.has(x) && x !== "be" && !NOUN.has(x) && !NOT_VERB.has(x) && !MORE.includes(x);
  });
/** "he'd go" = would, "he'd gone" = had. */
const openD = (t: string[]) => t.flatMap((w, i) => (/^[a-z]+'d$/.test(w) ? [w.slice(0, -2), plain(t[skip(t, i + 1)]) === "ok" && !pp.has(t[skip(t, i + 1)]) ? "would" : "had"] : [w]));

/** The best verdict over the frames that would do ("past or to"). */
export function frame(shapes: Shape[], answer: string): Verdict {
  const t = openD(normEnglish(answer.replace(/[.,;:!?"“”()]/g, " ")).replace(/\bcannot\b/g, "can not").split(" ").filter(Boolean));
  if (!t.length) return "no";
  if (clash(t)) return "no";
  const v = shapes.map((x) => one(x, t));
  return v.includes("ok") ? "ok" : v.includes("unsure") ? "unsure" : "no";
}
