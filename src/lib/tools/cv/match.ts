import { hasWords, tagsOf, usedItem, type Doc, type Section } from "./model";

/*
 * A CV beside a job's circular (pure rules; nothing is sent anywhere). It only shows what the circular asks
 * for and which of it the CV says. It never writes a skill by itself: the person says "I know this" first.
 */
export type Ask = { /** As it is written on the CV when the person has it. */ word: string; have: boolean };
export type Want = { about: "education" | "experience" | "age" | "deadline" | "salary" | "place"; /** The circular's own line. */ line: string };
export type Match = { post: string; company: string; skills: Ask[]; wants: Want[]; /** Of the skills asked for; null when none was found. */ percent: number | null };

/** What circulars ask for, by every name it goes under. The first is how it is written on a CV: English, Bangla. */
const SKILLS: [string, string, string][] = [
  ["MS Office", "এমএস অফিস", "ms ?-?office|microsoft office|office (package|applications?|suite)|এম ?এস অফিস|মাইক্রোসফট অফিস"],
  ["MS Word", "এমএস ওয়ার্ড", "ms ?-?word|microsoft word|(?<=office.{0,40})\\bword\\b|\\bword(?=,? ?(and|&|/|,)? ?excel)|ওয়ার্ড প্রসেসিং|এম ?এস ওয়ার্ড|ওয়ার্ড(?=,? ?(ও|এবং|,)? ?এক্সেল)"],
  ["MS Excel", "এমএস এক্সেল", "excel|spreadsheets?|এক্সেল|স্প্রেডশিট"],
  ["MS PowerPoint", "পাওয়ারপয়েন্ট", "power ?point|presentation software|পাওয়ার ?পয়েন্ট"],
  ["MS Access", "এমএস অ্যাক্সেস", "ms ?-?access|microsoft access"],
  ["Computer literacy", "কম্পিউটার চালনা", "computer (literacy|literate|operat\\w+|knowledge|skills?)|কম্পিউটার (চালনা|চালানো|জ্ঞান|বিষয়ে|পরিচালনা|প্রশিক্ষণ|দক্ষতা)\\S*"],
  ["Bangla and English typing", "বাংলা ও ইংরেজি টাইপিং", "typing|words per minute|\\bwpm\\b|টাইপ(িং)?|মুদ্রাক্ষর\\S*|প্রতি মিনিটে"],
  ["Internet and e-mail", "ইন্টারনেট ও ইমেইল", "internet( brows\\w+)?|e-?mail (communication|correspondence)|ইন্টারনেট"],
  ["Stenography", "সাঁটলিপি", "stenograph\\w*|shorthand|সাঁটলিপি\\S*|সাঁট ?মুদ্রাক্ষরিক"],
  ["Tally", "ট্যালি", "tally|ট্যালি"],
  ["QuickBooks", "QuickBooks", "quick ?books"],
  ["ERP software", "ইআরপি সফটওয়্যার", "\\berp\\b|\\bsap\\b|oracle financials|ইআরপি"],
  ["Accounting", "হিসাবরক্ষণ", "accounting|bookkeeping|accounts (management|payable|receivable)|হিসাবরক্ষণ|হিসাব ?রক্ষণ"],
  ["VAT and tax", "ভ্যাট ও ট্যাক্স", "\\bvat\\b|\\btax(ation)?\\b|ভ্যাট|আয়কর"],
  ["Auditing", "নিরীক্ষা", "\\baudit(ing)?\\b|নিরীক্ষা"],
  ["Financial analysis", "আর্থিক বিশ্লেষণ", "financial (analysis|reporting|statements?|modell?ing)|আর্থিক (বিশ্লেষণ|প্রতিবেদন)"],
  ["Data entry", "ডেটা এন্ট্রি", "data entry|ড[াে]+টা এন্ট্রি"],
  ["Data analysis", "ডেটা বিশ্লেষণ", "data analy\\w+|ড[াে]+টা (বিশ্লেষণ|অ্যানালাইসিস)|তথ্য বিশ্লেষণ"],
  ["SPSS", "SPSS", "\\bspss\\b"], ["Stata", "Stata", "\\bstata\\b"], ["Power BI", "Power BI", "power ?bi"], ["Tableau", "Tableau", "tableau"],
  ["Communication", "যোগাযোগ দক্ষতা", "communication skills?|communicat(e|ion) (effectively|ability)|(good|excellent|strong|effective) (verbal|written|oral|communication|interpersonal)|interpersonal|যোগাযোগ(ের)? দক্ষতা|যোগাযোগে দক্ষ"],
  ["Presentation", "উপস্থাপনা", "presentation skills?|উপস্থাপনা\\S*"],
  ["Teamwork", "দলে কাজ করা", "team ?-?(work|player|spirit)|work in (a )?team|দলগত\\S*|টিম ?ওয়ার্ক|দলে কাজ"],
  ["Leadership", "নেতৃত্ব", "leadership|lead(ing)? (a )?team|team management|নেতৃত্ব\\S*"],
  ["Negotiation", "দর-কষাকষি", "negotiat\\w+|দর ?-?কষাকষি"],
  ["Problem solving", "সমস্যা সমাধান", "problem ?-?solv\\w+|সমস্যা সমাধান\\S*"],
  ["Time management", "সময় ব্যবস্থাপনা", "time management|meet deadlines|সময় ব্যবস্থাপনা"],
  ["Working under pressure", "চাপের মধ্যে কাজ করা", "under pressure|চাপের মধ্যে|চাপ নিয়ে কাজ"],
  ["Report writing", "প্রতিবেদন লেখা", "report writing|(prepar\\w+|writ\\w+) reports?|প্রতিবেদন (লেখা|তৈরি|প্রস্তুত)\\S*|রিপোর্ট (লেখা|তৈরি)"],
  ["Customer service", "গ্রাহকসেবা", "customer (service|care|support|relation\\w*)|গ্রাহক ?সেবা"],
  ["Sales", "বিক্রয়", "\\bsales\\b|selling skills?|বিক্রয়|সেলস"],
  ["Marketing", "মার্কেটিং", "\\bmarketing\\b|মার্কেটিং|বিপণন"],
  ["Digital marketing", "ডিজিটাল মার্কেটিং", "digital marketing|social media (marketing|management)|facebook ads|google ads|ডিজিটাল মার্কেটিং"],
  ["SEO", "এসইও", "\\bseo\\b|search engine optimi[sz]ation|এসইও"], ["Content writing", "কনটেন্ট লেখা", "content (writing|creation|writer)|copywriting|কনটেন্ট (লেখা|রাইটিং)"],
  ["Graphic design", "গ্রাফিক ডিজাইন", "graphics? design\\w*|গ্রাফিক্?স? ডিজাইন"], ["Adobe Photoshop", "ফটোশপ", "photoshop|ফটোশপ"], ["Adobe Illustrator", "ইলাস্ট্রেটর", "illustrator|ইলাস্ট্রেটর"], ["Video editing", "ভিডিও এডিটিং", "video edit\\w+|premiere pro|ভিডিও (এডিটিং|সম্পাদনা)"], ["Figma", "Figma", "figma"], ["UI/UX design", "UI/UX design", "ui ?/ ?ux|\\bux\\b"],
  ["AutoCAD", "অটোক্যাড", "auto ?-?cad|অটোক্যাড"], ["3ds Max", "3ds Max", "3ds? ?max"], ["Revit", "Revit", "\\brevit\\b"], ["ETABS", "ETABS", "\\betabs\\b"], ["SketchUp", "SketchUp", "sketch ?up"], ["GIS", "GIS", "\\bgis\\b|arcgis|জিআইএস"], ["MATLAB", "MATLAB", "matlab"], ["PLC", "PLC", "\\bplc\\b"],
  ["Driving licence", "ড্রাইভিং লাইসেন্স", "driving licen[cs]e|valid licen[cs]e|ড্রাইভিং লাইসেন্স|গাড়ি চালনা\\S*"], ["Motorcycle riding", "মোটরসাইকেল চালনা", "motor ?-?(cycle|bike)|মোটর ?সাইকেল"], ["Travel for work", "কাজের জন্য ভ্রমণ", "willing(ness)? to travel|frequent travel|ভ্রমণে(র)? (আগ্রহী|মানসিকতা)"],
  ["Python", "Python", "\\bpython\\b"], ["Java", "Java", "\\bjava\\b"], ["JavaScript", "JavaScript", "javascript|\\bjs\\b"], ["TypeScript", "TypeScript", "typescript"], ["PHP", "PHP", "\\bphp\\b"], ["Laravel", "Laravel", "laravel"], ["WordPress", "WordPress", "wordpress"], ["React", "React", "\\breact(\\.?js)?\\b"], ["React Native", "React Native", "react native"], ["Next.js", "Next.js", "next\\.?js"], ["Vue.js", "Vue.js", "\\bvue(\\.?js)?\\b"], ["Angular", "Angular", "\\bangular\\b"], ["Node.js", "Node.js", "node\\.?js"], ["C#", "C#", "c#"], ["ASP.NET", "ASP.NET", "\\.net\\b|asp\\.?net"], ["C++", "C++", "c\\+\\+"], ["Go", "Go", "\\bgolang\\b"], ["Flutter", "Flutter", "flutter"], ["Android", "Android", "\\bandroid (development|studio|apps?)"], ["HTML and CSS", "HTML ও CSS", "\\bhtml5?\\b|\\bcss3?\\b"], ["SQL", "SQL", "\\b(my)?sql\\b|postgres\\w*"], ["MongoDB", "MongoDB", "mongo ?db"], ["Git", "Git", "\\bgit(hub|lab)?\\b"], ["Docker", "Docker", "\\bdocker\\b"], ["Kubernetes", "Kubernetes", "kubernetes|\\bk8s\\b"], ["AWS", "AWS", "\\baws\\b|amazon web services"], ["Azure", "Azure", "\\bazure\\b"], ["Linux", "লিনাক্স", "\\blinux\\b|লিনাক্স"], ["REST API", "REST API", "rest(ful)? ?apis?"], ["Machine learning", "মেশিন লার্নিং", "machine learning"], ["Networking", "নেটওয়ার্কিং", "\\b(computer )?network(ing)? (administration|management|knowledge)|\\bccna\\b|mikrotik|নেটওয়ার্কিং"], ["Hardware and troubleshooting", "হার্ডওয়্যার ও সমস্যা সারানো", "hardware|trouble ?-?shoot\\w+|হার্ডওয়্যার"], ["Software testing", "সফটওয়্যার টেস্টিং", "(software|manual|automation) testing|\\bqa\\b|selenium"],
  ["Project management", "প্রকল্প ব্যবস্থাপনা", "project management|প্রকল্প ব্যবস্থাপনা"], ["Field work", "মাঠপর্যায়ে কাজ", "field (work|level|visits?)|মাঠ ?পর্যায়\\S*"], ["Training others", "প্রশিক্ষণ দেওয়া", "facilitat(e|ion|ing)|conduct\\w* training|প্রশিক্ষণ (প্রদান|পরিচালনা)\\S*"], ["Procurement", "ক্রয় ব্যবস্থাপনা", "procurement|ক্রয় ব্যবস্থাপনা"], ["Inventory", "মজুদ ব্যবস্থাপনা", "inventory|stock (management|keeping)|store ?keeping|মজুদ"], ["Supply chain", "সরবরাহ ব্যবস্থাপনা", "supply chain|logistics|সাপ্লাই চেইন"], ["Merchandising", "মার্চেন্ডাইজিং", "merchandis\\w+|মার্চেন্ডাইজ\\S*"], ["Quality control", "মান নিয়ন্ত্রণ", "quality (control|assurance|management)|মান নিয়ন্ত্রণ"],
  ["Human resources", "মানবসম্পদ ব্যবস্থাপনা", "human resources? management|\\bhrm\\b|recruitment|payroll|মানব ?সম্পদ ব্যবস্থাপনা"], ["Labour law", "শ্রম আইন", "labou?r law|শ্রম আইন"], ["Office administration", "অফিস ব্যবস্থাপনা", "office (administration|management)|অফিস (ব্যবস্থাপনা|পরিচালনা)"],
  ["Teaching", "শিক্ষকতা", "teaching (experience|skills?)|শিক্ষকতা\\S*"], ["Nursing care", "রোগীর সেবা", "patient care|nursing (care|skills)|রোগীর? ?সেবা"], ["First aid", "প্রাথমিক চিকিৎসা", "first aid|প্রাথমিক চিকিৎসা"],
  ["Fluent English", "ইংরেজিতে দক্ষতা", "(fluen\\w+|proficien\\w+|good command|spoken|written|command) (in |of |over |and |both |written |spoken |verbal |bangla |bengali |& )*english|english (language )?(proficiency|skills?|fluency)|ইংরেজি(তে)? (দক্ষ|বলা|ভাষায়|কথা)\\S*|বাংলা ও ইংরেজি(তে)? (দক্ষ|ভাষা)\\S*"],
];

