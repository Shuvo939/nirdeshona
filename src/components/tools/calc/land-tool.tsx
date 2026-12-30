"use client";

import { Plus, Trash2 } from "@/components/icons";
import { areaOf, convertLand, LAND_AREAS, LAND_UNITS, LOCAL_UNITS, shareOut, SIDE_UNITS, sqftOf, unitName, type LandUnit, type LocalSizes, type LocalUnit, type SideUnit } from "@/lib/tools/land";
import { newId } from "@/lib/tools/results/numbers";
import { cn } from "@/lib/utils";

import { fill, iconBtn, Input, softBtn } from "../base/parts";
import { useStored } from "../ui";
import { card, cell, Frame, note, Num, numbers, Pick, val, type Props, type Result } from "./parts";

const MODES = ["convert", "measure", "share"] as const;
const SHAPES = ["rect", "tri", "four"] as const;
type Part = { v: string; u: LandUnit };
type Partner = { id: number; name: string; v: string };
type State = { mode: (typeof MODES)[number]; parts: Part[]; area: string; sizes: LocalSizes; shape: (typeof SHAPES)[number]; sides: string[]; side: SideUnit; by: "parts" | "anna" | "percent"; who: Partner[] };
const first: State = { mode: "convert", parts: [{ v: "", u: "decimal" }], area: "std", sizes: {}, shape: "rect", sides: ["", "", "", "", ""], side: "ft", by: "parts", who: [{ id: 1, name: "", v: "1" }, { id: 2, name: "", v: "1" }] };
const isUnit = (u: unknown): u is LandUnit => LAND_UNITS.some((x) => x.id === u);
const ok = (v: unknown) => {
  const s = v as State;
  return !!s && typeof s === "object" && MODES.includes(s.mode) && Array.isArray(s.parts) && s.parts.length > 0 && s.parts.every((p) => typeof p?.v === "string" && isUnit(p.u)) && LAND_AREAS.some((a) => a.id === s.area) && !!s.sizes && typeof s.sizes === "object" && SHAPES.includes(s.shape) && Array.isArray(s.sides) && s.sides.length === 5 && s.sides.every((x) => typeof x === "string") && s.side in SIDE_UNITS && ["parts", "anna", "percent"].includes(s.by) && Array.isArray(s.who) && s.who.every((w) => typeof w?.name === "string" && typeof w.v === "string" && typeof w.id === "number");
};
/** From the biggest: how a plot is spoken of. */
const SPOKEN: LandUnit[] = ["bigha", "katha", "chhatak"];

