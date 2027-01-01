"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

import { cn } from "@/lib/utils";

/** A place in the code something is said about: a mistake (red) or a note (amber). */
export type Mark = { line: number; col: number; len: number; text: string; note?: boolean; /** The line a program walked through step by step stands at. */ now?: boolean; file?: string };

/** What a toolbar outside can ask of the editor. */
export type EditorHandle = { insert: (text: string) => void; undo: () => void; redo: () => void; find: () => void; goTo: (line: number, col?: number) => void; focus: () => void; /** The whole text changed as one step that can be undone. */ rewrite: (text: string) => void };

export type EditorLang = "c" | "python" | "html" | "css" | "javascript" | "sql";

/** The site is in its dark theme (the class on <html>, kept in step when it is switched). */
const siteDark = () => document.documentElement.classList.contains("dark");
export const useSiteDark = () => useSyncExternalStore(onTheme, siteDark, () => false);
const onTheme = (cb: () => void) => {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => o.disconnect();
};

/**
 * CodeMirror 6, loaded only when an editor is on screen (it is not part of any page's first
 * download). Syntax colours, line numbers, auto-indent, bracket matching, autocomplete, find and
 * replace (Ctrl+F), undo history, and Tab to indent. Colours follow the site's light/dark theme.
 * On phones a row of symbol keys sits above the editor, since phone keyboards hide them.
 */
