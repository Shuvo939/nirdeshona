"use client";

import { Markdown } from "@tiptap/markdown";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, useEditorState, type Editor, type NodeViewProps } from "@tiptap/react";
import dynamic from "next/dynamic";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  Bold,
  ChevronDown,
  Code,
  CodeSquare,
  Columns3,
  FileCode2,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  ImagePlus,
  ImageUp,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Maximize2,
  Minimize2,
  Minus,
  Palette,
  Pilcrow,
  Plus,
  MessageSquareQuote,
  Quote,
  Redo2,
  RemoveFormatting,
  Rows3,
  Strikethrough,
  Table2,
  Trash2,
  Undo2,
  Unlink,
  type LucideIcon,
  Sigma,
} from "@/components/icons";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { ExercisePicker } from "@/components/admin/exercise-picker";
import { lockScroll } from "@/lib/browser/scroll-lock";
import { colorClass, HIGHLIGHTS, TEXT_COLORS } from "@/lib/content/colors";
import { holdSubmit, onFlush, pendingIn, stagePicture, uploadPending } from "@/lib/upload-pending";
import { PhotoText } from "@/components/photo/photo-text";
import { cn } from "@/lib/utils";

import { MathTex } from "@/components/content/math";

import { editorExtensions, fitPastedTables, MathBlock, MathInline, tidyMarkdown } from "./extensions";

const QuotePicker = dynamic(() => import("@/components/quotes/quote-picker").then((m) => m.QuotePicker), { ssr: false });
const EquationDialog = dynamic(() => import("./equation-dialog").then((m) => m.EquationDialog), { ssr: false });

/** Asks the editor to open the equation editor for an existing maths node (its position). */
const EDIT_MATH = "nd:edit-math";

function MathView({ node, getPos, editor }: NodeViewProps) {
  const block = node.type.name === "mathBlock";
  const open = () => {
    const pos = typeof getPos === "function" ? getPos() : null;
    // Sent to this editor only (a page can hold several editors).
    if (typeof pos === "number") editor.view.dom.dispatchEvent(new CustomEvent(EDIT_MATH, { detail: { pos, tex: node.attrs.tex, display: block } }));
  };
  return (
    <NodeViewWrapper as={block ? "div" : "span"} className={block ? "nd-math nd-math-block" : "nd-math"} onClick={open} data-math={node.attrs.tex}>
      <MathTex tex={node.attrs.tex || "\\square"} display={block} />
    </NodeViewWrapper>
  );
}
const mathExtensions = [MathInline.extend({ addNodeView: () => ReactNodeViewRenderer(MathView) }), MathBlock.extend({ addNodeView: () => ReactNodeViewRenderer(MathView) })];

export type RichEditorProps = {
  name: string;
  defaultValue?: string;
  folder?: string;
  rows?: number;
  exercises?: boolean;
  onChange?: (value: string) => void;
  placeholder?: string;
  locale?: "bn" | "en";
};

