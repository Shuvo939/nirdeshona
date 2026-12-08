"use client";

import { Markdown } from "@tiptap/markdown";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import {
  Bold,
  Code,
  CodeSquare,
  Columns3,
  FileCode2,
  Heading2,
  Heading3,
  Heading4,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Maximize2,
  Minimize2,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  Rows3,
  Strikethrough,
  Table2,
  Trash2,
  Undo2,
  Unlink,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { ExercisePicker } from "@/components/admin/exercise-picker";
import { uploadFile } from "@/lib/upload-client";
import { cn } from "@/lib/utils";

import { editorExtensions } from "./extensions";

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
    paragraph: "Text", h2: "Heading", h3: "Subheading", h4: "Small heading", bold: "Bold", italic: "Italic", strike: "Strikethrough", code: "Inline code",
    link: "Link", unlink: "Remove link", bullet: "Bulleted list", ordered: "Numbered list", task: "Checklist", quote: "Quote", codeBlock: "Code block",
    rule: "Divider", table: "Table", image: "Image", exercise: "Exercise", undo: "Undo", redo: "Redo", source: "Markdown", visual: "Visual",
    full: "Full screen", exitFull: "Exit full screen", words: "words", chars: "characters", uploading: "Uploading…", apply: "Apply", urlPh: "Paste or type a link",
    rowAbove: "Row above", rowBelow: "Row below", colLeft: "Column left", colRight: "Column right", delRow: "Delete row", delCol: "Delete column", delTable: "Delete table",
    slashEmpty: "No matching block", slashHint: "Type / for blocks",
  },
  bn: {
    paragraph: "সাধারণ লেখা", h2: "শিরোনাম", h3: "উপশিরোনাম", h4: "ছোট শিরোনাম", bold: "গাঢ়", italic: "বাঁকা", strike: "কেটে দেওয়া", code: "কোড",
    link: "লিংক", unlink: "লিংক সরান", bullet: "বুলেট তালিকা", ordered: "নম্বর তালিকা", task: "চেকলিস্ট", quote: "উক্তি", codeBlock: "কোড ব্লক",
    rule: "বিভাজক রেখা", table: "টেবিল", image: "ছবি", exercise: "অনুশীলনী", undo: "আগের অবস্থা", redo: "আবার করুন", source: "Markdown", visual: "এডিটর",
    full: "পূর্ণ পর্দা", exitFull: "পূর্ণ পর্দা বন্ধ", words: "শব্দ", chars: "অক্ষর", uploading: "আপলোড হচ্ছে…", apply: "বসান", urlPh: "লিংক পেস্ট করুন বা লিখুন",
    rowAbove: "উপরে সারি", rowBelow: "নিচে সারি", colLeft: "বাঁয়ে কলাম", colRight: "ডানে কলাম", delRow: "সারি মুছুন", delCol: "কলাম মুছুন", delTable: "টেবিল মুছুন",
    slashEmpty: "মেলে এমন কিছু নেই", slashHint: "ব্লক যোগ করতে / লিখুন",
  },
};
type Labels = (typeof L)["en"];

type Block = { id: string; icon: LucideIcon; label: keyof Labels; keys: string; run: (e: Editor) => void };

