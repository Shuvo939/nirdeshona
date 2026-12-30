"use client";

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { Award, BookOpen, Briefcase, Contact, FileText, FlaskConical, FolderKanban, Globe, GraduationCap, Heart, HeartHandshake, House, Languages, Lightbulb, Link2, Mail, MapPin, Monitor, Phone, Quote, Star, Target, UserRound, Users, Wrench } from "@/components/icons";
import { ink, over } from "@/lib/tools/cv/color";
import { lines, shownSections, tagsOf, usedFact, usedItem, type Doc, type FontId, type Section, type SectionType } from "@/lib/tools/cv/model";
import { paginate, type Block } from "@/lib/tools/cv/pages";
import { marginOf, sheetOf } from "@/lib/tools/cv/paper";
import { lookOf, SIDE_TYPES, type Border, type Template } from "@/lib/tools/cv/templates";
import { headOf, PRINT } from "@/lib/tools/cv/words";

import "./sheet.css";

/*
 * The paper. A document becomes a list of blocks (a heading, an entry's first line, a point …); a hidden copy
 * at true size is measured, lib/tools/cv/pages.ts says which block stands on which page, and the pages are
 * drawn from that. The preview is those pages made smaller; the PDF is the same pages printed.
 */
type Up = "part" | "entry" | "near" | "line";
type Piece = { key: string; part: string; /** A line of a job or an exam; "first" is the one with its name. */ item?: "first" | "more"; up?: Up; keep?: boolean; node: ReactNode };
type Cut = { main: number[]; side: number[] }[];

export const FONT: Record<FontId, string> = {
  hind: '"Hind Siliguri", sans-serif',
  tiro: '"CV Tiro", "Hind Siliguri", serif',
  serif: '"CV Serif", "Hind Siliguri", serif',
  baloo: '"CV Baloo", "Hind Siliguri", sans-serif',
};
const MM = 96 / 25.4;
/** A hair less than the sheet, or a browser adds an empty page after each one. */
const tallOf = (d: Doc) => sheetOf(d.look).h - 0.1;

/** Heads that begin at the very edge of the sheet. */
const BANDS = new Set<Template["head"]>(["band", "banner", "arc"]);

function paper(d: Doc, t: Template) {
  const p = marginOf(d.look, t);
  const { w } = sheetOf(d.look);
  const c = d.look.color || t.color;
  const style = { "--w": `${w}mm`, "--h": `${tallOf(d)}mm`, "--col": `${Math.round((58 * w) / 21) / 10}mm`, "--ml": `${p.left}mm`, "--mr": `${p.right}mm`, "--photo": d.look.photoSize / 100, "--c": c, "--ink": ink(c), "--on": over(c), "--gap": (d.look.gap / 100) * (t.dense ? 0.7 : 1), fontFamily: FONT[d.look.font || t.font || "hind"], fontSize: `${((t.dense ? 9.7 : t.head === "none" ? 12 : 10.5) * d.look.size) / 100}pt` } as CSSProperties;
  return { style, "data-side": t.side, "data-head": t.head, "data-mark": t.mark, "data-photo": d.look.photo === "auto" && t.round ? "circle" : d.look.photo, "data-fill": t.side === "none" ? undefined : (t.fill ?? "tint"), "data-flow": t.hang ? "hang" : undefined, "data-list": t.list, "data-lined": t.lined ? "" : undefined, lang: d.lang };
}

const ICON: Partial<Record<SectionType, typeof Star>> = {
  objective: Target, education: GraduationCap, experience: Briefcase, projects: FolderKanban, training: BookOpen, publications: FileText, research: FlaskConical, awards: Award, volunteer: HeartHandshake, skills: Wrench,
  computer: Monitor, languages: Languages, interests: Lightbulb, personal: UserRound, references: Quote, family: House, profession: Briefcase, partner: Heart, contact: Contact,
};
const heading = (title: string, t: Template, type?: SectionType) => {
  const Icon = t.mark === "icon" && ((type && ICON[type]) || Star);
  return <h2>{Icon && <span className="cvx-ico"><Icon /></span>}<span>{title}</span></h2>;
};
/** The first letters of the first and last name, whole Bangla letters with their signs. */
function initials(name: string): string {
  const first = (w: string) => [...new Intl.Segmenter("bn", { granularity: "grapheme" }).segment(w)][0]?.segment ?? "";
  const words = name.replace(/^(মো|মোঃ|মোসা|মোসাঃ|মোছা|মোছাঃ|md|mst|mr|mrs|ms|dr)[.:]?\s+/i, "").split(/\s+/).filter(Boolean);
  return words.length > 1 ? first(words[0]) + first(words.at(-1)!) : first(words[0] ?? "");
}

