import { parseCv, type Cv } from "./old";
import { MARGIN, OWN_H, OWN_W, PAPER_IDS, SIDES, type Margin, type PaperId } from "./paper";
import { FONT_IDS, newExtras, parseExtras, parseStyle, type Extras, type FontId, type Style } from "./style";
import { MARKS, SIDES_OF, type Mark, type SideOf } from "./templates";

/*
 * What the CV Studio keeps: one document (a CV, a marriage biodata or a cover letter) is a person, a list
 * of sections in the order they stand, and a look. The template never touches the words: changing it moves
 * nothing and loses nothing. Kept on the device (./store.ts); a signed-in person can also keep it in the account.
 */
export type DocKind = "cv" | "biodata" | "letter";
export type Lang = "bn" | "en";

export type Person = { name: string; headline: string; phone: string; email: string; address: string; link: string; /** Small JPEG data URL, or "". */ photo: string; /** The signature: ink on nothing, a small PNG data URL, or "". */ sign: string };
export type Item = { title: string; place: string; time: string; result: string; details: string };
export type Fact = { label: string; value: string };

/** How a section is written and drawn, whatever it is about. */
export type SectionKind = "text" | "items" | "tags" | "facts" | "sign";
/** What a section is about; "custom" is the person's own. */
export type SectionType =
  | "objective" | "education" | "experience" | "projects" | "training" | "publications" | "research" | "awards" | "volunteer" | "skills" | "computer" | "languages" | "interests" | "personal" | "references" | "declaration"
  | "family" | "profession" | "partner" | "contact" | "custom";
export type Section = { id: string; type: SectionType; kind: SectionKind; /** The person's own heading; empty: the usual one. */ title: string; hidden: boolean; text: string; items: Item[]; facts: Fact[]; /** Its own look; none: like the page. */ style?: Style };

export type Letter = { date: string; to: string; subject: string; hello: string; body: string; bye: string };
export type Look = { template: string; /** "": the template's own. */ color: string; /** "": the template's own. */ font: FontId | ""; /** Headings drawn another way than the template does. */ mark: Mark | ""; /** One column, or a narrow one at the left or right. */ side: SideOf | ""; /** Percent of the usual size. */ size: number; /** Percent of the usual space. */ gap: number } & Sheet & Extras;
/** The sheet and what stands round the words. */
export type Sheet = { paper: PaperId; /** Width and height in mm, for a size of one's own. */ own: [number, number]; /** null: what suits the template. */ margin: Margin | null; photo: PhotoShape; /** Percent of the usual size. */ photoSize: number; foot: Foot };
export const PHOTO_SHAPES = ["auto", "square", "soft", "circle", "oval", "arch", "leaf", "none"] as const;
export type PhotoShape = (typeof PHOTO_SHAPES)[number];
/** The line at the foot with the name and page number: when there is more than one page, always, or never. */
export const FOOTS = ["auto", "all", "none"] as const;
export type Foot = (typeof FOOTS)[number];
export const newSheet = (): Sheet => ({ paper: "a4", own: [210, 297], margin: null, photo: "auto", photoSize: 100, foot: "auto" });
export type Doc = { id: string; kind: DocKind; title: string; lang: Lang; at: number; person: Person; sections: Section[]; letter: Letter; look: Look };

export { FONT_IDS, type FontId };

export const MAX = { text: 6000, short: 2000, sections: 24, items: 20, facts: 24, photo: 160_000, sign: 60_000, docs: 20 } as const;
export const SIZE = [70, 135] as const;
export const PHOTO_SIZE = [70, 150] as const;
export const GAP = [60, 150] as const;

const KIND: Record<SectionType, SectionKind> = {
  objective: "text", education: "items", experience: "items", projects: "items", training: "items", publications: "items", research: "items", awards: "items", volunteer: "items",
  skills: "tags", computer: "tags", languages: "tags", interests: "tags", personal: "facts", references: "items", declaration: "sign",
  family: "facts", profession: "facts", partner: "text", contact: "facts", custom: "text",
};
export const kindOf = (t: SectionType) => KIND[t];

