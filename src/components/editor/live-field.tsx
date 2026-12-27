"use client";

import { Markdown } from "@tiptap/markdown";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, useEditorState, type Editor, type JSONContent, type NodeViewProps } from "@tiptap/react";
import {
  Bold,
  Code,
  CodeSquare,
  Columns3,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  Link2,
  ListChecks,
  Minus,
  Quote,
  RemoveFormatting,
  Unlink,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Omega,
  ChevronDown,
  Palette,
  Pilcrow,
  Redo2,
  Rows3,
  Sigma,
  Strikethrough,
  Table2,
  Trash2,
  Undo2,
} from "@/components/icons";
import dynamic from "next/dynamic";
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";

import { MathTex } from "@/components/content/math";
import { Popover } from "@/components/ui/popover";
import { gapLabel } from "@/lib/exam/blanks";
import { colorClass, HIGHLIGHTS, TEXT_COLORS } from "@/lib/content/colors";
import { QUICK_SYMBOLS } from "@/lib/math/templates";
import { holdSubmit, onFlush, pendingIn, stagePicture, uploadPending } from "@/lib/upload-pending";
import { PhotoText } from "@/components/photo/photo-text";
import { cn } from "@/lib/utils";

import { fitPastedTables, GapNode, MathBlock, MathInline, QuestionMathInline, questionExtensions } from "./extensions";
import { tidyMarkdown } from "@/lib/content/tidy-md";

const EquationDialog = dynamic(() => import("./equation-dialog").then((m) => m.EquationDialog), { ssr: false });

type Lang = "bn" | "en";
const T = {
  bn: {
    heading: "শিরোনাম", style: "লেখার ধরন", lists: "তালিকা", task: "চেকলিস্ট", quote: "উক্তি", code: "কোড", codeBlock: "কোড ব্লক", rule: "বিভাজক রেখা", link: "লিংক", urlPh: "লিংক পেস্ট করুন বা লিখুন", apply: "বসান", clear: "ফরম্যাট মুছুন",
    eq: "সমীকরণ", chem: "রসায়ন", sym: "প্রতীক", bold: "গাঢ়", italic: "বাঁকা", strike: "কেটে দেওয়া", color: "রং", none: "কোনোটি না", text: "সাধারণ লেখা", h2: "শিরোনাম", h3: "উপশিরোনাম",
    bullet: "বুলেট তালিকা", ordered: "নম্বর তালিকা", table: "টেবিল", image: "ছবি", undo: "আগের অবস্থা", redo: "আবার করুন", full: "বড় করে", small: "ছোট করুন",
    uploading: "ছবি যাচ্ছে…", failed: "ছবি যায়নি, আবার চেষ্টা করুন", badType: "JPG, PNG বা WebP ছবি দিন", tooLarge: "ছবিটা ৫ MB-এর বেশি", rowAbove: "উপরে সারি", rowBelow: "নিচে সারি", colLeft: "বাঁয়ে কলাম", colRight: "ডানে কলাম", delRow: "সারি মুছুন", delCol: "কলাম মুছুন", delTable: "টেবিল মুছুন", header: "শিরোনাম সারি",
  },
  en: {
    heading: "Heading", style: "Text style", lists: "Lists", task: "Checklist", quote: "Quote", code: "Code", codeBlock: "Code block", rule: "Divider", link: "Link", urlPh: "Paste or type a link", apply: "Apply", clear: "Clear formatting",
    eq: "Equation", chem: "Chemistry", sym: "Symbols", bold: "Bold", italic: "Italic", strike: "Strikethrough", color: "Colour", none: "None", text: "Text", h2: "Heading", h3: "Subheading",
    bullet: "Bulleted list", ordered: "Numbered list", table: "Table", image: "Image", undo: "Undo", redo: "Redo", full: "Full screen", small: "Exit full screen",
    uploading: "Uploading…", failed: "Upload failed, try again", badType: "Use a JPG, PNG or WebP picture", tooLarge: "The picture is over 5 MB", rowAbove: "Row above", rowBelow: "Row below", colLeft: "Column left", colRight: "Column right", delRow: "Delete row", delCol: "Delete column", delTable: "Delete table", header: "Header row",
  },
};

type EditMath = { pos: number | null; tex: string; display: boolean; chem?: boolean };