const L = {
  en: {
    paragraph: "Text", h2: "Heading 2", h3: "Heading 3", h4: "Heading 4", h5: "Heading 5", h6: "Heading 6", bold: "Bold", italic: "Italic", strike: "Strikethrough", code: "Inline code",
    link: "Link", unlink: "Remove link", bullet: "Bulleted list", ordered: "Numbered list", task: "Checklist", quote: "Quote", codeBlock: "Code block",
    rule: "Divider", table: "Table", image: "Image", exercise: "Exercise", undo: "Undo", redo: "Redo", source: "Markdown", visual: "Visual",
    full: "Full screen", exitFull: "Exit full screen", words: "words", chars: "characters", uploading: "Uploading…", apply: "Apply", urlPh: "Paste or type a link",
    rowAbove: "Row above", rowBelow: "Row below", colLeft: "Column left", colRight: "Column right", delRow: "Delete row", delCol: "Delete column", delTable: "Delete table",
    slashEmpty: "No matching block", slashHint: "Type / for blocks", math: "Equation",
    style: "Text style", color: "Colour", textColor: "Text colour", highlight: "Highlight", none: "None", clear: "Clear formatting", lists: "Lists", insert: "Insert",
    indent: "Indent", outdent: "Outdent", saying: "Quote from the quotes pages",
    pending: "Pictures upload when you save",
    alt: "Picture description", altPh: "What the picture shows (for readers who can't see it)", delImage: "Remove picture", replaceImage: "Change picture",
    upType: "This kind of picture can't be used — choose a JPG, PNG or WebP.", upLarge: "The picture is too large (up to 5 MB).", upStore: "Pictures can't be saved right now. Please try again in a moment.", upFail: "The picture didn't upload. Please try again.",
    gray: "Grey", red: "Red", orange: "Orange", green: "Green", blue: "Blue", purple: "Purple", yellow: "Yellow", pink: "Pink",
  },
  bn: {
    paragraph: "সাধারণ লেখা", h2: "শিরোনাম ২", h3: "শিরোনাম ৩", h4: "শিরোনাম ৪", h5: "শিরোনাম ৫", h6: "শিরোনাম ৬", bold: "গাঢ়", italic: "বাঁকা", strike: "কেটে দেওয়া", code: "কোড",
    link: "লিংক", unlink: "লিংক সরান", bullet: "বুলেট তালিকা", ordered: "নম্বর তালিকা", task: "চেকলিস্ট", quote: "উক্তি", codeBlock: "কোড ব্লক",
    rule: "বিভাজক রেখা", table: "টেবিল", image: "ছবি", exercise: "অনুশীলনী", undo: "আগের অবস্থা", redo: "আবার করুন", source: "Markdown", visual: "এডিটর",
    full: "পূর্ণ পর্দা", exitFull: "পূর্ণ পর্দা বন্ধ", words: "শব্দ", chars: "অক্ষর", uploading: "আপলোড হচ্ছে…", apply: "বসান", urlPh: "লিংক পেস্ট করুন বা লিখুন",
    rowAbove: "উপরে সারি", rowBelow: "নিচে সারি", colLeft: "বাঁয়ে কলাম", colRight: "ডানে কলাম", delRow: "সারি মুছুন", delCol: "কলাম মুছুন", delTable: "টেবিল মুছুন",
    slashEmpty: "মেলে এমন কিছু নেই", slashHint: "ব্লক যোগ করতে / লিখুন", math: "সমীকরণ",
    style: "লেখার ধরন", color: "রং", textColor: "লেখার রং", highlight: "হাইলাইট", none: "কোনোটি না", clear: "ফরম্যাট মুছুন", lists: "তালিকা", insert: "যোগ করুন",
    indent: "ভেতরে সরান", outdent: "বাইরে সরান", saying: "বাণী থেকে",
    pending: "সেভ বা জমা দিলে ছবি আপলোড হবে",
    alt: "ছবির বর্ণনা", altPh: "ছবিতে কী আছে (যাঁরা দেখতে পান না তাঁদের জন্য)", delImage: "ছবি সরান", replaceImage: "ছবি বদলান",
    upType: "এই ধরনের ছবি দেওয়া যায় না — JPG, PNG বা WebP দিন।", upLarge: "ছবিটা অনেক বড় (৫ MB পর্যন্ত)।", upStore: "এখন ছবি রাখা যাচ্ছে না, একটু পরে আবার চেষ্টা করুন।", upFail: "ছবি আপলোড হয়নি, আবার চেষ্টা করুন।",
    gray: "ধূসর", red: "লাল", orange: "কমলা", green: "সবুজ", blue: "নীল", purple: "বেগুনি", yellow: "হলুদ", pink: "গোলাপি",
  },
};
type Labels = (typeof L)["en"];

type Block = { id: string; icon: LucideIcon; label: keyof Labels; keys: string; run: (e: Editor) => void };

const HEADINGS = [
  { level: 2, icon: Heading2 },
  { level: 3, icon: Heading3 },
  { level: 4, icon: Heading4 },
  { level: 5, icon: Heading5 },
  { level: 6, icon: Heading6 },
] as const;

