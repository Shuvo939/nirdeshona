"use client";

import { useDeferredValue, useEffect, useMemo, useState, type ComponentType } from "react";

import { CalendarDays, Check, Contact, Copy, Download, Link2, Mail, MapPin, MessageCircle, MessageSquareText, Phone, QrCode, Rows3, ScanLine, TriangleAlert, Type, Wifi } from "@/components/icons";
import { toast } from "@/components/community/toast";
import { matrix, picture, png, readable, save } from "@/lib/browser/qr";
import type { Locale } from "@/lib/i18n/config";
import type { DailyText } from "@/lib/i18n/daily-studio";
import { toBanglaDigits } from "@/lib/tools/amount-words";
import { contrast, draw, FIELDS, payload, PLAIN, QR_KINDS, type Look, type Matrix, type QrFields, type QrKind } from "@/lib/tools/daily/qr";
import { cn } from "@/lib/utils";

import { DeskSide } from "../../base/desk";
import { footBtn, StudioFoot } from "../../base/foot";
import { Area, chip, Field, field, Input, softBtn } from "../../base/parts";
import { useStored } from "../../ui";
import { LookPanel } from "./look-panel";
import { ManyCodes } from "./many";
import { ScanCodes } from "./scan";

export type QrMode = "make" | "many" | "scan";
type Saved = { kind: QrKind; look: Look; size: number };
const SIZES = [512, 1024, 2048];
const valid = (v: unknown) => {
  const x = v as Saved | null;
  return !!x && (QR_KINDS as readonly string[]).includes(x.kind) && SIZES.includes(x.size) && !!x.look && Object.keys(PLAIN).every((k) => typeof x.look[k as keyof Look] === typeof PLAIN[k as keyof Look]);
};
const ICONS: Record<QrKind, ComponentType<{ className?: string }>> = { link: Link2, text: Type, wifi: Wifi, contact: Contact, phone: Phone, whatsapp: MessageCircle, sms: MessageSquareText, email: Mail, place: MapPin, event: CalendarDays };
const MODES = [["make", QrCode, "makeText"], ["many", Rows3, "manyText"], ["scan", ScanLine, "scanText"]] as const;

/** QR codes for ten kinds of things, with a look of one's own; many from a list; and a reader. All of it in the browser. */
export function QrStudio({ locale, L, start = "make" }: { locale: Locale; L: DailyText; start?: QrMode }) {
  const T = L.qr;
  const [s, setS] = useStored<Saved>("nd.tools.qr.v1", { kind: "link", look: PLAIN, size: 1024 }, valid);
  const [mode, setMode] = useState<QrMode>(start);
  // What is written stays on the page only: it may be a password.
  const [all, setAll] = useState<QrFields>({ sec: "WPA" });
  const n = (v: number) => (locale === "bn" ? toBanglaDigits(v) : String(v));
  const set = (p: Partial<Saved>) => setS((o) => ({ ...o, ...p }));
  const text = payload(s.kind, all);
  const put = (k: string, v: string) => setAll((o) => ({ ...o, [k]: v }));

  const modes = (
    <div role="group" aria-label={T.modes} className="grid grid-cols-3 gap-2 lg:grid-cols-1 lg:gap-1">
      {MODES.map(([m, Icon, sub]) => (
        <button key={m} type="button" aria-pressed={mode === m} data-mode={m} onClick={() => setMode(m)} className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-border bg-card px-2 py-2 text-center text-xs font-semibold leading-tight transition hover:bg-muted aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background lg:flex-row lg:justify-start lg:gap-3 lg:border-transparent lg:px-3 lg:text-left lg:text-sm">
          <Icon className="size-5 shrink-0" aria-hidden />
          <span>{T[m]} <span className="block text-xs font-normal opacity-70 max-lg:hidden">{T[sub]}</span></span>
        </button>
      ))}
    </div>
  );
  const looks = <DeskSide at="right" label={T.look} className="max-lg:rounded-2xl max-lg:bg-card max-lg:p-4 max-lg:shadow-soft" body="lg:p-4"><LookPanel T={T} n={n} look={s.look} onChange={(look) => set({ look })} /></DeskSide>;

  if (mode !== "make")
    return (
      <div data-qr={mode} className="flex flex-col gap-3 sm:gap-4">
        <DeskSide at="left" label={T.modes}>{modes}</DeskSide>
        {mode === "many" ? <ManyCodes T={T} n={n} look={s.look} size={s.size} /> : <ScanCodes T={T} onUse={(kind, f) => (set({ kind }), setAll({ sec: "WPA", ...f }), setMode("make"))} />}
        {mode === "many" && looks}
      </div>
    );
  return (
    <div data-qr="make" className="flex flex-col gap-3 sm:gap-4">
      <DeskSide at="left" label={T.what} body="flex flex-col gap-3 lg:gap-5">
        {modes}
        <div role="group" aria-label={T.what} className="nd-scroll-thin flex gap-2 overflow-x-auto max-lg:-mx-4 max-lg:px-4 lg:flex-wrap">
          {QR_KINDS.map((k) => {
            const Icon = ICONS[k];
            return <button key={k} type="button" data-kind={k} aria-pressed={s.kind === k} onClick={() => set({ kind: k })} className={cn(chip, "shrink-0 px-3 max-lg:bg-card")}><Icon className="size-4 shrink-0" /> {T.kinds[k]}</button>;
          })}
        </div>
        <div data-qr-fields className="flex flex-col gap-3 max-lg:rounded-2xl max-lg:bg-card max-lg:p-4 max-lg:shadow-soft">
          {FIELDS[s.kind].map((k, i) => <One key={k} T={T} kind={s.kind} name={k} first={i === 0} value={all[k] ?? ""} off={k === "pass" && all.sec === "nopass"} onChange={(v) => put(k, v)} />)}
        </div>
      </DeskSide>
      <Made T={T} n={n} text={text} look={s.look} size={s.size} onSize={(size) => set({ size })} />
      {looks}
    </div>
  );
}