/** A typeset equation inside the field; tapping it opens the equation editor of *this* field. */
function MathView({ node, getPos, extension }: NodeViewProps) {
  const block = node.type.name === "mathBlock";
  const open = () => {
    const pos = typeof getPos === "function" ? getPos() : null;
    if (typeof pos === "number") (extension.options as { onEdit?: (d: EditMath) => void }).onEdit?.({ pos, tex: node.attrs.tex, display: block });
  };
  return (
    <NodeViewWrapper as={block ? "div" : "span"} className={block ? "nd-math nd-math-block" : "nd-math"} onClick={open} data-math={node.attrs.tex}>
      <MathTex tex={node.attrs.tex || "\\square"} display={block} />
    </NodeViewWrapper>
  );
}
const withView = <X extends typeof QuestionMathInline | typeof MathBlock>(base: X) =>
  base.extend({
    addOptions: () => ({ onEdit: undefined as undefined | ((d: EditMath) => void) }),
    addNodeView: () => ReactNodeViewRenderer(MathView),
  });
const ViewMathInline = withView(QuestionMathInline);
/** Posts store inline maths as `$$…$$` (a lone `$` there is usually money). */
const ViewPostMathInline = withView(MathInline);
const ViewMathBlock = withView(MathBlock);

/* One-line fields (options, short answers) are plain text with `$…$` maths, as the exam shows them. */
const MATH_RE = /\$\$([^$]+?)\$\$|\$([^$\n]+?)\$/g;
function lineToDoc(text: string): JSONContent {
  const content: JSONContent[] = [];
  let last = 0;
  for (const m of text.matchAll(MATH_RE)) {
    if (m.index! > last) content.push({ type: "text", text: text.slice(last, m.index) });
    content.push({ type: "mathInline", attrs: { tex: (m[1] ?? m[2]).trim() } });
    last = m.index! + m[0].length;
  }
  if (last < text.length) content.push({ type: "text", text: text.slice(last) });
  return { type: "doc", content: [{ type: "paragraph", content }] };
}
function docToLine(e: Editor): string {
  let out = "";
  e.state.doc.descendants((n) => {
    if (n.type.name === "mathInline" || n.type.name === "mathBlock") out += `$${n.attrs.tex}$`;
    else if (n.isText) out += n.text;
    else if (n.type.name === "paragraph" && out) out += " ";
    return true;
  });
  return out.replace(/\s+$/, "");
}
/** Markdown from the editor, with the HTML entities it adds for `<`, `>` and `&` turned back (raw HTML is never rendered). */
const cleanMd = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\n+$/, "");

export type LiveFieldApi = {
  /** Put blank `n` at the cursor; returns the text that was selected (it becomes the blank's answer). */
  insertGap: (n: number) => string;
  /** The text selected right now. */
  selectedText: () => string;
  focus: () => void;
};

/**
 * The question editor's text field: what you write is shown the way the exam will show it, right
 * here — typeset equations, chemistry, bold and colours, headings, lists, tables and images, and
 * blanks as chips. No preview tab. Undo/redo, and table rows and columns from the toolbar.
 * Stored as Markdown with `$…$` maths and `[[n]]` blanks (one-line fields: plain text and `$…$`).
 */