const BLOCKS: Block[] = [
  { id: "p", icon: Pilcrow, label: "paragraph", keys: "text paragraph lekha", run: (e) => e.chain().focus().setParagraph().run() },
  ...HEADINGS.map(({ level, icon }): Block => ({
    id: `h${level}`,
    icon,
    label: `h${level}`,
    keys: `h${level} heading title shironam`,
    run: (e) => e.chain().focus().setHeading({ level }).run(),
  })),
  { id: "ul", icon: List, label: "bullet", keys: "bullet list ul", run: (e) => e.chain().focus().toggleBulletList().run() },
  { id: "ol", icon: ListOrdered, label: "ordered", keys: "numbered ordered list ol", run: (e) => e.chain().focus().toggleOrderedList().run() },
  { id: "task", icon: ListChecks, label: "task", keys: "todo task checklist check", run: (e) => e.chain().focus().toggleTaskList().run() },
  { id: "quote", icon: Quote, label: "quote", keys: "quote blockquote", run: (e) => e.chain().focus().toggleBlockquote().run() },
  { id: "code", icon: CodeSquare, label: "codeBlock", keys: "code block pre", run: (e) => e.chain().focus().toggleCodeBlock().run() },
  { id: "hr", icon: Minus, label: "rule", keys: "divider hr rule line", run: (e) => e.chain().focus().setHorizontalRule().run() },
  { id: "table", icon: Table2, label: "table", keys: "table grid", run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  // Opens the equation editor (it listens for this event); the new equation goes where the cursor is.
  { id: "math", icon: Sigma, label: "math", keys: "math equation formula somikoron sutro chemistry ce", run: (e) => e.view.dom.dispatchEvent(new CustomEvent(EDIT_MATH, { detail: { pos: null, tex: "", display: true } })) },
];

const keep = (e: React.MouseEvent) => e.preventDefault(); // keep the editor's selection while clicking toolbar items

function Btn({ icon: Icon, label, onClick, active, disabled }: { icon: LucideIcon; label: string; onClick: () => void; active?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={keep}
      onClick={onClick}
      className={cn("grid size-8 shrink-0 place-items-center rounded-lg transition hover:bg-card disabled:opacity-35", active && "bg-card text-primary shadow-soft")}
    >
      <Icon className="size-4" />
    </button>
  );
}
const Sep = () => <span className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden />;

/**
 * Toolbar button with a small menu. The menu is portalled to <body> with fixed coordinates, so the
 * scrolling toolbar, the sticky header and the bubble menu's transform can't clip or shift it.
 */
function Drop({ icon: Icon, label, active, disabled, width = 224, children }: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  width?: number;
  children: (close: () => void) => ReactNode;
}) {
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setAt(null), []);
  const open = !!at;
  const place = useCallback((r: DOMRect) => ({ top: r.bottom + 6, left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)) }), [width]);

  useEffect(() => {
    if (!open) return;
    const inside = (t: EventTarget | null) => t instanceof Node && (panel.current?.contains(t) || btn.current?.contains(t));
    const onDown = (e: MouseEvent) => !inside(e.target) && close();
    // Follow the button when the page or toolbar scrolls; close once it's out of view.
    const onScroll = (e: Event) => {
      if (e.target instanceof Node && panel.current?.contains(e.target)) return;
      const r = btn.current?.getBoundingClientRect();
      if (!r || r.bottom < 0 || r.top > window.innerHeight) return close();
      setAt(place(r));
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open, close, place]);

  function toggle() {
    if (at) return close();
    const r = btn.current?.getBoundingClientRect();
    if (r) setAt(place(r));
  }

  return (
    <>
      <button
        ref={btn}
        type="button"
        title={label}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={!!at}
        disabled={disabled}
        onMouseDown={keep}
        onClick={toggle}
        className={cn(
          "inline-flex h-8 shrink-0 items-center gap-0.5 rounded-lg px-1.5 transition hover:bg-card disabled:opacity-35",
          (active || at) && "bg-card text-primary shadow-soft",
        )}
      >
        <Icon className="size-4" />
        <ChevronDown className="size-3 opacity-60" />
      </button>
      {at &&
        createPortal(
          <div ref={panel} role="menu" onMouseDown={keep} style={{ top: at.top, left: at.left, width }} className="fixed z-[70] rounded-xl border border-border bg-card p-1.5 text-foreground shadow-float">
            {children(close)}
          </div>,
          document.body,
        )}
    </>
  );
}

function Item({ icon: Icon, label, active, onClick }: { icon: LucideIcon; label: string; active?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="menuitem"
      onMouseDown={keep}
      onClick={onClick}
      className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-muted", active && "bg-muted font-semibold text-primary")}
    >
      <Icon className="size-4 shrink-0" /> {label}
    </button>
  );
}

