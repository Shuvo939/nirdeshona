"use client";

import { Code2, Keyboard, Search, X } from "@/components/icons";
import { useEffect, useMemo, useRef, useState } from "react";

import { MathTex } from "@/components/content/math";
import { loadMathLive } from "@/lib/browser/libs";
import { MATH_GROUPS, plainTex, previewTex } from "@/lib/math/templates";
import { cn } from "@/lib/utils";

type Lang = "bn" | "en";
const T = {
  bn: { keyboard: "কিবোর্ড", title: "সমীকরণ", inline: "লাইনের ভেতরে", block: "আলাদা লাইনে", latex: "LaTeX", insert: "যোগ করুন", update: "বদলান", cancel: "বাতিল", search: "খুঁজুন: ভগ্নাংশ, sin, বিক্রিয়া…", loading: "এডিটর আসছে…", hint: "ওপরের ঘরে লিখুন বা নিচের বোতাম চাপুন। □ ঘরগুলো Tab দিয়ে পূরণ করুন।", empty: "কিছু পাওয়া যায়নি", preview: "দেখতে যেমন হবে" },
  en: { keyboard: "Keyboard", title: "Equation", inline: "In the line", block: "On its own line", latex: "LaTeX", insert: "Insert", update: "Update", cancel: "Cancel", search: "Search: fraction, sin, reaction…", loading: "Loading the editor…", hint: "Type in the box or tap a button below. Fill the □ boxes with Tab.", empty: "Nothing found", preview: "Preview" },
};

type VK = { visible: boolean; boundingRect: DOMRect; show: () => void; hide: () => void; addEventListener: (t: string, f: () => void) => void; removeEventListener: (t: string, f: () => void) => void };
type MF = HTMLElement & { value: string; insert: (s: string, o?: Record<string, unknown>) => boolean; focus: () => void; mathVirtualKeyboardPolicy?: string; smartFence?: boolean };

/**
 * The equation editor: a visual maths box (MathLive, with its on-screen keyboard on phones), the
 * LaTeX beside it for those who know it, and every textbook formula as an insert button, grouped by
 * subject and searchable (lib/math/templates.ts). Inserts `tex` in the line or on its own line.
 */