const norm = (s: string) => s.normalize("NFC").replace(/\u09AF\u09BC/g, "\u09DF").replace(/\u09A1\u09BC/g, "\u09DC").replace(/\u09A2\u09BC/g, "\u09DD");
const RULES = SKILLS.map(([en, bn, r]) => ({ en, bn, r: new RegExp(norm(r), "i") }));
/** Knowing one of these, a person knows the other too. */
const COVERS: Record<string, string[]> = { "MS Office": ["MS Word", "MS Excel"], "Computer literacy": ["MS Office", "MS Word", "MS Excel", "Tally", "SQL", "HTML and CSS"], JavaScript: ["React", "Next.js", "Node.js", "Vue.js", "TypeScript"], React: ["Next.js"] };

/** All the words that stand on the page. */
export function wordsOf(d: Doc): string {
  const of = (s: Section) => [s.title, s.kind === "text" || s.kind === "tags" ? s.text : "", ...(s.kind === "items" ? s.items.filter(usedItem).flatMap((i) => [i.title, i.place, i.details]) : []), ...(s.kind === "facts" ? s.facts.flatMap((f) => [f.label, f.value]) : [])];
  return norm([d.person.headline, d.letter.body, ...d.sections.filter((s) => !s.hidden && hasWords(s)).flatMap(of)].join("\n"));
}

