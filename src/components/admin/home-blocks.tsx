"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff, Link2, Megaphone, MessageSquareQuote, Plus, Trash2, Video } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { resetHomeLayout, saveHomeLayout } from "@/app/actions/home";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { btnGhost, input, Label } from "@/components/admin/ui";
import {
  BUILT_IN_LABEL,
  defaultBlocks,
  isBuiltIn,
  MAX_CUSTOM,
  MAX_LINKS,
  MAX_TESTIMONIALS,
  youtubeId,
  type Block,
  type CustomBlockData,
  type LinksBlock,
  type NoticeBlock,
  type TestimonialsBlock,
  type VideoBlock,
} from "@/lib/home/blocks";

type CustomKind = CustomBlockData["kind"];
const KIND_NAME: Record<CustomKind, string> = { notice: "Notice", links: "Links", video: "Video", testimonials: "Testimonials" };
const blankTestimonial = () => ({ name: "", roleBn: "", roleEn: "", textBn: "", textEn: "" });

const newId = () => `b-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const iconBtn = "grid size-9 place-items-center rounded-full border border-border bg-card text-foreground/80 hover:bg-muted disabled:opacity-40";

/** Order, hide and add homepage blocks; the whole list is saved at once. */
export function HomeBlocksEditor({ initial, lang }: { initial: Block[]; lang: string }) {
  const [blocks, setBlocks] = useState<Block[]>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const router = useRouter();
  const custom = blocks.filter((b) => !isBuiltIn(b)).length;

  const set = (id: string, patch: Partial<CustomBlockData> | { hidden: boolean }) =>
    setBlocks((all) => all.map((b) => (b.id === id ? ({ ...b, ...patch } as Block) : b)));
  const move = (i: number, d: -1 | 1) =>
    setBlocks((all) => {
      const next = [...all];
      [next[i], next[i + d]] = [next[i + d], next[i]];
      return next;
    });
  const add = (kind: CustomKind) => {
    const id = newId();
    const base = { id, hidden: false, titleBn: "", titleEn: "" };
    const b: Block =
      kind === "notice"
        ? { ...base, kind, textBn: "", textEn: "", labelBn: "", labelEn: "", href: "" }
        : kind === "links"
          ? { ...base, kind, items: [{ labelBn: "", labelEn: "", href: "" }] }
          : kind === "video"
            ? { ...base, kind, textBn: "", textEn: "", url: "" }
            : { ...base, kind, items: [blankTestimonial()] };
    setBlocks((all) => [b, ...all]);
    setOpen(id);
  };

  return (
    <ActionForm
      action={saveHomeLayout}
      submitLabel="Save homepage"
      extraButtons={
        <>
          <a href={`/${lang}`} target="_blank" rel="noopener" className={btnGhost}>
            View homepage
          </a>
          <ConfirmButton
            className={btnGhost}
            confirmLabel="Yes, reset"
            onConfirm={async () => {
              await resetHomeLayout();
              setBlocks(defaultBlocks());
              setOpen(null);
              router.refresh();
            }}
          >
            Reset to default
          </ConfirmButton>
        </>
      }
    >
      {() => (
        <div className="flex flex-col gap-4">
          <input type="hidden" name="blocks" value={JSON.stringify(blocks)} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnGhost} disabled={custom >= MAX_CUSTOM} onClick={() => add("notice")}>
              <Megaphone className="size-4" /> Add a notice
            </button>
            <button type="button" className={btnGhost} disabled={custom >= MAX_CUSTOM} onClick={() => add("links")}>
              <Link2 className="size-4" /> Add links
            </button>
            <button type="button" className={btnGhost} disabled={custom >= MAX_CUSTOM} onClick={() => add("video")}>
              <Video className="size-4" /> Add a video
            </button>
            <button type="button" className={btnGhost} disabled={custom >= MAX_CUSTOM} onClick={() => add("testimonials")}>
              <MessageSquareQuote className="size-4" /> Add testimonials
            </button>
          </div>
          <p className="rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">Top of the page: title, search and quick links (always first)</p>
          <ol className="flex flex-col gap-2">
            {blocks.map((b, i) => {
              const builtIn = isBuiltIn(b);
              const name = builtIn ? BUILT_IN_LABEL[b.kind] : `${KIND_NAME[b.kind]}${b.titleEn || b.titleBn ? `: ${b.titleEn || b.titleBn}` : ""}`;
              return (
                <li key={b.id} data-block={b.id} className={`rounded-2xl border border-border p-3 ${b.hidden ? "bg-muted/60" : "bg-card"}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="w-6 text-center text-sm text-muted-foreground">{i + 1}</span>
                    <span className={`min-w-0 flex-1 basis-40 truncate text-sm font-medium ${b.hidden ? "text-muted-foreground line-through" : ""}`}>{name}</span>
                    {!builtIn && (
                      <button type="button" className={btnGhost} onClick={() => setOpen(open === b.id ? null : b.id)}>
                        {open === b.id ? "Close" : "Edit"}
                      </button>
                    )}
                    <button type="button" className={iconBtn} aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUp className="size-4" />
                    </button>
                    <button type="button" className={iconBtn} aria-label="Move down" disabled={i === blocks.length - 1} onClick={() => move(i, 1)}>
                      <ArrowDown className="size-4" />
                    </button>
                    <button type="button" className={iconBtn} aria-label={b.hidden ? "Show" : "Hide"} title={b.hidden ? "Hidden — click to show" : "Shown — click to hide"} onClick={() => set(b.id, { hidden: !b.hidden })}>
                      {b.hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                    {!builtIn && (
                      <ConfirmButton className={iconBtn} confirmLabel="Remove" onConfirm={async () => setBlocks((all) => all.filter((x) => x.id !== b.id))}>
                        <Trash2 className="size-4" aria-hidden /><span className="sr-only">Remove block</span>
                      </ConfirmButton>
                    )}
                  </div>
                  {open === b.id && b.kind === "notice" && <NoticeFields b={b} onChange={(p) => set(b.id, p)} />}
                  {open === b.id && b.kind === "links" && <LinksFields b={b} onChange={(p) => set(b.id, p)} />}
                  {open === b.id && b.kind === "video" && <VideoFields b={b} onChange={(p) => set(b.id, p)} />}
                  {open === b.id && b.kind === "testimonials" && <TestimonialFields b={b} onChange={(p) => set(b.id, p)} />}
                </li>
              );
            })}
          </ol>
          <p className="text-xs text-muted-foreground">
            Links: a site path such as <code>/exams</code> (the language is added for you) or a full <code>https://</code> address. Fill both languages; an empty one falls back to the other.
            Testimonials: only real words from real people, with their permission.
          </p>
        </div>
      )}
    </ActionForm>
  );
}