export function EquationDialog({ lang, initial, display: initialDisplay = false, chemistry = false, onInsert, onClose }: { lang: Lang; initial?: string; display?: boolean; chemistry?: boolean; onInsert: (tex: string, display: boolean) => void; onClose: () => void }) {
  const t = T[lang];
  const host = useRef<HTMLDivElement>(null);
  const mf = useRef<MF | null>(null);
  const [tex, setTex] = useState(initial ?? "");
  const [display, setDisplay] = useState(initialDisplay);
  const [ready, setReady] = useState<"loading" | "ok" | "failed">("loading");
  const [showTex, setShowTex] = useState(false);
  const [group, setGroup] = useState(chemistry ? "chemistry" : "basic");
  const [q, setQ] = useState("");
  // MathLive's on-screen keyboard: the sheet sits above it, so nothing is hidden under it.
  const [kb, setKb] = useState(0);
  useEffect(() => {
    const vk = (window as unknown as { mathVirtualKeyboard?: VK }).mathVirtualKeyboard;
    if (!vk || ready !== "ok") return;
    const on = () => setKb(vk.visible ? Math.round(vk.boundingRect.height) : 0);
    vk.addEventListener("geometrychange", on);
    return () => vk.removeEventListener("geometrychange", on);
  }, [ready]);
  const toggleKb = () => {
    const vk = (window as unknown as { mathVirtualKeyboard?: VK }).mathVirtualKeyboard;
    if (!vk) return;
    if (vk.visible) vk.hide();
    else {
      mf.current?.focus();
      vk.show();
    }
  };

  // The visual box (loaded on first open).
  useEffect(() => {
    let live = true;
    loadMathLive()
      .then((m) => {
        if (!live || !host.current) return;
        const el = new m.MathfieldElement() as unknown as MF;
        el.value = initial ?? "";
        // Our formula buttons are the main way in; MathLive's own keyboard opens from the ⌨ button.
        el.mathVirtualKeyboardPolicy = "manual";
        el.smartFence = true;
        el.setAttribute("aria-label", t.title);
        el.className = "nd-mathfield";
        el.addEventListener("input", () => setTex(el.value));
        host.current.appendChild(el);
        mf.current = el;
        setReady("ok");
        requestAnimationFrame(() => el.focus());
      })
      .catch(() => live && setReady("failed"));
    return () => {
      live = false;
      mf.current?.remove();
      mf.current = null;
      (window as unknown as { mathVirtualKeyboard?: { hide: () => void } }).mathVirtualKeyboard?.hide();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Esc closes; the page behind doesn't scroll.
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const put = (s: string) => {
    if (mf.current && ready === "ok") {
      mf.current.insert(s, { selectionMode: "placeholder", focus: true, format: "latex" });
      setTex(mf.current.value);
    } else setTex((x) => `${x}${x && !x.endsWith(" ") ? " " : ""}${plainTex(s)}`);
  };
  const editTex = (v: string) => {
    setTex(v);
    if (mf.current) mf.current.value = v;
  };

  const items = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return MATH_GROUPS.find((g) => g.id === group)?.items ?? [];
    return MATH_GROUPS.flatMap((g) => g.items.filter((it) => `${it.tex} ${it.bn ?? ""} ${it.en ?? ""} ${g.bn} ${g.en} ${g.keys ?? ""}`.toLowerCase().includes(s))).slice(0, 80);
  }, [group, q]);

  const done = () => {
    const out = tex.trim();
    if (out) onInsert(out, display);
    onClose();
  };

  return (
    <div className="fixed inset-x-0 top-0 z-[70] flex items-end justify-center bg-foreground/30 backdrop-blur-sm sm:items-center sm:p-4" style={{ bottom: kb }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal aria-label={t.title} className="flex max-h-[92%] w-full flex-col overflow-hidden rounded-t-3xl bg-card shadow-float sm:max-w-3xl sm:rounded-3xl">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <h2 className="mr-auto font-bold">{t.title}</h2>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1 text-xs font-semibold">
            {[false, true].map((d) => (
              <button key={String(d)} type="button" onClick={() => setDisplay(d)} className={cn("h-8 rounded-full px-3 transition", display === d ? "bg-card shadow-soft" : "text-muted-foreground")}>
                {d ? t.block : t.inline}
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} aria-label={t.cancel} className="grid size-9 place-items-center rounded-full hover:bg-muted">
            <X className="size-5" />
          </button>
        </div>

        <div className="flex flex-col gap-2 px-4 pt-3">
          <div className={cn("min-h-16 rounded-2xl bg-muted/60 px-3 py-2 text-2xl ring-1 ring-border focus-within:ring-foreground/30", ready === "failed" && "hidden")}>
            <div ref={host} />
            {ready === "loading" && <p className="py-3 text-sm text-muted-foreground">{t.loading}</p>}
          </div>
          {(showTex || ready === "failed") && (
            <textarea value={tex} onChange={(e) => editTex(e.target.value)} rows={2} spellCheck={false} dir="ltr" className="w-full rounded-2xl bg-muted px-3 py-2 font-mono text-sm outline-none ring-1 ring-border focus:ring-foreground/30" />
          )}
          {ready === "failed" && tex && (
            <div className="rounded-2xl bg-muted/40 px-3 py-2">
              <span className="text-xs text-muted-foreground">{t.preview}</span>
              <MathTex tex={tex} display />
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">{t.hint}</p>
            {ready === "ok" && (
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={toggleKb} className={cn("inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-semibold", kb ? "bg-foreground text-background" : "bg-muted")}>
                <Keyboard className="size-3.5" /> {t.keyboard}
              </button>
            )}
            {ready === "ok" && (
              <button type="button" onClick={() => setShowTex((s) => !s)} className={cn("inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-semibold", showTex ? "bg-foreground text-background" : "bg-muted")}>
                <Code2 className="size-3.5" /> {t.latex}
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 px-4 pt-3">
          <label className="flex h-10 items-center gap-2 rounded-full bg-muted px-3">
            <Search className="size-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className="h-full flex-1 bg-transparent text-sm outline-none" />
          </label>
          {!q && (
            <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
              {MATH_GROUPS.map((g) => (
                <button key={g.id} type="button" onClick={() => setGroup(g.id)} className={cn("h-8 shrink-0 rounded-full px-3 text-xs font-semibold transition", group === g.id ? "bg-foreground text-background" : "bg-muted")}>
                  {g[lang]}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3 pt-2">
          {items.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{t.empty}</p>}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1.5">
            {items.map((it, k) => {
              const label = it[lang];
              return (
                <button
                  key={`${it.tex}-${k}`}
                  type="button"
                  title={label ?? it.tex}
                  onClick={() => put(it.tex)}
                  // Long formulas get a wider button, so they never wrap into a column.
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-xl bg-muted/50 px-1.5 py-1.5 text-center transition hover:bg-muted",
                    it.tex.length > 18 ? "col-span-4" : it.tex.length > 9 || label ? "col-span-2" : "",
                  )}
                >
                  <span className="max-w-full overflow-hidden text-[0.95rem] leading-tight [&_.katex]:whitespace-nowrap">
                    <MathTex tex={previewTex(it.tex)} />
                  </span>
                  {label && <span className="line-clamp-1 text-[10.5px] text-muted-foreground">{label}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-2 border-t border-border px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button type="button" onClick={onClose} className="h-11 rounded-full bg-muted px-5 text-sm font-semibold">
            {t.cancel}
          </button>
          <button type="button" disabled={!tex.trim()} onClick={done} className="h-11 flex-1 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-soft disabled:opacity-50">
            {initial ? t.update : t.insert}
          </button>
        </div>
      </div>
    </div>
  );
}
