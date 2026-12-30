"use client";

import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { Award, BookOpen, Briefcase, Contact, FileText, FlaskConical, FolderKanban, Globe, GraduationCap, Heart, HeartHandshake, House, Languages, Lightbulb, Link2, Mail, MapPin, Monitor, Phone, Quote, Star, Target, UserRound, Wrench } from "@/components/icons";
import { ink, over } from "@/lib/tools/cv/color";
import { levelOf, lines, shownSections, tagsOf, usedFact, usedItem, type Doc, type FontId, type Section, type SectionType } from "@/lib/tools/cv/model";
import { paginate, type Block } from "@/lib/tools/cv/pages";
import { marginOf, sheetOf } from "@/lib/tools/cv/paper";
import { newBottom, RATIO, type Deco, type FootPart, type Style } from "@/lib/tools/cv/style";
import { dress, lookOf, SIDE_TYPES, type Border, type Template } from "@/lib/tools/cv/templates";
import { headOf, PRINT } from "@/lib/tools/cv/words";

import "./sheet.css";

/*
 * The paper. A document becomes a list of blocks (a heading, an entry's first line, a point …); a hidden copy
 * at true size is measured, lib/tools/cv/pages.ts says which block stands on which page, and the pages are
 * drawn from that. The preview is those pages made smaller; the PDF is the same pages printed.
 */
type Up = "part" | "entry" | "near" | "line";
type Piece = { key: string; part: string; /** A line of a job or an exam; "first" is the one with its name. */ item?: "first" | "more"; up?: Up; keep?: boolean; node: ReactNode; /** What is its own: variables, letters, and marks for the CSS. */ style?: CSSProperties; marks?: Record<string, string | undefined>; /** In a box of its own; the first and the last of it. */ box?: string; open?: boolean; shut?: boolean };
type Cut = { main: number[]; side: number[] }[];

export const FONT: Record<FontId, string> = {
  hind: '"Hind Siliguri", sans-serif',
  tiro: '"CV Tiro", "Hind Siliguri", serif',
  serif: '"CV Serif", "Hind Siliguri", serif',
  baloo: '"CV Baloo", "Hind Siliguri", sans-serif',
  atma: '"CV Atma", "Hind Siliguri", sans-serif',
  mridul: '"CV Mridul", "Hind Siliguri", sans-serif',
  sumit: '"CV Sumit", "Hind Siliguri", sans-serif',
  bornomala: '"CV Bornomala", "Hind Siliguri", serif',
  december: '"CV December", "Hind Siliguri", sans-serif',
  galada: '"CV Galada", "Hind Siliguri", cursive',
  playfair: '"CV Playfair", "CV Serif", "Hind Siliguri", serif',
};
const MM = 96 / 25.4;
/** A hair less than the sheet, or a browser adds an empty page after each one. */
const tallOf = (d: Doc) => sheetOf(d.look).h - 0.1;

/** Heads that begin at the very edge of the sheet. */
const BANDS = new Set<Template["head"]>(["band", "banner", "arc"]);

const WHITE = "#ffffff";
const INK = "#18181b";
/** The page's own colours, every one of them readable on its paper. */
function colours(d: Doc, t: Template) {
  const back = d.look.back || WHITE;
  return { c: d.look.color || t.color, back, text: d.look.text || (back === WHITE ? INK : over(back)) };
}
const gapOf = (d: Doc, t: Template) => (d.look.gap / 100) * (t.dense ? 0.7 : 1);