/** Text colour and highlight swatches; one menu so the palette stays small and consistent. */
function ColorMenu({ editor, t, color, highlight, close }: { editor: Editor; t: Labels; color?: string; highlight?: string; close: () => void }) {
  const run = (f: () => void) => {
    f();
    close();
  };
  const swatch = "grid size-8 place-items-center rounded-lg border text-sm font-bold transition hover:scale-105";
  return (
    <div className="space-y-2 p-1">
      <p className="text-xs font-semibold text-muted-foreground">{t.textColor}</p>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" title={t.none} aria-label={t.none} onMouseDown={keep} onClick={() => run(() => editor.chain().focus().unsetMark("ndColor").run())} className={cn(swatch, !color ? "border-primary" : "border-border")}>
          A
        </button>
        {TEXT_COLORS.map((c) => (
          <button key={c} type="button" title={t[c]} aria-label={t[c]} onMouseDown={keep} onClick={() => run(() => editor.chain().focus().setMark("ndColor", { color: c }).run())} className={cn(swatch, colorClass("color", c), color === c ? "border-primary" : "border-border")}>
            A
          </button>
        ))}
      </div>
      <p className="pt-1 text-xs font-semibold text-muted-foreground">{t.highlight}</p>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" title={t.none} aria-label={t.none} onMouseDown={keep} onClick={() => run(() => editor.chain().focus().unsetMark("ndHighlight").run())} className={cn(swatch, "text-muted-foreground", !highlight ? "border-primary" : "border-border")}>
          ⌀
        </button>
        {HIGHLIGHTS.map((c) => (
          <button key={c} type="button" title={t[c]} aria-label={t[c]} onMouseDown={keep} onClick={() => run(() => editor.chain().focus().setMark("ndHighlight", { color: c }).run())} className={cn(swatch, highlight === c ? "border-primary" : "border-border")}>
            <span className={cn("rounded px-1", colorClass("mark", c))}>A</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * What-you-see editor for the site's Markdown (articles, blog, lessons, questions). The text is
 * styled exactly as on the page while writing; the form still receives Markdown in a hidden field,
 * so saving, autosave and rendering are unchanged. "Markdown" switches to the raw text.
 */
export default function RichEditor({ name, defaultValue = "", folder = "articles", rows = 18, exercises = true, onChange, placeholder, locale = "en" }: RichEditorProps) {
  const t = L[locale];
  const [markdown, setMarkdown] = useState(defaultValue);
  const [source, setSource] = useState(false);
  const [full, setFull] = useState(false);
  // The equation editor: a new equation (pos null) or the maths node at `pos`.
  const [quoting, setQuoting] = useState(false);
  const [math, setMath] = useState<{ pos: number | null; tex: string; display: boolean } | null>(null);
  const [busy, setBusy] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [slash, setSlash] = useState<{ query: string; from: number; top: number; left: number; index: number } | null>(null);
  const slashRef = useRef(slash);
  const hidden = useRef<HTMLInputElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 4000);
  };

  /** The server's upload error code, in words. */
  const uploadError = (code: string) =>
    /type|bad_type|mime|sniff/.test(code) ? t.upType : /large|size/.test(code) ? t.upLarge : /storage|unavailable|503/.test(code) ? t.upStore : t.upFail;

  // Any picture the phone gives (camera photos too, e.g. HEIC on an iPhone) goes into the text as a
  // preview on this device; it is uploaded (and turned into WebP) only when the form is sent.
  const upload = useCallback(
    async (editor: Editor, files: File[], pos?: number, replace?: number) => {
      const images = files.filter((f) => f.type.startsWith("image/"));
      if (!images.length) return false;
      for (const f of images) {
        if (f.type === "image/gif" || f.type === "image/svg+xml") {
          flash(uploadError("type_not_allowed"));
          continue;
        }
        if (f.size > 25 * 1024 * 1024) {
          flash(uploadError("too_large"));
          continue;
        }
        const src = stagePicture(f);
        const node = { type: "image", attrs: { src, alt: "" } };
        if (typeof replace === "number")
          editor.chain().focus().command(({ tr }) => {
            const old = tr.doc.nodeAt(replace);
            if (old?.type.name === "image") tr.setNodeMarkup(replace, undefined, { ...old.attrs, src });
            return true;
          }).run();
        else if (typeof pos === "number") editor.chain().focus().insertContentAt(pos, node).run();
        else editor.chain().focus().insertContent(node).run();
      }
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale],
  );

  /** Upload the pictures still on this device and put their stored keys into the document. */
  const flushPictures = async () => {
    const e = editorRef.current;
    if (!e) return;
    const md = source ? markdown : e.getMarkdown();
    if (!pendingIn(md).length) return;
    setBusy((b) => b + 1);
    try {
      const { text, keys } = await uploadPending(md, folder);
      if (source) setMarkdown(text);
      else {
        const tr = e.state.tr;
        e.state.doc.descendants((node, pos) => {
          const key = node.type.name === "image" ? keys.get(node.attrs.src as string) : undefined;
          if (key) tr.setNodeMarkup(pos, undefined, { ...node.attrs, src: key });
        });
        if (tr.docChanged) e.view.dispatch(tr);
      }
      const next = tidyMarkdown(source ? text : e.getMarkdown());
      setMarkdown(next);
      if (hidden.current) hidden.current.value = next;
      onChangeRef.current?.(next);
    } finally {
      setBusy((b) => b - 1);
    }
  };

  const replaceAt = useRef<number | null>(null);

  const filtered = useMemo(() => {
    if (!slash) return [];
    const q = slash.query.toLowerCase();
    return BLOCKS.filter((b) => !q || b.keys.includes(q) || t[b.label].toLowerCase().includes(q));
  }, [slash, t]);
  const filteredRef = useRef(filtered);

  const editorRef = useRef<Editor | null>(null);
  const runSlash = (b: Block) => {
    const e = editorRef.current;
    const s = slashRef.current;
    if (!e || !s) return;
    e.chain().focus().deleteRange({ from: s.from, to: e.state.selection.from }).run();
    b.run(e);
    setSlash(null);
  };
  const runSlashRef = useRef(runSlash);

  const editor = useEditor({
    immediatelyRender: false,
    // Maths nodes get a typeset view here (the plain ones stay in editorExtensions for tests).
    extensions: [...editorExtensions().filter((x) => x.name !== "mathInline" && x.name !== "mathBlock"), ...mathExtensions, Markdown, Placeholder.configure({ placeholder: placeholder ?? t.slashHint }), CharacterCount],
    content: defaultValue,
    contentType: "markdown",
    editorProps: {
      attributes: { class: "prose-nd nd-editor px-4 py-5 sm:px-7", style: `min-height:${Math.max(8, rows) * 1.6}rem`, spellcheck: "true" },
      transformPastedHTML: fitPastedTables,
      handlePaste: (_view, event) => {
        const files = Array.from(event.clipboardData?.files ?? []);
        if (!files.length || !editorRef.current) return false;
        void upload(editorRef.current, files);
        return true;
      },
      handleDrop: (view, event) => {
        const files = Array.from((event as DragEvent).dataTransfer?.files ?? []);
        if (!files.length || !editorRef.current) return false;
        const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
        void upload(editorRef.current, files, pos);
        return true;
      },
      handleKeyDown: (_view, event) => {
        const s = slashRef.current;
        if (!s) return false;
        const items = filteredRef.current;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          const d = event.key === "ArrowDown" ? 1 : -1;
          setSlash({ ...s, index: items.length ? (s.index + d + items.length) % items.length : 0 });
          return true;
        }
        if (event.key === "Enter" && items[s.index]) {
          runSlashRef.current(items[s.index]);
          return true;
        }
        if (event.key === "Escape") {
          setSlash(null);
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor: e }) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const md = tidyMarkdown(e.getMarkdown());
        setMarkdown(md);
        onChangeRef.current?.(md);
      }, 150);
    },
    onTransaction: ({ editor: e }) => {
      // "/" at the start of an empty-ish paragraph opens the block menu.
      const { $from, empty } = e.state.selection;
      const before = $from.parent.type.name === "paragraph" ? $from.parent.textBetween(0, $from.parentOffset, undefined, "￼") : "";
      const m = empty ? before.match(/^\/([\p{L}\p{N}]{0,20})$/u) : null;
      if (!m) {
        if (slashRef.current) setSlash(null);
        return;
      }
      const c = e.view.coordsAtPos($from.pos);
      const r = box.current?.getBoundingClientRect();
      const from = $from.pos - m[0].length;
      setSlash((s) => ({ query: m[1], from, top: c.bottom - (r?.top ?? 0) + 6, left: c.left - (r?.left ?? 0), index: s && s.query === m[1] ? s.index : 0 }));
    },
  });
  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;
    const on = (e: Event) => setMath((e as CustomEvent<{ pos: number | null; tex: string; display: boolean }>).detail);
    dom.addEventListener(EDIT_MATH, on);
    return () => dom.removeEventListener(EDIT_MATH, on);
  }, [editor]);

  // Handlers registered once (editorProps, form events) read the latest values through these refs.
  useLayoutEffect(() => {
    slashRef.current = slash;
    onChangeRef.current = onChange;
    filteredRef.current = filtered;
    runSlashRef.current = runSlash;
    editorRef.current = editor;
  });

  // The form always gets the latest Markdown, even if it's submitted inside the 150 ms debounce.
  useEffect(() => {
    const form = hidden.current?.form;
    if (!form) return;
    const onData = (e: FormDataEvent) => {
      if (editorRef.current && !source) e.formData.set(name, tidyMarkdown(editorRef.current.getMarkdown()));
    };
    form.addEventListener("formdata", onData);
    return () => form.removeEventListener("formdata", onData);
  }, [name, source]);

  // Pictures go up only when the form is sent: a real submit waits for them, and forms that send
  // with fetch (the blog editor) call flushPictures(form) first.
  const flushRef = useRef(flushPictures);
  useLayoutEffect(() => {
    flushRef.current = flushPictures;
  });
  useEffect(() => {
    const form = hidden.current?.form;
    if (!form) return;
    const off1 = onFlush(form, () => flushRef.current());
    const off2 = holdSubmit(
      form,
      () => !!editorRef.current && pendingIn(editorRef.current.getMarkdown()).length > 0,
      () => flushRef.current(),
      (code) => flash(uploadError(code)),
    );
    return () => {
      off1();
      off2();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A mouse wheel scrolls the toolbar sideways when it doesn't fit (desktop has no touch swipe).
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("keydown", onKey);
    const free = lockScroll();
    return () => {
      document.removeEventListener("keydown", onKey);
      free();
    };
  }, [full]);

  const st = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            level: e.isActive("heading") ? (e.getAttributes("heading").level as number) : 0,
            color: e.isActive("ndColor") ? (e.getAttributes("ndColor").color as string) : undefined,
            highlight: e.isActive("ndHighlight") ? (e.getAttributes("ndHighlight").color as string) : undefined,
            listItem: e.isActive("listItem") || e.isActive("taskItem"),
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            strike: e.isActive("strike"),
            code: e.isActive("code"),
            link: e.isActive("link"),
            ul: e.isActive("bulletList"),
            ol: e.isActive("orderedList"),
            task: e.isActive("taskList"),
            quote: e.isActive("blockquote"),
            codeBlock: e.isActive("codeBlock"),
            table: e.isActive("table"),
            image: e.isActive("image"),
            pending: (() => {
              let n = 0;
              e.state.doc.descendants((node) => {
                if (node.type.name === "image" && String(node.attrs.src).startsWith("blob:")) n++;
              });
              return n;
            })(),
            alt: e.isActive("image") ? ((e.getAttributes("image").alt as string | undefined) ?? "") : "",
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
            words: e.storage.characterCount.words() as number,
            chars: e.storage.characterCount.characters() as number,
          }
        : null,
  });

  function toggleSource() {
    if (!editor) return;
    if (source) {
      editor.commands.setContent(markdown, { contentType: "markdown" });
      setSource(false);
    } else {
      setMarkdown(tidyMarkdown(editor.getMarkdown()));
      setSource(true);
    }
  }

  function openLink() {
    if (!editor) return;
    setLinkUrl((editor.getAttributes("link").href as string | undefined) ?? "");
    setLinkOpen(true);
  }
  function applyLink(e?: React.FormEvent | React.KeyboardEvent) {
    e?.preventDefault();
    if (!editor) return;
    const url = linkUrl.trim();
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!url) chain.unsetLink().run();
    else {
      const href = /^(https?:|mailto:|\/|#)/i.test(url) ? url : `https://${url}`;
      if (editor.state.selection.empty && !editor.isActive("link")) chain.insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href } }] }).run();
      else chain.setLink({ href }).run();
    }
    setLinkOpen(false);
  }

  const n = (v: number) => v.toLocaleString(locale === "bn" ? "bn-BD" : "en-US");
  const ed = editor;

  return (
    <div
      ref={box}
      className={cn(
        "relative flex flex-col overflow-visible rounded-2xl border border-border bg-background",
        full && "fixed inset-0 z-[60] overflow-y-auto rounded-none border-0",
      )}
    >
      <input ref={hidden} type="hidden" name={name} value={markdown} readOnly />
      <input ref={file} type="file" hidden multiple accept="image/*" onChange={(e) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = "";
        const at = replaceAt.current;
        replaceAt.current = null;
        if (ed) void upload(ed, at === null ? files : files.slice(0, 1), undefined, at ?? undefined);
      }} />

      {/* Toolbar: stays in view while writing. The middle scrolls sideways (wheel works too); both ends stay put. */}
      <div className={cn("nd-editor-bar z-10 flex items-center rounded-t-2xl border-b border-border bg-muted/80", full ? "sticky top-0 rounded-none" : "")}>
        {/* Undo and redo stay at the left edge; the rest scrolls. */}
        <div className="flex shrink-0 items-center gap-0.5 border-r border-border p-1.5">
          <Btn icon={Undo2} label={t.undo} onClick={() => ed?.chain().focus().undo().run()} disabled={source || !st?.canUndo} />
          <Btn icon={Redo2} label={t.redo} onClick={() => ed?.chain().focus().redo().run()} disabled={source || !st?.canRedo} />
        </div>
        <div ref={bar} className="nd-scroll-x flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto p-1.5">
          <Drop icon={HEADINGS.find((h) => h.level === st?.level)?.icon ?? Pilcrow} label={t.style} active={!!st?.level} disabled={source || !ed}>
            {(close) => (
              <>
                <Item icon={Pilcrow} label={t.paragraph} active={!st?.level} onClick={() => { ed?.chain().focus().setParagraph().run(); close(); }} />
                {HEADINGS.map(({ level, icon }) => (
                  <Item key={level} icon={icon} label={t[`h${level}`]} active={st?.level === level} onClick={() => { ed?.chain().focus().setHeading({ level }).run(); close(); }} />
                ))}
              </>
            )}
          </Drop>
          <Sep />
          <Btn icon={Bold} label={`${t.bold} (Ctrl+B)`} active={st?.bold} disabled={source} onClick={() => ed?.chain().focus().toggleBold().run()} />
          <Btn icon={Italic} label={`${t.italic} (Ctrl+I)`} active={st?.italic} disabled={source} onClick={() => ed?.chain().focus().toggleItalic().run()} />
          <Btn icon={Strikethrough} label={t.strike} active={st?.strike} disabled={source} onClick={() => ed?.chain().focus().toggleStrike().run()} />
          <Btn icon={Code} label={t.code} active={st?.code} disabled={source} onClick={() => ed?.chain().focus().toggleCode().run()} />
          <Btn icon={Link2} label={t.link} active={st?.link} disabled={source} onClick={openLink} />
          <Drop icon={Palette} label={t.color} active={!!(st?.color || st?.highlight)} disabled={source || !ed} width={300}>
            {(close) => ed && <ColorMenu editor={ed} t={t} color={st?.color} highlight={st?.highlight} close={close} />}
          </Drop>
          <Btn icon={RemoveFormatting} label={t.clear} disabled={source} onClick={() => ed?.chain().focus().unsetAllMarks().clearNodes().run()} />
          <Sep />
          <Drop icon={st?.ol ? ListOrdered : st?.task ? ListChecks : List} label={t.lists} active={st?.ul || st?.ol || st?.task} disabled={source || !ed}>
            {(close) => (
              <>
                <Item icon={List} label={t.bullet} active={st?.ul} onClick={() => { ed?.chain().focus().toggleBulletList().run(); close(); }} />
                <Item icon={ListOrdered} label={t.ordered} active={st?.ol} onClick={() => { ed?.chain().focus().toggleOrderedList().run(); close(); }} />
                <Item icon={ListChecks} label={t.task} active={st?.task} onClick={() => { ed?.chain().focus().toggleTaskList().run(); close(); }} />
                {st?.listItem && (
                  <>
                    <div className="my-1 h-px bg-border" />
                    <Item icon={IndentIncrease} label={t.indent} onClick={() => { ed?.chain().focus().sinkListItem(st.task ? "taskItem" : "listItem").run(); close(); }} />
                    <Item icon={IndentDecrease} label={t.outdent} onClick={() => { ed?.chain().focus().liftListItem(st.task ? "taskItem" : "listItem").run(); close(); }} />
                  </>
                )}
              </>
            )}
          </Drop>
          <Btn icon={Quote} label={t.quote} active={st?.quote} disabled={source} onClick={() => ed?.chain().focus().toggleBlockquote().run()} />
          <Btn icon={Sigma} label={t.math} disabled={source || !ed} onClick={() => setMath({ pos: null, tex: "", display: false })} />
          {!source && ed && <PhotoText compact lang={locale} onText={(x) => ed.chain().focus().insertContent(x.split(/\n+/).filter((l) => l.trim()).map((l) => ({ type: "paragraph", content: [{ type: "text", text: l.trim() }] }))).run()} />}
          <Drop icon={Plus} label={t.insert} disabled={source || !ed}>
            {(close) => (
              <>
                <Item icon={ImagePlus} label={t.image} onClick={() => { file.current?.click(); close(); }} />
                <Item icon={MessageSquareQuote} label={t.saying} onClick={() => { setQuoting(true); close(); }} />
                <Item icon={Table2} label={t.table} onClick={() => { ed?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(); close(); }} />
                <Item icon={CodeSquare} label={t.codeBlock} active={st?.codeBlock} onClick={() => { ed?.chain().focus().toggleCodeBlock().run(); close(); }} />
                <Item icon={Minus} label={t.rule} onClick={() => { ed?.chain().focus().setHorizontalRule().run(); close(); }} />
              </>
            )}
          </Drop>
          {exercises && !source && ed && <ExercisePicker onPick={(slug) => ed.chain().focus().insertContent({ type: "exerciseEmbed", attrs: { slug } }).run()} />}
          {busy > 0 && <span className="shrink-0 px-1 text-xs text-muted-foreground">{t.uploading}</span>}
          {busy === 0 && st?.pending ? <span className="shrink-0 px-1 text-xs text-muted-foreground">{t.pending}</span> : null}
          {msg && <span className="shrink-0 px-1 text-xs text-danger">{msg}</span>}
        </div>
        <div className="flex shrink-0 items-center gap-0.5 border-l border-border p-1.5">
          <button type="button" onClick={toggleSource} title={source ? t.visual : t.source} aria-label={source ? t.visual : t.source} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-semibold hover:bg-card">
            <FileCode2 className="size-4 sm:size-3.5" /> <span className="hidden sm:inline">{source ? t.visual : t.source}</span>
          </button>
          <Btn icon={full ? Minimize2 : Maximize2} label={full ? t.exitFull : t.full} onClick={() => setFull((f) => !f)} />
        </div>
      </div>

      {quoting && ed && <QuotePicker lang={locale} onClose={() => setQuoting(false)} onPick={(md) => ed.chain().focus().insertContent(md, { contentType: "markdown" }).run()} />}
      {math && ed && (
        <EquationDialog
          lang={locale}
          initial={math.tex || undefined}
          display={math.display}
          onClose={() => setMath(null)}
          onInsert={(tex, display) => {
            const node = { type: display ? "mathBlock" : "mathInline", attrs: { tex } };
            const at = math.pos;
            if (at === null) ed.chain().focus().insertContent(node).run();
            else {
              const old = ed.state.doc.nodeAt(at);
              ed.chain().focus().insertContentAt({ from: at, to: at + (old?.nodeSize ?? 0) }, node).run();
            }
          }}
        />
      )}

      {linkOpen && !source && (
        <form onSubmit={applyLink} className="flex items-center gap-2 border-b border-border bg-card px-3 py-2">
          <Link2 className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") applyLink(e);
              if (e.key === "Escape") setLinkOpen(false);
            }}
            placeholder={t.urlPh}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          <button type="button" onClick={() => applyLink()} className="rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">{t.apply}</button>
          {st?.link && (
            <button type="button" onClick={() => { ed?.chain().focus().extendMarkRange("link").unsetLink().run(); setLinkOpen(false); }} title={t.unlink} className="grid size-7 place-items-center rounded-lg hover:bg-muted">
              <Unlink className="size-4" />
            </button>
          )}
        </form>
      )}

      {st?.table && !source && ed && (
        <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-card px-1.5 py-1 text-xs">
          {([
            [t.rowAbove, Rows3, () => ed.chain().focus().addRowBefore().run()],
            [t.rowBelow, Rows3, () => ed.chain().focus().addRowAfter().run()],
            [t.colLeft, Columns3, () => ed.chain().focus().addColumnBefore().run()],
            [t.colRight, Columns3, () => ed.chain().focus().addColumnAfter().run()],
            [t.delRow, Trash2, () => ed.chain().focus().deleteRow().run()],
            [t.delCol, Trash2, () => ed.chain().focus().deleteColumn().run()],
            [t.delTable, Trash2, () => ed.chain().focus().deleteTable().run()],
          ] as const).map(([label, Icon, run]) => (
            <button key={label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={run} className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 hover:bg-muted">
              <Icon className="size-3.5" /> {label}
            </button>
          ))}
        </div>
      )}

      {st?.image && !source && ed && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-card px-2 py-1.5 text-xs">
          <label className="flex min-w-0 flex-1 basis-56 items-center gap-1.5">
            <span className="shrink-0 font-semibold text-muted-foreground">{t.alt}</span>
            <input
              key={`${ed.state.selection.from}`}
              defaultValue={st.alt}
              placeholder={t.altPh}
              maxLength={200}
              onChange={(e) => {
                const pos = ed.state.selection.from;
                const node = ed.state.doc.nodeAt(pos);
                if (node?.type.name !== "image") return;
                ed.view.dispatch(ed.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, alt: e.target.value }));
              }}
              className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-background px-2 text-sm outline-none focus:border-foreground/40"
            />
          </label>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              replaceAt.current = ed.state.selection.from;
              file.current?.click();
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-muted"
          >
            <ImageUp className="size-3.5" /> {t.replaceImage}
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => ed.chain().focus().deleteSelection().run()} className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-danger hover:bg-muted">
            <Trash2 className="size-3.5" /> {t.delImage}
          </button>
        </div>
      )}

      {source ? (
        <textarea
          value={markdown}
          onChange={(e) => {
            setMarkdown(e.target.value);
            onChange?.(e.target.value);
          }}
          rows={rows}
          className="w-full flex-1 resize-y bg-background p-4 font-mono text-sm leading-relaxed outline-none"
        />
      ) : (
        <div className={cn("flex-1", full && "mx-auto w-full max-w-3xl")}>
          <EditorContent editor={editor} />
        </div>
      )}

      {ed && !source && (
        <BubbleMenu editor={ed} shouldShow={({ editor: e, state }) => !state.selection.empty && !e.isActive("image") && !e.isActive("exerciseEmbed") && !e.isActive("codeBlock")}>
          <div className="flex items-center gap-0.5 rounded-xl border border-border bg-card p-1 shadow-float">
            <Btn icon={Bold} label={t.bold} active={st?.bold} onClick={() => ed.chain().focus().toggleBold().run()} />
            <Btn icon={Italic} label={t.italic} active={st?.italic} onClick={() => ed.chain().focus().toggleItalic().run()} />
            <Btn icon={Strikethrough} label={t.strike} active={st?.strike} onClick={() => ed.chain().focus().toggleStrike().run()} />
            <Btn icon={Code} label={t.code} active={st?.code} onClick={() => ed.chain().focus().toggleCode().run()} />
            <Btn icon={Link2} label={t.link} active={st?.link} onClick={openLink} />
            <Sep />
            <Drop icon={Palette} label={t.color} active={!!(st?.color || st?.highlight)} width={300}>
              {(close) => <ColorMenu editor={ed} t={t} color={st?.color} highlight={st?.highlight} close={close} />}
            </Drop>
            <Sep />
            <Btn icon={Heading2} label={t.h2} active={st?.level === 2} onClick={() => ed.chain().focus().toggleHeading({ level: 2 }).run()} />
            <Btn icon={Heading3} label={t.h3} active={st?.level === 3} onClick={() => ed.chain().focus().toggleHeading({ level: 3 }).run()} />
            <Btn icon={Quote} label={t.quote} active={st?.quote} onClick={() => ed.chain().focus().toggleBlockquote().run()} />
          </div>
        </BubbleMenu>
      )}

      {slash && !source && (
        <div role="listbox" className="absolute z-30 max-h-72 w-60 overflow-y-auto rounded-2xl border border-border bg-card p-1.5 shadow-float" style={{ top: slash.top, left: Math.max(8, slash.left) }}>
          {filtered.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">{t.slashEmpty}</p>}
          {filtered.map((b, i) => (
            <button
              key={b.id}
              type="button"
              role="option"
              aria-selected={i === slash.index}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => runSlash(b)}
              className={cn("flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm", i === slash.index ? "bg-muted text-primary" : "hover:bg-muted")}
            >
              <b.icon className="size-4 shrink-0" /> {t[b.label]}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-1.5 text-xs text-muted-foreground">
        <span>{source ? t.source : t.slashHint}</span>
        {st && (
          <span>
            {n(st.words)} {t.words} · {n(st.chars)} {t.chars}
          </span>
        )}
      </div>
    </div>
  );
}
