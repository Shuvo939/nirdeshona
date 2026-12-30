"use client";

import { useEffect, useRef, useState } from "react";

import { Camera, CameraOff, Copy, ExternalLink, ImagePlus, Loader2, Phone, QrCode, TriangleAlert } from "@/components/icons";
import { toast } from "@/components/community/toast";
import { read as readFrom, readFile } from "@/lib/browser/qr";
import type { DailyText } from "@/lib/i18n/daily-studio";
import { readCode, type QrFields, type QrKind } from "@/lib/tools/daily/qr";
import { cn } from "@/lib/utils";

import { DeskSide } from "../../base/desk";
import { fill, softBtn } from "../../base/parts";

type T = DailyText["qr"];
type Finder = { detect: (s: CanvasImageSource) => Promise<{ rawValue: string }[]> };
/** The phone's own reader, where there is one: quicker and better at an angle. */
const finder = async (): Promise<Finder | null> => {
  const B = (window as unknown as { BarcodeDetector?: (new (o: { formats: string[] }) => Finder) & { getSupportedFormats: () => Promise<string[]> } }).BarcodeDetector;
  try {
    return B && (await B.getSupportedFormats()).includes("qr_code") ? new B({ formats: ["qr_code"] }) : null;
  } catch {
    return null;
  }
};

/** Reads a code from the camera, a photo or a pasted screenshot. Nothing leaves the device and nothing opens by itself. */
export function ScanCodes({ T, onUse }: { T: T; onUse: (kind: QrKind, f: QrFields) => void }) {
  const [found, setFound] = useState<string[]>([]);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const add = (raw: string) => {
    setFound((o) => [raw, ...o.filter((x) => x !== raw)].slice(0, 20));
    navigator.vibrate?.(60);
  };
  const photo = async (f?: File | Blob | null) => {
    if (!f) return;
    setBusy(true);
    const raw = await readFile(f).catch(() => "");
    setBusy(false);
    if (raw) add(raw);
    else toast(T.none);
  };
  const photoRef = useRef(photo);
  useEffect(() => {
    photoRef.current = photo;
  });
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith("image/"));
      if (!f) return;
      e.preventDefault();
      void photoRef.current(f);
    };
    document.addEventListener("paste", paste);
    return () => document.removeEventListener("paste", paste);
  }, []);

  useEffect(() => {
    if (!on) return;
    let live = true;
    let stream: MediaStream | null = null;
    let timer = 0;
    const run = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false });
      } catch {
        if (!live) return;
        setOn(false);
        return toast(T.noCamera);
      }
      const v = video.current;
      if (!live || !v) return stream.getTracks().forEach((t) => t.stop());
      v.srcObject = stream;
      await v.play().catch(() => {});
      const own = await finder();
      const look = async () => {
        if (!live) return;
        let raw = "";
        if (v.videoWidth) raw = own ? await own.detect(v).then((x) => x[0]?.rawValue ?? "", () => "") : await readFrom(v, v.videoWidth, v.videoHeight, 720).catch(() => "");
        if (!live) return;
        if (!raw) {
          timer = window.setTimeout(() => void look(), 180);
          return;
        }
        add(raw);
        setOn(false);
      };
      void look();
    };
    void run();
    return () => {
      live = false;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [on, T.noCamera]);

  return (
    <>
      <section
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => (e.preventDefault(), void photo([...e.dataTransfer.files].find((f) => f.type.startsWith("image/"))))}
        className="flex flex-col items-center gap-4 rounded-2xl bg-card p-4 text-center shadow-soft sm:p-6"
      >
        {on ? (
          <div className="relative w-full max-w-md overflow-hidden rounded-xl bg-black">
            <video ref={video} muted playsInline data-qr-video className="aspect-square w-full object-cover sm:aspect-[4/3]" />
            <span aria-hidden className="absolute inset-[18%] rounded-2xl border-4 border-white/80" />
          </div>
        ) : (
          <div className="flex w-full flex-col items-center gap-3 rounded-xl border-2 border-dashed border-border px-4 py-12">
            <span className="grid size-14 place-items-center rounded-2xl bg-muted">{busy ? <Loader2 className="size-7 animate-spin" /> : <QrCode className="size-7" />}</span>
            <p className="font-semibold">{T.scanLead}</p>
            <p className="text-sm text-muted-foreground">{T.scanHint}</p>
          </div>
        )}
        <div className="flex w-full max-w-md gap-2">
          <button type="button" data-qr-camera onClick={() => setOn(!on)} className={cn(softBtn, "flex-1 border-transparent bg-primary text-primary-foreground hover:bg-primary hover:opacity-90")}>{on ? <CameraOff className="size-4" /> : <Camera className="size-4" />} {on ? T.stopCamera : T.camera}</button>
          <input ref={file} type="file" accept="image/*" hidden data-qr-photo onChange={(e) => (void photo(e.target.files?.[0]), (e.target.value = ""))} />
          <button type="button" disabled={busy} onClick={() => file.current?.click()} className={cn(softBtn, "flex-1")}><ImagePlus className="size-4" /> {T.photo}</button>
        </div>
      </section>
      <DeskSide at="right" label={T.found} body="flex flex-col gap-3 lg:p-4">
        <h2 className="text-sm font-bold max-lg:px-1">{T.found}</h2>
        {found.length ? <ul className="flex flex-col gap-3" aria-live="polite">{found.map((raw) => <Found key={raw} T={T} raw={raw} onUse={onUse} />)}</ul> : <p className="text-sm leading-relaxed text-muted-foreground max-lg:px-1">{T.nothing}</p>}
      </DeskSide>
    </>
  );
}

