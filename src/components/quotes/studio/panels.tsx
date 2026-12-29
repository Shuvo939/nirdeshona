"use client";

import { useRef, useState } from "react";

import { Plus, X, ImagePlus } from "@/components/icons";
import { AUTHOR_STYLES, DECOS, OWN, STUDIO_SIZES, TEMPLATES, type Align, type Deco, type Design } from "@/lib/quotes/studio/catalog";
import { backsFor, designOf, fontsFor, templatesFor, wear, words, type Used } from "@/lib/quotes/studio/rules";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { StudioWords } from "@/lib/i18n/studio";
import { cn } from "@/lib/utils";

import { allFonts, backOf, fontOf, type DrawOptions, type PictureQuote } from "./draw";
import { Chip, Chips, Colors, Row, Slide, Tile } from "./parts";
import { FontSample, Thumb } from "./thumb";

export type PanelProps = {
  S: StudioWords;
  locale: Locale;
  q: PictureQuote;
  /** Language of the quote's words. */
  lang: string;
  topic: string | null;
  d: Design;
  set: (to: Partial<Design>, tag?: string) => void;
  own: DrawOptions["own"];
  used: Used;
};
const nameOf = (x: { bn: string; en: string }, l: Locale) => (l === "en" ? x.en : x.bn);
const pct = (n: number, l: Locale) => `${formatNumber(n, l)}%`;

export function TemplatePanel({ S, locale, q, topic, d, set, own, used, styles, onKeep, onDrop }: PanelProps & { styles: Design[]; onKeep: () => void; onDrop: (i: number) => void }) {
  // The order stays as it was when the panel opened: nothing jumps under the finger.
  const [list] = useState(() => {
    const all = templatesFor(topic, used);
    return [...all.filter((t) => t.id === d.template), ...all.filter((t) => t.id !== d.template)];
  });
  return (
    <Row label={S.tabs.template}>
      {styles.map((s, i) => (
        <div key={`s${i}`} className="relative w-[5.25rem] shrink-0 snap-start md:w-auto">
          <Tile className="w-full" on={false} label={S.mineStyle.replace("{n}", formatNumber(i + 1, locale))} onClick={() => set(wear(d, s, topic))}>
            <Thumb q={q} d={{ ...wear(d, s, topic), size: "post" }} />
          </Tile>
          <button type="button" onClick={() => onDrop(i)} aria-label={S.drop} title={S.drop} className="absolute -right-1 -top-1 grid size-9 place-items-center">
            <span className="grid size-6 place-items-center rounded-full border border-border bg-card">
              <X className="size-3.5" />
            </span>
          </button>
        </div>
      ))}
      {list.map((t) => {
        const to = wear(d, designOf(t), topic);
        return (
          <Tile key={t.id} on={d.template === t.id && d.bg === t.look.bg && d.font === t.look.font} label={nameOf(t, locale)} onClick={() => set(to)}>
            <Thumb q={q} d={{ ...to, size: "post" }} own={own} />
          </Tile>
        );
      })}
      <button type="button" onClick={onKeep} className="w-[5.25rem] shrink-0 snap-start text-center md:w-auto">
        <span className="grid aspect-[4/5] place-items-center rounded-xl border border-dashed border-border text-muted-foreground transition hover:border-foreground/40 hover:text-foreground">
          <Plus className="size-6" />
        </span>
        <span className="mt-1.5 block truncate text-xs leading-5 text-muted-foreground">{S.keep}</span>
      </button>
    </Row>
  );
}

export function FontPanel({ S, locale, q, d, set, used }: PanelProps) {
  const [list] = useState(() => fontsFor(TEMPLATES.find((t) => t.id === d.template)?.look.font ?? d.font, used, allFonts()));
  const text = q.text.trim().split(/\s+/).slice(0, 3).join(" ");
  return (
    <Row label={S.tabs.font} cols="md:grid-cols-2">
      {list.map((id) => {
        const f = fontOf(id);
        return (
          <Tile key={id} className="w-40" on={d.font === id} label={nameOf(f, locale)} sub={S.fontKind[f.kind]} onClick={() => set({ font: id })}>
            <span className="grid h-[4.5rem] items-center px-3 text-left">
              <FontSample id={id} text={text} />
            </span>
          </Tile>
        );
      })}
    </Row>
  );
}