/** What one section changes, as variables on each of its blocks. */
function ownLook(st: Style, d: Doc, t: Template, narrow: boolean): Pick<Piece, "style" | "marks"> {
  const page = colours(d, t);
  const solid = narrow && t.fill === "solid";
  const style: Record<string, string | number> = {};
  if (st.color || st.text || st.back) {
    const back = st.back || (solid ? page.c : page.back);
    const c = st.color || (solid && !st.back ? over(page.c) : page.c);
    const text = st.text || (st.back || solid ? over(back) : page.text);
    Object.assign(style, { "--c": c, "--on": over(c), "--ink": ink(c, back), "--paper": back, "--text": text, color: text });
  }
  if (st.gap !== 100) style["--gap"] = (gapOf(d, t) * st.gap) / 100;
  if (st.font) style.fontFamily = FONT[st.font];
  if (st.size !== 100) style.fontSize = `${st.size / 100}em`;
  if (st.line !== 100) style.lineHeight = (1.5 * d.look.line * st.line) / 10000;
  if (st.align) style.textAlign = st.align;
  return { style: style as CSSProperties, marks: { "data-own": st.color || st.text || st.back ? "" : undefined, "data-back": st.back ? "" : undefined, "data-align": st.align || undefined } };
}

function paper(d: Doc, t: Template) {
  const p = marginOf(d.look, t);
  const { w } = sheetOf(d.look);
  const { c, back, text } = colours(d, t);
  const style = { "--w": `${w}mm`, "--h": `${tallOf(d)}mm`, "--col": `${Math.round((58 * w * d.look.col) / 2100) / 10}mm`, "--ml": `${p.left}mm`, "--mr": `${p.right}mm`, "--photo": d.look.photoSize / 100, "--tall": RATIO[d.look.ratio], "--c": c, "--ink": ink(c, back), "--on": over(c), "--paper": back, "--text": text, "--gap": gapOf(d, t), lineHeight: d.look.line === 100 ? undefined : (1.5 * d.look.line) / 100, textAlign: d.look.align || undefined, fontFamily: FONT[d.look.font || t.font || "hind"], fontSize: `${((t.dense ? 9.7 : t.head === "none" ? 12 : 10.5) * d.look.size) / 100}pt` } as CSSProperties;
  return { style, "data-side": t.side, "data-head": t.head, "data-mark": t.mark, "data-photo": d.look.photo === "auto" && t.round ? "circle" : d.look.photo, "data-fill": t.side === "none" ? undefined : (t.fill ?? "tint"), "data-flow": t.hang ? "hang" : undefined, "data-lined": t.lined ? "" : undefined, lang: d.lang };
}

