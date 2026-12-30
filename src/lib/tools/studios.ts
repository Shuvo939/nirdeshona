import type { ToolSlug } from "./slugs";

/*
 * The eight studios and what can be done in each. Every task has an address of its own
 * (/tools/<studio>/<task>), so it can be found from a search engine. A task only stands here once it
 * works: nothing half made is shown. `tool` is the component that does the job (components/tools/registry).
 * Names are in lib/i18n/studios.ts; `words` are what people also type, in Bangla, English and Banglish.
 */
export const STUDIO_SLUGS = ["cv", "photo", "pdf", "letters", "results", "text", "calc", "daily"] as const;
export type StudioSlug = (typeof STUDIO_SLUGS)[number];

/** The kinds of file a task can start from. */
export type FileKind = "image" | "pdf";

export const TASK_IDS = [
  "cv/make",
  "cv/biodata",
  "cv/cover-letter",
  "photo/resize",
  "photo/passport",
  "photo/signature",
  "photo/background",
  "photo/many",
  "photo/convert",
  "pdf/join",
  "pdf/split",
  "pdf/compress",
  "pdf/images-to-pdf",
  "pdf/to-images",
  "pdf/arrange",
  "pdf/scan",
  "pdf/sign",
  "pdf/numbers",
  "pdf/watermark",
  "pdf/lock",
  "pdf/unlock",
  "letters/write",
  "letters/cover",
  "letters/pack",
  "results/gpa",
  "results/cgpa",
  "text/count",
  "text/bijoy",
  "text/photo",
  "text/compare",
  "text/references",
  "calc/calculator",
  "calc/percentage",
  "calc/profit",
  "calc/loan",
  "calc/age",
  "calc/taka-in-words",
  "calc/receipt",
  "calc/land",
  "daily/bangla-date",
  "daily/timer",
  "daily/typing",
  "daily/qr-code",
  "daily/qr-many",
  "daily/qr-scan",
] as const;
export type TaskId = (typeof TASK_IDS)[number];

export type Task = { id: TaskId; studio: StudioSlug; slug: string; tool: ToolSlug; /** Which of the tool's settings it opens with. */ start?: string; takes?: FileKind; /** It opens inside the page of its studio's first task, with this after the address. */ inside?: string; words: string };