/** A very long paragraph is cut at the ends of its sentences, so it can go over to the next page. */
function paragraphs(text: string): string[] {
  return text.split("\n").map((x) => x.trim()).filter(Boolean).flatMap((x) => (x.length < 900 ? [x] : (x.match(/[^।.!?]+[।.!?]*\s*/g) ?? [x]).reduce<string[]>((out, s) => (out.length && (out.at(-1) + s).length < 700 ? [...out.slice(0, -1), out.at(-1) + s] : [...out, s]), [])));
}

function sectionPieces(s: Section, d: Doc, t: Template, narrow: boolean): Piece[] {
  const P = PRINT[d.lang];
  const out: Piece[] = [];
  const add = (key: string, node: ReactNode, up?: Up, keep?: boolean, item?: Piece["item"]) => out.push({ key: `${s.id}-${key}`, part: s.id, node, up, keep, item });
  if (s.kind === "sign") {
    add("sign", <><p>{s.text.trim() || P.declare}</p><p className="cvx-sign"><span>{P.sign}</span></p></>, "part");
    return out;
  }
  const title = headOf(s, d.lang);
  if (title) add("h", heading(title, t, s.type), "part", true);
  const first: Up = title ? "near" : "part";
  if (s.kind === "text") paragraphs(s.text).forEach((x, i) => add(`p${i}`, <p>{x}</p>, i ? "line" : first));
  if (s.kind === "tags") {
    const tags = tagsOf(s.text);
    if (t.tags === "chips") add("t", <p className="cvx-chips">{tags.map((x, i) => <span key={i}>{x}</span>)}</p>, first);
    else if (t.tags === "cols" && !narrow) add("t", <div className="cvx-two">{tags.map((x, i) => <p key={i} className="cvx-point">{x}</p>)}</div>, first);
    else if (narrow) tags.forEach((x, i) => add(`t${i}`, <p className="cvx-point">{x}</p>, i ? "line" : first));
    else add("t", <p>{tags.join(", ")}</p>, first);
  }
  if (s.kind === "facts") s.facts.filter(usedFact).forEach((f, i) => add(`f${i}`, <dl className="cvx-fact"><dt>{f.label}</dt><dd>{f.value}</dd></dl>, i ? "line" : first));
  if (s.kind === "items") {
    const items = s.items.filter(usedItem);
    if (t.table && s.type === "education") {
      add("top", <div className="cvx-tr" data-top=""><span>{P.degree}</span><span>{P.place}</span><span>{P.year}</span><span>{P.result}</span></div>, first, true);
      items.forEach((x, i) => add(`r${i}`, <div className="cvx-tr"><b>{x.title}</b><span>{x.place}{x.details.trim() && <><br />{lines(x.details).join("; ")}</>}</span><span>{x.time}</span><span>{x.result}</span></div>));
    } else {
      // Without a single date there is nothing to lay along a line or to put in front.
      const dated = items.some((x) => x.time.trim());
      items.forEach((x, i) => {
        const points = lines(x.details);
        const result = x.result.trim() && (s.type === "education" ? `${P.result}: ${x.result}` : x.result);
        const under = [x.place.trim(), result].filter(Boolean).join(" · ");
        const top = (
          <>
            {(x.title.trim() || x.time.trim()) && <p className="cvx-row"><b>{x.title}</b>{x.time.trim() && <span>{x.time}</span>}</p>}
            {under && <p className="cvx-under">{under}</p>}
          </>
        );
        const up: Up = i ? "entry" : first;
        if (x.title.trim() || x.time.trim() || under) add(`i${i}`, top, up, points.length > 0, dated ? "first" : undefined);
        points.forEach((y, n) => add(`i${i}-${n}`, <p className={s.type === "references" ? undefined : "cvx-point"}>{y}</p>, n || under || x.title.trim() ? "line" : up, false, !dated ? undefined : n || under || x.title.trim() ? "more" : "first"));
      });
    }
  }
  return out;
}