const LINES: [Want["about"], RegExp][] = [
  ["deadline", /dead ?line|last date|apply (by|before)|application closing|আবেদনের শেষ|শেষ (তারিখ|সময়)|আবেদন (গ্রহণ|করা যাবে).*পর্যন্ত/i],
  ["age", /\bage\b.*\d|\d+ ?(to|-|–) ?\d+ years? old|বয়স(সীমা)?.*[০-৯\d]/i],
  ["experience", /(\d+|one|two|three|five|[০-৯]+)\+? ?(to|-|–|থেকে)? ?(\d+|[০-৯]+)? ?(years?|yrs?|year\(s\)|বছর(ের)?).{0,40}(experience|অভিজ্ঞতা)|experience.{0,30}\d+.{0,12}years?|freshers?|অভিজ্ঞতা.{0,30}(বছর|প্রয়োজন নেই)/i],
  ["education", /bachelor|master'?s?\b|\bhons?\b|honou?rs|\bb\.?sc|\bbba\b|\bmba\b|\bh\.?s\.?c|\bs\.?s\.?c\b|diploma|graduat|degree|স্নাতক|এইচ ?এস ?সি|এস ?এস ?সি|মাধ্যমিক|ডিপ্লোমা|মাস্টার্স|অনার্স|ডিগ্রি|অষ্টম শ্রেণি|শিক্ষাগত যোগ্যতা/i],
  ["salary", /salary|\btk\.? ?\d|\bbdt\b|বেতন|গ্রেড ?-? ?[০-৯\d]+/i],
  ["place", /(job )?location\s*[:：-]|place of posting|কর্মস্থল|চাকরির স্থান/i],
];

/** "Job Title: Accounts Officer" and the like. */
const after = (text: string, r: RegExp) => (r.exec(text)?.[1] ?? "").replace(/\s+/g, " ").replace(/[.,;।]+$/, "").trim().slice(0, 90).normalize("NFC");

export function matchCircular(circular: string, d: Doc): Match {
  const text = norm(circular).replace(/\r\n?/g, "\n").replace(/[\u00A0\t]+/g, " ");
  const cv = wordsOf(d);
  const asked = RULES.filter((s) => s.r.test(text));
  const said = new Set(tagsOf(cv).map((t) => t.toLowerCase()));
  const has = (en: string) => RULES.find((s) => s.en === en)!.r.test(cv);
  const skills = asked.map((s) => ({ word: d.lang === "bn" ? s.bn : s.en, have: s.r.test(cv) || said.has(norm(d.lang === "bn" ? s.bn : s.en).toLowerCase()) || (COVERS[s.en] ?? []).some(has) }));
  skills.sort((a, b) => Number(a.have) - Number(b.have));

  const lines = text.split(/\n|(?<=[।])\s+|(?<=[a-z)]\.)\s+(?=[A-Z])/).map((l) => l.replace(/^[\s•●▪■\-–*➢✓·]+/, "").trim()).filter((l) => l.length > 3);
  const wants: Want[] = [];
  for (const line of lines) {
    const about = LINES.find(([, r]) => new RegExp(norm(r.source), "i").test(line))?.[0];
    if (!about || wants.filter((w) => w.about === about).length >= 3 || line.length > 400) continue;
    // A bare heading ("Educational Requirements") says nothing yet.
    if (/^[^\d০-৯:]{3,40}$/.test(line) && /requirements?$|যোগ্যতা$|অভিজ্ঞতা$/i.test(line)) continue;
    wants.push({ about, line: line.normalize("NFC") });
  }
  const order = LINES.map(([a]) => a);
  wants.sort((a, b) => order.indexOf(a.about) - order.indexOf(b.about));
  const got = skills.filter((s) => s.have).length;
  return {
    post: after(text, /(?:^|\n)\s*(?:job title|position|post(?: name)?|name of (?:the )?post|designation|পদের নাম|পদ)\s*[:：–-]\s*([^\n]{2,90})/i),
    company: after(text, /(?:^|\n)\s*(?:company(?: name)?|organi[sz]ation|employer|name of (?:the )?company|প্রতিষ্ঠান(?:ের নাম)?|কোম্পানি)\s*[:：–-]\s*([^\n]{2,90})/i),
    skills, wants, percent: skills.length ? Math.round((got / skills.length) * 100) : null,
  };
}

/** Writes a skill the person says they have where skills stand; a section is made when there is none. */
export function withSkill(d: Doc, word: string, make: () => Section): Doc {
  const at = d.sections.find((s) => s.type === "skills" && !s.hidden) ?? d.sections.find((s) => s.type === "computer" && !s.hidden);
  if (!at) return { ...d, sections: [...d.sections, { ...make(), text: word }] };
  if (tagsOf(at.text).some((t) => t.toLowerCase() === word.toLowerCase())) return d;
  return { ...d, sections: d.sections.map((s) => (s === at ? { ...s, text: s.text.trim() ? `${s.text.trim().replace(/[,،]$/, "")}, ${word}` : word } : s)) };
}
