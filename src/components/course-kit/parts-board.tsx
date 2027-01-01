"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { BadgeCheck, Camera, Check, Code2, Database, ListTree, Minus, Plus, Sparkles, Table2, Trash2 } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { handOver } from "@/lib/browser/draft";
import { keepPhotos, readPhotos } from "@/lib/browser/page-photos";
import type { PaperMark } from "@/lib/db/schema";
import { askedIn, packAnswers, ticked, unpackAnswers, type PartAnswer, type PartsAsked, type PartsPaper, type PartsResult, type PartTask, type PartTool } from "@/lib/course-kit/parts-set";
import { boardLabel } from "@/lib/exam/boards";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { PARTS_TEXT } from "@/lib/i18n/parts";
import { circuitExpr } from "@/lib/ict/logic";
import { compressImage } from "@/lib/upload-client";
import { cn, href } from "@/lib/utils";

import { BenchPlain } from "./bench";
import { IctMarkdown, M } from "./maths";

/*
 * A question in written parts (lib/course-kit/parts-set.ts) in the exam hall: the stem, and under it each part with what it is best
 * answered with. Code, tables and circuits are the course's own labs, without their ready examples.
 */
const wait = () => <div className="h-56 animate-pulse rounded-2xl bg-muted" />;
const CodeRunner = dynamic(() => import("@/components/ict/code-runner").then((m) => m.CodeRunner), { ssr: false, loading: wait });
const WebLab = dynamic(() => import("@/components/ict/labs/web-lab").then((m) => m.WebLab), { ssr: false, loading: wait });
const SqlLab = dynamic(() => import("@/components/ict/labs/sql-lab").then((m) => m.SqlLab), { ssr: false, loading: wait });
const CircuitLab = dynamic(() => import("@/components/ict/labs/circuit-lab").then((m) => m.CircuitLab), { ssr: false, loading: wait });

const ICON = { c: Code2, html: Code2, sql: Database, table: Table2, circuit: ListTree };
const prose = "prose-nd max-w-none text-[15px] leading-relaxed [&>*+p]:mt-2.5! [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_:is(td,th)]:min-w-0! [&_:is(td,th)]:px-2.5!";
const small = "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border px-3.5 text-sm font-semibold transition active:scale-95 [&_svg]:size-4";

export function Stem({ paper, locale }: { paper: PartsPaper; locale: Locale }) {
  const t = PARTS_TEXT[locale];
  return (
    <div className="rounded-2xl bg-muted/50 p-4">
      <p className="mb-1 flex flex-wrap items-center gap-2 text-sm font-bold text-muted-foreground">
        {t.stem}
        {paper.board && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">
            <BadgeCheck className="size-3.5" /> {boardLabel(paper.board.name, locale)} {String(paper.board.year).replace(/\d/g, (d) => formatNumber(Number(d), locale))}
          </span>
        )}
      </p>
      <IctMarkdown className={prose}>{paper.stem}</IctMarkdown>
    </div>
  );
}

const Ask = ({ task, locale }: { task: PartTask; locale: Locale }) => (
  <p className="flex gap-2.5 text-[16px] leading-relaxed">
    <b className="shrink-0">{task.label}.</b>
    <span className="min-w-0 flex-1 font-semibold"><M>{task.q}</M></span>
    <b className="shrink-0 tabular-nums">{formatNumber(task.marks, locale)}</b>
  </p>
);

type Fields = { paper: PartsPaper; asked?: PartsAsked; given: string[]; onGiven: (given: string[]) => void; /** Names the learner's photos. */ name: string; locale: Locale };
export function PartsFields({ paper, asked, given, onGiven, name, locale }: Fields) {
  const t = PARTS_TEXT[locale];
  const list = useMemo(() => unpackAnswers(given, paper.tasks.length), [given, paper.tasks.length]);
  const [big, setBig] = useState(false);
  // Code boxes report what is in them after they are drawn: always onto the newest answers.
  const now = useRef(list);
  useEffect(() => {
    now.current = list;
  }, [list]);
  const change = (i: number, a: Partial<PartAnswer>) => {
    const next = now.current.map((x, k) => (k === i ? { ...x, ...a } : x));
    const packed = packAnswers(next);
    setBig(!packed);
    if (!packed) return;
    now.current = next;
    onGiven(packed);
  };
  return (
    <div className="flex flex-col gap-5">
      <Stem paper={paper} locale={locale} />
      {big && <p role="alert" className="rounded-2xl bg-warning-soft px-4 py-3 text-[15px]">{t.full}</p>}
      {paper.tasks.map((task, i) => askedIn(asked, i) && <PartAnswerBox key={i} task={task} answer={list[i]} onChange={(a) => change(i, a)} name={`${name}.${i}`} locale={locale} />)}
    </div>
  );
}