const TASK: Record<TaskId, Omit<Task, "id" | "studio" | "slug">> = {
  "cv/make": { tool: "cv-maker", words: "সিভি জীবনবৃত্তান্ত বায়োডাটা রেজুমে রিজিউম চাকরি cv resume biodata curriculum vitae job chakri jibonbrittanto template ats word" },
  "cv/biodata": { tool: "cv-maker", start: "biodata", inside: "?kind=biodata", words: "বিয়ের বায়োডাটা বিবাহ পাত্র পাত্রী ঘটক বিয়ে marriage biodata wedding matrimonial biye biyer patro patri" },
  "cv/cover-letter": { tool: "cv-maker", start: "letter", inside: "?kind=letter", words: "কভার লেটার চাকরির আবেদনপত্র cover letter job application chakrir abedon motivation" },
  "photo/resize": { tool: "photo-resizer", takes: "image", words: "ছবি ফটো মাপ সাইজ রিসাইজ ছোট KB কেবি কমানো কম্প্রেস টেলিটক photo picture image size resize compress reduce kilobyte chobi choto komano teletalk pixel" },
  "photo/passport": { tool: "photo-resizer", start: "passport", takes: "image", words: "পাসপোর্ট সাইজ ছবি ফটো passport size photo chobi 45x57" },
  "photo/signature": { tool: "photo-resizer", start: "signature", takes: "image", words: "স্বাক্ষর সই সিগনেচার ৩০০x৮০ signature sign shakkhor soi teletalk 300x80" },
  "photo/background": { tool: "photo-resizer", start: "background", takes: "image", words: "ছবির পটভূমি ব্যাকগ্রাউন্ড সরানো মোছা রং বদল সাদা নীল পেছন remove background bg remover white blue change transparent potobhumi" },
  "photo/many": { tool: "photo-resizer", start: "many", takes: "image", words: "অনেক ছবি একসাথে কমপ্রেস সব ছবি ব্যাচ bulk batch many photos compress at once zip onek chobi" },
  "photo/convert": { tool: "photo-resizer", start: "convert", takes: "image", words: "ফরম্যাট বদল হেইক আইফোন ছবি heic to jpg png webp jpeg convert converter format iphone rupantor" },
  "pdf/join": { tool: "image-to-pdf", start: "join", takes: "pdf", words: "পিডিএফ জোড়া একসাথে এক করা মেলানো অনেক pdf merge join combine files jora eksathe" },
  "pdf/split": { tool: "image-to-pdf", start: "split", takes: "pdf", words: "পিডিএফ ভাগ আলাদা পাতা কাটা বের করা pdf split separate extract pages vag alada pata" },
  "pdf/compress": { tool: "image-to-pdf", start: "compress", takes: "pdf", words: "পিডিএফ ছোট সাইজ কমানো এমবি MB কেবি হালকা pdf compress reduce size smaller choto komano" },
  "pdf/images-to-pdf": { tool: "image-to-pdf", start: "images", takes: "image", words: "ছবি থেকে পিডিএফ ছবি জোড়া সনদ মার্কশিট jpg to pdf image photo picture convert merge chobi theke pdf jora" },
  "pdf/to-images": { tool: "image-to-pdf", start: "pictures", takes: "pdf", words: "পিডিএফ থেকে ছবি পাতার ছবি pdf to jpg png image picture convert theke chobi" },
  "pdf/arrange": { tool: "image-to-pdf", start: "arrange", takes: "pdf", words: "পিডিএফ পাতা সাজানো ঘোরানো মোছা বাদ উল্টো ক্রম pdf organize reorder rotate delete remove pages ghorano pata muche" },
  "pdf/scan": { tool: "image-to-pdf", start: "scan", takes: "image", words: "স্ক্যান স্ক্যানার ক্যামেরা পাতার ছবি তোলা কাগজ খাতা ছায়া সোজা scan scanner camera camscanner document photo page shadow kagoj" },
  "pdf/sign": { tool: "image-to-pdf", start: "sign", takes: "pdf", words: "পিডিএফ সই স্বাক্ষর লেখা বসানো ফরম পূরণ তারিখ টিক pdf sign signature write text fill form shoi shakkhor" },
  "pdf/numbers": { tool: "image-to-pdf", start: "numbers", takes: "pdf", words: "পিডিএফ পাতা নম্বর পৃষ্ঠা সংখ্যা বসানো pdf page number add prishtha nombor" },
  "pdf/watermark": { tool: "image-to-pdf", start: "stamp", takes: "pdf", words: "পিডিএফ জলছাপ ওয়াটারমার্ক নাম লেখা খসড়া pdf watermark stamp draft jolchap" },
  "pdf/lock": { tool: "image-to-pdf", start: "lock", takes: "pdf", words: "পিডিএফ পাসওয়ার্ড তালা লক সুরক্ষা pdf password protect lock encrypt tala" },
  "pdf/unlock": { tool: "image-to-pdf", start: "unlock", takes: "pdf", words: "পিডিএফ তালা খোলা পাসওয়ার্ড সরানো তুলে ফেলা pdf unlock remove password open tala khola" },
  "letters/write": { tool: "letter-maker", words: "দরখাস্ত আবেদনপত্র আবেদন চিঠি ছুটি টিসি ছাড়পত্র প্রশংসাপত্র letter application leave tc dorkhasto abedon chithi chuti" },
  "letters/cover": { tool: "letter-maker", start: "cover", words: "কভার পেজ কভার পাতা অ্যাসাইনমেন্ট এসাইনমেন্ট ল্যাব রিপোর্ট প্রজেক্ট টার্ম পেপার প্রচ্ছদ assignment cover page front page lab report project term paper practical" },
  "letters/pack": { tool: "letter-maker", start: "pack", words: "আবেদন প্যাক চাকরির আবেদন ভর্তির আবেদন কাগজপত্র গোছানো চেকলিস্ট ছবি স্বাক্ষর সনদ জিপ টেলিটক application pack job admission apply documents checklist zip teletalk chakri vorti abedon kagojpotro" },
  "results/gpa": { tool: "gpa-calculator", words: "জিপিএ রেজাল্ট ফলাফল এসএসসি এইচএসসি গ্রেড gpa ssc hsc result grade point fourth subject folafol" },
  "results/cgpa": { tool: "cgpa-calculator", words: "সিজিপিএ সেমিস্টার বিশ্ববিদ্যালয় অনার্স ক্রেডিট cgpa semester university honours credit" },
  "text/count": { tool: "word-counter", words: "শব্দ গণনা অক্ষর সংখ্যা রচনা word count character counter letter shobdo gonona okkhor uppercase lowercase সম্পাদক এডিটর লেখা খোঁজা বদলানো find replace editor notepad text sms limit case convert" },
  "text/bijoy": { tool: "word-counter", start: "bijoy", words: "বিজয় ইউনিকোড কনভার্টার রূপান্তর সুতন্বী অভ্র bijoy to unicode converter sutonnymj avro ansi bijoy theke" },
  "text/photo": { tool: "word-counter", start: "photo", takes: "image", words: "ছবি থেকে লেখা ওসিআর টেক্সট বের করা বই পড়া ocr image to text photo scan extract copy chobi theke lekha" },
  "text/compare": { tool: "word-counter", start: "compare", words: "দুই লেখার পার্থক্য তুলনা মিল অমিল compare text difference diff checker changes partthokko tulona" },
  "text/references": { tool: "word-counter", start: "refs", words: "রেফারেন্স তথ্যসূত্র গ্রন্থপঞ্জি সাইটেশন উৎস apa mla reference citation generator bibliography works cited doi isbn" },
  "calc/calculator": { tool: "percentage-calculator", start: "ask", words: "ক্যালকুলেটর যোগ বিয়োগ গুণ ভাগ বৈজ্ঞানিক গড় বর্গমূল একক রূপান্তর scientific calculator average square root unit convert calculate jog biyog gun bhag" },
  "calc/percentage": { tool: "percentage-calculator", words: "শতকরা শতাংশ পার্সেন্ট ছাড় ভ্যাট percent percentage discount vat shotokora chhar" },
  "calc/profit": { tool: "percentage-calculator", start: "profit", words: "লাভ ক্ষতি লোকসান কেনা বেচা দাম ব্যবসা profit loss margin markup selling price labh khoti bebsha" },
  "calc/loan": { tool: "percentage-calculator", start: "loan", words: "কিস্তি ঋণ লোন সুদ মুনাফা ডিপিএস এফডিআর সঞ্চয় ব্যাংক emi loan installment interest dps fdr savings bank kisti rin shud" },
  "calc/age": { tool: "age-calculator", words: "বয়স জন্ম তারিখ জন্মদিন চাকরির বয়সসীমা দুই তারিখের মাঝে দিন age days between dates birthday date of birth limit boyos jonmo" },
  "calc/taka-in-words": { tool: "taka-in-words", words: "টাকা কথায় অঙ্ক চেক taka amount in words cheque kothay number" },
  "calc/receipt": { tool: "taka-in-words", start: "bill", words: "রসিদ মানি রিসিট ইনভয়েস চালান বিল ভাউচার ক্যাশ মেমো দোকান money receipt invoice challan bill cash memo voucher rosid" },
  "calc/land": { tool: "land-converter", words: "জমি শতাংশ শতক কাঠা বিঘা একর গণ্ডা কানি মাপ শরিক অংশ বণ্টন land katha bigha acre decimal shotok jomi unit" },
  "daily/bangla-date": { tool: "bangla-date", words: "বাংলা তারিখ সাল বঙ্গাব্দ ক্যালেন্ডার পঞ্জিকা আজ হিজরি আরবি রমজান ঈদ সরকারি ছুটি তালিকা calendar bangla date bengali year tarikh ponjika hijri arabic holiday chuti" },
  "daily/timer": { tool: "stopwatch-timer", words: "স্টপওয়াচ স্টপ ওয়াচ stop watch টাইমার ঘড়ি সময় কাউন্টডাউন পোমোডোরো ফোকাস পড়ার সময় pomodoro focus stopwatch timer clock countdown ghori" },
  "daily/typing": { tool: "typing-practice", words: "টাইপিং গতি অভ্র বিজয় কম্পিউটার অপারেটর typing speed test wpm avro bijoy job typing exam office assistant steno chakri অফিস সহকারী ডাটা এন্ট্রি টাইপিং পরীক্ষা দুর্বল অক্ষর practice taiping" },
  "daily/qr-code": { tool: "qr-code-generator", words: "কিউআর কোড ওয়াইফাই লিংক লোগো ভিজিটিং কার্ড যোগাযোগ whatsapp qr code wifi link generator logo vcard contact" },
  "daily/qr-many": { tool: "qr-code-generator", start: "many", words: "একসাথে অনেক কিউআর কোড তালিকা এক্সেল প্রিন্ট স্টিকার bulk qr code many csv excel list sheet onek" },
  "daily/qr-scan": { tool: "qr-code-generator", start: "scan", words: "কিউআর স্ক্যান স্ক্যানার পড়া ক্যামেরা ছবি থেকে কোড qr code scanner scan reader read camera photo" },
};

