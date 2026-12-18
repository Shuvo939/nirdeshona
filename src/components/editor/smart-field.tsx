"use client";

import { Bold, Eye, EyeOff, FlaskConical, ImagePlus, Italic, Maximize2, Minimize2, Omega, Sigma, Table2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, useState, type ReactNode } from "react";

import { MathText } from "@/components/content/math";
import { QUICK_SYMBOLS } from "@/lib/math/templates";
import { uploadFile } from "@/lib/upload-client";
import { cn } from "@/lib/utils";

const EquationDialog = dynamic(() => import("./equation-dialog").then((m) => m.EquationDialog), { ssr: false });
const Preview = dynamic(() => import("@/components/content/markdown").then((m) => m.Markdown), { ssr: false });

type Lang = "bn" | "en";
const T = {
  bn: { eq: "সমীকরণ", chem: "রসায়ন", sym: "প্রতীক", bold: "গাঢ়", italic: "বাঁকা", table: "টেবিল", image: "ছবি", preview: "প্রিভিউ", edit: "লেখা", full: "বড় করে", small: "ছোট করুন", uploading: "ছবি যাচ্ছে…", failed: "ছবি যায়নি", col: "কলাম", row: "ঘর" },
  en: { eq: "Equation", chem: "Chemistry", sym: "Symbols", bold: "Bold", italic: "Italic", table: "Table", image: "Image", preview: "Preview", edit: "Write", full: "Full screen", small: "Exit full screen", uploading: "Uploading…", failed: "Upload failed", col: "Column", row: "Cell" },
};

/** The $…$ or $$…$$ around position `at`, if the cursor is inside one. */
function mathAt(text: string, at: number): { from: number; to: number; tex: string; display: boolean } | null {
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  for (const m of text.matchAll(re)) {
    const from = m.index!;
    const to = from + m[0].length;
    if (at > from && at < to) return { from, to, tex: (m[1] ?? m[2]).trim(), display: m[1] !== undefined };
  }
  return null;
}

/**
 * A text box for questions, options, answers and explanations, with everything a textbook needs a
 * tap away: equations (visual editor + every formula as a button), chemistry, symbols, bold/italic,
 * tables and images, and a live preview. Stored as Markdown with $…$ maths, as before. Tapping inside
 * an existing equation and pressing "Equation" edits it in place.
 */
