"use client";

import { toast } from "@/components/community/toast";
import { RotateCcw } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import { over } from "@/lib/tools/cv/color";
import { FONT_IDS, FOOTS, GAP, shownSections, SIZE, type Doc, type FontId, type Look, type Section } from "@/lib/tools/cv/model";
import { ALIGNS, BOXES, DECOS, FOOT_PARTS, LISTS, newBottom, newStyle, newTop, plainStyle, RANGE, TAG_WAYS, type Bottom, type Style, type Top } from "@/lib/tools/cv/style";
import { BORDERS, HEADS_OF, lookOf, MARKS, SIDE_TYPES, SIDES_OF, templateOf } from "@/lib/tools/cv/templates";
import { HEADS } from "@/lib/tools/cv/words";
import { cn } from "@/lib/utils";

import { field, Slider, softBtn } from "../base/parts";
import { Choice, Colour, Group, pill, Row, Strip, Tick } from "./controls";
import { FONT } from "./sheet";
import type { Change } from "./write";

/** What is being styled: the whole page, its head, its foot, or one section by its id. */
export type Scope = string;
export const scopeOf = (part: string): Scope => (part === "person" ? "head" : part === "letter" ? "page" : part);
export const partName = (s: Section, locale: Locale, T: CvText) => s.title.trim() || (s.type === "custom" ? T.section.untitled : HEADS[locale][s.type]);

function Fonts({ value, first, onChange, T }: { value: FontId | ""; /** The page's own, when "like the page" is a choice. */ first?: FontId; onChange: (f: FontId | "") => void; T: CvText }) {
  return (
    <Row label={T.design.font}>
      <div className="grid grid-cols-2 gap-1.5">
        {first && <button type="button" aria-pressed={!value} onClick={() => onChange("")} className={cn(face, "col-span-2")}>{T.design.fontSame}</button>}
        {FONT_IDS.map((f) => <button key={f} type="button" data-font={f} aria-pressed={value === f} onClick={() => onChange(f)} className={face} style={{ fontFamily: FONT[f] }}>{T.look.fonts[f]}</button>)}
      </div>
    </Row>
  );
}
const face = "min-h-11 truncate rounded-xl border border-border px-3 text-left text-base transition hover:bg-muted aria-pressed:border-foreground aria-pressed:ring-1 aria-pressed:ring-foreground lg:min-h-9 lg:text-sm";

/** Colours, letters, headings and layout: of the page, or of the part that was pressed on it. */
export function StylePanel({ doc, change, scope, setScope, locale, T }: { doc: Doc; change: Change; scope: Scope; setScope: (s: Scope) => void; locale: Locale; T: CvText }) {
  const D = T.design;
  const letter = doc.kind === "letter";
  const sections = letter ? [] : shownSections(doc);
  const section = sections.find((s) => s.id === scope);
  const at = section || scope === "head" || scope === "foot" ? scope : "page";
  const set = (to: Partial<Look>, tag?: string) => change((d) => ({ ...d, look: { ...d.look, ...to } }), tag && `look.${tag}`);
  const percent = (n: number) => `${new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(n)}%`;
  const slide = (label: string, value: number, range: readonly [number, number], onChange: (n: number) => void, step = 1) => <Slider label={label} value={value} range={range} step={step} rest={100} shown={percent(value)} onChange={onChange} reset={D.reset} />;
  return (
    <div className="flex flex-col gap-3" data-scope={at}>
      <Strip label={D.scope} now={at} T={T}>
        {[["page", D.page], ["head", D.head], ...sections.map((s) => [s.id, partName(s, locale, T)]), ["foot", D.foot]].map(([id, name]) => <button key={id} type="button" data-scope-choice={id} aria-pressed={at === id} onClick={() => setScope(id)} className={pill}>{name}</button>)}
      </Strip>
      {at === "page" ? <PagePart {...{ doc, set, slide, letter, change, T, locale }} hasOwn={sections.some((s) => !plainStyle(s.style))} /> : at === "head" ? <HeadPart {...{ doc, set, slide, letter, T }} /> : at === "foot" ? <FootPart {...{ doc, set, slide, T }} /> : <SectionPart {...{ doc, change, slide, T }} s={section!} />}
    </div>
  );
}

type SetLook = (to: Partial<Look>, tag?: string) => void;
type Slide = (label: string, value: number, range: readonly [number, number], onChange: (n: number) => void, step?: number) => React.ReactNode;
const names = <const V extends string>(ids: readonly V[], words: Record<NoInfer<V>, string>) => ids.map((v) => [v, words[v]] as const);