export const TASKS: Task[] = TASK_IDS.map((id) => {
  const [studio, slug] = id.split("/") as [StudioSlug, string];
  const t = TASK[id];
  return { id, studio, slug, ...t, words: studio === "calc" || studio === "results" ? `${t.words} হিসাব ক্যালকুলেটর calculator hisab` : t.words };
});

/** Every CV, biodata and cover letter is made on one page: the studio's own. */
export const taskPath = (id: TaskId) => (id === "cv/make" ? "/tools/cv" : TASK[id].inside ? `/tools/${id.split("/")[0]}${TASK[id].inside}` : `/tools/${id}`);
export const studioPath = (s: StudioSlug) => `/tools/${s}`;
/** The tasks that have a page of their own. */
export const tasksOf = (s: string) => TASKS.filter((t) => t.studio === s && !t.inside);
/** A studio opens on the list of its tasks; one with a single task opens straight on it. */
export const studioHref = (locale: string, s: StudioSlug) => {
  const own = tasksOf(s);
  return `/${locale}${own.length === 1 ? taskPath(own[0].id) : studioPath(s)}`;
};
/** The task whose page stands at /tools/<studio>/<slug>. */
export const findTask = (studio: string, slug: string) => TASKS.find((t) => t.studio === studio && t.slug === slug && taskPath(t.id) === `/tools/${studio}/${slug}`);
/** A task that once had a page of its own: where it is now. */
export const movedTask = (studio: string, slug: string) => {
  const t = TASKS.find((x) => x.studio === studio && x.slug === slug);
  return t && taskPath(t.id) !== `/tools/${t.id}` ? taskPath(t.id) : null;
};
export const isStudio = (s: string): s is StudioSlug => (STUDIO_SLUGS as readonly string[]).includes(s);

/** What most people come for, most wanted first. */
export const POPULAR: TaskId[] = ["photo/resize", "cv/make", "letters/write", "results/gpa", "calc/age", "pdf/compress", "pdf/join", "calc/taka-in-words"];

/** Where each tool of before is now. The first task of a tool is its home, but for those that did only one of its tasks before. */
export const MOVED = { ...Object.fromEntries([...TASKS].reverse().map((t) => [t.tool, t.id])), "image-to-pdf": "pdf/images-to-pdf", "percentage-calculator": "calc/percentage" } as Record<ToolSlug, TaskId>;

/** A saved id (a favourite, a recently used one) from any time: today's id, or nothing if it is gone. */
export function currentId(saved: string): TaskId | null {
  if ((TASK_IDS as readonly string[]).includes(saved)) return saved as TaskId;
  return Object.hasOwn(MOVED, saved) ? MOVED[saved as ToolSlug] : null;
}
