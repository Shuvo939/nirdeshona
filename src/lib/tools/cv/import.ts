import { emptyItem, kindOf, MAX, newDoc, tagsOf, uid, usedItem, type Doc, type Fact, type Item, type Lang, type Person, type Section, type SectionType } from "./model";
import { HEADS } from "./words";

/*
 * An old CV's words, put in their places by plain rules (pure; nothing is sent anywhere). Nothing is made up
 * and nothing is thrown away: what finds no place stands in a section of its own at the end.
 */
export type Imported = { doc: Doc; /** The section with the words that found no place, or "". */ rest: string; /** The sections found, in their order. */ found: SectionType[] };

/** A little under what a section holds: letters of two parts are counted as one here. */
const LONG = MAX.text - 1000;

/* ---- headings */
const ALIAS: [SectionType, RegExp][] = [
  ["objective", /^(career |professional |personal |job )?(objectives?|goals?|summary|profile|statement|aim)( summary| statement)?$|^(executive |professional |career )?(summary|overview)$|^about( me)?$|^ক্যারিয়ার (উদ্দেশ্য|লক্ষ্য|অবজেক্টিভ|সারাংশ)$|^(পেশাগত )?(উদ্দেশ্য|লক্ষ্য|সারসংক্ষেপ|পরিচিতি)$|^নিজের (কথা|সম্পর্কে)$|^আমার সম্পর্কে$/],
  ["education", /^(academic|education(?:al)?)( and professional)?( qualifications?| backgrounds?| details| records?| credentials| history| information| profile)?s?$|^qualifications?$|^শিক্ষাগত( যোগ্যতা| তথ্য| বিবরণ)?$|^শিক্ষা( জীবন| ও যোগ্যতা)?$|^(একাডেমিক|শিক্ষা) যোগ্যতা$/],
  ["experience", /^(work(ing)?|job|professional|career|employment|practical|relevant|internship)?( and internship)? ?(experiences?|histor(y|ies)|records?)( details| summary)?$|^(internships?|employment)$|^(কর্ম|কাজের|চাকরির|পেশাগত|বাস্তব) ?(অভিজ্ঞতা|ইতিহাস)$|^অভিজ্ঞতা$|^ইন্টার্নশিপ$/],
  ["projects", /^(academic |personal |key |major |selected |thesis and )?projects?( works?| experience)?$|^(আমার )?(প্রকল্প|প্রজেক্ট)(সমূহ| কাজ)?$/],
  ["training", /^(professional |special )?(trainings?|courses?|certifications?|certificates?|licen[cs]es?)( and (trainings?|courses?|certifications?|certificates?|workshops?|licen[cs]es?))*( details| summary| received| attended)?$|^professional qualifications?$|^(পেশাগত )?(প্রশিক্ষণ|কোর্স|সনদ|ট্রেনিং)( ও (কোর্স|সনদ|কর্মশালা))?(সমূহ)?$/],
  ["publications", /^(research )?(publications?|papers?)( and (research|presentations?))?$|^প্রকাশনা(সমূহ)?$/],
  ["research", /^(research|thesis|dissertation)( experience| interests?| works?| and thesis)?$|^গবেষণা( অভিজ্ঞতা| কাজ)?$|^থিসিস$/],
  ["awards", /^(honou?rs?|awards?|achievements?|scholarships?|accomplishments?)( and (honou?rs?|awards?|achievements?|scholarships?|recognitions?))*$|^(পুরস্কার|অর্জন|সম্মাননা|বৃত্তি)( ও (অর্জন|পুরস্কার|সম্মাননা|বৃত্তি))?(সমূহ)?$/],
  ["volunteer", /^(volunteer(ing)?|voluntary|social|leadership|organi[sz]ational|extra ?-?curricular|co ?-?curricular)( and (leadership|voluntary|social|extra ?-?curricular))?( works?| activit(y|ies)| experiences?| involvements?| services?)*$|^activities$|^(স্বেচ্ছাসেবা|স্বেচ্ছাসেবী কাজ|সাংগঠনিক (কাজ|দক্ষতা|অভিজ্ঞতা)|সহশিক্ষা( কার্যক্রম)?|সামাজিক কাজ)( ও সংগঠন)?$/],
  ["computer", /^(computer|it|technical|ict|software|digital)( and (it|technical|software))? ?(skills?|literacy|knowledge|proficienc(y|ies)|expertise|competenc(y|ies))$|^(কম্পিউটার|কারিগরি|প্রযুক্তিগত|আইটি)( বিষয়ক)? (দক্ষতা|জ্ঞান|অভিজ্ঞতা)$/],
  ["languages", /^languages?( and communication)?( skills?| proficienc(y|ies)| known| efficiency)?$|^ভাষা(গত)?( দক্ষতা| জ্ঞান)?$/],
  ["skills", /^(key |core |professional |soft |other |personal |special |relevant |major |additional )?(skills?|competenc(y|ies)|expertise|strengths?|abilities|proficienc(y|ies)|specialization)( and (abilities|expertise|competencies|strengths|interests?|tools|qualifications?))?( set| summary)?$|^(পেশাগত |অন্যান্য |বিশেষ |ব্যক্তিগত |মূল )?(দক্ষতা|যোগ্যতা ও দক্ষতা|গুণাবলি)(সমূহ)?$/],
  ["interests", /^(personal |areas? of |field of )?(interests?|hobb(y|ies))( and (interests?|hobb(y|ies)))?$|^(শখ|আগ্রহ)( ও (শখ|আগ্রহ))?$|^আগ্রহের বিষয়$/],
  ["personal", /^(personal|other|basic)( details?| informations?| data| profile| particulars| bio-?data)$|^bio-?data$|^(ব্যক্তিগত|অন্যান্য|মৌলিক) (তথ্য|বিবরণ|তথ্যাবলি|তথ্যাবলী)$/],
  ["references", /^(professional |academic |character )?(references?|referees?)$|^রেফারেন্স(সমূহ)?$|^সুপারিশকারী$/],
  ["declaration", /^(declaration|certification|undertaking)$|^(ঘোষণা|অঙ্গীকার)(পত্র|নামা)?$/],
  ["contact", /^contacts?( me| details?| informations?| address| us| person)?$|^যোগাযোগ(ের ঠিকানা|ের তথ্য| তথ্য)?$/],
  ["family", /^family( details?| informations?| background)?$|^(পারিবারিক|পরিবারের) (তথ্য|বিবরণ|পরিচয়)$/],
  ["profession", /^(profession(al)?|occupation(al)?)( details?| informations?)?$|^(পেশা|পেশাগত তথ্য|পেশা ও কর্ম)$/],
  ["partner", /^(expected |expectations?( about| for)?( life)? ?)partner('?s)?( qualities| details)?$|^(partner|expectations?)( preferences?| expectations?)?$|^(যেমন জীবনসঙ্গী চাই|প্রত্যাশা|যেমন পাত্র(ী)? চাই|জীবনসঙ্গী(র)? (কাছে )?প্রত্যাশা)$/],
];
const DROP = /^(curriculum vitae|resume|résumé|cv|c\.v\.?|bio-?data|marriage bio-?data|জীবনবৃত্তান্ত|জীবন বৃত্তান্ত|বায়োডাটা|সিভি|curriculum vitae of|resume of|cv of|page \d+( of \d+)?|পাতা [০-৯]+)$/i;

/** য়, ড়, ঢ় are written two ways; one is kept, so words can be compared. */
const norm = (s: string) => s.normalize("NFC").replace(/\u09AF\u09BC/g, "\u09DF").replace(/\u09A1\u09BC/g, "\u09DC").replace(/\u09A2\u09BC/g, "\u09DD");
const ALIASES = ALIAS.map(([t, r]) => [t, new RegExp(norm(r.source), "i")] as const);
const bare = (s: string) => norm(s).replace(/^[\s\p{P}\p{S}]*([0-9০-৯]{1,2}[.):\s-]+|[a-zivx]{1,3}[.)]\s+)?/iu, "").replace(/[\s:：.\-–—_=*|]+$/u, "").replace(/\s*\(s\)/gi, "s").replace(/\s*[&/]\s*|\s+এবং\s+/g, (m) => (/এবং/.test(m) ? " ও " : " and ")).replace(/\s+/g, " ").trim();