function PartAnswerBox({ task, answer: a, onChange, name, locale }: { task: PartTask; answer: PartAnswer; onChange: (a: Partial<PartAnswer>) => void; name: string; locale: Locale }) {
  const t = PARTS_TEXT[locale];
  const has = (x: PartTool) => (x === "table" ? !!a.g : x === "circuit" ? !!a.w : a.c !== undefined && a.lang === x);
  const [open, setOpen] = useState<PartTool[]>(() => (task.tools ?? []).filter((x, i) => i === 0 || has(x)));
  // A line or two of words needs nothing else.
  const tools = [...new Set<PartTool>([...(task.tools ?? []), ...(task.marks > 2 || a.g ? (["table"] as const) : [])])];
  const code = open.find((x): x is "c" | "html" | "sql" => x === "c" || x === "html" || x === "sql");
  const written = !code || !!a.t;
  const [text, setText] = useState(written);
  const toggle = (x: PartTool) => setOpen((o) => (o.includes(x) ? o.filter((y) => y !== x) : [...o, x]));
  return (
    <div data-part={task.label} className="border-t border-border pt-4">
      <Ask task={task} locale={locale} />
      <div className="mt-3 flex flex-col gap-3">
        {code && <CodeAnswer key={code} lang={code} code={a.lang === code ? (a.c ?? "") : ""} onCode={(c) => onChange({ c, lang: code })} locale={locale} />}
        {open.includes("circuit") && (
          <BenchPlain.Provider value>
            <CircuitLab locale={locale} value={a.w} onChange={(w) => onChange({ w })} />
          </BenchPlain.Provider>
        )}
        {(text || a.t) && (
          <textarea
            value={a.t ?? ""}
            onChange={(e) => onChange({ t: e.target.value })}
            rows={task.marks > 2 ? 7 : task.marks + 1}
            maxLength={5000}
            aria-label={`${task.label}. ${t.write}`}
            placeholder={t.write}
            className="block w-full resize-y rounded-2xl border border-border bg-background px-4 py-3 text-[16px] leading-relaxed outline-none transition [field-sizing:content] focus:border-foreground/50"
          />
        )}
        {open.includes("table") && <GridAnswer grid={a.g} onGrid={(g) => onChange({ g })} locale={locale} />}
        <Photos name={name} count={a.p ?? 0} onCount={(p) => onChange({ p })} locale={locale}>
          {code && !text && !a.t && <button type="button" onClick={() => setText(true)} className={small}><Plus /> {t.write}</button>}
          {tools.map((x) => {
            const Icon = ICON[x];
            return <button key={x} type="button" aria-pressed={open.includes(x)} onClick={() => toggle(x)} className={cn(small, open.includes(x) && "border-foreground bg-foreground text-background")}><Icon /> {t.tools[x]}</button>;
          })}
          <button type="button" aria-pressed={!!a.n} onClick={() => onChange({ n: a.n ? undefined : 1 })} className={cn(small, a.n && "border-success bg-success-soft text-success")}>{a.n ? <Check /> : null} {t.paper}</button>
        </Photos>
      </div>
    </div>
  );
}

function CodeAnswer({ lang, code, onCode, locale }: { lang: "c" | "html" | "sql"; code: string; onCode: (code: string) => void; locale: Locale }) {
  const [L, setL] = useState<IctLabels | null>(null);
  // What was written when the box opened: from here on the box itself knows.
  const [first] = useState(code);
  useEffect(() => {
    let on = true;
    void import("@/lib/i18n/ict").then((m) => on && setL(locale === "bn" ? m.ictBn : m.ictEn));
    return () => {
      on = false;
    };
  }, [locale]);
  if (!L) return wait();
  return (
    <BenchPlain.Provider value>
      {lang === "c" ? (
        <CodeRunner locale={locale} L={L} lang="c" initial={first} onCode={onCode} saveable={false} tutor={false} minHeight={200} />
      ) : lang === "html" ? (
        <WebLab locale={locale} L={L} html={first} css="" js="" compact onChange={(p) => onCode(p.html + (p.css.trim() ? `\n<style>\n${p.css}\n</style>` : ""))} />
      ) : (
        <SqlLab locale={locale} L={L} sql={first} onSql={onCode} />
      )}
    </BenchPlain.Provider>
  );
}