/** The sections a new document starts with, and those that can be added to it. */
export const START: Record<"cv" | "biodata", SectionType[]> = {
  cv: ["objective", "education", "experience", "skills", "languages", "personal", "references", "declaration"],
  biodata: ["personal", "education", "profession", "family", "partner", "contact"],
};
export const EXTRA: Record<"cv" | "biodata", SectionType[]> = {
  cv: ["projects", "training", "computer", "awards", "volunteer", "publications", "research", "interests"],
  biodata: ["interests", "references"],
};

export const FACTS: Record<Lang, Partial<Record<SectionType, string[]>>> = {
  bn: {
    personal: ["পিতার নাম", "মাতার নাম", "জন্ম তারিখ", "জাতীয়তা", "ধর্ম", "বৈবাহিক অবস্থা", "স্থায়ী ঠিকানা", "জাতীয় পরিচয়পত্র নম্বর"],
    profession: ["পেশা", "পদবি", "প্রতিষ্ঠান", "কর্মস্থল"],
    family: ["পিতার নাম", "পিতার পেশা", "মাতার নাম", "মাতার পেশা", "ভাই-বোন", "স্থায়ী ঠিকানা"],
    contact: ["অভিভাবকের নাম", "সম্পর্ক", "মোবাইল"],
  },
  en: {
    personal: ["Father's name", "Mother's name", "Date of birth", "Nationality", "Religion", "Marital status", "Permanent address", "National ID no."],
    profession: ["Occupation", "Position", "Workplace", "Location"],
    family: ["Father's name", "Father's occupation", "Mother's name", "Mother's occupation", "Brothers and sisters", "Permanent address"],
    contact: ["Guardian's name", "Relation", "Mobile"],
  },
};
/** A biodata asks other things about the person than a CV does. */
const BIODATA_PERSONAL: Record<Lang, string[]> = {
  bn: ["জন্ম তারিখ", "উচ্চতা", "রক্তের গ্রুপ", "ধর্ম", "বৈবাহিক অবস্থা", "বর্তমান ঠিকানা"],
  en: ["Date of birth", "Height", "Blood group", "Religion", "Marital status", "Present address"],
};

export const uid = () => Math.random().toString(36).slice(2, 10);
export const emptyItem = (): Item => ({ title: "", place: "", time: "", result: "", details: "" });
export const emptyPerson = (): Person => ({ name: "", headline: "", phone: "", email: "", address: "", link: "", photo: "", sign: "" });
export const emptyLetter = (): Letter => ({ date: "", to: "", subject: "", hello: "", body: "", bye: "" });

export function newSection(type: SectionType, lang: Lang, doc: DocKind = "cv"): Section {
  const labels = type === "personal" && doc === "biodata" ? BIODATA_PERSONAL[lang] : (FACTS[lang][type] ?? []);
  return { id: uid(), type, kind: KIND[type], title: "", hidden: false, text: "", items: KIND[type] === "items" ? [emptyItem()] : [], facts: labels.map((label) => ({ label, value: "" })) };
}

export function newDoc(kind: DocKind, lang: Lang, person?: Person): Doc {
  return {
    id: uid(), kind, title: "", lang, at: 0, person: person ?? emptyPerson(), letter: emptyLetter(),
    sections: kind === "letter" ? [] : START[kind].map((t) => newSection(t, lang, kind)),
    look: { template: kind === "biodata" ? "border" : kind === "letter" ? "letter" : "classic", color: "", font: "", mark: "", side: "", size: 100, gap: 100, ...newSheet(), ...newExtras() },
  };
}