export function LiveField({
  value,
  onChange,
  lang,
  rows = 4,
  placeholder,
  compact = false,
  images = true,
  folder = "questions",
  label,
  className,
  invalid,
  tools,
  apiRef,
  gaps = false,
  onGapClick,
  post = false,
}: {
  /** A post (Q&A, answers): `$$…$$` inline maths, no blanks, images go to `folder`. */
  post?: boolean;
  value: string;
  onChange: (v: string) => void;
  lang: Lang;
  rows?: number;
  placeholder?: string;
  /** One line (options, answers): equation and symbols only. */
  compact?: boolean;
  images?: boolean;
  folder?: string;
  label?: ReactNode;
  className?: string;
  invalid?: boolean;
  /** Extra buttons at the start of the toolbar (e.g. "Blank" in the gap editor). */
  tools?: ReactNode;
  apiRef?: React.Ref<LiveFieldApi>;
  /** `[[n]]` are blanks (the fill-in-the-blank stem). */
  gaps?: boolean;
  onGapClick?: (n: number) => void;
}) {
  const t = T[lang];
  const [eq, setEq] = useState<EditMath | null>(null);
  const [sym, setSym] = useState(false);
  const [colors, setColors] = useState(false);
  const [linking, setLinking] = useState(false);
  const [url, setUrl] = useState("");
  const [full, setFull] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const last = useRef(value);
  const onChangeRef = useRef(onChange);
  const gapClick = useRef(onGapClick);
  useEffect(() => {
    onChangeRef.current = onChange;
    gapClick.current = onGapClick;
  });

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      ...questionExtensions().filter((x) => !["mathInline", "mathBlock", "gapSlot"].includes(x.name)),
      ...(gaps ? [GapNode.configure({ label: (n: number) => gapLabel(n, lang === "bn") })] : []),
      (post ? ViewPostMathInline : ViewMathInline).configure({ onEdit: setEq }),
      ViewMathBlock.configure({ onEdit: setEq }),
      ...(compact ? [] : [Markdown]),
      Placeholder.configure({ placeholder: placeholder ?? "" }),
    ],
    content: compact ? lineToDoc(value) : value,
    ...(compact ? {} : { contentType: "markdown" as const }),
    editorProps: {
      attributes: {
        class: cn("nd-live prose-nd nd-editor outline-none", compact ? "nd-live-one px-3 py-2.5" : "px-4 py-3"),
        style: compact ? "" : `min-height:${Math.max(2, rows) * 1.7}rem`,
        spellcheck: "true",
        ...(invalid ? { "aria-invalid": "true" } : {}),
      },
      transformPastedHTML: fitPastedTables,
      handleKeyDown: (_v, e) => compact && e.key === "Enter",
      handleClickOn: (_v, _pos, node) => {
        if (node.type.name === GapNode.name) {
          gapClick.current?.(Number(node.attrs.n));
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: e }) => {
      const v = compact ? docToLine(e) : cleanMd(tidyMarkdown(e.getMarkdown()));
      last.current = v;
      onChangeRef.current(v);
    },
  });

  // A new value from outside (renumbered blanks, a reset): load it, keep the cursor near where it was.
  useEffect(() => {
    if (!editor || value === last.current) return;
    last.current = value;
    const at = editor.state.selection.from;
    if (compact) editor.commands.setContent(lineToDoc(value), { emitUpdate: false });
    else editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
    editor.commands.setTextSelection(Math.min(at, editor.state.doc.content.size));
  }, [editor, value, compact]);

  useImperativeHandle(
    apiRef,
    () => ({
      insertGap: (n: number) => {
        if (!editor) return "";
        const { from, to } = editor.state.selection;
        const picked = editor.state.doc.textBetween(from, to, " ").trim();
        // A space after the blank, unless the sentence goes on with a space or punctuation (। , . ?).
        const next = editor.state.doc.textBetween(to, Math.min(to + 1, editor.state.doc.content.size), " ");
        const space = next && !/^[\s।,.;:?!)\]]/.test(next) ? [{ type: "text", text: " " }] : next ? [] : [{ type: "text", text: " " }];
        editor.chain().focus().insertContentAt({ from, to }, [{ type: "gapSlot", attrs: { n } }, ...space]).run();
        return picked;
      },
      selectedText: () => (editor ? editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, " ").trim() : ""),
      focus: () => editor?.commands.focus(),
    }),
    [editor],
  );

  const st = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            strike: e.isActive("strike"),
            h: ([2, 3, 4, 5, 6] as const).find((level) => e.isActive("heading", { level })) ?? 0,
            ul: e.isActive("bulletList"),
            ol: e.isActive("orderedList"),
            task: e.isActive("taskList"),
            quote: e.isActive("blockquote"),
            code: e.isActive("code"),
            codeBlock: e.isActive("codeBlock"),
            link: e.isActive("link"),
            table: e.isActive("table"),
            undo: e.can().undo(),
            redo: e.can().redo(),
            color: e.getAttributes("ndColor").color as string | undefined,
          }
        : null,
  });

  const openEq = (chem = false) => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const picked = editor.state.doc.textBetween(from, to, " ");
    setEq({ pos: null, tex: picked, display: false, chem });
  };
  const insertEq = (tex: string, display: boolean) => {
    if (!editor || !eq) return;
    const node = { type: display && !compact ? "mathBlock" : "mathInline", attrs: { tex } };
    if (eq.pos === null) editor.chain().focus().insertContent(node).run();
    else {
      const old = editor.state.doc.nodeAt(eq.pos);
      editor.chain().focus().insertContentAt({ from: eq.pos, to: eq.pos + (old?.nodeSize ?? 0) }, node).run();
    }
  };
  // A picture stays on this device as a preview until the form is sent (lib/upload-pending.ts).
  const pickImage = (f: File | undefined) => {
    if (!f || !editor) return;
    if (!f.type.startsWith("image/") || f.type === "image/gif" || f.type === "image/svg+xml") {
      setBusy(t.badType);
      setTimeout(() => setBusy(null), 4000);
      return;
    }
    editor.chain().focus().insertContent({ type: "image", attrs: { src: stagePicture(f), alt: "" } }).run();
  };

  /** Upload this field's waiting pictures and put their keys into its text (before the form is sent). */
  const flush = async () => {
    if (!editor || compact) return;
    const md = editor.getMarkdown();
    if (!pendingIn(md).length) return;
    setBusy(t.uploading);
    try {
      const { keys } = await uploadPending(md, folder);
      const tr = editor.state.tr;
      editor.state.doc.descendants((node, pos) => {
        const key = node.type.name === "image" ? keys.get(node.attrs.src as string) : undefined;
        if (key) tr.setNodeMarkup(pos, undefined, { ...node.attrs, src: key });
      });
      if (tr.docChanged) editor.view.dispatch(tr);
      const v = cleanMd(tidyMarkdown(editor.getMarkdown()));
      last.current = v;
      onChangeRef.current(v);
      setBusy(null);
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      setBusy(/type/.test(code) ? t.badType : /large/.test(code) ? t.tooLarge : t.failed);
      setTimeout(() => setBusy(null), 4000);
      throw err;
    }
  };
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const form = boxRef.current?.closest("form");
    if (!form || !images || compact) return;
    const off1 = onFlush(form, () => flushRef.current());
    const off2 = holdSubmit(form, () => !!editor && pendingIn(editor.getMarkdown()).length > 0, () => flushRef.current(), () => {});
    return () => {
      off1();
      off2();
    };
  }, [editor, images, compact]);

  const c = () => editor!.chain().focus();

  return (
    <div ref={boxRef} className={cn("flex min-w-0 flex-col gap-1.5", full && "fixed inset-0 z-[65] overflow-y-auto bg-card p-3 sm:p-6", className)}>
      {label}
      <div className={cn("flex min-w-0 flex-col rounded-2xl bg-muted ring-1 ring-transparent transition focus-within:bg-card focus-within:ring-foreground/20", invalid && "ring-2 ring-danger", full && "flex-1")}>
        {!compact && (
          // Undo/redo fixed at the left, full screen at the right; everything between scrolls.
          <div className="flex items-center border-b border-border/60 px-1 py-1">
            <div className="flex shrink-0 items-center gap-0.5 border-r border-border/60 pr-1">
              <Tool title={t.undo} disabled={!st?.undo} onClick={() => c().undo().run()}><Undo2 className="size-4" /></Tool>
              <Tool title={t.redo} disabled={!st?.redo} onClick={() => c().redo().run()}><Redo2 className="size-4" /></Tool>
            </div>
            <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto px-1">
              {tools}
              <Tool title={t.eq} onClick={() => openEq(false)}><Sigma className="size-4" /></Tool>
              <Tool title={t.sym} on={sym} onClick={() => setSym((x) => !x)}><Omega className="size-4" /></Tool>
              <Sep />
              <Tool title={t.bold} on={st?.bold} onClick={() => c().toggleBold().run()}><Bold className="size-4" /></Tool>
              <Tool title={t.italic} on={st?.italic} onClick={() => c().toggleItalic().run()}><Italic className="size-4" /></Tool>
              <Tool title={t.strike} on={st?.strike} onClick={() => c().toggleStrike().run()}><Strikethrough className="size-4" /></Tool>
              <Tool title={t.color} on={colors || !!st?.color} onClick={() => setColors((x) => !x)}><Palette className="size-4" /></Tool>
              <Tool title={t.link} on={linking || !!st?.link} onClick={() => (st?.link ? c().unsetLink().run() : (setUrl(""), setLinking(true)))}>{st?.link ? <Unlink className="size-4" /> : <Link2 className="size-4" />}</Tool>
              <Sep />
              <Menu icon={st?.h ? HEADS[st.h - 2].icon : Pilcrow} label={t.style} on={!!st?.h}>
                {(close) => (
                  <>
                    <MenuItem icon={Pilcrow} label={t.text} on={!st?.h} onClick={() => (c().setParagraph().run(), close())} />
                    {HEADS.map((h) => (
                      <MenuItem key={h.level} icon={h.icon} label={`${t.heading} ${h.level.toLocaleString(lang === "bn" ? "bn-BD" : "en-US")}`} on={st?.h === h.level} onClick={() => (c().toggleHeading({ level: h.level }).run(), close())} />
                    ))}
                  </>
                )}
              </Menu>
              <Menu icon={st?.ol ? ListOrdered : st?.task ? ListChecks : List} label={t.lists} on={!!(st?.ul || st?.ol || st?.task)}>
                {(close) => (
                  <>
                    <MenuItem icon={List} label={t.bullet} on={st?.ul} onClick={() => (c().toggleBulletList().run(), close())} />
                    <MenuItem icon={ListOrdered} label={t.ordered} on={st?.ol} onClick={() => (c().toggleOrderedList().run(), close())} />
                    <MenuItem icon={ListChecks} label={t.task} on={st?.task} onClick={() => (c().toggleTaskList().run(), close())} />
                  </>
                )}
              </Menu>
              <Tool title={t.quote} on={st?.quote} onClick={() => c().toggleBlockquote().run()}><Quote className="size-4" /></Tool>
              <Tool title={t.code} on={st?.code} onClick={() => c().toggleCode().run()}><Code className="size-4" /></Tool>
              <Tool title={t.codeBlock} on={st?.codeBlock} onClick={() => c().toggleCodeBlock().run()}><CodeSquare className="size-4" /></Tool>
              <Tool title={t.rule} onClick={() => c().setHorizontalRule().run()}><Minus className="size-4" /></Tool>
              <Tool title={t.table} on={st?.table} onClick={() => (st?.table ? null : c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}><Table2 className="size-4" /></Tool>
              <PhotoText compact lang={lang} onText={(x) => c().insertContent(x.split(/\n+/).filter((l) => l.trim()).map((l) => ({ type: "paragraph", content: [{ type: "text", text: l.trim() }] }))).run()} />
              {images && <Tool title={t.image} onClick={() => file.current?.click()}><ImagePlus className="size-4" /></Tool>}
              <Tool title={t.clear} onClick={() => c().unsetAllMarks().clearNodes().run()}><RemoveFormatting className="size-4" /></Tool>
            </div>
            <div className="shrink-0 border-l border-border/60 pl-1">
              <Tool title={full ? t.small : t.full} onClick={() => setFull((x) => !x)}>{full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</Tool>
            </div>
          </div>
        )}
        {linking && !compact && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const u = url.trim();
              if (u) c().extendMarkRange("link").setLink({ href: /^(https?:|mailto:|\/)/.test(u) ? u : `https://${u}` }).run();
              setLinking(false);
            }}
            className="flex items-center gap-2 border-b border-border/60 px-2 py-1.5"
          >
            <Link2 className="size-4 shrink-0 text-muted-foreground" />
            <input autoFocus value={url} onChange={(e) => setUrl(e.target.value)} placeholder={t.urlPh} className="h-9 min-w-0 flex-1 rounded-lg bg-card px-2 text-sm outline-none" />
            <button className="h-9 shrink-0 rounded-full bg-foreground px-3 text-xs font-semibold text-background">{t.apply}</button>
          </form>
        )}
        {/* Inside a table: rows and columns, one tap each. */}
        {!compact && st?.table && (
          <div className="flex flex-wrap items-center gap-1 border-b border-border/60 bg-card/60 px-1.5 py-1 text-xs font-semibold">
            {(
              [
                [t.rowAbove, Rows3, () => c().addRowBefore().run()],
                [t.rowBelow, Rows3, () => c().addRowAfter().run()],
                [t.colLeft, Columns3, () => c().addColumnBefore().run()],
                [t.colRight, Columns3, () => c().addColumnAfter().run()],
                [t.delRow, Trash2, () => c().deleteRow().run()],
                [t.delCol, Trash2, () => c().deleteColumn().run()],
                [t.delTable, Trash2, () => c().deleteTable().run()],
              ] as const
            ).map(([label, Icon, run], i) => (
              <button key={label} type="button" onMouseDown={keep} onClick={run} className={cn("inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 hover:bg-muted", i >= 4 && "text-danger")}>
                <Icon className="size-3.5" /> {label}
              </button>
            ))}
          </div>
        )}
        {colors && !compact && editor && (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-border/60 px-2 py-1.5">
            <Swatch label={t.none} on={!st?.color} onClick={() => c().unsetMark("ndColor").unsetMark("ndHighlight").run()}>A</Swatch>
            {TEXT_COLORS.map((x) => (
              <Swatch key={x} label={x} on={st?.color === x} className={colorClass("color", x)} onClick={() => c().setMark("ndColor", { color: x }).run()}>A</Swatch>
            ))}
            <span className="mx-1 h-5 w-px bg-border" aria-hidden />
            {HIGHLIGHTS.map((x) => (
              <Swatch key={x} label={x} onClick={() => c().setMark("ndHighlight", { color: x }).run()}>
                <span className={cn("rounded px-1", colorClass("mark", x))}>A</span>
              </Swatch>
            ))}
          </div>
        )}
        {sym && (
          <div className="flex flex-wrap gap-1 border-b border-border/60 px-2 py-1.5">
            {QUICK_SYMBOLS.map((s) => (
              <button key={s} type="button" onMouseDown={keep} onClick={() => editor?.chain().focus().insertContent(s).run()} className="grid h-8 min-w-8 place-items-center rounded-lg bg-card px-1.5 text-[15px] shadow-soft hover:bg-muted">
                {s}
              </button>
            ))}
          </div>
        )}
        <div className={cn("flex min-w-0 items-start", compact && "items-center pr-1")}>
          <EditorContent editor={editor} className={cn("min-w-0 flex-1", full && "min-h-[60dvh]")} />
          {compact && (
            <>
              <Tool title={t.eq} onClick={() => openEq(false)}><Sigma className="size-4" /></Tool>
              <Tool title={t.sym} on={sym} onClick={() => setSym((x) => !x)}><Omega className="size-4" /></Tool>
            </>
          )}
        </div>
      </div>
      {busy && <p className="px-1 text-xs text-muted-foreground">{busy}</p>}
      {images && !compact && <input ref={file} type="file" accept="image/*" hidden onChange={(e) => pickImage(e.target.files?.[0])} />}
      {eq && <EquationDialog lang={lang} initial={eq.tex || undefined} display={eq.display} chemistry={eq.chem} onInsert={insertEq} onClose={() => setEq(null)} />}
    </div>
  );
}