export function CodeEditor({
  value,
  onChange,
  lang,
  readOnly,
  minHeight = 160,
  maxHeight,
  label,
  onRun,
  className,
  fontSize = 14,
  wrap = true,
  dark: darkAlways = false,
  onCursor,
  keys = true,
  apiRef,
  handleRef,
  marks,
  fill,
}: {
  value: string;
  onChange?: (v: string) => void;
  lang: EditorLang;
  readOnly?: boolean;
  minHeight?: number;
  maxHeight?: number;
  label: string;
  /** Ctrl/⌘ + Enter. */
  onRun?: () => void;
  className?: string;
  fontSize?: number;
  /** Wrap long lines (else scroll sideways). */
  wrap?: boolean;
  /** An IDE-style dark editor whatever the site theme. */
  dark?: boolean;
  /** Line and column of the cursor, and the line count, as they change. */
  onCursor?: (pos: { line: number; col: number; lines: number; selected: number }) => void;
  /** The phone's symbol-key row. */
  keys?: boolean;
  /** Lets a tool outside put text at the cursor. */
  apiRef?: RefObject<((text: string) => void) | null>;
  handleRef?: RefObject<EditorHandle | null>;
  /** Lines to mark; they go once that line is changed. */
  marks?: Mark[];
  /** Takes the whole height of its box and scrolls inside it. */
  fill?: boolean;
}) {
  const dark = useSiteDark() || darkAlways;
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<import("@codemirror/view").EditorView | null>(null);
  const change = useRef(onChange);
  const run = useRef(onRun);
  const cursor = useRef(onCursor);
  // The value may change (a sample, an experiment) while the editor is still loading.
  const latest = useRef(value);
  // What the editor itself said and the page has not given back yet: such a value coming late is an echo, not a change.
  const said = useRef(new Set<string>());
  const [ready, setReady] = useState(false);
  const cmd = useRef<Omit<EditorHandle, "insert" | "focus" | "goTo" | "rewrite"> | null>(null);
  const markUp = useRef<((list: Mark[]) => void) | null>(null);
  // Font size, wrapping and the dark look change without rebuilding the editor.
  const look = useRef<{ comp: import("@codemirror/state").Compartment; wrapComp: import("@codemirror/state").Compartment; make: (size: number, dark: boolean) => import("@codemirror/state").Extension; wrapExt: import("@codemirror/state").Extension } | null>(null);
  useEffect(() => {
    change.current = onChange;
    run.current = onRun;
    cursor.current = onCursor;
    latest.current = value;
  });

  useEffect(() => {
    let dead = false;
    (async () => {
      const [{ EditorView, Decoration, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection }, { EditorState, StateEffect, StateField, Compartment }, cmds, lang_, search, auto, langMod] = await Promise.all([
        import("@codemirror/view"),
        import("@codemirror/state"),
        import("@codemirror/commands"),
        import("@codemirror/language"),
        import("@codemirror/search"),
        import("@codemirror/autocomplete"),
        loadLang(lang),
      ]);
      if (dead || !host.current) return;
      const { tags: t } = await import("@lezer/highlight");
      // A dark highlight in the colours of common IDE themes (the default one is made for light backgrounds).
      const darkStyle = lang_.HighlightStyle.define([
        { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword], color: "#c792ea" },
        { tag: [t.typeName, t.standard(t.typeName)], color: "#ffcb6b" },
        { tag: [t.string, t.special(t.string)], color: "#c3e88d" },
        { tag: [t.number, t.bool, t.null], color: "#f78c6c" },
        { tag: [t.comment, t.lineComment, t.blockComment], color: "#6b7280", fontStyle: "italic" },
        { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#82aaff" },
        { tag: [t.tagName], color: "#f07178" },
        { tag: [t.attributeName], color: "#ffcb6b" },
        { tag: [t.processingInstruction, t.meta], color: "#89ddff" },
        { tag: [t.operator, t.punctuation], color: "#89ddff" },
        { tag: [t.variableName, t.propertyName], color: "#eeffff" },
      ]);
      const make = (size: number, isDark: boolean) => [
        isDark ? lang_.syntaxHighlighting(darkStyle) : lang_.syntaxHighlighting(lang_.defaultHighlightStyle, { fallback: true }),
        EditorView.theme(
          {
            ".cm-nd-line": { backgroundColor: isDark ? "rgb(244 63 94 / 0.16)" : "rgb(244 63 94 / 0.10)", boxShadow: "inset 3px 0 #f43f5e" },
            ".cm-nd-line-note": { backgroundColor: isDark ? "rgb(245 158 11 / 0.13)" : "rgb(245 158 11 / 0.12)", boxShadow: "inset 3px 0 #f59e0b" },
            ".cm-nd-line-now": { backgroundColor: isDark ? "rgb(56 189 248 / 0.2)" : "rgb(14 165 233 / 0.16)", boxShadow: "inset 3px 0 #0ea5e9" },
            ".cm-nd-spot": { textDecoration: "underline wavy #f43f5e", textUnderlineOffset: "3px" },
            ".cm-nd-spot-note": { textDecoration: "underline wavy #f59e0b", textUnderlineOffset: "3px" },
            "&": { fontSize: `${size}px`, backgroundColor: isDark ? "#0f1115" : "var(--card)", color: isDark ? "#e6e6e6" : "var(--foreground)", minHeight: `${minHeight}px`, ...(maxHeight ? { maxHeight: `${maxHeight}px` } : {}), ...(fill ? { height: "100%" } : {}) },
            ".cm-scroller": { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Roboto Mono', 'Noto Sans Mono', 'DejaVu Sans Mono', monospace, 'Hind Siliguri'", lineHeight: "1.6" },
            ".cm-content": { caretColor: isDark ? "#fff" : "var(--foreground)", padding: "10px 0" },
            ".cm-gutters": { backgroundColor: isDark ? "#14171c" : "var(--muted)", color: isDark ? "#6b7280" : "var(--muted-foreground)", border: "none" },
            ".cm-activeLine": { backgroundColor: isDark ? "rgb(255 255 255 / 0.04)" : "color-mix(in srgb, var(--foreground) 5%, transparent)" },
            ".cm-activeLineGutter": { backgroundColor: isDark ? "rgb(255 255 255 / 0.07)" : "color-mix(in srgb, var(--foreground) 8%, transparent)" },
            "&.cm-focused": { outline: "none" },
            ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": { backgroundColor: "color-mix(in srgb, #3b82f6 28%, transparent) !important" },
            ".cm-tooltip": { backgroundColor: isDark ? "#1b1f26" : "var(--card)", color: isDark ? "#e6e6e6" : "inherit", border: "1px solid var(--border)", borderRadius: "12px" },
            ".cm-panels button, .cm-panels input": { fontFamily: "inherit" },
            ".cm-search": { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 6px", padding: "8px 32px 8px 8px !important", fontFamily: "var(--font-sans, inherit)", fontSize: "13px" },
            ".cm-search br": { flexBasis: "100%", width: "0", content: "''" },
            ".cm-search .cm-textfield": { fontSize: "14px", padding: "5px 8px", margin: "0", borderRadius: "8px", border: isDark ? "1px solid rgb(255 255 255 / 0.15)" : "1px solid var(--border)", backgroundColor: isDark ? "#0b0d10" : "var(--card)", color: "inherit" },
            ".cm-search .cm-button": { fontSize: "13px", padding: "5px 10px", margin: "0", borderRadius: "8px", border: "0", backgroundImage: "none", backgroundColor: isDark ? "rgb(255 255 255 / 0.1)" : "color-mix(in srgb, var(--foreground) 8%, transparent)", color: "inherit" },
            ".cm-search label": { display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "12px" },
            ".cm-search [name=close]": { fontSize: "20px", width: "28px", height: "28px", right: "4px", top: "6px", color: "inherit" },
            ".cm-panels": { backgroundColor: isDark ? "#14171c" : "var(--muted)", color: isDark ? "#e6e6e6" : "var(--foreground)" },
          },
          { dark: isDark },
        ),
      ];
      const comp = new Compartment();
      const wrapComp = new Compartment();
      look.current = { comp, wrapComp, make, wrapExt: EditorView.lineWrapping };
      // Marked lines: put there from outside, moved along with the text, gone when their own line changes.
      const setMarks = StateEffect.define<Mark[]>();
      const marked = StateField.define<import("@codemirror/view").DecorationSet>({
        create: () => Decoration.none,
        update(set, tr) {
          let now = set.map(tr.changes);
          if (tr.docChanged) {
            const hit = new Set<number>();
            tr.changes.iterChangedRanges((_a, _b, from, to) => {
              for (let n = tr.newDoc.lineAt(from).number; n <= tr.newDoc.lineAt(to).number; n++) hit.add(n);
            });
            now = now.update({ filter: (from) => !hit.has(tr.newDoc.lineAt(from).number) });
          }
          for (const e of tr.effects)
            if (e.is(setMarks)) {
              const doc = tr.newDoc;
              const all = e.value.flatMap((m) => {
                if (m.line < 1 || m.line > doc.lines) return [];
                const l = doc.line(m.line);
                const from = Math.min(l.to, l.from + Math.max(0, m.col - 1));
                const to = Math.min(l.to, from + m.len);
                const kind = m.now ? "-now" : m.note ? "-note" : "";
                return [Decoration.line({ class: `cm-nd-line${kind}`, attributes: { title: m.text } }).range(l.from), ...(to > from && !m.now ? [Decoration.mark({ class: `cm-nd-spot${kind}`, attributes: { title: m.text } }).range(from, to)] : [])];
              });
              now = Decoration.set(all, true);
            }
          return now;
        },
        provide: (f) => EditorView.decorations.from(f),
      });
      markUp.current = (marks) => view.current?.dispatch({ effects: [setMarks.of(marks), ...marks.filter((m) => m.now && m.line >= 1 && m.line <= (view.current?.state.doc.lines ?? 0)).map((m) => EditorView.scrollIntoView(view.current!.state.doc.line(m.line).from, { y: "center" }))] });
      const on = (c: import("@codemirror/state").StateCommand | import("@codemirror/view").Command) => () => void (view.current && (c as import("@codemirror/view").Command)(view.current));
      cmd.current = { undo: on(cmds.undo), redo: on(cmds.redo), find: on(search.openSearchPanel) };
      const state = EditorState.create({
        doc: latest.current,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          drawSelection(),
          cmds.history(),
          lang_.indentOnInput(),
          lang_.bracketMatching(),
          lang_.foldGutter(),
          auto.closeBrackets(),
          auto.autocompletion(),
          ...(document.documentElement.lang === "en" ? [] : [EditorState.phrases.of(SEARCH_BN)]),
          ...(lang === "c" ? [EditorState.languageData.of(() => [{ autocomplete: auto.completeFromList(C_PIECES.map(([label, text]) => auto.snippetCompletion(text, { label, type: "keyword" }))) }, { autocomplete: auto.completeAnyWord }])] : []),
          search.search({ top: true }),
          search.highlightSelectionMatches(),
          keymap.of([
            { key: "Mod-Enter", run: () => (run.current?.(), true) },
            ...auto.closeBracketsKeymap,
            ...cmds.defaultKeymap,
            ...search.searchKeymap,
            ...cmds.historyKeymap,
            ...auto.completionKeymap,
            cmds.indentWithTab,
          ]),
          langMod,
          marked,
          comp.of(make(fontSize, dark || siteDark())),
          wrapComp.of(wrap ? EditorView.lineWrapping : []),
          EditorState.readOnly.of(!!readOnly),
          EditorView.contentAttributes.of({ "aria-label": label, spellcheck: "false", autocapitalize: "off", autocorrect: "off" }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) {
              const text = u.state.doc.toString();
              said.current.add(text);
              change.current?.(text);
            }
            if ((u.docChanged || u.selectionSet) && cursor.current) {
              const sel = u.state.selection.main;
              const line = u.state.doc.lineAt(sel.head);
              cursor.current({ line: line.number, col: sel.head - line.from + 1, lines: u.state.doc.lines, selected: sel.to - sel.from });
            }
          }),
        ],
      });
      view.current = new EditorView({ state, parent: host.current });
      setReady(true);
    })();
    return () => {
      dead = true;
      view.current?.destroy();
      view.current = null;
    };
    // The editor is created once per language; value changes from outside are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, readOnly]);

  useEffect(() => {
    const v = view.current;
    const l = look.current;
    if (v && l) v.dispatch({ effects: [l.comp.reconfigure(l.make(fontSize, dark)), l.wrapComp.reconfigure(wrap ? l.wrapExt : [])] });
  }, [fontSize, dark, wrap, ready]);

  // Outside changes (reset, template, file switch) replace the document.
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const here = v.state.doc.toString() === value;
    if (!here && said.current.has(value)) return;
    said.current.clear();
    if (!here) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
  }, [value]);

  useEffect(() => {
    if (ready) markUp.current?.(marks ?? []);
  }, [marks, ready]);

  const insert = (text: string) => {
    const v = view.current;
    if (!v) return;
    const { from, to } = v.state.selection.main;
    v.dispatch({ changes: { from, to, insert: text }, selection: { anchor: from + text.length } });
    v.focus();
  };
  useEffect(() => {
    if (apiRef) apiRef.current = insert;
    if (handleRef)
      handleRef.current = {
        insert,
        undo: () => cmd.current?.undo(),
        redo: () => cmd.current?.redo(),
        find: () => cmd.current?.find(),
        focus: () => view.current?.focus(),
        goTo: (line, col = 1) => {
          const v = view.current;
          if (!v) return;
          const l = v.state.doc.line(Math.max(1, Math.min(line, v.state.doc.lines)));
          v.dispatch({ selection: { anchor: Math.min(l.to, l.from + col - 1) }, scrollIntoView: true });
          v.focus();
        },
        rewrite: (text) => {
          const v = view.current;
          if (!v || v.state.doc.toString() === text) return;
          const at = v.state.doc.lineAt(v.state.selection.main.head).number;
          v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: text } });
          v.dispatch({ selection: { anchor: v.state.doc.line(Math.min(at, v.state.doc.lines)).to }, scrollIntoView: true });
        },
      };
  });

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border", fill && "flex h-full min-h-0 flex-col", dark ? "bg-ide" : "bg-card", className)}>
      {!readOnly && keys && (
        <div className={cn("nd-scroll-thin flex gap-1 overflow-x-auto border-b px-2 py-1.5 md:hidden", dark ? "border-white/10 bg-ide-bar" : "border-border bg-muted/60")} aria-label="Symbols">
          {(KEYS[lang] ?? KEYS.c ?? []).map((k) => (
            <button key={k} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(k === "⇥" ? "    " : k)} className={cn("h-8 min-w-8 shrink-0 rounded-lg px-2 font-mono text-sm active:scale-95", dark ? "bg-white/10 text-white/85" : "bg-card shadow-soft")}>
              {k}
            </button>
          ))}
        </div>
      )}
      <div ref={host} style={{ minHeight }} className={cn(fill && "min-h-0 flex-1", !ready && "animate-pulse bg-muted/50")}>
        {!ready && <pre className="sr-only">{value}</pre>}
      </div>
    </div>
  );
}