/* ---- reading what was saved: anything missing, broken or too long is made harmless */
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const str = (v: unknown, max: number = MAX.short) => (typeof v === "string" ? v.slice(0, max) : "");
const list = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max).map(obj) : []);
const num = (v: unknown, [lo, hi]: readonly [number, number]) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : 100);
const mm = (v: unknown, [lo, hi]: readonly [number, number], or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v * 10) / 10)) : or);
const oneOf = <T extends string>(all: readonly T[], v: unknown, or: T) => (all.includes(v as T) ? (v as T) : or);
/** Files from before there was a choice of paper are on A4 with the template's own margins. */
function sheet(l: Record<string, unknown>): Sheet {
  const own = Array.isArray(l.own) ? l.own : [];
  const m = obj(l.margin);
  return {
    paper: oneOf(PAPER_IDS, l.paper, "a4"), own: [mm(own[0], OWN_W, 210), mm(own[1], OWN_H, 297)],
    margin: SIDES.every((s) => typeof m[s] === "number") ? (Object.fromEntries(SIDES.map((s) => [s, mm(m[s], MARGIN, 15)])) as Margin) : null,
    photo: oneOf(PHOTO_SHAPES, l.photo, "auto"), photoSize: num(l.photoSize, PHOTO_SIZE), foot: oneOf(FOOTS, l.foot, "auto"),
  };
}
const photoOk = (v: unknown) => (typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= MAX.photo ? v : "");

const signOk = (v: unknown) => (typeof v === "string" && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= MAX.sign ? v : "");