export function headingOf(line: string): SectionType | null {
  const s = bare(line).toLowerCase();
  if (!s || s.length > 60) return null;
  // "S K I L L S"
  const tight = /^(\p{L} )+\p{L}$/u.test(s) ? s.replace(/ /g, "") : s;
  return ALIASES.find(([, r]) => r.test(tight))?.[0] ?? null;
}

/* ---- small things to know a piece by */
const EMAIL = /[^\s@<>(),;:|]+@[^\s@<>(),;:|]+\.[a-z]{2,}/i;
const PHONE = /(?:\+?(?:88|৮৮)[\s-]?)?[0০][1১][3-9৩-৯](?:[\s-]?[0-9০-৯]){8}(?![0-9০-৯])|\+[1-9][\d\s-]{7,16}\d/;
const LINK = /(?:https?:\/\/|www\.)[^\s|,]+|(?:[\w-]+\.)*(?:linkedin|github|gitlab|behance|facebook|medium|dribbble|vercel|netlify)\.(?:com|net|io|app|in)[^\s|,]*/i;
const BULLET = /^\s*(?:[•●○▪■□◆◇➢➤►✓✔❖⁃∙·*§]|[-–—](?=\s)|o(?=\s)|\uF0B7|\uF0A7|\uF0D8|\uF076)\s*/;
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|জানুয়ারি|ফেব্রুয়ারি|মার্চ|এপ্রিল|মে|জুন|জুলাই|আগস্ট|সেপ্টেম্বর|অক্টোবর|নভেম্বর|ডিসেম্বর)\\.?";
const YEAR = "(?:(?:19|20)\\d{2}|(?:১৯|২০)[০-৯]{2})";
const DAY = `(?:${MONTH}\\s+[0-9০-৯]{1,2},?\\s+|(?:[0-9০-৯]{1,2}(?:st|nd|rd|th)?[\\s./-])?(?:${MONTH}|[0-9০-৯]{1,2})[\\s,./'’-]*)?${YEAR}`;
const NOW = "(?:present|till (?:now|date|today)|to date|now|current(?:ly)?|continu(?:ing|e)|ongoing|today|বর্তমান|চলমান|এখন|অদ্যাবধি|আজ পর্যন্ত)";
const RANGE = new RegExp(norm(`(?:from\\s+)?(?:${DAY}|${MONTH})\\s*(?:থেকে|হতে|to|until|[-–—~])\\s*(?:${DAY}|${NOW})(?:\\s*পর্যন্ত)?`), "i");
const ONE = new RegExp(norm(`^(?:(?:passing year|year|session|সাল|পাসের সাল|since)\\s*[:\\-]?\\s*)?${DAY}(?:\\s*[-–]\\s*[0-9০-৯]{2,4})?$`), "i");
const RESULT = /(?:c?\.?g\.?p\.?a\.?|সিজিপিএ|জিপিএ)[^,|\t;]*[0-9০-৯][^,|\t;]*|[0-9০-৯][.][0-9০-৯]{1,2}\s*(?:\(?\s*(?:out of|on|এর মধ্যে)\s*[0-9০-৯.]+\)?|\/\s*[0-9০-৯](?:\.[0-9০-৯]+)?)|(?:1st|2nd|3rd|first|second|third|প্রথম|দ্বিতীয়|তৃতীয়)\s*(?:class|division|বিভাগ|শ্রেণি)(?:\s*\(.*?\))?/i;
const PLACE = /universit|college|school|institut|madrasa|polytechnic|academy|\bboard\b|বিশ্ববিদ্যালয়|কলেজ|স্কুল|বিদ্যালয়|মাদ্রাসা|মাদরাসা|ইনস্টিটিউট|পলিটেকনিক|একাডেমি|বোর্ড|\b(?:ltd|limited|bank|company|corporation|corp|inc|group|ngo|foundation|hospital|agency|pharma\w*|industries|ministry|enterprise|traders|telecom|brac)\b|লিমিটেড|লি\.|ব্যাংক|কোম্পানি|গ্রুপ|ফাউন্ডেশন|হাসপাতাল|মন্ত্রণালয়|অধিদপ্তর|সংস্থা|প্রাইভেট/i;
const DEGREE = /^(?:(?:higher |junior )?secondary\b|s\.?s\.?c\b|h\.?s\.?c\b|j\.?s\.?c\b|dakhil|alim\b|fazil|kamil|a[- ]level|o[- ]level|diploma|b\.?\s?sc|b\.?b\.?a|b\.?\s?a\b|b\.?\s?com|b\.?\s?s\.?s|b\.?\s?ed|m\.?\s?sc|m\.?b\.?a|m\.?\s?a\b|m\.?\s?com|m\.?\s?s\.?s|m\.?\s?ed|m\.?\s?phil|ph\.?\s?d|ll\.?\s?b|ll\.?\s?m|mbbs|bachelor|master|honou?rs|graduat|এসএসসি|এইচএসসি|জেএসসি|দাখিল|আলিম|ফাজিল|কামিল|ডিপ্লোমা|বিএসসি|বিবিএ|বিএসএস|বিকম|বিএ\b|বি\.এ|এমএ|এমএসসি|এমবিএ|এমএসএস|এমকম|স্নাতক|অনার্স|মাস্টার্স|মাধ্যমিক|উচ্চ মাধ্যমিক)/i;
const ADDRESS = /address|\b(road|house|flat|village|vill|post|p\.?o\.?|upazila|thana|p\.?s\.?|dist(rict)?|sector|block|dhaka|chattogram|chittagong|rajshahi|khulna|sylhet|barishal|barisal|rangpur|mymensingh|cumilla|comilla|gazipur|bangladesh)\b|ঠিকানা|রোড|বাড়ি|বাসা|গ্রাম|ডাকঘর|উপজেলা|থানা|জেলা|ঢাকা|চট্টগ্রাম|রাজশাহী|খুলনা|সিলেট|বরিশাল|রংপুর|ময়মনসিংহ|কুমিল্লা/i;
const ADDRESSES = new RegExp(norm(ADDRESS.source), "i");
/** The person's own words for a field, before a colon. */
const FIELD: [keyof Item | "group", RegExp][] = [
  ["title", /^(name of )?(the )?(exam(ination)?( title)?|degree( title)?|post|position|designation|job title|role|name|course( name| title)?|title|training title|project( name| title)?|পরীক্ষা(র নাম)?|ডিগ্রি|পদ(বি)?|নাম|কোর্স(ের নাম)?|শিরোনাম)$/i],
  ["place", /^(name of )?(the )?(institut(e|ion)s?|universit(y|ies)|college|school|organi[sz]ation|company( name)?|employer|office|board|institution\/board|(company )?location|প্রতিষ্ঠান(ের নাম)?|বিশ্ববিদ্যালয়|কলেজ|স্কুল|বোর্ড|কর্মস্থল)$/i],
  ["time", /^(pass(ing|ed)?\.? ?year|pas\.? ?year|year( of passing)?|session|duration|period|date|time|from|সাল|পাসের সাল|পাশের সাল|সময়(কাল)?|মেয়াদ|শিক্ষাবর্ষ|সেশন)$/i],
  ["result", /^(result|grade|g\.?p\.?a|c\.?g\.?p\.?a|division|class|ফলাফল|জিপিএ|সিজিপিএ|গ্রেড|শ্রেণি)$/i],
  ["group", /^((group|subject|major|discipline|concentration)( ?(\/|and) ?(group|subject|major))?|বিভাগ\/বিষয়|গ্রুপ|শাখা|বিষয়)$/i],
];
const FIELDS = FIELD.map(([f, r]) => [f, new RegExp(norm(r.source), "i")] as const);
const fieldOf = (label: string) => FIELDS.find(([, r]) => r.test(label.replace(/^name of the? /i, "").trim()))?.[0] ?? FIELDS.find(([, r]) => r.test(label.trim()))?.[0];