function Found({ T, raw, onUse }: { T: T; raw: string; onUse: (kind: QrKind, f: QrFields) => void }) {
  const r = readCode(raw);
  const copy = (s: string) => navigator.clipboard.writeText(s).then(() => toast(T.copiedText), () => {});
  const rows = Object.entries(r.fields).filter(([k, v]) => v && k !== "sec");
  let host = "";
  if (/^https?:/i.test(r.open)) {
    try {
      host = new URL(r.open).hostname;
    } catch {
      // Shown as it is.
    }
  }
  return (
    <li data-qr-found={r.kind} className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
      <p className="text-xs font-semibold text-muted-foreground">{T.kinds[r.kind]}</p>
      <dl className="flex flex-col gap-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              {rows.length > 1 && <dt className="text-xs text-muted-foreground">{T.f[k as keyof typeof T.f]}</dt>}
              <dd className="whitespace-pre-wrap break-words text-sm font-medium [overflow-wrap:anywhere]">{v}</dd>
            </div>
            <button type="button" onClick={() => void copy(v)} aria-label={`${T.copyText}: ${T.f[k as keyof typeof T.f]}`} className="grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground lg:size-8"><Copy className="size-4" /></button>
          </div>
        ))}
      </dl>
      {host && <p className={cn("flex gap-1.5 text-xs leading-relaxed", /^http:/i.test(r.open) ? "text-warning" : "text-muted-foreground")}>{/^http:/i.test(r.open) && <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />}<span>{fill(T.careful, { h: host })} {/^http:/i.test(r.open) && T.insecure}</span></p>}
      <div className="flex flex-wrap gap-2">
        {r.open && <a href={r.open} target={host ? "_blank" : undefined} rel="noopener noreferrer nofollow" data-qr-open className={cn(softBtn, "flex-1 border-transparent bg-primary text-primary-foreground hover:bg-primary hover:opacity-90")}>{r.open.startsWith("tel:") ? <Phone className="size-4" /> : <ExternalLink className="size-4" />} {r.open.startsWith("tel:") ? T.call : T.go}</a>}
        {r.kind !== "event" && <button type="button" onClick={() => onUse(r.kind, r.fields)} className={cn(softBtn, "flex-1")}>{T.use}</button>}
      </div>
    </li>
  );
}
