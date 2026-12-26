"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

import { cn } from "@/lib/utils";

export type EditorLang = "c" | "python" | "html" | "css" | "javascript" | "sql";

/** The site is in its dark theme (the class on <html>, kept in step when it is switched). */
const siteDark = () => document.documentElement.classList.contains("dark");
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
}) {
  const dark = useSyncExternalStore(onTheme, siteDark, () => false) || darkAlways;
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<import("@codemirror/view").EditorView | null>(null);
  const change = useRef(onChange);
  const run = useRef(onRun);
  const cursor = useRef(onCursor);
  // The value may change (a sample, an experiment) while the editor is still loading.
  const latest = useRef(value);
  const [ready, setReady] = useState(false);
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
      const [{ EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, placeholder }, { EditorState, Compartment }, cmds, lang_, search, auto, langMod] = await Promise.all([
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
            "&": { fontSize: `${size}px`, backgroundColor: isDark ? "#0f1115" : "var(--card)", color: isDark ? "#e6e6e6" : "var(--foreground)", minHeight: `${minHeight}px`, ...(maxHeight ? { maxHeight: `${maxHeight}px` } : {}) },
            ".cm-scroller": { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Roboto Mono', 'Noto Sans Mono', 'DejaVu Sans Mono', monospace, 'Hind Siliguri'", lineHeight: "1.6" },
            ".cm-content": { caretColor: isDark ? "#fff" : "var(--foreground)", padding: "10px 0" },
            ".cm-gutters": { backgroundColor: isDark ? "#14171c" : "var(--muted)", color: isDark ? "#6b7280" : "var(--muted-foreground)", border: "none" },
            ".cm-activeLine": { backgroundColor: isDark ? "rgb(255 255 255 / 0.04)" : "color-mix(in srgb, var(--foreground) 5%, transparent)" },
            ".cm-activeLineGutter": { backgroundColor: isDark ? "rgb(255 255 255 / 0.07)" : "color-mix(in srgb, var(--foreground) 8%, transparent)" },
            "&.cm-focused": { outline: "none" },
            ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": { backgroundColor: "color-mix(in srgb, #3b82f6 28%, transparent) !important" },
            ".cm-tooltip": { backgroundColor: isDark ? "#1b1f26" : "var(--card)", color: isDark ? "#e6e6e6" : "inherit", border: "1px solid var(--border)", borderRadius: "12px" },
            ".cm-panels": { backgroundColor: isDark ? "#14171c" : "var(--muted)", color: isDark ? "#e6e6e6" : "var(--foreground)" },
          },
          { dark: isDark },
        ),
      ];
      const comp = new Compartment();
      const wrapComp = new Compartment();
      look.current = { comp, wrapComp, make, wrapExt: EditorView.lineWrapping };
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
          comp.of(make(fontSize, dark || siteDark())),
          wrapComp.of(wrap ? EditorView.lineWrapping : []),
          EditorState.readOnly.of(!!readOnly),
          EditorView.contentAttributes.of({ "aria-label": label, spellcheck: "false", autocapitalize: "off", autocorrect: "off" }),
          placeholder("…"),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) change.current?.(u.state.doc.toString());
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
    if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
  }, [value]);

  const insert = (text: string) => {
    const v = view.current;
    if (!v) return;
    const { from, to } = v.state.selection.main;
    v.dispatch({ changes: { from, to, insert: text }, selection: { anchor: from + text.length } });
    v.focus();
  };
  useEffect(() => {
    if (apiRef) apiRef.current = insert;
  });

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border", dark ? "bg-ide" : "bg-card", className)}>
      {!readOnly && keys && (
        <div className={cn("nd-scroll-thin flex gap-1 overflow-x-auto border-b px-2 py-1.5 md:hidden", dark ? "border-white/10 bg-ide-bar" : "border-border bg-muted/60")} aria-label="Symbols">
          {(KEYS[lang] ?? KEYS.c ?? []).map((k) => (
            <button key={k} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(k === "⇥" ? "    " : k)} className={cn("h-8 min-w-8 shrink-0 rounded-lg px-2 font-mono text-sm active:scale-95", dark ? "bg-white/10 text-white/85" : "bg-card shadow-soft")}>
              {k}
            </button>
          ))}
        </div>
      )}
      <div ref={host} style={{ minHeight }} className={cn(!ready && "animate-pulse bg-muted/50")}>
        {!ready && <pre className="sr-only">{value}</pre>}
      </div>
    </div>
  );
}

const KEYS: Partial<Record<EditorLang, string[]>> = {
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