/** "Label: value", with a colon or as two cells of a row. */
function labelled(line: string): [string, string] | null {
  const m = /^([^:：\t]{2,48}?)\s*(?:[\t ]*[:：][\t ]*|\t+)(\S.*)$/u.exec(line);
  return m && !/^https?$/i.test(m[1]) ? [m[1].replace(BULLET, "").trim(), m[2].replace(/^[:：\t ]+/, "").replace(/\t+/g, " ").trim()] : null;
}

const add = (a: string, b: string, by = ", ") => (a && b ? `${a}${by}${b}` : a || b);
const isShort = (s: string) => s.length <= 90 && (!/[.।]$/.test(s) || s.length < 30 || /\b(ltd|inc|co|corp|pvt)\.$|লি\.$/i.test(s));

/* ---- lists: education, work and the rest */
/** Two people side by side, each line with its label: "Name : Karim ⇥ Salam". */
function sideBySide(list: string[]): string[] {
  const rows = list.filter((l) => l.trim()).map((l) => /^([^:：\t]{2,40}?)\s*[:：\t]+\s*([^\t]+?)\t+(?:[:：]\s*)?([^\t]+)$/.exec(l.trim()));
  const two = rows.filter(Boolean).length;
  if (two < 2 || two < 0.6 * rows.length) return list;
  const lines = list.filter((l) => l.trim());
  return [2, 3].flatMap((n) => ["", ...rows.flatMap((m, i) => (m ? [`${m[1]}: ${m[n].replace(new RegExp(`^${m[1].replace(/[^\p{L}\p{N} ]/gu, ".")}\\s*[:：]\\s*`, "iu"), "")}`] : n === 2 ? [lines[i]] : []))]);
}
const cellsOf = (line: string) => line.split("\t").map((x) => x.trim()).filter(Boolean);