/** Land in every unit with the area's own measures, a plot measured by its sides, and partners' shares. */
export function LandTool({ locale, L }: Props) {
  const T = L.g;
  const [s, set, ready] = useStored<State>("nd.mine.land.v1", first, ok);
  const { n } = numbers(locale);
  const put = <K extends keyof State>(k: K, v: State[K]) => set((x) => ({ ...x, [k]: v }));
  const nameOf = (u: LandUnit) => unitName(u, locale);
  const sqft = s.parts.reduce((sum, p) => sum + (val(p.v) ?? 0) * sqftOf(p.u, s.sizes), 0);
  const all = convertLand(sqft, "sqft", s.sizes);
  const inUnit = (u: LandUnit, v = sqft) => `${n(v / sqftOf(u, s.sizes), 4)} ${nameOf(u)}`;
  const count = s.shape === "rect" ? 2 : s.shape === "tri" ? 3 : 5;
  const sides = s.sides.slice(0, count).map((x) => val(x) ?? 0);
  const typed = sides.every((x) => x > 0);
  const plot = typed ? areaOf(sides, s.side) : null;
  const shares = shareOut(sqft / 435.6, s.by, s.who.map((w) => val(w.v) ?? 0));

  const spoken = (v: number) => {
    let left = v;
    return SPOKEN.map((u, i) => {
      const size = sqftOf(u, s.sizes);
      const q = i === SPOKEN.length - 1 ? left / size : Math.floor(left / size + 1e-9);
      left = Math.max(0, left - q * size);
      return Number(q.toFixed(2)) ? `${n(q)} ${nameOf(u)}` : "";
    }).filter(Boolean).join(" ");
  };
  const lines = (v: number): [string, string][] => [...(["katha", "bigha", "acre", "sqft"] as const).map((u): [string, string] => [nameOf(u), n(v / sqftOf(u, s.sizes), 4)]), [T.biggest, spoken(v)]];

  let result: Result | null = null;
  if (s.mode === "measure") result = plot ? { label: T.measure, value: inUnit("decimal", plot), lines: lines(plot) } : null;
  else if (sqft > 0) {
    if (s.mode === "convert") result = { label: s.parts.filter((p) => val(p.v)).map((p) => `${n(val(p.v)!, 4)} ${nameOf(p.u)}`).join(" + "), value: s.parts.length === 1 && s.parts[0].u === "decimal" ? inUnit("katha") : inUnit("decimal"), lines: [[T.biggest, spoken(sqft)]] };
    else result = { label: T.total, value: inUnit("decimal"), lines: s.who.map((w, i) => [w.name.trim() || fill(T.person, { n: n(i + 1) }), `${n(shares.got[i], 4)} ${nameOf("decimal")}`]) };
  }

  const amount = (
    <section className={cn(card, "flex flex-col gap-3 p-4 sm:p-5")}>
      {s.parts.map((p, i) => (
        <div key={i} className="flex items-end gap-2">
          <Num name={`v${i}`} label={s.mode === "share" ? T.total : T.value} value={p.v} onChange={(v) => put("parts", s.parts.map((x, k) => (k === i ? { ...x, v } : x)))} className="flex-1" />
          <select aria-label={T.unit} data-unit={i} value={p.u} onChange={(e) => put("parts", s.parts.map((x, k) => (k === i ? { ...x, u: e.target.value as LandUnit } : x)))} className={cn(cell, "h-12 w-32 px-2 lg:h-11")}>{LAND_UNITS.map((u) => <option key={u.id} value={u.id}>{u[locale]}</option>)}</select>
          {s.parts.length > 1 && <button type="button" onClick={() => put("parts", s.parts.filter((_, k) => k !== i))} aria-label={fill(L.remove, { name: nameOf(p.u) })} className={iconBtn}><Trash2 className="size-4" /></button>}
        </div>
      ))}
      {s.parts.length < 4 && <button type="button" onClick={() => put("parts", [...s.parts, { v: "", u: SPOKEN.find((u) => !s.parts.some((p) => p.u === u)) ?? "sqft" }])} className={cn(softBtn, "self-start")}><Plus className="size-4" /> {T.addUnit}</button>}
    </section>
  );
  const own = Object.keys(s.sizes).length > 0;

  return (
    <Frame
      L={L} ready={ready} result={result}
      choices={<Pick label={T.mode} value={s.mode} options={MODES.map((m) => [m, T[m]] as const)} onChange={(m) => put("mode", m)} />}
      aside={s.mode === "measure" && plot ? <button type="button" onClick={() => set((x) => ({ ...x, mode: "convert", parts: [{ v: String(Number((plot / 435.6).toFixed(4))), u: "decimal" }] }))} className={cn(softBtn, "bg-card")}>{T.useIt}</button> : null}
    >
      {s.mode !== "measure" && amount}
      {s.mode === "convert" && sqft > 0 && (
        <section className={cn(card, "overflow-hidden")}>
          <h2 className="border-b border-border px-4 py-3 text-sm font-semibold sm:px-5">{T.all}</h2>
          <dl className="grid sm:grid-cols-2">{all.map((x) => <div key={x.id} data-all={x.id} className="flex justify-between gap-3 border-b border-border px-4 py-2.5 text-sm sm:px-5"><dt className="text-muted-foreground">{nameOf(x.id)}</dt><dd className="font-semibold tabular-nums">{n(x.value, 4)}</dd></div>)}</dl>
        </section>
      )}
      {s.mode === "measure" && (
        <section className={cn(card, "flex flex-col gap-4 p-4 sm:p-5")}>
          <div><p className="mb-1.5 text-sm font-semibold">{T.shape}</p><Pick label={T.shape} value={s.shape} options={SHAPES.map((k) => [k, T[k]] as const)} onChange={(k) => put("shape", k)} /></div>
          <div><p className="mb-1.5 text-sm font-semibold">{T.in}</p><div className="nd-scroll-thin overflow-x-auto"><Pick label={T.in} value={s.side} options={(Object.keys(SIDE_UNITS) as SideUnit[]).map((k) => [k, T[k]] as const)} onChange={(k) => put("side", k)} /></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: count }, (_, i) => (
              <Num key={`${s.shape}${i}`} name={`s${i}`} label={count === 2 ? [T.len, T.wid][i] : i === 4 ? T.diag : fill(T.side, { n: n(i + 1) })} hint={i === 4 ? T.diagHint : undefined} unit={T[s.side]} value={s.sides[i]} onChange={(v) => put("sides", s.sides.map((x, k) => (k === i ? v : x)))} />
            ))}
          </div>
          {typed && !plot && <p role="alert" className="text-sm font-medium text-danger">{T.noShape}</p>}
        </section>
      )}
      {s.mode === "share" && (
        <section className={cn(card, "overflow-hidden")}>
          <div className="flex flex-wrap items-center gap-3 border-b border-border p-3"><h2 className="mr-auto px-1 text-sm font-semibold">{T.by}</h2><Pick label={T.by} value={s.by} options={[["parts", T.parts], ["anna", T.anna], ["percent", T.percent]]} onChange={(k) => put("by", k)} /></div>
          <ul>
            {s.who.map((w, i) => (
              <li key={w.id} data-partner className="flex items-center gap-2 border-b border-border px-3 py-2.5">
                <Input value={w.name} maxLength={60} aria-label={`${fill(T.person, { n: n(i + 1) })}: ${T.name}`} placeholder={fill(T.person, { n: n(i + 1) })} onChange={(e) => put("who", s.who.map((x) => (x.id === w.id ? { ...x, name: e.target.value } : x)))} className="min-w-0 flex-1" />
                <input inputMode="decimal" value={w.v} maxLength={9} aria-label={`${w.name || fill(T.person, { n: n(i + 1) })}: ${T[s.by]}`} onChange={(e) => put("who", s.who.map((x) => (x.id === w.id ? { ...x, v: e.target.value } : x)))} className={cn(cell, "w-16 text-center tabular-nums")} />
                <span data-got className="w-24 text-right text-sm font-semibold tabular-nums">{sqft ? n(shares.got[i], 4) : "—"} <span className="block text-xs font-normal text-muted-foreground">{nameOf("decimal")}</span></span>
                <button type="button" disabled={s.who.length < 2} onClick={() => put("who", s.who.filter((x) => x.id !== w.id))} aria-label={fill(L.remove, { name: w.name || fill(T.person, { n: n(i + 1) }) })} className={iconBtn}><Trash2 className="size-4" /></button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3 p-3">
            <button type="button" disabled={s.who.length >= 30} onClick={() => put("who", [...s.who, { id: newId(), name: "", v: s.by === "parts" ? "1" : "" }])} className={softBtn}><Plus className="size-4" /> {T.addOne}</button>
            {s.by !== "parts" && <p data-left className={cn("text-sm font-medium", shares.left < 0 ? "text-danger" : shares.left ? "text-muted-foreground" : "text-success")}>{shares.left ? fill(shares.left > 0 ? T.left : T.over, { n: `${n(Math.abs(shares.left))} ${s.by === "anna" ? T.anna : "%"}` }) : T.done}</p>}
          </div>
        </section>
      )}
      {s.mode === "share" && <p className={note}>{T.shareNote}</p>}
      <section className={cn(card, "p-4 sm:p-5")}>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">{T.area}<select data-area value={s.area} onChange={(e) => { const a = LAND_AREAS.find((x) => x.id === e.target.value)!; set((x) => ({ ...x, area: a.id, sizes: a.sizes })); }} className={cn(cell, "h-12 px-3 font-medium lg:h-11")}>{LAND_AREAS.map((a) => <option key={a.id} value={a.id}>{a[locale]}</option>)}</select></label>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{T.areaNote}</p>
        <details open={own || undefined} className="mt-2 text-sm">
          <summary className="cursor-pointer py-2 font-semibold">{T.sizes}</summary>
          <div className="grid gap-3 pt-1 sm:grid-cols-2">{LOCAL_UNITS.map((u) => <Size key={`${s.area}${u}`} u={u} label={fill(T.sizeOf, { unit: nameOf(u) })} now={sqftOf(u, s.sizes) / 435.6} onChange={(v) => set((x) => ({ ...x, sizes: { ...x.sizes, [u]: v } }))} />)}</div>
          <p className="mt-3 text-xs text-muted-foreground">{T.source}</p>
        </details>
      </section>
    </Frame>
  );
}

function Size({ u, label, now, onChange }: { u: LocalUnit; label: string; now: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="min-w-0 flex-1">{label}</span>
      <input data-size={u} inputMode="decimal" defaultValue={String(Number(now.toFixed(3)))} maxLength={9} onChange={(e) => { const v = val(e.target.value); if (v) onChange(v); }} className={cn(cell, "w-24 text-center tabular-nums")} />
    </label>
  );
}