function letterPieces(d: Doc): Piece[] {
  const l = d.letter;
  const out: Piece[] = [];
  const add = (key: string, node: ReactNode, up?: Up, keep?: boolean) => node && out.push({ key, part: "letter", node: <div className="cvx-letter">{node}</div>, up, keep });
  add("date", l.date.trim() && <p>{l.date}</p>);
  add("to", l.to.trim() && <p>{l.to.trim()}</p>, "part");
  add("subject", l.subject.trim() && <p><b>{PRINT[d.lang].subject}: {l.subject}</b></p>, "part");
  add("hello", l.hello.trim() && <p>{l.hello}</p>, "part");
  paragraphs(l.body).forEach((x, i) => add(`b${i}`, <p>{x}</p>, "entry"));
  // The signature goes between the closing words and the name, which may be written with them.
  const [bye, ...under] = l.bye.trim().split("\n");
  add("bye", bye && <p>{bye}</p>, "part", true);
  if (under.length) add("name", <p style={{ paddingTop: "11mm" }}>{under.join("\n")}</p>);
  else add("name", d.person.name.trim() && <p style={{ paddingTop: "12mm" }}><b>{d.person.name}</b></p>);
  return out;
}

function pieces(d: Doc, t: Template) {
  const p = d.person;
  const two = t.side !== "none";
  const contact = ([["phone", Phone], ["email", Mail], ["address", MapPin], ["link", p.link.includes("@") ? Globe : Link2]] as const).map(([k, Icon]) => ({ text: p[k].trim(), Icon: t.mark === "icon" ? Icon : null })).filter((x) => x.text);
  const line = (x: (typeof contact)[number]) => <>{x.Icon && <x.Icon className="cvx-mini" />}{x.text}</>;
  const inSide = two && t.head === "side";
  const who = (
    <>
      {d.kind === "biodata" && <p className="cvx-kind">{PRINT[d.lang].biodata}</p>}
      <h1>{p.name.trim() || " "}</h1>
      {p.headline.trim() && <p className="cvx-headline">{p.headline}</p>}
    </>
  );
  // eslint-disable-next-line @next/next/no-img-element
  const photo = p.photo && d.look.photo !== "none" && <img src={p.photo} alt="" className="cvx-photo" />;
  const letters = t.head === "initial" && !photo && initials(p.name);
  const head = inSide ? <header className="cvx-head" /> : (
    <header className="cvx-head" data-part="person">
      {letters && <span className="cvx-mono" aria-hidden>{letters}</span>}
      <div className="cvx-who">
        {who}
        {!two && contact.length > 0 && <p className="cvx-contact">{contact.map((x, i) => <span key={i}>{line(x)}</span>)}</p>}
      </div>
      {!two && photo}
    </header>
  );
  const side: Piece[] = [];
  const main: Piece[] = d.kind === "letter" ? letterPieces(d) : [];
  if (two && photo) side.push({ key: "photo", part: "person", node: photo });
  if (inSide) side.push({ key: "who", part: "person", node: <div className="cvx-whoside">{who}</div>, up: photo ? "entry" : undefined });
  if (two && contact.length) {
    side.push({ key: "contact", part: "person", node: heading(PRINT[d.lang].contact, t, "contact"), up: "part", keep: true });
    contact.forEach((x, i) => side.push({ key: `contact${i}`, part: "person", node: <p>{line(x)}</p>, up: i ? "line" : "near" }));
  }
  for (const s of shownSections(d)) {
    const narrow = two && SIDE_TYPES.has(s.type);
    (narrow ? side : main).push(...sectionPieces(s, d, t, narrow));
  }
  return { head, main, side };
}

const Pieces = ({ list, all, now, whole }: { list: Piece[]; all?: boolean; now?: string; whole?: boolean }) => (
  <>
    {list.map((b, i) => (
      <div key={b.key} className="cvx-b" data-item={b.item} data-up={b.up} data-part={b.part} data-now={now === b.part ? "" : undefined} data-first={!all && i === 0 ? "" : undefined} data-keep={whole ? undefined : b.keep}>
        {b.node}
      </div>
    ))}
  </>
);

