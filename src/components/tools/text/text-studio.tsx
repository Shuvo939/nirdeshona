"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { Bold, ChevronDown, ChevronUp, Download, Eye, Heading, Italic, List, Plus, Redo2, Search, Trash2, Undo2, Wand2, X } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import { Overlay } from "@/components/ui/sheet";
import { takeOver } from "@/lib/browser/draft";
import { useHistory } from "@/lib/browser/history";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { TextStudioText } from "@/lib/i18n/text-studio";
import { countText } from "@/lib/tools/grades";
import { transform, TRANSFORMS, type Transform } from "@/lib/tools/text";
import { hits, pattern, replaceAll, replaceOne, type FindHow, type Hit } from "@/lib/tools/writing/find";
import { bare, blocksOf } from "@/lib/tools/writing/paper";
import { MOST_WRITINGS, nameOf, newWriting, readWritings, TEXT_KEY, type Writing } from "@/lib/tools/writing/shelf";
import { cn } from "@/lib/utils";

import { footBtn, StudioFoot } from "../base/foot";
import { field, fill, iconBtn, softBtn } from "../base/parts";
import { Counts } from "./counts";
import { card, Paper, Pick, SaveText, useTextFile } from "./parts";

/** The words and their copy behind them stand letter on letter: same letter, same space, same breaks. */
const SHEET = "col-start-1 row-start-1 min-h-[45vh] w-full whitespace-pre-wrap break-words px-4 py-4 text-[1.05rem] leading-relaxed sm:px-6 lg:min-h-[24rem]";

