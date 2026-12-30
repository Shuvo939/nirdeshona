"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { toast } from "@/components/community/toast";
import { Camera, Check, CircleAlert, Download, ExternalLink, Eye, FileText, FileUser, GraduationCap, ImageDown, Loader2, MailOpen, Pencil, PenLine, Plus, Trash2, X, type LucideIcon } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { handFiles } from "@/lib/browser/draft";
import { changeItem, changePack, dropFile, packFile, putInPack, readPacks, setDoing, usePacks, writePacks } from "@/lib/browser/pack-files";
import { saveFile, zip } from "@/lib/browser/zip";
import { daysLeft, dhakaToday } from "@/lib/circulars/rules";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { PackText } from "@/lib/i18n/pack";
import { letterPath } from "@/lib/tools/letters";
import { cleanWant, MAX_ITEMS, MAX_PACKS, newId, newPack, problemsOf, readyCount, safeName, zipNames, type Item, type ItemKind, type Pack, type PackKind, type Problem } from "@/lib/tools/pack/model";
import { taskPath } from "@/lib/tools/studios";
import { cn, href } from "@/lib/utils";

import { DeskSide } from "../base/desk";
import { Field, fill, iconBtn, Input, softBtn } from "../base/parts";
import { fillFrom } from "./pack-link";
import { sizeText } from "./size-text";

const ICON: Record<ItemKind, LucideIcon> = { photo: ImageDown, sign: PenLine, cv: FileUser, letter: MailOpen, certs: GraduationCap, other: FileText };
const main = "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 lg:h-10";
const isPicture = (k: ItemKind) => k === "photo" || k === "sign";
const makeAt = (p: Pack, k: ItemKind) =>
  k === "photo" ? taskPath("photo/resize") : k === "sign" ? taskPath("photo/signature") : k === "cv" ? taskPath("cv/make") : k === "letter" ? (p.kind === "job" ? letterPath("job") : taskPath("letters/write")) : taskPath("pdf/images-to-pdf");
/** Where a file that would be refused is put right. */
const fixAt = (i: Item, bad: Problem[]) =>
  isPicture(i.kind) ? taskPath(i.kind === "photo" ? "photo/resize" : "photo/signature") : bad.includes("type") ? (i.file!.type.startsWith("image/") ? taskPath("pdf/images-to-pdf") : null) : bad.includes("big") && i.file!.type === "application/pdf" ? taskPath("pdf/compress") : null;

/** The picture itself, small: a wrong photo is seen at once. */
function Thumb({ pack, item }: { pack: string; item: Item }) {
  const [url, setUrl] = useState("");
  const at = item.file?.at;
  const id = item.id;
  const picture = !!item.file?.type.startsWith("image/");
  useEffect(() => {
    if (!picture) return;
    let made = "";
    let gone = false;
    void packFile(pack, id).then((f) => {
      if (f && !gone) setUrl((made = URL.createObjectURL(f)));
    });
    return () => {
      gone = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [pack, id, at, picture]);
  const I = ICON[item.kind];
  if (picture && url)
    return (
      <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="" className="max-h-full max-w-full object-contain" />
      </span>
    );
  return <span className={cn("grid size-14 shrink-0 place-items-center rounded-xl", item.file ? "tint-violet" : "bg-muted text-muted-foreground")}><I className="size-6" /></span>;
}

/** The size a circular asks for, set by hand. */
function SizeForm({ pack, item, name, L, onDone }: { pack: Pack; item: Item; name: string; L: PackText; onDone: () => void }) {
  const [v, setV] = useState({ w: String(item.want.w ?? ""), h: String(item.want.h ?? ""), minKb: String(item.want.minKb ?? ""), maxKb: String(item.want.maxKb ?? ""), name: item.name });
  const num = (s: string) => (s ? Number(s) : undefined);
  const box = (k: "w" | "h" | "minKb" | "maxKb", label: string) => (
    <Field label={label}><Input data-want={k} inputMode="numeric" value={v[k]} maxLength={5} onChange={(e) => setV({ ...v, [k]: e.target.value.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6)).replace(/\D/g, "") })} /></Field>
  );
  const save = () => {
    const want = cleanWant({ w: num(v.w), h: num(v.h), minKb: num(v.minKb), maxKb: num(v.maxKb) });
    changeItem(pack.id, item.id, { want, by: "own", ...(item.kind === "other" ? { name: safeName(v.name) || item.name } : {}) });
    onDone();
  };
  const remove = async () => {
    onDone();
    if (item.file && !(await confirmNow({ title: fill(L.removeAsk, { name }), text: L.removeText, confirmLabel: L.removeItem }))) return;
    void dropFile(pack.id, item.id);
    changePack(pack.id, (p) => ({ ...p, items: p.items.filter((i) => i.id !== item.id) }));
  };
  return (
    <form className="flex flex-col gap-4 p-4" onSubmit={(e) => (e.preventDefault(), save())}>
      {item.kind === "other" && <Field label={L.itemName} hint={L.itemNameHint}><Input value={v.name} maxLength={80} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>}
      {isPicture(item.kind) && <div className="grid grid-cols-2 gap-3">{box("w", L.width)}{box("h", L.height)}</div>}
      <div className="grid grid-cols-2 gap-3">{box("minKb", L.minKb)}{box("maxKb", L.maxKb)}</div>
      <p className="text-sm text-muted-foreground">{L.sizeHint}</p>
      <div className="flex gap-2">
        <button type="submit" className={cn(main, "flex-1")}>{L.save}</button>
        <button type="button" onClick={() => void remove()} className={cn(softBtn, "text-danger")}><Trash2 className="size-4" /> {L.removeItem}</button>
      </div>
    </form>
  );
}

