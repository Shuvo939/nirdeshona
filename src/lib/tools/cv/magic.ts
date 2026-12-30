import { shownSections, usedItem, type Doc, type Look } from "./model";
import { COLORS, dress, machineReads, templatesFor, type Template } from "./templates";

/*
 * The magic wand: which ready looks suit what is written (the work, the photo, how much there is to say), best
 * first. No AI, nothing leaves the device; the same words always give the same order.
 */
const WORK: [RegExp, string[]][] = [
  [/শিক্ষক|প্রভাষক|অধ্যাপক|teacher|lecturer|professor|tutor/i, ["teacher", "academic", "elegant", "serif"]],
  [/ডাক্তার|চিকিৎসক|নার্স|ফার্মা|doctor|nurse|medic|pharma|dent/i, ["doctor", "clean", "elegant"]],
  [/আইন|উকিল|অ্যাডভোকেট|lawyer|advocate|legal|judge/i, ["lawyer", "serif", "executive"]],
  [/ব্যাংক|হিসাব|bank|account|audit|finance|cashier/i, ["banker", "corporate", "ledger", "govt"]],
  [/সফটওয়্যার|প্রোগ্রাম|ডেভেলপার|ডেটা|software|developer|program|data|web|network/i, ["developer", "solid", "icons", "ats"]],
  [/প্রকৌশল|ইঞ্জিনিয়ার|কারিগরি|engineer|technician/i, ["engineer", "corporate", "dates", "solid"]],
  [/বিক্রয়|মার্কেটিং|বিপণন|sales|marketing|brand/i, ["sales", "bold", "sidebar", "timeline"]],
  [/ডিজাইন|শিল্পী|ভিডিও|design|artist|creative|photo/i, ["poster", "bold", "arc", "pastel"]],
  [/এনজিও|উন্নয়ন|মাঠ|ngo|development|field|project/i, ["ngo", "vertical", "dates", "sidebar"]],
  [/সাংবাদিক|লেখক|সম্পাদ|journal|writer|editor|content/i, ["journal", "serif", "minimal"]],
  [/চালক|ড্রাইভার|ইলেকট্রিশিয়ান|দর্জি|মিস্ত্রি|driver|electric|tailor|mechanic|plumb/i, ["driver", "abroad", "clean"]],
  [/নিরাপত্তা|গার্ড|security|guard|defence/i, ["security", "driver", "govt"]],
  [/ব্যবস্থাপক|পরিচালক|ম্যানেজার|প্রধান|manager|director|head|chief/i, ["executive", "hang", "corporate", "twopage"]],
  [/হোটেল|রিসেপশন|অভ্যর্থনা|এয়ার|hotel|reception|cabin|airline/i, ["banner", "ribbonline", "arc"]],
  [/গবেষ|research|scholar/i, ["academic", "twopage", "serif"]],
];

/** Letters on the page: what says whether it is short or long. */
const amount = (d: Doc) => JSON.stringify(shownSections(d).map((s) => [s.text, s.items.filter(usedItem), s.facts.map((f) => f.value)])).length;

export function fitting(d: Doc): Template[] {
  const all = templatesFor(d.kind);
  // What the person says they are counts before what they did.
  const now = `${d.person.headline} ${d.letter.subject}`;
  const before = d.sections.flatMap((s) => (s.type === "experience" ? s.items.map((i) => i.title) : [])).join(" ");
  const wanted = [now, before].flatMap((work) => WORK.filter(([re]) => re.test(work)).flatMap(([, ids]) => ids));
  const much = amount(d);
  const jobs = d.sections.find((s) => s.type === "experience" && !s.hidden)?.items.filter(usedItem).length ?? 0;
  const photo = !!d.person.photo && d.look.photo !== "none";
  const score = (t: Template, i: number) => {
    const at = wanted.indexOf(t.id);
    let n = at < 0 ? 0 : 40 - at * 2;
    // Looks made round a photo want one; a monogram is for a page without.
    if (t.round || t.head === "banner" || t.head === "arc") n += photo ? 8 : -12;
    if (t.head === "initial") n += photo ? -20 : 8;
    if (t.dense) n += much > 1900 ? 10 : -6;
    if (t.side !== "none") n += much > 700 ? 4 : -6;
    if (t.list) n += jobs > 1 ? 6 : -8;
    if (t.id === "fresher" || t.id === "intern") n += jobs ? -4 : 12;
    if (machineReads(t)) n += 1;
    return n - i * 0.01;
  };
  return all.map((t, i) => ({ t, n: score(t, i) })).sort((a, b) => b.n - a.n).map((x) => x.t);
}

/** The next look: every fitting template once in its own colour, then round again in others. */
export function magic(d: Doc, step: number): Look {
  const list = fitting(d);
  const t = list[step % list.length];
  const lap = Math.floor(step / list.length);
  return dress(d.look, t.id, lap ? COLORS[(step + lap) % COLORS.length] : "");
}
