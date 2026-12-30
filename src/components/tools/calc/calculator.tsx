"use client";

import { useMemo, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { Copy, Trash2 } from "@/components/icons";
import Link from "@/components/ui/link";
import { studioText } from "@/lib/i18n/studios";
import { parseYmd } from "@/lib/tools/age";
import { toLatinDigits } from "@/lib/tools/amount-words";
import { ask, type Asked } from "@/lib/tools/calc/ask";
import { CalcError } from "@/lib/tools/calc/expr";
import { taskPath } from "@/lib/tools/studios";
import { cn, href } from "@/lib/utils";

import { iconBtn, softBtn } from "../base/parts";
import { todayDhaka, useStored } from "../ui";
import { card, copyText, type Props } from "./parts";

type Kept = { q: string; v: string; id: number };
const KEY = "nd.mine.calc.v1";
const isKept = (v: unknown) => Array.isArray(v) && v.every((x) => x && typeof x.q === "string" && typeof x.v === "string" && typeof x.id === "number");

const BASE = ["C", "()", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "⌫", "="];
const MORE = ["sin", "cos", "tan", "π", "asin", "acos", "atan", "e", "log", "ln", "√", "∛", "x²", "xʸ", "n!", "ans"];
/** What a key writes. */
const PUT: Record<string, string> = { "x²": "^2", "xʸ": "^", "n!": "!", sin: "sin(", cos: "cos(", tan: "tan(", asin: "asin(", acos: "acos(", atan: "atan(", log: "log(", ln: "ln(", "√": "√(", "∛": "∛(" };

/** One box for a sum or a question in words; the keys, the steps and what was counted before. */
export function CalculatorTool({ locale, L }: Props) {
  const T = L.c;
  const [raw, setRaw] = useState("");
  const [kept, setKept, ready] = useStored<Kept[]>(KEY, [], isKept);
  const [angle, setAngle] = useState<"deg" | "rad">("deg");
  const [more, setMore] = useState(false);
  /** = was pressed: say it if the sum can't be read, and the next digit starts a new one. */
  const [done, setDone] = useState(false);
  const [last, setLast] = useState(0);
  const box = useRef<HTMLTextAreaElement>(null);

  const [answer, error] = useMemo((): [Asked | null, string] => {
    if (!raw.trim()) return [null, ""];
    try {
      return [ask(raw, { lang: locale, today: parseYmd(todayDhaka())!, angle, ans: last }), ""];
    } catch (e) {
      const code = e instanceof CalcError ? e.code : "read";
      return [null, code === "zero" || code === "domain" || code === "big" ? T[code] : ""];
    }
  }, [raw, locale, angle, last, T]);

  const write = (text: string) => (setRaw(text), setDone(false));
  const equals = () => {
    if (!raw.trim()) return;
    setDone(true);
    if (!answer) return;
    if (answer.raw !== null) setLast(answer.raw);
    const q = raw.trim();
    setKept((k) => [{ q, v: answer.value, id: Date.now() }, ...k.filter((x) => x.q !== q)].slice(0, 100));
    box.current?.select();
  };
  const press = (k: string) => {
    const el = box.current;
    if (!el) return;
    if (k === "=") return equals();
    if (k === "C") return write("");
    let [from, to] = [el.selectionStart, el.selectionEnd];
    let text = raw;
    if (done && answer) {
      // After an answer a digit begins again; + or × goes on from it.
      const on = /^[%÷×−+^!]|^x|^n!/.test(k) && answer.raw !== null;
      if (k !== "⌫") {
        text = on ? toLatinDigits(String(answer.raw)).replace(/^-/, "−") : "";
        from = to = text.length;
      }
    }
    if (k === "⌫") {
      if (from === to) from = Math.max(0, from - (/(?:a?(?:sin|cos|tan)|log|ln|[√∛])\($/.exec(text.slice(0, from))?.[0].length ?? 1));
      text = text.slice(0, from) + text.slice(to);
      write(text);
    } else {
      const before = text.slice(0, from);
      const open = (before.match(/\(/g)?.length ?? 0) - (before.match(/\)/g)?.length ?? 0);
      const put = k === "()" ? (open > 0 && /[\d)%!πe.]$/.test(before) ? ")" : "(") : (PUT[k] ?? k);
      text = before + put + text.slice(to);
      from += put.length;
      write(text);
    }
    requestAnimationFrame(() => el.setSelectionRange(from, from));
  };
  const say = (k: string) => (locale === "bn" && /^\d$/.test(k) ? "০১২৩৪৫৬৭৮৯"[+k] : k);
  const key = (k: string) => (
    <button key={k} type="button" data-key={k} aria-label={k === "⌫" ? T.back : k === "=" ? T.equals : k === "C" ? L.clear : undefined} onPointerDown={(e) => e.preventDefault()} onClick={() => press(k)} className={cn("h-13 rounded-2xl text-xl font-semibold tabular-nums transition active:scale-95 lg:h-12", k === "=" ? "bg-primary text-primary-foreground" : /^[\d.]$/.test(k) ? "bg-muted hover:bg-border" : "border border-border hover:bg-muted", MORE.includes(k) && "h-11 text-base lg:h-10")}>
      {say(k)}
    </button>
  );
  const wrong = error || (done && !answer ? T.notRead : "");
  const S = studioText(locale);

  return (
    <div data-calc data-ready={ready || undefined} className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <section className={cn(card, "p-4 sm:p-5")}>
          <textarea
            ref={box} data-ask rows={2} value={raw} maxLength={300} aria-label={T.ask} placeholder={T.ph} spellCheck={false} enterKeyHint="done"
            onChange={(e) => write(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); equals(); } }}
            className="field-sizing-content block min-h-16 w-full resize-none bg-transparent text-2xl font-semibold leading-snug outline-none placeholder:font-normal placeholder:text-muted-foreground"
          />
          <div data-result aria-live="polite" className="mt-1 flex min-h-14 items-end gap-2 border-t border-border pt-3">
            {answer ? <div className="min-w-0 flex-1">{answer.label && <p className="text-sm font-medium text-muted-foreground">{answer.label}</p>}<p data-value className="break-words font-display text-3xl font-bold leading-tight tabular-nums sm:text-4xl">{answer.value}</p></div> : <p className={cn("flex-1 text-sm", wrong ? "text-danger" : "text-muted-foreground")}>{wrong || T.ask}</p>}
            {answer && <button type="button" onClick={() => copyText(answer.value, L)} aria-label={T.copyAll} title={T.copyAll} className={iconBtn}><Copy className="size-5" /></button>}
          </div>
          {answer && (answer.facts.length > 0 || answer.steps.length > 0 || answer.to) && (
            <div className="mt-3 flex flex-col gap-3 text-sm">
              {answer.facts.length > 0 && <dl className="flex flex-wrap gap-x-6 gap-y-1.5">{answer.facts.map(([a, b]) => <div key={a} className="flex gap-2"><dt className="text-muted-foreground">{a}</dt><dd className="font-semibold tabular-nums">{b}</dd></div>)}</dl>}
              {answer.steps.length > 0 && (
                <div data-steps className="rounded-2xl bg-muted/60 p-3">
                  <p className="font-semibold">{L.steps}</p>
                  <ol className="mt-1 flex flex-col gap-0.5 tabular-nums">{answer.steps.map((s, i) => <li key={i} className="break-words">{s}</li>)}</ol>
                </div>
              )}
              {answer.to && <Link href={href(locale, taskPath(answer.to))} className={cn(softBtn, "self-start")}>{T.more2}: {S.tasks[answer.to].name}</Link>}
            </div>
          )}
          {(!raw || (done && !answer && !error)) && (
            <div className="mt-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground">{T.examples}</p>
              <div className="flex flex-wrap gap-2">{T.ex.map((x) => <button key={x} type="button" data-example onClick={() => write(x)} className="min-h-10 rounded-full border border-border px-3.5 text-sm font-medium transition hover:bg-muted lg:min-h-9">{x}</button>)}</div>
            </div>
          )}
        </section>
        <section aria-label={T.keys} className={cn(card, "p-3 sm:p-4")}>
          <div className="mb-2 flex items-center gap-2">
            <button type="button" aria-expanded={more} data-more onClick={() => setMore((v) => !v)} className={cn(softBtn, "h-10")}>{T.more}</button>
            {more && <button type="button" data-angle onClick={() => setAngle((a) => (a === "deg" ? "rad" : "deg"))} className={cn(softBtn, "h-10")} aria-label={`${T.angle}: ${T[angle]}`}>{T[angle]}</button>}
          </div>
          {more && <div className="mb-2 grid grid-cols-4 gap-2 sm:grid-cols-8">{MORE.map(key)}</div>}
          <div className="grid grid-cols-4 gap-2">{BASE.map(key)}</div>
        </section>
      </div>
      <aside className={cn(card, "mt-4 lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:mt-0")}>
        <div className="flex min-h-12 items-center justify-between gap-2 border-b border-border px-4 py-1">
          <h2 className="font-semibold">{T.history}</h2>
          {kept.length > 0 && <button type="button" onClick={() => { const old = kept; setKept([]); toast(T.cleared, 6000, { label: L.undo, run: () => setKept(old) }); }} className="h-9 rounded-full px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">{T.clearAll}</button>}
        </div>
        {kept.length ? (
          <ul data-history className="nd-scroll-thin max-h-96 overflow-y-auto overscroll-contain lg:max-h-[calc(100dvh-var(--header-h)-6rem)]">
            {kept.map((k) => (
              <li key={k.id} className="flex items-center border-t border-border first:border-t-0">
                <button type="button" title={T.use} onClick={() => { write(k.q); box.current?.focus({ preventScroll: true }); }} className="min-w-0 flex-1 px-4 py-2.5 text-left hover:bg-muted/60">
                  <span className="block truncate text-sm text-muted-foreground">{k.q}</span>
                  <span className="block break-words font-semibold tabular-nums">{k.v}</span>
                </button>
                <button type="button" onClick={() => setKept((v) => v.filter((x) => x.id !== k.id))} aria-label={T.del} title={T.del} className={iconBtn}><Trash2 className="size-4" /></button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-4 text-sm leading-relaxed text-muted-foreground">{T.noHistory}</p>
        )}
      </aside>
    </div>
  );
}