const ICON: Partial<Record<SectionType, typeof Star>> = {
  objective: Target, education: GraduationCap, experience: Briefcase, projects: FolderKanban, training: BookOpen, publications: FileText, research: FlaskConical, awards: Award, volunteer: HeartHandshake, skills: Wrench,
  computer: Monitor, languages: Languages, interests: Lightbulb, personal: UserRound, references: Quote, family: House, profession: Briefcase, partner: Heart, contact: Contact,
};
const heading = (title: string, t: Template, type?: SectionType) => {
  const Icon = t.mark === "icon" && ((type && ICON[type]) || Star);
  return <h2 data-mark={t.mark}>{Icon && <span className="cvx-ico"><Icon /></span>}<span>{title}</span></h2>;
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

const inkOf = (d: Doc, back = d.look.back) => d.person.sign && (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={d.person.sign} alt="" className="cvx-ink" data-light={(back && over(back) === WHITE) || undefined} style={{ "--sg": d.look.sign.size / 100 } as CSSProperties} />
);

/** The page's way of drawing with what this section has of its own. */
function sectionPieces(s: Section, d: Doc, page: Template, narrow: boolean): Piece[] {
  const st = s.style;
  const t: Template = st ? { ...page, mark: st.mark || page.mark, list: st.list ? (st.list === "plain" ? undefined : st.list) : page.list, tags: st.tags ? (st.tags === "plain" ? undefined : st.tags) : page.tags } : page;
  const box = st && (st.box || (st.back ? "fill" : ""));
  const out = plainPieces(s, d, t, narrow);
  const own = st && ownLook(st, d, page, narrow);
  return out.map((p, i) => ({
    ...p, style: own?.style, box: box || undefined, open: !!box && i === 0, shut: !!box && i === out.length - 1,
    marks: { ...own?.marks, "data-list": box || narrow || !p.item ? undefined : t.list, "data-hang": t.hang && !box ? "" : undefined, "data-fresh": st?.fresh && i === 0 ? "" : undefined },
  }));
}

function plainPieces(s: Section, d: Doc, t: Template, narrow: boolean): Piece[] {
  const P = PRINT[d.lang];
  const out: Piece[] = [];
  const add = (key: string, node: ReactNode, up?: Up, keep?: boolean, item?: Piece["item"]) => out.push({ key: `${s.id}-${key}`, part: s.id, node, up, keep, item });
  if (s.kind === "sign") {
    add("sign", <><p>{s.text.trim() || P.declare}</p><p className="cvx-sign" data-at={d.look.sign.side} data-bare={d.look.sign.line ? undefined : ""}>{inkOf(d, s.style?.back || d.look.back)}<span>{d.look.sign.label.trim() || P.sign}</span></p></>, "part");
    return out;
  }
  const title = headOf(s, d.lang);
  if (title) add("h", heading(title, t, s.type), "part", true);
  const first: Up = title ? "near" : "part";
  if (s.kind === "text") paragraphs(s.text).forEach((x, i) => add(`p${i}`, <p>{x}</p>, i ? "line" : first));
  if (s.kind === "tags") {
    const tags = tagsOf(s.text);
    if (t.tags === "chips") add("t", <p className="cvx-chips">{tags.map((x, i) => <span key={i}>{x}</span>)}</p>, first);
    else if (t.tags === "bars") tags.map(levelOf).forEach((x, i) => add(`t${i}`, x.level === null ? <p className="cvx-point">{x.name}</p> : <div className="cvx-level"><p>{x.name}</p><i style={{ "--lv": `${Math.round(x.level * 100)}%` } as CSSProperties} /></div>, i ? "line" : first));
    else if (t.tags === "cols" && !narrow) add("t", <div className="cvx-two">{tags.map((x, i) => <p key={i} className="cvx-point">{x}</p>)}</div>, first);
    else if (narrow) tags.forEach((x, i) => add(`t${i}`, <p className="cvx-point">{x}</p>, i ? "line" : first));
    else add("t", <p>{tags.join(", ")}</p>, first);
  }
  if (s.kind === "facts") s.facts.filter(usedFact).forEach((f, i) => add(`f${i}`, <dl className="cvx-fact"><dt>{f.label}</dt><dd>{f.value}</dd></dl>, i ? "line" : first));
  if (s.kind === "items") {
    const items = s.items.filter(usedItem);
    if (t.table && s.type === "education" && !narrow) {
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
  const signed = inkOf(d);
  const down = { paddingTop: signed ? 0 : "11mm" };
  if (under.length) add("name", <>{signed}<p style={down}>{under.join("\n")}</p></>);
  else add("name", (signed || d.person.name.trim()) && <>{signed}<p style={down}><b>{d.person.name}</b></p></>);
  return out;
}

function pieces(d: Doc, t: Template) {
  const p = d.person;
  const two = t.side !== "none";
  const top = d.look.top;
  const icons = top.icons ? top.icons === "on" : t.mark === "icon";
  const contact = ([["phone", Phone], ["email", Mail], ["address", MapPin], ["link", p.link.includes("@") ? Globe : Link2]] as const).map(([k, Icon]) => ({ text: p[k].trim(), Icon: icons ? Icon : null })).filter((x) => x.text);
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
  const photo = p.photo && d.look.photo !== "none" && <img src={p.photo} alt="" className="cvx-photo" style={d.look.ring ? { border: `${d.look.ring / 10}mm solid ${d.look.ringColor || "var(--c)"}` } : undefined} />;
  const letters = t.head === "initial" && !photo && initials(p.name);
  const band = BANDS.has(t.head);
  const back = top.back && (band ? { "--c": top.back, "--on": top.text || over(top.back) } : { "--paper": top.back, "--ink": ink(d.look.color || t.color, top.back), "--text": top.text || over(top.back) });
  const look = {
    ...(!top.back && top.text && { "--text": top.text, ...(band && { "--on": top.text }) }), ...(back || {}), ...(top.nameColor && { "--name": top.nameColor }), ...(top.name !== 100 && { "--nm": top.name / 100 }),
    ...(top.font && { fontFamily: FONT[top.font] }), ...(top.align && { "--al": top.align, textAlign: top.align }),
  } as CSSProperties;
  const marks = { "data-align": top.align || undefined };
  const head = inSide ? <header className="cvx-head" /> : (
    <header className="cvx-head" data-part="person" style={look} {...marks} data-photo-at={top.photo || undefined} data-back={top.back && !band ? "" : undefined}>
      {letters && <span className="cvx-mono" aria-hidden>{letters}</span>}
      <div className="cvx-who">
        {who}
        {!two && contact.length > 0 && <p className="cvx-contact" data-lay={top.contact || undefined}>{contact.map((x, i) => <span key={i}>{line(x)}</span>)}</p>}
      </div>
      {!two && photo}
    </header>
  );
  const side: Piece[] = [];
  const main: Piece[] = d.kind === "letter" ? letterPieces(d) : [];
  if (two && photo) side.push({ key: "photo", part: "person", node: photo, marks });
  if (inSide) side.push({ key: "who", part: "person", node: <div className="cvx-whoside">{who}</div>, style: look, marks, up: photo ? "entry" : undefined });
  if (two && contact.length) {
    side.push({ key: "contact", part: "person", node: heading(PRINT[d.lang].contact, t, "contact"), up: "part", keep: true });
    contact.forEach((x, i) => side.push({ key: `contact${i}`, part: "person", node: <p>{line(x)}</p>, up: i ? "line" : "near" }));
  }
  for (const s of shownSections(d)) {
    const narrow = two && (s.style?.where ? s.style.where === "side" : SIDE_TYPES.has(s.type));
    (narrow ? side : main).push(...sectionPieces(s, d, t, narrow));
  }
  return { head, main, side };
}

const Pieces = ({ list, all, now, whole }: { list: Piece[]; all?: boolean; now?: string; whole?: boolean }) => (
  <>
    {list.map((b, i) => (
      <div key={b.key} className="cvx-b" data-item={b.item} data-up={b.up} data-part={b.part} data-now={now === b.part ? "" : undefined} data-first={!all && i === 0 ? "" : undefined} data-keep={whole ? undefined : b.keep} {...b.marks} data-box={b.box} data-open={b.open ? "" : undefined} data-shut={b.shut ? "" : undefined} style={b.style}>
        {b.box ? <div className="cvx-in">{b.node}</div> : b.node}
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

/** Quiet drawings behind the words, in the page's own colour. Lines and circles, so they print sharp. */
function Behind({ kind, id }: { kind: Exclude<Deco, "none">; id: string }) {
  const tile = { dots: [6, <circle key="a" cx="3" cy="3" r="0.45" fill="currentColor" />], grid: [8, <path key="a" d="M8 0H0V8" fill="none" stroke="currentColor" strokeWidth="0.25" />], lines: [8, <path key="a" d="M0 7.8H8" stroke="currentColor" strokeWidth="0.25" />], stripes: [9, <path key="a" d="M-1 1L1-1M0 9L9 0M8 10L10 8" stroke="currentColor" strokeWidth="0.35" />], waves: [16, <path key="a" d="M0 4Q4 0 8 4T16 4M0 12Q4 8 8 12T16 12" fill="none" stroke="currentColor" strokeWidth="0.3" />] } as const;
  if (kind === "rings" || kind === "blobs")
    return (
      <svg className="cvx-deco" aria-hidden viewBox="0 0 210 297" preserveAspectRatio="none">
        {kind === "rings" ? (
          <g fill="none" stroke="currentColor" strokeWidth="0.5">{[18, 28, 38, 48].map((r) => <circle key={r} cx="210" cy="0" r={r} />)}{[18, 28, 38, 48].map((r) => <circle key={`b${r}`} cx="0" cy="297" r={r} />)}</g>
        ) : (
          <g style={{ fill: "color-mix(in srgb, var(--c) 7%, var(--paper))" }}><path d="M210 0V62C186 66 176 44 160 38S128 14 134 0Z" /><path d="M0 297V238C22 232 34 252 52 258S84 280 78 297Z" /></g>
        )}
      </svg>
    );
  const [size, node] = tile[kind];
  return (
    <svg className="cvx-deco" aria-hidden width="100%" height="100%">
      <defs><pattern id={id} width={`${size}mm`} height={`${size}mm`} patternUnits="userSpaceOnUse" viewBox={`0 0 ${size} ${size}`}>{node}</pattern></defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** One page as it is on paper. Drawn again only when something on it changed. */
const Page = memo(function Page({ doc: d, t, parts, cut, no, total, live, now }: { doc: Doc; t: Template; parts: ReturnType<typeof pieces>; cut: Cut[number] | null; no: number; total: number; live?: boolean; now?: string }) {
  const p = marginOf(d.look, t);
  const pick = (list: Piece[], ids?: number[]) => (ids ? ids.map((i) => list[i]).filter(Boolean) : list);
  const { style, ...marks } = paper(d, t);
  const banded = no === 0 && BANDS.has(t.head);
  const digits = new Intl.NumberFormat(d.lang === "bn" ? "bn-BD" : "en-GB");
  // The corners of a drawn border are taken: only the number, in the middle, unless the person says otherwise.
  const usual = JSON.stringify(d.look.bottom) === JSON.stringify(newBottom());
  const b = t.border && usual ? { ...d.look.bottom, left: "none" as const, middle: "pages" as const, right: "none" as const } : d.look.bottom;
  const say: Record<FootPart, string> = { none: "", name: d.person.name, page: digits.format(no + 1), pages: `${digits.format(no + 1)} / ${digits.format(total)}`, phone: d.person.phone, email: d.person.email, own: b.text };
  const deco = useId();
  const foot = d.look.foot === "all" || (d.look.foot === "auto" && total > 1);
  return (
    <article className={live ? "cvx cvx-page cvx-live" : "cvx cvx-page"} {...marks} style={{ ...style, paddingTop: banded ? 0 : `${p.top}mm`, paddingBottom: `${p.bottom}mm` }}>
      {d.look.deco !== "none" && <Behind kind={d.look.deco} id={deco} />}
      {t.border && <Edge kind={t.border} />}
      {no === 0 && parts.head}
      <div className="cvx-cols">
        {t.side !== "none" && <div className="cvx-side"><Pieces list={pick(parts.side, cut?.side)} now={now} /></div>}
        <div className="cvx-main"><Pieces list={pick(parts.main, cut?.main)} now={now} /></div>
      </div>
      {foot && <p className="cvx-foot" data-part="foot" data-now={now === "foot" ? "" : undefined} data-line={b.line ? "" : undefined} style={{ color: b.color || undefined, fontSize: b.size === 100 ? undefined : `${(0.8 * b.size) / 100}em` }}><span>{say[b.left]}</span><span>{say[b.middle]}</span><span>{say[b.right]}</span></p>}
    </article>
  );
});

/** A small first page, as a picture of a template with the person's own words in it. */
export const FirstPage = memo(function FirstPage({ doc, template }: { doc: Doc; template: string }) {
  const d = { ...doc, look: dress(doc.look, template) };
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
    // Not drawn (printing, a hidden tab of the browser): there is nothing to measure.
    if (!el.clientWidth) return;
    const p = marginOf(d.look, t);
    const tall = (tallOf(d) - p.top - p.bottom) * MM;
    const head = el.querySelector<HTMLElement>(".cvx-head")!;
    const after = parseFloat(getComputedStyle(head).marginBottom);
    const first = tall - head.getBoundingClientRect().height - after + (BANDS.has(t.head) ? p.top * MM : 0);
    const col = (name: string): number[][] => {
      const blocks: Block[] = [...el.querySelectorAll<HTMLElement>(`.${name} > .cvx-b`)].map((b) => ({ fresh: b.dataset.fresh === "", height: b.getBoundingClientRect().height, above: parseFloat(getComputedStyle(b.dataset.box && b.dataset.open !== "" ? b.firstElementChild! : b).paddingTop), keep: b.dataset.keep === "true" }));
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