export function parseDoc(raw: unknown): Doc | null {
  const o = obj(raw);
  const kind = o.kind === "biodata" || o.kind === "letter" ? o.kind : o.kind === "cv" ? "cv" : null;
  if (!kind) return null;
  const p = obj(o.person);
  const l = obj(o.letter);
  const look = obj(o.look);
  return {
    id: str(o.id, 40) || uid(), kind, title: str(o.title, 80), lang: o.lang === "en" ? "en" : "bn", at: typeof o.at === "number" ? o.at : 0,
    person: { name: str(p.name), headline: str(p.headline), phone: str(p.phone), email: str(p.email), address: str(p.address), link: str(p.link), photo: photoOk(p.photo), sign: signOk(p.sign) },
    sections: list(o.sections, MAX.sections).filter((s) => typeof s.type === "string" && Object.hasOwn(KIND, s.type)).map((s) => {
      const type = s.type as SectionType;
      // Only one's own section can be of another kind than its type says.
      const style = parseStyle(s.style);
      const own = ["text", "items", "tags", "facts"].includes(s.kind as string) ? (s.kind as SectionKind) : "text";
      return {
        id: str(s.id, 40) || uid(), type, kind: type === "custom" ? own : KIND[type], title: str(s.title, 80), hidden: s.hidden === true, text: str(s.text, MAX.text),
        items: list(s.items, MAX.items).map((i) => ({ title: str(i.title), place: str(i.place), time: str(i.time), result: str(i.result), details: str(i.details, MAX.text) })),
        facts: list(s.facts, MAX.facts).map((f) => ({ label: str(f.label, 80), value: str(f.value) })),
        ...(style && { style }),
      };
    }),
    letter: { date: str(l.date, 60), to: str(l.to, 600), subject: str(l.subject), hello: str(l.hello, 120), body: str(l.body, MAX.text), bye: str(l.bye, 120) },
    look: { template: str(look.template, 30), color: /^#[0-9a-f]{6}$/i.test(str(look.color, 9)) ? str(look.color, 9) : "", font: oneOf(["", ...FONT_IDS], look.font, ""), mark: oneOf(["", ...MARKS], look.mark, ""), side: oneOf(["", ...SIDES_OF], look.side, ""), size: num(look.size, SIZE), gap: num(look.gap, GAP), ...sheet(look), ...parseExtras(look) },
  };
}

/** The one CV of the tool before the studio, with every word in its place. */
export function fromOldCv(raw: unknown): Doc | null {
  const old: Cv = parseCv(raw);
  const doc = newDoc("cv", old.lang, { ...emptyPerson(), name: old.name, headline: old.headline, phone: old.phone, email: old.email, address: old.address, photo: photoOk(old.photo) });
  const put = (type: SectionType, change: Partial<Section>) => {
    doc.sections = doc.sections.map((s) => (s.type === type ? { ...s, ...change } : s));
  };
  const edu = old.education.map((e) => ({ title: e.degree, place: e.institute, time: e.year, result: e.result, details: "" })).filter(usedItem);
  const jobs = old.experience.map((j) => ({ title: j.role, place: j.org, time: j.period, result: "", details: j.details })).filter(usedItem);
  put("objective", { text: old.objective });
  if (edu.length) put("education", { items: edu });
  if (jobs.length) put("experience", { items: jobs });
  put("skills", { text: old.skills });
  put("languages", { text: old.languages });
  const { father, mother, dob, nationality, religion } = old.personal;
  const facts = [father, mother, dob, nationality, religion];
  put("personal", { facts: FACTS[old.lang].personal!.map((label, i) => ({ label, value: facts[i] ?? "" })) });
  const all = lines(old.references);
  const refs = all.slice(0, MAX.items).map((title) => ({ ...emptyItem(), title }));
  if (all.length > MAX.items) refs[MAX.items - 1].details = all.slice(MAX.items).join("\n");
  if (refs.length) put("references", { items: refs });
  return isBlank(doc) ? null : doc;
}

/* ---- what is there to show */
/** "a, b; c" or one per line → ["a", "b", "c"]. */
export const tagsOf = (s: string) => s.split(/[,;\n،।]+/).map((x) => x.trim()).filter(Boolean);
/** One point per line, with or without a bullet typed before it. */
export const lines = (s: string) => s.split("\n").map((x) => x.replace(/^[\s•\-*–]+/, "").trim()).filter(Boolean);
export const usedItem = (i: Item) => Object.values(i).some((v) => v.trim() !== "");
export const usedFact = (f: Fact) => f.value.trim() !== "";
/** The date and the usual greeting are filled in for everyone, so they are not the person's own words. */
const letterWords = (l: Letter) => [l.to, l.subject, l.body].some((v) => v.trim() !== "");
/** Is there anything of the person's own in it? The declaration is ready-made, so it never counts. */
export function hasWords(s: Section): boolean {
  if (s.kind === "items") return s.items.some(usedItem);
  if (s.kind === "facts") return s.facts.some(usedFact);
  return s.kind === "sign" ? false : s.text.trim() !== "";
}
export const isBlank = (d: Doc) => !Object.values(d.person).some((v) => v.trim()) && !d.sections.some(hasWords) && !letterWords(d.letter);
/** The sections that stand on the page. */
export const shownSections = (d: Doc) => d.sections.filter((s) => !s.hidden && (hasWords(s) || (s.kind === "sign" && !isBlank(d))));

/** "Excel 80%", "ইংরেজি ৪/৫": the word and how good, 0 to 1; without a number: null. */
export function levelOf(tag: string): { name: string; level: number | null } {
  const plain = tag.replace(/[০-৯]/g, (x) => String("০১২৩৪৫৬৭৮৯".indexOf(x)));
  const m = /^(.*?)[\s:(–-]*(\d{1,3})\s*(%|\/\s*(\d{1,3}))\)?$/.exec(plain);
  const of = m && (m[3] === "%" ? 100 : Number(m[4]));
  if (!m || !m[1].trim() || !of || Number(m[2]) > of) return { name: tag, level: null };
  return { name: tag.slice(0, m[1].length).trim(), level: Number(m[2]) / of };
}

/** Moves one entry of a list to another place. */
export function move<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const out = [...list];
  out.splice(to, 0, ...out.splice(from, 1));
  return out;
}

/** "CV - Rahim Uddin": a name the person will find again in their downloads. */
export function fileName(d: Doc): string {
  const what = { cv: "CV", biodata: "Biodata", letter: "Cover letter" }[d.kind];
  return `${what} - ${(d.person.name || d.title || "Nirdeshona").replace(/[\\/:*?"<>|\n]+/g, " ").trim().slice(0, 80)}`;
}