/** A table with its own heads: each row is one entry. */
function table(list: string[]): { items: Item[]; used: Set<number> } {
  const used = new Set<number>();
  const items: Item[] = [];
  for (let i = 0; i < list.length; i++) {
    const names = cellsOf(list[i]);
    let heads = names.map((c) => fieldOf(c.replace(/[:：\s]+$/, "")));
    // A year says when; how long it took is told beside it.
    if (heads.filter((h) => h === "time").length > 1) heads = heads.map((h, n) => (h === "time" && /duration|মেয়াদ/i.test(names[n]) ? undefined : h));
    if (heads.length < 3 || heads.filter(Boolean).length < 2) continue;
    used.add(i);
    for (let j = i + 1; j < list.length; j++) {
      const cells = cellsOf(list[j]);
      if (cells.length < 2 || cells.length > heads.length) break;
      used.add(j);
      const it = emptyItem();
      // A row short of a cell is told by what its cells say, not by where they stand.
      if (cells.length < heads.length) cells.forEach((c) => place(it, c));
      else cells.forEach((c, n) => {
        const f = heads[n];
        if (f === "group") it.title = add(it.title, c, it.title ? " – " : "");
        else if (f) it[f] = add(it[f], c, ", ");
        else it.details = add(it.details, `${names[n]}: ${c}`, "\n");
      });
      items.push(it);
    }
    break;
  }
  return { items, used };
}

/** Puts one piece of a line where it belongs by what it says. */
function place(it: Item, piece: string) {
  const p = piece.trim();
  if (!p) return;
  if (!it.time && (RANGE.test(p) || ONE.test(p)) && p.length < 48) it.time = p.replace(/^\((.*)\)$/, "$1");
  else if (!it.result && RESULT.test(p) && p.length < 48) it.result = p;
  else if (!it.title) it.title = p;
  else if (!it.place) it.place = p;
  else if (DEGREE.test(it.title) && !PLACE.test(p) && !ADDRESSES.test(norm(p))) it.title = add(it.title, p);
  else it.place = add(it.place, p);
}