function Pair({ label, bn, en, onBn, onEn, area, max }: { label: string; bn: string; en: string; onBn: (v: string) => void; onEn: (v: string) => void; area?: boolean; max: number }) {
  const El = area ? "textarea" : "input";
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Label text={`${label} (বাংলা)`}>
        <El className={input} value={bn} maxLength={max} rows={area ? 3 : undefined} onChange={(e) => onBn(e.target.value)} />
      </Label>
      <Label text={`${label} (English)`}>
        <El className={input} value={en} maxLength={max} rows={area ? 3 : undefined} onChange={(e) => onEn(e.target.value)} />
      </Label>
    </div>
  );
}

function NoticeFields({ b, onChange }: { b: NoticeBlock; onChange: (p: Partial<NoticeBlock>) => void }) {
  return (
    <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
      <Pair label="Title" bn={b.titleBn} en={b.titleEn} max={120} onBn={(v) => onChange({ titleBn: v })} onEn={(v) => onChange({ titleEn: v })} />
      <Pair label="Text" area bn={b.textBn} en={b.textEn} max={600} onBn={(v) => onChange({ textBn: v })} onEn={(v) => onChange({ textEn: v })} />
      <Pair label="Button label" bn={b.labelBn} en={b.labelEn} max={40} onBn={(v) => onChange({ labelBn: v })} onEn={(v) => onChange({ labelEn: v })} />
      <Label text="Button link" hint="Leave empty for no button.">
        <input className={input} value={b.href} maxLength={500} placeholder="/exams" onChange={(e) => onChange({ href: e.target.value })} />
      </Label>
    </div>
  );
}