function Row({ pack, item, locale, L, first }: { pack: Pack; item: Item; locale: Locale; L: PackText; first: boolean }) {
  const router = useRouter();
  const pick = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const n = (v: number) => formatNumber(v, locale);
  const name = item.kind === "other" ? item.name || L.items.other : L.items[item.kind];
  const f = item.file;
  const bad = f ? problemsOf(item, f) : [];
  const ok = !!f && !bad.length;
  const size = sizeText(item.want, L, n);
  const kb = (bytes: number) => n(Math.max(1, Math.ceil(bytes / 1000)));
  const go = (to: string) => {
    setDoing(pack.id, item.id);
    window.scrollTo({ top: 0 });
    router.push(href(locale, to));
  };
  const add = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    if (!(await putInPack(pack.id, item, file))) toast(L.cantHold);
    setBusy(false);
  };
  const own = async () => {
    const b = await packFile(pack.id, item.id);
    if (!b) {
      toast(L.lost);
      changeItem(pack.id, item.id, { file: undefined });
    }
    return b && f ? new File([b], f.name, { type: f.type }) : null;
  };
  const to = f && bad.length ? fixAt(item, bad) : null;
  const fix = async () => {
    const file = await own();
    if (!file || !to) return;
    handFiles([file]);
    go(to);
  };
  const see = async () => {
    // Opened before the file is read: a window opened later is blocked on phones.
    const w = window.open("", "_blank");
    const file = await own();
    if (!file) return w?.close();
    const url = URL.createObjectURL(file);
    if (w && !file.type.includes("wordprocessingml")) w.location.href = url;
    else {
      w?.close();
      saveFile(file, file.name, file.type);
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  const say = (p: Problem) =>
    fill(L.problem[p], {
      now: p === "side" ? `${n(f!.w!)}×${n(f!.h!)}` : kb(f!.bytes),
      want: p === "type" ? (isPicture(item.kind) ? L.photoType : L.paperType) : p === "side" ? `${n(item.want.w!)}×${n(item.want.h!)}` : n((p === "big" ? item.want.maxKb : item.want.minKb)!),
    });
  return (
    <li data-pack-item={item.kind} data-ready={ok || undefined} className={cn("p-4 sm:p-5", !first && "border-t border-border")}>
      <div className="flex items-start gap-3 sm:gap-4">
        <Thumb pack={pack.id} item={item} />
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1.5 font-semibold leading-snug">
            {name}
            {ok && <Check className="size-4.5 shrink-0 text-success" aria-hidden />}
          </h3>
          {f ? (
            <p className="truncate text-sm text-muted-foreground">{[f.w ? `${n(f.w)}×${n(f.h!)}` : "", `${kb(f.bytes)} KB`, f.name].filter(Boolean).join(" · ")}</p>
          ) : (
            <p className="text-sm text-muted-foreground">{size || L.anySize}</p>
          )}
          {!f && item.by === "usual" && isPicture(item.kind) && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{L.usual}</p>}
          {!f && item.by === "circular" && <p className="mt-0.5 text-xs text-muted-foreground">{L.fromCircular}</p>}
          {bad.map((p) => (
            <p key={p} role="alert" className="mt-1 flex items-start gap-1.5 text-sm font-medium text-warning"><CircleAlert className="mt-0.5 size-4 shrink-0" /> {say(p)}</p>
          ))}
        </div>
        <div className="-mr-2 -mt-1.5 flex shrink-0">
          {f && <button type="button" onClick={() => (void dropFile(pack.id, item.id), changeItem(pack.id, item.id, { file: undefined }), toast(L.dropped))} aria-label={`${name}: ${L.drop}`} title={L.drop} className={cn(iconBtn, "hover:text-danger")}><Trash2 className="size-4" /></button>}
          <button type="button" onClick={() => setEditing(true)} aria-label={`${name}: ${L.edit}`} title={L.edit} className={iconBtn}><Pencil className="size-4" /></button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 sm:pl-[4.5rem]">
        {to && <button type="button" onClick={() => void fix()} className={main}>{bad.includes("type") && !isPicture(item.kind) ? L.toPdf : isPicture(item.kind) ? L.fix : L.smaller}</button>}
        {!f && <button type="button" onClick={() => go(makeAt(pack, item.kind))} className={main}>{L.make[item.kind]}</button>}
        {!f && (item.kind === "certs" || item.kind === "other") && <button type="button" onClick={() => go(taskPath("pdf/scan"))} className={cn(softBtn, "lg:hidden")}><Camera className="size-4" /> {L.scan}</button>}
        <button type="button" disabled={busy} onClick={() => pick.current?.click()} className={softBtn}>{busy ? <Loader2 className="size-4 animate-spin" /> : null} {f ? L.giveNew : L.give}</button>
        {f && <button type="button" onClick={() => void see()} className={softBtn}><Eye className="size-4" /> {L.see}</button>}
        <input ref={pick} data-pack-file={item.kind} type="file" hidden accept={isPicture(item.kind) ? "image/*" : ".pdf,.docx,image/*"} onChange={(e) => (void add(e.target.files?.[0]), (e.target.value = ""))} />
      </div>
      <Overlay open={editing} onClose={() => setEditing(false)} side="bottom" title={fill(L.editTitle, { name })} closeLabel={L.close}>
        {editing && <SizeForm pack={pack} item={item} name={name} L={L} onDone={() => setEditing(false)} />}
      </Overlay>
    </li>
  );
}

function Start({ L, onStart, locale, children }: { L: PackText; onStart: (k: PackKind) => void; locale: Locale; children?: ReactNode }) {
  return (
    <div className="rounded-3xl bg-card p-5 shadow-soft sm:p-8">
      <h2 className="text-lg font-bold">{L.empty}</h2>
      <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">{L.emptyText}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {([["job", FileUser, L.job, L.jobText], ["admission", GraduationCap, L.admission, L.admissionText]] as const).map(([k, I, name, text]) => (
          <button key={k} type="button" data-pack-start={k} onClick={() => onStart(k)} className="tint-violet flex items-center gap-4 rounded-2xl p-4 text-left transition hover:-translate-y-0.5">
            <I className="size-7 shrink-0" />
            <span>
              <span className="block font-bold text-foreground">{name}</span>
              <span className="block text-sm leading-snug text-muted-foreground">{text}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        {L.circulars} <Link href={href(locale, "/circulars")} className="font-semibold text-foreground underline underline-offset-4">{L.circularsLink}</Link>
      </p>
      {children}
    </div>
  );
}

/** One application: what it asks for, what is ready, and everything in one ZIP. The files never leave this browser. */
export function PackStudio({ locale, L }: { locale: Locale; L: PackText }) {
  const packs = usePacks();
  const [open, setOpen] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const n = (v: number) => formatNumber(v, locale);
  if (!packs) return <div aria-hidden className="h-96 animate-pulse rounded-3xl bg-card" />;

  const start = async (kind: PackKind) => {
    const p = newPack(kind, kind === "job" ? L.jobName : L.admissionName);
    const old = readPacks();
    writePacks([p, ...old]);
    setOpen(p.id);
    setStarting(false);
    const took = await fillFrom(p, old);
    if (took) toast(fill(L.carried, { n: n(took) }));
  };
  // The one last worked on, unless another was chosen.
  const p = packs.find((x) => x.id === open) ?? [...packs].sort((a, b) => b.at - a.at)[0];
  if (!p || starting)
    return (
      <Start L={L} locale={locale} onStart={(k) => void start(k)}>
        {p && <button type="button" onClick={() => setStarting(false)} className={cn(softBtn, "mt-4")}>{L.close}</button>}
      </Start>
    );

  const ready = readyCount(p);
  const all = p.items.length;
  const have = p.items.filter((i) => i.file).length;
  const left = p.until ? daysLeft(p.until, dhakaToday()) : null;
  const download = async () => {
    if (busy || !have) return;
    if (ready < all && !(await confirmNow({ title: fill(L.zipAsk, { n: n(all - ready) }), text: L.zipAskText, confirmLabel: L.zipGo, mode: "trash", icon: <Download /> }))) return;
    setBusy(true);
    try {
      const names = zipNames(p.items);
      const entries = [];
      for (const [id, name] of names) {
        const f = await packFile(p.id, id);
        if (f) entries.push({ name, data: new Uint8Array(await f.arrayBuffer()) });
        else changeItem(p.id, id, { file: undefined });
      }
      if (entries.length < names.size) toast(L.lost);
      else saveFile(zip(entries), `${safeName(p.name) || "application"}.zip`, "application/zip");
    } catch {
      toast(L.zipFail);
    }
    setBusy(false);
  };
  const removePack = async () => {
    if (!(await confirmNow({ title: fill(L.removeAsk, { name: p.name }), text: L.removePackText, confirmLabel: L.removePack, mode: "forever" }))) return;
    for (const i of p.items) void dropFile(p.id, i.id);
    setOpen(null);
    writePacks(readPacks().filter((x) => x.id !== p.id));
  };
  const addItem = () => {
    const name = safeName(adding ?? "");
    if (!name) return;
    changePack(p.id, (x) => ({ ...x, items: [...x.items, { id: newId(), kind: "other" as const, name, want: {}, by: "own" as const }].slice(0, MAX_ITEMS) }));
    setAdding(null);
  };
  const zipName = ready === all ? L.zip : L.zipSome;
  const progress = (
    <>
      <p className="text-sm font-semibold" data-pack-count aria-live="polite">{ready === all && all ? L.done : fill(L.ready, { n: n(ready), all: n(all) })}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" aria-hidden><div className="h-full rounded-full bg-success transition-[width]" style={{ width: `${all ? (ready / all) * 100 : 0}%` }} /></div>
    </>
  );
  return (
    <div data-pack-studio>
      <section aria-label={p.name} className="min-w-0 rounded-3xl bg-card shadow-soft">
        <div className="border-b border-border p-4 sm:p-5">
          <input
            key={p.id}
            aria-label={L.name}
            defaultValue={p.name}
            maxLength={200}
            onBlur={(e) => e.target.value.trim() && e.target.value !== p.name && changePack(p.id, (x) => ({ ...x, name: e.target.value.trim() }))}
            className="-mx-2 w-full rounded-lg bg-transparent px-2 py-1 text-lg font-bold outline-none hover:bg-muted focus:bg-muted"
          />
          {p.until && (
            <p className={cn("mt-0.5 text-sm", left !== null && left <= 3 ? "font-semibold text-warning" : "text-muted-foreground")}>
              {fill(L.until, { d: formatDate(p.until, locale) })} · {left === null || left < 0 ? L.past : left === 0 ? L.lastDay : fill(L.daysLeft, { n: n(left) })}
            </p>
          )}
          <div className="mt-3 lg:hidden">{progress}</div>
        </div>
        <ul>{p.items.map((i, at) => <Row key={i.id} pack={p} item={i} locale={locale} L={L} first={!at} />)}</ul>
        {all < MAX_ITEMS && (
          <div className="border-t border-border p-4 sm:p-5">
            {adding === null ? (
              <button type="button" onClick={() => setAdding("")} className={softBtn}><Plus className="size-4" /> {L.addItem}</button>
            ) : (
              <form className="flex gap-2" onSubmit={(e) => (e.preventDefault(), addItem())}>
                <Input autoFocus aria-label={L.itemName} placeholder={L.addName} value={adding} maxLength={80} onChange={(e) => setAdding(e.target.value)} />
                <button type="submit" className={cn(main, "shrink-0")}>{L.add}</button>
                <button type="button" onClick={() => setAdding(null)} aria-label={L.close} className={iconBtn}><X className="size-4" /></button>
              </form>
            )}
          </div>
        )}
      </section>

      <DeskSide at="right" label={L.zip} className="max-lg:mt-4" body="flex flex-col gap-4">
        <div className="rounded-3xl bg-card p-5 shadow-soft max-lg:hidden">
          {progress}
          <button type="button" data-pack-zip disabled={busy || !have} onClick={() => void download()} className={cn(main, "mt-4 w-full lg:h-11")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} {zipName}</button>
        </div>
        {p.applyUrl && <a href={p.applyUrl} target="_blank" rel="noopener noreferrer nofollow" className={cn(softBtn, "bg-card")}>{L.apply} <ExternalLink className="size-4" /></a>}
        <p className="max-lg:hidden px-1 text-xs leading-relaxed text-muted-foreground">{L.device}</p>
      </DeskSide>

      <DeskSide at="left" label={L.mine} className="max-lg:mt-4">
        <div className="rounded-3xl bg-card p-4 shadow-soft">
          <h2 className="px-1 font-semibold">{L.mine}</h2>
          <ul className="mt-2 flex flex-col gap-1">
            {packs.map((x) => (
              <li key={x.id}>
                <button type="button" aria-pressed={x.id === p.id} onClick={() => setOpen(x.id)} className="w-full rounded-xl px-3 py-2.5 text-left hover:bg-muted aria-pressed:bg-muted">
                  <span className="line-clamp-2 text-sm font-medium leading-snug">{x.name}</span>
                  <span className="text-xs text-muted-foreground">{fill(L.ready, { n: n(readyCount(x)), all: n(x.items.length) })}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2 border-t border-border pt-3">
            <button type="button" disabled={packs.length >= MAX_PACKS} onClick={() => setStarting(true)} className={cn(softBtn, "flex-1 px-2")}><Plus className="size-4" /> {L.fresh}</button>
            <button type="button" onClick={() => void removePack()} aria-label={L.removePack} title={L.removePack} className={cn(iconBtn, "hover:text-danger")}><Trash2 className="size-4" /></button>
          </div>
        </div>
        <p className="mt-3 lg:hidden px-1 text-xs leading-relaxed text-muted-foreground">{L.device}</p>
      </DeskSide>

      <div aria-hidden className="h-[calc(3.75rem+env(safe-area-inset-bottom))] md:h-16 lg:hidden" />
      <nav data-studio-bar aria-label={L.zip} className="fixed inset-x-0 bottom-0 z-40 grid border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] lg:hidden">
        <button type="button" data-pack-zip disabled={busy || !have} onClick={() => void download()} className="flex h-15 items-center justify-center gap-2 bg-primary font-semibold text-primary-foreground disabled:bg-muted disabled:text-muted-foreground">{busy ? <Loader2 className="size-5 animate-spin" /> : <Download className="size-5" />} {have ? zipName : L.zipShort}</button>
      </nav>
    </div>
  );
}