/** One heading line of an entry, cut where its author cut it. */
function header(it: Item, line: string) {
  let left = line;
  const range = !it.time && RANGE.exec(left);
  if (range) {
    it.time = range[0].trim();
    left = `${left.slice(0, range.index)}\t${left.slice(range.index + range[0].length)}`.replace(/\(\s*\t\s*\)|\[\s*\t\s*\]/g, "\t").replace(/[\s,|–—-]*\t[\s,|–—-]*/g, "\t");
  }
  let pieces = left.split(/\t+|\s+[|•·–—]\s+|\s+-\s+/).map((p) => p.replace(/^(result|ফলাফল)\s*[:：]\s*/i, "")).flatMap((p) => {
    const parts = p.split(/,\s+/);
    // "Computer Science, Engineering" is one thing; a year, a result or an institute after a comma is another.
    return parts.length > 1 && parts.some((x) => ONE.test(x) || RESULT.test(x) || PLACE.test(x)) ? parts : [p];
  });
  pieces = pieces.map((p) => p.trim()).filter((p) => /[\p{L}\p{N}]/u.test(p));
  const fresh = !it.title && !it.place;
  for (const p of pieces) {
    const { title, place: at } = it;
    if (!title && !at && fresh && pieces.length > 1 && PLACE.test(p) && !DEGREE.test(p) && pieces.some((x) => x !== p && !PLACE.test(x) && !ONE.test(x) && !RESULT.test(x))) it.place = p;
    else if (at && title && PLACE.test(at) && PLACE.test(p)) it.place = add(at, p);
    // "Intern, Accounts, XYZ Bank": all before the bank is the post.
    else if (title && !at && !PLACE.test(p) && !ONE.test(p) && !RESULT.test(p) && pieces.slice(pieces.indexOf(p)).some((x) => PLACE.test(x))) it.title = add(title, p);
    else place(it, p);
  }
}

function itemsOf(type: SectionType, given: string[]): Item[] {
  const list = type === "references" ? sideBySide(given) : given;
  const t = table(list);
  const items: Item[] = [...t.items];
  let it = emptyItem();
  let gap = false;
  const done = () => {
    if (usedItem(it)) items.push(tidy(it));
    it = emptyItem();
  };
  const jobs = type === "experience";
  /** Under "Duties:", every line is one until the next post. */
  let duties = false;
  const plain = !jobs && type !== "education" && type !== "references";
  const rows = list.filter((_, i) => !t.used.has(i));
  rows.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return void (gap = true);
    const point = BULLET.test(raw);
    const number = /^[0-9০-৯]{1,2}[.)]\s+/.exec(line.replace(BULLET, ""))?.[0] ?? "";
    const text = line.replace(BULLET, "").slice(number.length).trim();
    if (!text) return;
    if (/^(key |major |main )?(duties|responsibilit(y|ies)|job description|দায়িত্ব)(\s*(\/|and|&|ও)\s*(duties|responsibilit(y|ies)|কাজ))?(সমূহ)?\s*[:：]?$/i.test(text)) return void (duties = true);
    if (jobs && /^(total )?(years?|year\(s\)) of experience|^total experience|^মোট অভিজ্ঞতা/i.test(text)) {
      done();
      it.title = text;
      return done();
    }
    const said = labelled(text);
    // "CGPA: 3.72" keeps saying which of the two it is.
    const f = said && !/^c?\.?g\.?p\.?a/i.test(said[0]) ? fieldOf(said[0]) : undefined;
    if (said && f && type !== "references") {
      const [label, value] = said;
      if (f === "title" && it.title) {
        done();
        duties = false;
      }
      if (f === "group") it.title = add(it.title, value, it.title ? " – " : "");
      else if (f !== "title" && it[f] && f !== "place") {
        // The same field once more: the next entry has begun.
        it.details = add(it.details, `${label}: ${value}`, "\n");
      } else it[f] = add(it[f], value);
      gap = false;
      return;
    }
    if (type === "references") {
      const way = EMAIL.test(text) || PHONE.test(text) || /^(phone|mobile|cell|e-?mail|tel|contact|মোবাইল|ফোন|ইমেইল)/i.test(text);
      if (/^references?\s*[:：#-]?\s*[0-9০-৯]*$/i.test(text)) return done();
      const named = !!said && /^(full )?name$|^নাম$/i.test(said[0]);
      if (!way && it.title && (named || !said) && (it.details || (gap && it.place) || (named && it.place))) done();
      if (way) it.details = add(it.details, text, "\n");
      else if (said && !named && !f) it.details = add(it.details, text, "\n");
      else if (!it.title) it.title = said ? said[1] : text;
      else it.place = add(it.place, said && f ? said[1] : text);
      gap = false;
      return;
    }
    const dated = RANGE.test(text) || ONE.test(text);
    const next = rows.slice(i, i + 3).filter((x) => x.trim());
    const cut = next.findIndex((x, n) => n > 0 && BULLET.test(x));
    const soon = (cut < 0 ? next : next.slice(0, cut)).some((x) => RANGE.test(x) || new RegExp(`(^|\\s)${YEAR}(\\s|$)`).test(x));
    const post = jobs && !point && RANGE.test(text);
    if (type === "education" && DEGREE.test(text) && it.title && !DEGREE.test(it.title) && !it.place && !it.result) Object.assign(it, { title: "", place: it.title });
    else if (type === "education" && DEGREE.test(text) && it.title) done();
    else if (duties && !post && !(number && soon)) return void (it.details = add(it.details, text, "\n"));
    else if (jobs && !point && it.title && it.details && isShort(text) && (soon || gap)) done();
    else if (jobs && !point && it.title && it.time && RANGE.test(text)) done();
    else if (type === "education" && gap && it.title && it.place && !point && !dated) done();
    else if (plain && it.title && (!point || !it.details) && (point ? !rows[i - 1] || BULLET.test(rows[i - 1]) : isShort(text) || gap) && !(dated && !it.time && text.length < 40)) done();
    gap = false;
    if (!it.title) duties = false;
    // The duties of a job, and what says more about a course or a project.
    const duty = point ? !!it.title && !(type === "education" && DEGREE.test(text)) && !(plain && !it.details && BULLET.test(rows[i - 1] ?? "")) : !!it.title && (!!it.details || !isShort(text) || text.length > 90 || (!!it.place && !dated && !RESULT.test(text) && !PLACE.test(text)));
    if (duty) it.details = add(it.details, text, "\n");
    else header(it, text);
  });
  done();
  return items;
}
/** A place that was read as the title, with the title after it. */
function tidy(it: Item): Item {
  if (it.place && PLACE.test(it.title) && !DEGREE.test(it.title) && !PLACE.test(it.place)) return { ...it, title: it.place, place: it.title };
  return it;
}