function PagePart({ doc, set, slide, letter, hasOwn, change, T }: { doc: Doc; set: SetLook; slide: Slide; letter: boolean; hasOwn: boolean; change: Change; locale: Locale; T: CvText }) {
  const D = T.design;
  const l = doc.look;
  const now = templateOf(l.template, doc.kind);
  const t = lookOf(doc);
  const back = l.back || "#ffffff";
  return (
    <>
      {!letter && <p className="text-xs leading-relaxed text-muted-foreground">{D.hint}</p>}
      {hasOwn && <button type="button" onClick={() => change((d) => ({ ...d, sections: d.sections.map((s) => ({ ...s, style: undefined })) }))} className={cn(softBtn, "h-10 lg:h-9")}><RotateCcw className="size-4" /> {D.allLike}</button>}
      <Group title={D.groups.colour}>
        <Colour label={D.main} value={l.color} first={now.color} onChange={(color, tag) => set({ color }, tag)} T={T} />
        <Colour label={D.paper} value={l.back} first="#ffffff" pale onChange={(v, tag) => set({ back: v === "#ffffff" ? "" : v }, tag && "back")} T={T} />
        <Colour label={D.text} value={l.text} first={l.back ? over(back) : "#18181b"} onChange={(text, tag) => set({ text }, tag && "text")} T={T} />
      </Group>
      <Group title={D.groups.letters}>
        <Fonts value={l.font || now.font || "hind"} onChange={(font) => set({ font })} T={T} />
        {slide(D.size, l.size, SIZE, (size) => set({ size }, "size"))}
        {slide(D.gap, l.gap, GAP, (gap) => set({ gap }, "gap"), 5)}
        {slide(D.line, l.line, RANGE.line, (line) => set({ line }, "line"), 5)}
        <Choice label={D.align} value={l.align || "left"} options={names(["left", "justify"], D.aligns)} onChange={(v) => set({ align: v === "left" ? "" : v })} />
      </Group>
      {!letter && (
        <Group title={D.groups.heading}>
          <Choice label={T.look.mark} data="data-mark-choice" value={t.mark} options={names(MARKS, T.look.marks)} onChange={(m) => set({ mark: m === now.mark ? "" : m })} />
        </Group>
      )}
      <Group title={D.groups.build} shut={letter}>
        <Choice label={T.look.side} data="data-side-choice" value={t.side} options={names(SIDES_OF, T.look.sides)} onChange={(x) => set({ side: x === now.side ? "" : x })} />
        {t.side !== "none" && <Choice label={D.colFill} data="data-fill-choice" value={t.fill ?? "tint"} options={names(["tint", "solid", "line"], D.fills)} onChange={(x) => set({ fill: x === (now.fill ?? "tint") ? "" : x })} />}
        {t.side !== "none" && slide(D.colWidth, l.col, RANGE.col, (col) => set({ col }, "col"), 5)}
        {!letter && <Choice label={D.list} data="data-list-choice" value={t.list ?? "plain"} options={names(LISTS, D.lists)} onChange={(x) => set({ list: x === (now.list ?? "plain") ? "" : x })} />}
        {!letter && <Choice label={D.tags} data="data-tags-choice" value={t.tags ?? "plain"} options={names(TAG_WAYS, D.tagWays)} onChange={(x) => set({ tags: x === (now.tags ?? "plain") ? "" : x })} />}
        {!letter && t.tags === "bars" && <p className="-mt-2 text-xs leading-relaxed text-muted-foreground">{D.tagsHint}</p>}
        {!letter && (
          <div>
            <Tick label={D.table} on={!!t.table} onChange={(on) => set({ table: on === !!now.table ? "" : on ? "on" : "off" })} />
            <Tick label={D.lined} on={!!t.lined} onChange={(on) => set({ lined: on === !!now.lined ? "" : on ? "on" : "off" })} />
          </div>
        )}
      </Group>
      <Group title={D.groups.behind} shut>
        <Choice label={D.deco} data="data-deco" value={l.deco} options={names(DECOS, D.decos)} onChange={(deco) => set({ deco })} />
        <Choice label={D.border} data="data-border-choice" value={t.border ?? "none"} options={names(["none", ...BORDERS], D.borders)} onChange={(x) => set({ border: x === (now.border ?? "none") ? "" : x })} />
      </Group>
    </>
  );
}