/** The corners of the drawn borders: our own lines, for the top left; the others are the same turned over. */
const CORNER: Partial<Record<Border, string>> = {
  corner: "M1 46V15C1 7 7 1 15 1h31M6 40V18c0-7 5-12 12-12h22M6 28c9 0 12-4 12-10 0 6 4 10 10 10-6 0-10 4-10 10 0-6-3-10-12-10ZM28 6c0 6-3 9-7 11",
  leaf: "M2 60C2 28 28 2 60 2M10 33c-8-6-8-14-5-21 7 5 10 12 5 21ZM33 10c-6-8-14-8-21-5 5 7 12 10 21 5ZM20 22c-4-7-2-12 2-17 4 6 4 12-2 17ZM22 20c7 4 12 2 17-2-6-4-12-4-17 2ZM4 46c-4-5-3-9 0-13 4 4 4 9 0 13ZM46 4c5 4 9 3 13 0-4-4-9-4-13 0Z",
  flower: "M15 15a3.4 3.4 0 1 0 .1 0ZM15 12c-5-3-4-10 0-10s5 7 0 10ZM18 14c1-6 8-7 9-3s-4 6-9 3ZM19 18c6-1 10 5 7 8s-8-2-7-8ZM15 21c4 4 2 10-2 10s-3-7 2-10ZM12 18c-3 5-10 3-10-1s7-4 10 1ZM12 14c-6-1-7-8-3-9s6 4 3 9ZM27 25c8-9 20-6 33-20M25 27C16 35 19 47 5 60M40 17c0-6 5-9 10-8 0 6-4 9-10 8ZM17 40c-6 0-9 5-8 10 6 0 9-4 8-10ZM33 21c1 5 5 7 9 6-1-5-5-7-9-6ZM21 33c5 1 7 5 6 9-5-1-7-5-6-9Z",
  star: "M18 4l4 7 8-3-3 8 7 4-7 4 3 8-8-3-4 7-4-7-8 3 3-8-7-4 7-4-3-8 8 3ZM18 13a7 7 0 1 0 .1 0ZM36 1h27M36 5h20l3-4M1 36v27M5 36v20l-4 3M36 20h9l4-4 4 4-4 4-4-4M20 36v9l-4 4 4 4 4-4-4-4",
  kalka: "M7 42C1 27 11 8 30 6c12-1 17 8 12 15-4 6-13 5-14-1-1-4 3-6 5-4M12 38C9 27 16 14 29 11c7-1 10 4 8 8M7 42c3 7 11 8 15 3s0-12-6-11M48 5c4-3 9-3 13-1-3 4-8 5-13 1ZM5 50c-3 4-3 9-1 12 4-3 5-8 1-12ZM45 26a1.6 1.6 0 1 0 .1 0ZM26 47a1.6 1.6 0 1 0 .1 0ZM36 38a1.6 1.6 0 1 0 .1 0Z",
  deco: "M1 63V1h62M6 50V6h44M11 38V11h27M16 27V16h11M1 1l15 15M27 16h7M16 27v7M6 50h-5M50 6V1M38 11h6M11 38v6",
  wave: "M1 63V24C13 24 24 13 24 1h39M6 63V29C18 27 27 18 29 6h34M9 9a4 4 0 1 0 .1 0Z",
};
function Edge({ kind }: { kind: Border }) {
  const corner = CORNER[kind];
  return (
    <span className="cvx-edge" data-border={kind} aria-hidden>
      {corner && [0, 1, 2, 3].map((i) => <svg key={i} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d={corner} /></svg>)}
    </span>
  );
}

/** One page as it is on paper. Drawn again only when something on it changed. */
const Page = memo(function Page({ doc: d, t, parts, cut, no, total, live, now }: { doc: Doc; t: Template; parts: ReturnType<typeof pieces>; cut: Cut[number] | null; no: number; total: number; live?: boolean; now?: string }) {
  const p = marginOf(d.look, t);
  const pick = (list: Piece[], ids?: number[]) => (ids ? ids.map((i) => list[i]).filter(Boolean) : list);
  const { style, ...marks } = paper(d, t);
  const banded = no === 0 && BANDS.has(t.head);
  const digits = new Intl.NumberFormat(d.lang === "bn" ? "bn-BD" : "en-GB");
  const foot = d.look.foot === "all" || (d.look.foot === "auto" && total > 1);
  return (
    <article className={live ? "cvx cvx-page cvx-live" : "cvx cvx-page"} {...marks} style={{ ...style, paddingTop: banded ? 0 : `${p.top}mm`, paddingBottom: `${p.bottom}mm` }}>
      {t.border && <Edge kind={t.border} />}
      {no === 0 && parts.head}
      <div className="cvx-cols">
        {t.side !== "none" && <div className="cvx-side"><Pieces list={pick(parts.side, cut?.side)} now={now} /></div>}
        <div className="cvx-main"><Pieces list={pick(parts.main, cut?.main)} now={now} /></div>
      </div>
      {foot && <p className="cvx-foot"><span>{d.person.name}</span><span>{digits.format(no + 1)} / {digits.format(total)}</span></p>}
    </article>
  );
});