/** The text editor: several texts, find and replace, tidying, light marks for headings and bold, every count beside it. */
export function TextStudio({ locale, L }: { locale: Locale; L: TextStudioText }) {
  const E = L.ed;
  const work = useHistory<string>(() => "");
  const text = work.now;
  const [docs, setDocs] = useState<Writing[]>([]);
  const [id, setId] = useState("");
  const [title, setTitle] = useState("");
  const [view, setView] = useState<"write" | "page">("write");
  const [sheet, setSheet] = useState<"mine" | "tidy" | "save" | "counts" | null>(null);
  const [part, setPart] = useState<[number, number]>([0, 0]);
  const area = useRef<HTMLTextAreaElement>(null);
  const n = (v: number) => formatNumber(v, locale);

  /* ---- kept on this device */
  const loaded = useRef(false);
  useEffect(() => {
    // Once: what another tool handed over is there for the first reader only.
    if (loaded.current) return;
    loaded.current = true;
    queueMicrotask(() => {
      const kept = readWritings((k) => localStorage.getItem(k));
      const given = takeOver("text");
      const list = kept?.docs ?? [];
      const mine = given ? newWriting(given.text, given.title) : (list.find((d) => d.id === kept?.open) ?? newWriting());
      setDocs(list.some((d) => d.id === mine.id) ? list : [mine, ...list].slice(0, MOST_WRITINGS));
      setId(mine.id);
      setTitle(mine.title);
      work.open(mine.text);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /** Every text as it is now, the open one with its last letter. */
  const all = () => docs.map((d) => (d.id === id && (d.text !== text || d.title !== title) ? { ...d, text, title, at: Date.now() } : d));
  const full = useRef(false);
  const write = (list: Writing[], open: string) => {
    try {
      localStorage.setItem(TEXT_KEY, JSON.stringify({ open, docs: list.filter((d) => d.id === open || d.text.trim()) }));
      full.current = false;
    } catch {
      if (!full.current) toast(E.noRoom);
      full.current = true;
    }
  };
  const latest = useRef<() => void>(() => {});
  useEffect(() => {
    latest.current = () => id && write(all(), id);
  });
  useEffect(() => {
    const t = window.setTimeout(() => latest.current(), 400);
    return () => window.clearTimeout(t);
  }, [text, title, docs, id]);
  useEffect(() => {
    const keep = () => latest.current();
    window.addEventListener("pagehide", keep);
    return () => {
      window.removeEventListener("pagehide", keep);
      keep();
    };
  }, []);

  const go = (list: Writing[], w: Writing) => {
    setDocs(list);
    setId(w.id);
    setTitle(w.title);
    work.open(w.text);
    setPart([0, 0]);
    setView("write");
    setSheet(null);
  };
  const add = (body = "", name = "") => {
    const list = all().filter((d) => d.text.trim());
    if (list.length >= MOST_WRITINGS) return toast(E.full);
    const w = newWriting(body, name);
    go([w, ...list], w);
  };
  const remove = async (d: Writing) => {
    if (!(await confirmNow({ title: E.remove, text: E.removeText, confirmLabel: L.clear, mode: "forever" }, locale))) return;
    const left = all().filter((x) => x.id !== d.id);
    toast(E.removed);
    if (d.id !== id) return setDocs(left);
    const next = left[0] ?? newWriting();
    go(left.length ? left : [next], next);
  };
  const file = useTextFile(L, (o) => {
    if (o.bijoy) toast(L.openBijoy);
    // Into an empty text; beside what is already written.
    if (text.trim()) add(o.text, o.name);
    else {
      work.set(() => o.text);
      if (!title) setTitle(o.name);
    }
  });

  /* ---- changing a part */
  useEffect(() => {
    // Phones move the handles of a selection without a key or a mouse.
    const look = () => {
      const el = area.current;
      if (el && document.activeElement === el) setPart((p) => (p[0] === el.selectionStart && p[1] === el.selectionEnd ? p : [el.selectionStart, el.selectionEnd]));
    };
    document.addEventListener("selectionchange", look);
    return () => document.removeEventListener("selectionchange", look);
  }, []);
  const [from, to] = part[1] > part[0] ? part : [0, text.length];
  const put = (next: string, a: number, b: number, tag?: string) => {
    work.set(() => next, tag);
    requestAnimationFrame(() => {
      const el = area.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      el.setSelectionRange(a, b);
      setPart([a, b]);
    });
  };
  const tidy = (k: Transform) => {
    const made = transform(text.slice(from, to), k);
    setSheet(null);
    if (made === text.slice(from, to)) return toast(E.nothing);
    put(text.slice(0, from) + made + text.slice(to), part[1] > part[0] ? from : from + made.length, from + made.length);
    toast(E.tidied);
  };
  const wrap = (mark: string) => {
    const [a, b] = part;
    const own = text.slice(a, b);
    const on = own.length > 2 * mark.length && own.startsWith(mark) && own.endsWith(mark);
    const made = on ? own.slice(mark.length, -mark.length) : `${mark}${own}${mark}`;
    put(text.slice(0, a) + made + text.slice(b), on ? a : a + mark.length, on ? a + made.length : a + mark.length + own.length);
  };
  const lines = (mark: string) => {
    const a = text.lastIndexOf("\n", part[0] - 1) + 1;
    const stop = text.indexOf("\n", part[1]);
    const b = stop < 0 ? text.length : stop;
    const own = text.slice(a, b).split("\n");
    const on = own.every((l) => l.startsWith(mark));
    const made = own.map((l) => (on ? l.slice(mark.length) : mark + l.replace(/^(#{1,2}|-)\s+/, ""))).join("\n");
    put(text.slice(0, a) + made + text.slice(b), a + made.length, a + made.length);
  };

  /* ---- find and replace */
  const [finding, setFinding] = useState(false);
  const [q, setQ] = useState("");
  const [by, setBy] = useState("");
  const [how, setHow] = useState<FindHow>({});
  const [at, setAt] = useState(0);
  const slow = useDeferredValue(text);
  const re = useMemo(() => (finding ? pattern(q, how) : null), [finding, q, how]);
  const found = useMemo(() => hits(slow, re), [slow, re]);
  const here = found.length ? Math.min(at, found.length - 1) : -1;
  const mark = useRef<HTMLElement>(null);
  useEffect(() => {
    mark.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [here, q, how]);
  const step = (d: number) => found.length && setAt((here + d + found.length) % found.length);
  const one = () => {
    // On the text as it is this moment: `found` may be a letter behind.
    const now = hits(text, re);
    const h = now[Math.min(here, now.length - 1)];
    if (re && h) work.set((t) => replaceOne(t, re, h, by, how.regex).text);
  };
  const every = () => {
    const now = hits(text, re).length;
    if (!re || !now) return;
    work.set((t) => replaceAll(t, re, by, how.regex));
    toast(fill(L.fd.done, { n: n(now) }));
  };
  const openFind = () => {
    const own = text.slice(...part);
    if (own && !own.includes("\n") && own.length < 80) setQ(own);
    setAt(0);
    setView("write");
    setFinding(true);
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>("[data-find]")?.select());
  };
  const closeFind = () => {
    setFinding(false);
    area.current?.focus({ preventScroll: true });
  };
  const keys = (e: React.KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    const act = k === "z" ? (e.shiftKey ? work.redo : work.undo) : k === "y" ? work.redo : k === "f" || k === "h" ? openFind : k === "b" ? () => wrap("**") : k === "i" ? () => wrap("*") : k === "s" ? () => setSheet("save") : null;
    if (!act) return;
    e.preventDefault();
    act();
  };

  const clean = useMemo(() => bare(slow), [slow]);
  const words = useMemo(() => countText(clean).words, [clean]);
  const own = part[1] > part[0] ? bare(text.slice(...part)) : "";
  const name = nameOf({ title, text });
  const counts = <Counts text={clean} selected={own} L={L} locale={locale} />;

  return (
    <div data-text-studio data-ready={!!id || undefined} onKeyDown={keys}>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section className={cn(card, "min-w-0", file.over && "ring-2 ring-foreground/40")} {...file.drop}>
          <div className="flex items-center gap-1 border-b border-border p-2">
            <input value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} placeholder={name || E.untitled} aria-label={E.title} className="h-10 min-w-0 flex-1 truncate rounded-xl bg-transparent px-2.5 text-base font-semibold outline-none placeholder:text-muted-foreground focus:bg-muted" />
            {docs.length > 1 && <button type="button" data-mine onClick={() => (setDocs(all()), setSheet("mine"))} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold hover:bg-muted">{E.mine} <span className="tabular-nums text-muted-foreground">{n(docs.length)}</span></button>}
            <Tool label={E.add} icon={Plus} run={() => add()} />
            {file.button}
          </div>
          <div className="sticky top-(--header-h) z-10 border-b border-border bg-card">
            <div role="toolbar" aria-label={E.tidy} className="nd-scroll-thin flex items-center overflow-x-auto p-1.5">
              <Tool label={L.undo} icon={Undo2} run={work.undo} off={!work.canUndo} />
              <Tool label={L.redo} icon={Redo2} run={work.redo} off={!work.canRedo} className="max-sm:hidden" />
              <span className="mx-1 h-6 w-px shrink-0 bg-border max-sm:hidden" />
              {view === "write" && (
                <>
                  <Tool label={E.bold} icon={Bold} run={() => wrap("**")} />
                  <Tool label={E.italic} icon={Italic} run={() => wrap("*")} className="max-sm:hidden" />
                  <Tool label={E.head} icon={Heading} run={() => lines("# ")} />
                  <Tool label={E.list} icon={List} run={() => lines("- ")} />
                  <span className="mx-1 h-6 w-px shrink-0 bg-border max-sm:hidden" />
                  <Tool label={E.find} icon={Search} run={finding ? closeFind : openFind} on={finding} />
                  <button type="button" data-tidy disabled={!text.trim()} onMouseDown={(e) => e.preventDefault()} onClick={() => setSheet("tidy")} aria-label={E.tidy} title={E.tidy} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold hover:bg-muted disabled:opacity-40 max-sm:text-muted-foreground lg:h-9"><Wand2 className="size-5" /> <span className="max-sm:hidden">{E.tidy}</span></button>
                </>
              )}
              <Tool label={E.page} icon={Eye} run={() => setView(view === "page" ? "write" : "page")} on={view === "page"} className="ml-auto sm:hidden" />
              <Pick label={E.page} value={view} options={[["write", E.write], ["page", E.page]]} onChange={setView} className="ml-auto shrink-0 rounded-xl p-0.5 max-sm:hidden [&_button]:min-h-9 [&_button]:lg:min-h-8" />
            </div>
            {finding && view === "write" && (
              <form data-find-box role="search" onSubmit={(e) => (e.preventDefault(), step(1))} onKeyDown={(e) => e.key === "Escape" && closeFind()} className="border-t border-border p-2.5">
                <div className="flex items-center gap-1">
                  <input data-find value={q} onChange={(e) => (setQ(e.target.value), setAt(0))} placeholder={L.fd.find} aria-label={L.fd.find} className={cn(field, "min-w-0 flex-1")} />
                  <span data-found aria-live="polite" className="shrink-0 px-1.5 text-sm tabular-nums text-muted-foreground">{!q ? "" : !re ? L.fd.badRegex : found.length ? fill(L.fd.of, { a: n(here + 1), b: n(found.length) }) : L.fd.none}</span>
                  <button type="button" className={iconBtn} disabled={!found.length} onClick={() => step(-1)} aria-label={L.fd.prev} title={L.fd.prev}><ChevronUp className="size-5" /></button>
                  <button type="submit" className={iconBtn} disabled={!found.length} aria-label={L.fd.next} title={L.fd.next}><ChevronDown className="size-5" /></button>
                  <button type="button" className={iconBtn} onClick={closeFind} aria-label={L.close} title={L.close}><X className="size-5" /></button>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <input data-replace value={by} onChange={(e) => setBy(e.target.value)} placeholder={L.fd.to} aria-label={L.fd.to} className={cn(field, "min-w-40 flex-1")} />
                  <button type="button" className={softBtn} disabled={!found.length} onClick={one}>{L.fd.one}</button>
                  <button type="button" className={softBtn} disabled={!found.length} onClick={every}>{L.fd.all}</button>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-4">
                  {(["exact", "whole", "regex"] as const).map((k) => (
                    <label key={k} className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-foreground" checked={!!how[k]} onChange={(e) => (setHow({ ...how, [k]: e.target.checked }), setAt(0))} /> {L.fd[k]}</label>
                  ))}
                </div>
              </form>
            )}
          </div>
          {view === "write" ? (
            <div className="grid">
              <div aria-hidden className={cn(SHEET, "select-none text-transparent")}>
                <Marked text={slow} found={found} here={here} mark={mark} />
              </div>
              <textarea
                ref={area}
                data-text
                value={text}
                spellCheck
                onChange={(e) => work.set(() => e.target.value, "type")}
                placeholder={E.place}
                aria-label={E.place}
                className={cn(SHEET, "resize-none overflow-hidden bg-transparent outline-none placeholder:text-muted-foreground")}
              />
            </div>
          ) : (
            <div data-page className="min-h-[45vh] break-words px-4 py-6 text-[1.05rem] leading-relaxed sm:px-10 lg:min-h-[24rem]">
              {text.trim() ? <Paper blocks={blocksOf(text)} /> : <p className="text-muted-foreground">{E.emptyPage}</p>}
            </div>
          )}
          <p className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground sm:px-6">{E.saved}</p>
        </section>
        <aside className="hidden min-w-0 flex-col gap-4 lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:flex lg:max-h-[calc(100dvh-var(--header-h)-2rem)] lg:overflow-y-auto lg:overscroll-contain lg:rounded-3xl">
          <button type="button" data-save-text disabled={!text.trim()} onClick={() => setSheet("save")} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-40"><Download className="size-4" /> {L.save}</button>
          {counts}
        </aside>
      </div>

      <StudioFoot label={L.words}>
        <button type="button" onClick={() => setSheet("counts")} className="flex h-15 items-center gap-2 px-4 text-left">
          <span className="text-2xl font-bold tabular-nums">{n(words)}</span> <span className="text-sm text-muted-foreground">{L.words}</span> <ChevronUp className="size-4 text-muted-foreground" />
        </button>
        <button type="button" data-save-text disabled={!text.trim()} onClick={() => setSheet("save")} className={footBtn}><Download className="size-5" /> {L.save}</button>
      </StudioFoot>

      <Overlay open={sheet === "counts"} onClose={() => setSheet(null)} side="bottom" title={L.st.more} closeLabel={L.close} hideFrom="lg">
        <div className="flex flex-col gap-3 bg-muted/50 p-3">{counts}</div>
      </Overlay>
      <Overlay open={sheet === "tidy"} onClose={() => setSheet(null)} side="bottom" title={E.tidy} closeLabel={L.close}>
        <div className="p-4">
          <p className="mb-3 text-sm text-muted-foreground">{E.tidyHint}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {TRANSFORMS.map((k) => <button key={k} type="button" data-tidy-one={k} onClick={() => tidy(k)} className={cn(softBtn, "justify-start text-left")}>{L.tf[k]}</button>)}
          </div>
        </div>
      </Overlay>
      <Overlay open={sheet === "mine"} onClose={() => setSheet(null)} side="bottom" title={E.mine} closeLabel={L.close}>
        <ul className="flex flex-col gap-2 p-4">
          {docs.map((d) => (
            <li key={d.id} className={cn("flex items-center gap-1 rounded-2xl border p-1.5", d.id === id ? "border-foreground" : "border-border")}>
              <button type="button" onClick={() => (d.id === id ? setSheet(null) : go(all(), all().find((x) => x.id === d.id)!))} className="min-w-0 flex-1 rounded-xl px-3 py-2 text-left hover:bg-muted">
                <span className="block truncate font-semibold">{nameOf(d) || E.untitled}</span>
                <span className="block text-sm text-muted-foreground">{fill(L.st.nWords, { n: n(countText(bare(d.text)).words) })}{d.at ? ` · ${formatDate(new Date(d.at), locale)}` : ""}</span>
              </button>
              <button type="button" className={iconBtn} onClick={() => void remove(d)} aria-label={`${E.remove}: ${nameOf(d) || E.untitled}`} title={E.remove}><Trash2 className="size-5" /></button>
            </li>
          ))}
        </ul>
      </Overlay>
      <SaveText open={sheet === "save"} onClose={() => setSheet(null)} L={L} name={name} text={bare(text)} marked={text} />
    </div>
  );
}

function Tool({ label, icon: Icon, run, off, on, className }: { label: string; icon: typeof Bold; run: () => void; off?: boolean; on?: boolean; className?: string }) {
  return (
    // The words stay chosen while a button is pressed.
    <button type="button" className={cn(iconBtn, "aria-pressed:bg-muted aria-pressed:text-foreground", className)} disabled={off} aria-pressed={on} onMouseDown={(e) => e.preventDefault()} onClick={run} aria-label={label} title={label}>
      <Icon className="size-5" />
    </button>
  );
}

/** The same words behind the ones being written, clear as glass but for what was found. */
function Marked({ text, found, here, mark }: { text: string; found: Hit[]; here: number; mark: React.RefObject<HTMLElement | null> }) {
  const out: React.ReactNode[] = [];
  let last = 0;
  found.forEach((h, i) => {
    out.push(text.slice(last, h.from), <mark key={h.from} ref={i === here ? mark : undefined} className={cn("scroll-my-40 rounded-sm text-transparent", i === here ? "bg-orange-400/70" : "bg-yellow-300/50")}>{text.slice(h.from, h.to)}</mark>);
    last = h.to;
  });
  // A last empty line has no height of its own.
  out.push(text.slice(last), "\u200b");
  return out;
}
