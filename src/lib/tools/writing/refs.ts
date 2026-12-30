/*
 * References in APA (7th edition) and MLA (9th edition). A reference is a row of runs, some in italics,
 * so the page, a Word file and the clipboard all show the same thing.
 */
export const REF_KINDS = ["book", "article", "web", "chapter", "news", "video", "thesis", "report"] as const;
export type RefKind = (typeof REF_KINDS)[number];
export const STYLES = ["apa", "mla"] as const;
export type Style = (typeof STYLES)[number];

/** `last` alone: an organisation, or a name written in one piece. */
export type Person = { first: string; last: string };
export type Ref = {
  id: string;
  kind: RefKind;
  people: Person[];
  editors: Person[];
  title: string;
  /** The book of a chapter, the journal, the newspaper, the site, the channel. */
  within: string;
  /** Publisher, university or institution. */
  by: string;
  year: string;
  /** 1–12, or "". */
  month: string;
  day: string;
  edition: string;
  volume: string;
  issue: string;
  pages: string;
  /** Report number, or which degree a thesis was for. */
  number: string;
  doi: string;
  url: string;
  /** YYYY-MM-DD: when the page was read. */
  seen: string;
};
export type Run = { t: string; i?: boolean };

/** What is asked for each kind, in order. `date`: year, month and day together. */
export type RefField = Exclude<keyof Ref, "id" | "kind" | "month" | "day"> | "date";
export const FIELDS: Record<RefKind, RefField[]> = {
  book: ["people", "title", "year", "edition", "by", "doi", "url"],
  article: ["people", "title", "within", "year", "volume", "issue", "pages", "doi", "url"],
  web: ["people", "title", "within", "date", "url", "seen"],
  chapter: ["people", "title", "within", "editors", "edition", "pages", "year", "by", "doi", "url"],
  news: ["people", "title", "within", "date", "pages", "url"],
  video: ["people", "title", "within", "date", "url"],
  thesis: ["people", "title", "number", "by", "year", "url"],
  report: ["people", "title", "number", "by", "year", "url"],
};
/** Without these a reference is not whole. */
export const NEEDS: Record<RefKind, (keyof Ref)[]> = {
  book: ["title", "year", "by"],
  article: ["people", "title", "within", "year"],
  web: ["title", "url"],
  chapter: ["people", "title", "within", "by", "year"],
  news: ["title", "within", "year"],
  video: ["title", "url"],
  thesis: ["people", "title", "by", "year"],
  report: ["title", "year"],
};

export const emptyRef = (id: string, kind: RefKind = "book"): Ref => ({ id, kind, people: [{ first: "", last: "" }], editors: [], title: "", within: "", by: "", year: "", month: "", day: "", edition: "", volume: "", issue: "", pages: "", number: "", doi: "", url: "", seen: "" });

const BN = /[ঀ-৿]/;
/** A Bangla source is written the Bangla way: ও, প্রমুখ, সম্পা. and Bangla months. */
export const isBangla = (r: Ref) => BN.test(r.title || r.within || r.people[0]?.last || "");

const names = (list: Person[]) => list.map((p) => ({ first: p.first.trim().replace(/\s+/g, " "), last: p.last.trim().replace(/\s+/g, " ") })).filter((p) => p.first || p.last).map((p) => (p.last ? p : { first: "", last: p.first }));
/** Jean-Paul → J.-P.; names in Bangla have no such short form and stay whole. */
export const initials = (first: string) =>
  BN.test(first)
    ? first
    : first
        .split(/[\s.]+/)
        .filter(Boolean)
        .map((w) => w.split("-").filter(Boolean).map((x) => `${[...x][0].toUpperCase()}.`).join("-"))
        .join(" ");

const digits = (s: string, bn: boolean) => (bn ? s.replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]) : s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))));
const MONTHS_LONG = "January February March April May June July August September October November December".split(" ");
const MONTHS_MLA = "Jan. Feb. Mar. Apr. May June July Aug. Sept. Oct. Nov. Dec.".split(" ");
const MONTHS_BN = "জানুয়ারি ফেব্রুয়ারি মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টেম্বর অক্টোবর নভেম্বর ডিসেম্বর".split(" ");