const keep = (e: React.MouseEvent) => e.preventDefault();
const Sep = () => <span className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden />;

function Tool({ title, onClick, on = false, disabled, children }: { title: string; onClick: () => void; on?: boolean; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={on}
      disabled={disabled}
      onMouseDown={keep}
      onClick={onClick}
      className={cn("grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-card hover:text-foreground disabled:opacity-35", on && "bg-card text-foreground shadow-soft")}
    >
      {children}
    </button>
  );
}

function Swatch({ label, on, className, onClick, children }: { label: string; on?: boolean; className?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} onMouseDown={keep} onClick={onClick} className={cn("grid size-8 place-items-center rounded-lg border bg-card text-sm font-bold transition hover:scale-105", on ? "border-primary" : "border-border", className)}>
      {children}
    </button>
  );
}

const HEADS = [
  { level: 2, icon: Heading2 },
  { level: 3, icon: Heading3 },
  { level: 4, icon: Heading4 },
  { level: 5, icon: Heading5 },
  { level: 6, icon: Heading6 },
] as const;

/** A toolbar button that opens a small list (text style, lists); closes on a tap anywhere else. */
function Menu({ icon: Icon, label, on, children }: { icon: React.ComponentType<{ className?: string }>; label: string; on?: boolean; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={btn}
        type="button"
        title={label}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onMouseDown={keep}
        onClick={() => setOpen((o) => !o)}
        className={cn("inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full px-2 text-muted-foreground transition hover:bg-card hover:text-foreground", (on || open) && "bg-card text-foreground shadow-soft")}
      >
        <Icon className="size-4" />
        <ChevronDown className="size-3 opacity-60" />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={btn} width={208} className="p-1.5">
        <div role="menu" onMouseDown={keep} className="flex flex-col">
          {children(() => setOpen(false))}
        </div>
      </Popover>
    </>
  );
}

function MenuItem({ icon: Icon, label, on, onClick }: { icon: React.ComponentType<{ className?: string }>; label: string; on?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="menuitem" onMouseDown={keep} onClick={onClick} className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted", on && "bg-muted font-semibold")}>
      <Icon className="size-4 shrink-0" /> {label}
    </button>
  );
}