/** Every row of inputs, 0 0 to 1 1 (1), with empty places for the outputs. */
const truth = (names: string[], out: string) => [[...names, out], ...Array.from({ length: 2 ** names.length }, (_, r) => [...names.map((_, i) => String((r >> (names.length - 1 - i)) & 1)), ""])];
function GridAnswer({ grid, onGrid, locale }: { grid?: string[][]; onGrid: (g: string[][] | undefined) => void; locale: Locale }) {
  const t = PARTS_TEXT[locale].grid;
  const n = (x: number) => formatNumber(x, locale);
  if (!grid)
    return (
      <div className="flex flex-wrap gap-2 rounded-2xl border border-dashed border-border p-3">
        <button type="button" onClick={() => onGrid(truth(["A", "B"], t.out))} className={small}>{t.truth} (A, B)</button>
        <button type="button" onClick={() => onGrid(truth(["A", "B", "C"], t.out))} className={small}>{t.truth} (A, B, C)</button>
        <button type="button" onClick={() => onGrid([[t.div, t.quo, t.rem], ...Array.from({ length: 4 }, () => ["", "", ""])])} className={small}>{t.steps}</button>
        <button type="button" onClick={() => onGrid(Array.from({ length: 4 }, () => ["", "", ""]))} className={small}>{t.blank}</button>
      </div>
    );
  const wide = grid[0].length;
  const set = (r: number, c: number, v: string) => onGrid(grid.map((row, i) => (i === r ? row.map((x, k) => (k === c ? v : x)) : row)));
  const step = (label: string, less: () => void, more: () => void, canLess: boolean, canMore: boolean) => (
    <span className="inline-flex items-center rounded-full border border-border text-sm font-semibold">
      <button type="button" aria-label={t.less.replace("{x}", label)} disabled={!canLess} onClick={less} className="grid size-10 place-items-center disabled:opacity-30"><Minus className="size-4" /></button>
      {label}
      <button type="button" aria-label={t.add.replace("{x}", label)} disabled={!canMore} onClick={more} className="grid size-10 place-items-center disabled:opacity-30"><Plus className="size-4" /></button>
    </span>
  );
  return (
    <div data-grid>
      <div className="nd-scroll-thin overflow-x-auto rounded-2xl border border-border">
        <table className="w-full border-collapse text-center font-mono text-[15px]">
          <tbody>
            {grid.map((row, r) => (
              <tr key={r} className={cn(r === 0 && "bg-muted font-bold")}>
                {row.map((x, c) => (
                  <td key={c} className="border-b border-r border-border p-0 last:border-r-0">
                    <input value={x} maxLength={80} onChange={(e) => set(r, c, e.target.value)} aria-label={t.cell.replace("{r}", n(r + 1)).replace("{c}", n(c + 1))} className="h-11 w-full min-w-16 bg-transparent px-2 text-center text-base outline-none focus:bg-info-soft" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {step(t.row, () => onGrid(grid.slice(0, -1)), () => onGrid([...grid, grid[0].map(() => "")]), grid.length > 2, grid.length < 34)}
        {step(t.col, () => onGrid(grid.map((r) => r.slice(0, -1))), () => onGrid(grid.map((r) => [...r, ""])), wide > 1, wide < 10)}
        <button type="button" onClick={() => onGrid(undefined)} className={cn(small, "text-muted-foreground")}><Trash2 /> {t.clear}</button>
      </div>
    </div>
  );
}

/** The pictures kept under a name on this device, as addresses an <img> can show. */
function usePhotos(name: string, count: number) {
  const [list, setList] = useState<{ blob: Blob; url: string }[] | null>(null);
  const urls = useRef<string[]>([]);
  const show = (blobs: Blob[]) => {
    const made = blobs.map((blob) => ({ blob, url: URL.createObjectURL(blob) }));
    urls.current.push(...made.map((m) => m.url));
    setList(made);
  };
  useEffect(() => {
    let on = true;
    if (count) void readPhotos(name).then((b) => on && show(b));
    return () => {
      on = false;
    };
    // Read once: after that the list on the screen is the newest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  return { list, show };
}

/** Photos of a written page, and the buttons of every way to answer in one row. */
function Photos({ name, count, onCount, locale, children }: { children: ReactNode; name: string; count: number; onCount: (n: number) => void; locale: Locale }) {
  const t = PARTS_TEXT[locale];
  const { list, show } = usePhotos(name, count);
  const [bad, setBad] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const have = list ?? [];
  const keep = async (blobs: Blob[]) => {
    if (!(await keepPhotos(name, blobs))) return setBad(true);
    show(blobs);
    onCount(blobs.length);
  };
  const add = async (files: FileList | null) => {
    setBad(false);
    const made = await Promise.all([...(files ?? [])].slice(0, 4).map((f) => compressImage(f, 1600, 0.8).then((x) => x.file as Blob, () => null)));
    const good = made.filter((x): x is Blob => !!x && x.type.startsWith("image/"));
    if (good.length < made.length) setBad(true);
    if (good.length) await keep([...have.map((x) => x.blob), ...good].slice(0, 4));
  };
  const drop = async (i: number) => {
    if (await confirmNow({ title: t.photoDrop, text: t.photoDropText, confirmLabel: t.drop, icon: <Trash2 className="size-5" /> }, locale)) await keep(have.filter((_, k) => k !== i).map((x) => x.blob));
  };
  return (
    <div>
      {count > 0 && !list?.length && list !== null && <p className="mb-2 text-sm text-muted-foreground">{t.photoGone}</p>}
      {have.length > 0 && <div className="mb-3 flex flex-wrap items-center gap-3">
        {have.map((x, i) => (
          <span key={x.url} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.url} alt={t.photoAlt.replace("{n}", formatNumber(i + 1, locale))} className="h-24 w-20 rounded-xl border border-border object-cover" />
            <button type="button" aria-label={`${t.photoAlt.replace("{n}", formatNumber(i + 1, locale))}: ${t.drop}`} onClick={() => void drop(i)} className="absolute -right-2 -top-2 grid size-8 place-items-center rounded-full border border-border bg-card"><Trash2 className="size-4" /></button>
          </span>
        ))}
      </div>}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.toolHint}>
        {have.length < 4 && <button type="button" onClick={() => input.current?.click()} className={small}><Camera /> {t.photo}</button>}
        {children}
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => (void add(e.target.files), (e.target.value = ""))} />
      </div>
      {have.length > 0 && <p className="mt-1.5 text-[13px] text-muted-foreground">{t.photoNote}</p>}
      {bad && <p role="alert" className="mt-1.5 text-sm text-danger">{t.photoBad}</p>}
    </div>
  );
}

function PhotosShown({ name, count, locale }: { name: string; count: number; locale: Locale }) {
  const t = PARTS_TEXT[locale];
  const { list } = usePhotos(name, count);
  if (!list) return null;
  if (!list.length) return <p className="mt-2 text-sm text-muted-foreground">{t.photoGone}</p>;
  return (
    <div className="mt-2 grid gap-2 sm:grid-cols-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {list.map((x, i) => <img key={x.url} src={x.url} alt={t.photoAlt.replace("{n}", formatNumber(i + 1, locale))} className="w-full rounded-2xl border border-border" />)}
    </div>
  );
}

const FENCE = { c: "c", html: "html", sql: "sql" };
/** An answer as text: shown in the result, and what Disha reads. */
function asText(a: PartAnswer): string {
  const cell = (x: string) => x.replace(/\|/g, "/").trim() || " ";
  const grid = a.g && [a.g[0], a.g[0].map(() => "---"), ...a.g.slice(1)].map((r) => `| ${r.map(cell).join(" | ")} |`).join("\n");
  const wires = a.w?.nodes.flatMap((n) => (n.type === "out" ? [`${n.label} = ${circuitExpr(a.w!, n.id) ?? "?"}`] : [])).join("\n");
  return [a.c?.trim() && `\`\`\`${FENCE[a.lang ?? "c"]}\n${a.c.trim().replace(/```/g, "")}\n\`\`\``, wires && `\`\`\`\n${wires}\n\`\`\``, a.t?.trim(), grid].filter(Boolean).join("\n\n");
}

type Shown = { paper: PartsPaper; asked?: PartsAsked; res: PartsResult; given: string[]; mark?: PaperMark; name: string; /** Keeps the ticked points. Missing: the result is only shown (a printed page). */ onTicks?: (ticks: string[], marks: number) => void; locale: Locale };
/** After handing in: each part with the learner's answer, the model and the points to tick. */
export function PartsResultView({ paper, asked, res, given, mark, name, onTicks, locale }: Shown) {
  const t = PARTS_TEXT[locale];
  const n = (x: number) => formatNumber(x, locale);
  const list = unpackAnswers(given, paper.tasks.length);
  const [ticks, setTicks] = useState(mark?.ticks ?? []);
  const full = paper.tasks.reduce((s, x, i) => s + (askedIn(asked, i) ? x.marks : 0), 0);
  const toggle = (id: string) => {
    const next = ticks.includes(id) ? ticks.filter((x) => x !== id) : [...ticks, id];
    setTicks(next);
    onTicks?.(next, ticked(res.parts, next, asked));
  };
  const texts = list.map(asText);
  const wrote = texts.some(Boolean);
  return (
    <div className="flex flex-col gap-4" data-parts-result>
      <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5"><Stem paper={paper} locale={locale} /></section>
      {paper.tasks.map((task, i) => {
        if (!askedIn(asked, i)) return null;
        const a = list[i];
        const { model, points } = res.parts[i];
        const Row = onTicks ? "button" : "div";
        const got = points.reduce((s, p, k) => s + (ticks.includes(`${i}.${k}`) ? p.m : 0), 0);
        return (
          <section key={i} data-part={task.label} className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
            <Ask task={task} locale={locale} />
            <h3 className="mt-4 text-sm font-bold text-muted-foreground">{t.mine}</h3>
            {texts[i] ? <IctMarkdown className={cn(prose, "mt-1 [overflow-wrap:anywhere]")}>{texts[i]}</IctMarkdown> : !a.p && <p className="mt-1 text-[15px]">{a.n ? t.paperDone : t.none}</p>}
            {!!a.p && <PhotosShown name={`${name}.${i}`} count={a.p} locale={locale} />}
            <h3 className="mt-4 text-sm font-bold text-muted-foreground">{t.model}</h3>
            <div className="mt-1.5 rounded-2xl bg-success-soft/60 p-3.5"><IctMarkdown className={prose}>{model}</IctMarkdown></div>
            <div className="mt-4 flex items-baseline justify-between gap-3"><h3 className="text-sm font-bold text-muted-foreground">{t.points}</h3><span className="font-bold tabular-nums">{n(got)}/{n(task.marks)}</span></div>
            <ul className="mt-1.5 flex flex-col gap-2">
              {points.map((p, k) => {
                const id = `${i}.${k}`;
                const on = ticks.includes(id);
                return (
                  <li key={id}>
                    {/* On paper there is nothing to press (and buttons are not printed). */}
                    <Row {...(onTicks ? { type: "button" as const, "aria-pressed": on, onClick: () => toggle(id) } : {})} className={cn("flex min-h-11 w-full items-center gap-3 rounded-2xl border px-3.5 py-2 text-left text-[15px] leading-snug transition active:scale-[0.99]", on ? "border-success bg-success-soft" : "border-border")}>
                      <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border-2", on ? "border-success bg-success text-background" : "border-border")}>{on && <Check className="size-4" />}</span>
                      <span className="min-w-0 flex-1">{p.t}</span>
                      <b className="shrink-0 tabular-nums">{n(p.m)}</b>
                    </Row>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {onTicks && (
        <section className="rounded-3xl bg-card p-4 shadow-soft print:hidden sm:p-5" data-self>
          <div className="flex items-center justify-between gap-3"><h3 className="font-bold">{t.got}</h3><output className="rounded-full bg-muted px-3 py-1 font-bold tabular-nums">{n(ticked(res.parts, ticks, asked))}/{n(full)}</output></div>
          <p className="mt-1 text-[15px]">{t.pointsText}</p>
          <p className="mt-1 text-[13px] text-muted-foreground">{t.pointsNote}</p>
          {wrote && paper.tasks.length === 4 && (!asked || asked === "all") && (
            <div className="mt-4 border-t border-border pt-4">
              <p className="text-[15px]">{t.dishaText}</p>
              <Link
                href={href(locale, "/study/writing")}
                onClick={() => handOver("writing", { text: "", title: `${paper.stem}\n\n${paper.tasks.map((x) => `${x.label}. ${x.q}`).join("\n")}`, creative: texts })}
                className={cn(small, "mt-3")}
              >
                <Sparkles /> {t.dishaGo}
              </Link>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/** On paper: the stem and the parts asked for, with room to write. */
export function PartsPrint({ paper, asked, locale }: { paper: PartsPaper; asked?: PartsAsked; locale: Locale }) {
  return (
    <div className="flex flex-col gap-2">
      <IctMarkdown className={prose}>{paper.stem}</IctMarkdown>
      {paper.tasks.map((task, i) => askedIn(asked, i) && <Ask key={i} task={task} locale={locale} />)}
    </div>
  );
}
