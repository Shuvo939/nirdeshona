"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";

import { Calculator, Check, Code2, GraduationCap, Lightbulb, ListChecks, ListOrdered, PenLine, Search, TriangleAlert, Wrench } from "@/components/icons";
import { ToolIcon } from "@/components/study/kit/tool-icon";
import type { Locale } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import { studioText } from "@/lib/i18n/studios";
import { MODES, type TutorMode } from "@/lib/ict/tutor-rules";
import { DESK_TOOLS, type DeskTool } from "@/lib/study/tools";
import { findTools } from "@/lib/tools/find";
import { TASKS, taskPath } from "@/lib/tools/studios";
import { cn } from "@/lib/utils";

const ICON = { explain: GraduationCap, solve: Calculator, hint: Lightbulb, test: ListChecks, example: Search, mistake: TriangleAlert, code: Code2, steps: ListOrdered, fix: PenLine } as const;
/** How people name them, in both languages and in Banglish. */
const WORDS: Record<TutorMode | DeskTool, string> = {
  explain: "বুঝাও ব্যাখ্যা explain bujhao bekkha", solve: "অঙ্ক সমাধান গণিত solve math onko somadhan", hint: "ইঙ্গিত হিন্ট ক্লু hint clue ingit",
  test: "যাচাই প্রশ্ন পরীক্ষা test quiz me jachai proshno", example: "উদাহরণ example udahoron", mistake: "ভুল খুঁজে mistake error bhul vul",
  code: "কোড প্রোগ্রাম code program", steps: "ধাপ steps dhap", fix: "বানান ব্যাকরণ শুদ্ধ লেখা ঠিক fix grammar spelling banan",
  writing: "সৃজনশীল খাতা উত্তর যাচাই নম্বর রচনা writing check marks khata", pdf: "পিডিএফ সারাংশ বই pdf summary", quiz: "কুইজ এমসিকিউ mcq quiz notes",
  coach: "প্রস্তুতি দুর্বল অধ্যায় coach weak progress prostuti", planner: "রুটিন পরিকল্পনা routine plan",
};

type Row = { key: string; group: 0 | 1 | 2; name: string; text: string; words: string; icon: React.ReactNode; run: () => void };

/** "/" in Disha's box: everything she and the site can do, found by typing on. The arrows, Enter and Esc work from the box itself. */
export default function DishaSlash({ locale, query, box, modes, onMode, onDesk, onGo, onClose, onCount }: { locale: Locale; query: string; box: RefObject<HTMLTextAreaElement | null>; modes: Record<TutorMode, string>; onMode: (m: TutorMode) => void; onDesk: (k: DeskTool) => void; onGo: (href: string) => void; onClose: () => void; onCount: (n: number) => void }) {
  const T = dishaText(locale);
  const [at, setAt] = useState({ query, i: 0 });
  const list = useRef<HTMLUListElement>(null);
  const all = useMemo((): Row[] => {
    const S = studioText(locale);
    const mark = "grid size-7 shrink-0 place-items-center rounded-lg bg-muted";
    return [
      ...MODES.map((m): Row => {
        const Icon = ICON[m];
        return { key: m, group: 0, name: modes[m], text: T.heard.does[m], words: WORDS[m], icon: <span className={mark}><Icon className="size-4" /></span>, run: () => onMode(m) };
      }),
      ...DESK_TOOLS.map((k): Row => ({ key: `desk-${k}`, group: 1, name: T.desk.names[k], text: "", words: WORDS[k], icon: <ToolIcon tool={k} className="size-7 rounded-lg" />, run: () => onDesk(k) })),
      ...TASKS.map((t): Row => ({ key: t.id, group: 2, name: S.tasks[t.id].title, text: S.tasks[t.id].text, words: t.words, icon: <span className={mark}><Wrench className="size-4" /></span>, run: () => onGo(`/${locale}${taskPath(t.id)}`) })),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the names decide; the handlers are read when pressed
  }, [locale]);
  const rows = useMemo(() => (query.trim() ? findTools(query, all, 12) : all), [query, all]);
  const i = at.query === query ? Math.min(at.i, rows.length - 1) : 0;

  useEffect(() => onCount(rows.length), [rows.length, onCount]);
  useEffect(() => {
    list.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: "nearest" });
    const el = box.current;
    if (!el) return;
    el.setAttribute("aria-controls", "disha-slash");
    if (rows[i]) el.setAttribute("aria-activedescendant", `disha-slash-${i}`);
    const key = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      const move = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (move && rows.length) setAt({ query, i: (i + move + rows.length) % rows.length });
      else if ((e.key === "Enter" || e.key === "Tab") && !e.shiftKey && rows[i]) rows[i].run();
      else if (e.key === "Escape") onClose();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    el.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("keydown", key);
      el.removeAttribute("aria-controls");
      el.removeAttribute("aria-activedescendant");
    };
  });

  return (
    <div className="animate-menu-in mb-2 overflow-hidden rounded-3xl border border-border bg-card" data-disha-slash>
      <ul ref={list} id="disha-slash" role="listbox" aria-label={T.slash.title} className="nd-scroll-thin max-h-[min(22rem,45dvh)] sm:max-h-[min(15rem,30dvh)] overflow-y-auto p-1.5">
        {rows.map((r, n) => (
          <li key={r.key} role="presentation">
            {!query.trim() && rows[n - 1]?.group !== r.group && <p className="px-3 pb-1 pt-2.5 text-xs font-semibold text-muted-foreground">{T.slash.groups[r.group]}</p>}
            <button type="button" role="option" id={`disha-slash-${n}`} data-i={n} aria-selected={n === i} tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onMouseMove={() => n !== i && setAt({ query, i: n })} onClick={r.run} className={cn("flex min-h-11 w-full items-center gap-3 rounded-2xl px-2.5 py-1.5 text-left", n === i && "bg-muted")}>
              {r.icon}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{r.name}</span>
                {r.text && <span className="block truncate text-xs text-muted-foreground">{r.text}</span>}
              </span>
              {n === i && <Check className="size-4 shrink-0 text-muted-foreground" />}
            </button>
          </li>
        ))}
      </ul>
      {!rows.length && <p className="px-4 pb-4 pt-2 text-sm text-muted-foreground">{T.slash.none}</p>}
    </div>
  );
}