function LinksFields({ b, onChange }: { b: LinksBlock; onChange: (p: Partial<LinksBlock>) => void }) {
  const setItem = (i: number, p: Partial<LinksBlock["items"][number]>) => onChange({ items: b.items.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  return (
    <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
      <Pair label="Heading" bn={b.titleBn} en={b.titleEn} max={120} onBn={(v) => onChange({ titleBn: v })} onEn={(v) => onChange({ titleEn: v })} />
      {b.items.map((x, i) => (
        <div key={i} className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <Label text="Label (বাংলা)">
            <input className={input} value={x.labelBn} maxLength={80} onChange={(e) => setItem(i, { labelBn: e.target.value })} />
          </Label>
          <Label text="Label (English)">
            <input className={input} value={x.labelEn} maxLength={80} onChange={(e) => setItem(i, { labelEn: e.target.value })} />
          </Label>
          <Label text="Link">
            <input className={input} value={x.href} maxLength={500} placeholder="/documents" onChange={(e) => setItem(i, { href: e.target.value })} />
          </Label>
          <button type="button" className={iconBtn} aria-label="Remove link" onClick={() => onChange({ items: b.items.filter((_, j) => j !== i) })}>
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      {b.items.length < MAX_LINKS && (
        <button type="button" className={`${btnGhost} w-fit`} onClick={() => onChange({ items: [...b.items, { labelBn: "", labelEn: "", href: "" }] })}>
          <Plus className="size-4" /> Add a link
        </button>
      )}
    </div>
  );
}

function VideoFields({ b, onChange }: { b: VideoBlock; onChange: (p: Partial<VideoBlock>) => void }) {
  const ok = b.url === "" || youtubeId(b.url) !== null;
  return (
    <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
      <Label text="YouTube link" hint={ok ? "A watch, youtu.be or Shorts link. The player loads only when someone presses play." : "This is not a YouTube video link."}>
        <input className={input} value={b.url} maxLength={300} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => onChange({ url: e.target.value })} />
      </Label>
      <Pair label="Heading" bn={b.titleBn} en={b.titleEn} max={120} onBn={(v) => onChange({ titleBn: v })} onEn={(v) => onChange({ titleEn: v })} />
      <Pair label="Text" area bn={b.textBn} en={b.textEn} max={400} onBn={(v) => onChange({ textBn: v })} onEn={(v) => onChange({ textEn: v })} />
    </div>
  );
}

function TestimonialFields({ b, onChange }: { b: TestimonialsBlock; onChange: (p: Partial<TestimonialsBlock>) => void }) {
  const setItem = (i: number, p: Partial<TestimonialsBlock["items"][number]>) => onChange({ items: b.items.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  return (
    <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3">
      <Pair label="Heading" bn={b.titleBn} en={b.titleEn} max={120} onBn={(v) => onChange({ titleBn: v })} onEn={(v) => onChange({ titleEn: v })} />
      {b.items.map((x, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-xl border border-border p-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
            <Label text="Name">
              <input className={input} value={x.name} maxLength={80} onChange={(e) => setItem(i, { name: e.target.value })} />
            </Label>
            <Label text="Who (বাংলা)" hint="e.g. HSC 2026, Dhaka">
              <input className={input} value={x.roleBn} maxLength={80} onChange={(e) => setItem(i, { roleBn: e.target.value })} />
            </Label>
            <Label text="Who (English)">
              <input className={input} value={x.roleEn} maxLength={80} onChange={(e) => setItem(i, { roleEn: e.target.value })} />
            </Label>
            <button type="button" className={iconBtn} aria-label="Remove testimonial" onClick={() => onChange({ items: b.items.filter((_, j) => j !== i) })}>
              <Trash2 className="size-4" />
            </button>
          </div>
          <Pair label="Their words" area bn={x.textBn} en={x.textEn} max={500} onBn={(v) => setItem(i, { textBn: v })} onEn={(v) => setItem(i, { textEn: v })} />
        </div>
      ))}
      {b.items.length < MAX_TESTIMONIALS && (
        <button type="button" className={`${btnGhost} w-fit`} onClick={() => onChange({ items: [...b.items, blankTestimonial()] })}>
          <Plus className="size-4" /> Add a testimonial
        </button>
      )}
    </div>
  );
}
