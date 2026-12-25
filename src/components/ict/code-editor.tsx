"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type EditorLang = "c" | "python" | "html" | "css" | "javascript" | "sql";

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
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<import("@codemirror/view").EditorView | null>(null);
  const change = useRef(onChange);
  const run = useRef(onRun);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    change.current = onChange;
    run.current = onRun;
  });

  useEffect(() => {
    let dead = false;
    (async () => {
      const [{ EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, placeholder }, { EditorState }, cmds, lang_, search, auto, langMod] = await Promise.all([
        import("@codemirror/view"),
        import("@codemirror/state"),
        import("@codemirror/commands"),
        import("@codemirror/language"),
        import("@codemirror/search"),
        import("@codemirror/autocomplete"),
        loadLang(lang),
      ]);
      if (dead || !host.current) return;
      const theme = EditorView.theme({
        "&": { fontSize: "14px", backgroundColor: "var(--card)", color: "var(--foreground)", minHeight: `${minHeight}px`, ...(maxHeight ? { maxHeight: `${maxHeight}px` } : {}) },
        ".cm-scroller": { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Hind Siliguri', monospace", lineHeight: "1.6" },
        ".cm-content": { caretColor: "var(--foreground)", padding: "10px 0" },
        ".cm-gutters": { backgroundColor: "var(--muted)", color: "var(--muted-foreground)", border: "none" },
        ".cm-activeLine": { backgroundColor: "color-mix(in srgb, var(--foreground) 5%, transparent)" },
        ".cm-activeLineGutter": { backgroundColor: "color-mix(in srgb, var(--foreground) 8%, transparent)" },
        "&.cm-focused": { outline: "none" },
        ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": { backgroundColor: "color-mix(in srgb, #3b82f6 28%, transparent) !important" },
        ".cm-tooltip": { backgroundColor: "var(--card)", border: "1px solid var(--border)", borderRadius: "12px" },
        ".cm-panels": { backgroundColor: "var(--muted)", color: "var(--foreground)" },
      });
      const state = EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          drawSelection(),
          cmds.history(),
          lang_.indentOnInput(),
          lang_.bracketMatching(),
          lang_.foldGutter(),
          lang_.syntaxHighlighting(lang_.defaultHighlightStyle, { fallback: true }),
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
          theme,
          EditorView.lineWrapping,
          EditorState.readOnly.of(!!readOnly),
          EditorView.contentAttributes.of({ "aria-label": label, spellcheck: "false", autocapitalize: "off", autocorrect: "off" }),
          placeholder("…"),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) change.current?.(u.state.doc.toString());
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

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-card", className)}>
      {!readOnly && (
        <div className="nd-scroll-thin flex gap-1 overflow-x-auto border-b border-border bg-muted/60 px-2 py-1.5 md:hidden" aria-label="Symbols">
          {(KEYS[lang] ?? KEYS.c ?? []).map((k) => (
            <button key={k} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(k === "⇥" ? "    " : k)} className="h-8 min-w-8 shrink-0 rounded-lg bg-card px-2 font-mono text-sm shadow-soft active:scale-95">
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