export function BackPanel({ S, locale, q, topic, d, set, own, onOwn }: PanelProps & { onOwn: (f: File) => void }) {
  const [list] = useState(() => backsFor(topic, d.bg));
  const file = useRef<HTMLInputElement>(null);
  const b = backOf(d.bg);
  return (
    <div className="flex flex-col gap-1">
      <Row label={S.tabs.bg}>
        {topic !== "faith" && (
          <Tile on={d.bg === OWN} label={S.own} onClick={() => file.current?.click()}>
            {own ? (
              <Thumb q={q} d={{ ...d, size: "post", bg: OWN }} own={own} />
            ) : (
              <span className="grid aspect-[4/5] place-items-center text-muted-foreground">
                <ImagePlus className="size-6" />
              </span>
            )}
          </Tile>
        )}
        {list.map((id) => (
          <Tile key={id} on={d.bg === id} label={nameOf(backOf(id), locale)} onClick={() => set({ bg: id })}>
            <Thumb q={q} d={{ ...d, size: "post", bg: id }} />
          </Tile>
        ))}
      </Row>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        data-own-photo
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onOwn(f);
        }}
      />
      {b.kind === "photo" && (
        <>
          <Slide label={S.dim} min={0} max={80} step={5} value={d.dim} show={pct(d.dim, locale)} onChange={(dim) => set({ dim }, "dim")} />
          <Slide label={S.blur} min={0} max={100} step={5} value={d.blur} show={pct(d.blur, locale)} onChange={(blur) => set({ blur }, "blur")} />
          <p className="text-xs text-muted-foreground">{d.bg === OWN ? S.ownHint : S.photoBy.replace("{name}", b.by ?? "")}</p>
        </>
      )}
    </div>
  );
}