const TYPES: Record<string, { type?: string; mode?: "tel" | "email" | "url"; ph?: string }> = {
  url: { type: "text", mode: "url", ph: "https://" }, phone: { type: "tel", mode: "tel", ph: "01XXXXXXXXX" }, mail: { type: "email", mode: "email", ph: "name@example.com" }, web: { type: "text", mode: "url", ph: "https://" }, from: { type: "datetime-local" }, to: { type: "datetime-local" },
};
function One({ T, kind, name, first, value, off, onChange }: { T: DailyText["qr"]; kind: QrKind; name: string; first: boolean; value: string; off: boolean; onChange: (v: string) => void }) {
  const label = kind === "event" && name === "place" ? T.f.address : T.f[name as keyof typeof T.f];
  const must = first || (kind === "event" && name === "from");
  if (name === "hidden") return <label className="flex min-h-11 items-center gap-2.5 text-sm lg:min-h-9"><input type="checkbox" checked={value === "1"} onChange={(e) => onChange(e.target.checked ? "1" : "")} className="size-5 accent-foreground lg:size-4" /> {label}</label>;
  if (name === "sec")
    return (
      <Field label={label}>
        <select value={value || "WPA"} onChange={(e) => onChange(e.target.value)} className={field}><option value="WPA">WPA / WPA2 / WPA3</option><option value="WEP">WEP</option><option value="nopass">{T.open}</option></select>
      </Field>
    );
  const t = TYPES[name];
  return (
    <Field label={must || name === "pass" ? label : `${label} (${T.optional})`}>
      {name === "text" || name === "address" ? <Area data-field={name} value={value} maxLength={2000} rows={name === "text" ? 3 : 2} className="min-h-16" onChange={(e) => onChange(e.target.value)} /> : <Input data-field={name} type={t?.type ?? "text"} inputMode={t?.mode} placeholder={t?.ph} autoComplete="off" autoCapitalize={t?.mode ? "none" : undefined} spellCheck={false} disabled={off} maxLength={1500} value={value} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

type State = { text: string; m: Matrix | null };
function Made({ T, n, text, look, size, onSize }: { T: DailyText["qr"]; n: (v: number) => string; text: string; look: Look; size: number; onSize: (n: number) => void }) {
  const [made, setMade] = useState<State | null>(null);
  /** The look and text last read back, and whether that worked. */
  const [read, setRead] = useState<{ of: string; ok: boolean } | null>(null);
  const slow = useDeferredValue(text);
  const logo = !!look.logo;
  useEffect(() => {
    let live = true;
    if (slow) void matrix(slow, logo).then((m) => live && setMade({ text: slow, m }));
    return () => {
      live = false;
    };
  }, [slow, logo]);
  const m = text && made ? made.m : null;
  const key = JSON.stringify([made?.text, look]);
  useEffect(() => {
    if (!m || !made) return;
    let live = true;
    // Once the hand is still.
    const id = setTimeout(() => void readable(m, look, made.text).then((ok) => live && setRead({ of: key, ok }), () => {}), 350);
    return () => {
      live = false;
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, key]);
  const svg = useMemo(() => (m ? draw(m, look, { id: "main" }).svg : ""), [m, look]);
  const long = !!text && !!made && made.text === text && !made.m;
  const said = read?.of === key ? read : null;
  const dim = Math.min(contrast(look.ink, look.paper || "#ffffff"), look.ink2 ? contrast(look.ink2, look.paper || "#ffffff") : 21, look.eye ? contrast(look.eye, look.paper || "#ffffff") : 21) < 4;
  const canvas = () => picture(m!, look, size);
  const download = async () => m && save(await png(await canvas()), "qr-code.png");
  const copy = async () => {
    try {
      // Safari wants the promise itself, inside the press.
      await navigator.clipboard.write([new ClipboardItem({ "image/png": canvas().then(png) })]);
      toast(T.copied);
    } catch {
      toast(T.noCopy);
    }
  };
  const state = !m ? null : !said ? { tone: "text-muted-foreground", text: T.checking, icon: null } : !said.ok ? { tone: "text-danger", text: T.unread, icon: <TriangleAlert className="mt-0.5 size-4 shrink-0" /> } : dim ? { tone: "text-warning", text: T.dim, icon: <TriangleAlert className="mt-0.5 size-4 shrink-0" /> } : { tone: "text-success", text: T.reads, icon: <Check className="mt-0.5 size-4 shrink-0" /> };
  return (
    <section className="flex flex-col items-center gap-4 rounded-2xl bg-card p-4 shadow-soft sm:p-6">
      <div data-qr-page data-made={made?.text === text && m ? "" : undefined} className={cn("grid w-full max-w-72 place-items-center rounded-xl lg:max-w-[min(20rem,36dvh)]", !m && "aspect-square border border-dashed border-border", m && !look.paper && "bg-[repeating-conic-gradient(#e5e5e5_0_25%,#fff_0_50%)] bg-[length:16px_16px]")}>
        {m ? <div className="w-full [&>svg]:h-auto [&>svg]:w-full" role="img" aria-label="QR" dangerouslySetInnerHTML={{ __html: svg }} /> : (
          <p className="flex flex-col items-center gap-3 p-6 text-center text-sm text-muted-foreground"><QrCode className="size-10 opacity-40" /> {long ? T.long : T.empty}</p>
        )}
      </div>
      <p data-qr-state={!m ? "none" : !said ? "wait" : said.ok ? "ok" : "bad"} aria-live="polite" className={cn("flex min-h-5 gap-1.5 text-sm", state?.tone)}>{state?.icon} {state?.text}</p>
      <div className="flex w-full max-w-md flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="mr-auto text-sm font-semibold">{T.size}</span>
          {SIZES.map((x) => <button key={x} type="button" aria-pressed={size === x} onClick={() => onSize(x)} className={cn(chip, "px-3 tabular-nums")}>{n(x)}</button>)}
        </div>
        <div className="flex gap-2">
          <button type="button" data-qr-png disabled={!m} onClick={() => void download()} className={cn(softBtn, "flex-1 border-transparent bg-primary text-primary-foreground hover:bg-primary hover:opacity-90 max-lg:hidden")}><Download className="size-4" /> {T.png}</button>
          <button type="button" data-qr-svg disabled={!m} onClick={() => m && save(new Blob([draw(m, look).svg], { type: "image/svg+xml" }), "qr-code.svg")} className={cn(softBtn, "max-lg:flex-1")}><Download className="size-4" /> {T.svg}</button>
          <button type="button" disabled={!m} onClick={() => void copy()} className={cn(softBtn, "max-lg:flex-1")}><Copy className="size-4" /> {T.copy}</button>
        </div>
      </div>
      <p className="max-w-md text-center text-xs leading-relaxed text-muted-foreground">{T.forever}</p>
      <StudioFoot label={T.png}>
        <p className={cn("flex items-center gap-1.5 px-4 text-xs font-medium leading-snug", state?.tone ?? "text-muted-foreground")}>{state?.icon} {state?.text ?? (long ? T.long : T.empty)}</p>
        <button type="button" disabled={!m} onClick={() => void download()} className={footBtn}><Download className="size-5" /> {T.png}</button>
      </StudioFoot>
    </section>
  );
}