/** The search panel's words (CodeMirror's own are English). */
const SEARCH_BN = { Find: "খোঁজো", Replace: "এর বদলে", next: "পরেরটি", previous: "আগেরটি", all: "সব", "match case": "ছোট-বড় হাত মিলিয়ে", "by word": "পুরো শব্দ", regexp: "regex", replace: "বদলাও", "replace all": "সব বদলাও", close: "বন্ধ", "current match": "এখনকারটি", "on line": "লাইন", "replaced $ matches": "$টি বদলানো হয়েছে", "replaced match on line $": "$ নম্বর লাইনে বদলানো হয়েছে" };

/** Typed in C and finished with Enter: the shapes written again and again. */
const C_PIECES: [string, string][] = [
  ["#include <stdio.h>", "#include <stdio.h>\n"],
  ["main", "int main() {\n\t${}\n\treturn 0;\n}"],
  ["printf", 'printf("${%d}\\n", ${n});'],
  ["scanf", 'scanf("${%d}", &${n});'],
  ["for", "for (${i} = ${1}; ${i} <= ${n}; ${i}++) {\n\t${}\n}"],
  ["while", "while (${i <= n}) {\n\t${}\n}"],
  ["do", "do {\n\t${}\n} while (${i <= n});"],
  ["if", "if (${n > 0}) {\n\t${}\n}"],
  ["else", "else {\n\t${}\n}"],
  ["switch", "switch (${n}) {\n\tcase ${1}:\n\t\t${}\n\t\tbreak;\n\tdefault:\n\t\tbreak;\n}"],
  ...["int", "float", "double", "char", "return", "break", "continue", "getchar()", "putchar()", "gets()", "puts()", "strlen()", "sqrt()", "pow()"].map((x): [string, string] => [x, x]),
];