function HeadPart({ doc, set, slide, letter, T }: { doc: Doc; set: SetLook; slide: Slide; letter: boolean; T: CvText }) {
  const D = T.design;
  const now = templateOf(doc.look.template, doc.kind);
  const t = lookOf(doc);
  const o = doc.look.top;
  const top = (to: Partial<Top>, tag?: string) => set({ top: { ...o, ...to } }, tag && `top.${tag}`);
  const heads = HEADS_OF.filter((h) => (h !== "none" || letter) && (h !== "side" || t.side !== "none"));
  const touched = JSON.stringify(o) !== JSON.stringify(newTop()) || !!doc.look.head;
  return (
    <>
      {touched && <button type="button" onClick={() => set({ top: newTop(), head: "" })} className={cn(softBtn, "h-10 lg:h-9")}><RotateCcw className="size-4" /> {D.reset}</button>}
      <Group title={D.headKind}>
        <Choice label={D.headKind} data="data-head-choice" value={t.head} options={names(heads, D.heads)} onChange={(h) => set({ head: h === now.head ? "" : h })} />
        <Choice label={D.align} data="data-align-choice" value={o.align} options={[["", D.same], ...names(["left", "center", "right"], D.aligns)]} onChange={(align) => top({ align })} />
        {!letter && t.side === "none" && <Choice label={D.photoAt} value={o.photo || "right"} options={names(["left", "right"], D.aligns)} onChange={(v) => top({ photo: v === "right" ? "" : v })} />}
      </Group>
      <Group title={D.groups.colour}>
        <Colour label={D.nameColor} value={o.nameColor} first={doc.look.color || now.color} onChange={(nameColor, tag) => top({ nameColor }, tag && "name")} T={T} />
        <Colour label={D.ground} value={o.back} onChange={(back, tag) => top({ back }, tag && "back")} T={T} pale />
        <Colour label={D.text} value={o.text} first="#18181b" onChange={(text, tag) => top({ text }, tag && "text")} T={T} />
      </Group>
      <Group title={D.groups.letters}>
        {slide(D.nameSize, o.name, RANGE.name, (name) => top({ name }, "size"))}
        <Fonts value={o.font} first="hind" onChange={(font) => top({ font })} T={T} />
      </Group>
      <Group title={D.groups.contact}>
        <Choice label={D.contactLay} data="data-lay-choice" value={o.contact || "line"} options={names(["line", "stack", "grid"], D.lays)} onChange={(v) => top({ contact: v === "line" ? "" : v })} />
        <Choice label={D.icons} data="data-icons-choice" value={o.icons || (t.mark === "icon" ? "on" : "off")} options={[["on", D.on], ["off", D.off]]} onChange={(icons) => top({ icons })} />
      </Group>
    </>
  );
}

function FootPart({ doc, set, slide, T }: { doc: Doc; set: SetLook; slide: Slide; T: CvText }) {
  const D = T.design;
  const o = doc.look.bottom;
  // Something was asked for at the foot: it should be seen on a single page too.
  const foot = (to: Partial<Bottom>, tag?: string) => set({ bottom: { ...o, ...to }, ...(doc.look.foot === "all" ? {} : { foot: "all" as const }) }, tag && `foot.${tag}`);
  const touched = JSON.stringify(o) !== JSON.stringify(newBottom()) || doc.look.foot !== "auto";
  return (
    <>
      {touched && <button type="button" onClick={() => set({ bottom: newBottom(), foot: "auto" })} className={cn(softBtn, "h-10 lg:h-9")}><RotateCcw className="size-4" /> {D.reset}</button>}
      <Group title={D.foot}>
        <Choice label={D.footShow} data="data-foot-show" value={doc.look.foot} options={names(FOOTS, T.sheet.foots)} onChange={(x) => set({ foot: x })} />
        <div className="grid grid-cols-3 gap-2">
          {(["left", "middle", "right"] as const).map((k) => (
            <label key={k} className="flex min-w-0 flex-col gap-1 text-sm font-medium text-muted-foreground lg:text-xs">
              {D.slots[k]}
              <select data-foot={k} value={o[k]} onChange={(e) => foot({ [k]: e.target.value })} className={cn(field, "px-2")}>
                {FOOT_PARTS.map((p) => <option key={p} value={p}>{D.footParts[p]}</option>)}
              </select>
            </label>
          ))}
        </div>
        {[o.left, o.middle, o.right].includes("own") && <input aria-label={D.footText} placeholder={D.footText} maxLength={120} value={o.text} onChange={(e) => foot({ text: e.target.value }, "words")} className={field} />}
        <Tick label={D.footLine} on={o.line} onChange={(line) => foot({ line })} />
        <Colour label={D.text} value={o.color} first="#71717a" onChange={(color, tag) => foot({ color }, tag && "color")} T={T} />
        {slide(D.size, o.size, RANGE.foot, (size) => foot({ size }, "size"), 5)}
      </Group>
    </>
  );
}