const BLOCKS: Block[] = [
  { id: "p", icon: Pilcrow, label: "paragraph", keys: "text paragraph lekha", run: (e) => e.chain().focus().setParagraph().run() },
  { id: "h2", icon: Heading2, label: "h2", keys: "h2 heading title shironam", run: (e) => e.chain().focus().setHeading({ level: 2 }).run() },
  { id: "h3", icon: Heading3, label: "h3", keys: "h3 subheading", run: (e) => e.chain().focus().setHeading({ level: 3 }).run() },
  { id: "h4", icon: Heading4, label: "h4", keys: "h4 small heading", run: (e) => e.chain().focus().setHeading({ level: 4 }).run() },
  { id: "ul", icon: List, label: "bullet", keys: "bullet list ul", run: (e) => e.chain().focus().toggleBulletList().run() },
  { id: "ol", icon: ListOrdered, label: "ordered", keys: "numbered ordered list ol", run: (e) => e.chain().focus().toggleOrderedList().run() },
  { id: "task", icon: ListChecks, label: "task", keys: "todo task checklist check", run: (e) => e.chain().focus().toggleTaskList().run() },
  { id: "quote", icon: Quote, label: "quote", keys: "quote blockquote", run: (e) => e.chain().focus().toggleBlockquote().run() },
  { id: "code", icon: CodeSquare, label: "codeBlock", keys: "code block pre", run: (e) => e.chain().focus().toggleCodeBlock().run() },
  { id: "hr", icon: Minus, label: "rule", keys: "divider hr rule line", run: (e) => e.chain().focus().setHorizontalRule().run() },
  { id: "table", icon: Table2, label: "table", keys: "table grid", run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
];

function Btn({ icon: Icon, label, onClick, active, disabled }: { icon: LucideIcon; label: string; onClick: () => void; active?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("grid size-8 shrink-0 place-items-center rounded-lg transition hover:bg-card disabled:opacity-35", active && "bg-card text-primary shadow-soft")}
    >
      <Icon className="size-4" />
    </button>
  );
}
const Sep = () => <span className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden />;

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
  const [busy, setBusy] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [slash, setSlash] = useState<{ query: string; from: number; top: number; left: number; index: number } | null>(null);
  const slashRef = useRef(slash);
  const hidden = useRef<HTMLInputElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 4000);
  };

  const upload = useCallback(
    async (editor: Editor, files: File[], pos?: number) => {
      const images = files.filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
      if (!images.length) return false;
      setBusy((b) => b + images.length);
      for (const f of images) {
        try {
          const up = await uploadFile(f, folder);
          const node = { type: "image", attrs: { src: up.key, alt: f.name.replace(/\.[a-z0-9]+$/i, "") } };
          if (typeof pos === "number") editor.chain().focus().insertContentAt(pos, node).run();
          else editor.chain().focus().insertContent(node).run();
        } catch (err) {
          flash(err instanceof Error ? err.message : "upload failed");
        }
        setBusy((b) => b - 1);
      }
      return true;
    },
    [folder],
  );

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
    extensions: [...editorExtensions(), Markdown, Placeholder.configure({ placeholder: placeholder ?? t.slashHint }), CharacterCount],
    content: defaultValue,
    contentType: "markdown",
    editorProps: {
      attributes: { class: "prose-nd nd-editor px-4 py-5 sm:px-7", style: `min-height:${Math.max(8, rows) * 1.6}rem`, spellcheck: "true" },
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
        const md = e.getMarkdown();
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
      if (editorRef.current && !source) e.formData.set(name, editorRef.current.getMarkdown());
    };
    form.addEventListener("formdata", onData);
    return () => form.removeEventListener("formdata", onData);
  }, [name, source]);

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [full]);

  const st = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            h4: e.isActive("heading", { level: 4 }),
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
      setMarkdown(editor.getMarkdown());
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
      <input ref={file} type="file" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = "";
        if (ed) void upload(ed, files);
      }} />

      {/* Toolbar: stays in view while writing a long piece. */}
      <div className={cn("sticky z-10 flex items-center gap-0.5 overflow-x-auto rounded-t-2xl border-b border-border bg-muted/80 p-1.5 backdrop-blur no-scrollbar", full ? "top-0 rounded-none" : "top-16 sm:top-[4.5rem]")}>
        <Btn icon={Undo2} label={t.undo} onClick={() => ed?.chain().focus().undo().run()} disabled={source || !st?.canUndo} />
        <Btn icon={Redo2} label={t.redo} onClick={() => ed?.chain().focus().redo().run()} disabled={source || !st?.canRedo} />
        <Sep />
        <Btn icon={Heading2} label={t.h2} active={st?.h2} disabled={source} onClick={() => ed?.chain().focus().toggleHeading({ level: 2 }).run()} />
        <Btn icon={Heading3} label={t.h3} active={st?.h3} disabled={source} onClick={() => ed?.chain().focus().toggleHeading({ level: 3 }).run()} />
        <Btn icon={Heading4} label={t.h4} active={st?.h4} disabled={source} onClick={() => ed?.chain().focus().toggleHeading({ level: 4 }).run()} />
        <Sep />
        <Btn icon={Bold} label={`${t.bold} (Ctrl+B)`} active={st?.bold} disabled={source} onClick={() => ed?.chain().focus().toggleBold().run()} />
        <Btn icon={Italic} label={`${t.italic} (Ctrl+I)`} active={st?.italic} disabled={source} onClick={() => ed?.chain().focus().toggleItalic().run()} />
        <Btn icon={Strikethrough} label={t.strike} active={st?.strike} disabled={source} onClick={() => ed?.chain().focus().toggleStrike().run()} />
        <Btn icon={Code} label={t.code} active={st?.code} disabled={source} onClick={() => ed?.chain().focus().toggleCode().run()} />
        <Btn icon={Link2} label={t.link} active={st?.link} disabled={source} onClick={openLink} />
        <Sep />
        <Btn icon={List} label={t.bullet} active={st?.ul} disabled={source} onClick={() => ed?.chain().focus().toggleBulletList().run()} />
        <Btn icon={ListOrdered} label={t.ordered} active={st?.ol} disabled={source} onClick={() => ed?.chain().focus().toggleOrderedList().run()} />
        <Btn icon={ListChecks} label={t.task} active={st?.task} disabled={source} onClick={() => ed?.chain().focus().toggleTaskList().run()} />
        <Btn icon={Quote} label={t.quote} active={st?.quote} disabled={source} onClick={() => ed?.chain().focus().toggleBlockquote().run()} />
        <Btn icon={CodeSquare} label={t.codeBlock} active={st?.codeBlock} disabled={source} onClick={() => ed?.chain().focus().toggleCodeBlock().run()} />
        <Btn icon={Minus} label={t.rule} disabled={source} onClick={() => ed?.chain().focus().setHorizontalRule().run()} />
        <Sep />
        <Btn icon={Table2} label={t.table} active={st?.table} disabled={source} onClick={() => ed?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} />
        <Btn icon={ImagePlus} label={t.image} disabled={source || busy > 0} onClick={() => file.current?.click()} />
        {exercises && !source && ed && <ExercisePicker onPick={(slug) => ed.chain().focus().insertContent({ type: "exerciseEmbed", attrs: { slug } }).run()} />}
        <span className="min-w-2 flex-1" />
        {busy > 0 && <span className="shrink-0 px-1 text-xs text-muted-foreground">{t.uploading}</span>}
        {msg && <span className="shrink-0 px-1 text-xs text-danger">{msg}</span>}
        <button type="button" onClick={toggleSource} title={source ? t.visual : t.source} className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold hover:bg-card">
          <FileCode2 className="size-3.5" /> {source ? t.visual : t.source}
        </button>
        <Btn icon={full ? Minimize2 : Maximize2} label={full ? t.exitFull : t.full} onClick={() => setFull((f) => !f)} />
      </div>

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
        <div className="flex items-center gap-0.5 overflow-x-auto border-b border-border bg-card px-1.5 py-1 text-xs no-scrollbar">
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
            <Btn icon={Heading2} label={t.h2} active={st?.h2} onClick={() => ed.chain().focus().toggleHeading({ level: 2 }).run()} />
            <Btn icon={Heading3} label={t.h3} active={st?.h3} onClick={() => ed.chain().focus().toggleHeading({ level: 3 }).run()} />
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