/** 1st, 2nd …; words ("Revised") stay as typed. */
export function editionOf(e: string, bn: boolean): string {
  const t = e.trim();
  const n = +digits(t, false);
  if (!t || n === 1) return "";
  if (!Number.isInteger(n)) return t.replace(/\s*(ed\.?|edition|সংস্করণ)$/i, "") + (bn ? " সংস্করণ" : " ed.");
  if (bn) return `${["", "১ম", "২য়", "৩য়", "৪র্থ", "৫ম", "৬ষ্ঠ", "৭ম", "৮ম", "৯ম", "১০ম"][n] ?? `${digits(String(n), true)}তম`} সংস্করণ`;
  const end = n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${end} ed.`;
}

export const cleanDoi = (s: string) => {
  const m = s.trim().match(/10\.\d{4,9}\/\S+/);
  return m ? m[0].replace(/[.,;]+$/, "") : "";
};
const link = (r: Ref) => (cleanDoi(r.doi) ? `https://doi.org/${cleanDoi(r.doi)}` : r.url.trim());

/** Runs put one after another; empty ones fall out and two full stops never meet. */
function row(...parts: (Run | string | null | false | undefined)[]): Run[] {
  const out: Run[] = [];
  for (const p of parts) {
    if (!p) continue;
    const r = typeof p === "string" ? { t: p } : p;
    if (!r.t) continue;
    const last = out.at(-1);
    let t = r.t;
    const end = out.map((x) => x.t).join("");
    if (t.startsWith(".") && /[.?!।]["”’]?$/.test(end)) t = t.slice(1);
    if (!t) continue;
    if (last && !!last.i === !!r.i) last.t += t;
    else out.push(r.i ? { t, i: true } : { t });
  }
  const last = out.at(-1);
  if (last) last.t = last.t.trimEnd();
  return out.filter((x) => x.t);
}
const it = (t: string): Run => ({ t, i: true });
export const plain = (runs: Run[]) => runs.map((r) => r.t).join("");

/* --------------------------------------------------------------------------- APA */

const apaName = (p: Person) => (p.first ? `${p.last}, ${initials(p.first)}` : p.last);
function apaPeople(list: Person[], bn: boolean): string {
  const n = names(list).map(apaName);
  if (!n.length) return "";
  if (n.length === 1) return n[0];
  if (n.length > 20) return `${n.slice(0, 19).join(", ")}, . . . ${n.at(-1)}`;
  return bn ? `${n.slice(0, -1).join(", ")} ও ${n.at(-1)}` : `${n.slice(0, -1).join(", ")}, & ${n.at(-1)}`;
}
const stop = (s: string) => (s && !/[.।]$/.test(s) ? `${s}.` : s);

function apaDate(r: Ref, bn: boolean): string {
  const y = digits(r.year.trim(), bn);
  if (!y) return bn ? "(তারিখবিহীন)" : "(n.d.)";
  const m = +r.month;
  if (!m || !["web", "news", "video"].includes(r.kind)) return `(${y})`;
  const day = digits(r.day.trim(), bn);
  if (bn) return `(${y}, ${day ? `${day} ` : ""}${MONTHS_BN[m - 1]})`;
  return `(${y}, ${MONTHS_LONG[m - 1]}${day ? ` ${day}` : ""})`;
}
const range = (s: string) => s.trim().replace(/\s*[-–—]\s*/g, "–");
const pp = (s: string, bn: boolean) => {
  const p = digits(range(s), bn);
  return p ? (bn ? `পৃ. ${p}` : `${/[–,]/.test(p) ? "pp." : "p."} ${p}`) : "";
};

function apa(r: Ref): Run[] {
  const bn = isBangla(r);
  const who = stop(apaPeople(r.people, bn));
  const date = apaDate(r, bn);
  const title = r.title.trim();
  const within = r.within.trim();
  const by = r.by.trim();
  const ed = editionOf(r.edition, bn);
  const url = link(r);
  const tail = url ? ` ${url}` : "";
  const degree = r.number.trim();
  /** Its title in italics unless it is a part of something, and what stands in brackets after it. */
  const inside = r.kind === "article" || r.kind === "chapter" || r.kind === "news";
  const extra =
    r.kind === "book" ? (ed ? ` (${ed})` : "")
    : r.kind === "video" ? (bn ? " [ভিডিও]" : " [Video]")
    : r.kind === "report" ? (degree ? ` (${bn ? "প্রতিবেদন নং" : "Report No."} ${degree})` : "")
    : r.kind === "thesis" ? ` [${[degree || (bn ? "অভিসন্দর্ভ" : "Thesis"), by].filter(Boolean).join(", ")}]`
    : "";
  const name: (Run | string)[] = [inside ? title : it(title), extra];
  // Without an author the title comes first, then the date.
  const head = who ? [who, " ", date, ". ", ...name, "."] : [...name, extra || !title ? ". " : /[.?!।]$/.test(title) ? " " : ". ", date, "."];
  switch (r.kind) {
    case "book":
    case "report":
      return row(...head, by && by !== plain([{ t: names(r.people).map((p) => p.last).join() }]) && ` ${stop(by)}`, tail);
    case "article": {
      const vol = digits(r.volume.trim(), bn);
      const issue = digits(r.issue.trim(), bn);
      return row(...head, within && " ", it(within), vol && ", ", it(vol), issue && `${vol ? "" : ", "}(${issue})`, r.pages.trim() && `, ${digits(range(r.pages), bn)}`, within && ".", tail);
    }
    case "chapter": {
      const ed2 = names(r.editors);
      const list = ed2.map((p) => (p.first ? (bn ? `${p.first} ${p.last}` : `${initials(p.first)} ${p.last}`) : p.last));
      const and = list.length > 1 ? `${list.slice(0, -1).join(", ")}${bn ? " ও " : list.length > 2 ? ", & " : " & "}${list.at(-1)}` : (list[0] ?? "");
      const bits = [ed, pp(r.pages, bn)].filter(Boolean).join(", ");
      return row(...head, within && (bn ? " " : " In "), and && `${and} (${bn ? "সম্পা." : ed2.length > 1 ? "Eds." : "Ed."}), `, it(within), bits && ` (${bits})`, within && ".", by && ` ${stop(by)}`, tail);
    }
    case "news":
      return row(...head, within && " ", it(within), !url && r.pages.trim() && `, ${digits(range(r.pages), bn)}`, within && ".", tail);
    case "web":
      return row(...head, within && within !== names(r.people)[0]?.last && ` ${stop(within)}`, tail);
    case "video":
      return row(...head, ` ${stop(within || "YouTube")}`, tail);
    case "thesis":
      return row(...head, tail);
  }
}

/* --------------------------------------------------------------------------- MLA */

const straight = (p: Person) => [p.first, p.last].filter(Boolean).join(" ");
function mlaPeople(list: Person[], bn: boolean): string {
  const n = names(list);
  if (!n.length) return "";
  const first = n[0].first ? `${n[0].last}, ${n[0].first}` : n[0].last;
  if (n.length === 1) return first;
  if (n.length === 2) return bn ? `${first} ও ${straight(n[1])}` : `${first}, and ${straight(n[1])}`;
  return bn ? `${first} প্রমুখ` : `${first}, et al`;
}
function mlaDate(year: string, month: string, day: string, bn: boolean): string {
  const m = +month;
  return [m && day.trim() ? digits(day.trim(), bn) : "", m ? (bn ? MONTHS_BN : MONTHS_MLA)[m - 1] : "", digits(year.trim(), bn)].filter(Boolean).join(" ");
}

function mla(r: Ref): Run[] {
  const bn = isBangla(r);
  const title = r.title.trim();
  const within = r.within.trim();
  const by = r.by.trim();
  const org = names(r.people);
  // An organisation that publishes its own work is named once, as the publisher.
  const same = org.length === 1 && !org[0].first && !!by && org[0].last === by;
  const who = same || r.kind === "video" ? "" : stop(mlaPeople(r.people, bn));
  const ed = editionOf(r.edition, bn);
  const url = cleanDoi(r.doi) ? link(r) : r.url.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
  const inside = r.kind !== "book" && r.kind !== "thesis" && r.kind !== "report";
  const end = /[.?!।]$/.test(title) ? "" : ".";
  const name: (Run | string)[] = !title ? [] : inside ? [`“${title}${end}”`] : [it(title), end];
  const seen = r.seen.match(/^(\d{4})-(\d\d)-(\d\d)$/);
  const editors = names(r.editors).map(straight);
  const edited = editors.length ? (bn ? `${editors.length > 2 ? `${editors[0]} প্রমুখ` : editors.join(" ও ")} সম্পাদিত` : `edited by ${editors.length > 2 ? `${editors[0]} et al.` : editors.join(" and ")}`) : "";
  const no = (s: string, en: string, b: string) => (s.trim() ? `${bn ? b : en} ${digits(s.trim(), bn)}` : "");
  const date = mlaDate(r.year, ["web", "news", "video"].includes(r.kind) ? r.month : "", r.day, bn);
  const page = pp(r.pages, bn).replace("–", bn ? "–" : "-");
  /** The container's parts, a comma between them. */
  const rest = (...list: (Run | string)[]) => {
    const on = list.filter((x) => (typeof x === "string" ? x : x.t));
    return on.flatMap((x, i) => (i ? [", ", x] : [x]));
  };
  const box =
    r.kind === "book" ? rest(ed, by, date, url)
    : r.kind === "article" ? rest(it(within), no(r.volume, "vol.", "খণ্ড"), no(r.issue, "no.", "সংখ্যা"), date, page, url)
    : r.kind === "chapter" ? rest(it(within), edited, ed, by, date, page, url)
    : r.kind === "news" ? rest(it(within), date, url ? "" : page, url)
    : r.kind === "video" ? rest(it(within || "YouTube"), org.length ? (bn ? `আপলোড: ${org.map(straight).join(" ও ")}` : `uploaded by ${org.map(straight).join(" and ")}`) : "", date, url)
    : r.kind === "report" ? rest(no(r.number, "no.", "নং"), by, date, url)
    : r.kind === "web" ? rest(it(within), date, url)
    : [];
  const body = r.kind === "thesis" ? [date && `${date}. `, by, by && ", ", r.number.trim() || (bn ? "অভিসন্দর্ভ" : "thesis"), url && `, ${url}`] : box;
  return row(who, who && " ", ...name, title && " ", ...body, body.some(Boolean) && ".", r.kind === "web" && seen && ` ${bn ? "দেখা হয়েছে" : "Accessed"} ${mlaDate(seen[1], seen[2], String(+seen[3]), bn)}.`);
}

export const cite = (r: Ref, style: Style): Run[] => (style === "apa" ? apa(r) : mla(r));

/* ------------------------------------------------------------------------ in the text */

/** What stands in brackets inside the writing, with a page if one is given. */
export function inText(r: Ref, style: Style, page = ""): Run[] {
  const bn = isBangla(r);
  const n = names(r.people).map((p) => p.last);
  const inside = r.kind !== "book" && r.kind !== "thesis" && r.kind !== "report" && !(style === "apa" && (r.kind === "web" || r.kind === "video"));
  const short = r.title.trim().split(/\s+/).slice(0, 4).join(" ").replace(/[,.:;?!।]+$/, "");
  const who: Run = n.length
    ? { t: n.length === 1 ? n[0] : n.length === 2 ? `${n[0]} ${bn ? "ও" : style === "apa" ? "&" : "and"} ${n[1]}` : bn ? `${n[0]} প্রমুখ` : `${n[0]} et al.` }
    : inside ? { t: style === "apa" ? `“${short},”` : `“${short}”` } : it(short);
  const p = digits(range(page), bn);
  if (style === "mla") return row("(", who, p && ` ${p.replace("–", "-")}`, ")");
  const y = digits(r.year.trim(), bn) || (bn ? "তারিখবিহীন" : "n.d.");
  return row("(", who, `${who.t.endsWith(",”") ? " " : ", "}${y}`, p && `, ${pp(page, bn)}`, ")");
}

/** The list at the end: by the first word, "A", "An" and "The" not counted; Bangla sources after English ones. */
export function sorted(refs: Ref[], style: Style): Ref[] {
  const key = (r: Ref) => plain(cite(r, style)).replace(/^[“"]/, "").replace(/^(a|an|the)\s+/i, "");
  return refs
    .map((r) => ({ r, k: key(r), bn: isBangla(r) }))
    .sort((a, b) => +a.bn - +b.bn || a.k.localeCompare(b.k, a.bn ? "bn" : "en", { sensitivity: "base" }) || a.r.year.localeCompare(b.r.year))
    .map((x) => x.r);
}

/** What is still missing, in the order it is asked. */
export const missing = (r: Ref): (keyof Ref)[] => NEEDS[r.kind].filter((k) => (k === "people" ? !names(r.people).length : !String(r[k] ?? "").trim()));

export const asHtml = (runs: Run[]) => runs.map((r) => { const t = r.t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); return r.i ? `<i>${t}</i>` : t; }).join("");

/* --------------------------------------------------------------- filled from a DOI or an ISBN */

type Json = Record<string, unknown>;
const str = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : Array.isArray(v) ? str(v[0]) : "");
const cleanTitle = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const folk = (v: unknown): Person[] => (Array.isArray(v) ? (v as Json[]) : []).map((a) => ({ first: str(a.given), last: str(a.family) || str(a.name) })).filter((p) => p.last).slice(0, 40);

/** Crossref's answer about a DOI. */
export function fromCrossref(id: string, m: Json): Ref {
  const type = str(m.type);
  const kind: RefKind = type.includes("chapter") ? "chapter" : /book|monograph/.test(type) ? "book" : type.includes("dissertation") ? "thesis" : type.includes("report") ? "report" : "article";
  const parts = ((m.published ?? m["published-print"] ?? m.issued) as { "date-parts"?: number[][] } | undefined)?.["date-parts"]?.[0] ?? [];
  const sub = cleanTitle(str(m.subtitle));
  const title = cleanTitle(str(m.title));
  return {
    ...emptyRef(id, kind),
    people: folk(m.author).length ? folk(m.author) : kind === "book" ? folk(m.editor) : [{ first: "", last: "" }],
    editors: kind === "chapter" ? folk(m.editor) : [],
    title: sub && !title.includes(sub) ? `${title}: ${sub}` : title,
    within: cleanTitle(str(m["container-title"])),
    by: kind === "article" ? "" : str(m.publisher),
    year: parts[0] ? String(parts[0]) : "",
    month: parts[1] ? String(parts[1]) : "",
    day: parts[2] ? String(parts[2]) : "",
    volume: str(m.volume),
    issue: str(m.issue),
    pages: str(m.page) || str(m["article-number"]),
    edition: str(m["edition-number"]),
    doi: str(m.DOI),
  };
}

export const cleanIsbn = (s: string) => {
  const d = digits(s, false).replace(/[^0-9Xx]/g, "").toUpperCase();
  if (d.length === 13 && /^97[89]\d{10}$/.test(d)) return [...d].reduce((n, c, i) => n + +c * (i % 2 ? 3 : 1), 0) % 10 === 0 ? d : "";
  if (d.length === 10 && /^\d{9}[\dX]$/.test(d)) return [...d].reduce((n, c, i) => n + (c === "X" ? 10 : +c) * (10 - i), 0) % 11 === 0 ? d : "";
  return "";
};

/** "Bessel van der Kolk" → first and last name: the small words belong to the family name. */
export function splitName(full: string): Person {
  const w = full.trim().split(/\s+/);
  if (w.length < 2) return { first: "", last: full.trim() };
  let at = w.length - 1;
  while (at > 1 && /^(van|von|der|den|de|da|di|del|della|la|le|bin|ibn|al|el)$/i.test(w[at - 1])) at--;
  return { first: w.slice(0, at).join(" "), last: w.slice(at).join(" ") };
}

/** Open Library's answer about an ISBN. */
export function fromOpenLibrary(id: string, m: Json): Ref {
  const list = (v: unknown) => (Array.isArray(v) ? (v as Json[]) : []);
  const sub = str(m.subtitle);
  return {
    ...emptyRef(id, "book"),
    people: list(m.authors).length ? list(m.authors).map((a) => splitName(str(a.name))) : [{ first: "", last: "" }],
    title: cleanTitle(sub ? `${str(m.title)}: ${sub}` : str(m.title)),
    by: str(list(m.publishers)[0]?.name),
    year: str(m.publish_date).match(/\d{4}/)?.[0] ?? "",
  };
}