/* ---- facts */
const SAME: Record<Lang, [string, RegExp][]> = {
  en: [["Father's name", /^father('?s|’s)? ?(name)?$/i], ["Mother's name", /^mother('?s|’s)? ?(name)?$/i], ["Date of birth", /^(date of birth|d\.?o\.?b\.?|birth ?date|born)$/i], ["Nationality", /^nationality$/i], ["Religion", /^religion$/i], ["Marital status", /^marital status$/i], ["Permanent address", /^permanent address$/i], ["National ID no.", /^(national id|nid)( card)?( no\.?| number)?$/i]],
  bn: [["পিতার নাম", /^(পিতা|বাবা)(র নাম)?$/], ["মাতার নাম", /^(মাতা|মা)(র নাম|য়ের নাম)?$/], ["জন্ম তারিখ", /^জন্ম ?(তারিখ)?$/], ["জাতীয়তা", /^জাতীয়তা$/], ["ধর্ম", /^ধর্ম$/], ["বৈবাহিক অবস্থা", /^বৈবাহিক অবস্থা$/], ["স্থায়ী ঠিকানা", /^স্থায়ী ঠিকানা$/]],
};
const usual = (label: string, lang: Lang) => SAME[lang].find(([, r]) => new RegExp(norm(r.source), r.flags).test(norm(label).replace(/’/g, "'")))?.[0] ?? label;

function factsOf(list: string[], lang: Lang): Fact[] {
  const out: Fact[] = [];
  for (const raw of list) {
    const text = raw.replace(BULLET, "").trim();
    if (!text) continue;
    const said = labelled(text);
    if (said) out.push({ label: usual(said[0], lang), value: said[1] });
    else if (/[:：]$/.test(text)) out.push({ label: usual(text.replace(/\s*[:：]$/, ""), lang), value: "" });
    else if (out.length && (/^[:：]/.test(text) || !out.at(-1)!.value || !isShort(out.at(-1)!.value) || /[,;-]$/.test(out.at(-1)!.value))) out.at(-1)!.value = add(out.at(-1)!.value, text.replace(/^[:：]\s*/, ""), " ");
    else out.push({ label: "", value: text });
  }
  // A long label is not cut where it is kept.
  return out.map((f) => (f.label.length > 80 ? { label: "", value: `${f.label}: ${f.value}` } : f));
}

/* ---- the top of the page: name and contact */
const TAG = /^(?:(?:(?:mobile|cell|phone|contact|tel|telephone)( ?(?:no|number))?|e-?mail( address)?|linked ?in|github|web ?site|portfolio|(present |current |mailing )?address|name|মোবাইল( নম্বর)?|ফোন( নম্বর)?|ইমেইল|ই-মেইল|(বর্তমান )?ঠিকানা|নাম)\.?\s*[:：\-–]\s*|[☎✆✉📧📞📱📍🏠🔗⌂])+/iu;

function top(list: string[], p: Person): string[] {
  const rest: string[] = [];
  const words: { text: string; tag: string }[] = [];
  const take = (s: string, r: RegExp, key: "email" | "phone" | "link", max = 1): string => {
    let left = s;
    for (let m = r.exec(left); m && (p[key] ? p[key].split(", ").length < max : true); m = r.exec(left)) {
      const v = m[0].trim();
      if (!p[key].includes(v)) p[key] = add(p[key], v);
      left = `${left.slice(0, m.index)}\t${left.slice(m.index + m[0].length)}`;
    }
    return left;
  };
  for (const raw of list) {
    if (!raw.trim() || DROP.test(bare(raw))) continue;
    let left = take(raw.replace(BULLET, ""), EMAIL, "email");
    left = take(left, LINK, "link", 3);
    left = take(left, PHONE, "phone", 2);
    for (const piece of left.split(/\t+|\s+[|•·]\s+|\s*\|\s*/)) {
      const t = piece.trim().replace(/^[\s,;|•·]+|[\s,;|•·]+$/g, "");
      const tag = TAG.exec(t)?.[0] ?? "";
      const text = t.slice(tag.length).replace(/^(mobile|cell|phone|e-?mail|contact|linkedin|github|মোবাইল|ফোন|ইমেইল)\s*(no\.?|number|নম্বর)?\s*[:：.]?$/i, "").trim();
      if (/[\p{L}\p{N}]/u.test(text) && !DROP.test(bare(text))) words.push({ text, tag: norm(tag).toLowerCase() });
    }
  }
  let addressOpen = false;
  for (const { text, tag } of words) {
    const place = /address|ঠিকানা|📍|🏠/.test(tag);
    if (/^(name|নাম)/.test(tag) && !p.name) p.name = text;
    else if (place && !p.address) {
      p.address = text;
      addressOpen = true;
    } else if (addressOpen && ADDRESSES.test(norm(text)) && p.address.length + text.length < 200) p.address = add(p.address, text);
    else if (!p.name && !/[\d০-৯@]/.test(text) && text.length <= 60 && !headingOf(text)) p.name = text.replace(/^(curriculum vitae|resume|cv) (of|–|-) /i, "");
    else if (!p.address && ADDRESSES.test(norm(text)) && text.length < 200) {
      p.address = text;
      addressOpen = true;
    } else if (!p.headline && !p.address && text.length <= 90 && !/[.।]$/.test(text)) p.headline = text;
    else rest.push(text);
  }
  return rest;
}

const SPOKEN = /bangla|bengali|english|hindi|arabic|urdu|french|german|japanese|korean|chinese|বাংলা|ইংরেজি|হিন্দি|আরবি|উর্দু/i;
/** A table of languages: "Bangla (Reading High / Writing High)". */
function spoken(list: string[]): string[] {
  const at = list.findIndex((l) => /^(languages?|ভাষা)$/i.test(cellsOf(l)[0] ?? "") && cellsOf(l).length > 2);
  if (at < 0) return list;
  const heads = cellsOf(list[at]);
  return list.filter((_, i) => i !== at).map((l) => {
    const c = cellsOf(l);
    if (c.length !== heads.length) return l;
    const same = c.slice(1).every((x) => x === c[1]);
    return `${c[0]} (${same ? c[1] : c.slice(1).map((x, i) => `${heads[i + 1]} ${x}`).join(" / ")})`;
  });
}

const DECLARE = /^\s*(I,? .{0,60}(hereby|solemnly) |I (certify|declare) |আমি .{0,60}(ঘোষণা|অঙ্গীকার) )/i;
/** The line to sign on is drawn by the page itself. */
const SIGN = /^[\s_.…-]*(\t|,)?\s*(signature|date|স্বাক্ষর|তারিখ)?( of (the )?applicant)?\s*[:：]?[\s_.…-]*$/i;

/* ---- the whole */
export function readCv(source: string, kind: "cv" | "biodata" = "cv"): Imported {
  const text = norm(source).replace(/\r\n?/g, "\n").replace(/[\u00A0\u2000-\u200A\u202F]/g, " ").replace(/[\u200B\uFEFF\u00AD]/g, "");
  const lang: Lang = (text.match(/[\u0980-\u09FF]/g)?.length ?? 0) > (text.match(/[A-Za-z]/g)?.length ?? 0) ? "bn" : "en";
  const doc = newDoc(kind, lang);
  type Part = { type: SectionType; title: string; list: string[] };
  const parts: Part[] = [{ type: "custom", title: "", list: [] }];
  /** The part the next line belongs to: after "Languages: Bangla" the skills go on. */
  let open = parts[0];
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const now = open;
    const type = headingOf(line);
    // A list's own "Title" or "Subject" is no heading; nor is "Bio-data" at the very top.
    if (type && !BULLET.test(line) && !(parts.length === 1 && DROP.test(bare(line)))) {
      parts.push((open = { type, title: bare(line), list: [] }));
      continue;
    }
    // A declaration often stands at the foot without a heading.
    if (parts.length > 1 && now.type !== "declaration" && DECLARE.test(line)) {
      parts.push((open = { type: "declaration", title: "", list: [line] }));
      continue;
    }
    // "Skills: Excel, Word" on one line.
    const said = labelled(line);
    const inline = said && headingOf(said[0]);
    if (inline && (["skills", "computer"].includes(now.type) ? ["languages", "interests"] : ["experience", "projects", "personal"].includes(now.type) ? [] : ["objective", "skills", "computer", "languages", "interests"]).includes(inline) && (inline !== "languages" || SPOKEN.test(said[1]))) {
      const one = { type: inline, title: bare(said[0]), list: [said[1]] };
      parts.push(one);
      if (now === parts[0] || /,$/.test(line)) open = one;
      continue;
    }
    // A heading of the person's own: it ends with a colon and nothing follows, below a line left empty.
    if (parts.length > 1 && !["personal", "family", "profession", "contact", "references", "experience", "education"].includes(now.type) && /[:：]$/.test(line) && line.length < 50 && !BULLET.test(line) && !now.list.at(-1)?.trim()) {
      parts.push((open = { type: "custom", title: bare(line), list: [] }));
      continue;
    }
    now.list.push(line);
  }

  const person = doc.person;
  const rest: string[] = top(parts[0].list, person);
  const out: Section[] = [];
  // A long paragraph at the top without a heading says what the person wants to be.
  const about = rest.findIndex((r) => r.length > 110 && r.length < 1500);
  const aim = kind === "cv" && about >= 0 && !parts.some((p) => p.type === "objective") ? rest.splice(about, 1)[0] : "";
  if (aim) out.push({ id: uid(), type: "objective", kind: "text", title: "", hidden: false, text: aim, items: [], facts: [] });
  const found: SectionType[] = [];
  const has = (t: SectionType) => out.find((s) => s.type === t);
  for (const part of parts.slice(1)) {
    const { title } = part;
    let { type, list } = part;
    if (type === "contact" && kind === "cv") {
      rest.push(...top(list, person));
      continue;
    }
    if (!list.some((l) => l.trim())) continue;
    // A summary after the objective keeps its own heading; skills in named groups stay in them.
    if (kindOf(type) === "text" && has(type)) type = "custom";
    const written = list.filter((l) => l.trim());
    const groups = ["skills", "computer"].includes(type) && written.length > 1 && written.filter((l) => labelled(l.replace(BULLET, "").trim())).length > 0.6 * written.length;
    if (groups) type = "custom";
    if (type === "declaration") list = list.filter((l) => !SIGN.test(l));
    if (type === "languages") list = spoken(list);
    const usualTitle = type !== "custom" && title.toLowerCase() === norm(HEADS[lang][type]).toLowerCase();
    const s: Section = has(type) && type !== "custom" ? has(type)! : { id: uid(), type, kind: groups ? "facts" : kindOf(type), title: usualTitle || !title ? "" : sentence(title).slice(0, 80), hidden: false, text: "", items: [], facts: [] };
    if (s.kind === "items") {
      const items = itemsOf(type, list);
      s.items.push(...items.slice(0, MAX.items - s.items.length));
      rest.push(...items.slice(MAX.items).flatMap((i) => Object.values(i).filter(Boolean)));
    } else if (s.kind === "facts") {
      s.facts.push(...factsOf(list, lang));
      rest.push(...s.facts.splice(MAX.facts).map((f) => add(f.label, f.value, ": ")));
    } else if (s.kind === "tags") {
      const words = list.filter((l) => !/^fields? of specialization$/i.test(bare(l))).flatMap((l) => l.replace(BULLET, "").split("\t")).flatMap(tagsOf).map((w) => w.replace(/\.$/, "").trim()).filter(Boolean);
      s.text = add(s.text, words.join(", "));
    } else s.text = add(s.text, paragraph(list, type === "custom"), "\n");
    if (s.text.length > LONG) {
      rest.push(s.text.slice(LONG));
      s.text = s.text.slice(0, LONG);
    }
    if (!out.includes(s) && (s.text || s.items.length || s.facts.length)) {
      if (out.length < MAX.sections - 2) {
        out.push(s);
        found.push(type);
      } else rest.push(s.title, s.text, ...s.items.flatMap((i) => Object.values(i)), ...s.facts.map((f) => add(f.label, f.value, ": ")));
    }
  }
  if (!person.name) {
    const at = out.flatMap((s) => s.facts).find((f) => /^(full |my )?name$|^(পুরো )?নাম$/i.test(f.label));
    if (at) person.name = at.value;
  }
  const left = rest.filter((r) => r.trim()).join("\n");
  let restId = "";
  for (let i = 0; i < left.length && out.length < MAX.sections; i += LONG) {
    const id = uid();
    restId ||= id;
    out.push({ id, type: "custom", kind: "text", title: lang === "bn" ? "আর যা ছিল" : "Also in the file", hidden: false, text: left.slice(i, i + LONG), items: [], facts: [] });
  }
  doc.sections = out;
  // Bangla letters go back to the form keyboards write them in.
  return { doc: JSON.parse(JSON.stringify(doc).normalize("NFC")) as Doc, rest: restId, found };
}
/** "ACADEMIC QUALIFICATION" → "Academic qualification". */
const sentence = (s: string) => (/[a-z]/.test(s) || s.length < 4 ? s : s.charAt(0) + s.slice(1).toLowerCase());
/** Lines a page's width had cut are one paragraph again; points stay on lines of their own. */
function paragraph(list: string[], own: boolean): string {
  const out: string[] = [];
  for (const raw of list) {
    const line = raw.trim().replace(/\t+/g, " ");
    if (!line) continue;
    if (BULLET.test(raw) || !out.length || (own && isShort(out.at(-1)!) && out.at(-1)!.length < 60)) out.push(line.replace(BULLET, ""));
    else out[out.length - 1] += ` ${line}`;
  }
  return out.join("\n");
}
