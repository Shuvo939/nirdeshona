"use client";

import { Bold, Eye, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, Pencil, Quote, Table2 } from "lucide-react";
import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { EMBED_LINE } from "@/lib/exercises/embed";
import { publicUrl } from "@/lib/storage/url";
import { uploadFile } from "@/lib/upload-client";

import { ExercisePicker } from "./exercise-picker";

/** Markdown textarea with a small toolbar, image upload (R2) and a live preview. */
export function MarkdownEditor({
  name,
  defaultValue = "",
  folder = "articles",
  rows = 18,
  exercises = true,
  onChange,
  placeholder,
}: {
  name: string;
  defaultValue?: string;
  folder?: string;
  rows?: number;
  /** Show the exercise picker (it searches staff-only exercises). */
  exercises?: boolean;
  onChange?: (value: string) => void;
  placeholder?: string;
}) {
  const [value, setValueState] = useState(defaultValue);
  const setValue = (v: string) => {
    setValueState(v);
    onChange?.(v);
  };
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);

  function wrap(before: string, after = "", placeholder = "") {
    const el = area.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const sel = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + sel + after + value.slice(e);
    setValue(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + sel.length);
    });
  }
  const linePrefix = (p: string) => wrap(`\n${p}`, "", "");

  async function onImage(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    try {
      const up = await uploadFile(f, folder);
      wrap(`\n![`, `](${up.key})\n`, "ছবির বর্ণনা");
    } catch (err) {
      alertInline(err instanceof Error ? err.message : "upload failed");
    }
    setBusy(false);
  }
  const [msg, setMsg] = useState<string | null>(null);
  function alertInline(m: string) {
    setMsg(m);
    setTimeout(() => setMsg(null), 4000);
  }

  const tools = [
    { id: "h2", icon: Heading2, label: "Heading" },
    { id: "b", icon: Bold, label: "Bold" },
    { id: "i", icon: Italic, label: "Italic" },
    { id: "ul", icon: List, label: "List" },
    { id: "ol", icon: ListOrdered, label: "Numbered list" },
    { id: "q", icon: Quote, label: "Quote" },
    { id: "a", icon: Link2, label: "Link" },
    { id: "t", icon: Table2, label: "Table" },
  ] as const;
  function apply(id: (typeof tools)[number]["id"]) {
    if (id === "h2") linePrefix("## ");
    else if (id === "b") wrap("**", "**", "bold");
    else if (id === "i") wrap("_", "_", "italic");
    else if (id === "ul") linePrefix("- ");
    else if (id === "ol") linePrefix("1. ");
    else if (id === "q") linePrefix("> ");
    else if (id === "a") wrap("[", "](https://)", "text");
    else wrap("\n| Column | Column |\n|---|---|\n| ", " |  |\n", "value");
  }


  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-background">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/50 p-1.5">
        {tools.map((t) => (
          <button key={t.label} type="button" title={t.label} aria-label={t.label} onClick={() => apply(t.id)} disabled={preview} className="grid size-8 place-items-center rounded-lg hover:bg-card disabled:opacity-40">
            <t.icon className="size-4" />
          </button>
        ))}
        <button type="button" title="Image" aria-label="Insert image" disabled={preview || busy} onClick={() => file.current?.click()} className="grid size-8 place-items-center rounded-lg hover:bg-card disabled:opacity-40">
          <ImagePlus className="size-4" />
        </button>
        {exercises && <ExercisePicker disabled={preview} onPick={(slug) => wrap(`\n\n::exercise[${slug}]\n\n`)} />}
        <input ref={file} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={onImage} />
        <span className="flex-1" />
        {busy && <span className="text-xs text-muted-foreground">Uploading…</span>}
        {msg && <span className="text-xs text-danger">{msg}</span>}
        <button type="button" onClick={() => setPreview((p) => !p)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold hover:bg-card">
          {preview ? <><Pencil className="size-3.5" /> Write</> : <><Eye className="size-3.5" /> Preview</>}
        </button>
      </div>
      <textarea
        ref={area}
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className={`w-full resize-y bg-background p-4 font-mono text-sm leading-relaxed outline-none ${preview ? "hidden" : ""}`}
      />
      {preview && (
        <div className="prose-nd min-h-64 p-5">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              // eslint-disable-next-line @next/next/no-img-element
              img: ({ src, alt }) => <img src={typeof src === "string" ? (publicUrl(src) ?? "") : ""} alt={alt ?? ""} className="rounded-2xl" />,
              p: ({ children }) => {
                const m = typeof children === "string" ? children.trim().match(EMBED_LINE) : null;
                return m ? (
                  <span className="my-4 flex items-center gap-2 rounded-2xl border-2 border-dashed border-primary/40 bg-secondary/40 px-4 py-3 text-sm font-semibold text-primary">
                    🧩 Exercise “{m[1]}” — shown interactive on the page
                  </span>
                ) : (
                  <p>{children}</p>
                );
              },
            }}
          >
            {value}
          </ReactMarkdown>
        </div>
      )}
    </div>
  );
}