export function SmartField({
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
  fieldRef,
}: {
  value: string;
  onChange: (v: string) => void;
  lang: Lang;
  rows?: number;
  placeholder?: string;
  /** One line (options, answers): equation and symbols only, preview under it when there is maths. */
  compact?: boolean;
  images?: boolean;
  folder?: string;
  label?: ReactNode;
  className?: string;
  invalid?: boolean;
  /** Extra buttons at the start of the toolbar (e.g. "Blank" in the gap editor). */
  tools?: ReactNode;
  /** The text box, for callers that insert at the cursor themselves. */
  fieldRef?: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const t = T[lang];
  const own = useRef<HTMLTextAreaElement>(null);
  const box = fieldRef ?? own;
  const file = useRef<HTMLInputElement>(null);
  const [eq, setEq] = useState<{ tex: string; display: boolean; chem: boolean; range: { from: number; to: number } | null } | null>(null);
  const [sym, setSym] = useState(false);
  const [preview, setPreview] = useState(false);
  const [full, setFull] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const sel = () => {
    const el = box.current;
    return el ? { from: el.selectionStart, to: el.selectionEnd } : { from: value.length, to: value.length };
  };
  /** Put text at the cursor (or around the selection) and keep the cursor after it. */
  const put = (before: string, after = "", range = sel()) => {
    const mid = value.slice(range.from, range.to);
    const next = value.slice(0, range.from) + before + mid + after + value.slice(range.to);
    onChange(next);
    const c = range.from + before.length + mid.length + (mid ? after.length : 0);
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(c, c);
    });
  };

  const openEq = (chem = false) => {
    const r = sel();
    const inside = mathAt(value, r.from);
    if (inside) setEq({ tex: inside.tex, display: inside.display, chem, range: { from: inside.from, to: inside.to } });
    else setEq({ tex: value.slice(r.from, r.to), display: false, chem, range: r.from !== r.to ? r : null });
  };
  const insertEq = (tex: string, display: boolean) => {
    const range = eq?.range ?? sel();
    // Two equations side by side need a space, or `$a$$b$` would read as one `$$…$$`.
    const pre = !display && value[range.from - 1] === "$" ? " " : "";
    const post = !display && value[range.to] === "$" ? " " : "";
    const s = display ? `\n$$\n${tex}\n$$\n` : `${pre}$${tex}$${post}`;
    const next = value.slice(0, range.from) + s + value.slice(range.to);
    onChange(next);
    const c = range.from + s.length;
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(c, c);
    });
  };

  const pickImage = async (f: File | undefined) => {
    if (!f) return;
    setBusy(t.uploading);
    try {
      const up = await uploadFile(f, folder);
      put(`\n![${f.name.replace(/\.[a-z0-9]+$/i, "")}](${up.key})\n`);
      setBusy(null);
    } catch {
      setBusy(t.failed);
      setTimeout(() => setBusy(null), 2500);
    }
  };

  const hasMath = value.includes("$");

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", full && "fixed inset-0 z-[65] bg-card p-3 sm:p-6", className)}>
      {label}
      <div className={cn("flex min-w-0 flex-col overflow-hidden rounded-2xl bg-muted ring-1 ring-transparent transition focus-within:bg-card focus-within:ring-foreground/20", invalid && "ring-2 ring-danger", full && "flex-1")}>
        {/* Toolbar: one scrolling row, so nothing wraps at 360px. One-line fields keep it beside the text. */}
        {!compact && (
          <div className="no-scrollbar flex items-center gap-0.5 overflow-x-auto border-b border-border/60 px-1.5 py-1">
            {tools}
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => openEq(false)} title={t.eq} className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-foreground px-3 text-xs font-semibold text-background">
              <Sigma className="size-4" /> {t.eq}
            </button>
            <Tool title={t.chem} onClick={() => openEq(true)}><FlaskConical className="size-4" /></Tool>
            <Tool title={t.sym} on={sym} onClick={() => setSym((x) => !x)}><Omega className="size-4" /></Tool>
            <Tool title={t.bold} onClick={() => put("**", "**")}><Bold className="size-4" /></Tool>
            <Tool title={t.italic} onClick={() => put("*", "*")}><Italic className="size-4" /></Tool>
            <Tool title={t.table} onClick={() => put(`\n| ${t.col} 1 | ${t.col} 2 |\n| --- | --- |\n| ${t.row} | ${t.row} |\n`)}><Table2 className="size-4" /></Tool>
            {images && <Tool title={t.image} onClick={() => file.current?.click()}><ImagePlus className="size-4" /></Tool>}
            <span className="ml-auto flex items-center gap-0.5">
              <Tool title={preview ? t.edit : t.preview} on={preview} onClick={() => setPreview((x) => !x)}>{preview ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</Tool>
              <Tool title={full ? t.small : t.full} onClick={() => setFull((x) => !x)}>{full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</Tool>
            </span>
          </div>
        )}
        {sym && (
          <div className="flex flex-wrap gap-1 border-b border-border/60 px-2 py-1.5">
            {QUICK_SYMBOLS.map((s) => (
              <button key={s} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => put(s)} className="grid h-8 min-w-8 place-items-center rounded-lg bg-card px-1.5 text-[15px] shadow-soft hover:bg-muted">
                {s}
              </button>
            ))}
          </div>
        )}
        {preview && !compact ? (
          <div className={cn("prose-nd min-h-24 overflow-x-auto px-4 py-3 text-[15px]", full && "flex-1")}>{value.trim() ? <Preview math>{value}</Preview> : <span className="text-muted-foreground">—</span>}</div>
        ) : compact ? (
          <div className="flex items-center gap-0.5 pr-1">
            <input
              ref={box as unknown as React.RefObject<HTMLInputElement>}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className="h-11 min-w-0 flex-1 bg-transparent px-3 text-[15px] outline-none"
            />
            <Tool title={t.eq} onClick={() => openEq(false)}><Sigma className="size-4" /></Tool>
            <Tool title={t.sym} on={sym} onClick={() => setSym((x) => !x)}><Omega className="size-4" /></Tool>
          </div>
        ) : (
          <textarea ref={box} value={value} onChange={(e) => onChange(e.target.value)} rows={full ? 18 : rows} placeholder={placeholder} className={cn("w-full resize-y bg-transparent px-4 py-3 text-[15px] leading-relaxed outline-none", full && "flex-1 resize-none")} />
        )}
      </div>
      {/* Maths shows as it will look, right under the box. */}
      {hasMath && !preview && (
        <div className="overflow-x-auto rounded-xl px-3 py-1.5 text-[15px] text-foreground/80">
          {compact ? <MathText text={value} /> : <Preview math>{value}</Preview>}
        </div>
      )}
      {busy && <p className="px-1 text-xs text-muted-foreground">{busy}</p>}
      {images && <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => pickImage(e.target.files?.[0])} />}
      {eq && <EquationDialog lang={lang} initial={eq.tex || undefined} display={eq.display} chemistry={eq.chem} onInsert={insertEq} onClose={() => setEq(null)} />}
    </div>
  );
}

function Tool({ title, onClick, on = false, children }: { title: string; onClick: () => void; on?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-card hover:text-foreground", on && "bg-card text-foreground shadow-soft")}
    >
      {children}
    </button>
  );
}