/** A small first page, as a picture of a template with the person's own words in it. */
export const FirstPage = memo(function FirstPage({ doc, template }: { doc: Doc; template: string }) {
  const d = { ...doc, look: { ...doc.look, template, color: "", font: "" as const, mark: "" as const, side: "" as const } };
  const t = lookOf(d);
  return <Page doc={d} t={t} parts={pieces(d, t)} cut={null} no={0} total={1} />;
});

/** The pages of a document, and the hidden copy that is measured (`ruler`, to be drawn once, anywhere). */
export function usePages(doc: Doc) {
  // Drawing and measuring wait for a pause in the typing, so a slow phone keeps up with the fingers.
  const [d, setD] = useState(doc);
  useEffect(() => {
    if (d === doc) return;
    const id = window.setTimeout(() => setD(doc), d.id === doc.id && d.look === doc.look ? 140 : 0);
    return () => window.clearTimeout(id);
  }, [doc, d]);
  const t = useMemo(() => lookOf(d), [d]);
  const parts = useMemo(() => pieces(d, t), [d, t]);
  const box = useRef<HTMLDivElement>(null);
  const [cut, setCut] = useState<{ for: string; doc: Doc | null; pages: Cut }>({ for: "", doc: null, pages: [{ main: [], side: [] }] });
  const [fonts, setFonts] = useState(0);
  const key = `${d.id}${t.id}${t.side}`;

  useEffect(() => {
    const again = () => setFonts((n) => n + 1);
    document.fonts?.addEventListener?.("loadingdone", again);
    return () => document.fonts?.removeEventListener?.("loadingdone", again);
  }, []);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const p = marginOf(d.look, t);
    const tall = (tallOf(d) - p.top - p.bottom) * MM;
    const head = el.querySelector<HTMLElement>(".cvx-head")!;
    const after = parseFloat(getComputedStyle(head).marginBottom);
    const first = tall - head.getBoundingClientRect().height - after + (BANDS.has(t.head) ? p.top * MM : 0);
    const col = (name: string): number[][] => {
      const blocks: Block[] = [...el.querySelectorAll<HTMLElement>(`.${name} > .cvx-b`)].map((b) => ({ height: b.getBoundingClientRect().height, above: parseFloat(getComputedStyle(b).paddingTop), keep: b.dataset.keep === "true" }));
      return paginate(blocks, first, tall);
    };
    const main = col("cvx-main");
    const side = col("cvx-side");
    const pages = Array.from({ length: Math.max(main.length, side.length) }, (_, i) => ({ main: main[i] ?? [], side: side[i] ?? [] }));
    setCut((old) => (old.doc === d && old.for === key && JSON.stringify(old.pages) === JSON.stringify(pages) ? old : { for: key, doc: d, pages }));
  }, [d, t, key, fonts]);

  const ruler = useMemo(() => {
    const { style, ...marks } = paper(d, t);
    return (
    <div aria-hidden inert style={{ position: "absolute", height: 0, width: 0, overflow: "hidden", visibility: "hidden" }}>
      <div ref={box} className="cvx" {...marks} style={{ ...style, width: "var(--w)" }}>
        {parts.head}
        <div className="cvx-cols" style={{ alignItems: "flex-start" }}>
          {t.side !== "none" && <div className="cvx-side"><Pieces list={parts.side} all /></div>}
          <div className="cvx-main"><Pieces list={parts.main} all /></div>
        </div>
      </div>
    </div>
    );
  }, [d, t, parts]);
  const ready = cut.for === key;
  return {
    count: cut.pages.length,
    /** The count is of this very document, not of the one a moment ago. */
    settled: cut.doc === doc,
    ruler,
    /** `live`: parts can be pressed; `now`: the part being written. */
    draw: (live?: boolean, now?: string) => (ready ? cut.pages : [cut.pages[0]]).map((c, i, all) => <Page key={i} doc={d} t={t} parts={parts} cut={ready ? c : null} no={i} total={all.length} live={live} now={now} />),
  };
}

/** Pages made as small as the room there is. */
export function Fit({ children, className, wide = 210 }: { children: ReactNode; className?: string; /** How wide a page is, in mm. */ wide?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current!;
    const size = () => setK(el.clientWidth / (wide * MM));
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);
    return () => ro.disconnect();
  }, [wide]);
  return (
    <div ref={ref} className={className}>
      {/* `zoom` keeps the layout box in step with what is seen, unlike a transform. */}
      <div style={{ zoom: k || 0.4, visibility: k ? undefined : "hidden", width: `${wide}mm` }}>{children}</div>
    </div>
  );
}