export function TextPanel({ S, locale, q, lang, d, set, mine, onMine }: PanelProps & { mine: string | null; onMine: (t: string | null) => void }) {
  const [part, setPart] = useState<keyof StudioWords["text"]>("size");
  const [mode, setMode] = useState<"marked" | "breaks">("marked");
  const list = words(q.text);
  const aligns: Align[] = ["left", "center", "right"];
  const alignChips = (label: string, now: Align, to: (a: Align) => void) => (
    <Chips label={label}>
      {aligns.map((a) => (
        <Chip key={a} on={now === a} onClick={() => to(a)}>
          {S.aligns[a]}
        </Chip>
      ))}
    </Chips>
  );
  return (
    <div className="flex flex-col gap-2.5">
      <Chips label={S.tabs.text}>
        {(Object.keys(S.text) as (typeof part)[]).map((k) => (
          <Chip key={k} on={part === k} onClick={() => setPart(k)}>
            {S.text[k]}
          </Chip>
        ))}
      </Chips>
      {part === "size" && (
        <div>
          <Slide label={S.scale} min={50} max={160} step={5} value={d.scale} show={pct(d.scale, locale)} onChange={(scale) => set({ scale }, "scale")} />
          <Slide label={S.line} min={80} max={150} step={5} value={d.line} show={pct(d.line, locale)} onChange={(line) => set({ line }, "line")} />
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {alignChips(S.align, d.align, (align) => set({ align }))}
            {(d.x !== 0 || d.y !== 0) && (
              <Chip on={false} onClick={() => set({ x: 0, y: 0 })}>
                {S.middle}
              </Chip>
            )}
          </div>
        </div>
      )}
      {part === "color" && (
        <>
          <Colors label={S.ink} value={d.ink} first={{ value: "auto", label: S.auto }} onPick={(c) => set({ ink: c ?? "auto" })} />
          <Colors label={S.ink2} value={d.ink2} first={{ value: null, label: S.none }} onPick={(ink2) => set({ ink2 })} />
          <Chips label={S.text.color}>
            {(["shadow", "outline", "band"] as const).map((k) => (
              <Chip key={k} on={d[k]} onClick={() => set({ [k]: !d[k] })}>
                {S[k]}
              </Chip>
            ))}
          </Chips>
        </>
      )}
      {part === "words" && (
        <>
          <Chips label={S.text.words}>
            {(["marked", "breaks"] as const).map((k) => (
              <Chip key={k} on={mode === k} onClick={() => setMode(k)}>
                {k === "marked" ? S.wordsMark : S.wordsBreak}
              </Chip>
            ))}
            {d[mode].length > 0 && (
              <Chip on={false} onClick={() => set({ [mode]: [] })}>
                {S.clear}
              </Chip>
            )}
          </Chips>
          <p className="text-xs text-muted-foreground">{mode === "marked" ? S.markHint : S.breakHint}</p>
          <div lang={lang} data-studio-words className="flex flex-wrap gap-1.5">
            {list.map((w, i) => {
              const on = d[mode].includes(i);
              return (
                <button key={i} type="button" aria-pressed={on} onClick={() => set({ [mode]: on ? d[mode].filter((n) => n !== i) : [...d[mode], i].sort((a, b) => a - b) })} className={cn("min-h-10 rounded-lg border px-2.5 text-[15px] transition", on ? "border-transparent bg-primary text-primary-foreground" : "border-border")}>
                  {w.t}
                  {mode === "breaks" && on && " ↵"}
                </button>
              );
            })}
          </div>
          {mode === "marked" && d.marked.length > 0 && (
            <>
              <Colors label={S.markInk} value={d.markInk} first={{ value: "accent", label: S.auto }} onPick={(c) => set({ markInk: c ?? "accent" })} />
              <Slide label={S.markScale} min={80} max={170} step={5} value={d.markScale} show={pct(d.markScale, locale)} onChange={(markScale) => set({ markScale }, "markScale")} />
              <Chips label={S.markFont}>
                <Chip on={!d.markFont} onClick={() => set({ markFont: null })}>
                  {S.same}
                </Chip>
                {allFonts().map((f) => (
                  <Chip key={f.id} on={d.markFont === f.id} onClick={() => set({ markFont: f.id })}>
                    {nameOf(f, locale)}
                  </Chip>
                ))}
              </Chips>
            </>
          )}
        </>
      )}
      {part === "author" && (
        <>
          <Row label={S.authorStyle}>
            {AUTHOR_STYLES.map((a) => (
              <Tile key={a} on={d.author === a} label={S.authors[a]} onClick={() => set({ author: a })}>
                <Thumb q={q} d={{ ...d, size: "post", author: a, bg: d.bg === OWN ? "ink" : d.bg }} />
              </Tile>
            ))}
          </Row>
          <p className="text-xs text-muted-foreground">{S.authorNote}</p>
        </>
      )}
      {part === "mine" && (
        <>
          <p className="text-sm text-muted-foreground">{S.mineText}</p>
          {mine === null ? (
            <div>
              <Chip on={false} onClick={() => onMine("")}>
                {S.mineOn}
              </Chip>
            </div>
          ) : (
            <>
              {/* 16px letters: a phone does not zoom in on the field. */}
              <textarea autoFocus value={mine} onChange={(e) => onMine(e.target.value)} maxLength={280} rows={3} placeholder={S.mineHint} aria-label={S.mineHint} className="w-full rounded-xl border border-border bg-background p-3 text-base" />
              <div>
                <Chip on={false} onClick={() => onMine(null)}>
                  {S.mineOff}
                </Chip>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

export function DecoPanel({ S, locale, q, d, set, own }: PanelProps) {
  const [kind, setKind] = useState<Deco>(() => DECOS.find((k) => d.deco[k]) ?? "mark");
  return (
    <div className="flex flex-col gap-2">
      <Chips label={S.tabs.deco}>
        {DECOS.map((k) => (
          <Chip key={k} on={kind === k} onClick={() => setKind(k)}>
            {S.deco[k]}
            {!!d.deco[k] && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
          </Chip>
        ))}
      </Chips>
      <Row label={S.deco[kind]}>
        {[0, 1, 2, 3].map((n) => {
          const deco = { ...d.deco, [kind]: n || undefined };
          return (
            <Tile key={`${kind}${n}`} on={(d.deco[kind] ?? 0) === n} label={n ? `${S.deco[kind]} ${formatNumber(n, locale)}` : S.none} onClick={() => set({ deco })}>
              <Thumb q={q} d={{ ...d, size: "post", deco }} own={own} />
            </Tile>
          );
        })}
      </Row>
    </div>
  );
}

export function SizePanel({ S, q, d, set, own }: PanelProps) {
  return (
    <div className="flex flex-col gap-2">
      <Row label={S.tabs.size} cols="md:grid-cols-5">
        {STUDIO_SIZES.map((s) => (
          <Tile key={s} on={d.size === s} label={S.kinds[s]} sub={S.sizeHint[s]} onClick={() => set({ size: s })}>
            <span className="grid h-[5.75rem] place-items-center bg-muted p-1.5">
              <span className={cn("block overflow-hidden rounded-[3px]", { post: "w-16", story: "w-[2.8rem]", square: "w-[4rem]", phone: "w-[2.3rem]", a4: "w-14" }[s])}>
                <Thumb q={q} d={{ ...d, size: s }} own={own} />
              </span>
            </span>
          </Tile>
        ))}
      </Row>
      <div className="flex items-center gap-3">
        <span className="shrink-0 text-xs font-semibold text-muted-foreground">{S.logo}</span>
        <Chips label={S.logo}>
          {(["left", "center", "right"] as const).map((a) => (
            <Chip key={a} on={d.logo === a} onClick={() => set({ logo: a })}>
              {S.aligns[a]}
            </Chip>
          ))}
        </Chips>
      </div>
    </div>
  );
}