/** The symbols phones hide, for each language. */
export const KEYS: Partial<Record<EditorLang, string[]>> = {
  c: ["⇥", "{", "}", "(", ")", ";", '"', "%", "&", "<", ">", "=", "+", "-", "*", "/", "[", "]", "\\n", "#", "!", "|"],
  python: ["⇥", ":", "(", ")", '"', "'", "=", "<", ">", "+", "-", "*", "/", "%", "[", "]", "#", "_"],
  html: ["<", ">", "/", '"', "=", "!", "-", "{", "}", ":", ";", "#", "."],
  css: ["{", "}", ":", ";", "#", ".", "(", ")", "%", "-"],
  javascript: ["⇥", "{", "}", "(", ")", ";", '"', "'", "=", "<", ">", "+", "-", ".", "[", "]", "!", "&", "|"],
  sql: ["*", ",", ";", "(", ")", "'", "=", "<", ">", "%", "_", "."],
};

async function loadLang(lang: EditorLang) {
  switch (lang) {
    case "c":
      return (await import("@codemirror/lang-cpp")).cpp();
    case "python":
      return (await import("@codemirror/lang-python")).python();
    case "html":
      return (await import("@codemirror/lang-html")).html();
    case "css":
      return (await import("@codemirror/lang-css")).css();
    case "javascript":
      return (await import("@codemirror/lang-javascript")).javascript();
    case "sql":
      return (await import("@codemirror/lang-sql")).sql();
  }
}