function SectionPart({ doc, s, change, slide, T }: { doc: Doc; s: Section; change: Change; slide: Slide; T: CvText }) {
  const D = T.design;
  const t = lookOf(doc);
  const page = doc.look;
  const o = s.style ?? newStyle();
  const put = (to: Partial<Style>, tag?: string) => change((d) => ({ ...d, sections: d.sections.map((x) => (x.id === s.id ? { ...x, style: { ...(x.style ?? newStyle()), ...to } } : x)) }), tag && `style.${s.id}.${tag}`);
  const own = !plainStyle(s.style);
  // The place and the page break are this section's own business.
  const give = () => {
    change((d) => ({ ...d, sections: d.sections.map((x) => (x.id === s.id ? x : { ...x, style: { ...o, where: x.style?.where ?? "", fresh: x.style?.fresh ?? false } })) }));
    toast(D.toAllDone);
  };
  return (
    <>
      {own && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-muted/60 p-2 pl-3">
          <p className="mr-auto text-xs font-medium">{D.ownNow}</p>
          <button type="button" data-like-page onClick={() => change((d) => ({ ...d, sections: d.sections.map((x) => (x.id === s.id ? { ...x, style: undefined } : x)) }))} className={cn(softBtn, "h-10 bg-card px-3 text-xs lg:h-8")}>{D.like}</button>
          <button type="button" data-give-all onClick={give} className={cn(softBtn, "h-10 bg-card px-3 text-xs lg:h-8")}>{D.toAll}</button>
        </div>
      )}
      <Group title={D.groups.colour}>
        <Colour label={D.main} value={o.color} first={page.color || t.color} onChange={(color, tag) => put({ color }, tag)} T={T} />
        <Colour label={D.ground} value={o.back} pale onChange={(back, tag) => put({ back }, tag && "back")} T={T} />
        <Colour label={D.text} value={o.text} first={page.text || (page.back ? over(page.back) : "#18181b")} onChange={(text, tag) => put({ text }, tag && "text")} T={T} />
        <Choice label={D.groups.box} data="data-box-choice" value={o.box || (o.back ? "fill" : "none")} options={[["none", D.boxes.none], ...names(o.back ? BOXES : BOXES.filter((b) => b !== "fill"), D.boxes)]} onChange={(b) => put(b === "none" ? { box: "", back: "" } : { box: b })} />
      </Group>
      {s.kind !== "sign" && (
        <Group title={D.groups.heading}>
          <Choice label={T.look.mark} data="data-mark-choice" value={o.mark || t.mark} options={names(MARKS, T.look.marks)} onChange={(m) => put({ mark: m === t.mark ? "" : m })} />
        </Group>
      )}
      <Group title={D.groups.letters}>
        {slide(D.size, o.size, RANGE.size, (size) => put({ size }, "size"))}
        {slide(D.gap, o.gap, RANGE.gap, (gap) => put({ gap }, "gap"), 5)}
        {slide(D.line, o.line, RANGE.line, (line) => put({ line }, "line"), 5)}
        <Choice label={D.align} data="data-align-choice" value={o.align || page.align || "left"} options={names(ALIGNS, D.aligns)} onChange={(align) => put({ align: align === (page.align || "left") ? "" : align })} />
        <Fonts value={o.font} first="hind" onChange={(font) => put({ font })} T={T} />
      </Group>
      <Group title={D.groups.build}>
        {s.kind === "items" && !o.box && !o.back && <Choice label={D.list} data="data-list-choice" value={o.list || t.list || "plain"} options={names(LISTS, D.lists)} onChange={(x) => put({ list: x === (t.list ?? "plain") ? "" : x })} />}
        {s.kind === "tags" && <Choice label={D.tags} data="data-tags-choice" value={o.tags || t.tags || "plain"} options={names(TAG_WAYS, D.tagWays)} onChange={(x) => put({ tags: x === (t.tags ?? "plain") ? "" : x })} />}
        {s.kind === "tags" && (o.tags || t.tags) === "bars" && <p className="-mt-2 text-xs leading-relaxed text-muted-foreground">{D.tagsHint}</p>}
        {t.side !== "none" && <Choice label={D.where} data="data-where-choice" value={o.where || (SIDE_TYPES.has(s.type) ? "side" : "main")} options={names(["main", "side"], D.wheres)} onChange={(w) => put({ where: w === (SIDE_TYPES.has(s.type) ? "side" : "main") ? "" : w })} />}
        <Tick label={D.fresh} on={o.fresh} onChange={(fresh) => put({ fresh })} />
      </Group>
    </>
  );
}
